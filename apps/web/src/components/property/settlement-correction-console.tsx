import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid();
const entry=z.object({id:uuid,kind:z.enum(["receipt","refund"]),amount_minor:z.number().int().positive().safe(),currency:z.string().length(3),recorded_at:z.string(),external_reference:z.string(),reversed:z.boolean()});
const correction=z.object({id:uuid,original_entry_id:uuid,status:z.enum(["pending","approved","rejected"]),reason:z.string(),decision_reason:z.string().nullable(),created_at:z.string(),reversal_entry_id:uuid.nullable(),can_decide:z.boolean()});
const register=z.object({reservationId:uuid,entries:z.array(entry).max(100),requests:z.array(correction).max(100)});
type Register=z.infer<typeof register>;
type Draft={action:"request";reservationId:string;entryId:string;requestId:string;reason:string}|{action:"decide";correctionId:string;decision:"approved"|"rejected";reason:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function SettlementCorrectionConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [reservationId,setReservationId]=useState(""),[data,setData]=useState<Register|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function call(body:object){const r=await fetch("/api/reservation/settlement-corrections",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"يلزم مدير مالي مستقل ومصرح له.":"Independent authorized finance director required."):(ar?"تعذر تأكيد العملية. راجع السجل والمطابقة أو أعد نفس الطلب.":"Outcome unconfirmed. Check records and reconciliation or retry the same request."));}finally{setBusy(false);}}
 async function load(id:string){setData(null);const r=z.object({register}).parse(await call({action:"list",reservationId:id})).register;if(r.reservationId!==id)throw Error("mismatch");setData(r);}
 function reason(e:FormEvent<HTMLFormElement>){return String(new FormData(e.currentTarget).get("reason")??"").trim();}
 async function confirm(){if(!draft||!data)return;const id=data.reservationId;await run(async()=>{z.object({correctionId:uuid}).parse(await call(draft));setDraft(null);setMessage(ar?"تم تسجيل القرار أو الطلب.":"Request or decision recorded.");try{await load(id);}catch{setMessage(ar?"تم التسجيل؛ أعد تحميل السجل.":"Recorded; reload the register.");}});}
 const statusLabels={pending:ar?"قيد المراجعة":"Pending",approved:ar?"معتمد":"Approved",rejected:ar?"مرفوض":"Rejected"};
 return <section className="space-y-3 rounded-xl border bg-card p-4">
  <h3 className="font-semibold">{ar?"تصحيح العمليات المالية الفردية":"Individual settlement corrections"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"لتصحيح تسجيل خاطئ فقط، لا لتحويل أو رد أموال. يلزم اعتماد مدير مالي غير مقدم الطلب وغير مسجل العملية الأصلية. الحالات الجماعية أو المعقدة تتطلب مراجعة خاصة.":"For recording errors only, not money movement. Approval requires a finance director distinct from the requester and original recorder. Group and complex cases require separate review."}</p>
  {message&&<p role="status" className="text-sm">{message}</p>}
  <form className="grid gap-2" onSubmit={e=>{e.preventDefault();const id=uuid.safeParse(reservationId.trim());if(id.success&&!draft)void run(()=>load(id.data));}}>
   <label className="grid gap-1 text-sm">{ar?"معرف الحجز":"Reservation ID"}<input required maxLength={36} value={reservationId} disabled={busy||!!draft} onChange={e=>{setReservationId(e.target.value);setData(null);}} className={field}/></label>
   <button type="submit" className={button} disabled={busy||!!draft}>{ar?"تحميل سجل التصحيحات":"Load correction register"}</button>
  </form>
  {data&&<div className="space-y-3 text-sm">
   {data.entries.length===0&&<p>{ar?"لا توجد عمليات فردية قابلة للعرض.":"No standalone entries available."}</p>}
   {data.entries.map(x=><article key={x.id} className="space-y-2 rounded-md border p-3">
    <p>{x.kind==="receipt"?(ar?"تحصيل":"Receipt"):(ar?"استرداد":"Refund")} · {money(x.amount_minor,x.currency,ar)}</p><p className="break-all">{x.external_reference}</p>
    {x.reversed?<p>{ar?"تم عكس التسجيل":"Record reversed"}</p>:!data.requests.some(r=>r.original_entry_id===x.id&&r.status!=="rejected")&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();const why=reason(e);if(why&&!busy&&!draft)setDraft({action:"request",reservationId:data.reservationId,entryId:x.id,requestId:crypto.randomUUID(),reason:why});}}>
     <label className="grid gap-1">{ar?"سبب الخطأ":"Recording error reason"}<textarea name="reason" required maxLength={500} disabled={busy||!!draft} className={field}/></label><button className={button} type="submit" disabled={busy||!!draft}>{ar?"مراجعة طلب التصحيح":"Review correction request"}</button>
    </form>}
   </article>)}
   <h4 className="font-medium">{ar?"طلبات التصحيح":"Correction requests"}</h4>
   {data.requests.map(r=><article key={r.id} className="space-y-2 rounded-md border p-3"><p className="font-medium">{statusLabels[r.status]}</p><p className="break-all">{r.original_entry_id}</p><p>{r.reason}</p>{r.decision_reason&&<p>{r.decision_reason}</p>}
    {r.can_decide&&r.status==="pending"&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();const why=reason(e),decision=new FormData(e.currentTarget).get("decision");if(why&&!busy&&!draft&&(decision==="approved"||decision==="rejected"))setDraft({action:"decide",correctionId:r.id,decision,reason:why});}}>
     <label className="grid gap-1">{ar?"القرار":"Decision"}<select name="decision" defaultValue="rejected" className={field} disabled={busy||!!draft}><option value="rejected">{ar?"رفض":"Reject"}</option><option value="approved">{ar?"اعتماد القيد العكسي":"Approve reversal"}</option></select></label>
     <label className="grid gap-1">{ar?"سبب القرار بعد مراجعة الإثبات":"Decision reason after evidence review"}<textarea name="reason" required maxLength={500} disabled={busy||!!draft} className={field}/></label><button className={button} type="submit" disabled={busy||!!draft}>{ar?"مراجعة القرار":"Review decision"}</button>
    </form>}
   </article>)}
  </div>}
  {draft&&<div className="space-y-2 rounded-md border p-3 text-sm"><p>{draft.action==="request"?(ar?"إرسال طلب التصحيح دون تغيير الرصيد":"Submit request without changing balance"):statusLabels[draft.decision]}</p><p>{draft.reason}</p><p>{ar?"لا يتم نقل الأموال. السجل الأصلي سيظل محفوظًا.":"No funds move. The original record remains preserved."}</p><button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد":"Confirm"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setData(null);}}>{ar?"إغلاق ومراجعة السجل":"Close and reconcile"}</button></div>}
 </section>;
}
