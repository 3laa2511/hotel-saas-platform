import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, Check, Plus, Send, X } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useShiftSchedulingPreview } from "@/providers/shift-scheduling-preview-provider";
import { useLeaveManagementPreview } from "@/providers/leave-management-preview-provider";
import { STAFF_DEPARTMENTS, getActivePropertyStaff, type StaffDepartmentId } from "@/services/staff";
import { authorizeShiftScheduleManager, cancelShiftAssignment, createShiftPublicationAuditEvents, createShiftSwapAuditEvent, createShiftSwapRequest, getEmployeePublishedShifts, respondToShiftSwapRequest, reviewShiftSwapRequest, updateShiftAssignment, validateShiftAssignment, validateShiftTemplate, type ShiftAssignment, type ShiftTemplate } from "@/services/shift-scheduling";
import { getLeaveShiftConflicts } from "@/services/leave-management";

const managerRoles = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "hrManager", "frontDeskManager", "housekeepingManager", "maintenanceManager", "foodBeverageManager"];
function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function weekDays(anchor: string) {
  const date = new Date(anchor + "T12:00:00");
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(date);
    next.setDate(date.getDate() + index);
    return dateKey(next);
  });
}
export function ShiftSchedulingPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, propertyId, property, canAccess } = useWorkspace();
  const { staff: staffRegistry, activeEmployeeId } = useStaffWorkPreview();
  const { templates, assignments, setTemplates, setAssignments, history, setHistory, swapRequests, setSwapRequests, swapHistory, setSwapHistory } = useShiftSchedulingPreview();
  const { requests: leaveRequests } = useLeaveManagementPreview();
  const ar = locale === "ar";
  const manager = managerRoles.includes(previewRole) && workspace !== "employee";
  const allowed = canAccess("scheduling") && ["company", "property", "employee"].includes(workspace);
  const activeStaff = useMemo(() => getActivePropertyStaff(propertyId, staffRegistry), [propertyId, staffRegistry]);
  const [anchor, setAnchor] = useState(() => dateKey(new Date()));
  const [departmentId, setDepartmentId] = useState<StaffDepartmentId | "all">("all");
  const [employeeId, setEmployeeId] = useState(activeEmployeeId || activeStaff[0]?.employeeId || "");
  const [showTemplate, setShowTemplate] = useState(false);
  const [showAssignment, setShowAssignment] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [breakMinutes, setBreakMinutes] = useState("60");
  const [templateDepartment, setTemplateDepartment] = useState<StaffDepartmentId>("PILOT-HK");
  const [assignmentTemplateId, setAssignmentTemplateId] = useState("");
  const [assignmentEmployeeId, setAssignmentEmployeeId] = useState("");
  const [assignmentDate, setAssignmentDate] = useState(() => dateKey(new Date()));
  const [notice, setNotice] = useState("");
  const [cancelTarget, setCancelTarget] = useState<ShiftAssignment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [editTarget, setEditTarget] = useState<ShiftAssignment | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTemplateId, setEditTemplateId] = useState("");
  const [editEmployeeId, setEditEmployeeId] = useState("");
  const [editReason, setEditReason] = useState("");
  const [swapOwnAssignmentId, setSwapOwnAssignmentId] = useState("");
  const [swapTargetEmployeeId, setSwapTargetEmployeeId] = useState("");
  const [swapTargetAssignmentId, setSwapTargetAssignmentId] = useState("");
  const [swapReason, setSwapReason] = useState("");
  const [managerSwapReason, setManagerSwapReason] = useState("");
  const days = useMemo(() => weekDays(anchor), [anchor]);
  const visibleTemplates = templates.filter((item) => item.propertyId === propertyId && (departmentId === "all" || item.departmentId === departmentId));
  const personal = workspace === "employee";
  const currentEmployeeId = personal ? activeEmployeeId : employeeId;
  const personalShifts = getEmployeePublishedShifts(assignments, templates, currentEmployeeId, propertyId, days[0]!, days[6]!);
  const ownSwapAssignments = assignments.filter((item) => item.employeeId === currentEmployeeId && item.propertyId === propertyId && item.status === "published");
  const targetSwapAssignments = assignments.filter((item) => item.employeeId === swapTargetEmployeeId && item.propertyId === propertyId && item.status === "published" && item.departmentId === ownSwapAssignments.find((row) => row.id === swapOwnAssignmentId)?.departmentId);
  const incomingSwapRequests = swapRequests.filter((item) => item.propertyId === propertyId && item.targetEmployeeId === currentEmployeeId && item.status === "pending_target");
  const managerSwapRequests = swapRequests.filter((item) => item.propertyId === propertyId && item.status === "pending_manager");
  const relevantLeaveRequests = leaveRequests.filter((item) => item.propertyId === propertyId && (!personal || item.employeeId === currentEmployeeId));
  const weekLeaveConflicts = getLeaveShiftConflicts({ requests: relevantLeaveRequests, assignments: assignments.filter((item) => item.propertyId === propertyId && days.includes(item.workDate)), templates });
  const filteredAssignments = assignments.filter((item) => item.propertyId === propertyId && days.includes(item.workDate) &&
    (departmentId === "all" || item.departmentId === departmentId) &&
    (!personal || (item.employeeId === currentEmployeeId && item.status === "published")));
  const selectedTemplate = templates.find((item) => item.id === assignmentTemplateId);
  const templateEmployees = activeStaff.filter((item) => item.departmentId === selectedTemplate?.departmentId);
  const dayLabel = (value: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en", { weekday: "short", day: "numeric", month: "short" }).format(new Date(value + "T12:00:00"));
  const departmentLabel = (id: string) => STAFF_DEPARTMENTS.find((item) => item.id === id)?.[locale] ?? id;
  const employeeLabel = (id: string) => activeStaff.find((item) => item.employeeId === id)?.name[locale] ?? id;
  const templateLabel = (item: ShiftTemplate) => item.name[locale];
  const statusLabel = (status: ShiftAssignment["status"]) => ({ draft: ar ? "مسودة" : "Draft", published: ar ? "منشورة" : "Published", cancelled: ar ? "ملغاة" : "Cancelled" })[status];

  if (!allowed || (!manager && !personal)) return <div className="panel p-6"><PermissionDenied /></div>;

  const requireScheduleManager = () => {
    const error = authorizeShiftScheduleManager({ actorRole: previewRole, actorEmployeeId: activeEmployeeId, propertyId, staff: staffRegistry });
    if (!manager || error) {
      setNotice(ar ? "هذه العملية للمديرين فقط، وتتطلب هوية موظف نشطة داخل الفندق." : "This action is manager-only and requires an active employee identity in this property.");
      return false;
    }
    return true;
  };

  const createTemplate = () => {
    if (!requireScheduleManager()) return;
    const name = templateName.trim();
    if (!name) { setNotice(ar ? "أدخل اسم قالب الوردية." : "Enter a shift template name."); return; }
    const next: ShiftTemplate = {
      id: "SHF-" + Date.now(), propertyId, departmentId: templateDepartment,
      name: { ar: name, en: name }, startTime, endTime, breakMinutes: Number(breakMinutes),
      timezone: property?.timeZone || "Africa/Cairo", activeFrom: dateKey(new Date()),
    };
    const error = validateShiftTemplate(next);
    if (error) { setNotice(ar ? "راجع اسم الوردية ووقتها ومدة الراحة والتواريخ." : "Check the shift name, times, break and active dates."); return; }
    setTemplates((items) => [...items, next]);
    setTemplateName(""); setShowTemplate(false);
    setNotice(ar ? "تم إنشاء قالب الوردية في المعاينة." : "Shift template added to preview.");
  };
  const createAssignment = () => {
    if (!requireScheduleManager()) return;
    const template = templates.find((item) => item.id === assignmentTemplateId);
    const staff = activeStaff.find((item) => item.employeeId === assignmentEmployeeId);
    const next: ShiftAssignment = {
      id: "ASG-" + Date.now(), templateId: assignmentTemplateId, propertyId,
      departmentId: template?.departmentId ?? templateDepartment, employeeId: assignmentEmployeeId,
      workDate: assignmentDate, status: "draft", updatedAt: new Date().toISOString(),
    };
    const error = validateShiftAssignment({ assignment: next, template, staff, existing: assignments, templates });
    if (error) {
      const messages: Record<string, { ar: string; en: string }> = {
        invalid_date: { ar: "تاريخ الوردية غير صحيح.", en: "Invalid shift date." },
        template_not_effective: { ar: "القالب غير فعال في هذا التاريخ.", en: "Template is not effective on this date." },
        employee_not_eligible: { ar: "الموظف أو حسابه غير نشط.", en: "Employee or login account is not active." },
        scope_mismatch: { ar: "الفندق أو القسم لا يتطابق مع الموظف والقالب.", en: "Property or department does not match the employee and template." },
        duplicate_assignment: { ar: "يوجد تعيين مماثل لهذا الموظف والقالب والتاريخ.", en: "This employee already has this template on that date." },
        overlapping_shift: { ar: "الوردية تتعارض مع وردية أخرى للموظف.", en: "This shift overlaps another shift for the employee." },
      };
      setNotice(messages[error]?.[locale] ?? (ar ? "بيانات الوردية غير صالحة." : "Invalid shift assignment."));
      return;
    }
    setAssignments((items) => [...items, next]);
    setShowAssignment(false); setAssignmentEmployeeId("");
    setNotice(ar ? "تمت إضافة الوردية كمسودة ولم تُنشر بعد." : "Shift added as a draft; it has not been published.");
  };
  const publishWeek = () => {
    if (!requireScheduleManager()) return;
    const weekDrafts = assignments.filter((item) => item.propertyId === propertyId && days.includes(item.workDate) && item.status === "draft");
    if (weekDrafts.length === 0) { setNotice(ar ? "لا توجد ورديات مسودة للنشر هذا الأسبوع." : "There are no draft shifts to publish this week."); return; }
    const approvedLeaveConflicts = getLeaveShiftConflicts({ requests: relevantLeaveRequests.filter((item) => item.status === "approved"), assignments: weekDrafts, templates });
    if (approvedLeaveConflicts.length > 0) {
      setNotice(ar ? `تعذر نشر الجدول: توجد ${approvedLeaveConflicts.length} وردية مسودة تتعارض مع إجازات معتمدة. عدّل التعيينات أو راجع الإجازات أولًا.` : `Schedule not published: ${approvedLeaveConflicts.length} draft shift(s) conflict with approved leave. Adjust assignments or review the leave records first.`);
      return;
    }
    const publishedAt = new Date().toISOString();
    const publishEvents = createShiftPublicationAuditEvents({
      assignments: weekDrafts, ...(activeEmployeeId ? { actorEmployeeId: activeEmployeeId } : {}),
      occurredAt: publishedAt, eventIdPrefix: "PUBLISH-" + Date.now(),
    });
    setAssignments((items) => items.map((item) => item.propertyId === propertyId && days.includes(item.workDate) && item.status === "draft" ? { ...item, status: "published", publishedAt, updatedAt: publishedAt } : item));
    setHistory((items) => [...publishEvents, ...items]);
    setNotice(ar ? "تم نشر مسودات الأسبوع في المعاينة وتسجيل كل عملية نشر في سجل المراجعة." : "Draft shifts for this week are published in preview and each publication is recorded in the audit history.");
  };
  const cancelAssignment = (assignment: ShiftAssignment) => { setCancelTarget(assignment); setCancelReason(""); };
  const confirmCancelAssignment = () => {
    if (!requireScheduleManager()) return;
    if (!cancelTarget) return;
    const result = cancelShiftAssignment({ assignment: cancelTarget, reason: cancelReason, occurredAt: new Date().toISOString(), eventId: "EVT-" + Date.now() });
    if (!result) { setNotice(ar ? "لا يمكن الإلغاء بدون سبب أو لأن الوردية ملغاة بالفعل." : "A reason is required and an already-cancelled shift cannot be cancelled again."); return; }
    setAssignments((items) => items.map((item) => item.id === cancelTarget.id ? result.assignment : item));
    setHistory((items) => [result.event, ...items]); setCancelTarget(null); setCancelReason("");
    setNotice(ar ? "تم إلغاء الوردية وتسجيل السبب في سجل التغييرات." : "Shift cancelled and the reason was added to the change history.");
  };
  const editAssignment = (assignment: ShiftAssignment) => { setEditTarget(assignment); setEditDate(assignment.workDate); setEditTemplateId(assignment.templateId); setEditEmployeeId(assignment.employeeId); setEditReason(""); };
  const confirmEditAssignment = () => {
    if (!requireScheduleManager()) return;
    if (!editTarget) return;
    const template = templates.find((item) => item.id === editTemplateId && item.propertyId === propertyId);
    const staff = activeStaff.find((item) => item.employeeId === editEmployeeId);
    const next = { ...editTarget, templateId: editTemplateId, departmentId: template?.departmentId ?? editTarget.departmentId, employeeId: editEmployeeId, workDate: editDate };
    const result = updateShiftAssignment({ assignment: editTarget, next, template, staff, existing: assignments, templates, reason: editReason, occurredAt: new Date().toISOString(), eventId: "EVT-" + Date.now() });
    if (typeof result === "string") {
      const messages: Record<string, { ar: string; en: string }> = {
        reason_required: { ar: "سبب التعديل مطلوب.", en: "A change reason is required." },
        immutable_status: { ar: "لا يمكن تعديل وردية ملغاة.", en: "Cancelled shifts cannot be edited." },
        invalid_date: { ar: "تاريخ الوردية غير صحيح.", en: "Invalid shift date." },
        template_not_effective: { ar: "قالب الوردية غير فعال في التاريخ المحدد.", en: "Template is not effective on that date." },
        employee_not_eligible: { ar: "الموظف أو حسابه غير نشط.", en: "Employee or account is not active." },
        scope_mismatch: { ar: "الفندق أو القسم لا يتطابق مع الموظف والقالب.", en: "Property or department scope does not match." },
        duplicate_assignment: { ar: "يوجد تعيين مماثل بالفعل.", en: "A matching assignment already exists." },
        overlapping_shift: { ar: "التعديل يتعارض مع وردية أخرى للموظف.", en: "The edited shift overlaps another shift for the employee." },
        invalid_time: { ar: "وقت الوردية غير صالح.", en: "Invalid shift time." },
        invalid_duration: { ar: "مدة الوردية غير صالحة.", en: "Invalid shift duration." },
        invalid_break: { ar: "مدة الراحة غير صالحة.", en: "Invalid break duration." },
      };
      setNotice(messages[result]?.[locale] ?? (ar ? "تعذر تعديل الوردية." : "Unable to update shift.")); return;
    }
    setAssignments((items) => items.map((item) => item.id === editTarget.id ? result.assignment : item));
    setHistory((items) => [result.event, ...items]); setEditTarget(null); setEditReason("");
    setNotice(ar ? "تم تعديل تاريخ الوردية وتسجيل القيم القديمة والجديدة." : "Shift date updated; previous and new values were recorded.");
  };
  const submitSwapRequest = () => {
    const own = assignments.find((item) => item.id === swapOwnAssignmentId);
    const target = assignments.find((item) => item.id === swapTargetAssignmentId);
    const result = createShiftSwapRequest({
      requestId: "SWAP-" + Date.now(), requesterAssignment: own, targetAssignment: target,
      requesterStaff: activeStaff.find((item) => item.employeeId === currentEmployeeId),
      targetStaff: activeStaff.find((item) => item.employeeId === swapTargetEmployeeId),
      reason: swapReason, occurredAt: new Date().toISOString(),
    });
    if (typeof result === "string") { setNotice(ar ? "تعذر إرسال طلب التبديل. راجع الوردية والموظف والسبب." : "Unable to submit swap request. Check the shifts, employee and reason."); return; }
    setSwapRequests((items) => [result, ...items]);
    setSwapHistory((items) => [createShiftSwapAuditEvent({ eventId: "SWAP-EVT-" + Date.now(), request: result, action: "requested", occurredAt: result.createdAt, actorEmployeeId: currentEmployeeId, reason: result.reason }), ...items]);
    setSwapReason(""); setSwapTargetAssignmentId("");
    setNotice(ar ? "تم إرسال الطلب للموظف الآخر، ولن يتغير الجدول قبل موافقة المدير." : "Request sent to the other employee. The schedule will not change until manager approval.");
  };
  const answerSwapRequest = (requestId: string, accept: boolean) => {
    const request = swapRequests.find((item) => item.id === requestId);
    if (!request) { setNotice(ar ? "الطلب غير موجود." : "Swap request not found."); return; }
    const occurredAt = new Date().toISOString();
    const result = respondToShiftSwapRequest({ request, actorEmployeeId: currentEmployeeId, accept, occurredAt });
    if (typeof result === "string") { setNotice(ar ? "تعذر تحديث طلب التبديل." : "Unable to update swap request."); return; }
    setSwapRequests((items) => items.map((item) => item.id === requestId ? result : item));
    setSwapHistory((items) => [createShiftSwapAuditEvent({
      eventId: "SWAP-EVT-" + Date.now(), request: result, action: accept ? "accepted" : "declined",
      occurredAt, actorEmployeeId: currentEmployeeId,
      reason: accept ? (ar ? "قبول الموظف المستهدف" : "Target employee accepted") : (ar ? "رفض الموظف المستهدف" : "Target employee declined"),
    }), ...items]);
    setNotice(accept ? (ar ? "قبلت الطلب وأُرسل للمدير للمراجعة." : "You accepted; the request is now awaiting manager review.") : (ar ? "تم رفض طلب التبديل." : "Swap request declined."));
  };
  const reviewSwapRequest = (requestId: string, approve: boolean) => {
    if (!manager || !activeEmployeeId) { setNotice(ar ? "لا تملك صلاحية أو هوية موظف معتمدة لمراجعة الطلب." : "You are not authorized or do not have an active employee identity to review this request."); return; }
    const request = swapRequests.find((item) => item.id === requestId);
    if (!request) { setNotice(ar ? "الطلب غير موجود." : "Swap request not found."); return; }
    const occurredAt = new Date().toISOString();
    const result = reviewShiftSwapRequest({
      request, assignments, templates, staff: activeStaff, managerPropertyId: propertyId,
      actorEmployeeId: activeEmployeeId, actorRole: previewRole, approve, reason: managerSwapReason, occurredAt,
    });
    if (typeof result === "string") { setNotice(ar ? "تعذر اعتماد الطلب. راجع السبب أو أهلية الموظفين أو تعارض الورديات." : "Unable to review request. Check the reason, employee eligibility and shift conflicts."); return; }
    const beforeAssignments = assignments.filter((item) => item.id === request.requesterAssignmentId || item.id === request.targetAssignmentId);
    const afterAssignments = result.assignments.filter((item) => item.id === request.requesterAssignmentId || item.id === request.targetAssignmentId);
    setSwapRequests((items) => items.map((item) => item.id === requestId ? result.request : item));
    setSwapHistory((items) => [createShiftSwapAuditEvent({
      eventId: "SWAP-EVT-" + Date.now(), request: result.request, action: approve ? "approved" : "rejected",
      occurredAt, ...(activeEmployeeId ? { actorEmployeeId: activeEmployeeId } : {}), reason: managerSwapReason,
      ...(approve ? {
        before: { requesterEmployeeId: beforeAssignments.find((item) => item.id === request.requesterAssignmentId)!.employeeId, targetEmployeeId: beforeAssignments.find((item) => item.id === request.targetAssignmentId)!.employeeId },
        after: { requesterEmployeeId: afterAssignments.find((item) => item.id === request.requesterAssignmentId)!.employeeId, targetEmployeeId: afterAssignments.find((item) => item.id === request.targetAssignmentId)!.employeeId },
      } : {}),
    }), ...items]);
    if (approve) setAssignments(result.assignments);
    setManagerSwapReason("");
    setNotice(approve ? (ar ? "تم اعتماد التبديل وتحديث إسناد الورديتين." : "Swap approved and both shift assignments were updated.") : (ar ? "تم رفض الطلب مع الاحتفاظ بالجدول كما هو." : "Request rejected; the schedule remains unchanged."));
  };
  const previousWeek = () => { const date = new Date(anchor + "T12:00:00"); date.setDate(date.getDate() - 7); setAnchor(dateKey(date)); };
  const nextWeek = () => { const date = new Date(anchor + "T12:00:00"); date.setDate(date.getDate() + 7); setAnchor(dateKey(date)); };

  return <main className="space-y-5">
    <PageHeader crumb={ar ? "الموارد البشرية" : "Human resources"} title={ar ? "جدولة الورديات" : "Shift scheduling"} subtitle={ar ? "أنشئ قوالب مرنة، وزّع الموظفين، راجع التعارضات، ثم انشر الجدول الأسبوعي." : "Create flexible shift templates, assign eligible staff, review conflicts, then publish the weekly schedule."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "الجدول الحالي محفوظ داخل حالة الواجهة فقط. لا توجد دعوات أو إشعارات أو حضور فعلي أو تخزين دائم. النشر هنا معاينة مرئية للموظفين وليس اعتمادًا خادميًا." : "Schedules currently live in shared in-memory UI state only. There is no delivery, attendance capture or durable storage. Publishing updates the preview for employees; it is not server-side approval."}</div>
    {weekLeaveConflicts.length > 0 && <section className="panel space-y-3 border-amber-500/40 p-4"><div><h2 className="font-semibold">{ar ? "تعارضات الإجازات هذا الأسبوع" : "Leave conflicts this week"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تُعرض التعارضات مع المسودات والورديات المنشورة. نشر وردية تتعارض مع إجازة معتمدة ممنوع في هذه المعاينة." : "Conflicts include draft and published shifts. Publishing a shift that conflicts with approved leave is blocked in this preview."}</p></div><div className="space-y-2">{weekLeaveConflicts.map((item) => <div key={`${item.requestId}-${item.assignmentId}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-xs"><div><p className="font-medium">{personal ? (ar ? "وردية مرتبطة بطلبك" : "Your shift") : employeeLabel(item.employeeId)} · {item.workDate}</p><p className="mt-1 text-muted-foreground">{item.shiftStart}–{item.shiftEnd} · {item.assignmentStatus === "draft" ? (ar ? "مسودة" : "Draft") : (ar ? "منشورة" : "Published")}</p></div><Badge variant={item.leaveStatus === "approved" ? "destructive" : "outline"}>{item.leaveStatus === "approved" ? (ar ? "إجازة معتمدة" : "Approved leave") : (ar ? "طلب إجازة قيد المراجعة" : "Pending leave request")}</Badge></div>)}</div></section>}
    <section className="panel space-y-3 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-semibold">{ar ? property?.name.ar : property?.name.en}</p><p className="text-xs text-muted-foreground">{ar ? "أسبوع العمل" : "Work week"} · {days[0]} — {days[6]}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={previousWeek}>{ar ? "السابق" : "Previous"}</Button>
          <Input type="date" value={anchor} onChange={(event) => setAnchor(event.target.value)} className="w-auto" aria-label={ar ? "تاريخ الأسبوع" : "Week date"} />
          <Button size="sm" variant="outline" onClick={nextWeek}>{ar ? "التالي" : "Next"}</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-xs"><span className="mb-1 block font-medium">{ar ? "القسم" : "Department"}</span><select value={departmentId} onChange={(event) => setDepartmentId(event.target.value as StaffDepartmentId | "all")} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="all">{ar ? "كل الأقسام" : "All departments"}</option>{STAFF_DEPARTMENTS.map((item) => <option key={item.id} value={item.id}>{item[locale]}</option>)}</select></label>
        {manager && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setShowTemplate((value) => !value)}><Plus className="me-1 size-4" />{ar ? "قالب وردية" : "Shift template"}</Button><Button size="sm" onClick={() => setShowAssignment((value) => !value)} disabled={templates.length === 0}><Plus className="me-1 size-4" />{ar ? "إسناد وردية" : "Assign shift"}</Button><Button size="sm" variant="secondary" onClick={publishWeek}><Send className="me-1 size-4" />{ar ? "نشر الأسبوع" : "Publish week"}</Button></div>}
      </div>
      {showTemplate && manager && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "اسم القالب" : "Template name"}</span><Input value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder={ar ? "وردية صباحية" : "Morning shift"} /></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "القسم" : "Department"}</span><select value={templateDepartment} onChange={(event) => setTemplateDepartment(event.target.value as StaffDepartmentId)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{STAFF_DEPARTMENTS.map((item) => <option key={item.id} value={item.id}>{item[locale]}</option>)}</select></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "بداية الوردية" : "Start"}</span><Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "نهاية الوردية" : "End"}</span><Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} /></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "الراحة بالدقائق" : "Break (minutes)"}</span><Input type="number" min="0" value={breakMinutes} onChange={(event) => setBreakMinutes(event.target.value)} /></label>
        <div className="flex items-end gap-2"><Button size="sm" onClick={createTemplate}>{ar ? "حفظ القالب" : "Save template"}</Button><Button size="sm" variant="ghost" onClick={() => setShowTemplate(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div>
      </div>}
      {showAssignment && manager && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "القالب" : "Template"}</span><select value={assignmentTemplateId} onChange={(event) => { setAssignmentTemplateId(event.target.value); setAssignmentEmployeeId(""); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر قالبًا" : "Select template"}</option>{visibleTemplates.map((item) => <option key={item.id} value={item.id}>{templateLabel(item)} · {departmentLabel(item.departmentId)}</option>)}</select></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "الموظف" : "Employee"}</span><select value={assignmentEmployeeId} onChange={(event) => setAssignmentEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر موظفًا" : "Select employee"}</option>{templateEmployees.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]}</option>)}</select></label>
        <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "تاريخ الوردية" : "Shift date"}</span><Input type="date" value={assignmentDate} onChange={(event) => setAssignmentDate(event.target.value)} /></label>
        <div className="flex items-end gap-2"><Button size="sm" onClick={createAssignment} disabled={!assignmentTemplateId || !assignmentEmployeeId}>{ar ? "إضافة مسودة" : "Add draft"}</Button><Button size="sm" variant="ghost" onClick={() => setShowAssignment(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div>
      </div>}
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
    </section>
    {personal ? <section className="panel space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{ar ? "جدولي المنشور" : "My published schedule"}</h2><Link to="/attendance" className="inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{ar ? "فتح سجل الحضور والانصراف" : "Open attendance"}</Link></div>{personalShifts.length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لا توجد ورديات منشورة لك خلال هذا الأسبوع." : "No published shifts for you this week."}</p> : <div className="divide-y">{personalShifts.map(({ assignment, template }) => <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{dayLabel(assignment.workDate)} · {templateLabel(template)}</p><p className="text-xs text-muted-foreground">{departmentLabel(assignment.departmentId)} · {template.timezone}</p></div><Badge>{template.startTime}–{template.endTime}</Badge></div>)}</div>}
      <div className="border-t pt-4 space-y-3">
        <div className="flex items-center gap-2"><ArrowLeftRight className="size-4" /><h3 className="font-semibold">{ar ? "طلب تبديل وردية" : "Request a shift swap"}</h3></div>
        <p className="text-xs text-muted-foreground">{ar ? "اختر ورديتك ووردية زميل من نفس الفندق والقسم. التبديل لا يتم إلا بعد قبول الزميل واعتماد المدير." : "Choose your shift and a colleague's shift in the same property and department. Both employee acceptance and manager approval are required."}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "ورديتي" : "My shift"}</span><select value={swapOwnAssignmentId} onChange={(event) => { setSwapOwnAssignmentId(event.target.value); setSwapTargetEmployeeId(""); setSwapTargetAssignmentId(""); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر وردية منشورة" : "Select a published shift"}</option>{ownSwapAssignments.map((item) => <option key={item.id} value={item.id}>{dayLabel(item.workDate)} · {templates.find((row) => row.id === item.templateId)?.name[locale] ?? item.templateId}</option>)}</select></label>
          <label className="text-xs"><span className="mb-1 block font-medium">{ar ? "الموظف المطلوب" : "Colleague"}</span><select value={swapTargetEmployeeId} onChange={(event) => { setSwapTargetEmployeeId(event.target.value); setSwapTargetAssignmentId(""); }} disabled={!swapOwnAssignmentId} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر موظفًا" : "Select employee"}</option>{activeStaff.filter((item) => item.employeeId !== currentEmployeeId && item.departmentId === ownSwapAssignments.find((row) => row.id === swapOwnAssignmentId)?.departmentId).map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]}</option>)}</select></label>
          <label className="text-xs sm:col-span-2"><span className="mb-1 block font-medium">{ar ? "وردية الزميل" : "Colleague's shift"}</span><select value={swapTargetAssignmentId} onChange={(event) => setSwapTargetAssignmentId(event.target.value)} disabled={!swapTargetEmployeeId} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر وردية منشورة" : "Select a published shift"}</option>{targetSwapAssignments.map((item) => <option key={item.id} value={item.id}>{dayLabel(item.workDate)} · {templates.find((row) => row.id === item.templateId)?.name[locale] ?? item.templateId}</option>)}</select></label>
          <label className="text-xs sm:col-span-2"><span className="mb-1 block font-medium">{ar ? "سبب التبديل" : "Reason for swap"}</span><Input value={swapReason} onChange={(event) => setSwapReason(event.target.value)} placeholder={ar ? "اكتب سبب الطلب" : "Why do you need this swap?"} /></label>
        </div>
        <Button size="sm" onClick={submitSwapRequest} disabled={!swapOwnAssignmentId || !swapTargetEmployeeId || !swapTargetAssignmentId || !swapReason.trim()}><ArrowLeftRight className="me-1 size-4" />{ar ? "إرسال طلب التبديل" : "Send swap request"}</Button>
      </div>
      {incomingSwapRequests.length > 0 && <div className="border-t pt-4 space-y-2"><h3 className="font-semibold">{ar ? "طلبات واردة إليّ" : "Requests sent to me"}</h3>{incomingSwapRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="text-sm"><p className="font-medium">{ar ? "طلب من" : "Request from"} {employeeLabel(request.requesterEmployeeId)}</p><p className="text-xs text-muted-foreground">{request.reason}</p></div><div className="flex gap-2"><Button size="sm" onClick={() => answerSwapRequest(request.id, true)}><Check className="me-1 size-4" />{ar ? "قبول" : "Accept"}</Button><Button size="sm" variant="outline" onClick={() => answerSwapRequest(request.id, false)}><X className="me-1 size-4" />{ar ? "رفض" : "Decline"}</Button></div></div>)}</div>}
      {swapRequests.filter((item) => item.propertyId === propertyId && (item.requesterEmployeeId === currentEmployeeId || item.targetEmployeeId === currentEmployeeId) && item.status !== "pending_target").length > 0 && <div className="border-t pt-4 space-y-2"><h3 className="font-semibold">{ar ? "متابعة طلباتي" : "My swap requests"}</h3>{swapRequests.filter((item) => item.propertyId === propertyId && (item.requesterEmployeeId === currentEmployeeId || item.targetEmployeeId === currentEmployeeId) && item.status !== "pending_target").map((request) => <div key={request.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{request.status === "pending_manager" ? (ar ? "بانتظار اعتماد المدير" : "Awaiting manager approval") : request.status === "approved" ? (ar ? "تم اعتماد التبديل" : "Swap approved") : request.status === "declined_by_target" ? (ar ? "رفض الموظف الآخر" : "Declined by colleague") : (ar ? "رفض المدير" : "Rejected by manager")}</p><p className="mt-1 text-xs text-muted-foreground">{request.reason}{request.managerReason ? " · " + request.managerReason : ""}</p></div>)}</div>}
    </section> : <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {days.map((day) => <article key={day} className="panel min-w-0 p-3"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{dayLabel(day)}</h2><Badge variant="outline">{filteredAssignments.filter((item) => item.workDate === day).length}</Badge></div><div className="space-y-2">{filteredAssignments.filter((item) => item.workDate === day).map((item) => { const template = templates.find((row) => row.id === item.templateId); return <div key={item.id} className="rounded-lg border bg-muted/20 p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{employeeLabel(item.employeeId)}</p><Badge variant={item.status === "published" ? "default" : "secondary"}>{statusLabel(item.status)}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{template ? templateLabel(template) + " · " + template.startTime + "–" + template.endTime : item.templateId}</p><p className="mt-1 text-[11px] text-muted-foreground">{departmentLabel(item.departmentId)}</p>{manager && item.status !== "cancelled" && <div className="mt-2 flex flex-wrap gap-1"><Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => editAssignment(item)}>{ar ? "تعديل" : "Edit"}</Button><Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => cancelAssignment(item)}>{ar ? "إلغاء الوردية" : "Cancel shift"}</Button></div>}</div>; })}{filteredAssignments.every((item) => item.workDate !== day) && <p className="py-4 text-center text-xs text-muted-foreground">{ar ? "لا توجد ورديات" : "No shifts"}</p>}</div></article>)}
    </section>}
    {!personal && manager && managerSwapRequests.length > 0 && <section className="panel p-4 space-y-3"><h2 className="font-semibold">{ar ? "طلبات تبديل بانتظار اعتمادك" : "Shift swaps awaiting your approval"}</h2><label className="block text-xs"><span className="mb-1 block font-medium">{ar ? "سبب قرار المدير" : "Manager decision reason"}</span><Input value={managerSwapReason} onChange={(event) => setManagerSwapReason(event.target.value)} placeholder={ar ? "سبب الاعتماد أو الرفض" : "Reason for approval or rejection"} /></label>{managerSwapRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="text-sm"><p className="font-medium">{employeeLabel(request.requesterEmployeeId)} ↔ {employeeLabel(request.targetEmployeeId)}</p><p className="text-xs text-muted-foreground">{request.reason}</p><p className="text-xs text-muted-foreground">{assignments.find((item) => item.id === request.requesterAssignmentId)?.workDate} ↔ {assignments.find((item) => item.id === request.targetAssignmentId)?.workDate}</p></div><div className="flex gap-2"><Button size="sm" onClick={() => reviewSwapRequest(request.id, true)} disabled={!manager || !activeEmployeeId || !managerSwapReason.trim()}><Check className="me-1 size-4" />{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="outline" onClick={() => reviewSwapRequest(request.id, false)} disabled={!manager || !activeEmployeeId || !managerSwapReason.trim()}><X className="me-1 size-4" />{ar ? "رفض" : "Reject"}</Button></div></div>)}</section>}
    {!personal && swapHistory.filter((event) => event.propertyId === propertyId).length > 0 && <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "سجل مراجعة تبديل الورديات" : "Shift swap audit trail"}</h2><div className="space-y-2">{swapHistory.filter((event) => event.propertyId === propertyId).map((event) => <article key={event.id} className="rounded-lg border p-3 text-sm"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{event.action === "requested" ? (ar ? "إنشاء طلب تبديل" : "Swap requested") : event.action === "accepted" ? (ar ? "قبول الموظف" : "Employee accepted") : event.action === "declined" ? (ar ? "رفض الموظف" : "Employee declined") : event.action === "approved" ? (ar ? "اعتماد المدير" : "Manager approved") : (ar ? "رفض المدير" : "Manager rejected")}</p><p className="mt-1 text-xs text-muted-foreground">{employeeLabel(event.requesterEmployeeId)} ↔ {employeeLabel(event.targetEmployeeId)} · {event.reason}</p>{event.before && event.after && <p className="mt-1 text-xs">{ar ? "قبل" : "Before"}: {employeeLabel(event.before.requesterEmployeeId)} / {employeeLabel(event.before.targetEmployeeId)} → {ar ? "بعد" : "After"}: {employeeLabel(event.after.requesterEmployeeId)} / {employeeLabel(event.after.targetEmployeeId)}</p>}</div><time className="text-xs text-muted-foreground">{new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")}</time></div><p className="mt-1 text-[11px] text-muted-foreground">{ar ? "رقم الطلب" : "Request"}: {event.requestId}{event.actorEmployeeId ? " · " + (ar ? "بواسطة" : "by") + " " + employeeLabel(event.actorEmployeeId) : ""}</p></article>)}</div></section>}
    {!personal && history.filter((event) => event.propertyId === propertyId && assignments.some((item) => item.id === event.assignmentId && days.includes(item.workDate))).length > 0 && <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "سجل تغييرات الورديات" : "Shift change history"}</h2><div className="space-y-2">{history.filter((event) => event.propertyId === propertyId && assignments.some((item) => item.id === event.assignmentId && days.includes(item.workDate))).map((event) => <div key={event.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{event.action === "cancelled" ? (ar ? "إلغاء وردية" : "Shift cancelled") : (ar ? "تعديل وردية" : "Shift updated")} · {event.before?.workDate}</p><p className="mt-1 text-xs text-muted-foreground">{event.reason}</p>{event.action === "updated" && <p className="mt-1 text-xs">{event.before?.employeeId} · {event.before?.workDate} → {event.after?.employeeId} · {event.after?.workDate}</p>}</div><time className="text-xs text-muted-foreground">{new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")}</time></div>)}</div></section>}
    {!personal && <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "قوالب الورديات" : "Shift templates"}</h2>{visibleTemplates.length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لم تتم إضافة قوالب لهذا الفندق بعد." : "No templates have been created for this property yet."}</p> : <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{visibleTemplates.map((item) => <div key={item.id} className="rounded-lg border p-3"><p className="font-medium">{templateLabel(item)}</p><p className="mt-1 text-sm tabular-nums">{item.startTime}–{item.endTime} · {item.breakMinutes} {ar ? "دقيقة راحة" : "min break"}</p><p className="mt-1 text-xs text-muted-foreground">{departmentLabel(item.departmentId)} · {item.timezone}</p></div>)}</div>}</section>}
    <Dialog open={Boolean(editTarget)} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto sm:w-full">
        <DialogHeader><DialogTitle>{ar ? "تعديل الوردية" : "Edit shift"}</DialogTitle><DialogDescription>{ar ? "غيّر تاريخ الوردية واكتب سببًا واضحًا. سيتم حفظ القيم السابقة والجديدة في سجل المراجعة." : "Change the shift date and provide a reason. Before and after values will be recorded in the audit history."}</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <label className="block space-y-1.5 text-sm"><span className="font-medium">{ar ? "قالب الوردية" : "Shift template"}</span><select value={editTemplateId} onChange={(event) => { setEditTemplateId(event.target.value); const nextTemplate = templates.find((item) => item.id === event.target.value); const eligible = activeStaff.filter((item) => item.departmentId === nextTemplate?.departmentId); if (!eligible.some((item) => item.employeeId === editEmployeeId)) setEditEmployeeId(eligible[0]?.employeeId ?? ""); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر قالبًا" : "Select template"}</option>{visibleTemplates.map((item) => <option key={item.id} value={item.id}>{templateLabel(item)} · {departmentLabel(item.departmentId)}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">{ar ? "الموظف" : "Employee"}</span><select value={editEmployeeId} onChange={(event) => setEditEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر موظفًا" : "Select employee"}</option>{activeStaff.filter((item) => item.departmentId === templates.find((row) => row.id === editTemplateId)?.departmentId).map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">{ar ? "تاريخ الوردية" : "Shift date"}</span><Input type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} /></label>
          <label className="block space-y-1.5 text-sm"><span className="font-medium">{ar ? "سبب التعديل (إلزامي)" : "Change reason (required)"}</span><Input value={editReason} onChange={(event) => setEditReason(event.target.value)} placeholder={ar ? "اكتب سبب التعديل" : "Explain why this shift is changing"} /></label>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => setEditTarget(null)}>{ar ? "رجوع" : "Back"}</Button><Button onClick={confirmEditAssignment} disabled={!editDate || !editTemplateId || !editEmployeeId || !editReason.trim()}>{ar ? "حفظ التعديل" : "Save changes"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(cancelTarget)} onOpenChange={(open) => { if (!open) setCancelTarget(null); }}>
      <DialogContent className="w-[calc(100%-2rem)] sm:w-full">
        <DialogHeader><DialogTitle>{ar ? "إلغاء الوردية" : "Cancel shift"}</DialogTitle><DialogDescription>{ar ? "سيتم إلغاء الوردية في المعاينة وتسجيل السبب في سجل التغييرات." : "This cancels the shift in the preview and records the reason in the change history."}</DialogDescription></DialogHeader>
        <label className="block space-y-1.5 text-sm"><span className="font-medium">{ar ? "سبب الإلغاء (إلزامي)" : "Cancellation reason (required)"}</span><Input value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={ar ? "اكتب سبب الإلغاء" : "Explain why this shift is cancelled"} /></label>
        <DialogFooter><Button variant="outline" onClick={() => setCancelTarget(null)}>{ar ? "رجوع" : "Back"}</Button><Button variant="destructive" onClick={confirmCancelAssignment} disabled={!cancelReason.trim()}>{ar ? "تأكيد الإلغاء" : "Confirm cancellation"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </main>;
}
