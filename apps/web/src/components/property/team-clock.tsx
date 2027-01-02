import { statusNames, tones, useCounter } from "@/lib/team-display";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock3, Users, ChevronDown } from "lucide-react";
import { z } from "zod";
import { states, snapshot, activity, duration, teamRequest, type State } from "@/lib/team-time";
import { Button } from "@/components/ui/button";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";

function showCode(input: HTMLInputElement | null) {
  if (!input) return;
  requestAnimationFrame(() => {
    if (!input.isConnected) return;
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: "center", behavior: "instant" });
  });
}
type RouteState = { token: string; propertyId: string } | null;
export function TeamClock({ route }: { route: (value: RouteState) => void }) {
  const { token, audience, choices, selected, languageOverride } = useWorkforceSession();
  const hotel = choices?.items.find((h) => h.property_id === selected);
  const { locale } = usePreferences();
  if (!token || !hotel || !["management", "staff"].includes(audience)) return null;
  const board = audience === "management" && hotel.can_manage;
  return (
    <div className="mx-auto mb-3 flex max-w-6xl flex-wrap items-center gap-2 px-3">
      {hotel.can_self && (
        <Clock
          key={selected + token}
          route={route}
          token={token}
          companyId={hotel.company_id}
          propertyId={selected}
          language={languageOverride ?? locale}
        />
      )}
      {hotel.can_self && (
        <nav className="flex flex-wrap gap-2 text-sm font-bold">
          <Link to="/my-week" className="rounded-xl bg-indigo-800 px-4 py-3 text-white">
            {locale === "ar" ? "جدولي الأسبوعي" : "My week"}
          </Link>
          <Link to="/my-tasks" className="rounded-xl bg-teal-800 px-4 py-3 text-white">
            {locale === "ar" ? "مهامي" : "My tasks"}
          </Link>
        </nav>
      )}
      {board && (
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-800 px-4 font-bold text-white"
          to="/team-time"
        >
          <Users size={17} />
          {locale === "ar" ? "حضور الفريق" : "Team attendance"}
        </Link>
      )}
    </div>
  );
}
function Clock({
  route,
  token,
  companyId,
  propertyId,
  language,
}: {
  route: (value: RouteState) => void;
  token: string;
  companyId: string;
  propertyId: string;
  language: string;
}) {
  const li = language === "ar" ? 0 : language === "hi" ? 2 : language === "bn" ? 3 : 1;
  const t = (a: string, b: string, h?: string, n?: string) => [a, b, h, n][li] ?? b;
  const now = useCounter();
  const [expanded, show] = useState(false),
    [busy, lock] = useState(false),
    [notice, say] = useState("");
  const scope = { companyId, propertyId };
  const call = (command: object) => teamRequest(token, { action: "teamTime", ...scope, command });
  const [viewKey] = useState(() => crypto.randomUUID());
  const q = useQuery({
    queryKey: ["my-time", propertyId, viewKey],
    queryFn: async () => snapshot.parse(await call({ op: "tick" })),
    refetchInterval: busy ? false : 30000,
    retry: false,
    gcTime: 0,
  });
  const row = q.data?.items[0];
  const [code, enter] = useState("");
  const stamp = row ? Date.parse(row.end) + Math.max(0, now - q.dataUpdatedAt) : 0;
  const verified = !!row?.verifiedUntil && Date.parse(row.verifiedUntil) > stamp;
  const online =
    verified &&
    row?.last?.state === "online" &&
    Date.parse(row.last.until) > stamp &&
    !q.isError &&
    !busy;
  useEffect(() => {
    route(online ? { token, propertyId } : null);
    return () => route(null);
  }, [route, online, token, propertyId]);

  if (q.isError || (!row && !q.isPending))
    return (
      <Button variant="outline" onClick={() => void q.refetch()}>
        {t("تعذر تحديث حالتي · إعادة المحاولة", "Status unavailable · Retry")}
      </Button>
    );
  if (!row) return <span>{t("جارٍ تحديث حالتي…", "Updating my status…")}</span>;
  const a = activity(row, Math.max(0, now - q.dataUpdatedAt));
  const shift = a.open ?? a.due;
  const upcoming = row.shifts.find((s) => !s.in && Date.parse(s.start) > Date.parse(row.end));
  const hours = row.singleHours ?? row.flex;
  const flex = !shift && hours > 0 && !row.shifts.length;
  const needsCode = !verified && !a.overdue;
  const startable = !!(shift || flex);
  const label =
    (a.open && verified) || a.overdue
      ? t("إنهاء دوامي", "Clock out", "ड्यूटी समाप्त", "ডিউটি শেষ")
      : t("ابدأ دوامي", "Clock in", "ड्यूटी शुरू", "ডিউটি শুরু");
  const time = (s: string) =>
    new Date(s).toLocaleTimeString(language, {
      timeZone: row.zone,
      hour: "2-digit",
      minute: "2-digit",
    });
  async function save(state?: State) {
    if (busy || !row) return;
    if (!state && needsCode && !/^[A-F0-9]{10}$/.test(code)) {
      say(t("أدخل الكود المكوّن من ١٠ رموز", "Enter all 10 characters"));
      return;
    }
    if (
      !state &&
      !confirm(
        label +
          " · " +
          (shift
            ? time(shift.start) + " – " + time(shift.end)
            : (row.singleHours
                ? t("وردية واحدة", "Single shift")
                : t("دوام مرن", "Flexible shift")) +
              " · " +
              hours +
              "h") +
          "؟",
      )
    )
      return;
    lock(true);
    say("");
    try {
      if (state) snapshot.parse(await call({ op: "set", state, expected: row.last?.id }));
      else {
        const requestId = crypto.randomUUID();
        if (needsCode) {
          const result = await call({
            op: "start",
            code,
            requestId,
            ...(shift ? { shiftId: shift.id } : { hours }),
          });
          enter("");
          if (z.object({ denied: z.literal(true) }).safeParse(result).success) {
            say(
              t(
                "الكود غير صحيح أو منتهي أو مستخدم. اطلب بديلًا من مالك المنصة بعد خمس محاولات.",
                "Code invalid, expired or used. Request a replacement after five attempts.",
              ),
            );
            return;
          }
          z.object({ id: z.string().uuid() }).parse(result);
        } else if (a.open) {
          z.object({ id: z.string().uuid() }).parse(
            await teamRequest(token, {
              action: "punch",
              ...scope,
              kind: "checkOut",
              shiftId: a.open.id,
              requestId,
            }),
          );
        }
      }
      say(
        state
          ? t("تم تحديث الحالة", "Status updated")
          : !needsCode
            ? t("تم تسجيل الانصراف", "Clocked out")
            : t("تم تسجيل الحضور", "Clocked in"),
      );
      if (state) show(false);
    } catch {
      say(
        t(
          "لم يتأكد الحفظ. راجع الحالة والوردية والإجازات قبل إعادة المحاولة.",
          "Not confirmed. Review status, schedule and leave before retrying.",
        ),
      );
    } finally {
      await q.refetch();
      lock(false);
    }
  }
  return (
    <section
      data-team-clock
      tabIndex={-1}
      className="min-w-0 flex-1 space-y-2 rounded-2xl border bg-card p-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3">
        {verified && (
          <button
            type="button"
            aria-expanded={expanded}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-muted px-3 font-semibold"
            onClick={() => show(!expanded)}
          >
            <span className={"size-3 rounded-full " + tones[a.current]} />
            {statusNames[a.current][li]}{" "}
            <bdi className="font-mono text-sm">{duration(a.elapsed ?? 0)}</bdi>
            <ChevronDown size={16} />
          </button>
        )}
        <span className="flex items-center gap-2 text-sm">
          <Clock3 size={16} />
          {a.open
            ? t("حاضر منذ", "In since") + " " + time(a.open.in!)
            : a.due
              ? time(a.due.start) + " – " + time(a.due.end)
              : flex
                ? (row.singleHours ? t("وردية واحدة", "Single shift") : t("دوام مرن", "Flexible")) +
                  " · " +
                  hours +
                  "h"
                : upcoming
                  ? t("الوردية القادمة", "Next shift") + " " + time(upcoming.start)
                  : t("لا توجد وردية متاحة الآن", "No eligible shift now")}
        </span>
        {!startable && (
          <Button variant="outline" disabled={q.isFetching} onClick={() => void q.refetch()}>
            {t("التحقق من وردية جديدة", "Check for a new shift")}
          </Button>
        )}
        {needsCode && startable && (
          <label className="min-w-44 flex-1 basis-60 font-bold text-sm">
            {t(
              "كود حضور اليوم من مالك المنصة",
              "Today's code from platform owner",
              "आज का उपस्थिति कोड",
              "আজকের হাজিরা কোড",
            )}
            <input
              type="text"
              autoComplete="one-time-code"
              className="mt-1 block min-h-11 w-full min-w-36 rounded-xl border bg-background px-3 font-mono tracking-widest"
              ref={showCode}
              data-duty-input
              dir="ltr"
              maxLength={12}
              value={code}
              placeholder="XXXXXXXXXX"
              onChange={(e) =>
                enter(
                  e.currentTarget.value
                    .toUpperCase()
                    .replace(/[^0-9A-F]/g, "")
                    .slice(0, 10),
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") void save();
              }}
            />
          </label>
        )}
        {startable && (
          <Button
            data-punch
            className="ms-auto"
            disabled={busy || (needsCode && code.length !== 10)}
            onClick={() => void save()}
          >
            {label}
          </Button>
        )}
      </div>
      <p className="text-sm font-semibold">
        {online
          ? t(
              "متصل · المحادثات متاحة حسب صلاحيتك",
              "Online · Chats available according to your role",
            )
          : t(
              "استقبال المحادثات متوقف. يلزم حضور مؤكّد وحالة متصل.",
              "Chat paused. Verify attendance and select Online.",
            )}
      </p>
      <p className="text-xs leading-5 text-muted-foreground">
        {t(
          "تُسجّل حالتك ومدتها للإدارة. تغيير الحالة لا يسجّل حضورًا أو انصرافًا.",
          "Status and duration are visible to management. Status changes do not clock you in or out.",
          "स्थिति और अवधि प्रबंधन को दिखती है। हाजिरी अलग से दर्ज करें।",
          "অবস্থা ও সময় ব্যবস্থাপনা দেখতে পারে। হাজিরা আলাদা করে দিন।",
        )}
      </p>
      {a.overdue && (
        <p role="alert">
          {t(
            "انتهى وقت الوردية. أكّد الانصراف عند مغادرة العمل.",
            "Shift ended. Clock out when leaving.",
          )}
        </p>
      )}
      {expanded && verified && (
        <div className="space-y-3 border-t pt-3">
          <div className="flex flex-wrap gap-2">
            {states.map((s) => (
              <Button
                data-state-choice={s}
                key={s}
                variant="outline"
                aria-pressed={a.current === s}
                disabled={busy || a.current === s}
                onClick={() => void save(s)}
              >
                <span className={"size-2 rounded-full " + tones[s]} />
                {statusNames[s][li]}
              </Button>
            ))}
          </div>
          <p className="text-sm">
            {t("استراحة اليوم", "Breaks today")} <bdi>{duration(a.rest)}</bdi> ·{" "}
            {t("الحضور الرسمي", "Attendance")} <bdi>{duration(a.official)}</bdi>
          </p>
          <p className="text-xs leading-5">
            {t(
              "بعد ٩٠ ثانية بدون اتصال تظهر غير متصل. اختَر متصل عند العودة من أي استراحة أو مهمة.",
              "Offline after 90s without a signal. Choose Online when you return.",
            )}
          </p>
        </div>
      )}
      <span role="status" className="text-sm">
        {notice}
      </span>
    </section>
  );
}
