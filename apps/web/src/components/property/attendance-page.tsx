import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Clock3 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useShiftSchedulingPreview } from "@/providers/shift-scheduling-preview-provider";
import { useLeaveManagementPreview } from "@/providers/leave-management-preview-provider";
import { STAFF_DEPARTMENTS, getActivePropertyStaff } from "@/services/staff";
import { canManageAttendancePreview } from "@/config/access";
import { buildAttendanceCsvImportPreview, createAttendanceCorrectionProposal, createManualAttendancePunch, getAttendancePunchableAssignments, getAttendanceShiftSummaries, parseAttendanceCsv, reviewAttendanceCorrectionProposal, type AttendanceCorrectionProposal, type AttendanceCsvImportPreviewRow, type AttendancePunchType } from "@/services/attendance";
import { getLeaveAttendanceConflicts } from "@/services/leave-management";

function localDate(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}
function localDateTime(value: Date) {
  return localDate(value) + "T" + String(value.getHours()).padStart(2, "0") + ":" + String(value.getMinutes()).padStart(2, "0");
}
function weekRange(anchor: string) {
  const date = new Date(anchor + "T12:00:00");
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const from = localDate(date);
  date.setDate(date.getDate() + 6);
  return { from, to: localDate(date) };
}
export function AttendancePage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, propertyId, property, canAccess } = useWorkspace();
  const { staff: registry, activeEmployeeId } = useStaffWorkPreview();
  const { assignments, templates, punches, setPunches } = useShiftSchedulingPreview();
  const { requests: leaveRequests } = useLeaveManagementPreview();
  const ar = locale === "ar";
  const manager = canManageAttendancePreview(previewRole, workspace);
  const personal = workspace === "employee";
  const activeActor = registry.find((item) => item.employeeId === activeEmployeeId && item.employmentStatus === "active" && item.accountStatus === "active");
  const canAttributeAttendanceAction = !!activeActor && (workspace === "company" || activeActor.propertyId === propertyId);
  const allowed = canAccess("attendance") && ["company", "property", "employee"].includes(workspace);
  const staff = useMemo(() => getActivePropertyStaff(propertyId, registry), [propertyId, registry]);
  const [anchor, setAnchor] = useState(() => localDate(new Date()));
  const [assignmentId, setAssignmentId] = useState("");
  const [punchType, setPunchType] = useState<AttendancePunchType>("check_in");
  const [localTime, setLocalTime] = useState(() => localDateTime(new Date()));
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [exceptionNotes, setExceptionNotes] = useState<Record<string, string>>({});
  const [reviewedExceptions, setReviewedExceptions] = useState<Record<string, { reviewerId: string; reviewedAt: string; note: string }>>({});
  const [correctionProposals, setCorrectionProposals] = useState<AttendanceCorrectionProposal[]>([]);
  const [correctionSourceId, setCorrectionSourceId] = useState("");
  const [correctionTime, setCorrectionTime] = useState(() => localDateTime(new Date()));
  const [correctionReason, setCorrectionReason] = useState("");
  const [correctionNotes, setCorrectionNotes] = useState<Record<string, string>>({});
  const [csvName, setCsvName] = useState("");
  const [csvRows, setCsvRows] = useState<ReturnType<typeof parseAttendanceCsv>["rows"]>([]);
  const [csvErrors, setCsvErrors] = useState<ReturnType<typeof parseAttendanceCsv>["errors"]>([]);
  const csvPreview: AttendanceCsvImportPreviewRow[] = useMemo(() => buildAttendanceCsvImportPreview({ rows: csvRows, assignments, templates, staff, propertyId, existing: punches, createdAt: new Date().toISOString() }), [csvRows, assignments, templates, staff, propertyId, punches]);
  const range = weekRange(anchor);
  const currentEmployeeId = personal ? activeEmployeeId : undefined;
  const visibleAssignments = assignments.filter((item) => item.propertyId === propertyId && item.status === "published" &&
    item.workDate >= range.from && item.workDate <= range.to && (!personal || item.employeeId === currentEmployeeId));
  const summaries = personal && !currentEmployeeId ? [] : getAttendanceShiftSummaries({ assignments, templates, punches, propertyId, ...(currentEmployeeId ? { employeeId: currentEmployeeId } : {}), fromDate: range.from, toDate: range.to });
  const visibleLeaveRequests = leaveRequests.filter((item) => item.propertyId === propertyId && (!personal || item.employeeId === currentEmployeeId));
  const leaveAttendanceConflicts = getLeaveAttendanceConflicts({ requests: visibleLeaveRequests, punches: punches.filter((item) => item.propertyId === propertyId) }).filter((item) => item.localDate >= range.from && item.localDate <= range.to);
  const punchableAssignments = getAttendancePunchableAssignments({ assignments: visibleAssignments, punches, propertyId, type: punchType });
  const selectedAssignment = visibleAssignments.find((item) => item.id === assignmentId);
  const correctionSource = punches.find((item) => item.id === correctionSourceId && item.propertyId === propertyId);
  const visibleCorrectionProposals = correctionProposals.filter((proposal) => proposal.sourcePunch.propertyId === propertyId);
  const statusLabel = (status: string) => ({
    not_recorded: ar ? "لم يسجل حضور" : "Not recorded",
    checked_in: ar ? "تم تسجيل الحضور" : "Checked in",
    complete: ar ? "حضور وانصراف مكتمل" : "Complete",
    missing_check_in: ar ? "انصراف بدون حضور" : "Missing check-in",
    missing_check_out: ar ? "ينتظر تسجيل الانصراف" : "Missing check-out",
    sequence_issue: ar ? "تسلسل بصمات يحتاج مراجعة" : "Punch sequence needs review",
  })[status] ?? status;
  const punchLabel = (type: AttendancePunchType) => type === "check_in" ? (ar ? "حضور" : "Check-in") : (ar ? "انصراف" : "Check-out");
  const employeeLabel = (id: string) => staff.find((item) => item.employeeId === id)?.name[locale] ?? id;
  const submitPunch = () => {
    if (!manager) return;
    if (!canAttributeAttendanceAction) {
      setNotice(ar ? "يلزم حساب موظف نشط داخل نطاق الفندق لتسجيل منفذ التعديل." : "An active employee account in the current property scope is required to identify the editor.");
      return;
    }
    const assignment = assignments.find((item) => item.id === assignmentId);
    const template = templates.find((item) => item.id === assignment?.templateId);
    const employee = staff.find((item) => item.employeeId === assignment?.employeeId);
    const occurredAt = new Date().toISOString();
    const result = createManualAttendancePunch({
      punchId: "PUNCH-" + Date.now(), assignment, template, staff: employee, type: punchType,
      localDateTime: localTime, reason, actorEmployeeId: activeEmployeeId,
      createdAt: occurredAt, existing: punches,
    });
    if (typeof result === "string") {
      const messages: Record<string, { ar: string; en: string }> = {
        reason_required: { ar: "سبب التسجيل اليدوي مطلوب.", en: "A reason is required for manual attendance." },
        invalid_local_datetime: { ar: "التاريخ أو الوقت غير صالح أو غير موجود في توقيت الفندق.", en: "Invalid or nonexistent local time in the property's timezone." },
        invalid_timezone: { ar: "المنطقة الزمنية للفندق غير صالحة.", en: "The property's timezone is invalid." },
        ambiguous_local_time: { ar: "هذا التوقيت يتكرر بسبب تغيير التوقيت الصيفي؛ اختر وقتًا غير ملتبس.", en: "This local time is ambiguous due to a daylight-saving transition." },
        assignment_not_found: { ar: "لم يتم العثور على الوردية.", en: "Shift assignment not found." },
        assignment_not_published: { ar: "لا يمكن تسجيل الحضور لوردية غير منشورة.", en: "Attendance can only be recorded for a published shift." },
        employee_not_eligible: { ar: "الموظف أو حسابه غير نشط.", en: "Employee or account is not active." },
        scope_mismatch: { ar: "بيانات الموظف والوردية لا تتطابق.", en: "Employee and shift scope do not match." },
        duplicate_punch: { ar: "تم تسجيل هذا النوع من البصمة لهذه الوردية بالفعل.", en: "This punch type already exists for this shift." },
        check_in_required: { ar: "سجل الحضور أولاً قبل الانصراف.", en: "Record check-in before check-out." },
        check_out_before_check_in: { ar: "وقت الانصراف يجب أن يكون بعد الحضور.", en: "Check-out must be after check-in." },
        invalid_existing_punch_history: { ar: "سجل الوردية يحتوي على أحداث غير صالحة أو متعارضة. راجع السجل قبل إضافة حدث جديد.", en: "This shift has invalid or conflicting punch history. Review the event log before adding another event." },
      };
      setNotice(messages[result]?.[locale] ?? (ar ? "تعذر تسجيل الحدث." : "Unable to record attendance event."));
      return;
    }
    setPunches((items) => [result, ...items]);
    setReason("");
    setNotice(ar ? "تم تسجيل الحدث اليدوي في المعاينة مع حفظ سببه ومصدره." : "Manual attendance event recorded in preview with its reason and source.");
  };
  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;
  return <main className="space-y-5">
    <PageHeader crumb={ar ? "الموارد البشرية" : "Human resources"} title={ar ? "الحضور والانصراف" : "Attendance"} subtitle={ar ? "متابعة حضور الورديات المنشورة وتسجيل الاستثناءات مع الاحتفاظ بمصدر الحدث وسببه." : "Review published shifts and record attendance exceptions while preserving event source and reason."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    {personal && <div className="flex justify-start"><Link to="/shift-scheduling" className="inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{ar ? "العودة إلى جدول الورديات" : "Back to shift schedule"}</Link></div>}
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "هذه معاينة أمامية فقط. لا يوجد اتصال بأجهزة البصمة أو تحديد موقع أو تحقق من هوية الجهاز. التسجيل اليدوي لا يمحو أحداث المصدر، ولا تُحسب التأخيرات أو الإضافي أو الرواتب قبل اعتماد سياسات الفندق." : "Frontend preview only: no fingerprint-device connection, GPS or device identity verification. Manual records preserve source history; lateness, overtime and payroll are not calculated until property policies are approved."}</div>
    {leaveAttendanceConflicts.length > 0 && <section className="panel space-y-3 border-amber-500/40 p-4"><div><h2 className="font-semibold">{ar ? "حضور مسجل خلال إجازة معتمدة" : "Attendance recorded during approved leave"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "استثناء يحتاج مراجعة الموارد البشرية. لا يتم حذف البصمة أو إلغاء الإجازة أو تعديل الراتب تلقائيًا." : "An exception for HR review. No punch, leave approval or payroll entry is automatically changed."}</p></div><div className="space-y-2">{leaveAttendanceConflicts.map((item) => {
        const key = item.requestId + ":" + item.punchId;
        const review = reviewedExceptions[key];
        return <div key={key} className="space-y-2 rounded-lg border p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{personal ? (ar ? "سجل حضورك" : "Your attendance") : employeeLabel(item.employeeId)} · {item.localDate}</p><p className="mt-1 text-muted-foreground">{item.punchType === "check_in" ? (ar ? "حضور" : "Check-in") : (ar ? "انصراف" : "Check-out")} · {item.source === "device_import" ? (ar ? "استيراد جهاز" : "Device import") : item.source === "manual" ? (ar ? "يدوي" : "Manual") : (ar ? "جهاز" : "Device")}</p></div><Badge variant={review ? "secondary" : "outline"}>{review ? (ar ? "تمت المراجعة في المعاينة" : "Reviewed in preview") : (ar ? "يتطلب مراجعة" : "Review required")}</Badge></div>
          {review ? <p className="rounded-md bg-muted/50 p-2 text-muted-foreground">{review.note} · {review.reviewerId} · {new Date(review.reviewedAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")}</p> : manager ? <div className="flex flex-wrap gap-2"><Input value={exceptionNotes[key] ?? ""} onChange={(event) => setExceptionNotes((current) => ({ ...current, [key]: event.target.value }))} placeholder={ar ? "ملاحظة مراجعة الموارد البشرية (مطلوبة)" : "HR review note (required)"} className="min-w-48 flex-1" /><Button size="sm" variant="outline" disabled={!canAttributeAttendanceAction || !exceptionNotes[key]?.trim()} onClick={() => { if (!canAttributeAttendanceAction) { setNotice(ar ? "يلزم حساب موظف نشط داخل نطاق الفندق لتسجيل المراجع." : "An active employee account in the current property scope is required to identify the reviewer."); return; } const note = exceptionNotes[key]!.trim(); setReviewedExceptions((current) => ({ ...current, [key]: { reviewerId: activeEmployeeId, reviewedAt: new Date().toISOString(), note } })); }}>{ar ? "تسجيل المراجعة" : "Record review"}</Button></div> : null}
        </div>;
      })}</div></section>}
    {summaries.some((item) => item.status === "sequence_issue") && <section className="panel space-y-3 border-destructive/40 p-4"><div><h2 className="font-semibold">{ar ? "استثناءات تسلسل الحضور والانصراف" : "Attendance sequence anomalies"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تظهر البصمات الأصلية كما وردت دون حذف أو تصحيح تلقائي. يلزم مراجعة الموارد البشرية قبل أي اعتماد لاحق." : "Original punch events are preserved as received. No automatic deletion or correction occurs; HR review is required before downstream approval."}</p></div><div className="space-y-2">{summaries.filter((item) => item.status === "sequence_issue").map((item) => <article key={item.assignment.id} className="rounded-lg border p-3 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{personal ? "" : employeeLabel(item.assignment.employeeId) + " · "}{item.assignment.workDate} · {ar ? item.template.name.ar : item.template.name.en}</p><Badge variant="destructive">{statusLabel(item.status)}</Badge></div><p className="mt-1 text-muted-foreground">{({checkout_without_checkin: ar ? "انصراف بدون حضور" : "Checkout without check-in", checkout_before_checkin: ar ? "وقت الانصراف أسبق من الحضور" : "Checkout timestamp precedes check-in", duplicate_check_in: ar ? "أكثر من حدث حضور" : "Multiple check-in events", duplicate_check_out: ar ? "أكثر من حدث انصراف" : "Multiple check-out events"} as const)[item.sequenceIssue ?? "checkout_without_checkin"]}</p><div className="mt-2 space-y-1">{(item.anomalousPunches ?? []).map((punch) => <p key={punch.id}>{punchLabel(punch.type)} · {new Date(punch.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en", { timeZone: item.template.timezone })} · {punch.source} · {punch.id}</p>)}</div></article>)}</div></section>}
    <section className="panel space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar ? "ملخص الأسبوع" : "Weekly attendance"}</h2><p className="text-xs text-muted-foreground">{range.from} — {range.to}</p></div><Input type="date" value={anchor} onChange={(event) => setAnchor(event.target.value)} className="w-auto" aria-label={ar ? "تاريخ الأسبوع" : "Week date"} /></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ar ? "ورديات منشورة" : "Published shifts"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{summaries.length}</p></article>
        <article className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ar ? "مكتملة" : "Complete"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{summaries.filter((item) => item.status === "complete").length}</p></article>
        <article className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ar ? "بدأت ولم تسجل الانصراف" : "Checked in, no check-out"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{summaries.filter((item) => item.status === "checked_in").length}</p></article>
        <article className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ar ? "لم تسجل بعد" : "Not recorded"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{summaries.filter((item) => item.status === "not_recorded").length}</p></article>
      </div>
      {summaries.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد ورديات منشورة في هذا الأسبوع." : "No published shifts in this week."}</p> : <div className="space-y-2">{summaries.map((item) => <article key={item.assignment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="font-medium">{personal ? "" : employeeLabel(item.assignment.employeeId) + " · "}{ar ? item.template.name.ar : item.template.name.en}</p><p className="mt-1 text-xs text-muted-foreground">{item.assignment.workDate} · {item.template.startTime}–{item.template.endTime} · {STAFF_DEPARTMENTS.find((d) => d.id === item.assignment.departmentId)?.[locale] ?? item.assignment.departmentId}</p><p className="mt-1 text-xs text-muted-foreground">{item.checkIn ? punchLabel("check_in") + ": " + new Date(item.checkIn.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en", { timeZone: item.template.timezone }) : ""}{item.checkOut ? " · " + punchLabel("check_out") + ": " + new Date(item.checkOut.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en", { timeZone: item.template.timezone }) : ""}{item.elapsedMinutes !== undefined ? " · " + item.elapsedMinutes + " " + (ar ? "دقيقة بين الحدثين" : "elapsed minutes") : ""}</p></div><Badge variant={item.status === "complete" ? "default" : "secondary"}>{statusLabel(item.status)}</Badge></article>)}</div>}
    </section>
    {manager && <section className="panel space-y-3 p-4"><div className="flex items-center gap-2"><Clock3 className="size-4" /><h2 className="font-semibold">{ar ? "تسجيل حضور أو انصراف يدوي" : "Record a manual punch"}</h2></div><p className="text-xs text-muted-foreground">{ar ? "للاستثناءات فقط. اختر وردية منشورة، وحدد الحدث ووقته بتوقيت الفندق، واكتب السبب." : "For exceptions only. Select a published shift, choose the event and its property-local time, and provide a reason."}</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "الوردية والموظف" : "Shift and employee"}</span><select value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر وردية" : "Select shift"}</option>{punchableAssignments.map((item) => <option key={item.id} value={item.id}>{employeeLabel(item.employeeId)} · {item.workDate} · {templates.find((t) => t.id === item.templateId)?.name[locale]}</option>)}</select></label>
      <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "نوع الحدث" : "Punch type"}</span><select value={punchType} onChange={(event) => { setPunchType(event.target.value as AttendancePunchType); setAssignmentId(""); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="check_in">{ar ? "حضور" : "Check-in"}</option><option value="check_out">{ar ? "انصراف" : "Check-out"}</option></select></label>
      <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "التاريخ والوقت (توقيت الفندق)" : "Date and time (property timezone)"}</span><Input type="datetime-local" value={localTime} onChange={(event) => setLocalTime(event.target.value)} /></label>
      <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "السبب (إلزامي)" : "Reason (required)"}</span><Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={ar ? "سبب التسجيل اليدوي" : "Why is this manual?"} /></label>
    </div><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{ar ? "المنطقة الزمنية:" : "Timezone:"} {selectedAssignment ? templates.find((item) => item.id === selectedAssignment.templateId)?.timezone : property?.timeZone ?? "—"}</p><Button size="sm" onClick={submitPunch} disabled={!assignmentId || !reason.trim()}><Check className="me-1 size-4" />{ar ? "حفظ الحدث" : "Save punch"}</Button></div>{notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}</section>}

    {manager && summaries.some((item) => item.status === "sequence_issue") && <section className="panel space-y-3 border-primary/30 p-4">
      <div><h2 className="font-semibold">{ar ? "طلبات تصحيح البصمة ومراجعة HR" : "Attendance correction requests and HR review"}</h2><p className="text-xs text-muted-foreground">{ar ? "كل تصحيح مقترح سجل منفصل؛ البصمة الأصلية لا تتغير، ولا توجد آثار رواتب." : "Each correction is a separate proposal; the original punch is never changed and no payroll effects are triggered."}</p></div>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs">{ar ? "البصمة الأصلية" : "Original punch"}<select className="mt-1 h-10 w-full rounded-lg border bg-background px-2" value={correctionSourceId} onChange={(e) => { setCorrectionSourceId(e.target.value); const p = punches.find((x) => x.id === e.target.value); if (p) setCorrectionTime(localDateTime(new Date(p.occurredAt))); }}><option value="">{ar ? "اختر حدثًا" : "Select event"}</option>{summaries.filter((x) => x.status === "sequence_issue").flatMap((x) => x.anomalousPunches ?? []).map((p) => <option key={p.id} value={p.id}>{employeeLabel(p.employeeId)} · {p.type} · {p.id}</option>)}</select></label>
        <label className="text-xs">{ar ? "الوقت المقترح بتوقيت الفندق" : "Proposed property-local time"}<Input className="mt-1" type="datetime-local" value={correctionTime} onChange={(e) => setCorrectionTime(e.target.value)} /></label>
        <label className="text-xs">{ar ? "سبب التصحيح" : "Correction reason"}<Input className="mt-1" value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} /></label>
      </div>
      <Button size="sm" disabled={!correctionSource || !correctionReason.trim() || !canAttributeAttendanceAction} onClick={() => {
        const result = createAttendanceCorrectionProposal({ id: "CORR-" + Date.now(), sourcePunch: correctionSource!, proposedLocalDateTime: correctionTime, proposedType: correctionSource!.type, reason: correctionReason, requestedBy: activeActor?.employeeId ?? "", requestedAt: new Date().toISOString(), existing: correctionProposals });
        if (typeof result === "string") { setNotice(ar ? "تعذر إنشاء طلب التصحيح: " + result : "Correction request failed: " + result); return; }
        setCorrectionProposals((items) => [result, ...items]); setCorrectionReason(""); setNotice(ar ? "تم إنشاء طلب منفصل للمراجعة." : "Separate correction request created for review.");
      }}>{ar ? "إرسال للمراجعة" : "Submit for review"}</Button>
      {visibleCorrectionProposals.map((proposal) => <article key={proposal.id} className="space-y-2 rounded-lg border p-3 text-xs"><div className="flex flex-wrap justify-between gap-2"><strong>{proposal.id} · {proposal.sourcePunch.id}</strong><Badge variant={proposal.status === "approved" ? "default" : proposal.status === "rejected" ? "destructive" : "secondary"}>{proposal.status}</Badge></div><p>{ar ? "الأصل:" : "Original:"} {proposal.sourcePunch.occurredAt} · {ar ? "المقترح:" : "Proposed:"} {proposal.proposedOccurredAt} · {proposal.reason}</p>
        {proposal.status === "pending" ? <div className="flex flex-wrap gap-2"><Input className="min-w-40 flex-1" placeholder={ar ? "ملاحظة المراجع مطلوبة" : "Required reviewer note"} value={correctionNotes[proposal.id] ?? ""} onChange={(e) => setCorrectionNotes((v) => ({ ...v, [proposal.id]: e.target.value }))} /><Button size="sm" disabled={!canAttributeAttendanceAction || activeEmployeeId === proposal.requestedBy || !correctionNotes[proposal.id]?.trim()} onClick={() => { const next = reviewAttendanceCorrectionProposal({ proposal, decision: "approved", reviewerId: activeActor?.employeeId ?? "", reviewedAt: new Date().toISOString(), reviewNote: correctionNotes[proposal.id] ?? "", reviewerAuthorized: manager }); if (typeof next === "string") { setNotice(next); return; } setCorrectionProposals((items) => items.map((item) => item.id === proposal.id ? next : item)); }}>{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="outline" disabled={!activeEmployeeId || activeEmployeeId === proposal.requestedBy || !correctionNotes[proposal.id]?.trim()} onClick={() => { const next = reviewAttendanceCorrectionProposal({ proposal, decision: "rejected", reviewerId: activeEmployeeId ?? "", reviewedAt: new Date().toISOString(), reviewNote: correctionNotes[proposal.id] ?? "", reviewerAuthorized: manager }); if (typeof next === "string") { setNotice(next); return; } setCorrectionProposals((items) => items.map((item) => item.id === proposal.id ? next : item)); }}>{ar ? "رفض" : "Reject"}</Button></div> : <p>{ar ? "مراجع الطلب:" : "Reviewer:"} {proposal.reviewedBy} · {proposal.reviewNote}</p>}</article>)}
      <p className="text-xs text-muted-foreground">{ar ? "حالة الطلبات مؤقتة في ذاكرة الصفحة فقط، وليست سجل تدقيق دائمًا أو اعتمادًا خادميًا." : "Request state is temporary page memory, not a durable audit log or server-side approval."}</p>
    </section>}
    {manager && <section className="panel space-y-3 p-4">
      <div><h2 className="font-semibold">{ar ? "استيراد الحضور من CSV" : "Import attendance from CSV"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "استخدم القالب القياسي. يجب تحديد رقم الموظف والوردية بدقة؛ لا يتم تخمين الورديات." : "Use the standard template. Employee and shift IDs must match exactly; shifts are never guessed."}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => {
          const csv = "employee_id,assignment_id,type,local_datetime,source_event_id\n";
          const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
          const link = document.createElement("a"); link.href = url; link.download = "attendance-import-template.csv"; link.click(); URL.revokeObjectURL(url);
        }}>{ar ? "تحميل قالب CSV" : "Download CSV template"}</Button>
        <label className="inline-flex h-9 cursor-pointer items-center rounded-md border px-3 text-sm font-medium hover:bg-muted">{ar ? "اختيار ملف CSV" : "Choose CSV file"}<input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (event) => {
          if (!manager) return;
          const file = event.target.files?.[0]; if (!file) return;
          setCsvName(file.name);
          const parsed = parseAttendanceCsv(await file.text());
          setCsvRows(parsed.rows); setCsvErrors(parsed.errors);
        }} /></label>
        {csvName && <span className="self-center text-xs text-muted-foreground">{csvName}</span>}
      </div>
      {csvErrors.length > 0 && <div role="alert" className="rounded-lg border border-destructive/30 p-3 text-xs"><p className="font-semibold">{ar ? "أخطاء تنسيق الملف" : "File format errors"}</p>{csvErrors.map((item) => <p key={item.rowNumber}>{ar ? "السطر" : "Row"} {item.rowNumber}: {item.message}</p>)}</div>}
      {csvRows.length > 0 && <><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{ar ? "معاينة" : "Preview"}: {csvPreview.filter((item) => item.punch).length} / {csvPreview.length} {ar ? "سطر صالح" : "valid rows"}</span><Button size="sm" disabled={csvErrors.length > 0 || csvPreview.length === 0 || csvPreview.some((item) => !item.punch)} onClick={() => {
        const imported = csvPreview.flatMap((item) => item.punch ? [item.punch] : []);
        setPunches((current) => [...imported, ...current]); setCsvRows([]); setCsvErrors([]); setCsvName("");
        setNotice(ar ? "تم استيراد أحداث CSV إلى المعاينة المحلية." : "CSV events imported into local preview.");
      }}>{ar ? "اعتماد الاستيراد في المعاينة" : "Import into preview"}</Button></div>
      <div className="max-h-64 overflow-auto rounded-lg border"><table className="w-full text-start text-xs"><thead className="sticky top-0 bg-muted"><tr><th className="p-2">{ar ? "السطر" : "Row"}</th><th className="p-2">{ar ? "الموظف / الوردية" : "Employee / shift"}</th><th className="p-2">{ar ? "الحدث والوقت" : "Event / time"}</th><th className="p-2">{ar ? "النتيجة" : "Result"}</th></tr></thead><tbody>{csvPreview.map((item) => <tr key={item.row.rowNumber} className="border-t"><td className="p-2">{item.row.rowNumber}</td><td className="p-2">{item.row.employeeId} / {item.row.assignmentId}</td><td className="p-2">{item.row.type}<br />{item.row.localDateTime}</td><td className="p-2">{item.punch ? <Badge variant="outline">{ar ? "صالح" : "Valid"}</Badge> : <span className="text-destructive">{item.error}</span>}</td></tr>)}</tbody></table></div></>}
    </section>}
\n    <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "سجل أحداث الحضور" : "Attendance event log"}</h2>{punches.filter((item) => item.propertyId === propertyId && (!personal || item.employeeId === currentEmployeeId) && summaries.some((summary) => summary.assignment.id === item.assignmentId)).length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لا توجد أحداث مسجلة لهذا الأسبوع." : "No attendance events recorded for this week."}</p> : <div className="space-y-2">{punches.filter((item) => item.propertyId === propertyId && (!currentEmployeeId || item.employeeId === currentEmployeeId) && summaries.some((summary) => summary.assignment.id === item.assignmentId)).map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{employeeLabel(item.employeeId)} · {punchLabel(item.type)}</p><p className="text-xs text-muted-foreground">{new Date(item.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en", { timeZone: item.timezone })} · {item.timezone} · {ar ? "يدوي" : "Manual"}</p><p className="text-xs text-muted-foreground">{item.reason}</p></div><Badge variant="outline">{item.source}</Badge></article>)}</div>}</section>
  </main>;
}
