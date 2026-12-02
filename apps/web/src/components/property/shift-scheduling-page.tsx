import { useMemo, useState } from "react";
import { Plus, Send } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useShiftSchedulingPreview } from "@/providers/shift-scheduling-preview-provider";
import { STAFF_DEPARTMENTS, getActivePropertyStaff, type StaffDepartmentId } from "@/services/staff";
import { cancelShiftAssignment, getEmployeePublishedShifts, updateShiftAssignment, validateShiftAssignment, validateShiftTemplate, type ShiftAssignment, type ShiftTemplate } from "@/services/shift-scheduling";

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
  const { templates, assignments, setTemplates, setAssignments, history, setHistory } = useShiftSchedulingPreview();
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
  const days = useMemo(() => weekDays(anchor), [anchor]);
  const visibleTemplates = templates.filter((item) => item.propertyId === propertyId && (departmentId === "all" || item.departmentId === departmentId));
  const personal = workspace === "employee";
  const currentEmployeeId = personal ? activeEmployeeId : employeeId;
  const personalShifts = getEmployeePublishedShifts(assignments, templates, currentEmployeeId, propertyId, days[0]!, days[6]!);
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

  const createTemplate = () => {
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
    const weekDrafts = assignments.filter((item) => item.propertyId === propertyId && days.includes(item.workDate) && item.status === "draft");
    if (weekDrafts.length === 0) { setNotice(ar ? "لا توجد ورديات مسودة للنشر هذا الأسبوع." : "There are no draft shifts to publish this week."); return; }
    const publishedAt = new Date().toISOString();
    setAssignments((items) => items.map((item) => item.propertyId === propertyId && days.includes(item.workDate) && item.status === "draft" ? { ...item, status: "published", publishedAt, updatedAt: publishedAt } : item));
    setNotice(ar ? "تم نشر مسودات الأسبوع في المعاينة؛ ستظهر للموظفين." : "Draft shifts for this week are published in preview and visible to employees.");
  };
  const cancelAssignment = (assignment: ShiftAssignment) => {
    const reason = window.prompt(ar ? "اكتب سبب إلغاء الوردية (إلزامي):" : "Enter a required reason for cancelling this shift:");
    if (reason === null) return;
    const result = cancelShiftAssignment({
      assignment, reason, occurredAt: new Date().toISOString(), eventId: "EVT-" + Date.now(),
    });
    if (!result) { setNotice(ar ? "لا يمكن الإلغاء بدون سبب أو لأن الوردية ملغاة بالفعل." : "A reason is required and an already-cancelled shift cannot be cancelled again."); return; }
    setAssignments((items) => items.map((item) => item.id === assignment.id ? result.assignment : item));
    setHistory((items) => [result.event, ...items]);
    setNotice(ar ? "تم إلغاء الوردية وتسجيل السبب في سجل التغييرات." : "Shift cancelled and the reason was added to the change history.");
  };
  const editAssignment = (assignment: ShiftAssignment) => {
    const nextDate = window.prompt(ar ? "تاريخ الوردية الجديد (YYYY-MM-DD):" : "New shift date (YYYY-MM-DD):", assignment.workDate);
    if (nextDate === null) return;
    const currentTemplate = templates.find((item) => item.id === assignment.templateId);
    const eligibleTemplates = templates.filter((item) => item.propertyId === propertyId && item.departmentId === assignment.departmentId);
    const nextTemplateId = window.prompt(ar ? "معرّف قالب الوردية (اتركه كما هو أو أدخل قالبًا من نفس القسم):" : "Shift template ID (keep current or enter a template from the same department):", assignment.templateId);
    if (nextTemplateId === null) return;
    const nextTemplate = eligibleTemplates.find((item) => item.id === nextTemplateId);
    if (!nextTemplate) { setNotice(ar ? "قالب الوردية غير موجود في الفندق والقسم الحالي." : "Template not found in this property and department."); return; }
    const nextEmployeeId = window.prompt(ar ? "معرّف الموظف الجديد:" : "New employee ID:", assignment.employeeId);
    if (nextEmployeeId === null) return;
    const reason = window.prompt(ar ? "سبب تعديل الوردية (إلزامي):" : "Reason for changing this shift (required):");
    if (reason === null) return;
    const nextStaff = activeStaff.find((item) => item.employeeId === nextEmployeeId);
    const next = { ...assignment, templateId: nextTemplate.id, departmentId: nextTemplate.departmentId, employeeId: nextEmployeeId, workDate: nextDate };
    const result = updateShiftAssignment({ assignment, next, template: nextTemplate, staff: nextStaff, existing: assignments, templates, reason, occurredAt: new Date().toISOString(), eventId: "EVT-" + Date.now() });
    if (typeof result === "string") {
      const messages: Record<string, { ar: string; en: string }> = {
        reason_required: { ar: "سبب التعديل مطلوب.", en: "A change reason is required." },
        immutable_status: { ar: "لا يمكن تعديل وردية ملغاة أو تغيير حالتها من شاشة التعديل.", en: "Cancelled shifts or status changes cannot be edited here." },
        invalid_date: { ar: "تاريخ الوردية غير صحيح.", en: "Invalid shift date." },
        template_not_effective: { ar: "قالب الوردية غير فعال في التاريخ المحدد.", en: "Template is not effective on that date." },
        employee_not_eligible: { ar: "الموظف أو حسابه غير نشط.", en: "Employee or account is not active." },
        scope_mismatch: { ar: "الفندق أو القسم لا يتطابق مع الموظف والقالب.", en: "Property or department scope does not match." },
        duplicate_assignment: { ar: "يوجد تعيين مماثل بالفعل.", en: "A matching assignment already exists." },
        overlapping_shift: { ar: "التعديل يتعارض مع وردية أخرى للموظف.", en: "The edited shift overlaps another shift." },
        invalid_time: { ar: "وقت الوردية غير صالح.", en: "Invalid shift time." },
        invalid_duration: { ar: "مدة الوردية غير صالحة.", en: "Invalid shift duration." },
        invalid_break: { ar: "مدة الراحة غير صالحة.", en: "Invalid break duration." },
      };
      setNotice(messages[result]?.[locale] ?? (ar ? "تعذر تعديل الوردية." : "Unable to update shift."));
      return;
    }
    setAssignments((items) => items.map((item) => item.id === assignment.id ? result.assignment : item));
    setHistory((items) => [result.event, ...items]);
    setNotice(ar ? "تم تعديل الوردية وتسجيل القيم القديمة والجديدة." : "Shift updated; previous and new values were recorded.");
  };
  const previousWeek = () => { const date = new Date(anchor + "T12:00:00"); date.setDate(date.getDate() - 7); setAnchor(dateKey(date)); };
  const nextWeek = () => { const date = new Date(anchor + "T12:00:00"); date.setDate(date.getDate() + 7); setAnchor(dateKey(date)); };

  return <main className="space-y-5">
    <PageHeader crumb={ar ? "الموارد البشرية" : "Human resources"} title={ar ? "جدولة الورديات" : "Shift scheduling"} subtitle={ar ? "أنشئ قوالب مرنة، وزّع الموظفين، راجع التعارضات، ثم انشر الجدول الأسبوعي." : "Create flexible shift templates, assign eligible staff, review conflicts, then publish the weekly schedule."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "الجدول الحالي محفوظ داخل حالة الواجهة فقط. لا توجد دعوات أو إشعارات أو حضور فعلي أو تخزين دائم. النشر هنا معاينة مرئية للموظفين وليس اعتمادًا خادميًا." : "Schedules currently live in shared in-memory UI state only. There is no delivery, attendance capture or durable storage. Publishing updates the preview for employees; it is not server-side approval."}</div>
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
    {personal ? <section className="panel space-y-3 p-4"><h2 className="font-semibold">{ar ? "جدولي المنشور" : "My published schedule"}</h2>{personalShifts.length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لا توجد ورديات منشورة لك خلال هذا الأسبوع." : "No published shifts for you this week."}</p> : <div className="divide-y">{personalShifts.map(({ assignment, template }) => <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{dayLabel(assignment.workDate)} · {templateLabel(template)}</p><p className="text-xs text-muted-foreground">{departmentLabel(assignment.departmentId)} · {template.timezone}</p></div><Badge>{template.startTime}–{template.endTime}</Badge></div>)}</div>}</section> : <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {days.map((day) => <article key={day} className="panel min-w-0 p-3"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{dayLabel(day)}</h2><Badge variant="outline">{filteredAssignments.filter((item) => item.workDate === day).length}</Badge></div><div className="space-y-2">{filteredAssignments.filter((item) => item.workDate === day).map((item) => { const template = templates.find((row) => row.id === item.templateId); return <div key={item.id} className="rounded-lg border bg-muted/20 p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{employeeLabel(item.employeeId)}</p><Badge variant={item.status === "published" ? "default" : "secondary"}>{statusLabel(item.status)}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{template ? templateLabel(template) + " · " + template.startTime + "–" + template.endTime : item.templateId}</p><p className="mt-1 text-[11px] text-muted-foreground">{departmentLabel(item.departmentId)}</p>{manager && item.status !== "cancelled" && <div className="mt-2 flex flex-wrap gap-1"><Button size="xs" variant="outline" className="h-7 px-2 text-xs" onClick={() => editAssignment(item)}>{ar ? "تعديل" : "Edit"}</Button><Button size="xs" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => cancelAssignment(item)}>{ar ? "إلغاء الوردية" : "Cancel shift"}</Button></div>}</div>; })}{filteredAssignments.every((item) => item.workDate !== day) && <p className="py-4 text-center text-xs text-muted-foreground">{ar ? "لا توجد ورديات" : "No shifts"}</p>}</div></article>)}
    </section>}
    {!personal && history.filter((event) => event.propertyId === propertyId && assignments.some((item) => item.id === event.assignmentId && days.includes(item.workDate))).length > 0 && <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "سجل تغييرات الورديات" : "Shift change history"}</h2><div className="space-y-2">{history.filter((event) => event.propertyId === propertyId && assignments.some((item) => item.id === event.assignmentId && days.includes(item.workDate))).map((event) => <div key={event.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{event.action === "cancelled" ? (ar ? "إلغاء وردية" : "Shift cancelled") : (ar ? "تعديل وردية" : "Shift updated")} · {event.before?.workDate}</p><p className="mt-1 text-xs text-muted-foreground">{event.reason}</p>{event.action === "updated" && <p className="mt-1 text-xs">{event.before?.employeeId} · {event.before?.workDate} → {event.after?.employeeId} · {event.after?.workDate}</p>}</div><time className="text-xs text-muted-foreground">{new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en")}</time></div>)}</div></section>}
    {!personal && <section className="panel p-4"><h2 className="mb-3 font-semibold">{ar ? "قوالب الورديات" : "Shift templates"}</h2>{visibleTemplates.length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لم تتم إضافة قوالب لهذا الفندق بعد." : "No templates have been created for this property yet."}</p> : <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{visibleTemplates.map((item) => <div key={item.id} className="rounded-lg border p-3"><p className="font-medium">{templateLabel(item)}</p><p className="mt-1 text-sm tabular-nums">{item.startTime}–{item.endTime} · {item.breakMinutes} {ar ? "دقيقة راحة" : "min break"}</p><p className="mt-1 text-xs text-muted-foreground">{departmentLabel(item.departmentId)} · {item.timezone}</p></div>)}</div>}</section>}
  </main>;
}
