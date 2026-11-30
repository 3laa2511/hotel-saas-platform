import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Clock3, Search, Wrench } from "lucide-react";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
export const Route = createFileRoute("/maintenance")({head:()=>moduleHead("maintenance"),component:MaintenancePage});
const workOrders=[
 {id:"WO-1038",asset:"Room 207 · HVAC",issue:"Air conditioning not cooling",priority:"Urgent",status:"Assigned",owner:"Mahmoud",age:"18 min"},
 {id:"WO-1039",asset:"Floor 2 · Plumbing",issue:"Water pressure inspection",priority:"Normal",status:"Open",owner:"Unassigned",age:"42 min"},
 {id:"WO-1040",asset:"Kitchen · Cold room",issue:"Temperature sensor alert",priority:"High",status:"In progress",owner:"Hany",age:"1 hr"},
 {id:"WO-1041",asset:"Lobby · Lighting",issue:"Replace damaged fixture",priority:"Low",status:"Waiting parts",owner:"Karim",age:"Yesterday"},
];
function MaintenancePage(){
 const {locale}=usePreferences();const {workspace,canAccess}=useWorkspace();const ar=locale==="ar";const [q,setQ]=useState("");
 const list=workOrders.filter(w=>(w.id+w.asset+w.issue+w.owner).toLowerCase().includes(q.toLowerCase()));
 if(!canAccess("maintenance"))return <div className="panel p-6"><PermissionDenied/></div>;
 if(workspace!=="property")return <div className="panel p-6">{ar?"اختر مساحة الفندق لمراجعة الصيانة.":"Select the property workspace to review maintenance."}</div>;
 return <main className="space-y-5"><header className="rounded-xl border bg-card p-5 md:p-7"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar?"الأصول والمرافق":"Assets & facilities"}</p><h1 className="mt-2 text-2xl font-semibold">{ar?"الصيانة وأوامر العمل":"Maintenance & work orders"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar?"متابعة البلاغات والأولويات والإسناد وحالة الإصلاح.":"Track reported issues, priorities, assignments and repair status."}</p></div><span className="h-fit rounded-full border border-dashed px-3 py-1.5 text-xs">{ar?"بيانات تجريبية":"Sample data"}</span></div></header>
 <div className="grid gap-3 sm:grid-cols-3"><Metric label={ar?"بلاغات مفتوحة":"Open work orders"} value="12"/><Metric label={ar?"أولوية عاجلة":"Urgent priority"} value="2"/><Metric label={ar?"بانتظار قطع غيار":"Waiting for parts"} value="3"/></div>
 <section className="rounded-xl border bg-card p-4 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar?"سجل أوامر العمل":"Work order register"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar?"لا يتم التحكم في أنظمة المبنى أو معدات السلامة من هذه الشاشة.":"This screen does not control building systems or safety equipment."}</p></div><div className="relative"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder={ar?"ابحث في البلاغات":"Search work orders"} className="w-56 rounded-lg border bg-background py-2 ps-9 pe-3 text-sm"/></div></div>
 <div className="mt-4 space-y-3">{list.map(w=><article key={w.id} className="grid gap-3 rounded-lg border p-4 md:grid-cols-[1fr_auto] md:items-center"><div><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{w.id} · {w.asset}</span><span className="rounded-full border px-2 py-0.5 text-xs">{w.priority}</span></div><p className="mt-1 text-sm text-muted-foreground">{w.issue}</p><p className="mt-2 text-xs text-muted-foreground">{ar?"المسؤول":"Assigned"}: {w.owner} · {w.age}</p></div><div className="flex items-center gap-2 text-sm"><Wrench className="h-4 w-4 text-muted-foreground"/><span>{w.status}</span></div></article>)}</div></section>
 </main>
}
function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border bg-card p-4"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-3 text-2xl font-semibold">{value}</div></div>}
