import { DutyPass } from "@/components/property/duty-pass";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3, RefreshCw, Users, Timer, Coffee, WifiOff } from "lucide-react";
import {
  snapshot,
  recordedStates,
  states,
  duration,
  activity,
  teamRequest,
  type Member,
} from "@/lib/team-time";
import { statusNames, tones, useCounter } from "@/lib/team-display";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/team-time")({ component: Team });
function Team() {
  const { locale } = usePreferences();
  const { audience, choices, selected, token, restoring } = useWorkforceSession();
  const owner = audience === "platform",
    h = choices?.items.find((x) => x.property_id === selected);
  const ar = locale === "ar";
  if (restoring) return <p>{ar ? "جارٍ التحقق…" : "Checking…"}</p>;
  if (!token || (!owner && !(audience === "management" && h?.can_manage)))
    return (
      <p role="alert">
        {ar
          ? "يتطلب الدخول حساب المالك أو مدير الفندق واختيار الفندق."
          : "Sign in as platform owner or select a managed hotel."}
      </p>
    );
  return (
    <Dashboard
      key={token + selected}
      token={token}
      ar={ar}
      scope={owner ? null : { companyId: h!.company_id, propertyId: selected }}
    />
  );
}
const field = "min-h-11 max-w-full rounded-xl border bg-card px-3 text-sm";
function Dashboard({
  token,
  ar,
  scope,
}: {
  token: string;
  ar: boolean;
  scope: { companyId: string; propertyId: string } | null;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [days, day] = useState(0),
    [filter, choose] = useState(""),
    [term, search] = useState(""),
    [mode, pick] = useState(""),
    [notice, say] = useState(""),
    [saving, lock] = useState(false);
  const [key] = useState(() => crypto.randomUUID());
  const q = useQuery({
    queryKey: ["team-time", key, days],
    queryFn: async () =>
      snapshot.parse(
        await teamRequest(
          token,
          scope
            ? { ...scope, action: "teamTime", command: { op: "board", days } }
            : { action: "teamBoard", days },
        ),
      ),
    retry: false,
    gcTime: 0,
    refetchInterval: days ? false : 20000,
  });
  const now = useCounter(),
    elapsed = days ? 0 : Math.max(0, now - q.dataUpdatedAt);
  const all = q.data?.items ?? [],
    hotels = new Map(all.map((r) => [r.property, r])),
    hotel = hotels.get(filter) || (!filter && hotels.size === 1 ? all[0] : undefined);
  const rows = all
    .filter(
      (r) =>
        (!filter || r.property === filter) &&
        [r.name, r.hotel, r.worker.slice(0, 8)]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    )
    .map((r) => ({ r, a: activity(r, elapsed) }));
  const review = (a: ReturnType<typeof activity>) => a.overdue || a.late;
  const visible = rows.filter(
    ({ a, r }) =>
      !mode ||
      (mode === "review"
        ? review(a)
        : mode === "rest"
          ? ["meal", "break"].includes(a.current)
          : mode === "in"
            ? !!a.open
            : mode === "connected"
              ? ["online", "available", "busy"].includes(a.current)
              : !!r.last && mode === a.current),
  );
  const cards = [
    ["", Users, t("سجلات الفريق", "Staff records"), rows.length, "bg-indigo-100 text-indigo-900"],
    [
      "connected",
      Clock3,
      t("متصلون", "Online"),
      rows.filter((x) => ["online", "available", "busy"].includes(x.a.current)).length,
      "bg-teal-100 text-teal-900",
    ],
    [
      "rest",
      Coffee,
      t("في استراحة", "On break"),
      rows.filter((x) => ["break", "meal"].includes(x.a.current)).length,
      "bg-amber-100 text-amber-900",
    ],
    [
      "offline",
      WifiOff,
      t("غير متصل", "Offline"),
      rows.filter((x) => x.r.last && x.a.current === "offline").length,
      "bg-slate-200 text-slate-900",
    ],
    [
      "review",
      Timer,
      t("تحتاج مراجعة", "Review"),
      rows.filter((x) => review(x.a)).length,
      "bg-rose-100 text-rose-900",
    ],
  ] as const;
  async function policy(h: Member, hours: number) {
    if (
      !confirm(
        h.hotel +
          " · " +
          (hours
            ? t(
                "السماح ببدء دوام ذاتي بدون جدول لعدد ساعات",
                "Allow unscheduled self check-in for hours",
              ) +
              " " +
              hours
            : t("إيقاف الدوام المرن", "Disable flexible shifts")) +
          "؟",
      )
    )
      return;
    lock(true);
    say("");
    try {
      const result = await teamRequest(token, {
        action: "teamTime",
        companyId: h.company,
        propertyId: h.property,
        command: { op: "policy", hours },
      });
      if ((result as { hours: number }).hours !== hours) throw Error();
      await q.refetch();
      say(t("تم حفظ سياسة الفندق", "Hotel policy saved"));
    } catch {
      say(t("تعذر تأكيد حفظ السياسة", "Could not confirm policy"));
    } finally {
      lock(false);
    }
  }
  return (
    <div className="mx-auto max-w-7xl space-y-4 p-2 md:p-5" dir={ar ? "rtl" : "ltr"}>
      <Link className="font-bold underline" to={scope ? "/management/login" : "/platform/login"}>
        {t("العودة للإدارة", "Back to management")}
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-bl from-indigo-950 via-slate-900 to-teal-900 p-6 text-white">
        <div>
          <h1 className="text-2xl font-bold">
            {t("حضور الفريق وحالات العمل", "Team attendance & availability")}
          </h1>
          <p className="mt-2 text-sm">
            {days
              ? t("الحالات عند نهاية اليوم بتوقيت الفندق", "End of day · hotel time")
              : t(
                  "تحديث كل ٢٠ ثانية · التوقيت المحلي لكل فندق",
                  "Refresh every 20s · local hotel time",
                )}{" "}
            {q.data && new Date(q.data.at).toLocaleTimeString()}
          </p>
        </div>
        <Button variant="secondary" disabled={q.isFetching} onClick={() => void q.refetch()}>
          <RefreshCw size={17} />
          {t("تحديث", "Refresh")}
        </Button>
      </header>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          className="min-h-11"
          type="search"
          aria-label={t("بحث الفريق", "Search team")}
          placeholder={t("ابحث بالموظف أو الفندق", "Employee or hotel")}
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label={t("الفندق", "Hotel")}
          className={field}
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            say("");
          }}
        >
          <option value="">{t("كل الفنادق", "All hotels")}</option>
          {Array.from(hotels.values()).map((h) => (
            <option key={h.property} value={h.property}>
              {h.hotel}
            </option>
          ))}
        </select>
        <select
          aria-label={t("اليوم", "Day")}
          className={field}
          value={days}
          onChange={(e) => day(+e.target.value)}
        >
          {Array.from({ length: 7 }, (_, i) => (
            <option key={i} value={i}>
              {i === 0
                ? t("اليوم", "Today")
                : i === 1
                  ? t("أمس", "Yesterday")
                  : t("منذ " + i + " أيام", i + " days ago")}
            </option>
          ))}
        </select>
        <select
          aria-label={t("حالة الفريق", "Team status")}
          className={field}
          value={mode}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">{t("كل الحالات", "All states")}</option>
          {cards
            .slice(1)
            .filter((x) => x[0] !== "offline")
            .map(([id, , label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
          <option value="in">{t("لم يسجلوا الانصراف", "Open punch")}</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {statusNames[s][ar ? 0 : 1]}
            </option>
          ))}
        </select>
      </div>
      {q.isError ? (
        <p role="alert">
          {t(
            "تعذرت قراءة الحضور. تحقق من الصلاحيات والاتصال.",
            "Could not load attendance. Check access and connection.",
          )}
        </p>
      ) : !q.data ? (
        <p>{t("جارٍ تحميل الفريق…", "Loading…")}</p>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {cards.map(([id, Icon, label, n, color]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => pick(mode === id ? "" : id)}
                className={
                  "rounded-2xl border bg-card p-4 text-start " +
                  (mode === id ? "ring-2 ring-indigo-500" : "")
                }
              >
                <Icon className={"mb-2 size-9 rounded-xl p-2 " + color} />
                <strong className="block text-2xl">{n}</strong>
                {label}
              </button>
            ))}
          </section>
          {!days && (
            <details className="rounded-2xl border bg-card p-4">
              <summary className="cursor-pointer font-bold">
                {t("إعداد الدوام المرن", "Flexible shift policy")} ·{" "}
                {hotel ? hotel.hotel : t("اختر فندقًا", "Choose a hotel")}
              </summary>
              <p className="my-3 text-sm">
                {t(
                  "اختر المدة مرة واحدة للسماح ببدء وردية عند عدم وجود جدول. وردية مرنة واحدة في اليوم دون تداخل أو إجازة معتمدة. الانصراف يحتاج تأكيدًا.",
                  "Allow one on-demand shift per day without conflicting schedules or approved leave. Clock-out requires confirmation.",
                )}
              </p>
              {hotel && (
                <select
                  aria-label={t("مدة الدوام المرن", "Flexible hours")}
                  disabled={saving}
                  className={field}
                  value={hotel.flex}
                  onChange={(e) => void policy(hotel, +e.target.value)}
                >
                  {[0, 4, 6, 8, 9, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {n ? n + t(" ساعات", " hours") : t("جدول مسبق فقط", "Scheduled only")}
                    </option>
                  ))}
                </select>
              )}
              <span role="status">{notice}</span>
            </details>
          )}
          <p className="text-sm text-muted-foreground">
            {t(
              "اضغط على اسم الموظف لإصدار كود الحضور من حساب المالك. الحالة «متصل» فقط تسمح باستقبال المحادثات أثناء الدوام المؤكّد حسب الصلاحية. الاستراحات والمهام المعلنة منفصلة. لا يُخصم انقطاع الاتصال من الحضور الرسمي. اضغط على موظف لعرض السجل.",
              "Open a staff record to issue a code as owner. Only verified online staff can receive authorized chats. Declared breaks and tasks are separate. Disconnection never deducts attendance. Select a person for the timeline.",
            )}
          </p>
          {!visible.length && (
            <p className="rounded-2xl border p-8 text-center">
              {t("لا يوجد موظفون مطابقون", "No matching staff")}
            </p>
          )}
          {visible.map(({ r, a }) => {
            const fmt = (v: number | string) =>
              new Date(v).toLocaleTimeString(ar ? "ar" : "en", {
                timeZone: r.zone,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              });
            return (
              <details
                key={r.property + r.worker}
                className="rounded-2xl border bg-card p-4 shadow-sm"
              >
                <summary className="grid cursor-pointer gap-3 lg:grid-cols-[1fr_1fr_2fr] lg:items-center">
                  <div>
                    <strong>{r.name || t("حساب", "Account") + " " + r.worker.slice(0, 8)}</strong>
                    <div className="text-sm text-muted-foreground">
                      {r.hotel} · {r.manager ? t("مدير", "Manager") : t("موظف", "Staff")} · {r.day}
                    </div>
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-2 font-bold">
                      <span className={"size-3 rounded-full " + tones[a.current]} />
                      {r.last
                        ? statusNames[a.current][ar ? 0 : 1]
                        : t("لم يُرصد اتصال", "Not observed")}{" "}
                      <bdi className="font-mono">
                        {a.elapsed === null ? "—" : duration(a.elapsed)}
                      </bdi>
                    </span>
                    <p className="text-sm">
                      {a.overdue
                        ? t("تجاوز نهاية الوردية", "Overdue checkout")
                        : a.open
                          ? t("مسجل حضور", "Clocked in")
                          : a.late
                            ? t("وردية دون حضور", "Missing punch")
                            : a.due
                              ? t("موعد الحضور", "Due")
                              : t("خارج الدوام", "Off shift")}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      [t("متصل", "Online"), a.connected],
                      [t("استراحة", "Breaks"), a.rest],
                      [t("انقطاع", "Offline"), a.totals.offline],
                      [t("حضور رسمي", "Attendance"), a.official],
                    ].map(([label, n]) => (
                      <div className="rounded-xl bg-muted p-2" key={label}>
                        <span className="block text-xs">{label}</span>
                        <bdi className="font-mono text-sm font-bold">{duration(Number(n))}</bdi>
                      </div>
                    ))}
                  </div>
                </summary>
                <div className="mt-4 space-y-3 border-t pt-3 text-sm">
                  {!scope && days === 0 && (
                    <DutyPass
                      token={token}
                      now={Date.parse(r.end) + elapsed}
                      r={r}
                      ar={ar}
                      refresh={() => q.refetch()}
                    />
                  )}
                  <p className="rounded-xl bg-muted p-3">
                    {t("مهام الغرف المكتملة", "Completed room tasks")}{" "}
                    <strong>{r.completed}</strong> ·{" "}
                    {t("متوسط التنفيذ من بدء المهمة", "Average from start")}{" "}
                    <bdi>{r.avgSeconds === null ? "—" : duration(r.avgSeconds * 1000)}</bdi> ·{" "}
                    {t("مهمات واجتماعات وتدريب", "Field, meetings & training")}{" "}
                    <bdi>{duration(a.other)}</bdi>
                  </p>
                  {r.shifts.map((s) => (
                    <div key={s.id}>
                      {s.flex ? t("مرنة", "Flex") : t("مجدولة", "Scheduled")} · {fmt(s.start)} –{" "}
                      {fmt(s.end)} · {t("حضور", "In")} {s.in ? fmt(s.in) : "—"} ·{" "}
                      {t("انصراف", "Out")} {s.out ? fmt(s.out) : "—"}
                    </div>
                  ))}
                  <div className="flex gap-3 flex-wrap">
                    {recordedStates
                      .filter((s) => a.totals[s] > 0)
                      .map((s) => (
                        <span key={s}>
                          <span className={"inline-block size-2 rounded-full " + tones[s]} />{" "}
                          {statusNames[s][ar ? 0 : 1]} <bdi>{duration(a.totals[s])}</bdi>
                        </span>
                      ))}
                  </div>
                  <div className="flex h-3 overflow-hidden rounded-full">
                    {a.timeline.map((v, i) => (
                      <span
                        key={i}
                        style={{ flexGrow: v.to - v.from }}
                        className={tones[v.state]}
                        title={statusNames[v.state][ar ? 0 : 1] + " " + duration(v.to - v.from)}
                      />
                    ))}
                  </div>
                  <p>
                    {t(
                      "من أول حالة مسجلة خلال اليوم. انقطاع الاتصال يُحتسب بعد ٩٠ ثانية. أوقات الوجبة ضمن الاستراحة.",
                      "From the first observed period of the day. Offline after 90s. Meals count as breaks.",
                    )}
                  </p>
                  <ol className="max-h-60 overflow-y-auto">
                    {a.timeline.map((v, i) => (
                      <li className="flex flex-wrap justify-between gap-2 border-b py-2" key={i}>
                        <strong>{statusNames[v.state][ar ? 0 : 1]}</strong>
                        <span>
                          {fmt(v.from)} – {fmt(v.to)}
                        </span>
                        <bdi>{duration(v.to - v.from)}</bdi>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            );
          })}
        </>
      )}
    </div>
  );
}
