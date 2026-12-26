import {useState,useEffect,type FormEvent} from "react";
import {z} from "zod";
import { BedDouble, Search, AlertTriangle, RefreshCw, ChevronRight, LayoutGrid, List } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { MESSAGES } from "@/i18n/config";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid();
const state=z.enum(["unknown","dirty","cleaned","ready"]);
const row=z.object({room_id:uuid,room_code:z.string(),inventory_status:z.enum(["active","outOfService","outOfOrder"]),state,version:z.number().int().nonnegative().safe(),changed_at:z.string().nullable(),occupied:z.boolean(),urgent_maintenance:z.boolean().optional(),priority:z.number().int()});
const list=z.object({items:z.array(row).max(200),canEdit:z.boolean(),canInspect:z.boolean(),roomCount:z.number().int().nonnegative()});
type Room=z.infer<typeof row>;type Worklist=z.infer<typeof list>;type Target="dirty"|"cleaned"|"ready";
type Draft={room:Room;target:Target;reason:string;requestId:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
export function HousekeepingReadinessConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [data,setData]=useState<Worklist|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [roomId,setRoomId]=useState<string|null>(null),[query,setQuery]=useState(""),[view,setView]=useState<"grid"|"list">("grid");
 const m=MESSAGES[ar?"ar":"en"].meridian;
 const active=!!data,editing=!!draft||!!roomId,companyId=scope.companyId,propertyId=scope.propertyId;
 useEffect(()=>{if(!active||editing||busy)return;let stopped=false,pending=false;const controller=new AbortController();const timer=window.setInterval(()=>{if(document.visibilityState!=="visible"||pending)return;pending=true;void(async()=>{try{const r=await fetch("/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({companyId,propertyId,action:"list"}),cache:"no-store",signal:controller.signal});if(stopped)return;if(!r.ok){setMessage(ar?"تعذر التحديث التلقائي؛ أعد تحميل القائمة.":"Automatic refresh failed; reload the list.");if(r.status===401||r.status===403)setData(null);return;}const q=list.parse(await r.json());if(!stopped)setData(q);}catch{if(!stopped)setMessage(ar?"تعذر التحديث التلقائي؛ أعد تحميل القائمة.":"Automatic refresh failed; reload the list.");}finally{pending=false;}})();},15000);return()=>{stopped=true;controller.abort();window.clearInterval(timer);};},[active,editing,busy,companyId,propertyId,token,ar]);
 const [filter,setFilter]=useState<"all"|z.infer<typeof state>>("all");
 const labels={unknown:ar?"غير مفحوصة":"Not verified",dirty:ar?"تحتاج تنظيف":"Dirty",cleaned:ar?"تم التنظيف — تنتظر الفحص":"Cleaned — inspection pending",ready:ar?"جاهزة":"Ready"};
 const inventory={active:ar?"متاحة تشغيليًا":"Active",outOfService:ar?"خارج الخدمة":"Out of service",outOfOrder:ar?"خارج التشغيل":"Out of order"};
 async function call(body:object){const r=await fetch("/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"لا توجد صلاحية لهذه العملية.":"Permission required."):(ar?"تعذر تأكيد العملية؛ راجع الحالة الحالية أو أعد نفس الطلب.":"Outcome unconfirmed; review the current state or retry the same request."));}finally{setBusy(false);}}
 async function load(){setData(list.parse(await call({action:"list"})));}
 useEffect(()=>{let live=true;const controller=new AbortController();setData(null);setDraft(null);setRoomId(null);setBusy(true);setMessage("");void fetch("/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({companyId,propertyId,action:"list"}),cache:"no-store",signal:controller.signal}).then(async r=>{if(!r.ok)throw Error("failed");return list.parse(await r.json());}).then(next=>{if(live)setData(next);}).catch(()=>{if(live)setMessage(ar?"تعذر تحميل حالات الغرف.":"Could not load room readiness.");}).finally(()=>{if(live)setBusy(false);});return()=>{live=false;controller.abort();};},[companyId,propertyId,token,ar]);
 function allowed(room:Room):Target[]{if(!data?.canInspect||room.occupied)return [];const result:Target[]=[];if(room.state!=="dirty")result.push("dirty");if(room.state==="cleaned"&&data.canInspect&&room.inventory_status==="active"&&room.urgent_maintenance===false)result.push("ready");return result;}
 function prepare(e:FormEvent<HTMLFormElement>,room:Room){e.preventDefault();if(busy||draft)return;const form=new FormData(e.currentTarget);const target=z.enum(["dirty","cleaned","ready"]).safeParse(form.get("target"));const reason=String(form.get("reason")??"").trim();if(target.success&&allowed(room).includes(target.data)&&reason&&reason.length<=500)setDraft({room,target:target.data,reason,requestId:crypto.randomUUID()});}
 async function record(){if(!draft)return;await run(async()=>{z.object({eventId:uuid}).parse(await call({action:"record",roomId:draft.room.room_id,requestId:draft.requestId,expectedVersion:draft.room.version,target:draft.target,reason:draft.reason}));setDraft(null);setRoomId(null);setMessage(ar?"تم تسجيل حالة الغرفة.":"Room status recorded.");try{await load();}catch{setData(null);setMessage(ar?"تم التسجيل؛ أعد تحميل القائمة.":"Recorded; reload the list.");}});}
 const tones={unknown:"border-s-neutral-status bg-muted/30 text-muted-foreground",dirty:"border-s-warning bg-warning-soft text-warning",cleaned:"border-s-info bg-info-soft text-info",ready:"border-s-success bg-success-soft text-success"};
 const visible=(data?.items??[]).filter(room=>(filter==="all"||room.state===filter)&&room.room_code.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 const selected=data?.items.find(room=>room.room_id===roomId);
 return <section className="space-y-4 rounded-xl border bg-card p-3 sm:p-5">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div className="min-w-0"><h3 className="text-lg font-semibold">{m.roomReadiness}</h3><p className="mt-1 text-xs text-muted-foreground">{ar?"الغرفة غير جاهزة للتسكين حتى يتم تنظيفها وفحصها. المغادرة الفعلية تعيدها تلقائيًا لقائمة التنظيف. تتحدث القائمة كل 15 ثانية عند فتحها.":"Rooms require cleaning and inspection before check-in. Actual checkout automatically marks them dirty. Open list refreshes every 15 seconds."}</p></div>
   <button type="button" className={button+" inline-flex items-center gap-2"} disabled={busy||!!roomId||!!draft} onClick={()=>void run(load)}><RefreshCw className="size-4" aria-hidden="true"/>{ar?"تحميل حالات الغرف":"Load room status"}</button>
  </div>
  {message&&<p role="status" className="rounded-lg border bg-muted/30 p-3 text-sm">{message}</p>}
  {busy&&!data&&<p role="status" className="py-6 text-center text-sm text-muted-foreground">{m.loadingRooms}</p>}
  {data&&<>
   <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
    {(Object.keys(labels) as (keyof typeof labels)[]).map(key=><button key={key} type="button" onClick={()=>setFilter(current=>current===key?"all":key)} aria-pressed={filter===key} className={"min-w-0 rounded-xl border border-s-4 p-3 text-start "+tones[key]+(filter===key?" ring-2 ring-ring":"")}><span className="block text-xs font-medium">{labels[key]}</span><span className="mt-1 block text-2xl font-bold tabular-nums">{data.items.filter(room=>room.state===key).length}</span></button>)}
   </div>
   <div className="flex flex-wrap items-center gap-2 border-y py-3">
    <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/><input aria-label={m.roomSearch} placeholder={m.roomSearch} className="h-10 w-full rounded-md border bg-background ps-9 pe-3 text-sm" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <select aria-label={ar?"تصفية الحالة":"Filter status"} className="h-10 max-w-full rounded-md border bg-background px-3 text-sm" value={filter} onChange={e=>{const value=z.enum(["all","unknown","dirty","cleaned","ready"]).safeParse(e.target.value);if(value.success)setFilter(value.data);}}><option value="all">{ar?"الكل":"All"}</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
    <div role="group" aria-label={m.roomBoardView} className="flex gap-1 rounded-lg border p-1">{(["grid","list"] as const).map(v=><button key={v} type="button" aria-label={v==="grid"?m.gridView:m.listView} aria-pressed={view===v} className={"rounded-md p-2 "+(view===v?"bg-primary text-primary-foreground":"hover:bg-muted")} onClick={()=>setView(v)}>{v==="grid"?<LayoutGrid className="size-4" aria-hidden="true"/>:<List className="size-4" aria-hidden="true"/>}</button>)}</div>
   </div>
   <p className="text-xs text-muted-foreground">{ar?"عدد الغرف في القائمة":"Rooms shown"}: {visible.length}/{data.roomCount}{!data.canInspect?" · "+(ar?"عرض فقط":"Read only"):""}</p>
   <div className={view==="grid"?"grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4":"grid gap-2"}>
    {visible.map(room=><button key={room.room_id} type="button" onClick={()=>setRoomId(room.room_id)} className={"min-w-0 rounded-xl border border-s-4 bg-card p-4 text-start transition-colors hover:bg-muted/40 "+tones[room.state].split(" ")[0]}><div className="flex items-center justify-between gap-2"><span className="text-xl font-bold tabular-nums"><bdi>{room.room_code}</bdi></span><BedDouble className="size-5 text-muted-foreground" aria-hidden="true"/></div><div className="mt-3 flex flex-wrap gap-1"><span className={"rounded-md px-2 py-1 text-xs font-semibold "+tones[room.state]}>{labels[room.state]}</span><span className="rounded-md bg-muted px-2 py-1 text-xs">{inventory[room.inventory_status]}</span></div><p className="mt-2 text-xs text-muted-foreground">{room.occupied?(ar?"مشغولة فعليًا":"Physically occupied"):(ar?"غير مشغولة فعليًا":"Not physically occupied")}</p>{room.urgent_maintenance&&<p className="mt-2 flex items-center gap-1 text-xs font-medium text-destructive"><AlertTriangle className="size-4 shrink-0" aria-hidden="true"/>{ar?"عطل عاجل مفتوح — لا يمكن اعتماد الجاهزية":"Open urgent maintenance — readiness approval blocked"}</p>}<span className="mt-3 flex items-center justify-between border-t pt-2 text-xs font-medium text-primary">{m.roomDetails}<ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true"/></span></button>)}
    {!visible.length&&<p className="col-span-full rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{m.noMatchingRooms}</p>}
   </div>
  </>}
  <Sheet open={!!selected||!!draft} onOpenChange={open=>{if(!open&&!busy&&!draft)setRoomId(null);}}>
   {(selected||draft)&&<SheetContent side={ar?"left":"right"} className="w-full max-w-full overflow-y-auto sm:max-w-md">
    <SheetTitle>{m.roomDetails} · <bdi>{draft?.room.room_code??selected?.room_code}</bdi></SheetTitle>
    <SheetDescription>{m.roomUpdate}</SheetDescription>
    {message&&<p role="status" className="mt-3 rounded-lg border p-3 text-sm">{message}</p>}
    {selected&&<div className="mt-4 space-y-2 rounded-xl border bg-card p-4 text-sm">
     <p className="font-semibold">{labels[selected.state]} · {inventory[selected.inventory_status]}</p>
     <p>{selected.occupied?(ar?"مشغولة فعليًا":"Physically occupied"):(ar?"غير مشغولة فعليًا":"Not physically occupied")}</p>
     {selected.changed_at&&<p className="text-xs text-muted-foreground">{m.lastUpdated}: <bdi>{selected.changed_at}</bdi></p>}
     {selected.urgent_maintenance&&<p className="text-sm font-medium text-destructive">{ar?"عطل عاجل مفتوح — لا يمكن اعتماد الجاهزية":"Open urgent maintenance — readiness approval blocked"}</p>}
    </div>}
    {selected&&!draft&&allowed(selected).length>0&&<form key={selected.room_id} className="mt-5 grid gap-3 text-sm" onSubmit={e=>prepare(e,selected)}><label className="grid gap-1">{ar?"الحالة الجديدة":"New status"}<select name="target" required defaultValue="" disabled={busy} className="rounded-md border bg-background p-2"><option value="" disabled>{ar?"اختر الحالة":"Choose status"}</option>{allowed(selected).map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label><label className="grid gap-1">{ar?"سبب التحديث أو نتيجة الفحص":"Update reason or inspection result"}<textarea name="reason" required maxLength={500} disabled={busy} className="rounded-md border bg-background p-2"/></label><button type="submit" className={button+" bg-primary text-primary-foreground"} disabled={busy}>{ar?"مراجعة التحديث":"Review update"}</button></form>}
    {draft&&<div className="mt-5 space-y-3 rounded-lg border p-3 text-sm"><p className="font-semibold">{ar?"غرفة":"Room"} {draft.room.room_code}: {labels[draft.room.state]} → {labels[draft.target]}</p><p className="break-words">{draft.reason}</p><div className="flex flex-wrap gap-2"><button className={button+" bg-primary text-primary-foreground"} disabled={busy} onClick={()=>void record()}>{ar?"تأكيد الحالة":"Confirm status"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setRoomId(null);setData(null);}}>{ar?"إغلاق ومراجعة القائمة":"Close and review"}</button></div></div>}
    {!draft&&<button type="button" className={button+" mt-4 w-full"} disabled={busy} onClick={()=>setRoomId(null)}>{m.closeRoomDetails}</button>}
   </SheetContent>}
  </Sheet>
 </section>;
}
