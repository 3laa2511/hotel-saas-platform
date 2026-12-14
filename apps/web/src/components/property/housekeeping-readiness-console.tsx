import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid();
const state=z.enum(["unknown","dirty","cleaned","ready"]);
const row=z.object({room_id:uuid,room_code:z.string(),inventory_status:z.enum(["active","outOfService","outOfOrder"]),state,version:z.number().int().nonnegative().safe(),changed_at:z.string().nullable(),occupied:z.boolean(),priority:z.number().int()});
const list=z.object({items:z.array(row).max(200),canEdit:z.boolean(),canInspect:z.boolean(),roomCount:z.number().int().nonnegative()});
type Room=z.infer<typeof row>;type Worklist=z.infer<typeof list>;type Target="dirty"|"cleaned"|"ready";
type Draft={room:Room;target:Target;reason:string;requestId:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
export function HousekeepingReadinessConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [data,setData]=useState<Worklist|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [filter,setFilter]=useState<"all"|z.infer<typeof state>>("all");
 const labels={unknown:ar?"غير مفحوصة":"Not verified",dirty:ar?"تحتاج تنظيف":"Dirty",cleaned:ar?"تم التنظيف — تنتظر الفحص":"Cleaned — inspection pending",ready:ar?"جاهزة":"Ready"};
 const inventory={active:ar?"متاحة تشغيليًا":"Active",outOfService:ar?"خارج الخدمة":"Out of service",outOfOrder:ar?"خارج التشغيل":"Out of order"};
 async function call(body:object){const r=await fetch("/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"لا توجد صلاحية لهذه العملية.":"Permission required."):(ar?"تعذر تأكيد العملية؛ راجع الحالة الحالية أو أعد نفس الطلب.":"Outcome unconfirmed; review the current state or retry the same request."));}finally{setBusy(false);}}
 async function load(){setData(list.parse(await call({action:"list"})));}
 function allowed(room:Room):Target[]{if(!data?.canEdit||room.occupied)return [];const result:Target[]=[];if(room.state==="unknown"||room.state==="dirty")result.push("cleaned");if(room.state!=="dirty")result.push("dirty");if(room.state==="cleaned"&&data.canInspect&&room.inventory_status==="active")result.push("ready");return result;}
 function prepare(e:FormEvent<HTMLFormElement>,room:Room){e.preventDefault();if(busy||draft)return;const form=new FormData(e.currentTarget);const target=z.enum(["dirty","cleaned","ready"]).safeParse(form.get("target"));const reason=String(form.get("reason")??"").trim();if(target.success&&allowed(room).includes(target.data)&&reason&&reason.length<=500)setDraft({room,target:target.data,reason,requestId:crypto.randomUUID()});}
 async function record(){if(!draft)return;await run(async()=>{z.object({eventId:uuid}).parse(await call({action:"record",roomId:draft.room.room_id,requestId:draft.requestId,expectedVersion:draft.room.version,target:draft.target,reason:draft.reason}));setDraft(null);setMessage(ar?"تم تسجيل حالة الغرفة.":"Room status recorded.");try{await load();}catch{setData(null);setMessage(ar?"تم التسجيل؛ أعد تحميل القائمة.":"Recorded; reload the list.");}});}
 return <section className="space-y-3 rounded-xl border bg-card p-4">
 <h3 className="font-semibold">{ar?"الإشراف الداخلي — جاهزية الغرف":"Housekeeping — room readiness"}</h3>
 <p className="text-xs text-muted-foreground">{ar?"الغرفة غير جاهزة للتسكين حتى يتم تنظيفها وفحصها. المغادرة الفعلية تعيدها تلقائيًا لقائمة التنظيف.":"Rooms require cleaning and inspection before check-in. Actual checkout automatically marks them dirty."}</p>
 {message&&<p role="status" className="text-sm">{message}</p>}
 <button className={button} disabled={busy||!!draft} onClick={()=>void run(load)}>{ar?"تحميل حالات الغرف":"Load room status"}</button>
 {data&&<><p className="text-sm">{ar?"عدد الغرف في القائمة":"Rooms shown"}: {data.items.length}/{data.roomCount}{!data.canEdit?" · "+(ar?"عرض فقط":"Read only"):""}</p>
 <label className="grid gap-1 text-sm">{ar?"تصفية الحالة":"Filter status"}<select className="rounded-md border bg-background p-2" value={filter} disabled={busy||!!draft} onChange={e=>{const value=z.enum(["all","unknown","dirty","cleaned","ready"]).safeParse(e.target.value);if(value.success)setFilter(value.data);}}><option value="all">{ar?"الكل":"All"}</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 {data.items.filter(x=>filter==="all"||x.state===filter).map(room=><article key={room.room_id} className="space-y-2 rounded-lg border p-3 text-sm"><p className="font-medium">{ar?"غرفة":"Room"} {room.room_code}</p><p>{labels[room.state]} · {inventory[room.inventory_status]}</p><p>{room.occupied?(ar?"مشغولة فعليًا":"Physically occupied"):(ar?"غير مشغولة فعليًا":"Not physically occupied")}</p>
 {allowed(room).length>0&&<form className="grid gap-2" onSubmit={e=>prepare(e,room)}><label className="grid gap-1">{ar?"الحالة الجديدة":"New status"}<select name="target" required defaultValue="" disabled={busy||!!draft} className="rounded-md border bg-background p-2"><option value="" disabled>{ar?"اختر الحالة":"Choose status"}</option>{allowed(room).map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label><label className="grid gap-1">{ar?"سبب التحديث أو نتيجة الفحص":"Update reason or inspection result"}<textarea name="reason" required maxLength={500} disabled={busy||!!draft} className="rounded-md border bg-background p-2"/></label><button type="submit" className={button} disabled={busy||!!draft}>{ar?"مراجعة التحديث":"Review update"}</button></form>}
 </article>)}</>}
 {draft&&<div className="space-y-2 rounded-lg border p-3 text-sm"><p className="font-semibold">{ar?"غرفة":"Room"} {draft.room.room_code}: {labels[draft.room.state]} → {labels[draft.target]}</p><p>{draft.reason}</p><button className={button} disabled={busy} onClick={()=>void record()}>{ar?"تأكيد الحالة":"Confirm status"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setData(null);}}>{ar?"إغلاق ومراجعة القائمة":"Close and review"}</button></div>}
 </section>;
}
