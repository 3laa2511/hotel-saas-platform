import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, ClipboardCheck, Search, Sparkles } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { hasOperationalPreview } from "@/fixtures/properties";

export const Route = createFileRoute("/housekeeping")({ head: () => moduleHead("housekeeping"), component: HousekeepingPage });
const tasks = [
  { room: "101", type: "Departure clean", assignee: "Salma", priority: "High", status: "In progress", detail: "Guest checked out · inspect bathroom and linens" },
  { room: "108", type: "Stayover service", assignee: "Mona", priority: "Normal", status: "Assigned", detail: "Refresh towels and amenities" },
  { room: "204", type: "Arrival preparation", assignee: "Nour", priority: "High", status: "Ready for inspection", detail: "VIP arrival · verify room setup" },
  { room: "315", type: "Deep clean", assignee: "Unassigned", priority: "Normal", status: "Unassigned", detail: "Scheduled deep cleaning" },
];
function HousekeepingPage() {
  const { locale } = usePreferences(); const { workspace, canAccess, propertyId } = useWorkspace(); const ar = locale === "ar";
  const [filter, setFilter] = useState("All"); const [query, setQuery] = useState("");
  const visible = useMemo(() => tasks.filter(t => (filter === "All" || t.status === filter) && (t.room + t.type + t.assignee).toLowerCase().includes(query.toLowerCase())), [filter, query]);
  if (!canAccess("housekeeping")) return <div className="panel p-6"><PermissionDenied /></div>;
  if (workspace !== "property") return <div className="panel p-6">{ar ? "اختر مساحة الفندق لمراجعة مهام التدبير الفندقي." : "Select the property workspace to review housekeeping tasks."}</div>;
  if (!hasOperationalPreview(propertyId)) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد مهام تدبير تجريبية لهذا العقار" : "No housekeeping sample tasks for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "مهام الفندق التجريبي لا تظهر في سياق عقار آخر." : "Pilot housekeeping tasks are not displayed outside the pilot property context."}</p></div>;
  return <main className="space-y-5">
    <header className="rounded-xl border bg-card p-5 md:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar ? "تشغيل الغرف" : "Room operations"}</p><h1 className="mt-2 text-2xl font-semibold">{ar ? "التدبير الفندقي" : "Housekeeping"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar ? "توزيع مهام التنظيف والفحص ومتابعة جاهزية الغرف." : "Assign cleaning and inspection work and monitor room readiness."}</p></div><span className="rounded-full border border-dashed px-3 py-1.5 text-xs">{ar ? "بيانات تجريبية" : "Sample data"}</span></div></header>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm text-muted-foreground">{ar ? "افتح لوحة التنفيذ والفحص والإسناد التفصيلية." : "Open the detailed task, assignment and inspection workspace."}</p><Link to="/housekeeping-operations" className="text-sm font-medium text-primary hover:underline">{ar ? "فتح تشغيل التدبير" : "Open housekeeping operations"} ↗</Link></div>
    <div className="grid gap-3 sm:grid-cols-3"><Metric icon={BedDouble} label={ar ? "مهام اليوم" : "Today's tasks"} value="24" /><Metric icon={Sparkles} label={ar ? "قيد التنفيذ" : "In progress"} value="7" /><Metric icon={ClipboardCheck} label={ar ? "بانتظار الفحص" : "Awaiting inspection"} value="4" /></div>
    <section className="rounded-xl border bg-card p-4 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar ? "لوحة مهام الغرف" : "Room task board"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "المهام المعروضة لا تؤثر على حالة الغرفة الفعلية." : "Displayed tasks do not change actual room status."}</p></div><div className="relative"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={ar ? "بحث..." : "Search..."} className="w-48 rounded-lg border bg-background py-2 ps-9 pe-3 text-sm"/></div></div>
    <div className="mt-4 flex flex-wrap gap-2">{["All","Assigned","In progress","Ready for inspection","Unassigned"].map(s=><button key={s} onClick={()=>setFilter(s)} className={`rounded-lg border px-3 py-1.5 text-xs ${filter===s?"bg-primary text-primary-foreground":"hover:bg-muted"}`}>{ar ? statusLabel(s) : s}</button>)}</div>
    <div className="mt-4 space-y-3">{visible.map(t=><article key={t.room} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><div><div className="font-medium">{ar ? "غرفة" : "Room"} {t.room} · {t.type}</div><p className="mt-1 text-xs text-muted-foreground">{t.detail}</p><p className="mt-2 text-xs">{ar ? "المسؤول: " : "Assigned to: "}{t.assignee}</p></div><div className="flex gap-2"><span className="rounded-full border px-2.5 py-1 text-xs">{t.priority}</span><span className="rounded-full border px-2.5 py-1 text-xs">{t.status}</span></div></article>)}{visible.length===0&&<p className="p-6 text-center text-sm text-muted-foreground">{ar?"لا توجد مهام مطابقة":"No matching tasks"}</p>}</div></section>
  </main>;
}
function statusLabel(status:string){const labels:Record<string,string>={All:"الكل",Assigned:"مسندة","In progress":"قيد التنفيذ","Ready for inspection":"جاهزة للفحص",Unassigned:"غير مسندة"};return labels[status]??status}
function Metric({icon:Icon,label,value}:{icon:typeof BedDouble;label:string;value:string}){return <div className="rounded-xl border bg-card p-4"><div className="flex justify-between text-xs text-muted-foreground"><span>{label}</span><Icon className="h-4 w-4"/></div><div className="mt-3 text-2xl font-semibold">{value}</div></div>}
