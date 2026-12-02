import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, ClipboardCheck, Search, Sparkles } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { hasOperationalPreview } from "@/services/properties";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { filterHousekeepingTasksForEmployee, type HousekeepingStatus } from "@/services/housekeeping";

export const Route = createFileRoute("/housekeeping")({ head: () => moduleHead("housekeeping"), component: HousekeepingPage });
const statuses: HousekeepingStatus[] = ["queued", "assigned", "inProgress", "completed", "awaitingInspection", "passed", "recleanRequired", "deferred", "serviceRefused"];

function HousekeepingPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess, propertyId } = useWorkspace();
  const { housekeepingTasks } = useRoomOperationsPreview();
  const { staff: staffRegistry, activeEmployeeId } = useStaffWorkPreview();
  const ar = locale === "ar";
  const [filter, setFilter] = useState<"all" | HousekeepingStatus>("all");
  const [query, setQuery] = useState("");
  const manager = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "propertyManager", "housekeepingManager", "housekeepingSupervisor"].includes(previewRole);
  const employeeId = activeEmployeeId || staffRegistry.find((employee) => employee.role === previewRole)?.employeeId || "";
  const visibleTasks = manager ? housekeepingTasks : filterHousekeepingTasksForEmployee(
    housekeepingTasks,
    employeeId,
    (assignee) => staffRegistry.find((employee) => employee.name.en === assignee)?.employeeId,
  );
  const visible = useMemo(() => visibleTasks.filter((task) =>
    (filter === "all" || task.status === filter) &&
    (!query.trim() || [task.id, task.roomId ?? "", task.area ?? "", task.assignee ?? "", task.notes].some((value) => value.toLowerCase().includes(query.toLowerCase())))
  ), [visibleTasks, filter, query]);

  const statusLabel = (status: HousekeepingStatus) => ({
    queued: ar ? "في قائمة الانتظار" : "Queued",
    assigned: ar ? "مسندة" : "Assigned",
    inProgress: ar ? "قيد التنفيذ" : "In progress",
    completed: ar ? "مكتملة" : "Completed",
    awaitingInspection: ar ? "بانتظار الفحص" : "Awaiting inspection",
    passed: ar ? "اجتازت الفحص" : "Passed inspection",
    recleanRequired: ar ? "تحتاج إعادة تنظيف" : "Re-clean required",
    deferred: ar ? "مؤجلة" : "Deferred",
    serviceRefused: ar ? "رفض الخدمة / عدم الإزعاج" : "Service refused / DND",
  })[status];

  if (!canAccess("housekeeping")) return <div className="panel p-6"><PermissionDenied /></div>;
  if (workspace !== "property") return <div className="panel p-6">{ar ? "اختر مساحة الفندق لمراجعة مهام التدبير الفندقي." : "Select the property workspace to review housekeeping tasks."}</div>;
  if (!hasOperationalPreview(propertyId)) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد مهام تدبير تجريبية لهذا العقار" : "No housekeeping sample tasks for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "مهام الفندق التجريبي لا تظهر في سياق عقار آخر." : "Pilot housekeeping tasks are not displayed outside the pilot property context."}</p></div>;

  return <main className="space-y-5">
    <header className="rounded-xl border bg-card p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar ? "تشغيل الغرف" : "Room operations"}</p><h1 className="mt-2 text-2xl font-semibold">{ar ? "التدبير الفندقي" : "Housekeeping"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar ? "متابعة مهام التنظيف والفحص وجاهزية الغرف من نفس سجل التشغيل." : "Track cleaning, inspection and room-readiness work from the shared operations records."}</p></div>
        <span className="rounded-full border border-dashed px-3 py-1.5 text-xs">{ar ? "بيانات معاينة محلية" : "Local preview data"}</span>
      </div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
      <p className="text-sm text-muted-foreground">{ar ? "تفاصيل الإسناد وقوائم التنفيذ والفحص والعيوب." : "Assignments, checklists, inspections and defects."}</p>
      <Link to="/housekeeping-operations" className="text-sm font-medium text-primary hover:underline">{ar ? "فتح تشغيل التدبير" : "Open housekeeping operations"} ↗</Link>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Metric icon={BedDouble} label={ar ? "المهام المعروضة" : "Visible tasks"} value={visibleTasks.length} />
      <Metric icon={Sparkles} label={ar ? "قيد التنفيذ" : "In progress"} value={visibleTasks.filter((task) => task.status === "inProgress").length} />
      <Metric icon={ClipboardCheck} label={ar ? "بانتظار الفحص" : "Awaiting inspection"} value={visibleTasks.filter((task) => task.status === "awaitingInspection").length} />
    </div>
    <section className="rounded-xl border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">{ar ? "لوحة مهام الغرف" : "Room task board"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "أي تغيير هنا يظهر مباشرة في شاشة تشغيل التدبير." : "Changes are shared with the detailed housekeeping operations screen."}</p></div>
        <div className="relative min-w-0 w-full sm:w-64"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "بحث..." : "Search..."} className="w-full rounded-lg border bg-background py-2 ps-9 pe-3 text-sm" /></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setFilter("all")} className={`rounded-lg border px-3 py-1.5 text-xs ${filter === "all" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{ar ? "الكل" : "All"}</button>
        {statuses.map((status) => <button key={status} onClick={() => setFilter(status)} className={`rounded-lg border px-3 py-1.5 text-xs ${filter === status ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{statusLabel(status)}</button>)}
      </div>
      <div className="mt-4 space-y-3">
        {visible.map((task) => <article key={task.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
          <div className="min-w-0"><div className="font-medium">{task.roomId ? (ar ? "غرفة " : "Room ") + task.roomId : task.area} · {task.id}</div><p className="mt-1 break-words text-xs text-muted-foreground">{task.notes || task.checklist.map((item) => item.label[locale]).join(" · ")}</p><p className="mt-2 text-xs">{ar ? "المسؤول: " : "Assigned to: "}{task.assignee ?? (ar ? "غير مسندة" : "Unassigned")}</p></div>
          <div className="flex flex-wrap gap-2"><span className="rounded-full border px-2.5 py-1 text-xs">{task.priority}</span><span className="rounded-full border px-2.5 py-1 text-xs">{statusLabel(task.status)}</span></div>
        </article>)}
        {visible.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{ar ? (manager ? "لا توجد مهام مطابقة." : "لا توجد مهام مسندة إليك حاليًا.") : (manager ? "No matching tasks." : "No tasks are currently assigned to you.")}</p>}
      </div>
    </section>
  </main>;
}

function Metric({ icon: Icon, label, value }: { icon: typeof BedDouble; label: string; value: number }) {
  return <div className="rounded-xl border bg-card p-4"><div className="flex justify-between text-xs text-muted-foreground"><span>{label}</span><Icon className="h-4 w-4" /></div><div className="mt-3 text-2xl font-semibold">{value}</div></div>;
}
