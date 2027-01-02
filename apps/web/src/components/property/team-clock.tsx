import { statusNames, tones, useCounter } from "@/lib/team-display";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock3, Users, ChevronDown } from "lucide-react";
import { z } from "zod";
import { states, snapshot, activity, duration, teamRequest, type State } from "@/lib/team-time";
import { Button } from "@/components/ui/button";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";

export function TeamClock() {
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
          token={token}
          companyId={hotel.company_id}
          propertyId={selected}
          language={languageOverride ?? locale}
        />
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
  token,
  companyId,
  propertyId,
  language,
}: {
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
  const flex = !shift && row.flex > 0 && !row.shifts.length;
  const label = a.open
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
    if (
      !state &&
      !confirm(
        label +
          " · " +
          (shift
            ? time(shift.start) + " – " + time(shift.end)
            : t("دوام مرن", "Flexible shift") + " · " + row.flex + "h") +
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
        z.object({ id: z.string().uuid() }).parse(
          await (shift
            ? teamRequest(token, {
                action: "punch",
                ...scope,
                kind: a.open ? "checkOut" : "checkIn",
                shiftId: shift.id,
                requestId,
              })
            : call({ op: "flex", hours: row.flex, requestId })),
        );
      }
      say(
        state
          ? t("تم تحديث الحالة", "Status updated")
          : a.open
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
      className="min-w-0 flex-1 space-y-2 rounded-2xl border bg-card p-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3">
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
        <span className="flex items-center gap-2 text-sm">
          <Clock3 size={16} />
          {a.open
            ? t("حاضر منذ", "In since") + " " + time(a.open.in!)
            : a.due
              ? time(a.due.start) + " – " + time(a.due.end)
              : flex
                ? t("دوام مرن", "Flexible") + " · " + row.flex + "h"
                : upcoming
                  ? t("الوردية القادمة", "Next shift") + " " + time(upcoming.start)
                  : t("لا توجد وردية متاحة الآن", "No eligible shift now")}
        </span>
        {(shift || flex) && (
          <Button data-punch className="ms-auto" disabled={busy} onClick={() => void save()}>
            {label}
          </Button>
        )}
      </div>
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
      {expanded && (
        <div className="space-y-3 border-t pt-3">
          <div className="flex flex-wrap gap-2">
            {states.slice(1).map((s) => (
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
            {t("الاستراحة والوجبة اليوم", "Breaks today")} <bdi>{duration(a.rest)}</bdi> ·{" "}
            {t("الحضور الرسمي", "Attendance")} <bdi>{duration(a.official)}</bdi>
          </p>
          <p className="text-xs leading-5">
            {t(
              "بعد ٩٠ ثانية بدون اتصال تظهر غير متصل. الاستراحة والوجبة والمهمة والاجتماع والتدريب تستمر حتى تغيّرها أو تنهي الدوام، بحد أقصى ٤ ساعات.",
              "Offline after 90s without a signal. Breaks, meals, field tasks, meetings and training last until changed or clock-out, up to 4h.",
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
