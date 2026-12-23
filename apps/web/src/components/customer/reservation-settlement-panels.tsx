import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const minor=z.number().int().nonnegative().safe();
const summarySchema=z.object({currency:z.string().regex(/^[A-Z]{3}$/),totalMinor:minor,roomBaseMinor:minor.optional(),extrasMinor:minor.optional(),recordedReceiptsMinor:minor,recordedRefundsMinor:minor,recordedNetMinor:minor,dueMinor:minor.nullable(),creditMinor:minor.nullable(),reviewRequired:z.boolean()});
type Summary=z.infer<typeof summarySchema>;
const row=z.object({reservation_id:z.string().uuid(),arrival:z.string(),departure:z.string(),status:z.string(),summary:summarySchema});
type Row=z.infer<typeof row>;
type Draft={action:"record";reservationId:string;requestId:string;kind:"receipt"|"refund";amountMinor:number;currency:string;method:"cash"|"bankTransfer"|"externalCard";reference:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function currencyFormat(currency:string,ar:boolean){return new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});}
function money(n:number,currency:string,ar:boolean){const f=currencyFormat(currency,ar);return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
function parseMinor(value:string,currency:string){
 const digits=currencyFormat(currency,false).resolvedOptions().maximumFractionDigits??2;
 if(!/^\d{1,11}(\.\d{1,3})?$/.test(value))return null;
 const [whole,fraction=""]=value.split(".");
 if(fraction.length>digits)return null;
 const n=Number(whole)*10**digits+Number(fraction.padEnd(digits,"0"));
 return Number.isSafeInteger(n)&&n>0&&n<=28000000000?n:null;
}
async function call(scope:Scope,token:string,action:Record<string,string|number>){
 const r=await fetch("/api/reservation/settlements",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...action}),cache:"no-store"});
 if(!r.ok)throw new Error(r.status===403?"forbidden":"failed");
 return r.json() as Promise<unknown>;
}
function Amounts({summary:s,ar}:{summary:Summary;ar:boolean}){
 return <div className="grid gap-1 text-sm">
  <p>{ar?"إجمالي الحجز والخدمات الإضافية":"Booking total including extras"}: {money(s.totalMinor,s.currency,ar)}</p>
  {s.extrasMinor!==undefined&&s.extrasMinor>0&&<p>{ar?"الخدمات الإضافية":"Extras"}: {money(s.extrasMinor,s.currency,ar)}</p>}
  <p>{ar?"المدفوعات المسجلة":"Recorded receipts"}: {money(s.recordedReceiptsMinor,s.currency,ar)}</p>
  <p>{ar?"الاستردادات المسجلة":"Recorded refunds"}: {money(s.recordedRefundsMinor,s.currency,ar)}</p>
  <p>{ar?"صافي المدفوع":"Recorded net"}: {money(s.recordedNetMinor,s.currency,ar)}</p>
  {s.reviewRequired?<p className="font-medium">{ar?"الحجز يحتاج مراجعة مالية خاصة.":"Booking requires financial review."}</p>:<>
   {s.dueMinor!==null&&<p className="font-medium">{ar?"المبلغ المستحق":"Outstanding balance"}: {money(s.dueMinor,s.currency,ar)}</p>}
   {s.creditMinor!==null&&<p className="font-medium">{ar?"الرصيد الزائد المسجل":"Recorded excess credit"}: {money(s.creditMinor,s.currency,ar)}</p>}
  </>}
  <p className="text-xs text-muted-foreground">{ar?"الأرقام من العمليات المسجلة فقط، ولا تؤكد رصيد البنك أو استحقاق رد تلقائي.":"Recorded transactions only; not proof of bank balance or an automatic refund."}</p>
 </div>;
}
export function CustomerSettlementSummary({scope,token,ar,reservationId}:{scope:Scope;token:string;ar:boolean;reservationId:string}){
 const [summary,setSummary]=useState<Summary|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 async function load(){
  if(busy)return;
  setBusy(true);setError(false);setSummary(null);
  try{setSummary(z.object({summary:summarySchema}).parse(await call(scope,token,{action:"summary",reservationId})).summary);}catch{setError(true);}finally{setBusy(false);}
 }
 return <div className="space-y-2"><button className={button} disabled={busy} onClick={()=>void load()}>{summary?(ar?"تحديث الرصيد":"Refresh balance"):(ar?"عرض المدفوعات والرصيد":"View payments and balance")}</button>{error&&<p role="status" className="text-xs">{ar?"تعذر تحميل الرصيد.":"Unable to load balance."}</p>}{summary&&<Amounts summary={summary} ar={ar}/>}<StatementView scope={scope} token={token} reservationId={reservationId} ar={ar}/></div>;
}
export function StaffSettlementConsole({scope,token,ar,focusId,receiptsOnly=false}:{focusId?:string|undefined;receiptsOnly?:boolean;scope:Scope;token:string;ar:boolean}){
 const [items,setItems]=useState<Row[]|null>(null);
 const [selected,setSelected]=useState<Row|null>(null);
 const [draft,setDraft]=useState<Draft|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState<"idle"|"failed"|"denied"|"saved"|"invalid">("idle");
 async function load(){
  setItems(null);setSelected(null);
  const result=z.object({items:z.array(row).max(100)}).parse(await call(scope,token,{action:"worklist"}));setItems(result.items.filter(item=>!focusId||item.reservation_id===focusId));
 }
 async function refresh(){if(busy||draft)return;setBusy(true);setMessage("idle");try{await load();}catch(e){setMessage(e instanceof Error&&e.message==="forbidden"?"denied":"failed");}finally{setBusy(false);}}
 function prepare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!selected||busy||draft)return;
  const d=new FormData(event.currentTarget),s=selected.summary;
  const kind=d.get("kind"),method=d.get("method"),amount=parseMinor(String(d.get("amount")??""),s.currency),reference=String(d.get("reference")??"").trim();
  if((kind!=="receipt"&&kind!=="refund")||(method!=="cash"&&method!=="bankTransfer"&&method!=="externalCard")||amount===null||amount>(kind==="receipt"?s.dueMinor??0:s.creditMinor??0)||! /^[A-Za-z0-9_.:-]{1,120}$/.test(reference)){setMessage("invalid");return;}
  setMessage("idle");setDraft({action:"record",reservationId:selected.reservation_id,requestId:crypto.randomUUID(),kind,amountMinor:amount,currency:s.currency,method,reference});
 }
 async function record(){
  if(!draft||busy)return;
  setBusy(true);setMessage("idle");
  try{z.object({entryId:z.string().uuid()}).parse(await call(scope,token,draft));setDraft(null);setMessage("saved");try{await load();}catch{setItems(null);setSelected(null);}}
  catch(e){setMessage(e instanceof Error&&e.message==="forbidden"?"denied":"failed");}
  finally{setBusy(false);}
 }
 const messages={idle:"",failed:ar?"تعذر تأكيد العملية. لا تسجلها مجددًا برقم مرجع جديد؛ أعد محاولة نفس الطلب أو راجع السجل.":"Outcome not confirmed. Retry the same request or reconcile before using a new reference.",denied:ar?"هذه الوظيفة للمدير المالي المصرح له فقط.":"Authorized finance directors only.",saved:ar?"تم تسجيل العملية الخارجية.":"External transaction recorded.",invalid:ar?"راجع المبلغ والعملة والمرجع والرصيد المتاح.":"Check amount, currency, reference and available balance."};
 return <section className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{ar?"التسويات المالية للحجوزات":"Reservation settlements"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"تسجيل تحصيل أو استرداد تم بالفعل خارج النظام، وليس تنفيذ دفع جديد.":"Record a completed external receipt or refund; this does not move funds."}</p>
  {message!=="idle"&&<p role="status" className="text-sm">{messages[message]}</p>}
  <button className={button} disabled={busy||!!draft} onClick={()=>void refresh()}>{ar?"تحميل الحجوزات والأرصدة":"Load bookings and balances"}</button>
  {items?.length===0&&<p className="text-sm">{focusId?(ar?"الحجز غير ظاهر في قائمة الأرصدة الحالية.":"Not listed in the current balances."):(ar?"لا توجد حجوزات.":"No reservations.")}</p>}
  {items?.map(item=><article key={item.reservation_id} className="space-y-2 rounded-lg border p-3"><p className="text-xs break-all">{item.reservation_id}</p><p className="font-medium">{item.arrival} — {item.departure}</p><Amounts summary={item.summary} ar={ar}/><StatementView scope={scope} token={token} reservationId={item.reservation_id} ar={ar} staff/>
   {!item.summary.reviewRequired&&((item.summary.dueMinor??0)>0||!receiptsOnly&&(item.summary.creditMinor??0)>0)&&<button className={button} disabled={busy||!!draft} onClick={()=>{setSelected(item);setMessage("idle");}}>{ar?"مراجعة تسجيل عملية":"Review settlement entry"}</button>}
  </article>)}
  {selected&&!draft&&<form onSubmit={prepare} className="grid gap-2 rounded-lg border p-3">
   <p className="text-sm break-all">{selected.reservation_id}</p>
   <label className="grid gap-1 text-sm">{ar?"نوع العملية":"Entry type"}<select name="kind" className={field} required>{(selected.summary.dueMinor??0)>0&&<option value="receipt">{ar?"تحصيل":"Receipt"}</option>}{!receiptsOnly&&(selected.summary.creditMinor??0)>0&&<option value="refund">{ar?"استرداد":"Refund"}</option>}</select></label>
   <label className="grid gap-1 text-sm">{ar?"المبلغ":"Amount"} ({selected.summary.currency})<input name="amount" inputMode="decimal" required maxLength={15} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"طريقة العملية الخارجية":"External method"}<select name="method" className={field}><option value="cash">{ar?"نقدًا":"Cash"}</option><option value="bankTransfer">{ar?"تحويل بنكي":"Bank transfer"}</option><option value="externalCard">{ar?"بطاقة خارجية":"External card"}</option></select></label>
   <label className="grid gap-1 text-sm">{ar?"مرجع إثبات العملية (بدون بيانات بطاقة)":"Transaction evidence reference (no card details)"}<input name="reference" maxLength={120} required className={field}/></label>
   <button className={button} disabled={busy} type="submit">{ar?"مراجعة التسجيل":"Review entry"}</button>
  </form>}
  {draft&&<div className="space-y-2 rounded-lg border p-3 text-sm"><p>{draft.kind==="receipt"?(ar?"تحصيل":"Receipt"):(ar?"استرداد":"Refund")}: {money(draft.amountMinor,draft.currency,ar)}</p><p className="break-all">{draft.reference}</p><p>{ar?"أكد أن العملية تمت بالفعل خارج النظام.":"Confirm the transaction already occurred externally."}</p><button className={button} disabled={busy} onClick={()=>void record()}>{ar?"تأكيد التسجيل":"Confirm recording"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setSelected(null);setItems(null);}}>{ar?"إغلاق ومراجعة الرصيد":"Close and reconcile"}</button></div>}
 </section>;
}

const statementSchema=z.object({documentType:z.literal("reservation_statement"),summary:summarySchema,ledgerNetMinor:z.number().int().safe(),reconciled:z.boolean(),truncated:z.boolean(),postings:z.array(z.object({id:z.string().uuid(),source_kind:z.enum(["initial_charge","date_adjustment","receipt","refund","cancellation_credit","extra_charge","extra_credit"]),amount_minor:minor,currency:z.string().length(3),occurred_at:z.string(),debit_account:z.string(),credit_account:z.string(),is_correction:z.boolean().optional()})).max(200)});
type Statement=z.infer<typeof statementSchema>;
const postingLabels={extra_charge:["خدمة إضافية","Extra service"],extra_credit:["إلغاء رسوم خدمة","Service credit"],cancellation_credit:["عكس قيمة الحجز الملغى","Cancelled booking credit"],initial_charge:["رسوم الحجز الأصلية","Original booking charge"],date_adjustment:["تعديل قيمة الحجز","Booking price adjustment"],receipt:["تحصيل مسجل","Recorded receipt"],refund:["استرداد مسجل","Recorded refund"]} as const;
function StatementView({scope,token,reservationId,ar,staff=false}:{scope:Scope;token:string;reservationId:string;ar:boolean;staff?:boolean}){
 const [statement,setStatement]=useState<Statement|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 async function load(){
  if(busy)return;
  setBusy(true);setError(false);setStatement(null);
  try{const raw=await call(scope,token,{action:"statement",reservationId});setStatement(z.object({statement:statementSchema}).parse(raw).statement);}
  catch{setError(true);}finally{setBusy(false);}
 }
 return <div className="space-y-2 rounded-lg border p-3">
  <button className={button} disabled={busy} onClick={()=>void load()}>{statement?(ar?"تحديث كشف الحجز":"Refresh statement"):(ar?"عرض كشف حركة الحجز":"View booking statement")}</button>
  {error&&<p role="status" className="text-sm">{ar?"تعذر تحميل الكشف.":"Unable to load statement."}</p>}
  {statement&&<>
   <p className="text-xs text-muted-foreground">{ar?"كشف مالي تشغيلي للحجز، وليس فاتورة ضريبية أو إثبات تحويل بنكي.":"Operational reservation statement; not a tax invoice or proof of bank transfer."}</p>
   <p role="status" className="font-medium text-sm">{statement.reconciled?(ar?"القيود مطابقة للمصادر":"Postings reconcile to source records"):(ar?"يوجد اختلاف في القيود؛ راجع الإدارة المالية قبل الاعتماد على الرصيد.":"Posting discrepancy; contact finance before relying on this balance.")}</p>
   <Amounts summary={statement.summary} ar={ar}/>
   {staff&&<p className="text-sm">{ar?"صافي حساب الحجز في السجل الفرعي":"Subledger booking balance"}: {money(statement.ledgerNetMinor,statement.summary.currency,ar)}</p>}
   <div className="divide-y">{statement.postings.map(j=><div key={j.id} className="grid gap-1 py-2 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span>{j.is_correction?(ar?"قيد عكسي لتصحيح تسجيل":"Recording correction reversal"):postingLabels[j.source_kind][ar?0:1]}</span><span>{money(j.debit_account==="booking_receivable"?j.amount_minor:-j.amount_minor,j.currency,ar)}</span></div><span className="text-xs text-muted-foreground">{new Date(j.occurred_at).toLocaleString(ar?"ar":"en")}</span>{staff&&<span className="break-all text-xs text-muted-foreground">{j.debit_account} / {j.credit_account}</span>}</div>)}</div>
   {statement.truncated&&<p className="text-xs">{ar?"يعرض الكشف آخر 200 حركة، بينما الإجمالي يشمل كل الحركات.":"Latest 200 postings shown; balances cover all postings."}</p>}
  </>}
 </div>;
}
