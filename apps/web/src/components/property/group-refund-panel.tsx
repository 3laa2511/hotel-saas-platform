import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const schema=z.object({groupId:uuid,receiptId:uuid,currency:z.string().length(3),method:z.enum(["cash","bankTransfer","externalCard"]),originalMinor:minor,previousRefundsMinor:minor,refundableMinor:minor.nullable(),reviewRequired:z.boolean(),members:z.array(z.object({reservationId:uuid,originalMinor:minor,refundableMinor:minor})).min(1).max(20)});
type Quote=z.infer<typeof schema>;
type Draft={action:"record";requestId:string;amountMinor:number;expectedRefundableMinor:number;reference:string;reason:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function GroupRefundPanel({scope,token,ar,groupId,receiptId,onRecorded}:{scope:Scope;token:string;ar:boolean;groupId:string;receiptId:string;onRecorded:()=>void}){
 const [quote,setQuote]=useState<Quote|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function call(body:object){
  const r=await fetch("/api/reservation/group-refunds",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,groupId,receiptId,...body}),cache:"no-store"});
  if(!r.ok)throw Error("unavailable");return r.json() as Promise<unknown>;
 }
 async function load(){
  if(busy||draft)return;setBusy(true);setMessage("");setQuote(null);
  try{const q=z.object({quote:schema}).parse(await call({action:"quote"})).quote;if(q.groupId!==groupId||q.receiptId!==receiptId)throw Error("mismatch");setQuote(q);}
  catch{setMessage(ar?"تعذر تحميل المبلغ المتاح للاسترداد.":"Unable to load refundable amount.");}finally{setBusy(false);}
 }
 function prepare(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!quote||quote.reviewRequired||quote.refundableMinor===null||busy||draft)return;
  const d=new FormData(e.currentTarget),raw=String(d.get("amount")??""),amount=Number(raw),reference=String(d.get("reference")??"").trim(),reason=String(d.get("reason")??"").trim();
  if(!/^\d{1,12}$/.test(raw)||!Number.isSafeInteger(amount)||amount<=0||amount>quote.refundableMinor||! /^[A-Za-z0-9_.:-]{1,120}$/.test(reference)||!reason||reason.length>500){setMessage(ar?"راجع المبلغ والمرجع والسبب.":"Check amount, reference and reason.");return;}
  setMessage("");setDraft({action:"record",requestId:crypto.randomUUID(),amountMinor:amount,expectedRefundableMinor:quote.refundableMinor,reference,reason});
 }
 async function confirm(){
  if(!draft||busy)return;setBusy(true);setMessage("");
  try{z.object({refundId:uuid}).parse(await call(draft));setDraft(null);setQuote(null);setMessage(ar?"تم تسجيل الاسترداد.":"Refund recorded.");onRecorded();}
  catch{setMessage(ar?"تعذر تأكيد النتيجة. أعد نفس الطلب أو راجع الكشف قبل تسجيل مرجع جديد.":"Outcome unconfirmed. Retry the same request or reconcile before a new reference.");}finally{setBusy(false);}
 }
 let remaining=draft?.amountMinor??0;
 const preview=quote?.members.map(m=>{const amount=Math.min(remaining,m.refundableMinor);remaining-=amount;return{id:m.reservationId,amount};}).filter(m=>m.amount>0)??[];
 return <div className="space-y-2 rounded-md border p-2 text-sm">
  <button className={button} disabled={busy||!!draft} onClick={()=>void load()}>{ar?"مراجعة استرداد هذا الإيصال":"Review refund for this receipt"}</button>
  {message&&<p role="status">{message}</p>}
  {quote&&<>
   <p>{ar?"الإيصال الأصلي":"Original receipt"}: {money(quote.originalMinor,quote.currency,ar)}</p>
   <p>{ar?"استردادات جماعية سابقة":"Prior linked group refunds"}: {money(quote.previousRefundsMinor,quote.currency,ar)}</p>
   <p>{ar?"الحد المتاح للاسترداد":"Refundable limit"}: {quote.reviewRequired||quote.refundableMinor===null?(ar?"يلزم مراجعة مالية":"Financial review required"):money(quote.refundableMinor,quote.currency,ar)}</p>
   <p className="text-xs text-muted-foreground">{ar?"الحد محافظ بسبب الاستردادات السابقة، ولا يمثل أمر تحويل أموال.":"Conservative limit accounting for prior refunds; not a money transfer instruction."}</p>
   {!quote.reviewRequired&&(quote.refundableMinor??0)>0&&!draft&&<form onSubmit={prepare} className="grid gap-2">
    <label className="grid gap-1">{ar?"المبلغ بأصغر وحدة للعملة":"Amount in minor currency units"}<input name="amount" inputMode="numeric" required maxLength={12} className={field}/></label>
    <label className="grid gap-1">{ar?"مرجع الاسترداد الخارجي الجديد":"New external refund reference"}<input name="reference" required maxLength={120} className={field}/></label>
    <label className="grid gap-1">{ar?"السبب":"Reason"}<textarea name="reason" required maxLength={500} className={field}/></label>
    <button className={button} type="submit" disabled={busy}>{ar?"مراجعة التسجيل":"Review recording"}</button>
   </form>}
   {draft&&<div className="space-y-2"><p>{money(draft.amountMinor,quote.currency,ar)} · {draft.reference}</p><p>{ar?"التوزيع المتوقع (يعاد التحقق في الخادم)":"Expected allocation (server rechecks)"}</p>{preview.map(m=><p key={m.id} className="break-all">{m.id}: {money(m.amount,quote.currency,ar)}</p>)}<p>{ar?"أكد أن رد المبلغ تم فعليًا خارج النظام بنفس وسيلة الدفع الأصلية.":"Confirm the refund already occurred externally using the original payment method."}</p><button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد تسجيل الاسترداد":"Confirm refund recording"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setQuote(null);}}>{ar?"إغلاق ومراجعة الكشف":"Close and reconcile"}</button></div>}
  </>}
 </div>;
}
