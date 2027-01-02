import { intent, useDemand } from "./demand";
import { NearbyAlerts } from "./nearby";
import { zoneSchema } from "@/lib/nearby";
import { PasswordRecovery } from "@/components/customer/password-recovery";
import { useGuestSession } from "./guest-session";
import { searchKey } from "@/lib/daily-work";
import { myProfile, profileRequest } from "@/lib/guest-personal";
import { GuestPersonal } from "./guest-personal";
import { CustomerBookingUpdates } from "./customer-booking-updates";
import { RoomTaskInbox } from "../property/room-workspace";
import { GuestServices } from "./guest-services";
import { useMemo } from "react";
import { GuestNavigation } from "./guest-navigation";
import { Gallery, Picture, photo } from "./showcase";
import { CustomerPushSettings, disableLocalPush } from "./customer-push-settings";
import { Heart } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { z } from "zod";
import { Toaster, toast } from "sonner";
import {
  Hotel,
  Tag,
  Bell,
  Search,
  UserRound,
  ChevronDown,
  Eye,
  EyeOff,
  CalendarCheck,
  ArrowUpDown,
  CircleAlert,
} from "lucide-react";
import { formatMinorUnits } from "@/services/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WebBooking } from "./web-booking";
const schema = z.array(
  z.object({
    companyId: z.string().uuid(),
    propertyId: z.string().uuid(),
    name: z.string(),
    currency: z.string(),
    description: z.string().nullable().optional(),
    facilities: z.string().nullable().optional(),
    zones: z.array(zoneSchema).max(3).default([]),
    images: z.array(photo).default([]),
    deals: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        price: z.number(),
        room: z.string(),
        ends: z.string(),
        start: z.string(),
        end: z.string(),
        min: z.number(),
      }),
    ),
  }),
);
type Scope = { companyId: string; propertyId: string };
async function post(body: object, token?: string) {
  const r = await fetch("/api/customer/offers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw Error();
  return r.json() as Promise<unknown>;
}
function ignoreName() {}
function HotelBooking({ ar, token, scope }: { ar: boolean; token: string; scope: Scope }) {
  const [name, setName] = useState("");
  useEffect(() => {
    const c = new AbortController();
    void profileRequest(token, scope, { action: "myProfile", command: { op: "read" } }, c.signal)
      .then((raw) => {
        const profile = myProfile.parse(raw);
        if (!c.signal.aborted && profile.linked) setName(profile.name);
      })
      .catch(() => {
        /* Manual name entry remains available. */
      });
    return () => c.abort();
  }, [scope, token]);
  return <WebBooking ar={ar} token={token} scope={scope} savedName={name} />;
}
function TripPanel({
  companyId,
  propertyId,
  token,
  ar,
  section,
  onExpired,
}: {
  companyId: string;
  propertyId: string;
  token: string;
  ar: boolean;
  section: string;
  onExpired: () => void;
}) {
  const scope = useMemo(() => ({ companyId, propertyId }), [companyId, propertyId]);
  const [orders, enable] = useState(false);
  useEffect(() => {
    if (section !== "stay") return;
    let live = true;
    void post({ ...scope, action: "portalInfo" })
      .then((v) => {
        if (live) enable(z.object({ guestOrders: z.boolean() }).parse(v).guestOrders);
      })
      .catch(() => {
        if (live) enable(false);
      });
    return () => {
      live = false;
    };
  }, [scope, section]);
  const common = { scope, token, ar };
  if (section === "profile") return <GuestPersonal {...common} onName={ignoreName} />;
  if (section === "reservations")
    return <CustomerBookingUpdates {...common} onExpired={onExpired} />;
  if (section === "stay")
    return (
      <>
        <RoomTaskInbox {...common} guest />
        <GuestServices {...common} staff={false} cafeDisabled={!orders} />
      </>
    );
  return <WebBooking {...common} historyOnly />;
}
export function Market({
  ar,
  token,
  scope,
  section = "market",
  onExpired,
}: {
  section?: string;
  onExpired?: () => void;
  ar: boolean;
  token?: string;
  scope?: Scope;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const known = useRef<Set<string> | null>(null);
  const [rows, set] = useState<z.infer<typeof schema>>(),
    [failed, fail] = useState(false),
    [term, search] = useState(""),
    [only, filter] = useState(false),
    [selected, pick] = useState<Scope>(),
    [enabled, opt] = useState<boolean>(),
    [busy, lock] = useState(false),
    [revision, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = schema.parse(await post({ action: "market" }));
        if (active) {
          const deals = data.flatMap((h) =>
            h.deals.map((d) => ({ id: d.id, title: h.name + " · " + d.title })),
          );
          if (enabled && known.current) {
            const fresh = deals.filter((d) => !known.current?.has(d.id));
            if (fresh.length)
              toast(fresh[0]!.title, {
                description: ar ? "عرض جديد في الفنادق والعروض" : "New in hotels & deals",
              });
          }
          known.current = new Set(deals.map((d) => d.id));
          set(data);
          fail(false);
        }
      } catch {
        if (active) fail(true);
      }
    };
    void load();
    const timer = setInterval(() => {
      if (enabled && !document.hidden) void load();
    }, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled, revision, ar]);
  useEffect(() => {
    let live = true;
    if (token)
      void post({ ...scope, action: "marketRead" }, token)
        .then((v) => {
          if (live) opt(z.object({ enabled: z.boolean() }).parse(v).enabled);
        })
        .catch(() => {
          if (live) fail(true);
        });
    return () => {
      live = false;
    };
  }, [token, scope, revision]);
  const [sort, order] = useState("recommended");
  const [tripHotel, chooseTrip] = useState("");
  const trip = rows?.find((h) => h.propertyId === tripHotel);
  const [saved, save] = useState<string[]>([]),
    [favoritesOnly, showSaved] = useState(false);
  useEffect(() => {
    const sync = () => {
      const q = new URLSearchParams(location.search);
      const propertyId = q.get("hotel");
      const companyId = q.get("group");
      pick(propertyId && companyId ? { propertyId, companyId } : undefined);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    const reset = () => {
      if (!location.hash.startsWith("#guest-")) return;
      const u = new URL(location.href);
      if (u.searchParams.has("hotel")) {
        u.searchParams.delete("hotel");
        u.searchParams.delete("group");
        history.replaceState(history.state, "", u);
        pick(undefined);
      }
      search("");
      filter(false);
      showSaved(false);
    };
    window.addEventListener("hashchange", reset);
    return () => window.removeEventListener("hashchange", reset);
  }, []);
  function openHotel(target?: Scope) {
    const u = new URL(location.href);
    if (target) {
      chooseTrip(target.propertyId);
      u.searchParams.set("hotel", target.propertyId);
      u.searchParams.set("group", target.companyId);
    } else {
      u.searchParams.delete("hotel");
      u.searchParams.delete("group");
    }
    if (target) u.hash = "";
    history.pushState(history.state, "", u);
    pick(target);
    window.scrollTo({ top: 0 });
  }
  useEffect(() => {
    let live = true;
    if (token)
      void post(
        {
          action: "discover",
          command: selected ? { op: "visit", propertyId: selected.propertyId } : { op: "read" },
        },
        token,
      )
        .then((v) => {
          if (live) save(z.object({ favorites: z.array(z.string()) }).parse(v).favorites);
        })
        .catch(() => {
          if (live) fail(true);
        });
    return () => {
      live = false;
    };
  }, [token, selected, revision]);
  function favorite(propertyId: string) {
    const on = saved.includes(propertyId);
    return token ? (
      <Button
        variant="outline"
        aria-pressed={on}
        disabled={busy}
        onClick={async () => {
          lock(true);
          try {
            const v = await post(
              { action: "discover", command: { op: "favorite", propertyId, enabled: !on } },
              token,
            );
            save(z.object({ favorites: z.array(z.string()) }).parse(v).favorites);
          } catch {
            fail(true);
          } finally {
            lock(false);
          }
        }}
      >
        <Heart className={on ? "fill-rose-500 text-rose-500" : ""} />
        {on ? t("إزالة من المفضلة", "Remove favorite") : t("حفظ في المفضلة", "Save favorite")}
      </Button>
    ) : null;
  }
  const [comparison, compare] = useState<string[]>([]);
  const compared = rows?.filter((h) => comparison.includes(h.propertyId)) ?? [];
  const list = rows
    ?.slice()
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, ar ? "ar" : "en")
        : sort === "offers"
          ? b.deals.length - a.deals.length
          : Number(saved.includes(b.propertyId)) - Number(saved.includes(a.propertyId)),
    )
    .filter(
      (h) =>
        ((section !== "saved" && !favoritesOnly) || saved.includes(h.propertyId)) &&
        ((section !== "deals" && !only) || h.deals.length) &&
        searchKey(
          [h.name, h.facilities ?? "", ...h.deals.flatMap((d) => [d.title, d.room])].join(" "),
        ).includes(searchKey(term)),
    );
  const current = rows?.find(
    (h) => h.propertyId === selected?.propertyId && h.companyId === selected?.companyId,
  );
  const personal = ["trips", "profile", "reservations", "stay", "alerts"].includes(section);
  useDemand(
    personal
      ? section === "alerts"
        ? "alerts"
        : "stay"
      : current
        ? "hotel"
        : term.trim()
          ? intent(term, list)
          : comparison.length
            ? "compare"
            : section === "saved" || favoritesOnly
              ? "saved"
              : section === "deals" || only
                ? "offers"
                : "browse",
    personal
      ? undefined
      : (current?.propertyId ??
          (term.trim() && list?.length === 1 ? list[0]?.propertyId : undefined)),
  );
  const verifyNearby = useCallback(
    async () =>
      !!token &&
      z.object({ enabled: z.boolean() }).parse(await post({ action: "marketRead" }, token)).enabled,
    [token],
  );
  const proximity =
    enabled && token && rows && !failed ? (
      <NearbyAlerts
        ar={ar}
        hotels={rows}
        saved={saved}
        visible={section === "alerts" || !!scope}
        verify={verifyNearby}
      />
    ) : null;
  if (["trips", "profile", "reservations", "stay"].includes(section) && token && onExpired)
    return (
      <section className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border bg-card p-5">
        {proximity}
        <h2 className="text-2xl font-bold">
          {section === "stay"
            ? t("خدمات الإقامة", "Stay services")
            : section === "profile"
              ? t("ملفي الشخصي", "My profile")
              : section === "reservations"
                ? t("حجوزاتي", "My bookings")
                : t("متابعة طلبات الحجز", "Track your bookings")}
        </h2>
        <label>
          {t("اختر الفندق", "Select hotel")}
          <select
            className="mt-2 block min-h-12 w-full rounded-xl border bg-background px-3"
            value={tripHotel}
            onChange={(e) => chooseTrip(e.target.value)}
          >
            <option value="">{t("اختر الفندق", "Choose hotel")}</option>
            {rows?.map((h) => (
              <option key={h.propertyId} value={h.propertyId}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
        {failed ? (
          <p role="alert">{t("تعذر تحميل الفنادق", "Could not load hotels")}</p>
        ) : !rows ? (
          <p>…</p>
        ) : !rows.length ? (
          <p>{t("لا توجد فنادق متاحة حاليًا", "No hotels available")}</p>
        ) : null}
        {trip && (
          <TripPanel
            key={trip.propertyId}
            companyId={trip.companyId}
            propertyId={trip.propertyId}
            section={section}
            token={token}
            ar={ar}
            onExpired={onExpired}
          />
        )}
      </section>
    );
  return (
    <section className="stay-discovery min-w-0 space-y-5">
      {proximity}
      <Toaster position="top-center" />
      <div className="stay-panorama">
        <span className="stay-kicker">
          <Hotel size={18} />
          {t("دليل الإقامة", "Stay guide")}
        </span>
        <h2 className="text-3xl font-bold sm:text-4xl">
          {section === "alerts"
            ? t("تفضيلات الإشعارات", "Notification preferences")
            : (current?.name ??
              (section === "saved"
                ? t("فنادقك المفضلة", "Your favorite hotels")
                : section === "deals"
                  ? t("عروض الإقامة", "Stay deals")
                  : t("أين تحب أن تقيم؟", "Where would you like to stay?")))}
        </h2>
        <p className="mt-2 text-sm">
          {section === "alerts"
            ? t(
                "اختر متابعة العروض ثم فعّل التنبيهات على جهازك.",
                "Follow offers, then enable alerts on your device.",
              )
            : t(
                "قارن العروض وراجع السعر شامل الضريبة قبل الحجز.",
                "Compare offers and see your tax-inclusive total before booking.",
              )}
        </p>
      </div>
      {token && enabled !== undefined && (scope || section === "alerts") && (
        <Button
          variant="outline"
          disabled={busy}
          aria-pressed={enabled}
          onClick={async () => {
            lock(true);
            try {
              opt(
                z
                  .object({ enabled: z.boolean() })
                  .parse(
                    await post({ ...scope, action: "marketConsent", enabled: !enabled }, token),
                  ).enabled,
              );
            } catch {
              fail(true);
            } finally {
              lock(false);
            }
          }}
        >
          <Bell />
          {enabled
            ? t("إيقاف تنبيهات المنصة", "Turn off platform alerts")
            : t("تابع عروض كل الفنادق داخل البوابة", "Follow all hotels in this portal")}
        </Button>
      )}
      {enabled && (scope || section === "alerts") && (
        <p role="status" className="rounded-xl bg-teal-50 p-3 text-teal-900">
          {t("عروض سارية على المنصة", "Active platform offers")} ·{" "}
          {rows?.reduce((n, h) => n + h.deals.length, 0) ?? "…"}
        </p>
      )}
      {failed && (
        <p
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
        >
          <CircleAlert size={20} />
          {t(
            "تعذر تحديث بيانات الفنادق. تحقق من الاتصال.",
            "Hotels could not be refreshed. Check your connection.",
          )}{" "}
          <Button variant="outline" onClick={() => retry((v) => v + 1)}>
            {t("إعادة المحاولة", "Retry")}
          </Button>
        </p>
      )}
      {enabled && token && (scope || section === "alerts") && rows?.[0] && (
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer">
            {t("إشعارات العروض على الجهاز", "Device alerts for offers")}
          </summary>
          <CustomerPushSettings
            ar={ar}
            scope={{ companyId: rows[0].companyId, propertyId: rows[0].propertyId }}
            token={token}
          />
        </details>
      )}
      {section === "alerts" ? (
        enabled && rows?.length === 0 ? (
          <p>
            {t(
              "يتاح تسجيل الجهاز عند فتح أول فندق للحجز.",
              "Device registration opens when a hotel is available.",
            )}
          </p>
        ) : null
      ) : current && selected ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => openHotel()}>
              {t("كل الفنادق", "All hotels")}
            </Button>

            {favorite(current.propertyId)}
            {token && (
              <Button
                onClick={() => {
                  document.getElementById("stay-enquiry")?.scrollIntoView({ block: "start" });
                  document
                    .querySelector<HTMLInputElement>("#stay-enquiry input[name=arrival]")
                    ?.focus({ preventScroll: true });
                }}
              >
                <CalendarCheck size={18} />
                {t("اختيار التواريخ", "Select dates")}
              </Button>
            )}
          </div>
          <div className="stay-detail">
            <div className="min-w-0 space-y-4">
              <Gallery images={current.images} ar={ar} />
              {current.description && (
                <p className="whitespace-pre-line break-words leading-8">{current.description}</p>
              )}
              {current.facilities && (
                <div className="rounded-xl bg-teal-50 p-4 text-teal-950">
                  <h4 className="font-bold">{t("المرافق والخدمات", "Facilities")}</h4>
                  <p className="break-words">{current.facilities}</p>
                </div>
              )}
              {current.deals.map((d) => (
                <div className="rounded-xl bg-amber-50 p-4 text-amber-950" key={d.id}>
                  <strong>
                    {d.title} · {d.room}
                  </strong>
                  <p>{d.description}</p>
                  <p>
                    {formatMinorUnits(d.price, current.currency, ar ? "ar" : "en")} ·{" "}
                    {t("تقديري لليلة", "Estimated per night")}
                  </p>
                  <p dir="ltr">
                    {d.start} – {d.end}
                  </p>
                </div>
              ))}
            </div>
            <div
              id="stay-enquiry"
              className="min-w-0 scroll-mt-24 rounded-2xl border bg-card p-4 shadow-sm"
            >
              {token ? (
                <HotelBooking key={selected.propertyId} ar={ar} token={token} scope={selected} />
              ) : (
                <Button
                  className="w-full"
                  onClick={() =>
                    location.assign(
                      "/book?" + new URLSearchParams(selected).toString() + "#guest-new-booking",
                    )
                  }
                >
                  {t("دخول أو إنشاء حساب للحجز", "Sign in or register")}
                </Button>
              )}
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {t(
                  "يؤكّد الاستقبال طلبك أولًا. لا تحوّل أي مبلغ قبل ظهور تفاصيل الحساب في حجزك.",
                  "Wait for reception to confirm. Only transfer after account details appear in your booking.",
                )}
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="stay-tools">
            {token && section !== "saved" && (
              <Button
                className="h-12"
                variant={favoritesOnly ? "default" : "outline"}
                aria-pressed={favoritesOnly}
                onClick={() => showSaved(!favoritesOnly)}
              >
                {t("المفضلة", "Favorites")} ({saved.length})
              </Button>
            )}
            <label className="stay-search">
              <Search size={20} />
              <Input
                className="h-12 min-w-0 flex-1 border-0 bg-transparent shadow-none"
                type="search"
                aria-label={t("بحث الفنادق", "Hotel search")}
                placeholder={t("اسم الفندق أو العرض أو الغرفة", "Hotel, offer or room")}
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label className="stay-sort">
              <ArrowUpDown size={16} />
              <select
                className="h-12 max-w-full rounded-xl border bg-background px-3"
                aria-label={t("ترتيب الفنادق", "Sort hotels")}
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="recommended">{t("المفضلة أولاً", "Favorites first")}</option>
                <option value="offers">{t("الأكثر عروضًا", "Most deals")}</option>
                <option value="name">{t("اسم الفندق", "Hotel name")}</option>
              </select>
            </label>
            {section !== "deals" && (
              <Button
                className="h-12"
                aria-pressed={only}
                variant={only ? "default" : "outline"}
                onClick={() => filter(!only)}
              >
                <Tag />
                {t("العروض فقط", "Deals only")}
              </Button>
            )}
          </div>
          {!rows && !failed && (
            <div role="status" className="space-y-3">
              <p>{t("جارٍ تحميل الفنادق…", "Loading hotels…")}</p>
              <div className="h-32 rounded-2xl bg-muted motion-safe:animate-pulse" />
            </div>
          )}
          {compared.length > 0 && (
            <section className="space-y-3 rounded-3xl border bg-teal-50 p-4 text-teal-950">
              <h2 className="text-lg font-bold">
                {t("قارن الفنادق", "Compare hotels")} · {compared.length} / 3
              </h2>
              <p className="text-sm" role="status">
                {compared.length === 1
                  ? t("اختر فندقًا آخر للمقارنة", "Select another hotel to compare")
                  : t(
                      "أقل عرض منشور لكل فندق. يتحدد السعر النهائي بعد اختيار التواريخ.",
                      "Lowest published deal per hotel. Check your dates for the final price.",
                    )}
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {compared.map((h) => {
                  const deal = h.deals.slice().sort((a, b) => a.price - b.price)[0];
                  return (
                    <article
                      key={h.propertyId}
                      className="flex min-w-0 flex-col gap-2 rounded-2xl bg-white p-4 break-words"
                    >
                      <h3 className="font-bold">{h.name}</h3>
                      {deal ? (
                        <>
                          <strong>
                            {formatMinorUnits(deal.price, h.currency, ar ? "ar" : "en")} ·{" "}
                            {t("لليلة تقريبًا", "estimated per night")}
                          </strong>
                          <p>
                            {deal.room} · {t("الحد الأدنى لليالي", "Minimum nights")} {deal.min}
                          </p>
                        </>
                      ) : (
                        <p>{t("لا توجد عروض منشورة", "No published deals")}</p>
                      )}
                      <p className="mb-auto text-sm">
                        {h.facilities || t("المرافق غير مذكورة", "Facilities not listed")}
                      </p>
                      <Button
                        onClick={() =>
                          openHotel({ propertyId: h.propertyId, companyId: h.companyId })
                        }
                      >
                        {t("تفاصيل الفندق", "View hotel")}
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={t("إزالة", "Remove") + " " + h.name}
                        onClick={() => compare((ids) => ids.filter((id) => id !== h.propertyId))}
                      >
                        {t("إزالة", "Remove")}
                      </Button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {list && list.length > 0 && (
            <p className="text-sm font-semibold text-muted-foreground">
              {t("عدد الفنادق", "Hotels found")} · {list.length}
            </p>
          )}
          {list?.length === 0 && !failed && (
            <div className="stay-empty">
              <CalendarCheck size={29} aria-hidden="true" />
              <p>
                {rows?.length
                  ? section === "saved" && !saved.length
                    ? t("احفظ فندقًا من قائمة الفنادق ليظهر هنا.", "Save a hotel to see it here.")
                    : t("لا توجد نتائج لهذا البحث.", "No matches.")
                  : t(
                      "لا توجد فنادق متاحة للحجز الإلكتروني حاليًا.",
                      "No hotels are currently open for online requests.",
                    )}
              </p>
              {(term || only || favoritesOnly) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    search("");
                    filter(false);
                    showSaved(false);
                  }}
                >
                  {t("مسح عوامل التصفية", "Clear filters")}
                </Button>
              )}
            </div>
          )}
          <div className="grid gap-5 xl:grid-cols-2">
            {list?.map((h) => (
              <article
                key={h.propertyId}
                className="stay-card flex min-w-0 flex-col gap-3 rounded-3xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-lg"
              >
                {h.images[0] && <Picture item={h.images[0]} />}
                <h3 className="text-xl font-bold">{h.name}</h3>
                {h.facilities && (
                  <p className="line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
                    {h.facilities}
                  </p>
                )}
                {favorite(h.propertyId)}
                {rows && rows.length > 1 && (
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4">
                    <input
                      type="checkbox"
                      className="size-5 accent-teal-700"
                      checked={comparison.includes(h.propertyId)}
                      disabled={compared.length >= 3 && !comparison.includes(h.propertyId)}
                      onChange={(e) =>
                        compare(
                          e.target.checked
                            ? [...comparison, h.propertyId]
                            : comparison.filter((id) => id !== h.propertyId),
                        )
                      }
                    />
                    {t("أضف للمقارنة", "Add to comparison")}
                  </label>
                )}
                {saved.includes(h.propertyId) && h.deals.length > 0 && (
                  <p className="font-semibold text-teal-800 dark:text-teal-300">
                    {t("عروض من فنادقك المفضلة", "Deals from your favorites")}
                  </p>
                )}
                <Button
                  className="min-h-12"
                  variant="outline"
                  onClick={() => openHotel({ propertyId: h.propertyId, companyId: h.companyId })}
                >
                  {t("صور الفندق والمرافق", "Hotel photos and facilities")}
                  {h.deals.length > 2 &&
                    " · " + t("كل العروض", "All deals") + " (" + h.deals.length + ")"}
                </Button>
                {h.deals.slice(0, 2).map((d) => (
                  <div key={d.id} className="space-y-1 rounded-xl bg-amber-50 p-4 text-amber-950">
                    <strong>{d.title}</strong>
                    <p>{d.room}</p>
                    <p className="break-words">{d.description}</p>
                    <b className="text-xl">
                      {formatMinorUnits(d.price, h.currency, ar ? "ar" : "en")}
                    </b>{" "}
                    {t("لليلة تقريبًا", "estimated per night")}
                    <p className="text-sm">
                      {t("الحد الأدنى لليالي", "Minimum nights")} {d.min} ·{" "}
                      {t("ينتهي العرض", "Offer ends")}{" "}
                      {new Date(d.ends).toLocaleDateString(ar ? "ar" : "en")}
                    </p>
                  </div>
                ))}
                <Button
                  className="mt-auto min-h-12"
                  onClick={() => {
                    const target = { companyId: h.companyId, propertyId: h.propertyId };
                    if (token) {
                      openHotel(target);
                      requestAnimationFrame(() =>
                        document.getElementById("stay-enquiry")?.scrollIntoView({ block: "start" }),
                      );
                    } else
                      location.assign(
                        "/book?" + new URLSearchParams(target).toString() + "#guest-new-booking",
                      );
                  }}
                >
                  {token
                    ? t("تحقق من الإتاحة", "Check availability")
                    : t("دخول أو إنشاء حساب للحجز", "Sign in or register")}
                </Button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
export function Destination({ ar, token, scope }: { ar: boolean; token: string; scope: Scope }) {
  const [bank, set] = useState<{ iban?: string | undefined; beneficiary?: string | undefined }>(),
    [busy, lock] = useState(false),
    [message, notice] = useState("");
  const t = (a: string, b: string) => (ar ? a : b);
  async function run(command: object) {
    lock(true);
    notice("");
    try {
      set(
        z
          .object({ iban: z.string().optional(), beneficiary: z.string().optional() })
          .parse(await post({ ...scope, action: "destination", command }, token)),
      );
      if ("op" in command && command.op !== "read")
        notice(t("تم تحديث بيانات الحساب", "Account details refreshed"));
    } catch {
      notice(t("تحقق من الآيبان وصلاحية المالك", "Check IBAN and owner access"));
    } finally {
      lock(false);
    }
  }
  return (
    <details
      open
      className="rounded-xl border p-3"
      onToggle={(e) => {
        if (e.currentTarget.open && !bank && !busy) void run({ op: "read" });
      }}
    >
      <summary>{t("حساب تحويلات النزلاء", "Guest bank transfers")}</summary>
      {bank && (
        <form
          key={bank.iban ?? "empty"}
          className="grid gap-3 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              confirm(
                t(
                  "تأكيد الحساب الذي سيظهر للنزلاء بعد تأكيد الحجز؟",
                  "Confirm the account shown for confirmed bookings?",
                ),
              )
            )
              void run({ op: "save", iban: f.get("iban"), beneficiary: f.get("beneficiary") });
          }}
        >
          <label>
            {t("اسم المستفيد", "Beneficiary")}
            <Input name="beneficiary" required maxLength={100} defaultValue={bank.beneficiary} />
          </label>
          <label>
            IBAN
            <Input name="iban" required dir="ltr" maxLength={45} defaultValue={bank.iban} />
          </label>
          <Button disabled={busy}>{t("حفظ الحساب", "Save account")}</Button>
          {bank.iban && (
            <Button
              type="button"
              disabled={busy}
              variant="outline"
              onClick={() => {
                if (confirm(t("إيقاف التحويلات؟", "Disable transfers?")))
                  void run({ op: "disable" });
              }}
            >
              {t("إيقاف التحويل", "Disable transfers")}
            </Button>
          )}
        </form>
      )}
      <p role="status">{message}</p>
    </details>
  );
}

export function Explorer({ ar }: { ar: boolean }) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [section, navigate] = useState("market");
  useEffect(() => {
    const sync = () => {
      if (location.hash === "#guest-signin") {
        const el = document.getElementById("guest-signin");
        if (el instanceof HTMLDetailsElement) {
          el.open = true;
          el.scrollIntoView({ block: "center" });
        }
      }
      const id = location.hash.slice(7);
      navigate(
        ["saved", "deals", "trips", "alerts", "stay", "profile", "reservations"].includes(id)
          ? id
          : "market",
      );
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [value, login] = useGuestSession();
  const token = value ?? "",
    [reveal, showPassword] = useState(false),
    [create, mode] = useState(false),
    [message, notice] = useState(""),
    [busy, lock] = useState(false);
  return (
    <div className="space-y-4">
      {token ? (
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={async () => {
              const key = token;
              login(null);
              try {
                await disableLocalPush(undefined, key).catch(() => false);
                const r = await fetch("/api/auth/logout", {
                  method: "POST",
                  headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
                  body: "{}",
                });
                if (!r.ok) throw Error();
              } catch {
                notice(t("تعذر تأكيد إنهاء الجلسة", "Session revocation not confirmed"));
              }
            }}
          >
            {t("خروج", "Sign out")}
          </Button>
        </div>
      ) : (
        <details id="guest-signin" className="stay-access">
          <summary>
            <UserRound size={19} />
            <span>
              {t(
                "دخول النزيل أو إنشاء حساب بدون حجز",
                "Guest login or registration without a booking",
              )}
            </span>
            <ChevronDown size={18} />
          </summary>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget);
              const credentials = {
                email: String(f.get("email")).trim(),
                password: f.get("password"),
              };
              lock(true);
              notice("");
              try {
                if (create) {
                  await post({ action: "marketSignup", ...credentials });
                  notice(
                    t(
                      "راجع بريدك لتأكيد الحساب ثم سجّل الدخول.",
                      "Check your email to confirm and sign in.",
                    ),
                  );
                  mode(false);
                } else {
                  const r = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ...credentials, portal: "guest" }),
                  });
                  if (!r.ok) throw Error();
                  login(
                    z.object({ accessToken: z.string().min(1) }).parse(await r.json()).accessToken,
                  );
                }
              } catch {
                notice(
                  t(
                    "تعذر إكمال العملية. راجع البريد وكلمة المرور وتأكيد الحساب.",
                    "Check your credentials and email confirmation.",
                  ),
                );
              } finally {
                lock(false);
              }
            }}
          >
            <label>
              {t("البريد الإلكتروني", "Email")}
              <Input required type="email" name="email" autoComplete="email" />
            </label>
            <label>
              {create
                ? t("كلمة المرور · ١٢ حرفًا على الأقل", "Password · 12 characters minimum")
                : t("كلمة المرور", "Password")}
              <span className="relative block">
                <Input
                  className="pe-12"
                  required
                  type={reveal ? "text" : "password"}
                  name="password"
                  minLength={create ? 12 : 1}
                  autoComplete={create ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 end-0 grid w-11 place-items-center"
                  aria-label={
                    reveal
                      ? t("إخفاء كلمة المرور", "Hide password")
                      : t("إظهار كلمة المرور", "Show password")
                  }
                  onClick={() => showPassword(!reveal)}
                >
                  {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            <Button disabled={busy}>
              {create ? t("إنشاء حساب", "Create account") : t("دخول", "Sign in")}
            </Button>
            <Button
              disabled={busy}
              variant="outline"
              type="button"
              onClick={() => {
                mode(!create);
                notice("");
              }}
            >
              {create ? t("عندي حساب", "Already registered") : t("حساب جديد", "New account")}
            </Button>
          </form>
          {!create && <PasswordRecovery ar={ar} />}
        </details>
      )}
      {message && <p role="status">{message}</p>}
      {token ? (
        <div className="grid items-start gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <GuestNavigation ar={ar} section={section} onSelect={navigate} />
          <Market
            ar={ar}
            token={token}
            section={section}
            onExpired={() => {
              login(null);
              notice(t("انتهت الجلسة. سجّل الدخول مجددًا.", "Session expired. Sign in again."));
            }}
          />
        </div>
      ) : (
        <Market ar={ar} />
      )}
    </div>
  );
}
