import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Check, Clock3, Plus, ShieldAlert, X } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { moduleHead } from "@/config/head";
import { canManageLeaveManagementPreview } from "@/config/access";
import { buildLeaveRequestPreview, canIndependentlyReviewLeave, canTransitionLeaveRequest, countLeaveCalendarDays, getLeaveShiftConflicts, getVisibleLeaveRequests, transitionLeaveRequestWithAudit, updateLeaveTypeWithAudit, type LeavePayTreatment, type LeaveRequestPreview, type LeaveRequestStatus, type LeaveTypePreview } from "@/services/leave-management";
import { getActivePropertyStaff } from "@/services/staff";
import { usePreferences } from "@/providers/preferences-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useLeaveManagementPreview } from "@/providers/leave-management-preview-provider";
import { useShiftSchedulingPreview } from "@/providers/shift-scheduling-preview-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/leave-management")({
  head: () => moduleHead("hr"),
  component: LeaveManagementPage,
});

const statusLabels: Record<LeaveRequestStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" }, submitted: { ar: "مقدمة", en: "Submitted" },
  underReview: { ar: "قيد المراجعة", en: "Under review" }, approved: { ar: "معتمدة", en: "Approved" },
  rejected: { ar: "مرفوضة", en: "Rejected" }, cancelled: { ar: "ملغاة", en: "Cancelled" },
  withdrawn: { ar: "مسحوبة", en: "Withdrawn" },
};
const payLabels: Record<LeavePayTreatment, { ar: string; en: string }> = {
  unconfigured: { ar: "غير محدد", en: "Unconfigured" }, paid: { ar: "مدفوعة", en: "Paid" },
  unpaid: { ar: "بدون أجر", en: "Unpaid" }, conditional: { ar: "حسب السياسة", en: "Conditional" },
};

function LeaveManagementPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, propertyId, canAccess } = useWorkspace();
  const { staff: staffRegistry, activeEmployeeId } = useStaffWorkPreview();
  const { leaveTypes, setLeaveTypes, requests, setRequests } = useLeaveManagementPreview();
  const { assignments, templates } = useShiftSchedulingPreview();
  const ar = locale === "ar";
  const manager = canManageLeaveManagementPreview(previewRole, workspace);
  const employeeSelfService = workspace === "employee" && previewRole === "employee";
  const allowed = canAccess("hr") && (manager || employeeSelfService);
  const staff = useMemo(() => {
    const active = staffRegistry.filter((item) => item.employmentStatus === "active" && item.accountStatus === "active");
    return workspace === "company" ? active : getActivePropertyStaff(propertyId, active);
  }, [staffRegistry, workspace, propertyId]);
  const actor = staff.find(item=>item.employeeId===activeEmployeeId);
  const [employeeId, setEmployeeId] = useState(activeEmployeeId || "");
  const [leaveTypeId, setLeaveTypeId] = useState("ANNUAL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [decisionComment, setDecisionComment] = useState("");
  const [shiftCoverageReviewed, setShiftCoverageReviewed] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeRequiresEvidence, setNewTypeRequiresEvidence] = useState(false);
  const [typeChangeReason, setTypeChangeReason] = useState("");
  const [filter, setFilter] = useState<"all" | LeaveRequestStatus>("all");
  const selectedType = leaveTypes.find((item) => item.id === leaveTypeId);
  const selfEmployeeId = workspace === "employee" ? activeEmployeeId : employeeId;
  const visibleRequests = getVisibleLeaveRequests({
    requests, workspace: workspace as "company" | "property" | "employee", propertyId,
    employeeId: activeEmployeeId, manager, status: filter,
  });
  const employeeName = (id: string) => {
    const person = staffRegistry.find((item) => item.employeeId === id);
    return person?.name[locale] ?? id;
  };
  const typeName = (id: string) => leaveTypes.find((item) => item.id === id)?.name[locale] ?? id;
  const submitRequest = () => {
    if (!actor) { setNotice(ar ? "يلزم حساب موظف نشط لصاحب الإجراء قبل تقديم الطلب." : "An active employee account is required to identify who submitted the request."); return; }
    const person = staff.find((item) => item.employeeId === selfEmployeeId);
    if (!person) { setNotice(ar ? "لازم تختار حساب موظف نشط تابع للنطاق الحالي." : "Choose an active employee account in the current scope."); return; }
    const result = buildLeaveRequestPreview({
      id: "LR-" + Date.now(), propertyId: person.propertyId, employeeId: person.employeeId, actorEmployeeId: actor.employeeId,
      leaveType: selectedType, startDate, endDate, reason, evidenceReference,
      existing: requests, submittedAt: new Date().toISOString(),
    });
    if (!result.ok) {
      const messages = {
        missingDetails: ar ? "أكمل بيانات الطلب والسبب." : "Complete the request details and reason.",
        invalidDates: ar ? "راجع تاريخ البداية والنهاية." : "Check the start and end dates.",
        inactiveLeaveType: ar ? "نوع الإجازة غير نشط." : "This leave type is inactive.",
        overlappingRequest: ar ? "يوجد طلب آخر متداخل لنفس الموظف." : "Another active request overlaps these dates for this employee.",
        evidenceRequired: ar ? "نوع الإجازة يتطلب مرجع مستند داعم." : "This leave type requires a supporting document reference.",
        actorRequired: ar ? "يلزم تحديد حساب الموظف المنفذ." : "An active submitting employee is required.",
      };
      setNotice(messages[result.reason]);
      return;
    }
    setRequests((current) => [result.request, ...current]);
    setReason(""); setEvidenceReference(""); setNotice(ar ? "تم تقديم الطلب في المعاينة المحلية." : "Request submitted to the local preview.");
  };
  const transitionRequest = (request: LeaveRequestPreview, next: LeaveRequestStatus) => {
    const isSelfWithdrawal = workspace === "employee" && request.employeeId === activeEmployeeId && next === "withdrawn";
    if (!allowed || !actor || !visibleRequests.some(item=>item.id===request.id) || (manager && next === "withdrawn") || (!manager && !isSelfWithdrawal) || !canTransitionLeaveRequest(request.status, next)) return;
    if (manager && !canIndependentlyReviewLeave(request,activeEmployeeId)) { setNotice(ar ? "يلزم مراجع مستقل عن الموظف ومقدم الطلب." : "An independent reviewer different from the employee and submitter is required."); return; }
    const requestConflicts = shiftConflicts.filter((conflict) => conflict.requestId === request.id);
    if (next === "approved" && requestConflicts.length > 0 && !shiftCoverageReviewed[request.id]) {
      setNotice(ar ? "راجع تعارضات الورديات وحدد تأكيد مراجعة التغطية قبل اعتماد الإجازة." : "Review the related shifts and confirm coverage review before approving this leave.");
      return;
    }
    if ((next === "approved" || next === "rejected") && !decisionComment.trim()) {
      setNotice(ar ? "أضف تعليق قرار المراجعة أولًا." : "Add a decision comment before approving or rejecting.");
      return;
    }
    if (!activeEmployeeId) {
      setNotice(ar ? "يلزم حساب موظف نشط لتسجيل هوية صاحب الإجراء." : "An active staff account is required to record the actor.");
      return;
    }
    const updated = transitionLeaveRequestWithAudit({
      request, nextStatus: next, actorId: activeEmployeeId, occurredAt: new Date().toISOString(),
      ...(decisionComment.trim() ? { comment: decisionComment.trim() } : {}),
      ...(next === "approved" && requestConflicts.length > 0 ? { shiftCoverageReviewed: true } : {}),
    });
    if (typeof updated === "string") {
      setNotice(ar ? "تعذر تحديث الطلب: " + updated : "Unable to update request: " + updated);
      return;
    }
    setRequests((current) => current.map((item) => item.id === request.id ? updated : item));
    setDecisionComment("");
    setShiftCoverageReviewed((current) => ({ ...current, [request.id]: false }));
    setNotice(ar ? "تم تسجيل انتقال الحالة وصاحب الإجراء في سجل الطلب المحلي." : "Status transition and actor recorded in the local request history.");
  };
  const addLeaveType = () => {
    const name = newTypeName.trim();
    if (!manager || !name) return;
    if (!actor) { setNotice(ar ? "يلزم حساب موظف نشط لتسجيل منشئ نوع الإجازة." : "An active staff account is required to record the leave type creator."); return; }
    const id = "CUSTOM-" + Date.now();
    setLeaveTypes((current) => [...current, {
      id, name: { ar: name, en: name }, payTreatment: "unconfigured",
      consumesBalance: null, requiresEvidence: newTypeRequiresEvidence, active: true,
      history: [{ actorId: activeEmployeeId, occurredAt: new Date().toISOString(), reason: ar ? "إنشاء نوع إجازة" : "Leave type created", changes: [
        { field: "name", before: null, after: name },
        { field: "payTreatment", before: null, after: "unconfigured" },
        { field: "consumesBalance", before: null, after: null },
        { field: "requiresEvidence", before: null, after: newTypeRequiresEvidence },
        { field: "active", before: null, after: true },
      ] }],
    }]);
    setLeaveTypeId(id); setNewTypeName(""); setNewTypeRequiresEvidence(false); setShowTypeForm(false);
    setNotice(ar ? "تمت إضافة نوع إجازة تجريبي دون افتراض استحقاق أو رصيد." : "Sample leave type added without assuming entitlement or balance.");
  };
  const updateType = (id: string, patch: Partial<Omit<LeaveTypePreview, "id" | "history">>) => {
    if (!manager) return;
    if (!actor) {
      setNotice(ar ? "يلزم حساب موظف نشط لتسجيل صاحب تعديل السياسة." : "An active staff account is required to record the policy editor.");
      return;
    }
    let error: string | null = null;
    setLeaveTypes((current) => current.map((item) => {
      if (item.id !== id) return item;
      const updated = updateLeaveTypeWithAudit({
        leaveType: item, patch, actorId: activeEmployeeId,
        occurredAt: new Date().toISOString(), reason: typeChangeReason,
      });
      if (typeof updated === "string") { error = updated; return item; }
      return updated;
    }));
    if (error) {
      setNotice(ar ? (error === "noChanges" ? "لا يوجد تغيير لتسجيله." : "تعذر تسجيل التعديل: " + error) : (error === "noChanges" ? "No change to record." : "Unable to record change: " + error));
      return;
    }
    setTypeChangeReason("");
    setNotice(ar ? "تم تسجيل التغيير والقيمتين القديمة والجديدة في سجل النوع المحلي." : "Change and before/after values recorded in the local type history.");
  };
  const calendarDays = countLeaveCalendarDays(startDate, endDate);
  const activeRequests = visibleRequests.filter((item) => ["submitted", "underReview", "approved"].includes(item.status)).length;
  const shiftConflicts = getLeaveShiftConflicts({ requests: visibleRequests, assignments, templates });

  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;

  return <main className="space-y-5">
    <PageHeader crumb={ar ? "الموارد البشرية" : "Human Resources"} title={ar ? "إدارة الإجازات والغياب" : "Leave & Absence Management"} subtitle={ar ? "طلبات الإجازات ومراجعتها وتنسيقها مع الورديات — معاينة محلية ببيانات تجريبية." : "Leave requests, review and shift coordination — local preview with sample data."} />
    <div className="flex flex-wrap gap-2 text-sm">{canAccess("peopleAccess") && <Link to="/people-access" className="rounded-lg border px-3 py-2 hover:bg-accent">{ar?"الموظفون والتطوير":"People & development"}</Link>}{canAccess("attendance") && <Link to="/attendance" className="rounded-lg border px-3 py-2 hover:bg-accent">{ar?"الحضور":"Attendance"}</Link>}{canAccess("scheduling") && <Link to="/shift-scheduling" className="rounded-lg border px-3 py-2 hover:bg-accent">{ar?"الورديات":"Scheduling"}</Link>}{canAccess("myWork") && <Link to="/my-work" className="rounded-lg border px-3 py-2 hover:bg-accent">{ar?"اختيار الموظف":"Select staff actor"}</Link>}</div>
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-muted-foreground">
      <div className="flex items-start gap-2"><ShieldAlert className="mt-0.5 size-4 shrink-0" /><p>{ar ? "سياسات الاستحقاق والأرصدة والمعاملة القانونية غير محددة بعد. الأيام المعروضة أيام تقويمية تقديرية وليست أيام عمل أو خصمًا من رصيد. لا توجد مرفقات فعلية أو حفظ على الخادم." : "Entitlement, balance and legal treatment policies are not configured. Displayed duration is an indicative calendar-day count, not working days or a balance deduction. No actual attachments or server persistence are enabled."}</p></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Metric label={ar ? "طلبات ظاهرة" : "Visible requests"} value={visibleRequests.length} />
      <Metric label={ar ? "طلبات نشطة" : "Active requests"} value={activeRequests} />
      <Metric label={ar ? "أنواع إجازات" : "Leave types"} value={leaveTypes.filter((item) => item.active).length} />
    </div>
    <section className="panel space-y-4 p-4">
      <div><h2 className="font-semibold">{ar ? "طلب إجازة جديد" : "New leave request"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "الطلب لا يغير الحضور أو الجدول أو الرواتب تلقائيًا." : "A request does not automatically change attendance, schedules or payroll."}</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {manager && <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "الموظف" : "Employee"}</span><select aria-label={ar ? "الموظف" : "Employee"} value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اختر موظفًا" : "Select employee"}</option>{staff.map((person) => <option key={person.employeeId} value={person.employeeId}>{person.name[locale]} · {person.departmentId}</option>)}</select></label>}
        <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "نوع الإجازة" : "Leave type"}</span><select aria-label={ar ? "نوع الإجازة" : "Leave type"} value={leaveTypeId} onChange={(event) => setLeaveTypeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{leaveTypes.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name[locale]} · {payLabels[item.payTreatment][locale]}</option>)}</select></label>
        <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "من تاريخ" : "Start date"}</span><Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "إلى تاريخ" : "End date"}</span><Input type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
        <label className="block min-w-0 md:col-span-2"><span className="mb-1 block text-xs font-medium">{ar ? "السبب / ملاحظة (لا تدخل بيانات طبية حساسة)" : "Reason / note (do not enter sensitive medical details)"}</span><Textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} /></label>
        {selectedType?.requiresEvidence && <label className="block min-w-0 md:col-span-2"><span className="mb-1 block text-xs font-medium">{ar ? "مرجع المستند الداعم" : "Supporting document reference"}</span><Input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="DOC-REF-..." /></label>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{ar ? "المدة التقويمية التقديرية" : "Indicative calendar duration"}: <strong>{calendarDays || "—"} {ar ? "يوم" : "days"}</strong></p><Button onClick={submitRequest} disabled={!selfEmployeeId || !activeEmployeeId || !selectedType || !startDate || !endDate || !reason.trim()}>{ar ? "تقديم الطلب" : "Submit request"}</Button></div>
      {workspace === "employee" && !activeEmployeeId && <p className="text-xs text-destructive">{ar ? "لا توجد هوية موظف نشطة مرتبطة بالمعاينة الحالية." : "No active employee identity is linked to the current preview."}</p>}
      {notice && <p role="status" className="rounded-lg bg-muted/50 p-3 text-xs">{notice}</p>}
    </section>
    <section className="panel space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar ? "طلبات الإجازات" : "Leave requests"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تعارض التواريخ يظهر للمراجع ولا يؤدي إلى رفض تلقائي." : "Date overlaps are surfaced to reviewers and do not trigger automatic rejection."}</p></div><select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="h-9 rounded-lg border bg-background px-2 text-xs"><option value="all">{ar ? "كل الحالات" : "All statuses"}</option>{Object.keys(statusLabels).map((key) => <option key={key} value={key}>{statusLabels[key as LeaveRequestStatus][locale]}</option>)}</select></div>
      {visibleRequests.length === 0 ? <div className="rounded-lg border border-dashed p-8 text-center"><CalendarDays className="mx-auto size-7 text-muted-foreground" /><p className="mt-2 text-sm font-medium">{ar ? "لا توجد طلبات بعد" : "No leave requests yet"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "ستظهر الطلبات المقدمة في هذه القائمة." : "Submitted requests will appear here."}</p></div> : <div className="space-y-3">{visibleRequests.map((item) => {
        const requestShiftConflicts = shiftConflicts.filter((conflict) => conflict.requestId === item.id);
        const overlapping = requests.some((other) => other.id !== item.id && other.employeeId === item.employeeId && other.propertyId === item.propertyId && !["rejected", "cancelled", "withdrawn"].includes(other.status) && item.startDate <= other.endDate && other.startDate <= item.endDate);
        return <article data-testid="leave-request-record" key={item.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{manager ? employeeName(item.employeeId) : (ar ? "طلبك" : "Your request")} · {typeName(item.leaveTypeId)}</p><p className="mt-1 text-xs text-muted-foreground">{item.startDate} → {item.endDate} · {item.calendarDays} {ar ? "يوم تقويمي" : "calendar days"}</p></div><Badge variant={item.status === "approved" ? "default" : item.status === "rejected" ? "destructive" : "outline"}>{statusLabels[item.status][locale]}</Badge></div>
          {overlapping && <p className="mt-2 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"><Clock3 className="size-3.5" />{ar ? "يوجد تعارض زمني يحتاج مراجعة" : "Date overlap requires reviewer attention"}</p>}
          {requestShiftConflicts.length > 0 && <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"><p className="text-xs font-medium text-amber-800 dark:text-amber-300">{ar ? "تعارضات الورديات المرتبطة بالطلب" : "Related shift conflicts"} ({requestShiftConflicts.length})</p><ul className="mt-2 space-y-1">{requestShiftConflicts.map((conflict) => <li key={conflict.assignmentId + "-" + conflict.requestId} className="text-xs text-muted-foreground">{conflict.workDate} · {conflict.shiftStart}–{conflict.shiftEnd} · {conflict.assignmentStatus === "published" ? (ar ? "وردية منشورة" : "Published shift") : (ar ? "مسودة وردية" : "Draft shift")} · {conflict.leaveStatus === "approved" ? (ar ? "إجازة معتمدة" : "Approved leave") : (ar ? "طلب قيد المراجعة" : "Pending leave")}</li>)}</ul><p className="mt-2 text-[11px] text-muted-foreground">{ar ? "التعارض لا يرفض الطلب تلقائيًا ولا يعدّل الجدول. يلزم توثيق مراجعة التغطية قبل الاعتماد." : "A conflict does not automatically reject the request or edit the schedule. Coverage review must be acknowledged before approval."}</p>{manager && ["submitted", "underReview"].includes(item.status) && <label className="mt-2 flex items-start gap-2 text-xs"><input type="checkbox" checked={!!shiftCoverageReviewed[item.id]} onChange={(event) => setShiftCoverageReviewed((current) => ({ ...current, [item.id]: event.target.checked }))} className="mt-0.5" /><span>{ar ? "راجعت الورديات المتعارضة وخطة التغطية التشغيلية لهذا الطلب" : "I reviewed the conflicting shifts and operational coverage plan for this request"}</span></label>}</div>}
          <p className="mt-2 text-xs text-muted-foreground">{workspace === "employee" || previewRole === "hrManager" ? item.reason : (ar ? "تفاصيل السبب متاحة لموظف الموارد البشرية المخول فقط." : "Reason details are restricted to authorized HR staff.")}</p>
          {item.decisionComment && <p className="mt-2 rounded-md bg-muted/40 p-2 text-xs">{ar ? "تعليق القرار: " : "Decision note: "}{item.decisionComment}</p>}
          {item.history && item.history.length > 0 && <div className="mt-3 space-y-1 border-t pt-2"><p className="text-xs font-medium">{ar ? "سجل الطلب" : "Request history"}</p>{item.history.map((event, index) => <p key={item.id + "-history-" + index} className="text-xs text-muted-foreground">{statusLabels[event.status][locale]} · {event.actorId} · {new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")} {event.shiftCoverageReviewed ? "· " + (ar ? "تمت مراجعة تغطية الورديات" : "Shift coverage reviewed") : ""} {event.comment ? "· " + event.comment : ""}</p>)}</div>}
          {manager && !canIndependentlyReviewLeave(item,activeEmployeeId) && ["submitted","underReview"].includes(item.status) && <p className="mt-2 text-xs text-muted-foreground">{ar?"يلزم مراجع مستقل عن الموظف ومقدم الطلب.":"Independent reviewer required."}</p>}
          {manager && <div className="mt-3 flex flex-wrap gap-2"><Input className="min-w-40 flex-1" value={decisionComment} onChange={(event) => setDecisionComment(event.target.value)} placeholder={ar ? "تعليق المراجع" : "Reviewer comment"} />{item.status === "submitted" && <Button size="sm" variant="outline" disabled={!actor || !canIndependentlyReviewLeave(item,activeEmployeeId)} onClick={() => transitionRequest(item, "underReview")}>{ar ? "بدء المراجعة" : "Start review"}</Button>}{["submitted", "underReview"].includes(item.status) && <><Button size="sm" disabled={!actor || !canIndependentlyReviewLeave(item,activeEmployeeId) || !decisionComment.trim()} onClick={() => transitionRequest(item, "approved")}><Check className="me-1 size-3.5" />{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="destructive" disabled={!actor || !canIndependentlyReviewLeave(item,activeEmployeeId) || !decisionComment.trim()} onClick={() => transitionRequest(item, "rejected")}><X className="me-1 size-3.5" />{ar ? "رفض" : "Reject"}</Button></>}</div>}
          {!manager && item.status === "submitted" && <div className="mt-3"><Button size="sm" variant="outline" onClick={() => transitionRequest(item, "withdrawn")}>{ar ? "سحب الطلب" : "Withdraw request"}</Button></div>}
        </article>;
      })}</div>}
    </section>
    {manager && <section className="panel space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "أنواع الإجازات وسياسة المعاينة" : "Leave types & preview policy"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "المعالجة والأرصدة تظل غير محددة حتى اعتماد سياسة الشركة والقانون المحلي." : "Pay treatment and balances remain unconfigured until company policy and local law are approved."}</p></div><Button size="sm" variant="outline" onClick={() => setShowTypeForm((value) => !value)}><Plus className="me-1 size-4" />{ar ? "نوع جديد" : "New type"}</Button></div>
      {showTypeForm && <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"><Input value={newTypeName} onChange={(event) => setNewTypeName(event.target.value)} placeholder={ar ? "اسم نوع الإجازة" : "Leave type name"} /><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={newTypeRequiresEvidence} onChange={(event) => setNewTypeRequiresEvidence(event.target.checked)} />{ar ? "يتطلب مستندًا" : "Evidence required"}</label><Button size="sm" onClick={addLeaveType} disabled={!newTypeName.trim()}>{ar ? "إضافة" : "Add"}</Button></div>}
      <label className="block"><span className="mb-1 block text-xs font-medium">{ar ? "سبب تعديل السياسة (اختياري)" : "Policy change reason (optional)"}</span><Input value={typeChangeReason} onChange={(event) => setTypeChangeReason(event.target.value)} placeholder={ar ? "سبب التغيير" : "Why is this changing?"} /></label>
      <div className="space-y-2">{leaveTypes.map((item) => <div key={item.id} className="rounded-lg border p-3"><div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto_auto] sm:items-center"><div><p className="text-sm font-medium">{item.name[locale]}</p><p className="text-[11px] text-muted-foreground">{ar ? "الرصيد: غير محسوب" : "Balance: not calculated"} · {ar ? "يستهلك رصيدًا: غير محدد" : "Consumes balance: unconfigured"}</p></div><select value={item.payTreatment} onChange={(event) => updateType(item.id, { payTreatment: event.target.value as LeavePayTreatment })} className="h-9 rounded-md border bg-background px-2 text-xs">{Object.keys(payLabels).map((key) => <option key={key} value={key}>{payLabels[key as LeavePayTreatment][locale]}</option>)}</select><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={item.requiresEvidence} onChange={(event) => updateType(item.id, { requiresEvidence: event.target.checked })} />{ar ? "مستند مطلوب" : "Evidence"}</label><Button size="sm" variant="outline" onClick={() => updateType(item.id, { active: !item.active })}>{item.active ? (ar ? "تعطيل" : "Deactivate") : (ar ? "تفعيل" : "Activate")}</Button></div>
        {item.history && item.history.length > 0 && <div className="mt-3 space-y-2 border-t pt-2"><p className="text-xs font-medium">{ar ? "سجل تغييرات النوع" : "Type change history"}</p>{[...item.history].reverse().map((event, index) => <div key={item.id + "-type-history-" + index} className="text-[11px] text-muted-foreground"><p>{event.actorId} · {new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")}{event.reason ? " · " + event.reason : ""}</p><p>{event.changes.map((change) => change.field + ": " + JSON.stringify(change.before) + " → " + JSON.stringify(change.after)).join(" · ")}</p></div>)}</div>}
      </div>)}</div>
    </section>}
    <div className="rounded-xl border p-4 text-xs leading-6 text-muted-foreground">{ar ? "هذا نموذج واجهة فقط. لا ينشئ أرصدة أو قيود استحقاق، ولا يخصم أيامًا، ولا يغير جداول الورديات أو سجلات الحضور أو مسيرات الرواتب. قرارات الاعتماد والرفض تظهر في حالة الطلب المحلية فقط، ويجب تنفيذ الصلاحيات وسجل التدقيق وحماية المستندات على الخادم." : "This is a UI preview only. It creates no balances or entitlement ledger entries, deducts no days, and changes no shifts, attendance records or payroll runs. Approval/rejection affects only local request state; server-side permissions, audit history and document protection are required."}</div>
  </main>;
}
function Metric({ label, value }: { label: string; value: number }) {
  return <article className="panel p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></article>;
}
