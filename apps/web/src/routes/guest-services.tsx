import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BellRing, ConciergeBell, MessageCircle, Search } from "lucide-react";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
export const Route=createFileRoute("/guest-services")({head:()=>moduleHead("guestServices"),component:GuestServicesPage});
const requests=[
 {id:"GR-501",guest:"Mariam Hassan",room:"108",kind:"Extra towels",channel:"Guest portal",priority:"Normal",status:"New",time:"09:42"},
 {id:"GR-502",guest:"Ahmed Mahmoud",room:"204",kind:"Airport transfer inquiry",channel:"Front desk",priority:"High",status:"Assigned",time:"10:05"},
 {id:"GR-503",guest:"Omar Ali",room:"315",kind:"Room service follow-up",channel:"Phone",priority:"Normal",status:"In progress",time:"10:18"},
 {id:"GR-504",guest:"Guest · 101",room:"101",kind:"Late checkout request",channel:"Guest portal",priority:"Normal",status:"Awaiting approval",time:"10:31"},
];
function GuestServicesPage(){
 const {locale}=usePreferences();const {workspace,canAccess}=useWorkspace();const ar=locale==="ar";const [q,setQ]=useState("");const [channel,setChannel]=useState("All");
 const visible=useMemo(()=>requests.filter(r=>(channel==="All"||r.channel===channel)&&(r.id+r.guest+r.room+r.kind).toLowerCase().includes(q.toLowerCase())),[q,channel]);
 if(!canAccess("guestServices"))return <div className="panel p-6"><PermissionDenied/></div>;
 if(workspace!=="property")return <div className="panel p-6">{ar?"اختر مساحة الفندق لمراجعة طلبات النزلاء.":"Select the property workspace to review guest requests."}</div>;
 return <main className="space-y-5"><header className="rounded-xl border bg-card p-5 md:p-7"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar?"تجربة النزيل":"Guest experience"}</p><h1 className="mt-2 text-2xl font-semibold">{ar?"خدمات وطلبات النزلاء":"Guest services & requests"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar?"استقبال الطلبات من القنوات المختلفة ومتابعة الإسناد والاستجابة.":"Collect requests from multiple channels and monitor ownership and response."}</p></div><span className="h-fit rounded-full border border-dashed px-3 py-1.5 text-xs">{ar?"بيانات تجريبية":"Sample data"}</span></div></header>
 <div className="grid gap-3 sm:grid-cols-3"><Metric icon={BellRing} label={ar?"طلبات جديدة":"New requests"} value="5"/><Metric icon={MessageCircle} label={ar?"قيد المتابعة":"In progress"} value="8"/><Metric icon={ConciergeBell} label={ar?"بانتظار موافقة":"Awaiting approval"} value="2"/></div>
 <section className="rounded-xl border bg-card p-4 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar?"صندوق طلبات النزلاء":"Guest request inbox"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar?"عرض تجريبي؛ لا يتم إرسال رسائل أو تغيير حالة الطلب فعليًا.":"Preview only; no messages are sent and request states are not changed."}</p></div><div className="relative"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder={ar?"بحث...":"Search..."} className="w-52 rounded-lg border bg-background py-2 ps-9 pe-3 text-sm"/></div></div>
 <div className="mt-4 flex flex-wrap gap-2">{["All","Guest portal","Front desk","Phone"].map(c=><button key={c} onClick={()=>setChannel(c)} className={`rounded-lg border px-3 py-1.5 text-xs ${channel===c?"bg-primary text-primary-foreground":"hover:bg-muted"}`}>{ar?channelLabel(c):c}</button>)}</div>
 <div className="mt-4 space-y-3">{visible.map(r=><article key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><div><div className="font-medium">{r.kind}</div><p className="mt-1 text-xs text-muted-foreground">{r.id} · {r.guest} · {ar?"غرفة":"Room"} {r.room} · {r.channel} · {r.time}</p></div><div className="flex gap-2"><span className="rounded-full border px-2.5 py-1 text-xs">{r.priority}</span><span className="rounded-full border px-2.5 py-1 text-xs">{r.status}</span></div></article>)}</div></section></main>
}
function channelLabel(channel:string){const labels:Record<string,string>={All:"الكل","Guest portal":"بوابة النزيل","Front desk":"الاستقبال",Phone:"الهاتف"};return labels[channel]??channel}
function Metric({icon:Icon,label,value}:{icon:typeof BellRing;label:string;value:string}){return <div className="rounded-xl border bg-card p-4"><div className="flex justify-between text-xs text-muted-foreground"><span>{label}</span><Icon className="h-4 w-4"/></div><div className="mt-3 text-2xl font-semibold">{value}</div></div>}
