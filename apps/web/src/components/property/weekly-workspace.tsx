import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Moon,
  Sun,
  Sunset,
  RefreshCw,
  ArrowUpRight,
  Plus,
  Send,
  AlarmClock,
  NotebookPen,
} from "lucide-react";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { readPortfolio } from "@/services/live-workspace";
import { teamRequest } from "@/lib/team-time";
import {
  dailyCoverage,
  weeklyData,
  weeklyCommand,
  wall,
  addDay,
  localDay,
  minutes,
  type Week,
  type Slot,
} from "@/lib/weekly";
type Page = "team-planner" | "my-week" | "my-tasks";
type Text = (ar: string, en: string) => string;
type Scope = { companyId: string; propertyId: string; label: string };
type Actions = {
  t: Text;
  data: Week;
  save: (command: object, success: string) => Promise<boolean>;
  busy: boolean;
  worker: string;
};
const field =
  "rounded-xl bg-background text-foreground border px-3 min-h-11 min-w-0 max-w-full text-sm";
const panel = "rounded-3xl border bg-card p-4 shadow-sm md:p-5";
const weekDays = [
  ["السبت", "Sat"],
  ["الأحد", "Sun"],
  ["الاثنين", "Mon"],
  ["الثلاثاء", "Tue"],
  ["الأربعاء", "Wed"],
  ["الخميس", "Thu"],
  ["الجمعة", "Fri"],
] as const;
const dayName = (i: number, t: Text) => t(weekDays[i]![0], weekDays[i]![1]);
const presets = [
  ["07:00", "15:00"],
  ["15:00", "23:00"],
  ["23:00", "07:00"],
] as const;
const color = [
  "bg-amber-100 text-amber-950",
  "bg-violet-100 text-violet-950",
  "bg-indigo-900 text-white",
];
const icons = [Sun, Sunset, Moon];
const tone = (time: string) => (time < "06:00" || time >= "21:00" ? 2 : time < "14:00" ? 0 : 1);
const span = (from: string, to: string) => (
  <bdi dir="ltr" className="font-mono text-sm font-bold">
    {from} – {to}
    {to < from ? " +1" : ""}
  </bdi>
);
export function WeeklyWorkspace({ page }: { page: Page }) {
  const { token, audience, selected, choices, restoring } = useWorkforceSession();
  const { locale } = usePreferences(),
    ar = locale === "ar";
  const t: Text = (a, b) => (ar ? a : b);
  const owner = page === "team-planner";
  const [key] = useState(() => crypto.randomUUID());
  const [hotel, choose] = useState("");
  const q = useQuery({
    queryKey: ["planner-hotels", key, !!token, audience],
    queryFn: () => readPortfolio(token!),
    enabled: !!token && owner && audience === "platform",
    gcTime: 0,
    retry: false,
  });
  const hotels = owner
    ? (q.data?.companies
        .filter((c) => c.active)
        .flatMap((c) =>
          c.hotels
            .filter((h) => h.active)
            .map((h) => ({ propertyId: h.id, companyId: c.id, label: c.name + " · " + h.name })),
        ) ?? [])
    : (choices?.items
        .filter((h) => h.property_id === selected && h.can_self)
        .map((h) => ({
          propertyId: h.property_id,
          companyId: h.company_id,
          label: h.property_name,
        })) ?? []);
  const target = hotels.find((h) => h.propertyId === hotel) ?? hotels[0];
  const link = owner
    ? "/platform/login"
    : audience === "management"
      ? "/management/login"
      : "/staff/login";
  return (
    <section className="mx-auto max-w-7xl space-y-4 p-3 sm:p-6" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={link} className="inline-flex items-center gap-2 text-sm font-bold">
          <ArrowUpRight size={16} />
          {t("العودة لمساحة العمل", "Back to workspace")}
        </Link>
        {owner && hotels.length > 0 && (
          <select
            aria-label={t("الفندق", "Hotel")}
            className={field}
            value={target?.propertyId}
            onChange={(e) => choose(e.target.value)}
          >
            {hotels.map((h) => (
              <option key={h.propertyId} value={h.propertyId}>
                {h.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {restoring ? (
        <p>{t("جارٍ التحقق…", "Checking session…")}</p>
      ) : !token ||
        (owner ? audience !== "platform" : !["management", "staff"].includes(audience)) ? (
        <p>{t("سجّل الدخول من البوابة المخصصة أولًا.", "Sign in through your portal first.")}</p>
      ) : owner && q.isError ? (
        <Button onClick={() => void q.refetch()}>
          {t("تعذر تحميل الفنادق · أعد المحاولة", "Hotels unavailable · Retry")}
        </Button>
      ) : owner && q.isPending ? (
        <p>{t("جارٍ تحميل الفنادق…", "Loading hotels…")}</p>
      ) : target ? (
        <Board key={target.propertyId + token} token={token} scope={target} page={page} t={t} />
      ) : (
        <p>
          {t(
            "لا يوجد فندق متاح. راجع اختيار الفندق وصلاحياتك.",
            "No eligible hotel. Check your selection and access.",
          )}
        </p>
      )}
    </section>
  );
}

function Board({ scope, token, page, t }: { scope: Scope; token: string; page: Page; t: Text }) {
  const owner = page === "team-planner",
    ar = t("ar", "en") === "ar";
  const [tab, setTab] = useState(page === "my-tasks" ? "tasks" : "week"),
    [offset, set] = useState(owner ? 1 : 0),
    [worker, select] = useState(""),
    [busy, lock] = useState(false),
    [notice, say] = useState(""),
    [error, fail] = useState("");
  const [key] = useState(() => crypto.randomUUID());
  const call = (command: object) =>
    teamRequest(token, {
      action: "weekly",
      companyId: scope.companyId,
      propertyId: scope.propertyId,
      command: weeklyCommand.parse(command),
    });
  const query = useQuery({
    queryKey: ["weekly", key, offset],
    queryFn: async () => weeklyData.parse(await call({ op: "read", offset })),
    retry: false,
    refetchInterval: busy ? false : 30000,
    gcTime: 0,
  });
  const data = query.data;
  function change(i: number) {
    set(i);
    say("");
    fail("");
  }
  async function save(cmd: object, message: string) {
    if (busy) return false;
    lock(true);
    fail("");
    say("");
    try {
      const result = await call(cmd);
      if (!(result as { ok?: boolean }).ok) throw Error();
      await query.refetch();
      say(message);
      return true;
    } catch {
      fail(
        t(
          "لم يتم تأكيد الحفظ. حدّث البيانات وراجع الصلاحية وتداخل الورديات والإجازات.",
          "Save not confirmed. Refresh and check access, overlaps and approved leave.",
        ),
      );
      return false;
    } finally {
      lock(false);
    }
  }
  const chosen = data?.people.find((x) => x.id === worker)?.id ?? data?.people[0]?.id ?? "";
  const tasks = tab === "tasks";
  const prev = ar ? ChevronRight : ChevronLeft,
    next = ar ? ChevronLeft : ChevronRight;
  const Prev = prev,
    Next = next;
  return (
    <div className="space-y-4 pb-20" data-weekly>
      <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-bl from-slate-950 via-indigo-950 to-teal-900 p-5 text-white md:p-7">
        <div
          aria-hidden
          className="absolute -end-16 -top-32 -z-10 size-80 rounded-full border-[36px] border-teal-200/10 ring-8 ring-white/5"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-teal-200">
              {tasks ? <ClipboardList /> : <CalendarDays />}
              {scope.label}
            </span>
            <h1 className="text-2xl font-extrabold md:text-3xl">
              {owner
                ? t("الجدول والمهام", "Team planner")
                : tasks
                  ? t("مهامي", "My tasks")
                  : t("جدولي الأسبوعي", "My weekly schedule")}
            </h1>
            <p className="text-sm leading-6 text-slate-100">
              {tasks
                ? t(
                    "تابع التنفيذ وسجّل الملاحظات عند الإتمام.",
                    "Track progress and leave a note on completion.",
                  )
                : t(
                    "من السبت إلى الجمعة · النشر الأسبوعي يوم الخميس · ‎+1 يعني اليوم التالي",
                    "Saturday to Friday · Thursday release · +1 means next day",
                  )}
            </p>
          </div>
          {owner && (
            <div className="flex gap-1 rounded-2xl bg-black/30 p-1">
              {["week", "tasks"].map((id) => (
                <button
                  className={
                    "min-h-11 rounded-xl px-4 font-bold " +
                    (tab === id ? "bg-white text-indigo-950" : "text-white")
                  }
                  key={id}
                  aria-pressed={tab === id}
                  disabled={busy}
                  onClick={() => {
                    setTab(id);
                    change(id === "tasks" ? 0 : 1);
                  }}
                >
                  {id === "week" ? t("الورديات", "Shifts") : t("المهام", "Tasks")}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            disabled={busy || offset <= -6}
            aria-label={t("الأسبوع السابق", "Previous week")}
            onClick={() => change(offset - 1)}
          >
            <Prev size={16} />
          </Button>
          <strong dir="ltr" className="px-1 text-sm tabular-nums">
            {data ? data.week + " — " + addDay(data.week, 6).slice(5) : "…"}
          </strong>
          <Button
            variant="outline"
            disabled={busy || offset >= 11}
            aria-label={t("الأسبوع التالي", "Next week")}
            onClick={() => change(offset + 1)}
          >
            <Next size={16} />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1].map((n) => (
            <Button
              key={n}
              disabled={busy}
              variant={offset === n ? "default" : "outline"}
              onClick={() => change(n)}
            >
              {n ? t("الأسبوع القادم", "Next week") : t("هذا الأسبوع", "This week")}
            </Button>
          ))}
          <Button
            aria-label={t("تحديث", "Refresh")}
            variant="outline"
            disabled={busy || query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw size={16} />
          </Button>
        </div>
      </div>
      {notice && (
        <p role="status" className="rounded-xl bg-teal-100 p-3 font-bold text-teal-950">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-100 p-3 text-rose-950">
          {error}
        </p>
      )}
      {query.isError ? (
        <p role="alert">
          {t("تعذر تحميل البيانات. أعد المحاولة.", "Unable to load. Please retry.")}
        </p>
      ) : !data ? (
        <p>{t("جارٍ تحميل الأسبوع…", "Loading the week…")}</p>
      ) : !chosen ? (
        <p className={panel}>
          {t("لا توجد حسابات فريق نشطة في الفندق.", "No active team accounts in this hotel.")}
        </p>
      ) : (
        <>
          {owner && !tasks && (
            <label className="flex flex-wrap items-center gap-3 font-bold">
              {t("جدول الموظف", "Staff schedule")}
              <select
                data-week-worker
                disabled={busy}
                className={field}
                value={chosen}
                onChange={(e) => {
                  select(e.target.value);
                  say("");
                  fail("");
                }}
              >
                {data.people.map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tasks ? (
            <Tasks key={data.week} data={data} t={t} save={save} busy={busy} worker={chosen} />
          ) : (
            <Calendar
              key={chosen + data.week}
              data={data}
              t={t}
              save={save}
              busy={busy}
              worker={chosen}
            />
          )}
        </>
      )}
    </div>
  );
}

function Calendar({ data, worker, t, save, busy }: Actions) {
  const shifts = data.shifts.filter((s) => s.worker === worker);
  const plan =
    data.plans.find((b) => b.worker === worker && b.state === "queued") ??
    data.plans.find((b) => b.worker === worker);
  const [slots, put] = useState<Slot[]>([]),
    [repeat, setRepeat] = useState(1),
    [mode, setMode] = useState(data.today < addDay(data.week, -2) ? "thursday" : "now");
  const [from, start] = useState("07:00"),
    [to, end] = useState("15:00");
  const total = slots.reduce((n, s) => n + minutes(s), 0);
  const deferred = mode === "thursday" && data.today < addDay(data.week, -2);
  function toggle(day: number) {
    put((old) =>
      old.some((x) => x.day === day)
        ? old.filter((x) => x.day !== day)
        : [...old, { day, from, to }],
    );
  }
  const owner = data.owner,
    editing = owner && !plan && addDay(data.week, 6) >= data.today;
  const label = deferred ? t("جدولة النشر", "Schedule release") : t("نشر الآن", "Publish now");
  const draft = plan?.slots ?? slots;
  const starts = (v: string) => localDay(v, data.zone);
  const onDay = (i: number, x: Week["shifts"][number]) =>
    Date.parse(x.start) < Date.parse(data.bounds[i + 1]!) &&
    Date.parse(x.end) > Date.parse(data.bounds[i]!);
  const valid = slots.length > 0 && slots.every((x) => minutes(x) > 0);
  async function publish() {
    if (
      !valid ||
      !confirm(
        label +
          " · " +
          data.people.find((x) => x.id === worker)?.name +
          " · " +
          slots.length +
          " × " +
          repeat +
          "؟",
      )
    )
      return;
    if (
      await save(
        {
          op: "plan",
          worker,
          week: data.week,
          repeat,
          mode,
          slots,
          requestId: crypto.randomUUID(),
        },
        deferred
          ? t("تم اعتماد الجدول للنشر يوم الخميس.", "Approved for Thursday release.")
          : t("تم نشر الورديات المستحقة.", "Due shifts published."),
      )
    )
      put([]);
  }
  return (
    <div className="space-y-4">
      {editing && (
        <section className={panel + " space-y-3"}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">
              {t("اختر الوقت ثم اضغط على أيام العمل", "Pick a time, then select workdays")}
            </h2>
            <span className="text-xs text-muted-foreground">{data.zone}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {presets.map(([f, v], i) => {
              const Icon = icons[i]!;
              return (
                <button
                  key={i}
                  data-preset={i}
                  aria-pressed={from === f && to === v}
                  className={
                    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm " +
                    color[i] +
                    (from === f && to === v ? " ring-2 ring-sky-500 ring-offset-2" : "")
                  }
                  onClick={() => {
                    start(f);
                    end(v);
                  }}
                >
                  <Icon size={17} />
                  {[t("صباحي", "Morning"), t("مسائي", "Evening"), t("ليلي", "Night")][i]}
                </button>
              );
            })}
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-2 text-sm">
                {t("من", "From")}
                <input
                  type="time"
                  className={field}
                  value={from}
                  onChange={(e) => start(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                {t("إلى", "To")}
                <input
                  type="time"
                  className={field}
                  value={to}
                  onChange={(e) => end(e.target.value)}
                />
              </label>
            </div>
            <Button variant="outline" onClick={() => put([])}>
              {t("مسح الاختيارات", "Clear selection")}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              "غيّر الوقت لاختيار شيفت مختلف لباقي الأيام. اضغط على اليوم مرة أخرى لإلغاء اختياره.",
              "Change time for the next days. Select a day again to remove it.",
            )}
          </p>
        </section>
      )}
      {plan && (
        <div
          className={
            "flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 " +
            (plan.state === "queued"
              ? "bg-indigo-100 text-indigo-950"
              : "bg-rose-100 text-rose-950")
          }
        >
          <strong>
            {plan.state === "queued"
              ? t("بانتظار النشر يوم الخميس ", "Thursday release ") + addDay(data.week, -2)
              : t(
                  "لم يُنشر الجدول. راجع الصلاحيات والتعارضات.",
                  "Not published. Check eligibility and conflicts.",
                )}
          </strong>
          <Button
            disabled={busy}
            variant="secondary"
            onClick={() => {
              if (confirm(t("سحب هذا الأسبوع غير المنشور؟", "Withdraw this unpublished week?")))
                void save({ op: "withdraw", id: plan.id }, t("تم السحب", "Withdrawn")).then(
                  (ok) => {
                    if (ok) put(plan.slots);
                  },
                );
            }}
          >
            {t("سحب للتعديل", "Withdraw to edit")}
          </Button>
        </div>
      )}
      {!owner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <span className="flex gap-2 font-bold">
            <CalendarDays size={20} />
            {shifts.length} {t("ورديات منشورة", "published shifts")}
          </span>
          <span className="flex gap-2">
            <Clock3 size={18} />
            {data.zone}
          </span>
        </div>
      )}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {weekDays.map((_, i) => {
          const date = addDay(data.week, i),
            s = draft.find((x) => x.day === i);
          const items = shifts.filter((x) => onDay(i, x));
          const overnight = draft.find((x) => x.day === i - 1 && x.to < x.from && x.to !== "00:00");
          const today = date === data.today;
          return (
            <article
              key={i}
              className={
                "min-w-0 space-y-3 rounded-2xl border bg-card p-3 " +
                (today ? "ring-2 ring-teal-500" : "")
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <strong>{dayName(i, t)}</strong>
                <span className="text-xs font-semibold">{date.slice(5)}</span>
              </div>
              {overnight && (
                <p className="rounded-xl bg-indigo-100 p-2 text-xs text-indigo-950">
                  {t("من أمس حتى ", "Overnight until ")}
                  <bdi>{overnight.to}</bdi>
                </p>
              )}
              {items.map((x) => (
                <div key={x.id} className="space-y-2">
                  <div
                    className={
                      "rounded-xl p-2 text-center " + color[tone(wall(x.start, data.zone))]
                    }
                  >
                    {starts(x.start) < date && (
                      <small className="block">{t("من أمس", "From yesterday")}</small>
                    )}
                    {span(
                      starts(x.start) < date ? "00:00" : wall(x.start, data.zone),
                      wall(x.end, data.zone),
                    )}
                  </div>
                  {starts(x.start) < date && i > 0 ? null : x.seen ? (
                    <p className="flex items-center gap-1 text-xs font-bold">
                      <Check size={15} />
                      {t("تم الاطلاع", "Seen")}
                    </p>
                  ) : owner ? (
                    <small>{t("لم يؤكد بعد", "Awaiting receipt")}</small>
                  ) : (
                    <Button
                      data-ack
                      disabled={busy}
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        void save(
                          { op: "ack", id: x.id, version: x.version },
                          t("تم تأكيد الاطلاع", "Acknowledged"),
                        )
                      }
                    >
                      {t("اطلعت", "Acknowledge")}
                    </Button>
                  )}
                </div>
              ))}
              {editing && date >= data.today ? (
                <button
                  data-slot={i}
                  disabled={!s && (!from || !to || from === to)}
                  aria-pressed={!!s}
                  className={
                    "grid min-h-16 w-full place-items-center rounded-xl border border-dashed p-1 " +
                    (s ? color[tone(s.from)] : "bg-muted/50")
                  }
                  onClick={() => toggle(i)}
                >
                  {s ? (
                    <>
                      <Check size={16} />
                      {span(s.from, s.to)}
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      <small>{t("إضافة", "Add")}</small>
                    </>
                  )}
                </button>
              ) : s ? (
                <div className="rounded-xl bg-indigo-100 p-2 text-center text-indigo-950">
                  {span(s.from, s.to)}
                </div>
              ) : (
                !items.length &&
                !overnight && (
                  <p className="py-3 text-xs text-muted-foreground">
                    {t("لا وردية منشورة", "No published shift")}
                  </p>
                )
              )}
            </article>
          );
        })}
      </section>
      {editing && (
        <div className={panel + " flex flex-wrap items-center justify-between gap-3"}>
          <strong>
            {slots.length} {t("أيام", "days")} · {Math.floor(total / 60)}
            {t(" س", "h")} {total % 60}
            {t(" د", "m")}
          </strong>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label={t("تكرار", "Repeat")}
              className={field}
              value={repeat}
              onChange={(e) => setRepeat(+e.target.value)}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? t("أسبوع واحد", "One week") : n + t(" أسابيع", " weeks")}
                </option>
              ))}
            </select>
            <select
              aria-label={t("توقيت النشر", "Release")}
              className={field}
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="thursday">{t("خميس كل أسبوع", "Every Thursday")}</option>
              <option value="now">{t("نشر كل الأسابيع الآن", "Publish all now")}</option>
            </select>
            <Button data-publish-week disabled={busy || !valid} onClick={() => void publish()}>
              <Send size={16} />
              {label}
            </Button>
          </div>
          <p className="w-full text-xs text-muted-foreground">
            {mode === "now"
              ? t(
                  "كل الأسابيع المحددة ستظهر للموظف فورًا.",
                  "All selected weeks will be visible immediately.",
                )
              : t(
                  "يظهر كل أسبوع يوم الخميس السابق له. إذا مرّ الخميس يُنشر الأسبوع المستحق فورًا.",
                  "Each week releases on the preceding Thursday. Due weeks publish immediately.",
                )}
          </p>
        </div>
      )}
      {owner && (
        <details className={panel}>
          <summary className="cursor-pointer font-bold">
            {t("تغطية الفريق · الورديات المنشورة", "Team coverage · published shifts")}
          </summary>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "الأخضر يعني وجود موظف واحد على الأقل في الجدول المنشور. الوردي يوضّح الفترات بدون تغطية. الحضور الفعلي في صفحة حضور الفريق.",
              "Green indicates scheduled staff. Pink shows gaps. See team attendance for actual check-ins.",
            )}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-coverage>
            {weekDays.map((_, i) => {
              const date = addDay(data.week, i);
              const group = data.shifts.filter((x) => onDay(i, x));
              const { gaps, a, b } = dailyCoverage(group, data.bounds[i]!, data.bounds[i + 1]!);
              const at = (ms: number) =>
                ms === b ? "24:00" : wall(new Date(ms).toISOString(), data.zone);
              return (
                <div key={i} className="rounded-xl bg-muted p-3">
                  <strong>
                    {dayName(i, t)} · {group.length}
                  </strong>
                  <div dir="ltr" className="mt-2 flex justify-between text-[10px] tabular-nums">
                    <span>00</span>
                    <span>06</span>
                    <span>12</span>
                    <span>18</span>
                    <span>24</span>
                  </div>
                  <div
                    dir="ltr"
                    className="relative h-3 overflow-hidden rounded-full bg-teal-600"
                    aria-hidden
                  >
                    {gaps.map((g) => (
                      <span
                        key={g.from}
                        className="absolute inset-y-0 bg-rose-300"
                        style={{
                          left: ((g.from - a) / (b - a)) * 100 + "%",
                          width: ((g.to - g.from) / (b - a)) * 100 + "%",
                        }}
                      />
                    ))}
                  </div>
                  <div className="my-2 rounded-lg bg-card p-2 text-xs font-semibold">
                    {gaps.length === 0
                      ? t("تغطية كاملة", "Fully covered")
                      : t("بدون تغطية ", "Uncovered ")}
                    {gaps.map((g) => (
                      <bdi dir="ltr" key={g.from} className="block tabular-nums">
                        {at(g.from)} – {at(g.to)}
                      </bdi>
                    ))}
                  </div>
                  {group.map((x) => (
                    <p className="mt-1 text-sm" key={x.id}>
                      {data.people.find((p) => p.id === x.worker)?.name}{" "}
                      {span(
                        starts(x.start) < date ? "00:00" : wall(x.start, data.zone),
                        starts(x.end) > date ? "24:00" : wall(x.end, data.zone),
                      )}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

function Tasks({ data, t, busy, save, worker }: Actions) {
  const [filter, pick] = useState("all"),
    [who, select] = useState(""),
    [title, type] = useState(""),
    [recipient, assign] = useState(worker),
    [date, day] = useState(
      data.today >= data.week && data.today <= addDay(data.week, 6) ? data.today : data.week,
    );
  const [selected, review] = useState(""),
    [note, edit] = useState(""),
    [search, find] = useState("");
  const owner = data.owner;
  const items = data.tasks.filter(
    (x) =>
      (!who || who === x.worker) &&
      [x.title, x.note].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  const finished = items.filter((x) => x.done).length;
  const late = (x: Week["tasks"][number]) => !x.done && x.day < data.today;
  const visible = items.filter(
    (x) => filter === "all" || (filter === "done" ? x.done : filter === "late" ? late(x) : !x.done),
  );
  const person = (id: string) => data.people.find((p) => p.id === id)?.name ?? "#" + id.slice(0, 8);
  const fmt = (v: string) =>
    new Date(v).toLocaleString(t("ar", "en"), {
      timeZone: data.zone,
      dateStyle: "short",
      timeStyle: "short",
    });
  return (
    <div className="space-y-4">
      <section className={panel}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <NotebookPen size={20} />
            {owner ? t("تكليف موظف", "Assign a task") : t("إضافة مهمة لنفسي", "Log my own task")}
          </h2>
        </div>
        <form
          data-add-task
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await save(
                { op: "assign", worker: recipient, date, title, requestId: crypto.randomUUID() },
                t("تمت إضافة المهمة", "Task added"),
              )
            ) {
              type("");
              pick("all");
              select("");
              find("");
            }
          }}
        >
          {owner && (
            <label className="grid min-w-0 gap-1 text-sm">
              {t("الموظف", "Employee")}
              <select className={field} value={recipient} onChange={(e) => assign(e.target.value)}>
                {data.people.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="grid min-w-0 flex-1 basis-60 gap-1 text-sm">
            {t("تفاصيل المهمة", "Task details")}
            <input
              className={field}
              name="task"
              value={title}
              maxLength={300}
              required
              onChange={(e) => type(e.target.value)}
              placeholder={t("ما المطلوب تنفيذه؟", "What needs doing?")}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-sm">
            {t("يوم العمل", "Work day")}
            <input
              type="date"
              required
              className={field}
              value={date}
              min={data.week}
              max={addDay(data.week, 6)}
              onChange={(e) => day(e.target.value)}
            />
          </label>
          <Button
            className="min-h-11"
            disabled={busy || !title.trim() || date < addDay(data.today, -7)}
          >
            <Plus size={17} />
            {t("إضافة", "Add")}
          </Button>
        </form>
      </section>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {(
          [
            ["all", t("مهام الأسبوع", "Week tasks"), items.length, "bg-sky-100 text-sky-950"],
            [
              "active",
              t("قيد المتابعة", "Outstanding"),
              items.length - finished,
              "bg-indigo-100 text-indigo-950",
            ],
            [
              "late",
              t("متأخرة", "Overdue"),
              items.filter(late).length,
              "bg-rose-100 text-rose-950",
            ],
            ["done", t("مكتملة", "Completed"), finished, "bg-teal-100 text-teal-950"],
          ] as const
        ).map(([id, label, value, color]) => (
          <button
            key={id}
            onClick={() => pick(id)}
            className={
              "flex items-center justify-between gap-2 rounded-2xl p-4 text-sm font-semibold " +
              color +
              (filter === id ? " ring-2 ring-indigo-500 ring-offset-2" : "")
            }
            aria-pressed={filter === id}
          >
            {label}
            <b className="text-2xl">{value}</b>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          className={field + " flex-1"}
          placeholder={t("ابحث في المهام والملاحظات", "Search tasks and notes")}
          value={search}
          aria-label={t("بحث المهام الأسبوعية", "Weekly tasks search")}
          onChange={(e) => find(e.target.value)}
        />
        {owner && (
          <select
            className={field}
            aria-label={t("تصفية الموظفين", "Filter employees")}
            value={who}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">{t("كل الموظفين", "All employees")}</option>
            {data.people.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {data.today >= data.week && data.today <= addDay(data.week, 6) && (
        <p className="text-sm text-muted-foreground">
          {t(
            "يشمل الأسبوع الحالي المهام المفتوحة من الأسابيع السابقة.",
            "Includes unfinished tasks from previous weeks.",
          )}
        </p>
      )}
      {!visible.length && (
        <div className={panel + " py-10 text-center"}>
          <CheckCircle2 className="mx-auto mb-3 text-teal-600" />
          {t("لا توجد مهام مطابقة", "No matching tasks")}
        </div>
      )}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {visible.map((x) => {
          const action = { id: x.id, source: x.source, version: x.version };
          return (
            <article
              data-action-card
              key={x.id}
              className={
                panel +
                " space-y-3 border-s-4 " +
                (x.done
                  ? "border-s-teal-600"
                  : late(x)
                    ? "border-s-rose-600"
                    : "border-s-indigo-600")
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <strong>
                  {owner
                    ? person(x.worker)
                    : x.source === "room"
                      ? t("خدمة غرفة", "Room service")
                      : x.personal
                        ? t("مهمة شخصية", "My entry")
                        : t("من إدارة المنصة", "From platform")}
                </strong>
                <span
                  className={
                    "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold " +
                    (x.done
                      ? "bg-teal-100 text-teal-950"
                      : late(x)
                        ? "bg-rose-100 text-rose-950"
                        : "bg-indigo-100 text-indigo-950")
                  }
                >
                  {x.done ? <CheckCircle2 size={15} /> : <AlarmClock size={15} />}
                  {x.done
                    ? t("تم التنفيذ", "Completed")
                    : late(x)
                      ? t("متأخرة", "Overdue")
                      : x.started
                        ? t("جارٍ العمل", "In progress")
                        : t("جديدة", "Assigned")}
                </span>
              </div>
              <h3 dir="auto" className="break-words text-lg font-bold">
                {x.title}
              </h3>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <bdi>{x.day}</bdi>
                {owner && (
                  <span>
                    ·{" "}
                    {x.source === "room"
                      ? t("خدمة غرفة", "Room service")
                      : x.personal
                        ? t("سجّلها الموظف", "Self-reported")
                        : t("تكليف إدارة", "Assigned")}
                  </span>
                )}
                {x.started && (
                  <span>
                    {t("بدأت", "Started")} {fmt(x.started)}
                  </span>
                )}
                {x.done && (
                  <span>
                    {t("تمت", "Done")} {fmt(x.done)}
                  </span>
                )}
              </div>
              {x.note && (
                <div className="rounded-xl bg-muted p-3">
                  <strong className="text-xs">{t("ملاحظة التنفيذ", "Completion note")}</strong>
                  <p dir="auto" className="whitespace-pre-wrap break-words">
                    {x.note}
                  </p>
                </div>
              )}
              {!x.done && (
                <div className="flex flex-wrap gap-2">
                  {!owner && selected === x.id ? (
                    <div className="w-full space-y-2">
                      <label className="grid gap-1 text-sm">
                        {t(
                          "ملاحظة داخلية اختيارية · تظهر للإدارة",
                          "Optional internal note · visible to management",
                        )}
                        <textarea
                          className={field + " p-3"}
                          maxLength={1000}
                          rows={3}
                          value={note}
                          onChange={(e) => edit(e.target.value)}
                        />
                      </label>
                      <Button
                        data-confirm-task
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await save(
                              { ...action, op: "complete", note },
                              t("تم تأكيد الإنجاز", "Completion confirmed"),
                            )
                          ) {
                            review("");
                            edit("");
                          }
                        }}
                      >
                        <Check />
                        {t("تأكيد التنفيذ", "Confirm completion")}
                      </Button>
                      <Button variant="outline" onClick={() => review("")}>
                        {t("رجوع", "Back")}
                      </Button>
                    </div>
                  ) : (
                    <>
                      {!owner && !x.started && (
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            void save(
                              { ...action, op: "start" },
                              t("تم بدء المهمة", "Task started"),
                            )
                          }
                        >
                          {t("بدء العمل", "Start")}
                        </Button>
                      )}
                      {!owner && (x.source !== "room" || x.started) && (
                        <Button
                          data-finish-task
                          className="bg-teal-800 text-white hover:bg-teal-900"
                          onClick={() => {
                            review(x.id);
                            edit("");
                          }}
                        >
                          {t("أنهيت المهمة", "Finish task")}
                        </Button>
                      )}
                      {x.can_cancel && (
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            if (confirm(t("إلغاء هذا التكليف؟", "Cancel this task?")))
                              void save({ ...action, op: "cancel" }, t("تم الإلغاء", "Cancelled"));
                          }}
                        >
                          {t("إلغاء المهمة", "Cancel task")}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
