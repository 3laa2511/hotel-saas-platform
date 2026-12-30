import { useEffect, useState } from "react";
import { Building2, BedDouble, CalendarClock, Inbox, RefreshCw, LogIn } from "lucide-react";
import { readPortfolio } from "@/services/live-workspace";
import { searchKey } from "@/lib/daily-work";
import type { Portfolio } from "@/lib/platform-directory";
import { Button } from "@/components/ui/button";

export function summarizePortfolio(companies: Portfolio["companies"]) {
  const rows = companies.flatMap((c) =>
    c.hotels.map((h) => ({
      ...h,
      company: c.name,
      companyId: c.id,
      enabled: c.active && h.active,
    })),
  );
  const active = rows.filter((h) => h.enabled);
  const sum = (field: "rooms" | "arrivals" | "pending" | "inHouse") =>
    active.reduce((n, h) => n + h[field], 0);
  return {
    rows,
    active: active.length,
    rooms: sum("rooms"),
    arrivals: sum("arrivals"),
    pending: sum("pending"),
    inHouse: sum("inHouse"),
  };
}
export function ExecutiveOverview({
  token,
  ar,
  onOpen,
  onManage,
  allowed,
}: {
  token: string;
  ar: boolean;
  onManage: (company: string, hotel: string) => void;
  onOpen: (id: string) => void;
  allowed: string[];
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, set] = useState<Portfolio>(),
    [error, fail] = useState(false),
    [version, refresh] = useState(0),
    [term, search] = useState(""),
    [only, filter] = useState(false),
    [company, select] = useState("");
  useEffect(() => {
    let live = true;
    set(undefined);
    fail(false);
    void readPortfolio(token)
      .then((d) => {
        if (live) set(d);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [token, version]);
  const selected = data?.companies.find((c) => c.id === company);
  const summary = summarizePortfolio(selected ? [selected] : (data?.companies ?? []));
  const list = summary.rows
    .filter(
      (h) =>
        (!only || (h.enabled && h.arrivals + h.pending > 0)) &&
        searchKey([h.name, h.company, h.code].join(" ")).includes(searchKey(term)),
    )
    .sort(
      (a, b) =>
        Number(b.enabled) - Number(a.enabled) || b.pending - a.pending || b.arrivals - a.arrivals,
    );
  return (
    <section className="min-w-0 space-y-4 rounded-3xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("المؤشرات التنفيذية", "Executive overview")}</h2>
        <Button
          type="button"
          variant="outline"
          disabled={!data && !error}
          onClick={() => refresh((v) => v + 1)}
        >
          <RefreshCw />
          {t("تحديث المؤشرات", "Refresh metrics")}
        </Button>
      </div>
      {error ? (
        <p role="alert">
          {t(
            "تعذر تحميل بيانات الفنادق. تحقق من الصلاحيات وأعد المحاولة.",
            "Unable to load properties. Check access and retry.",
          )}
        </p>
      ) : !data ? (
        <p role="status">{t("جارٍ تحميل الفنادق…", "Loading properties…")}</p>
      ) : !summary.rows.length && !selected ? (
        <p>
          {t(
            "أنشئ أول فندق لبدء متابعة التشغيل.",
            "Create your first hotel to begin tracking operations.",
          )}
        </p>
      ) : (
        <>
          <select
            className="min-h-11 max-w-full rounded-xl border bg-background px-3"
            aria-label={t("نطاق المؤشرات", "Metrics scope")}
            value={selected?.id ?? ""}
            onChange={(e) => {
              select(e.target.value);
              search("");
              filter(false);
            }}
          >
            <option value="">{t("جميع الشركات والفنادق", "All companies & hotels")}</option>
            {data.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-5">
            {(
              [
                [
                  Building2,
                  t("فنادق نشطة", "Active hotels"),
                  summary.active,
                  "bg-slate-900 text-white",
                ],
                [
                  BedDouble,
                  t("الغرف المسجلة", "Registered rooms"),
                  summary.rooms,
                  "bg-indigo-50 text-indigo-950",
                ],
                [
                  LogIn,
                  t("إقامات جارية", "In-house stays"),
                  summary.inHouse,
                  "bg-teal-50 text-teal-950",
                ],
                [
                  CalendarClock,
                  t("وصول متوقع اليوم", "Due today"),
                  summary.arrivals,
                  "bg-sky-50 text-sky-950",
                ],
                [
                  Inbox,
                  t("طلبات معلقة", "Pending requests"),
                  summary.pending,
                  "bg-amber-50 text-amber-950",
                ],
              ] as const
            ).map(([Icon, label, value, tone]) => (
              <div className={"grid gap-2 rounded-2xl p-4 " + tone} key={label}>
                <Icon size={20} />
                <strong className="text-2xl tabular-nums">{value}</strong>
                <span className="text-sm">{label}</span>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              "الأرقام للفنادق النشطة فقط. الوصول حسب التوقيت المحلي لكل فندق. البحث يصفّي القائمة فقط.",
              "Metrics cover active hotels. Arrivals use each hotel's local date. Search filters the list only.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              className="min-h-11 min-w-0 flex-1 rounded-xl border bg-background px-3"
              aria-label={t("بحث الفنادق والشركات", "Find hotels and companies")}
              placeholder={t("اسم الفندق أو الشركة أو الكود", "Hotel, company or code")}
              value={term}
              onChange={(e) => search(e.target.value)}
            />
            <Button
              type="button"
              aria-pressed={only}
              variant={only ? "default" : "outline"}
              onClick={() => filter(!only)}
            >
              {t("طلبات أو وصول اليوم", "Pending or due today")}
            </Button>
          </div>
          <div className="grid gap-3">
            {!list.length && <p>{t("لا توجد فنادق مطابقة", "No matching properties")}</p>}
            {list.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted/30 p-4"
              >
                <div className="min-w-0 wrap-anywhere">
                  <strong className="text-lg">{h.name}</strong>
                  <p className="my-1 text-sm font-semibold text-primary">
                    {h.rooms
                      ? t("الغرف المسجلة", "Registered rooms") + " · " + h.rooms
                      : t("لم تُضف غرف بعد", "No rooms yet")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {h.company} · <bdi>{h.code}</bdi>
                  </p>
                </div>
                {h.enabled ? (
                  <>
                    <p className="text-sm">
                      {t("إقامات", "Stays")} {h.inHouse} · {t("وصول", "Due")} {h.arrivals} ·{" "}
                      {t("معلق", "Pending")} {h.pending}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {allowed.includes(h.id) ? (
                        <Button type="button" onClick={() => onOpen(h.id)}>
                          {h.rooms
                            ? t("فتح الفندق", "Open hotel")
                            : t("استكمال إعداد الفندق", "Continue hotel setup")}
                        </Button>
                      ) : (
                        <span className="self-center text-sm text-muted-foreground">
                          {t("يتطلب التشغيل صلاحية للفندق", "Hotel access required")}
                        </span>
                      )}
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => onManage(h.companyId, h.id)}
                      >
                        {t("المالك والمديرون", "Owners & managers")}
                      </Button>
                    </div>
                  </>
                ) : (
                  <span>{t("غير نشط", "Inactive")}</span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
