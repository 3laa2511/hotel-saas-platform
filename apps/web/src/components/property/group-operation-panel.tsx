import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const quoteSchema=z.strictObject({groupId:uuid,action:z.enum(["amend","cancel"]),arrival:z.string().nullable(),departure:z.string().nullable(),dropOffer:z.boolean(),currency:z.string().length(3),previousTotalMinor:minor,activeTotalMinor:minor,members:z.array(z.strictObject({reservationId:uuid,roomId:uuid,allocationId:uuid,arrival:z.string(),departure:z.string(),planId:uuid,previousOfferId:uuid.nullable(),offerId:uuid.nullable(),previousTotalMinor:minor,totalMinor:minor})).min(2).max(20)});
type Quote=z.infer<typeof quoteSchema>;
type Draft={quote:Quote;requestId:string;reason:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function GroupOperationPanel({scope,token,ar,groupId,onApplied}:{scope:Scope;token:string;ar:boolean;groupId:string;onApplied:()=>void}){
 const [op,setOp]=useState<"amend"|"cancel">("amend");
 const [draft,setDraft]=useState<Draft|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function call(body:object){
  const response=await fetch("/api/reservation/group-operations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,groupId,...body}),cache:"no-store"});
  if(!response.ok)throw new Error("unavailable");return response.json() as Promise<unknown>;
 }
 async function prepare(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy||draft)return;
  const d=new FormData(e.currentTarget),reason=String(d.get("reason")??"").trim();
  const arrival=op==="amend"?String(d.get("arrival")??""):null,departure=op==="amend"?String(d.get("departure")??""):null,dropOffer=op==="amend"&&d.get("dropOffer")==="on";
  if(!reason||(op==="amend"&&(!arrival||!departure||arrival>=departure)))return;
  setBusy(true);setMessage("");
  try{
   const quote=z.object({quote:quoteSchema}).parse(await call({action:"quote",operation:op,arrival,departure,dropOffer})).quote;
   if(quote.groupId!==groupId||quote.action!==op||quote.arrival!==arrival||quote.departure!==departure||quote.dropOffer!==dropOffer)throw new Error("wrong_quote");
   setDraft({quote,requestId:crypto.randomUUID(),reason});
  }catch{setMessage(ar?"تعذر إعداد العرض. تحقق من التوافر وحالة جميع الحجوزات والأسعار والصلاحيات.":"Unable to prepare quote. Check availability, member status, rates and permissions.");}finally{setBusy(false);}
 }
 async function apply(){
  if(!draft||busy)return;
  setBusy(true);setMessage("");const q=draft.quote;
  try{
   z.object({operationId:uuid}).parse(await call({action:"apply",operation:q.action,arrival:q.arrival,departure:q.departure,dropOffer:q.dropOffer,requestId:draft.requestId,quote:q,reason:draft.reason}));
   setDraft(null);onApplied();
  }catch{setMessage(ar?"لم يتم تأكيد النتيجة. أعد نفس الطلب أو راجع حالة المجموعة قبل محاولة جديدة.":"Outcome not confirmed. Retry the same request or reconcile the group before a new attempt.");}finally{setBusy(false);}
 }
 return <section className="space-y-2 rounded-lg border p-3">
  <h4 className="font-medium">{ar?"تعديل أو إلغاء المجموعة بالكامل":"Amend or cancel the whole group"}</h4>
  {message&&<p role="status" className="text-sm">{message}</p>}
  {!draft?<form className="grid gap-2" onSubmit={prepare}>
   <label className="grid gap-1 text-sm">{ar?"العملية":"Operation"}<select value={op} disabled={busy} onChange={e=>setOp(e.target.value==="cancel"?"cancel":"amend")} className={field}><option value="amend">{ar?"تغيير تواريخ جميع الغرف":"Change all stay dates"}</option><option value="cancel">{ar?"إلغاء جميع الغرف":"Cancel all rooms"}</option></select></label>
   {op==="amend"&&<><label className="grid gap-1 text-sm">{ar?"الوصول الجديد":"New arrival"}<input name="arrival" type="date" required disabled={busy} className={field}/></label><label className="grid gap-1 text-sm">{ar?"المغادرة الجديدة":"New departure"}<input name="departure" type="date" required disabled={busy} className={field}/></label><label className="flex gap-2 text-sm"><input name="dropOffer" type="checkbox" disabled={busy}/>{ar?"إزالة العروض السابقة وإعادة التسعير":"Drop previous promotions and requote"}</label></>}
   <label className="grid gap-1 text-sm">{ar?"سبب العملية":"Reason"}<textarea name="reason" required maxLength={500} disabled={busy} className={field}/></label>
   <button className={button} type="submit" disabled={busy}>{ar?"مراجعة العملية":"Review operation"}</button>
  </form>:<div className="space-y-2 text-sm">
   <p className="font-medium">{ar?"عدد الحجوزات":"Reservations"}: {draft.quote.members.length}</p>
   <p>{ar?"الإجمالي قبل العملية":"Previous total"}: {money(draft.quote.previousTotalMinor,draft.quote.currency,ar)}</p>
   {draft.quote.action==="amend"?<><p>{draft.quote.arrival} — {draft.quote.departure}</p><p>{ar?"الإجمالي الجديد":"New total"}: {money(draft.quote.activeTotalMinor,draft.quote.currency,ar)}</p><p>{ar?"فرق السعر":"Price difference"}: {money(draft.quote.activeTotalMinor-draft.quote.previousTotalMinor,draft.quote.currency,ar)}</p></>:<p className="font-medium">{ar?"سيتم إلغاء الغرف، ولا يعني ذلك إسقاط الرسوم أو رد أي مبلغ؛ يلزم مراجعة مالية.":"Rooms will be cancelled, not automatically credited or refunded; financial review is required."}</p>}
   <p className="text-xs">{ar?"كل الحجوزات تتغير معًا أو لا يتغير أي منها.":"All reservations change together or none do."}</p>
   <button className={button} disabled={busy} onClick={()=>void apply()}>{ar?"تأكيد العملية":"Confirm operation"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);onApplied();}}>{ar?"إغلاق ومراجعة حالة المجموعة":"Close and check group status"}</button>
  </div>}
 </section>;
}
