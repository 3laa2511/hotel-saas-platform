import {useState,type FormEvent} from "react";
import {z} from "zod";
import {GroupOperationPanel} from "./group-operation-panel";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const optionSchema=z.object({room_id:uuid,room_code:z.string(),capacity:z.number().int(),plan_id:uuid,plan_name:z.string(),currency:z.string().length(3),total_minor:minor});
const listSchema=z.object({group_id:uuid,group_name:z.string(),channel:z.string(),currency:z.string().length(3),initial_total_minor:minor,active_total_minor:minor,member_count:z.number().int(),active_count:z.number().int(),created_at:z.string()});
const detailSchema=z.object({id:uuid,name:z.string(),channel:z.string(),currency:z.string().length(3),initialTotalMinor:minor,activeTotalMinor:minor,members:z.array(z.object({reservationId:uuid,roomId:uuid,status:z.string(),arrival:z.string(),departure:z.string(),totalMinor:minor}))});
type Option=z.infer<typeof optionSchema>;
type Item=z.infer<typeof listSchema>;
type Detail=z.infer<typeof detailSchema>;
type Search={arrival:string;departure:string;adults:number;children:number};
type Choice={option:Option;guestName:string;email:string;phone:string};
type Draft=Search&{action:"create";requestId:string;name:string;channel:"direct"|"corporate"|"travelAgent";lines:{roomId:string;planId:string;adults:number;children:number;guestName:string;email:string|null;phone:string|null;expectedTotal:number}[];expectedTotal:number};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
async function call(scope:Scope,token:string,action:object){
 const r=await fetch("/api/reservation/groups",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...action}),cache:"no-store"});
 if(!r.ok)throw new Error(r.status===403||r.status===401?"denied":"failed");
 return r.json() as Promise<unknown>;
}
export function StaffGroupConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState<"idle"|"failed"|"denied"|"invalid"|"created">("idle");
 const [search,setSearch]=useState<Search|null>(null);
 const [options,setOptions]=useState<Option[]>([]);
 const [choices,setChoices]=useState<Choice[]>([]);
 const [draft,setDraft]=useState<Draft|null>(null);
 const [items,setItems]=useState<Item[]|null>(null);
 const [detail,setDetail]=useState<Detail|null>(null);
 const [createdId,setCreatedId]=useState<string|null>(null);
 const total=choices.reduce((sum,x)=>sum+x.option.total_minor,0);
 const currency=choices[0]?.option.currency;
 async function run(fn:()=>Promise<void>){
  if(busy)return;
  setBusy(true);setMessage("idle");
  try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?"denied":"failed");}finally{setBusy(false);}
 }
 async function find(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy||draft)return;
  const d=new FormData(event.currentTarget);
  const input={arrival:String(d.get("arrival")),departure:String(d.get("departure")),adults:Number(d.get("adults")),children:Number(d.get("children"))};
  if(input.arrival>=input.departure||input.adults+input.children>30){setMessage("invalid");return;}
  setChoices([]);setOptions([]);setSearch(null);
  await run(async()=>{const r=z.object({items:z.array(optionSchema).max(100)}).parse(await call(scope,token,{action:"options",...input}));setOptions(r.items);setSearch(input);});
 }
 function toggle(o:Option){
  if(draft||busy)return;
  setChoices(old=>old.some(x=>x.option.room_id===o.room_id)?old.filter(x=>x.option.room_id!==o.room_id):old.length>=20?old:[...old,{option:o,guestName:"",email:"",phone:""}]);
 }
 function edit(id:string,key:"guestName"|"email"|"phone",value:string){
  setChoices(old=>old.map(x=>x.option.room_id===id?{...x,[key]:value}:x));
 }
 function prepare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!search||draft||busy)return;
  const d=new FormData(event.currentTarget),name=String(d.get("name")??"").trim(),channel=d.get("channel");
  if(!name||choices.length<2||choices.length>20||(channel!=="direct"&&channel!=="corporate"&&channel!=="travelAgent")||choices.some(x=>!x.guestName.trim()||(!x.email.trim()&&!x.phone.trim())||x.option.currency!==currency)){setMessage("invalid");return;}
  const next:Draft={...search,action:"create",requestId:crypto.randomUUID(),name,channel,lines:choices.map(x=>({roomId:x.option.room_id,planId:x.option.plan_id,adults:search.adults,children:search.children,guestName:x.guestName.trim(),email:x.email.trim()||null,phone:x.phone.trim()||null,expectedTotal:x.option.total_minor})),expectedTotal:total};
  if(new TextEncoder().encode(JSON.stringify({...scope,...next})).length>16384){setMessage("invalid");return;}
  setDraft(next);setMessage("idle");
 }
 async function list(){await run(async()=>{setItems(null);setItems(z.object({items:z.array(listSchema).max(50)}).parse(await call(scope,token,{action:"list"})).items);});}
 async function read(id:string){await run(async()=>{setDetail(null);setDetail(z.object({group:detailSchema}).parse(await call(scope,token,{action:"read",groupId:id})).group);});}
 async function create(){
  if(!draft)return;
  await run(async()=>{
   // The API accepts occupancy only on individual room lines.
   const {adults:_,children:__,...body}=draft;
   const result=z.object({groupId:uuid}).parse(await call(scope,token,body));
   setCreatedId(result.groupId);setDraft(null);setSearch(null);setOptions([]);setChoices([]);setItems(null);setDetail(null);setMessage("created");
  });
 }
 const messages={idle:"",failed:ar?"تعذر تأكيد العملية. أعد محاولة نفس الطلب أو راجع السجل قبل إنشاء طلب جديد.":"Outcome not confirmed. Retry the same request or check the register before creating another.",denied:ar?"لا توجد صلاحية لإدارة الحجوزات في هذا الفندق.":"Booking permission is required for this property.",invalid:ar?"راجع التواريخ والغرف وبيانات النزلاء وحجم الطلب.":"Check dates, rooms, guest contacts and request size.",created:ar?"تم إنشاء المجموعة بالكامل.":"Group created successfully."};
 return <section className="space-y-3 rounded-xl border bg-card p-4">
  <h3 className="font-semibold">{ar?"الحجوزات الجماعية — البيانات الفعلية":"Group bookings — live data"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"من غرفتين إلى 20 غرفة. المسودة في هذه الصفحة فقط؛ التوافر والسعر يعاد التحقق منهما عند التأكيد.":"Two to twenty rooms. Draft stays on this page; availability and prices are rechecked on confirmation."}</p>
  {message!=="idle"&&<p role="status" className="text-sm">{messages[message]}</p>}
  <form onSubmit={find} className="grid gap-2 sm:grid-cols-2">
   <label className="grid gap-1 text-sm">{ar?"الوصول":"Arrival"}<input name="arrival" type="date" required disabled={busy||!!draft} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"المغادرة":"Departure"}<input name="departure" type="date" required disabled={busy||!!draft} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"بالغون لكل غرفة":"Adults per room"}<input name="adults" type="number" min="1" max="30" defaultValue="2" required disabled={busy||!!draft} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"أطفال لكل غرفة":"Children per room"}<input name="children" type="number" min="0" max="29" defaultValue="0" required disabled={busy||!!draft} className={field}/></label>
   <button type="submit" className={button+" sm:col-span-2"} disabled={busy||!!draft}>{ar?"البحث عن الغرف والأسعار":"Search rooms and prices"}</button>
  </form>
  {search&&<><p className="text-sm">{search.arrival} — {search.departure} · {ar?"عدد خيارات الأسعار":"Rate options"}: {options.length}</p>
   {options.length===0&&<p className="text-sm">{ar?"لا توجد خيارات متاحة.":"No available options."}</p>}
   <div className="max-h-72 space-y-1 overflow-auto">{options.map(o=>{
    const chosen=choices.find(x=>x.option.room_id===o.room_id);
    const checked=chosen?.option.plan_id===o.plan_id;
    return <label key={o.room_id+":"+o.plan_id} className="flex items-center gap-2 rounded-md border p-2 text-sm"><input type="checkbox" checked={checked} disabled={busy||!!draft||!!(chosen&&!checked)||(!chosen&&choices.length>=20)} onChange={()=>toggle(o)}/><span>{o.room_code} — {o.plan_name} · {money(o.total_minor,o.currency,ar)}</span></label>;
   })}</div>
   <p className="text-sm font-medium">{ar?"الغرف المختارة":"Selected rooms"}: {choices.length}/20 {currency&&" · "+money(total,currency,ar)}</p>
   {choices.length>0&&!draft&&<form onSubmit={prepare} className="space-y-3">
    <label className="grid gap-1 text-sm">{ar?"اسم المجموعة":"Group name"}<input name="name" maxLength={160} required className={field}/></label>
    <label className="grid gap-1 text-sm">{ar?"مصدر الحجز":"Booking source"}<select name="channel" className={field}><option value="direct">{ar?"مباشر":"Direct"}</option><option value="corporate">{ar?"شركة":"Corporate"}</option><option value="travelAgent">{ar?"وكيل سفر":"Travel agent"}</option></select></label>
    {choices.map(x=><div key={x.option.room_id} className="grid gap-2 rounded-lg border p-3"><p className="font-medium text-sm">{x.option.room_code} — {x.option.plan_name}</p>
     <label className="grid gap-1 text-sm">{ar?"اسم النزيل":"Guest name"}<input required maxLength={160} value={x.guestName} onChange={e=>edit(x.option.room_id,"guestName",e.target.value)} className={field}/></label>
     <label className="grid gap-1 text-sm">{ar?"البريد":"Email"}<input type="email" maxLength={254} value={x.email} onChange={e=>edit(x.option.room_id,"email",e.target.value)} className={field}/></label>
     <label className="grid gap-1 text-sm">{ar?"الهاتف (بريد أو هاتف مطلوب)":"Phone (email or phone required)"}<input maxLength={64} value={x.phone} onChange={e=>edit(x.option.room_id,"phone",e.target.value)} className={field}/></label>
    </div>)}
    <button type="submit" className={button} disabled={busy||choices.length<2}>{ar?"مراجعة المجموعة":"Review group"}</button>
   </form>}
  </>}
  {draft&&<div className="space-y-2 rounded-lg border p-3"><p className="font-medium">{draft.name} · {draft.lines.length} {ar?"غرفة":"rooms"}</p><p>{draft.arrival} — {draft.departure}</p><p>{currency&&money(draft.expectedTotal,currency,ar)}</p><p className="text-xs">{ar?"سيتم تأكيد كل الغرف أو رفض المجموعة بالكامل. لا يتم تحصيل أي مبلغ.":"All rooms are confirmed together or the whole group is rejected. No funds are collected."}</p><button className={button} disabled={busy} onClick={()=>void create()}>{ar?"تأكيد الحجز الجماعي":"Confirm group booking"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setChoices([]);setSearch(null);setOptions([]);}}>{ar?"إغلاق ومراجعة السجل":"Close and check register"}</button></div>}
  {createdId&&<p className="break-all text-sm">{ar?"معرف المجموعة الجديدة":"New group ID"}: {createdId} <button className={button} disabled={busy} onClick={()=>void read(createdId)}>{ar?"عرض":"View"}</button></p>}
  <button className={button} disabled={busy} onClick={()=>void list()}>{ar?"تحميل سجل المجموعات":"Load group register"}</button>
  {items?.length===0&&<p className="text-sm">{ar?"لا توجد مجموعات.":"No groups."}</p>}
  {items?.map(x=><article key={x.group_id} className="space-y-1 rounded-lg border p-3"><p className="font-medium">{x.group_name}</p><p className="text-sm">{x.active_count}/{x.member_count} · {money(x.active_total_minor,x.currency,ar)}</p><button className={button} disabled={busy} onClick={()=>void read(x.group_id)}>{ar?"عرض تفاصيل المجموعة":"View group details"}</button></article>)}
  {detail&&<div className="space-y-2 rounded-lg border p-3"><p className="font-semibold">{detail.name}</p><p className="text-sm">{ar?"الإجمالي النشط":"Active total"}: {money(detail.activeTotalMinor,detail.currency,ar)}</p>{detail.members.every(m=>m.status==="confirmed")&&<GroupOperationPanel key={detail.id+":"+detail.members.map(m=>m.reservationId+":"+m.arrival+":"+m.departure).join(",")} scope={scope} token={token} ar={ar} groupId={detail.id} onApplied={()=>{setItems(null);void read(detail.id);}}/>}{detail.members.map(m=><div key={m.reservationId} className="border-t pt-2 text-sm"><p className="break-all">{m.reservationId}</p><p>{m.arrival} — {m.departure} · {m.status}</p><p>{money(m.totalMinor,detail.currency,ar)}</p></div>)}</div>}
 </section>;
}
