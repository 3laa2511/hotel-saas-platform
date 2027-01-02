import { useState } from "react";
import { z } from "zod";
import { Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { teamRequest, type Member } from "@/lib/team-time";

const receipt = z.object({ code: z.string().regex(/^[A-F0-9]{10}$/), expires: z.string() });
export function DutyPass({
  r,
  ar,
  refresh,
  now,
  token,
}: {
  token: string;
  r: Member;
  ar: boolean;
  refresh: () => void;
  now: number;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [issued, set] = useState<z.infer<typeof receipt>>(),
    [busy, lock] = useState(false),
    [notice, say] = useState("");
  const valid = r.passUntil && Date.parse(r.passUntil) > now;
  const current =
    valid && issued && Date.parse(issued.expires) === Date.parse(r.passUntil!) ? issued : null;
  const open = r.shifts.find((x) => x.in && !x.out);
  const due = r.shifts.some(
    (x) => !x.in && Date.parse(x.start) - 1800000 <= now && Date.parse(x.end) > now,
  );
  const [duration, choose] = useState(0);
  const single = !r.flex && !r.shifts.length;
  const allowed = !!open || due || r.shifts.length === 0;
  const confirmed = !!open && !!r.verifiedUntil && Date.parse(r.verifiedUntil) > now;
  const name = r.name || r.worker.slice(0, 8);
  async function update(op: "issue" | "revoke") {
    if (
      !confirm(
        name +
          " · " +
          r.hotel +
          (single && op === "issue"
            ? " · " + duration + t(" ساعات لهذه الوردية فقط", " hours for this shift only")
            : "") +
          "\n" +
          (op === "issue"
            ? t(
                "إصدار كود فردي وإلغاء أي كود سابق؟",
                "Issue a personal code and invalidate any earlier code?",
              )
            : t("إلغاء الكود؟", "Revoke code?")),
      )
    )
      return;
    lock(true);
    say("");
    set(undefined);
    try {
      const result = await teamRequest(token, {
        action: "teamTime",
        companyId: r.company,
        propertyId: r.property,
        command: {
          op,
          workerId: r.worker,
          ...(single && op === "issue" ? { hours: duration } : {}),
        },
      });
      if (op === "issue") set(receipt.parse(result));
      else z.object({ revoked: z.literal(true) }).parse(result);
      await refresh();
    } catch {
      say(t("تعذر التأكيد. حدّث الصفحة وأعد المحاولة.", "Could not confirm. Refresh and retry."));
    } finally {
      lock(false);
    }
  }
  return (
    <section className="rounded-xl border border-indigo-400/40 bg-indigo-500/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="inline-flex items-center gap-2">
          <KeyRound size={18} />
          {t("كود حضور اليوم", "Today's attendance code")}
        </strong>
        {single && (
          <label className="grid gap-2 text-sm">
            {t("مدة وردية واحدة بدون جدول", "One shift without a schedule")}
            <select
              className="min-h-11 rounded-xl border bg-card px-3"
              disabled={busy}
              value={duration}
              onChange={(e) => choose(Number(e.target.value))}
            >
              <option value={0}>{t("اختر المدة", "Choose duration")}</option>
              {[4, 6, 8, 9, 10, 12].map((n) => (
                <option value={n} key={n}>
                  {n + t(" ساعات", " hours")}
                </option>
              ))}
            </select>
          </label>
        )}
        {confirmed ? (
          <span>{t("حضور مؤكّد بالكود", "Verified attendance")}</span>
        ) : allowed && !open?.out && !(open && Date.parse(open.end) <= now) ? (
          <Button
            disabled={busy || (single && !duration)}
            data-issue-pass
            onClick={() => void update("issue")}
          >
            {valid ? t("إصدار بديل", "Replace code") : t("إصدار الكود", "Issue code")}
          </Button>
        ) : (
          <span>
            {t(
              "لا توجد وردية متاحة. راجع الجدول أو إعداد الدوام المرن.",
              "No eligible shift. Check scheduling or flexible hours.",
            )}
          </span>
        )}
        {valid && (
          <Button variant="outline" disabled={busy} onClick={() => void update("revoke")}>
            {t("إلغاء الكود", "Revoke")}
          </Button>
        )}
      </div>
      {valid && (
        <p className="mt-2 text-sm">
          {r.singleHours && <b>{r.singleHours}h · </b>}
          {t("صالح لمرة واحدة حتى", "Single use until")}{" "}
          {new Date(r.passUntil!).toLocaleTimeString(ar ? "ar" : "en", { timeZone: r.zone })} ·{" "}
          {r.hotel}
        </p>
      )}
      {current && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <code
              dir="ltr"
              className="select-all rounded-lg bg-indigo-950 p-3 text-xl tracking-widest text-white"
            >
              {current.code}
            </code>
            <Button
              variant="outline"
              onClick={() =>
                void navigator.clipboard
                  .writeText(current.code)
                  .then(() => say(t("تم النسخ", "Copied")))
                  .catch(() =>
                    say(t("حدّد الكود وانسخه يدويًا", "Select the code and copy manually")),
                  )
              }
            >
              <Copy size={16} />
              {t("نسخ", "Copy")}
            </Button>
            <Button variant="outline" onClick={() => set(undefined)}>
              {t("إخفاء", "Hide")}
            </Button>
          </div>
          <p>
            {t(
              "سلّمه لهذا الموظف فقط عبر قناة خاصة. لن يظهر مرة أخرى بعد مغادرة الصفحة.",
              "Share only with this employee in private. The code cannot be retrieved after leaving.",
            )}
          </p>
        </div>
      )}
      <span role="status">{notice}</span>
    </section>
  );
}
