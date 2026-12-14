import {useState,type FormEvent} from "react";
import {z} from "zod";
import {GroupDocumentsPanel} from "./group-documents-panel";
import {GroupRefundPanel} from "./group-refund-panel";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const statement=z.object({groupId:uuid,currency:z.string().length(3),accountId:uuid.nullable(),contractedTotalMinor:minor,recordedNetMinor:minor,dueMinor:minor.nullable(),creditMinor:minor.nullable(),reviewRequired:z.boolean(),members:z.array(z.object({reservationId:uuid,summary:z.object({totalMinor:minor,recordedNetMinor:minor,dueMinor:minor.nullable(),creditMinor:minor.nullable()})})),receipts:z.array(z.object({id:uuid,amount_minor:minor,recorded_at:z.string(),method:z.string()}))});
type Statement=z.infer<typeof statement>;
type Draft={action:"receipt";groupId:string;requestId:string;amountMinor:number;expectedDueMinor:number;currency:string;method:"cash"|"bankTransfer"|"externalCard";reference:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function GroupBillingConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [id,setId]=useState(""),[data,setData]=useState<Statement|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function call(body:object){
  const r=await fetch("/api/reservation/group-billing",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});
  if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;
 }
 async function load(groupId:string){setData(null);const s=z.object({statement}).parse(await call({action:"statement",groupId})).statement;if(s.groupId!==groupId)throw Error("mismatch");setData(s);}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"صلاحية المدير المالي مطلوبة.":"Finance director permission required."):(ar?"تعذر تأكيد العملية. أعد نفس الطلب أو راجع السجل قبل تسجيل مرجع جديد.":"Outcome unconfirmed. Retry the same request or reconcile before recording a new reference."));}finally{setBusy(false);}}
 function prepare(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!data||draft||busy||data.reviewRequired||data.dueMinor===null)return;
  const d=new FormData(e.currentTarget),raw=String(d.get("amount")??""),amount=Number(raw),method=d.get("method"),reference=String(d.get("reference")??"").trim();
  if(!/^\d{1,12}$/.test(raw)||!Number.isSafeInteger(amount)||amount<=0||amount>data.dueMinor||! /^(cash|bankTransfer|externalCard)$/.test(String(method))||! /^[A-Za-z0-9_.:-]{1,120}$/.test(reference)){setMessage(ar?"راجع المبلغ والمرجع.":"Check amount and reference.");return;}
  if(method!=="cash"&&method!=="bankTransfer"&&method!=="externalCard")return;
  setDraft({action:"receipt",groupId:data.groupId,requestId:crypto.randomUUID(),amountMinor:amount,expectedDueMinor:data.dueMinor,currency:data.currency,method,reference});
 }
 async function confirm(){if(!draft)return;await run(async()=>{z.object({receiptId:uuid}).parse(await call(draft));const groupId=draft.groupId;setDraft(null);setMessage(ar?"تم تسجيل التحصيل وتوزيعه.":"Receipt recorded and allocated.");try{await load(groupId);}catch{setMessage(ar?"تم التسجيل؛ أعد تحميل الكشف.":"Recorded; reload statement.");}});}
 let remaining=draft?.amountMinor??0;
 const preview=data?.members.map(m=>{const amount=Math.min(remaining,m.summary.dueMinor??0);remaining-=amount;return {id:m.reservationId,amount};}).filter(m=>m.amount>0)??[];
 return <section className="space-y-3 rounded-xl border bg-card p-4">
  <h3 className="font-semibold">{ar?"كشف المجموعة والتحصيل الجماعي":"Group statement and receipts"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"كشف تشغيلي وليس فاتورة ضريبية. يسجل تحصيلًا خارجيًا تمت عمليته بالفعل، ولا ينقل أموالًا.":"Operational statement, not a tax invoice. Records completed external receipts; does not move money."}</p>
  {message&&<p role="status" className="text-sm">{message}</p>}
  <form className="grid gap-2" onSubmit={e=>{e.preventDefault();const g=uuid.safeParse(id.trim());if(g.success)void run(()=>load(g.data));else setMessage(ar?"معرف المجموعة غير صحيح.":"Invalid group ID.");}}>
   <label className="grid gap-1 text-sm">{ar?"معرف المجموعة":"Group ID"}<input value={id} onChange={e=>{setId(e.target.value);setData(null);}} required disabled={busy||!!draft} maxLength={36} className={field}/></label><button className={button} disabled={busy||!!draft} type="submit">{ar?"عرض كشف المجموعة":"Load statement"}</button>
  </form>
  {data&&<div className="space-y-2 text-sm">
   <p>{ar?"إجمالي الالتزامات المسجلة":"Contracted total"}: {money(data.contractedTotalMinor,data.currency,ar)}</p><p>{ar?"صافي المدفوع":"Recorded net receipts"}: {money(data.recordedNetMinor,data.currency,ar)}</p>
   {data.reviewRequired?<p>{ar?"يلزم مراجعة مالية أو اعتماد جهة الدفع قبل التحصيل.":"Financial review or payer approval required before collection."}</p>:<><p className="font-medium">{ar?"المستحق":"Due"}: {money(data.dueMinor??0,data.currency,ar)}</p><p>{ar?"الرصيد الزائد":"Excess credit"}: {money(data.creditMinor??0,data.currency,ar)}</p></>}
   {data.members.map(m=><article key={m.reservationId} className="rounded-md border p-2"><p className="break-all">{m.reservationId}</p><p>{ar?"صافي المدفوع":"Net paid"}: {money(m.summary.recordedNetMinor,data.currency,ar)}</p><p>{ar?"المستحق":"Due"}: {m.summary.dueMinor===null?"—":money(m.summary.dueMinor,data.currency,ar)}</p></article>)}
   {!data.reviewRequired&&(data.dueMinor??0)>0&&!draft&&<form onSubmit={prepare} className="grid gap-2 rounded-md border p-3">
    <label className="grid gap-1">{ar?"المبلغ بأصغر وحدة للعملة (100 هللة = ريال)":"Amount in minor units (100 halalas = SAR 1)"}<input name="amount" inputMode="numeric" required maxLength={12} className={field}/></label>
    <label className="grid gap-1">{ar?"الطريقة":"Method"}<select name="method" className={field}><option value="cash">{ar?"نقدًا":"Cash"}</option><option value="bankTransfer">{ar?"تحويل بنكي":"Bank transfer"}</option><option value="externalCard">{ar?"بطاقة خارجية":"External card"}</option></select></label>
    <label className="grid gap-1">{ar?"مرجع الإيصال (بدون بيانات البطاقة)":"Receipt reference (no card details)"}<input name="reference" required maxLength={120} className={field}/></label><button type="submit" className={button} disabled={busy}>{ar?"مراجعة التحصيل":"Review receipt"}</button>
   </form>}
   {draft&&<div className="space-y-2 rounded-md border p-3"><p>{money(draft.amountMinor,draft.currency,ar)} · {draft.reference}</p><p>{ar?"التوزيع المتوقع حسب المستحقات الحالية؛ يعاد الحساب في الخادم.":"Expected allocation from current balances; recalculated on the server."}</p>{preview.map(m=><p key={m.id} className="break-all">{m.id}: {money(m.amount,draft.currency,ar)}</p>)}<p>{ar?"أكد أن التحصيل تم بالفعل خارج النظام.":"Confirm payment already occurred externally."}</p><button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد التسجيل":"Confirm recording"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setData(null);}}>{ar?"إغلاق ومراجعة الكشف":"Close and reconcile"}</button></div>}
   <GroupDocumentsPanel key={data.groupId} scope={scope} token={token} ar={ar} groupId={data.groupId}/>
   <h4 className="font-medium">{ar?"آخر إيصالات المجموعة":"Recent group receipts"}</h4>{data.receipts.map(r=><div key={r.id} className="space-y-2 border-t pt-2"><p>{money(r.amount_minor,data.currency,ar)} · {new Date(r.recorded_at).toLocaleString(ar?"ar":"en")}</p><GroupRefundPanel scope={scope} token={token} ar={ar} groupId={data.groupId} receiptId={r.id} onRecorded={()=>{void run(()=>load(data.groupId));}}/></div>)}
  </div>}
 </section>;
}
