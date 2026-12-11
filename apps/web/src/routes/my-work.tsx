import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CalendarDays, ClipboardCheck, Plus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { ApprovalWorkspace } from "@/components/approvals/approval-workspace";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { moduleHead } from "@/config/head";
import { canTransitionStaffTask, filterStaffWorkTasks, getActivePropertyStaff, getAssignablePropertyStaff, STAFF_DEPARTMENTS, validateStaffTaskAssignment, type StaffTaskPriority, type StaffTaskStatus, type StaffWorkTask } from "@/services/staff";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { canCompleteHousekeepingTask, canTransitionHousekeeping, type HousekeepingTask } from "@/services/housekeeping";
import { canTransitionWork, type WorkOrder } from "@/services/maintenance";
import { canCompleteGuestService, canTransitionGuestService, type GuestServiceRequest } from "@/services/guest-services";
import { useGuestOperationsPreview } from "@/providers/guest-operations-preview-provider";
import { canResolveComplaint, canTransitionComplaint, type GuestComplaint } from "@/services/guest-complaints";

export const Route = createFileRoute("/my-work")({ head: () => moduleHead("myWork"), component: MyWorkPage });
const propertyManagers = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager"];
const priorities: StaffTaskPriority[] = ["urgent", "high", "normal", "low"];
const statusOrder: StaffTaskStatus[] = ["assigned", "accepted", "inProgress", "blocked", "completed", "verified", "cancelled"];
function MyWorkPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, propertyId, property, canAccess } = useWorkspace();
  const { tasks, staff: staffRegistry, setTasks, activeEmployeeId, setActiveEmployeeId } = useStaffWorkPreview();
  const { housekeepingTasks, setHousekeepingTasks, maintenanceOrders, setMaintenanceOrders } = useRoomOperationsPreview();
  const { requests: guestRequests, setRequests: setGuestRequests, complaints, setComplaints } = useGuestOperationsPreview();
  const ar = locale === "ar";
  const staff = useMemo(() => getActivePropertyStaff(propertyId, staffRegistry), [propertyId, staffRegistry]);
  const manager = propertyManagers.includes(previewRole);
  const canManageDepartment = (department: StaffWorkTask["targetDepartmentId"]) => manager || Boolean(actor && ((actor.role === "housekeepingManager" && department === "PILOT-HK") || (previewRole === "frontDeskManager" && department === "PILOT-FRONT") || (previewRole === "maintenanceManager" && department === "PILOT-ENG") || (previewRole === "foodBeverageManager" && department === "PILOT-FNB")));
  const canManageTask = (task: StaffWorkTask) => canManageDepartment(task.targetDepartmentId);
  const initialStaff = staff.find((item) => item.role === previewRole) ?? staff[0];
  const [actorId, setActorId] = useState(activeEmployeeId || initialStaff?.employeeId || "");
  useEffect(() => {
    const current = staff.find((item) => item.employeeId === actorId);
    if (current) {
      if (!activeEmployeeId) setActiveEmployeeId(current.employeeId);
      return;
    }
    const next = staff.find((item) => item.role === previewRole) ?? staff[0];
    if (next) { setActorId(next.employeeId); setActiveEmployeeId(next.employeeId); }
  }, [activeEmployeeId, propertyId, previewRole, actorId, setActiveEmployeeId, staff]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [departmentId, setDepartmentId] = useState<StaffWorkTask["targetDepartmentId"]>("PILOT-HK");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<StaffTaskPriority>("normal");
  const defaultSource: StaffWorkTask["source"] = previewRole === "housekeeping" || previewRole === "housekeepingManager" ? "housekeeping" : previewRole === "maintenance" || previewRole === "maintenanceManager" ? "maintenance" : previewRole === "foodBeverageStaff" || previewRole === "foodBeverageManager" ? "foodBeverage" : previewRole === "guestRelations" ? "guestRequest" : "frontDesk";
  const [source, setSource] = useState<StaffWorkTask["source"]>(defaultSource);
  const [filter, setFilter] = useState<"mine" | "department" | "all">(workspace === "employee" ? "mine" : manager ? "all" : ["frontDeskManager", "housekeepingManager", "maintenanceManager", "foodBeverageManager"].includes(previewRole) ? "department" : "mine");
  const [notice, setNotice] = useState("");
  const [sourceWorkNote, setSourceWorkNote] = useState("");
  const actor = staff.find((item) => item.employeeId === actorId);
  const propertyTasks = tasks.filter((task) => task.propertyId === propertyId);
  const visible = useMemo(() => filterStaffWorkTasks(tasks, {
    propertyId, employeeId: actorId, ...(actor?.departmentId ? { departmentId: actor.departmentId } : {}), filter,
    employeeWorkspace: workspace === "employee", canViewAll: manager,
  }), [tasks, propertyId, actorId, actor?.departmentId, filter, workspace, manager]);
  const eligibleAssignees = getAssignablePropertyStaff(propertyId, departmentId, staffRegistry);
  const allowed = canAccess("myWork") && (workspace === "property" || workspace === "employee" || workspace === "company");
  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;
  if (!actor || !property) return <div className="panel p-6"><p>{ar ? "لا يوجد حساب موظف تجريبي نشط لهذا العقار." : "No active sample staff account is configured for this property."}</p></div>;
  const departmentName = (id: string) => STAFF_DEPARTMENTS.find((item) => item.id === id)?.[locale] ?? id;
  const employeeName = (id?: string) => staff.find((item) => item.employeeId === id)?.name[locale] ?? (ar ? "غير مسند" : "Unassigned");
  const statusName = (status: StaffTaskStatus) => ({
    assigned: ar ? "مسندة" : "Assigned", accepted: ar ? "تم الاستلام" : "Accepted",
    inProgress: ar ? "قيد التنفيذ" : "In progress", blocked: ar ? "متوقفة" : "Blocked",
    completed: ar ? "مكتملة" : "Completed", verified: ar ? "تم التحقق والإغلاق" : "Verified",
    cancelled: ar ? "ملغاة" : "Cancelled",
  })[status];
  const priorityName = (value: StaffTaskPriority) => ({
    urgent: ar ? "عاجل جدًا" : "Urgent", high: ar ? "مرتفع" : "High",
    normal: ar ? "عادي" : "Normal", low: ar ? "منخفض" : "Low",
  })[value];
  const addEvent = (task: StaffWorkTask, action: string, note?: string) => ({
    ...task, events: [...task.events, { id: task.id + "-E" + (task.events.length + 1), action, actorEmployeeId: actor.employeeId, at: new Date().toISOString(), ...(note ? { note } : {}) }],
  });
  const updateTask = (id: string, patch: Partial<StaffWorkTask>, action: string, note?: string) => {
    setTasks((items) => items.map((task) => task.id === id ? addEvent({ ...task, ...patch }, action, note) : task));
    setNotice(ar ? "تم تحديث المهمة في المعاينة المحلية." : "Task updated in local preview.");
  };
  const updateGuestComplaintSource = (id: string, patch: Partial<GuestComplaint>, action: string, guestVisible = false) => {
    setComplaints((items) => items.map((item) => item.id === id ? {
      ...item, ...patch,
      events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toISOString(), actor: actor.name.en, action, visibility: guestVisible ? "guest" : "internal" }],
    } : item));
    setNotice(ar ? "تم تحديث الشكوى المسندة من مساحة الموظف." : "Assigned complaint updated from My Work.");
  };
  const updateGuestServiceSource = (id: string, patch: Partial<GuestServiceRequest>, action: string, guestVisible = false) => {
    setGuestRequests((items) => items.map((item) => item.id === id ? {
      ...item, ...patch,
      events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toISOString(), actor: actor.name.en, action, visibility: guestVisible ? "guest" : "internal" }],
    } : item));
    setNotice(ar ? "تم تحديث طلب النزيل من مساحة الموظف." : "Guest request updated from My Work.");
  };
  const updateHousekeepingSource = (id: string, patch: Partial<HousekeepingTask>, action: string, note?: string) => {
    setHousekeepingTasks((items) => items.map((item) => item.id === id ? {
      ...item, ...patch,
      events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toISOString(), actor: actor.employeeId, action, ...(note ? { reason: note } : {}) }],
    } : item));
    setNotice(ar ? "تم تحديث مهمة التدبير من مساحة الموظف." : "Housekeeping task updated from My Work.");
  };
  const updateMaintenanceSource = (id: string, patch: Partial<WorkOrder>, action: string, note?: string) => {
    setMaintenanceOrders((items) => items.map((item) => item.id === id ? {
      ...item, ...patch,
      events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toISOString(), actor: actor.employeeId, action, ...(note ? { reason: note } : {}) }],
    } : item));
    setNotice(ar ? "تم تحديث أمر الصيانة من مساحة الموظف." : "Maintenance work order updated from My Work.");
  };
  const createTask = () => {
    if (!title.trim() || !description.trim() || !location.trim()) { setNotice(ar ? "أكمل عنوان المهمة ووصفها وموقعها." : "Enter a title, description and location."); return; }
    const id = "TASK-" + Date.now();
    const base: StaffWorkTask = {
      id, propertyId, source, title: title.trim(), description: description.trim(), location: location.trim(),
      priority, targetDepartmentId: departmentId, reportedByEmployeeId: actor.employeeId, status: "assigned",
      createdAt: new Date().toISOString(), events: [],
    };
    if (assigneeId) {
      if (!canManageDepartment(departmentId)) { setNotice(ar ? "تعيين الموظف متاح لمدير القسم أو إدارة الفندق فقط." : "Only the department manager or property management can assign staff."); return; }
      const target = staff.find((item) => item.employeeId === assigneeId);
      const error = validateStaffTaskAssignment(base, target);
      if (error) { setNotice(ar ? "لا يمكن إسناد المهمة: الموظف غير نشط أو لا ينتمي لنفس الفندق والقسم." : "Cannot assign: employee must have an active account in this property and target department."); return; }
      base.assignedEmployeeId = assigneeId;
    }
    const next = addEvent(base, "Task reported" + (assigneeId ? " and assigned" : ""));
    setTasks((items) => [next, ...items]);
    setTitle(""); setDescription(""); setLocation(""); setAssigneeId(""); setShowCreate(false);
    setNotice(ar ? "تم تسجيل البلاغ في الفندق المختار، وظهر في صندوق مهام القسم." : "Report created for this property and added to the department work queue.");
  };
  const assign = (task: StaffWorkTask, employeeId: string) => {
    if (!canManageTask(task)) return;
    if (!employeeId) {
      setTasks((items) => items.map((item) => {
        if (item.id !== task.id) return item;
        const next = { ...item, status: "assigned" as const };
        delete next.assignedEmployeeId;
        return addEvent(next, "Returned to department queue");
      }));
      setNotice(ar ? "أعيدت المهمة إلى قائمة القسم." : "Task returned to the department queue.");
      return;
    }
    const target = staff.find((item) => item.employeeId === employeeId);
    const error = validateStaffTaskAssignment(task, target);
    if (error) { setNotice(ar ? "الإسناد مرفوض: تحقق من الفندق والقسم وحالة الموظف والحساب." : "Assignment rejected: check property, department, employment and account status."); return; }
    updateTask(task.id, { assignedEmployeeId: employeeId, status: "assigned" }, "Assigned / reassigned to " + employeeId);
  };
  const transition = (task: StaffWorkTask, next: StaffTaskStatus) => {
    if (!canTransitionStaffTask(task.status, next)) return;
    if (next === "verified" && !canManageTask(task)) return;
    if (next === "completed" && task.assignedEmployeeId !== actor.employeeId && !canManageTask(task)) return;
    updateTask(task.id, { status: next }, "Status changed to " + next);
  };
  const scopedPropertyTasks = workspace === "employee"
    ? propertyTasks.filter((task) => task.assignedEmployeeId === actorId)
    : manager ? propertyTasks : propertyTasks.filter((task) => task.targetDepartmentId === actor.departmentId);
  const counts = {
    mine: scopedPropertyTasks.filter((task) => task.assignedEmployeeId === actorId && !["verified", "cancelled"].includes(task.status)).length,
    unassigned: workspace === "employee" ? 0 : scopedPropertyTasks.filter((task) => !task.assignedEmployeeId && !["verified", "cancelled"].includes(task.status)).length,
    completed: scopedPropertyTasks.filter((task) => task.status === "completed").length,
  };
  return <main className="space-y-5">
    <PageHeader crumb={ar ? "مساحة عمل الموظفين" : "Employee workspace"} title={ar ? "مهامي وطلبات الأقسام" : "My Work & Department Queue"} subtitle={ar ? "كل موظف يرى مهامه داخل الفندق والقسم المخصصين له، ويمكن تحويل البلاغ للقسم المختص ومتابعته حتى الإغلاق." : "Staff work is scoped to the assigned property and department. Reports can be routed to the responsible team and tracked through verification."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "هذه شاشة محاكاة لحسابات الموظفين. اختيار الحساب هنا لا يسجل دخولًا حقيقيًا؛ المصادقة، عزل البيانات، الإشعارات الفورية وسجل التدقيق النهائي ستنفذ في Backend. كل البيانات مؤقتة داخل الواجهة." : "This is an account-scoped UI simulation. Selecting an identity here is not real sign-in. Authentication, server-side data isolation, live notifications and durable audit history belong to the backend. Preview data is temporary."}</div>
    <nav aria-label={ar ? "روابط مساحة الموظف" : "Employee workspace shortcuts"} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <Link to="/leave-management" className="flex min-h-11 items-center gap-3 rounded-xl border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <CalendarDays className="size-4 shrink-0 text-primary" />
        <span>{ar ? "طلباتي للإجازات" : "My leave requests"}</span>
      </Link>
      <Link to="/shift-scheduling" className="flex min-h-11 items-center gap-3 rounded-xl border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <CalendarDays className="size-4 shrink-0 text-primary" />
        <span>{ar ? "جدول الشيفتات والورديات" : "Shift schedule"}</span>
      </Link>
      <Link to="/attendance" className="flex min-h-11 items-center gap-3 rounded-xl border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ClipboardCheck className="size-4 shrink-0 text-primary" />
        <span>{ar ? "سجل الحضور والانصراف" : "Attendance record"}</span>
      </Link>
    </nav>
    {manager && workspace !== "employee" && <ApprovalWorkspace locale={locale} propertyId={propertyId} requesterId={actor.employeeId} />}
    <section className="grid gap-3 sm:grid-cols-3">
      <Metric label={ar ? "مهام مسندة لي" : "Assigned to me"} value={counts.mine} />
      {workspace !== "employee" && <Metric label={ar ? "مهام غير مسندة" : "Unassigned queue"} value={counts.unassigned} />}
      <Metric label={ar ? "بانتظار التحقق" : "Awaiting verification"} value={counts.completed} />
    </section>
    <section className="panel space-y-3 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-64 flex-1"><label className="mb-1 block text-xs font-medium">{ar ? "حساب الموظف التجريبي" : "Preview staff identity"}</label><select aria-label={ar ? "حساب الموظف التجريبي" : "Preview staff identity"} value={actorId} onChange={(e) => { setActorId(e.target.value); setActiveEmployeeId(e.target.value); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" disabled={!manager}>{staff.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]} · {item.email}</option>)}</select><p className="mt-1 text-[11px] text-muted-foreground">{actor.jobTitle[locale]} · {departmentName(actor.departmentId)} · {property.name[locale]}</p></div>
        <Button size="sm" onClick={() => setShowCreate((value) => !value)}><Plus className="me-1 size-4" />{ar ? "تسجيل بلاغ / طلب" : "Report an issue / request"}</Button>
      </div>
      {showCreate && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-2 xl:grid-cols-3">
        <Field label={ar ? "عنوان المهمة" : "Task title"}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={ar ? "الموقع / رقم الغرفة" : "Location / room"}><Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Room 0101" /></Field>
        <Field label={ar ? "القسم المسؤول" : "Responsible department"}><select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value as StaffWorkTask["targetDepartmentId"]); setAssigneeId(""); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{STAFF_DEPARTMENTS.map((item) => <option key={item.id} value={item.id}>{item[locale]}</option>)}</select></Field>
        {canManageDepartment(departmentId) && <Field label={ar ? "الموظف المسند إليه (اختياري)" : "Assign to employee (optional)"}><select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "اتركها في قائمة القسم" : "Leave in department queue"}</option>{eligibleAssignees.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]}</option>)}</select></Field>}
        <Field label={ar ? "الأولوية" : "Priority"}><select value={priority} onChange={(e) => setPriority(e.target.value as StaffTaskPriority)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{priorities.map((value) => <option key={value} value={value}>{priorityName(value)}</option>)}</select></Field>
        <Field label={ar ? "مصدر البلاغ" : "Report source"}><select value={source} onChange={(e) => setSource(e.target.value as StaffWorkTask["source"])} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="frontDesk">{ar ? "الاستقبال" : "Front Desk"}</option><option value="guestRequest">{ar ? "طلب نزيل" : "Guest request"}</option><option value="housekeeping">{ar ? "التدبير الفندقي" : "Housekeeping"}</option><option value="maintenance">{ar ? "الصيانة" : "Maintenance"}</option><option value="foodBeverage">{ar ? "الأغذية والمشروبات" : "Food & Beverage"}</option><option value="general">{ar ? "بلاغ عام" : "General"}</option></select></Field>
        <div className="md:col-span-2 xl:col-span-3"><Field label={ar ? "تفاصيل البلاغ والتعليمات" : "Issue details and instructions"}><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded-lg border bg-background p-3 text-sm" /></Field></div>
        <div className="flex gap-2"><Button size="sm" onClick={createTask}>{ar ? "إرسال للقسم المختص" : "Send to department"}</Button><Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div>
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-2"><Button size="sm" variant={filter === "mine" ? "default" : "outline"} onClick={() => setFilter("mine")}>{workspace === "employee" ? (ar ? "المهام المسندة لي" : "Assigned to me") : (ar ? "مهامي وبلاغاتي" : "My tasks & reports")}</Button>{workspace !== "employee" && <Button size="sm" variant={filter === "department" ? "default" : "outline"} onClick={() => setFilter("department")}>{ar ? "قائمة قسمي" : "My department"}</Button>}{manager && <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>{ar ? "كل مهام الفندق" : "All property tasks"}</Button>}</div><span className="text-xs text-muted-foreground">{visible.length} {ar ? "مهمة" : "tasks"} · {property.name[locale]}</span></div>
      <div className="grid gap-3 xl:grid-cols-2">
        {visible.map((task) => {
          const isSourceRecord = Boolean(task.sourceReference);
          const canWork = !isSourceRecord && (task.assignedEmployeeId === actor.employeeId || manager);
          const sourceHousekeeping = task.source === "housekeeping" ? housekeepingTasks.find((item) => item.id === task.sourceReference) : undefined;
          const sourceMaintenance = task.source === "maintenance" ? maintenanceOrders.find((item) => item.id === task.sourceReference) : undefined;
          const sourceGuestRequest = task.source === "guestRequest" ? guestRequests.find((item) => item.id === task.sourceReference) : undefined;
          const sourceGuestComplaint = task.source === "guestRequest" ? complaints.find((item) => item.id === task.sourceReference) : undefined;
          const canWorkSource = workspace === "employee" && task.assignedEmployeeId === actor.employeeId;
          const department = STAFF_DEPARTMENTS.find((item) => item.id === task.targetDepartmentId);
          const target = staff.find((item) => item.employeeId === task.assignedEmployeeId);
          return <article key={task.id} className="min-w-0 space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{task.title}</p><p className="mt-1 text-xs text-muted-foreground">{task.id} · {task.location} · {department?.[locale]}</p></div><Badge variant={task.priority === "urgent" ? "destructive" : "outline"}>{priorityName(task.priority)}</Badge></div>
            <p className="text-sm leading-6">{task.description}</p>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2"><Detail label={ar ? "المسند إليه" : "Assigned to"} value={target?.name[locale] ?? (ar ? "قائمة القسم" : "Department queue")} /><Detail label={ar ? "الحالة" : "Status"} value={statusName(task.status)} /><Detail label={ar ? "مقدم البلاغ" : "Reported by"} value={employeeName(task.reportedByEmployeeId)} /><Detail label={ar ? "وقت الإنشاء" : "Created"} value={new Date(task.createdAt).toLocaleString(ar ? "ar-EG" : "en-EG")} /></div>
            {isSourceRecord && <div className="space-y-3 rounded-md bg-muted/40 p-3 text-xs">
              {workspace === "employee" ? <>
                <p className="font-medium">{ar ? "إجراءات المهمة المسندة" : "Assigned task actions"}</p>
                {sourceHousekeeping && canWorkSource && <div className="space-y-3">
                  <div className="space-y-2">
                    <p className="font-medium">{ar ? "قائمة تنفيذ التنظيف" : "Cleaning checklist"}</p>
                    {sourceHousekeeping.checklist.map((item) => <label key={item.id} className="flex items-start gap-2">
                      <input type="checkbox" checked={item.done} disabled={sourceHousekeeping.status !== "inProgress"} onChange={(event) => updateHousekeepingSource(sourceHousekeeping.id, { checklist: sourceHousekeeping.checklist.map((entry) => entry.id === item.id ? { ...entry, done: event.target.checked } : entry) }, "Checklist item updated")} />
                      <span className={item.done ? "text-muted-foreground line-through" : ""}>{item.label[locale]}</span>
                    </label>)}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canTransitionHousekeeping(sourceHousekeeping.status, "inProgress") && <Button size="sm" onClick={() => updateHousekeepingSource(sourceHousekeeping.id, { status: "inProgress" }, "Cleaning started")}>{ar ? "بدء التنظيف" : "Start cleaning"}</Button>}
                    {canTransitionHousekeeping(sourceHousekeeping.status, "completed") && <Button size="sm" disabled={!canCompleteHousekeepingTask(sourceHousekeeping)} onClick={() => updateHousekeepingSource(sourceHousekeeping.id, { status: "completed" }, "Cleaning completed")}>{ar ? "إكمال التنظيف" : "Complete cleaning"}</Button>}
                    {canTransitionHousekeeping(sourceHousekeeping.status, "awaitingInspection") && <Button size="sm" onClick={() => updateHousekeepingSource(sourceHousekeeping.id, { status: "awaitingInspection" }, "Submitted for supervisor inspection")}>{ar ? "إرسال للمشرف للفحص" : "Submit for inspection"}</Button>}
                  </div>
                </div>}
                {sourceGuestComplaint && canWorkSource && <div className="space-y-2">
                  <p className="font-medium">{ar ? "متابعة الشكوى المسندة" : "Assigned complaint follow-up"}</p>
                  <p className="text-muted-foreground">{sourceGuestComplaint.category} · {sourceGuestComplaint.severity}</p>
                  {canTransitionComplaint(sourceGuestComplaint.status, "investigating") && <Button size="sm" onClick={() => updateGuestComplaintSource(sourceGuestComplaint.id, { status: "investigating" }, "Investigation started")}>{ar ? "بدء التحقيق / استئنافه" : "Start / resume investigation"}</Button>}
                  {sourceGuestComplaint.status === "investigating" && <div className="flex flex-wrap gap-2">
                    {canTransitionComplaint(sourceGuestComplaint.status, "awaitingInformation") && <Button size="sm" variant="outline" onClick={() => updateGuestComplaintSource(sourceGuestComplaint.id, { status: "awaitingInformation" }, "Awaiting additional information", true)}>{ar ? "طلب معلومات إضافية" : "Request more information"}</Button>}
                    {canTransitionComplaint(sourceGuestComplaint.status, "actionInProgress") && <Button size="sm" onClick={() => updateGuestComplaintSource(sourceGuestComplaint.id, { status: "actionInProgress" }, "Corrective action started")}>{ar ? "بدء الإجراء التصحيحي" : "Start corrective action"}</Button>}
                  </div>}
                  {sourceGuestComplaint.status === "awaitingInformation" && canTransitionComplaint(sourceGuestComplaint.status, "investigating") && <Button size="sm" onClick={() => updateGuestComplaintSource(sourceGuestComplaint.id, { status: "investigating" }, "Additional information received")}>{ar ? "استئناف التحقيق" : "Resume investigation"}</Button>}
                  {["actionInProgress", "pendingGuestResponse"].includes(sourceGuestComplaint.status) && <>
                    <Field label={ar ? "دليل الحل التشغيلي (8 أحرف على الأقل)" : "Operational resolution evidence (at least 8 characters)"}><textarea value={sourceWorkNote} onChange={(event) => setSourceWorkNote(event.target.value)} rows={2} className="w-full rounded-lg border bg-background p-2 text-sm" /></Field>
                    <Button size="sm" disabled={!canResolveComplaint(sourceGuestComplaint, sourceWorkNote)} onClick={() => { updateGuestComplaintSource(sourceGuestComplaint.id, { status: "resolved", resolutionEvidence: sourceWorkNote.trim() }, "Complaint operationally resolved: " + sourceWorkNote.trim(), true); setSourceWorkNote(""); }}>{ar ? "إرسال الحل للمراجعة / النزيل" : "Submit operational resolution"}</Button>
                  </>}
                </div>}
                {sourceGuestRequest && canWorkSource && <div className="space-y-2">
                  <p className="font-medium">{ar ? "تنفيذ طلب النزيل" : "Guest request handling"}</p>
                  <p className="text-muted-foreground">{ar ? "الطلب الأصلي: " : "Original request: "}{sourceGuestRequest.service} · {ar ? "غرفة " : "Room "}{sourceGuestRequest.roomLabel}</p>
                  {sourceGuestRequest.status === "submitted" && canTransitionGuestService(sourceGuestRequest.status, "acknowledged") && <Button size="sm" onClick={() => updateGuestServiceSource(sourceGuestRequest.id, { status: "acknowledged" }, "Request acknowledged", true)}>{ar ? "تأكيد استلام الطلب" : "Acknowledge request"}</Button>}
                  {canTransitionGuestService(sourceGuestRequest.status, "inProgress") && <Button size="sm" onClick={() => updateGuestServiceSource(sourceGuestRequest.id, { status: "inProgress" }, "Service work started")}>{ar ? "بدء التنفيذ" : "Start work"}</Button>}
                  {sourceGuestRequest.status === "inProgress" && <>
                    <Field label={ar ? "تحديث للنزيل أو دليل الإتمام (8 أحرف على الأقل عند الإغلاق)" : "Guest update or completion evidence (at least 8 characters to complete)"}><textarea value={sourceWorkNote} onChange={(event) => setSourceWorkNote(event.target.value)} rows={2} className="w-full rounded-lg border bg-background p-2 text-sm" /></Field>
                    <div className="flex flex-wrap gap-2">
                      {canTransitionGuestService(sourceGuestRequest.status, "waitingForGuest") && <Button size="sm" variant="outline" disabled={sourceWorkNote.trim().length < 8} onClick={() => { updateGuestServiceSource(sourceGuestRequest.id, { status: "waitingForGuest" }, "Waiting for guest: " + sourceWorkNote.trim(), true); setSourceWorkNote(""); }}>{ar ? "بانتظار رد النزيل" : "Wait for guest"}</Button>}
                      {canTransitionGuestService(sourceGuestRequest.status, "completed") && <Button size="sm" disabled={!canCompleteGuestService(sourceGuestRequest, sourceWorkNote)} onClick={() => { updateGuestServiceSource(sourceGuestRequest.id, { status: "completed", completionEvidence: sourceWorkNote.trim() }, "Service completed: " + sourceWorkNote.trim(), true); setSourceWorkNote(""); }}>{ar ? "إكمال الطلب" : "Complete request"}</Button>}
                    </div>
                  </>}
                </div>}
                {sourceMaintenance && canWorkSource && <div className="space-y-2">
                  <Field label={ar ? "تفاصيل التنفيذ / سبب انتظار القطع" : "Work performed / reason for waiting on parts"}><textarea value={sourceWorkNote} onChange={(event) => setSourceWorkNote(event.target.value)} rows={2} className="w-full rounded-lg border bg-background p-2 text-sm" /></Field>
                  <div className="flex flex-wrap gap-2">
                    {canTransitionWork(sourceMaintenance.status, "inProgress") && <Button size="sm" onClick={() => updateMaintenanceSource(sourceMaintenance.id, { status: "inProgress", diagnosis: sourceMaintenance.diagnosis || "Technician started work" }, "Work started")}>{ar ? "بدء التنفيذ" : "Start work"}</Button>}
                    {canTransitionWork(sourceMaintenance.status, "waitingParts") && <Button size="sm" variant="outline" disabled={!sourceWorkNote.trim()} onClick={() => { updateMaintenanceSource(sourceMaintenance.id, { status: "waitingParts" }, "Waiting for parts", sourceWorkNote.trim()); setSourceWorkNote(""); }}>{ar ? "انتظار قطع غيار" : "Waiting for parts"}</Button>}
                    {canTransitionWork(sourceMaintenance.status, "review") && <Button size="sm" disabled={!sourceWorkNote.trim()} onClick={() => { updateMaintenanceSource(sourceMaintenance.id, { status: "review", workPerformed: sourceWorkNote.trim() }, "Submitted for supervisor review"); setSourceWorkNote(""); }}>{ar ? "إرسال للمراجعة" : "Submit for review"}</Button>}
                  </div>
                </div>}
                {!sourceHousekeeping && !sourceMaintenance && !sourceGuestRequest && !sourceGuestComplaint && <p className="text-muted-foreground">{ar ? "إجراءات هذا النوع من السجلات ستضاف بعد ربط دورة القسم." : "Actions for this source type will be added when its department workflow is connected."}</p>}
              </> : <>
                <div className="flex flex-wrap items-center justify-between gap-2"><span>{ar ? "سجل تشغيلي أصلي · تُدار حالته من شاشة القسم" : "Live operational record · manage its lifecycle in the source module"}</span>{task.source === "housekeeping" ? <Link to="/housekeeping-operations" className="font-medium text-primary underline">{ar ? "فتح التدبير الفندقي" : "Open Housekeeping"}</Link> : task.source === "maintenance" ? <Link to="/maintenance" className="font-medium text-primary underline">{ar ? "فتح الصيانة" : "Open Maintenance"}</Link> : null}</div>
              </>}
            </div>}
            {!isSourceRecord && canManageTask(task) && <div className="flex flex-wrap items-end gap-2"><div className="min-w-48 flex-1"><label className="mb-1 block text-[11px] text-muted-foreground">{ar ? "إسناد / إعادة إسناد" : "Assign / reassign"}</label><select value={task.assignedEmployeeId ?? ""} onChange={(e) => assign(task, e.target.value)} className="h-9 w-full rounded-lg border bg-background px-2 text-xs"><option value="">{ar ? "قائمة القسم" : "Department queue"}</option>{staff.filter((item) => item.departmentId === task.targetDepartmentId && item.employmentStatus === "active" && item.accountStatus === "active").map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]}</option>)}</select></div></div>}
            {!isSourceRecord && canWork && <div className="flex flex-wrap gap-2 border-t pt-2">
              {task.status === "assigned" && <Button size="sm" onClick={() => transition(task, "accepted")}>{ar ? "استلام المهمة" : "Accept task"}</Button>}
              {["accepted", "blocked"].includes(task.status) && <Button size="sm" onClick={() => transition(task, "inProgress")}>{ar ? "بدء / استئناف التنفيذ" : "Start / resume"}</Button>}
              {task.status === "inProgress" && <><Button size="sm" variant="outline" onClick={() => transition(task, "blocked")}>{ar ? "تعذر التنفيذ" : "Blocked"}</Button><Button size="sm" onClick={() => transition(task, "completed")}>{ar ? "إنهاء المهمة" : "Complete"}</Button></>}
              {task.status === "completed" && canManageTask(task) && <Button size="sm" onClick={() => transition(task, "verified")}><ShieldCheck className="me-1 size-4" />{ar ? "مراجعة وإغلاق" : "Verify & close"}</Button>}
              {task.status === "completed" && manager && <Button size="sm" variant="outline" onClick={() => transition(task, "inProgress")}>{ar ? "إعادة للتنفيذ" : "Return for rework"}</Button>}
            </div>}
            <details className="border-t pt-2"><summary className="cursor-pointer text-xs font-medium">{ar ? "سجل حركة المهمة" : "Task activity history"}</summary><div className="mt-2 space-y-1">{task.events.map((event) => <p key={event.id} className="rounded bg-muted/40 p-2 text-[11px]">{event.action} · {employeeName(event.actorEmployeeId)} · {new Date(event.at).toLocaleString(ar ? "ar-EG" : "en-EG")}{event.note ? " · " + event.note : ""}</p>)}</div></details>
          </article>;
        })}
      </div>
      {visible.length === 0 && <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد مهام في هذا العرض حاليًا." : "No tasks in this view right now."}</div>}
    </section>
    <section className="flex items-start gap-2 rounded-xl border p-4 text-xs leading-5 text-muted-foreground"><AlertCircle className="mt-0.5 size-4 shrink-0" /><p>{ar ? "الإسناد يتحقق من تطابق العقار والقسم ونشاط الموظف والحساب في المعاينة. في Backend يجب إعادة التحقق داخل الخادم لكل عملية، مع منع وصول الموظف إلى بيانات عقار آخر وتسجيل كل تغيير." : "Preview assignment checks property, department, employment and account status. The backend must repeat these checks on every command, enforce property isolation and persist every change to an audit trail."}</p></section>
  </main>;
}
function Metric({ label, value }: { label: string; value: number }) { return <article className="panel p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></article>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className="rounded-md bg-muted/30 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 break-words text-xs font-medium">{value}</p></div>; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block min-w-0 space-y-1 text-xs font-medium text-muted-foreground">{label}{children}</label>; }
