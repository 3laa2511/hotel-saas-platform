import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, RefreshCw, Users, Search, CalendarDays, SearchX } from "lucide-react";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { readDemand } from "@/services/live-workspace";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/live-demand")({ component: Demand });
const labels: Record<string, [string, string]> = {
  pool: ["مسبح", "Pool"],
  parking: ["مواقف", "Parking"],
  breakfast: ["إفطار", "Breakfast"],
  suite: ["غرفة وصالة", "One bedroom"],
  family: ["إقامة عائلية", "Family"],
  home: ["الصفحة العامة", "Public site"],
  access: ["بوابات الدخول", "Portals"],
  work: ["التشغيل", "Operations"],
  browse: ["تصفح الفنادق", "Explore"],
  saved: ["المفضلة", "Saved"],
  offers: ["تصفح العروض", "Offers"],
  hotel: ["تفاصيل الفندق", "Hotel details"],
  booking: ["اختيار تواريخ الحجز", "Selecting dates"],
  room: ["نوع غرفة", "Room type"],
  amenity: ["مرافق", "Amenities"],
  deal: ["اسم عرض", "Deal title"],
  name: ["اسم فندق", "Hotel name"],
  empty: ["بحث بلا نتائج", "No results"],
  search: ["بحث آخر", "Other searches"],
  stay: ["الإقامة والحساب", "Stay & account"],
  alerts: ["التنبيهات", "Alerts"],
  compare: ["المقارنة", "Comparison"],
};
const searches = [
  "pool",
  "parking",
  "breakfast",
  "suite",
  "family",
  "room",
  "amenity",
  "name",
  "deal",
  "search",
  "empty",
];
function Demand() {
  const { locale } = usePreferences(),
    ar = locale === "ar",
    t = (a: string, b: string) => (ar ? a : b);
  const { token, audience, restoring } = useWorkforceSession();
  if (restoring) return <p>{t("جارٍ التحقق…", "Checking…")}</p>;
  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 md:p-8" dir={ar ? "rtl" : "ltr"}>
      <Link to="/platform/login" className="font-semibold underline">
        {t("العودة لإدارة المنصة", "Back to platform")}
      </Link>
      {token && audience === "platform" ? (
        <Panel key={token} token={token} t={t} />
      ) : (
        <p>{t("سجّل الدخول بصلاحية مالك المنصة.", "Platform owner sign-in required.")}</p>
      )}
    </main>
  );
}
function Panel({ token, t }: { token: string; t: (a: string, b: string) => string }) {
  const [auto, setAuto] = useState(true),
    [trend, setTrend] = useState<{ at: number; n: number }[]>([]);
  const { data, isError, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["live-demand"],
    queryFn: () => readDemand(token),
    refetchInterval: auto ? 15000 : false,
    retry: false,
    gcTime: 0,
  });
  useEffect(() => {
    if (data) setTrend((old) => [...old.slice(-39), { at: dataUpdatedAt, n: data.total }]);
  }, [data, dataUpdatedAt]);
  const clock = (at: number) => new Date(at).toLocaleTimeString();
  const peak = Math.max(1, ...trend.map((p) => p.n));
  const kinds = data?.kinds ?? {},
    entries = Object.entries(kinds).sort((a, b) => b[1] - a[1]);
  const seeking = entries.reduce((n, [k, v]) => n + (searches.includes(k) ? v : 0), 0);
  function bars(title: string, items: [string, number][], color: string) {
    const max = Math.max(1, ...items.map((i) => i[1]));
    return (
      <article className="min-w-0 rounded-3xl border bg-card p-5 shadow-sm">
        <h2 className="mb-5 text-lg font-bold">{title}</h2>
        {!items.length && (
          <p className="text-sm text-muted-foreground">
            {t("لا يوجد نشاط حاليًا", "No current activity")}
          </p>
        )}
        <div className="max-h-80 space-y-4 overflow-auto">
          {items.map(([label, n], i) => (
            <div key={i}>
              <div className="flex justify-between gap-3 text-sm">
                <bdi className="break-words">{label}</bdi>
                <strong>{n}</strong>
              </div>
              <div className="mt-2 h-2 rounded-full bg-muted">
                <div
                  className={"h-full rounded-full motion-safe:transition-all " + color}
                  style={{ width: (n / max) * 100 + "%" }}
                />
              </div>
            </div>
          ))}
        </div>
      </article>
    );
  }
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-bl from-slate-950 via-slate-900 to-teal-900 p-6 text-white">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold">
            <Activity className="text-emerald-300" />
            {t("النشاط المباشر", "Live demand")}
          </h1>
          <p className="mt-3 text-sm text-slate-100">
            {dataUpdatedAt > 0 && clock(dataUpdatedAt)} ·{" "}
            {auto ? t("تحديث كل ١٥ ثانية", "Every 15 seconds") : t("التحديث متوقف", "Paused")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setAuto(!auto)}>
            {auto ? t("إيقاف مؤقت", "Pause") : t("استئناف", "Resume")}
          </Button>
          <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()}>
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
            {t("تحديث", "Refresh")}
          </Button>
        </div>
      </header>
      {isError ? (
        <p role="alert">
          {t(
            "تعذر تحديث النشاط. تحقق من اتصالك وصلاحية الجلسة.",
            "Cannot refresh. Check your connection and session.",
          )}
        </p>
      ) : !data ? (
        <p>{t("جارٍ قراءة النشاط…", "Loading…")}</p>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(
              [
                [
                  Users,
                  t("متصفحات نشطة", "Active browsers"),
                  data.total,
                  "bg-teal-100 text-teal-900",
                ],
                [Search, t("يبحثون الآن", "Searching"), seeking, "bg-blue-100 text-blue-900"],
                [
                  CalendarDays,
                  t("يختارون التواريخ", "Selecting dates"),
                  kinds["booking"] ?? 0,
                  "bg-violet-100 text-violet-900",
                ],
                [
                  SearchX,
                  t("بلا نتائج", "No results"),
                  kinds["empty"] ?? 0,
                  "bg-amber-100 text-amber-900",
                ],
              ] as const
            ).map(([Icon, name, n, color]) => (
              <div key={name} className="rounded-3xl border bg-card p-4">
                <Icon className={"mb-3 size-10 rounded-xl p-2 " + color} />
                <strong className="block text-3xl tabular-nums">{n}</strong>
                <span className="text-sm">{name}</span>
              </div>
            ))}
          </section>
          <section className="rounded-3xl border bg-card p-5">
            <h2 className="font-bold">
              {t("النشاط منذ فتح اللوحة · آخر ٤٠ قراءة", "Since opening · last 40 readings")}
            </h2>
            <div dir="ltr" className="mt-4 flex h-24 items-end gap-1">
              {trend.map(({ at, n }) => (
                <button
                  key={at}
                  title={clock(at) + " · " + n}
                  aria-label={clock(at) + " · " + n}
                  className="group relative max-w-10 flex-1 rounded-t-md bg-teal-600 hover:bg-blue-600"
                  style={{ height: n ? (100 * n) / peak + "%" : "2px" }}
                >
                  <span className="absolute bottom-full left-0 hidden rounded-lg bg-slate-900 px-2 text-xs text-white group-hover:block group-focus:block">
                    {n}
                  </span>
                </button>
              ))}
            </div>
            <div dir="ltr" className="mt-2 flex justify-between text-xs">
              {trend[0] && clock(trend[0].at)}
              <span>{clock(dataUpdatedAt)}</span>
            </div>
          </section>
          <section className="grid gap-4 lg:grid-cols-3">
            {bars(
              t("عن ماذا يبحثون؟", "Search interests"),
              entries.filter(([k]) => searches.includes(k)).map(([k, n]) => [t(...labels[k]!), n]),
              "bg-blue-600",
            )}
            {bars(
              t("الفنادق محل الاهتمام", "Hotel interest"),
              data.hotels.map((h) => [h.label, h.n]),
              "bg-teal-600",
            )}
            {bars(
              t("أين يتصفحون؟", "Other activity"),
              entries.filter(([k]) => !searches.includes(k)).map(([k, n]) => [t(...labels[k]!), n]),
              "bg-violet-600",
            )}
          </section>
          <p className="text-sm leading-7 text-muted-foreground">
            {t(
              "تقدير للمتصفحات الظاهرة خلال آخر ٩٠ ثانية. يُحسب آخر نشاط لكل متصفح. يشمل اهتمام الفندق فتح صفحته واختيار التواريخ والبحث بنتيجة واحدة. يُصنّف البحث على الجهاز دون إرسال النص.",
              "Estimates for visible browsers in the last 90 seconds. One latest activity per browser. Hotel interest includes details, date selection and single-result searches. Queries are classified locally.",
            )}
          </p>
        </>
      )}
    </>
  );
}
