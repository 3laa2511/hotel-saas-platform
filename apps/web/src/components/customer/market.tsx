import { Gallery, Picture, photo } from "./showcase";
import { CustomerPushSettings, disableLocalPush } from "./customer-push-settings";
import { Heart } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { z } from "zod";
import { Toaster, toast } from "sonner";
import { Hotel, Tag, Bell } from "lucide-react";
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
export function Market({ ar, token, scope }: { ar: boolean; token?: string; scope?: Scope }) {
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
  function openHotel(target?: Scope) {
    const u = new URL(location.href);
    if (target) {
      u.searchParams.set("hotel", target.propertyId);
      u.searchParams.set("group", target.companyId);
    } else {
      u.searchParams.delete("hotel");
      u.searchParams.delete("group");
    }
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
  const list = rows
    ?.slice()
    .sort((a, b) => Number(saved.includes(b.propertyId)) - Number(saved.includes(a.propertyId)))
    .filter(
      (h) =>
        (!favoritesOnly || saved.includes(h.propertyId)) &&
        (!only || h.deals.length) &&
        [h.name, ...h.deals.flatMap((d) => [d.title, d.room])]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    );
  const current = rows?.find(
    (h) => h.propertyId === selected?.propertyId && h.companyId === selected?.companyId,
  );
  return (
    <section className="space-y-4 rounded-3xl border bg-card p-4 sm:p-6">
      <Toaster position="top-center" />
      <div className="rounded-2xl bg-gradient-to-bl from-teal-800 to-slate-900 p-5 text-white">
        <Hotel className="mb-3" />
        <h2 className="text-2xl font-bold">
          {t("فين تحب تقيم؟", "Where would you like to stay?")}
        </h2>
        <p className="mt-2 text-sm">
          {t(
            "اختر الفندق وشاهد السعر الإجمالي قبل إرسال الطلب.",
            "Choose a hotel and check your stay total before requesting a room.",
          )}
        </p>
      </div>
      {token && enabled !== undefined && (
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
      {enabled && (
        <p role="status" className="rounded-xl bg-teal-50 p-3 text-teal-900">
          {t("عروض سارية على المنصة", "Active platform offers")} ·{" "}
          {rows?.reduce((n, h) => n + h.deals.length, 0) ?? "…"}
        </p>
      )}
      {failed && (
        <p role="alert">
          {t("تعذر التحديث", "Refresh failed")}{" "}
          <Button variant="outline" onClick={() => retry((v) => v + 1)}>
            {t("إعادة المحاولة", "Retry")}
          </Button>
        </p>
      )}
      {enabled && token && rows?.[0] && (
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
      {current && selected ? (
        <>
          <Button variant="outline" onClick={() => openHotel()}>
            {t("كل الفنادق", "All hotels")}
          </Button>
          <h3 className="text-xl font-bold">{current.name}</h3>
          {favorite(current.propertyId)}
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
          {token ? (
            <WebBooking key={selected.propertyId} ar={ar} token={token} scope={selected} />
          ) : (
            <Button
              onClick={() =>
                location.assign(
                  "/book?" + new URLSearchParams(selected).toString() + "#guest-new-booking",
                )
              }
            >
              {t("دخول أو إنشاء حساب للحجز", "Sign in or register")}
            </Button>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {token && (
              <Button
                className="h-12"
                variant={favoritesOnly ? "default" : "outline"}
                aria-pressed={favoritesOnly}
                onClick={() => showSaved(!favoritesOnly)}
              >
                {t("المفضلة", "Favorites")} ({saved.length})
              </Button>
            )}
            <Input
              className="h-12 min-w-0 flex-1 basis-48"
              type="search"
              aria-label={t("بحث الفنادق", "Hotel search")}
              placeholder={t("اسم الفندق أو العرض أو الغرفة", "Hotel, offer or room")}
              value={term}
              onChange={(e) => search(e.target.value)}
            />
            <Button
              className="h-12"
              aria-pressed={only}
              variant={only ? "default" : "outline"}
              onClick={() => filter(!only)}
            >
              <Tag />
              {t("العروض فقط", "Deals only")}
            </Button>
          </div>
          {!rows && !failed && <p>{t("جارٍ تحميل الفنادق…", "Loading hotels…")}</p>}
          {list?.length === 0 && (
            <p>
              {rows?.length
                ? t("لا توجد نتائج لهذا البحث.", "No matches.")
                : t(
                    "لا توجد فنادق متاحة للحجز الإلكتروني حاليًا.",
                    "No hotels are currently open for online requests.",
                  )}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {list?.map((h) => (
              <article
                key={h.propertyId}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border p-4"
              >
                {h.images[0] && <Picture item={h.images[0]} />}
                <h3 className="text-xl font-bold">{h.name}</h3>
                {favorite(h.propertyId)}
                {saved.includes(h.propertyId) && h.deals.length > 0 && (
                  <p className="font-semibold text-teal-700">
                    {t("عروض من فنادقك المفضلة", "Deals from your favorites")}
                  </p>
                )}
                <Button
                  className="min-h-12"
                  variant="outline"
                  onClick={() => openHotel({ propertyId: h.propertyId, companyId: h.companyId })}
                >
                  {t("صور الفندق والمرافق", "Hotel photos and facilities")}
                </Button>
                {h.deals.map((d) => (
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
                    if (token) openHotel(target);
                    else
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
      notice(t("تم تحديث بيانات الحساب", "Account details refreshed"));
    } catch {
      notice(t("تحقق من الآيبان وصلاحية المالك", "Check IBAN and owner access"));
    } finally {
      lock(false);
    }
  }
  return (
    <details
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
  const [token, login] = useState(""),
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
              login("");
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
        <details className="rounded-2xl border bg-card p-5">
          <summary className="cursor-pointer text-lg font-bold">
            {t(
              "دخول النزيل أو إنشاء حساب بدون حجز",
              "Guest login or registration without a booking",
            )}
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
              <Input
                required
                type="password"
                name="password"
                minLength={create ? 12 : 1}
                autoComplete={create ? "new-password" : "current-password"}
              />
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
        </details>
      )}
      {message && <p role="status">{message}</p>}
      <Market key={token ? "private" : "public"} ar={ar} {...(token ? { token } : {})} />
    </div>
  );
}
