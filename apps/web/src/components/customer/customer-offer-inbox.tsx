import { Market } from "./market";
import { RoomTaskInbox } from "../property/room-workspace";
import { GuestPersonal } from "./guest-personal";
import { pasteInvitation } from "./claim-paste";
import { PasswordRecovery } from "./password-recovery";
import { stayPolicy } from "@/lib/room-desk";
import { GuestServices } from "./guest-services";
import { useEffect, useState, type FormEvent } from "react";
import { WebBooking } from "./web-booking";
import { Bell, Gift, Hotel, UserRound, BedDouble, CalendarDays, CalendarPlus } from "lucide-react";
import { z } from "zod";
import { CustomerPushSettings, disableLocalPush } from "./customer-push-settings";
import { CustomerBookingUpdates } from "./customer-booking-updates";

const uuid = z.string().uuid();
const scopeSchema = z.object({ companyId: uuid, propertyId: uuid });
type Scope = z.infer<typeof scopeSchema>;
const tokenSchema = z.object({ accessToken: z.string().min(1).max(8192) });
const feedSchema = z.object({
  offers: z
    .array(
      z.object({
        offer_id: uuid,
        title: z.string(),
        description: z.string(),
        discount_bps: z.number().int(),
        published_at: z.string(),
        ends_at: z.string(),
        is_read: z.boolean(),
      }),
    )
    .max(100),
});
type Offer = z.infer<typeof feedSchema>["offers"][number];

type OfferMutation =
  { action: "subscribe"; enabled: boolean } | { action: "read"; offerId: string };
type OfferAction = OfferMutation | { action: "feed" };
async function offerAction(scope: Scope, token: string, action: OfferAction, signal?: AbortSignal) {
  return fetch("/api/customer/offers", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...scope, ...action }),
    cache: "no-store",
    ...(signal ? { signal } : {}),
  });
}

// Only a real hotel UUID scope may use this inbox. The local booking catalogue remains a preview.
export function CustomerOfferInbox({ ar }: { ar: boolean }) {
  const [scope, setScope] = useState<Scope | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.getAll("companyId").length !== 1 || q.getAll("propertyId").length !== 1) return;
    const result = scopeSchema.safeParse({
      companyId: q.get("companyId"),
      propertyId: q.get("propertyId"),
    });
    if (result.success) setScope(result.data);
  }, []);
  if (!scope) return null;
  return <ScopedInbox key={scope.companyId + ":" + scope.propertyId} scope={scope} ar={ar} />;
}
function ScopedInbox({ scope, ar }: { scope: Scope; ar: boolean }) {
  // Access token stays in this component only. No persistent storage or URL token.
  const [token, setToken] = useState<string | null>(null);
  const [section, setSection] = useState("market");
  const [inviteMode, invite] = useState(false);
  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(7);
      if (["market", "profile", "stay", "reservations", "new-booking", "offers"].includes(id))
        setSection(id);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [savedName, setSavedName] = useState("");
  const [profileKey, refreshProfile] = useState(0);
  const [signupStatus, setSignupStatus] = useState("");
  const [brand, setBrand] = useState<{
    name: string;
    accent: string;
    onlineBooking: boolean;
    guestOrders: boolean;
    policy?: z.infer<typeof stayPolicy> | undefined;
  } | null>();
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const r = await fetch("/api/customer/offers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...scope, action: "portalInfo" }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (!r.ok) return;
        setBrand(
          z
            .object({
              name: z.string(),
              accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
              onlineBooking: z.boolean(),
              guestOrders: z.boolean(),
              policy: stayPolicy.optional(),
            })
            .nullable()
            .parse(await r.json()),
        );
      } catch {
        /* No unauthenticated identity data when unavailable. */
      }
    })();
    return () => controller.abort();
  }, [scope]);

  const [offers, setOffers] = useState<Offer[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<
    "none" | "error" | "expired" | "logoutFailed" | "subscribed" | "unsubscribed"
  >("none");
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let running = false;
    const refresh = async () => {
      if (running || controller.signal.aborted) return;
      running = true;
      try {
        const result = await offerAction(scope, token, { action: "feed" }, controller.signal);
        if (controller.signal.aborted) return;
        if (result.status === 401) {
          setToken(null);
          setOffers([]);
          setLoaded(false);
          setNotice("expired");
          return;
        }
        if (!result.ok) throw new Error("feed");
        const parsed = feedSchema.parse(await result.json());
        if (!controller.signal.aborted) {
          setOffers(parsed.offers);
          setLoaded(true);
        }
      } catch {
        if (!controller.signal.aborted) {
          setOffers([]);
          setLoaded(false);
          setNotice("error");
        }
      } finally {
        running = false;
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [scope, token, revision]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? ""),
      password = String(fields.get("password") ?? "");
    form.reset();
    setBusy(true);
    setNotice("none");
    try {
      const result = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal: "guest" }),
        cache: "no-store",
      });
      if (!result.ok) throw new Error("login");
      setSavedName("");
      setToken(tokenSchema.parse(await result.json()).accessToken);
      setOffers([]);
      setLoaded(false);
    } catch {
      setNotice("error");
    } finally {
      setBusy(false);
    }
  }
  async function signup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget,
      fields = new FormData(form);
    setBusy(true);
    setSignupStatus("");
    try {
      const result = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(inviteMode
            ? {
                ...scope,
                action: "guestSignup",
                reservationId: fields.get("reservationId"),
                secret: fields.get("secret"),
              }
            : { action: "marketSignup" }),
          email: fields.get("email"),
          password: fields.get("password"),
        }),
        cache: "no-store",
      });
      if (!result.ok) throw Error();
      form.reset();
      setSignupStatus(
        !inviteMode
          ? ar
            ? "راجع بريدك لتأكيد الحساب ثم سجّل الدخول."
            : "Check your email to confirm, then sign in."
          : ar
            ? "راجع بريدك لتأكيد الحساب، ثم سجّل الدخول واربط الحجز بنفس الرمز من حجوزاتي."
            : "Confirm your email, sign in, then link your booking using the same code in My bookings.",
      );
    } catch {
      setSignupStatus(
        ar
          ? "تعذر إنشاء الحساب. تأكد من بيانات الربط أو سجّل الدخول إن كان لديك حساب."
          : "Account creation unavailable. Check your booking code or sign in if you already have an account.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function mutate(action: OfferMutation) {
    if (!token || busy) return;
    setBusy(true);
    setNotice("none");
    try {
      const result = await offerAction(scope, token, action);
      if (result.status === 401) {
        setToken(null);
        setOffers([]);
        setLoaded(false);
        setNotice("expired");
        return;
      }
      if (!result.ok) throw new Error("offer");
      if (action.action === "subscribe") {
        setNotice(action.enabled ? "subscribed" : "unsubscribed");
        if (!action.enabled) setOffers([]);
      }
      setRevision((v) => v + 1);
    } catch {
      setNotice("error");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    if (!token || busy) return;
    setBusy(true);
    setOffers([]);
    setLoaded(false);
    setToken(null);
    setNotice("none");
    try {
      const pushDisabled = await disableLocalPush(scope, token).catch(() => false);
      const result = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      if (!pushDisabled || (!result.ok && result.status !== 401)) setNotice("logoutFailed");
    } catch {
      setNotice("logoutFailed");
    } finally {
      setBusy(false);
    }
  }
  const messages = {
    none: "",
    error: ar
      ? "تعذّر إكمال الطلب. تحقق من اتصالك أو تفعيل الخدمة."
      : "Request unavailable. Check your connection or service configuration.",
    expired: ar ? "انتهت الجلسة. سجّل الدخول مجددًا." : "Session expired. Sign in again.",
    logoutFailed: ar
      ? "أُغلقت الجلسة محليًا، لكن تعذّر تأكيد إلغائها على الخادم."
      : "Local session cleared; server revocation could not be confirmed.",
    subscribed: ar ? "تم الاشتراك في الحجز وعروض الفندق." : "Subscribed to hotel offers.",
    unsubscribed: ar ? "تم إيقاف إشعارات عروض الفندق." : "Hotel offer notifications disabled.",
  };
  const unread = offers.filter((x) => !x.is_read).length;
  const buttonClass =
    "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
  return (
    <section
      aria-label={ar ? "بوابة النزيل" : "Guest portal"}
      className="meridian-workspace mx-auto max-w-6xl space-y-5"
    >
      <div className="meridian-hero relative flex flex-wrap items-center justify-between gap-3 rounded-2xl p-6 sm:p-8">
        <div className="space-y-3">
          <span className="meridian-hero-icon grid size-12 place-items-center rounded-xl">
            <Hotel size={25} />
          </span>
          <h2 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            {ar ? "بوابة النزيل" : "Guest portal"}
          </h2>
          {brand && <p className="text-lg font-semibold text-white/85">{brand.name}</p>}
        </div>
        {token && (
          <span
            aria-live="polite"
            className="rounded-full border border-white/25 bg-white/10 px-3 py-2 text-sm font-medium text-white"
          >
            {unread} {ar ? "غير مقروء" : "unread"}
          </span>
        )}
      </div>
      {brand && (
        <div
          className="meridian-surface p-4"
          style={{ borderInlineStart: "5px solid " + brand.accent }}
        >
          <p className="font-semibold">
            {ar ? "خدمات النزيل والحجوزات" : "Guest services and bookings"}
          </p>
        </div>
      )}
      {brand === null && (
        <p role="status">
          {ar ? "الفندق متوقف أو الرابط غير صالح." : "Hotel inactive or invalid link."}
        </p>
      )}
      {notice !== "none" && (
        <p role="status" className="text-sm text-muted-foreground">
          {messages[notice]}
        </p>
      )}
      {!token ? (
        <>
          <form onSubmit={signIn} className="meridian-surface grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
            <p className="text-sm text-muted-foreground sm:col-span-2">
              {ar
                ? "سجّل الدخول بحساب مؤكد للحجز ومتابعة عروض هذا الفندق."
                : "Sign in with a verified account to book and follow this hotel's offers."}
            </p>
            <label className="grid gap-1 text-sm">
              {ar ? "البريد الإلكتروني" : "Email"}
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className="min-w-0 rounded-md border bg-background p-2"
              />
            </label>
            <label className="grid gap-1 text-sm">
              {ar ? "كلمة المرور" : "Password"}
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={1024}
                className="min-w-0 rounded-md border bg-background p-2"
              />
            </label>
            <button
              className={
                "min-h-12 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50 sm:col-span-2"
              }
              disabled={busy}
              type="submit"
            >
              {ar ? "تسجيل الدخول للحجز والعروض" : "Sign in for bookings and offers"}
            </button>
          </form>
          <PasswordRecovery ar={ar} />
          <details
            id="signup"
            open={typeof window !== "undefined" && window.location.hash === "#signup"}
            className="rounded-xl border p-4"
          >
            <summary className="cursor-pointer font-medium">
              {ar ? "أول مرة؟ إنشاء حساب نزيل" : "First time? Create a guest account"}
            </summary>
            <form onSubmit={signup} className="mt-3 grid gap-3">
              <label>
                <input
                  type="checkbox"
                  checked={inviteMode}
                  onChange={(e) => invite(e.target.checked)}
                />{" "}
                {ar ? "معي رمز حجز من الاستقبال" : "I have a booking code"}
              </label>
              {inviteMode && (
                <>
                  <p className="text-sm">
                    {ar
                      ? "اطلب بيانات الربط من الاستقبال. الصق الرقم والرمز معًا في خانة رقم الحجز أو أدخلهما يدويًا. استخدم البريد المسجل لديك في الفندق."
                      : "Paste both credentials from reception into Reservation ID or enter them separately. Use the email registered with the hotel."}
                  </p>
                  <label>
                    {ar ? "رقم الحجز" : "Reservation ID"}
                    <input
                      className="w-full rounded-md border bg-background p-2"
                      name="reservationId"
                      onPaste={pasteInvitation}
                      required
                      minLength={36}
                      maxLength={36}
                    />
                  </label>
                  <label>
                    {ar ? "رمز الربط" : "Claim code"}
                    <input
                      className="w-full rounded-md border bg-background p-2"
                      name="secret"
                      onPaste={pasteInvitation}
                      type="password"
                      autoComplete="off"
                      required
                      minLength={64}
                      maxLength={64}
                    />
                  </label>
                </>
              )}
              <label>
                {ar ? "البريد الإلكتروني" : "Email"}
                <input
                  className="w-full rounded-md border bg-background p-2"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
              <label>
                {ar
                  ? "كلمة مرور جديدة (١٢ حرفًا على الأقل)"
                  : "New password (at least 12 characters)"}
                <input
                  className="w-full rounded-md border bg-background p-2"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  required
                />
              </label>
              <button className={buttonClass} disabled={busy} type="submit">
                {ar ? "إنشاء حساب" : "Create account"}
              </button>
              <p role="status">{signupStatus}</p>
            </form>
          </details>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              className={buttonClass}
              disabled={busy}
              onClick={() => void mutate({ action: "subscribe", enabled: true })}
            >
              {ar ? "اشترك في العروض" : "Follow offers"}
            </button>
            <button
              className={buttonClass}
              disabled={busy}
              onClick={() => void mutate({ action: "subscribe", enabled: false })}
            >
              {ar ? "إلغاء الاشتراك" : "Unsubscribe"}
            </button>
            <button
              className={buttonClass}
              disabled={busy}
              onClick={() => setRevision((v) => v + 1)}
            >
              {ar ? "تحديث" : "Refresh"}
            </button>
            <button className={buttonClass} disabled={busy} onClick={() => void signOut()}>
              {ar ? "خروج" : "Sign out"}
            </button>
          </div>
          <nav
            aria-label={ar ? "أقسام بوابة النزيل" : "Guest portal sections"}
            className="meridian-tabs sticky top-16 z-20 flex gap-2 overflow-x-auto rounded-2xl border bg-card p-2 shadow-panel"
          >
            {(
              [
                ["market", ar ? "الفنادق والعروض" : "Hotels & deals", BedDouble],
                ["profile", ar ? "ملفي الشخصي" : "My profile", UserRound],
                ["stay", ar ? "إقامتي" : "My stay", BedDouble],
                ["reservations", ar ? "حجوزاتي" : "My bookings", CalendarDays],
                ["new-booking", ar ? "حجز جديد" : "New booking", CalendarPlus],
                ["offers", ar ? "العروض" : "Offers", Bell],
              ] as const
            ).map(([id, label, Icon]) => (
              <a
                key={id}
                aria-current={section === id ? "page" : undefined}
                className={
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold " +
                  (section === id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-brand-soft hover:text-brand-ink")
                }
                href={"#guest-" + id}
                onClick={() => setSection(id)}
              >
                <Icon size={17} />
                {label}
              </a>
            ))}
          </nav>
          <div hidden={section !== "market"}>
            <Market ar={ar} token={token} scope={scope} />
          </div>
          <div hidden={section !== "profile"}>
            <GuestPersonal
              key={profileKey}
              token={token}
              ar={ar}
              scope={scope}
              onName={setSavedName}
            />
          </div>
          <div id="guest-stay" hidden={section !== "stay"} className="scroll-mt-36 space-y-3">
            <RoomTaskInbox scope={scope} ar={ar} token={token} guest />
            <GuestServices
              scope={scope}
              ar={ar}
              token={token}
              staff={false}
              cafeDisabled={brand?.guestOrders === false}
            />
          </div>
          <div hidden={section !== "reservations"} id="guest-reservations" className="scroll-mt-36">
            <CustomerBookingUpdates
              onLinked={() => refreshProfile((n) => n + 1)}
              scope={scope}
              token={token}
              ar={ar}
              onExpired={() => {
                setToken(null);
                setOffers([]);
                setLoaded(false);
                setNotice("expired");
              }}
            />
          </div>
          <div hidden={section !== "new-booking"} id="guest-new-booking" className="scroll-mt-36">
            {brand && !brand.onlineBooking && (
              <p className="p-2 text-sm">
                {ar
                  ? "الحجوزات الجديدة من الموقع متوقفة مؤقتًا. تواصل مع الفندق."
                  : "New web bookings are temporarily closed. Contact the hotel."}
              </p>
            )}
            <WebBooking
              savedName={savedName}
              scope={scope}
              token={token}
              ar={ar}
              disabled={brand?.onlineBooking === false}
            />
            {brand?.policy && (
              <div className="rounded-lg border p-3">
                <strong>{ar ? "سياسة الإقامة" : "Stay policy"}</strong>
                <p>
                  {ar ? "الوصول" : "Check-in"} {brand.policy.checkIn} ·{" "}
                  {ar ? "المغادرة" : "Check-out"} {brand.policy.checkOut}
                </p>
                <p>
                  {ar ? "عدد الليالي المسموح" : "Permitted nights"} {brand.policy.min}–
                  {brand.policy.max}
                </p>
                <p className="whitespace-pre-wrap break-words">{brand.policy.text}</p>
              </div>
            )}
          </div>
          <div hidden={section !== "offers"} className="space-y-3">
            <h3 id="guest-offers" className="scroll-mt-36 text-xl font-bold">
              {ar ? "العروض والإشعارات" : "Offers and notifications"}
            </h3>
            {!loaded ? (
              <p className="text-sm text-muted-foreground">
                {ar ? "لم يتم تحميل الإشعارات بعد." : "Notifications not loaded yet."}
              </p>
            ) : offers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {ar
                  ? "لا توجد عروض نشطة في اشتراكك حاليًا."
                  : "No active offers in your subscription."}
              </p>
            ) : (
              <div className="space-y-2">
                {offers.map((offer) => (
                  <article
                    key={offer.offer_id}
                    className="flex items-start gap-3 rounded-lg border p-3"
                  >
                    <Gift className="mt-1 size-5 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-1 break-words">
                      <h3 className="font-medium">{offer.title}</h3>
                      <p className="text-sm text-muted-foreground">{offer.description}</p>
                      <p className="text-sm font-medium text-primary">
                        {new Intl.NumberFormat(ar ? "ar" : "en", {
                          style: "percent",
                          maximumFractionDigits: 2,
                        }).format(offer.discount_bps / 10000)}{" "}
                        {ar ? "خصم" : "off"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ar ? "ينتهي" : "Ends"}{" "}
                        {new Date(offer.ends_at).toLocaleString(ar ? "ar" : "en")}
                      </p>
                      {!offer.is_read && (
                        <button
                          className={buttonClass}
                          disabled={busy}
                          onClick={() => void mutate({ action: "read", offerId: offer.offer_id })}
                        >
                          {ar ? "تحديد كمقروء" : "Mark as read"}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
            <CustomerPushSettings scope={scope} token={token} ar={ar} />
            <p className="text-xs text-muted-foreground">
              {ar
                ? "تُحدَّث العروض أثناء فتح الصفحة. تطبيق الخصم على الحجز يتطلب تأكيد السعر من الخادم."
                : "Offers refresh while the page is open. Redemption requires a server-confirmed quote."}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
