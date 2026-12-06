import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BedDouble, ClipboardCheck, Plus, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { moduleHead } from "@/config/head";
import { canCompleteHousekeepingTask, canEditHousekeepingChecklist, canEmployeePerformHousekeepingAction, canTransitionHousekeeping, filterHousekeepingTasksForEmployee, getRoomHousekeepingStateFromTasks, getOpenHousekeepingDefectCount, isHousekeepingDefectResolved, type HousekeepingDefect, type HousekeepingPriority, type HousekeepingStatus, type HousekeepingTask, type HousekeepingTaskType } from "@/services/housekeeping";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { hasOperationalPreview } from "@/services/properties";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { getAssignablePropertyStaff } from "@/services/staff";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { createMaintenanceWorkOrderFromHousekeepingDefect, getRoomMaintenanceStateAfterWorkOrderChange } from "@/services/maintenance";

export const Route = createFileRoute("/housekeeping-operations")({ head: () => moduleHead("housekeeping"), component: HousekeepingOperationsPage });
const types: HousekeepingTaskType[] = ["departureClean", "stayover", "arrivalPrep", "deepClean", "inspection", "publicArea"];
const priorities: HousekeepingPriority[] = ["urgent", "high", "normal", "low"];
function HousekeepingOperationsPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess, propertyId } = useWorkspace();
  const ar = locale === "ar";
  const { staff: staffRegistry, activeEmployeeId } = useStaffWorkPreview();
  const { housekeepingTasks: tasks, setHousekeepingTasks: setTasks, housekeepingDefects: defects, setHousekeepingDefects: setDefects, maintenanceOrders, setMaintenanceOrders } = useRoomOperationsPreview();
  const { getStructure, updateStructure } = usePropertyAccommodation();
  const accommodation = getStructure(propertyId);
  const roomOptions = (accommodation?.units ?? []).filter((unit) => unit.inventory === "active").map((unit) => [unit.id, unit.code] as [string, string]);
  const housekeepingStaff = getAssignablePropertyStaff(propertyId, "PILOT-HK", staffRegistry).filter((employee) => employee.role === "housekeeping");
  const [selectedId, setSelectedId] = useState("HK-26001");
  const [filter, setFilter] = useState<"all" | HousekeepingStatus>("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [roomId, setRoomId] = useState("0101");
  const [taskType, setTaskType] = useState<HousekeepingTaskType>("departureClean");
  const [priority, setPriority] = useState<HousekeepingPriority>("normal");
  const [assigneeEmployeeId, setAssigneeEmployeeId] = useState(housekeepingStaff[0]?.employeeId ?? "");
  const [taskNote, setTaskNote] = useState("");
  const [reason, setReason] = useState("");
  const [defectDescription, setDefectDescription] = useState("");
  const [defectSeverity, setDefectSeverity] = useState<HousekeepingDefect["severity"]>("moderate");
  const [defectOwner, setDefectOwner] = useState<HousekeepingDefect["owner"]>("maintenance");
  const [notice, setNotice] = useState("");
  useEffect(() => { setSelectedId(""); setFilter("all"); setSearch(""); setShowCreate(false); setRoomId(""); setTaskType("departureClean"); setPriority("normal"); setAssigneeEmployeeId(""); setTaskNote(""); setReason(""); setDefectDescription(""); setDefectSeverity("moderate"); setDefectOwner("maintenance"); setNotice(""); }, [propertyId]);
  const canManage = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "propertyManager", "housekeepingManager", "housekeepingSupervisor"].includes(previewRole);
  const allowed = workspace === "property" && canAccess("housekeeping");
  const currentEmployeeId = activeEmployeeId ?? "";
  const employeeTasks = canManage ? tasks : filterHousekeepingTasksForEmployee(
    tasks,
    currentEmployeeId,
    (assignee) => housekeepingStaff.find((employee) => employee.name.en === assignee || employee.name.ar === assignee)?.employeeId,
  );
  const text = (value: { ar: string; en: string }) => value[locale];
  const typeLabel = useCallback((value: HousekeepingTaskType) => ({
    departureClean: ar ? "تنظيف مغادرة" : "Departure clean", stayover: ar ? "خدمة أثناء الإقامة" : "Stayover service",
    arrivalPrep: ar ? "تجهيز وصول" : "Arrival preparation", deepClean: ar ? "تنظيف عميق" : "Deep clean",
    inspection: ar ? "فحص" : "Inspection", publicArea: ar ? "منطقة عامة" : "Public area",
  })[value], [ar]);
  const statusLabel = (value: HousekeepingStatus) => ({
    queued: ar ? "في قائمة الانتظار" : "Queued", assigned: ar ? "مسندة" : "Assigned",
    inProgress: ar ? "قيد التنفيذ" : "In progress", completed: ar ? "مكتملة" : "Completed",
    awaitingInspection: ar ? "بانتظار الفحص" : "Awaiting inspection", passed: ar ? "اجتازت الفحص" : "Passed inspection",
    recleanRequired: ar ? "تحتاج إعادة تنظيف" : "Re-clean required", deferred: ar ? "مؤجلة" : "Deferred",
    serviceRefused: ar ? "الخدمة مرفوضة" : "Service refused",
  })[value];
  const visible = useMemo(() => employeeTasks.filter((item) =>
    (filter === "all" || item.status === filter) &&
    (!search.trim() || [item.id, item.roomId ?? "", item.area ?? "", item.assignee ?? "", typeLabel(item.type)].some((v) => v.toLowerCase().includes(search.toLowerCase())))
  ), [filter, search, employeeTasks, typeLabel]);
  const selected = visible.find((item) => item.id === selectedId) ?? visible[0];
  const workload = housekeepingStaff.map((employee) => ({ person: employee.name[ar ? "ar" : "en"], count: tasks.filter((item) => item.assignedEmployeeId === employee.employeeId && !["passed", "completed", "serviceRefused"].includes(item.status)).length }));
  const addEvent = (task: HousekeepingTask, action: string, why?: string) => ({ ...task, events: [...task.events, { id: task.id + "-E" + (task.events.length + 1), at: new Date().toISOString(), actor: canManage ? "Sample Supervisor" : "Sample Attendant", action, ...(why ? { reason: why } : {}) }] });
  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;

  const updateTask = (id: string, patch: Partial<HousekeepingTask>, action: string, why?: string) => {
    const currentTask = tasks.find((item) => item.id === id);
    if (!currentTask) return;
    const resolveAssigneeId = (assignee: string | undefined) =>
      housekeepingStaff.find((employee) => employee.name.en === assignee || employee.name.ar === assignee)?.employeeId;
    if (!canManage) {
      const keys = Object.keys(patch);
      if (keys.some((key) => key !== "status" && key !== "checklist")) return;
      if (patch.checklist !== undefined && !canEmployeePerformHousekeepingAction(currentTask, currentEmployeeId, "checklist", resolveAssigneeId)) return;
      if (patch.status !== undefined) {
        const employeeAction = patch.status === "inProgress" ? "start" : patch.status === "completed" ? "complete" : patch.status === "awaitingInspection" ? "submitInspection" : undefined;
        if (!employeeAction || !canEmployeePerformHousekeepingAction(currentTask, currentEmployeeId, employeeAction, resolveAssigneeId)) return;
      }
    } else {
      if (patch.checklist !== undefined && !canEditHousekeepingChecklist(currentTask.status)) return;
      const isReassignment = Object.prototype.hasOwnProperty.call(patch, "assignedEmployeeId");
      if (isReassignment) {
        const employee = patch.assignedEmployeeId
          ? housekeepingStaff.find((item) => item.employeeId === patch.assignedEmployeeId)
          : undefined;
        if (patch.assignedEmployeeId && !employee) return;
        if (["completed", "awaitingInspection", "passed"].includes(currentTask.status)) return;
        if (employee && patch.status !== "assigned") return;
        if (!employee && patch.status !== "queued") return;
      }
      if (patch.status !== undefined && !isReassignment && !canTransitionHousekeeping(currentTask.status, patch.status)) return;
    }
    const nextTasks = tasks.map((item) => item.id === id ? addEvent({ ...item, ...patch }, action, why) : item);
    setTasks(nextTasks);
    if (patch.status !== undefined && currentTask.roomId && accommodation?.units.some((unit) => unit.id === currentTask.roomId)) {
      const nextHousekeeping = getRoomHousekeepingStateFromTasks(nextTasks, currentTask.roomId);
      if (nextHousekeeping) {
        updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => unit.id === currentTask.roomId ? { ...unit, housekeeping: nextHousekeeping } : unit) }));
      }
    }
  };
  const createTask = () => {
    if (!canManage) return;
    if (taskType !== "publicArea" && !roomOptions.some(([id]) => id === roomId)) { setNotice(ar ? "اختر وحدة إقامة موجودة من سجل العقار." : "Choose an existing accommodation unit from the property register."); return; }
    const next: HousekeepingTask = {
      id: "HK-26" + String(tasks.length + 6).padStart(3, "0"), ...(taskType === "publicArea" ? { area: roomId || "Public area" } : { roomId }),
      type: taskType, priority, status: assigneeEmployeeId ? "assigned" : "queued", ...(housekeepingStaff.find((employee) => employee.employeeId === assigneeEmployeeId) ? { assignedEmployeeId: assigneeEmployeeId, assignee: housekeepingStaff.find((employee) => employee.employeeId === assigneeEmployeeId)!.name[ar ? "ar" : "en"] } : {}),
      inspectionRequired: taskType !== "publicArea", checklistVersion: "HK-CUSTOM-v1",
      checklist: [{ id: "check-1", label: { ar: "تنفيذ متطلبات المهمة", en: "Complete task requirements" }, required: true, done: false }],
      notes: taskNote, events: [{ id: "E1", at: new Date().toISOString(), actor: "Sample Supervisor", action: "Task created — preview" }],
    };
    const nextTasks = [next, ...tasks];
    setTasks(nextTasks);
    if (next.roomId && accommodation?.units.some((unit) => unit.id === next.roomId)) {
      const nextHousekeeping = getRoomHousekeepingStateFromTasks(nextTasks, next.roomId);
      if (nextHousekeeping) {
        updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => unit.id === next.roomId ? { ...unit, housekeeping: nextHousekeeping } : unit) }));
      }
    }
    setSelectedId(next.id); setShowCreate(false); setTaskNote(""); setNotice(ar ? "تم إنشاء المهمة وتحديث حالة التدبير للوحدة في المعاينة المحلية." : "Task created and the linked unit housekeeping state was updated in local preview.");
  };
  const transition = (to: HousekeepingStatus) => {
    if (!selected || !canTransitionHousekeeping(selected.status, to)) return;
    if (to === "completed" && !canCompleteHousekeepingTask(selected)) { setNotice(ar ? "أكمل عناصر القائمة المطلوبة أولًا." : "Complete all required checklist items first."); return; }
    if (["deferred", "serviceRefused", "recleanRequired"].includes(to) && !reason.trim()) { setNotice(ar ? "السبب مطلوب لهذا الإجراء." : "A reason is required for this action."); return; }
    if (to === "passed" && !canManage) return;
    updateTask(selected.id, { status: to }, "Status changed to " + to, reason.trim() || undefined);
    setReason(""); setNotice(ar ? "تم تحديث حالة المهمة في المعاينة." : "Task status updated in preview.");
  };
  const reportDefect = () => {
    if (!selected || !defectDescription.trim()) { setNotice(ar ? "اكتب وصف الملاحظة أولًا." : "Enter a defect description first."); return; }
    let next: HousekeepingDefect = { id: "DEF-" + String(defects.length + 26002), taskId: selected.id, ...(selected.roomId ? { roomId: selected.roomId } : {}), description: defectDescription.trim(), severity: defectSeverity, status: "reported", owner: defectOwner };
    if (defectOwner === "maintenance") {
      const existing = maintenanceOrders.find((order) => order.originDefectId === next.id);
      const room = accommodation?.units.find((unit) => unit.id === selected.roomId || unit.code === selected.roomId);
      const workOrder = existing ?? createMaintenanceWorkOrderFromHousekeepingDefect({
        defectId: next.id, taskId: selected.id, description: next.description, severity: next.severity,
        ...(room ? { roomId: room.id, roomCode: room.code } : selected.roomId ? { roomCode: selected.roomId } : {}),
        createdAt: new Date().toISOString(),
      });
      if (!existing) setMaintenanceOrders((items) => [workOrder, ...items]);
      if (room && !["closed", "cancelled"].includes(workOrder.status)) {
        updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => unit.id === room.id ? { ...unit, maintenance: getRoomMaintenanceStateAfterWorkOrderChange({ status: "reported", hasOtherOpenOrders: true, currentState: unit.maintenance }) } : unit) }));
      }
      next = { ...next, status: "referred", workOrderId: workOrder.id };
    }
    setDefects((items) => [next, ...items]); setDefectDescription("");
    setNotice(defectOwner === "maintenance"
      ? (ar ? "تم تحويل العيب إلى أمر صيانة مرتبط بالمهمة والغرفة. لم تُغلق مهمة التدبير تلقائيًا." : "Defect referred to a linked maintenance work order. The housekeeping task remains open.")
      : (ar ? "تم تسجيل العيب في قائمة الجهة المسؤولة بالمعاينة." : "Defect recorded in the selected department queue in preview."));
  };
  const selectedRoomTasks = selected?.roomId ? tasks.filter((item) => item.roomId === selected.roomId) : [];
  const roomReady = Boolean(selected?.roomId && selectedRoomTasks.length > 0 && selectedRoomTasks.every((item) => item.status === "passed") && !defects.some((item) => item.roomId === selected.roomId && !isHousekeepingDefectResolved(item, maintenanceOrders)));

  return <div className="space-y-5">
    <PageHeader crumb={ar ? "تشغيل العقار" : "Property operations"} title={ar ? "تشغيل التدبير والفحص" : "Housekeeping & Inspection Operations"} subtitle={ar ? "إسناد المهام وقوائم التنظيف وفحص المشرف وإعادة العمل وبلاغات العيوب." : "Assign cleaning tasks, complete checklists, inspect rooms, request re-cleaning and report defects."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    {!canManage && !currentEmployeeId && <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">{ar ? "اختر حساب موظف نشط من مساحة الموظف لعرض المهام المسندة إليه. لن يتم افتراض هوية موظف تلقائيًا." : "Select an active employee account in the staff workspace to view assigned tasks. No employee identity will be assumed automatically."}</div>}
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "المهام محلية تجريبية ولا توجد صور مرفوعة. تغييرات المهمة تحدّث بُعد التدبير للوحدة المرتبطة؛ إتمام التنظيف وحده لا يجعل الغرفة جاهزة، إذ يلزم اجتياز الفحص وعدم وجود عيب مفتوح أو حظر صيانة." : "Tasks remain local preview records and no photos are uploaded. Task transitions update the linked unit housekeeping dimension; cleaning completion alone does not make a room ready, which still requires a passed inspection and no open defect or maintenance block."}</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={BedDouble} label={ar ? "إجمالي المهام" : "Tasks"} value={employeeTasks.length} /><Metric icon={Sparkles} label={ar ? "قيد التنفيذ" : "In progress"} value={employeeTasks.filter((item) => item.status === "inProgress").length} /><Metric icon={ClipboardCheck} label={ar ? "بانتظار الفحص" : "Awaiting inspection"} value={employeeTasks.filter((item) => item.status === "awaitingInspection").length} /><Metric icon={AlertTriangle} label={ar ? "بلاغات العيوب المفتوحة" : "Open defects"} value={canManage ? getOpenHousekeepingDefectCount(defects, maintenanceOrders) : 0} /></div>
    <Tabs defaultValue="tasks" dir={ar ? "rtl" : "ltr"}>
      <TabsList className="h-auto flex-wrap"><TabsTrigger value="tasks">{ar ? "لوحة المهام" : "Task board"}</TabsTrigger>{canManage && <><TabsTrigger value="workload">{ar ? "توزيع الأحمال" : "Workload"}</TabsTrigger><TabsTrigger value="defects">{ar ? "بلاغات العيوب" : "Defects"}</TabsTrigger></>}</TabsList>
      <TabsContent value="tasks" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="relative min-w-52 flex-1"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={ar ? "بحث بالمهمة أو الغرفة أو المسؤول" : "Search task, room or attendant"} className="ps-9" /></div><Button size="sm" onClick={() => setShowCreate((v) => !v)} disabled={!canManage}><Plus className="me-1 size-4" />{ar ? "مهمة جديدة" : "New task"}</Button></div>
        {showCreate && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-3">{taskType === "publicArea" ? <Field label={ar ? "المنطقة" : "Area"} value={roomId} onChange={setRoomId} /> : <SelectField label={ar ? "وحدة الإقامة" : "Accommodation unit"} value={roomId} onChange={setRoomId} options={roomOptions} />}<SelectField label={ar ? "نوع المهمة" : "Task type"} value={taskType} onChange={(v) => setTaskType(v as HousekeepingTaskType)} options={types.map((v) => [v, typeLabel(v)])} /><SelectField label={ar ? "الأولوية" : "Priority"} value={priority} onChange={(v) => setPriority(v as HousekeepingPriority)} options={priorities.map((v) => [v, v])} /><SelectField label={ar ? "المسؤول" : "Assignee"} value={assigneeEmployeeId} onChange={setAssigneeEmployeeId} options={[["", ar ? "اختر موظفًا" : "Select an employee"], ...housekeepingStaff.map((employee) => [employee.employeeId, employee.name[ar ? "ar" : "en"]])] } /><Field label={ar ? "تعليمات" : "Instructions"} value={taskNote} onChange={setTaskNote} /><div className="flex items-end"><Button size="sm" onClick={createTask}>{ar ? "إنشاء" : "Create"}</Button></div></div>}
        <div className="flex flex-wrap gap-1.5">{(["all", "queued", "assigned", "inProgress", "completed", "awaitingInspection", "recleanRequired", "passed", "deferred", "serviceRefused"] as const).map((v) => <Button key={v} size="sm" variant={filter === v ? "default" : "outline"} onClick={() => setFilter(v)}>{v === "all" ? (ar ? "الكل" : "All") : statusLabel(v)}</Button>)}</div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"><div className="space-y-2">{visible.map((task) => <button key={task.id} type="button" onClick={() => setSelectedId(task.id)} aria-pressed={selectedId === task.id} className={"w-full rounded-lg border p-3 text-start " + (selectedId === task.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{task.id} · {task.roomId ? (ar ? "غرفة " : "Room ") + task.roomId : task.area}</p><p className="mt-1 text-xs text-muted-foreground">{typeLabel(task.type)} · {task.assignee ?? (ar ? "غير مسندة" : "Unassigned")}</p></div><Badge variant="outline">{statusLabel(task.status)}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{ar ? "قائمة الإنجاز" : "Checklist"}: {task.checklist.filter((item) => item.done).length}/{task.checklist.length}</p></button>)}{visible.length === 0 && <div className="rounded-lg border border-dashed p-5 text-center"><p className="text-sm text-muted-foreground">{ar ? "لا توجد مهام تطابق البحث أو الفلتر الحالي." : "No tasks match the current search or filter."}</p><Button className="mt-3" size="sm" variant="outline" onClick={() => { setFilter("all"); setSearch(""); setSelectedId(""); }}>{ar ? "مسح البحث والفلاتر" : "Clear search & filters"}</Button></div>}</div>
          {selected && <div className="space-y-3 rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{selected.id}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.roomId ?? selected.area} · {typeLabel(selected.type)}</p></div><Badge variant="outline">{statusLabel(selected.status)}</Badge></div><div className="space-y-2"><div className="flex items-center justify-between"><h4 className="text-sm font-semibold">{ar ? "قائمة التنفيذ" : "Task checklist"}</h4><span className="text-xs text-muted-foreground">{selected.checklist.filter((item) => item.done).length}/{selected.checklist.length}</span></div>{selected.checklist.map((item) => <label key={item.id} className="flex items-start gap-2 text-sm"><Checkbox checked={item.done} disabled={!canEditHousekeepingChecklist(selected.status)} onCheckedChange={(checked) => updateTask(selected.id, { checklist: selected.checklist.map((entry) => entry.id === item.id ? { ...entry, done: checked === true } : entry) }, "Checklist item updated")} /><span className={item.done ? "text-muted-foreground" : ""}>{text(item.label)}</span></label>)}</div><div className="grid grid-cols-2 gap-2"><Detail label={ar ? "المسؤول" : "Assignee"} value={selected.assignee ?? "—"} /><Detail label={ar ? "نسخة القائمة" : "Checklist version"} value={selected.checklistVersion} /></div>{canManage && <SelectField label={ar ? "إعادة الإسناد" : "Reassign"} value={selected.assignedEmployeeId ?? ""} onChange={(id) => { const employee = housekeepingStaff.find((item) => item.employeeId === id); updateTask(selected.id, { assignedEmployeeId: employee?.employeeId, assignee: employee?.name[ar ? "ar" : "en"], status: employee ? "assigned" : "queued" }, employee ? "Task reassigned to employee " + id : "Task returned to unassigned queue", reason); }} options={[["", ar ? "إرجاع لقائمة الانتظار" : "Return to queue"], ...housekeepingStaff.map((employee) => [employee.employeeId, employee.name[ar ? "ar" : "en"]])]} />}<Field label={ar ? "سبب الإجراء / إعادة الإسناد" : "Action / reassignment reason"} value={reason} onChange={setReason} /><div className="flex flex-wrap gap-2">{canTransitionHousekeeping(selected.status, "inProgress") && <Button size="sm" onClick={() => transition("inProgress")}>{ar ? "بدء المهمة" : "Start task"}</Button>}{canTransitionHousekeeping(selected.status, "completed") && <Button size="sm" onClick={() => transition("completed")} disabled={!canCompleteHousekeepingTask(selected)}>{ar ? "إكمال التنظيف" : "Complete cleaning"}</Button>}{selected.status === "completed" && <Button size="sm" onClick={() => transition("awaitingInspection")}>{ar ? "إرسال للفحص" : "Submit for inspection"}</Button>}{selected.status === "awaitingInspection" && canManage && <><Button size="sm" onClick={() => transition("passed")}>{ar ? "اجتاز الفحص" : "Pass inspection"}</Button><Button size="sm" variant="outline" onClick={() => transition("recleanRequired")}>{ar ? "إعادة تنظيف" : "Re-clean required"}</Button></>}{canManage && canTransitionHousekeeping(selected.status, "deferred") && <Button size="sm" variant="outline" onClick={() => transition("deferred")}>{ar ? "تأجيل" : "Defer"}</Button>}{canManage && canTransitionHousekeeping(selected.status, "serviceRefused") && <Button size="sm" variant="outline" onClick={() => transition("serviceRefused")}>{ar ? "رفض الخدمة" : "Service refused"}</Button>}</div><div className="rounded-lg border p-3"><p className="text-xs font-semibold">{ar ? "جاهزية الغرفة" : "Room readiness"}</p><p className="mt-1 text-sm">{roomReady ? (ar ? "اجتازت الفحص — راجع الصيانة والحجز قبل إتاحتها" : "Passed inspection — verify maintenance and reservation availability before release") : (ar ? "غير معتمدة كجاهزة" : "Not approved as ready")}</p></div><div className="border-t pt-3"><h4 className="text-xs font-semibold">{ar ? "تاريخ المهمة" : "Task history"}</h4>{selected.events.map((event) => <p key={event.id} className="mt-2 rounded bg-muted/40 p-2 text-[11px]">{event.action} · {event.actor}{event.reason ? " · " + event.reason : ""}</p>)}</div></div>}
        </div>
      </TabsContent>
      {canManage && <TabsContent value="workload" className="space-y-2">{workload.map((item) => <div key={item.person} className="flex items-center justify-between rounded-lg border p-3"><div><p className="font-medium">{item.person}</p><p className="text-xs text-muted-foreground">{ar ? "مهام غير منتهية" : "Outstanding tasks"}</p></div><Badge variant="outline">{item.count}</Badge></div>)}</TabsContent>}
      {canManage && <TabsContent value="defects" className="space-y-3"><div className="grid gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-2"><Field label={ar ? "وصف العيب" : "Defect description"} value={defectDescription} onChange={setDefectDescription} /><SelectField label={ar ? "الشدة" : "Severity"} value={defectSeverity} onChange={(v) => setDefectSeverity(v as HousekeepingDefect["severity"])} options={["critical", "high", "moderate", "low", "observation"].map((v) => [v, v])} /><SelectField label={ar ? "الجهة المالكة" : "Owning department"} value={defectOwner} onChange={(v) => setDefectOwner(v as HousekeepingDefect["owner"])} options={["maintenance", "safety", "quality", "housekeeping"].map((v) => [v, v])} /><Button size="sm" onClick={reportDefect} disabled={!selected || !defectDescription.trim()}>{ar ? "تسجيل بلاغ مرتبط بالمهمة" : "Report defect from selected task"}</Button></div>{defects.map((item) => <article key={item.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{item.id} · {item.roomId ?? "—"}</p><Badge variant="outline">{isHousekeepingDefectResolved(item, maintenanceOrders) ? (ar ? "تم الحل" : "Resolved") : item.status}</Badge></div><p className="mt-1 text-sm">{item.description}</p><p className="mt-1 text-xs text-muted-foreground">{item.severity} · {item.owner} · {item.taskId}{item.workOrderId ? " · " + (ar ? "أمر الصيانة" : "Work order") + ": " + item.workOrderId : ""}</p>{item.workOrderId && <Link to="/maintenance" className="mt-2 inline-block text-xs font-medium text-primary underline">{ar ? "فتح أمر الصيانة" : "Open maintenance work order"}</Link>}</article>)}</TabsContent>}
    </Tabs>
    <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>{ar ? "المهام والقوائم والإسناد والفحص وبلاغات العيوب محاكاة محلية. لا يتم تتبع موقع العامل أو رفع صور. لا يجوز للمشرف تحويل اجتياز التنظيف وحده إلى جاهزية بيع دون تحقق الصيانة والإشغال والسياسات." : "Tasks, checklists, assignments, inspections and defect reports are local simulations. No worker location is tracked and no photos are uploaded. Passing housekeeping alone cannot release a room for sale without maintenance, occupancy and policy checks."}</p></section>
  </div>;
}
function Metric({ icon: Icon, label, value }: { icon: typeof BedDouble; label: string; value: number }) {
  return <article className="panel p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p></article>;
}
function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-xs font-medium">{value}</p></div>;
}
