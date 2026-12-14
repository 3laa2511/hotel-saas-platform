import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe(),days=z.number().int().min(0).max(180);
const totals=z.object({exposureMinor:minor,currentMinor:minor,days1to30Minor:minor,days31to60Minor:minor,days61to90Minor:minor,daysOver90Minor:minor,reviewMinor:minor,accountCount:minor});
const account=z.object({id:uuid,code:z.string(),name:z.string(),payment_days:days.nullable(),currency:z.string().length(3),exposure_minor:minor,current_minor:minor,days_1_30_minor:minor,days_31_60_minor:minor,days_61_90_minor:minor,days_over_90_minor:minor,review_minor:minor});
const reportSchema=z.object({asOf:z.string(),currency:z.string().length(3),totals,accounts:z.array(account).max(100)});
const termsSchema=z.object({groupId:uuid,accountId:uuid.nullable(),approvalDate:z.string().nullable(),paymentDays:days.nullable(),dueDate:z.string().nullable()});
type Report=z.infer<typeof reportSchema>;type Terms=z.infer<typeof termsSchema>;
type Draft={action:"setDefault";accountId:string;requestId:string;expectedDays:number|null;days:number}|{action:"approveGroup";groupId:string;days:number};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function CorporateAgingConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [report,setReport]=useState<Report|null>(null),[terms,setTerms]=useState<Terms|null>(null),[group,setGroup]=useState(""),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function call(body:object){
  const r=await fetch("/api/reservation/corporate-terms",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});
  if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;
 }
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"صلاحية المدير المالي مطلوبة.":"Finance director permission required."):(ar?"تعذر تأكيد النتيجة. أعد نفس الطلب أو راجع البيانات الحالية.":"Outcome not confirmed. Retry the same request or check current records."));}finally{setBusy(false);}}
 async function load(){setReport(null);setReport(z.object({report:reportSchema}).parse(await call({action:"aging"})).report);}
 async function inspect(id:string){setTerms(null);const t=z.object({terms:termsSchema}).parse(await call({action:"terms",groupId:id})).terms;if(t.groupId!==id)throw Error("mismatch");setTerms(t);}
 function readDays(e:FormEvent<HTMLFormElement>){const raw=String(new FormData(e.currentTarget).get("days")??"");return /^\d{1,3}$/.test(raw)?days.safeParse(Number(raw)):days.safeParse(-1);}
 async function confirm(){
  if(!draft)return;await run(async()=>{
   if(draft.action==="setDefault")z.object({changeId:uuid}).parse(await call(draft));else z.object({dueDate:z.string()}).parse(await call(draft));
   const g=draft.action==="approveGroup"?draft.groupId:null;
   setDraft(null);setMessage(ar?"تم حفظ أجل السداد.":"Payment terms saved.");
   try{await load();if(g)await inspect(g);}catch{setMessage(ar?"تم الحفظ؛ أعد تحميل التقرير.":"Saved; reload the report.");}
  });
 }
 const labels=ar?["غير متأخر","1–30 يومًا","31–60 يومًا","61–90 يومًا","أكثر من 90 يومًا","مراجعة مالية"]:["Current","1–30 days","31–60 days","61–90 days","Over 90 days","Financial review"];
 return <section className="space-y-3 rounded-xl border bg-card p-4">
  <h3 className="font-semibold">{ar?"آجال السداد وأعمار الديون":"Payment terms and receivable aging"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"تقرير تشغيلي للمستحقات الحالية. تاريخ الاستحقاق يبدأ من تاريخ اعتماد جهة الدفع وفق تقويم الفندق، وليس تاريخ إصدار فاتورة ضريبية.":"Operational current receivables. Due dates are based on payer approval in the hotel calendar, not tax invoice issuance."}</p>
  {message&&<p role="status" className="text-sm">{message}</p>}
  <button className={button} disabled={busy||!!draft} onClick={()=>void run(load)}>{ar?"تحميل تقرير أعمار الديون":"Load aging report"}</button>
  {report&&<div className="space-y-3 text-sm">
   <p>{ar?"بتاريخ":"As of"}: {report.asOf} · {report.totals.accountCount} {ar?"حساب":"accounts"}</p>
   <p className="font-semibold">{ar?"إجمالي المستحقات":"Total exposure"}: {money(report.totals.exposureMinor,report.currency,ar)}</p>
   <div className="grid gap-2 sm:grid-cols-2">{[report.totals.currentMinor,report.totals.days1to30Minor,report.totals.days31to60Minor,report.totals.days61to90Minor,report.totals.daysOver90Minor,report.totals.reviewMinor].map((n,i)=><div key={i} className="rounded-md border p-2"><p className="text-xs">{labels[i]}</p><p className="font-medium">{money(n,report.currency,ar)}</p></div>)}</div>
   {report.totals.accountCount>100&&<p>{ar?"تعرض القائمة أول 100 حساب حسب المستحقات، والإجمالي يشمل الجميع.":"Top 100 accounts by exposure; totals include all accounts."}</p>}
   {report.accounts.map(a=><article key={a.id} className="space-y-2 rounded-md border p-3">
    <p className="font-medium">{a.code} — {a.name}</p><p>{ar?"المستحقات":"Exposure"}: {money(a.exposure_minor,a.currency,ar)}</p>
    <p>{ar?"الأجل الافتراضي":"Default terms"}: {a.payment_days===null?(ar?"غير محدد":"Not configured"):a.payment_days+(ar?" يومًا":" days")}</p>
    <div className="grid gap-1 sm:grid-cols-2">{[a.current_minor,a.days_1_30_minor,a.days_31_60_minor,a.days_61_90_minor,a.days_over_90_minor,a.review_minor].map((n,i)=><p key={i}>{labels[i]}: {money(n,a.currency,ar)}</p>)}</div>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();const d=readDays(e);if(d.success&&!draft&&!busy)setDraft({action:"setDefault",accountId:a.id,requestId:crypto.randomUUID(),expectedDays:a.payment_days,days:d.data});}}>
     <label className="grid gap-1">{ar?"الأجل الجديد (أيام)":"New terms (days)"}<input name="days" type="number" min="0" max="180" required disabled={busy||!!draft} className={field}/></label>
     <button className={button} type="submit" disabled={busy||!!draft}>{ar?"مراجعة التعديل":"Review change"}</button>
    </form>
   </article>)}
  </div>}
  <form className="grid gap-2" onSubmit={e=>{e.preventDefault();const id=uuid.safeParse(group.trim());if(id.success&&!draft)void run(()=>inspect(id.data));}}>
   <label className="grid gap-1 text-sm">{ar?"معرف المجموعة":"Group ID"}<input value={group} onChange={e=>{setGroup(e.target.value);setTerms(null);}} maxLength={36} required disabled={busy||!!draft} className={field}/></label><button className={button} type="submit" disabled={busy||!!draft}>{ar?"عرض أجل المجموعة":"Inspect group terms"}</button>
  </form>
  {terms&&<div className="space-y-2 rounded-md border p-3 text-sm">
   <p>{ar?"تاريخ اعتماد جهة الدفع":"Payer approval date"}: {terms.approvalDate??"—"}</p><p>{ar?"تاريخ الاستحقاق":"Due date"}: {terms.dueDate??"—"}</p>
   {!terms.accountId?<p>{ar?"يجب اعتماد جهة الدفع أولًا.":"Approve the payer first."}</p>:terms.dueDate===null&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();const d=readDays(e);if(d.success&&!busy&&!draft)setDraft({action:"approveGroup",groupId:terms.groupId,days:d.data});}}>
    <label className="grid gap-1">{ar?"أجل المجموعة القديمة (أيام)":"Legacy group terms (days)"}<input name="days" type="number" min="0" max="180" required disabled={busy||!!draft} className={field}/></label><button type="submit" className={button} disabled={busy||!!draft}>{ar?"مراجعة اعتماد الأجل":"Review term approval"}</button>
   </form>}
  </div>}
  {draft&&<div className="space-y-2 rounded-md border p-3 text-sm">
   <p>{ar?"الأجل":"Terms"}: {draft.days} {ar?"يومًا":"days"}</p><p className="break-all">{draft.action==="setDefault"?draft.accountId:draft.groupId}</p>
   <p>{draft.action==="setDefault"?(ar?"التعديل للمجموعات التي يتم اعتمادها مستقبلًا فقط.":"Applies to future payer approvals only."):(ar?"سيتم تثبيت تاريخ الاستحقاق بناءً على تاريخ اعتماد جهة الدفع الأصلي.":"Due date will be fixed from the original payer approval date.")}</p>
   <button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد":"Confirm"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setReport(null);setTerms(null);}}>{ar?"إغلاق ومراجعة السجل":"Close and reconcile"}</button>
  </div>}
 </section>;
}
