import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const account=z.object({account_id:uuid,code:z.string(),name:z.string(),currency:z.string().length(3),credit_limit_minor:minor,exposure_minor:minor,available_minor:minor});
const payer=z.object({groupId:uuid,payerType:z.enum(["unassigned","corporate"]),accountId:uuid.nullable(),accountName:z.string().nullable(),currency:z.string().length(3)});
type Account=z.infer<typeof account>;type Payer=z.infer<typeof payer>;
type Draft={action:"create";accountId:string;code:string;name:string;creditLimitMinor:number}|{action:"assign";groupId:string;accountId:string};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
export function CorporateAccountConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [items,setItems]=useState<Account[]|null>(null);
 const [group,setGroup]=useState("");
 const [current,setCurrent]=useState<Payer|null>(null);
 const [draft,setDraft]=useState<Draft|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function call(body:object){
  const r=await fetch("/api/reservation/corporate",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});
  if(!r.ok)throw new Error(r.status===403?"denied":"unavailable");
  return r.json() as Promise<unknown>;
 }
 async function run(fn:()=>Promise<void>){
  if(busy)return;setBusy(true);setMessage("");
  try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"هذه الوظيفة للمدير المالي المصرح له.":"Finance director permission required."):(ar?"تعذر تأكيد العملية. راجع الحد الائتماني والسجل، أو أعد نفس الطلب.":"Outcome not confirmed. Check credit and records, or retry the same request."));}finally{setBusy(false);}
 }
 async function load(){setItems(null);setItems(z.object({items:z.array(account).max(100)}).parse(await call({action:"list"})).items);}
 async function inspect(id:string){setCurrent(null);const result=z.object({payer}).parse(await call({action:"payer",groupId:id})).payer;if(result.groupId!==id)throw Error("mismatch");setCurrent(result);}
 function prepare(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(draft||busy)return;
  const d=new FormData(e.currentTarget),code=String(d.get("code")??"").trim().toUpperCase(),name=String(d.get("name")??"").trim(),raw=String(d.get("limit")??"");
  const limit=Number(raw);
  if(!/^[A-Z0-9_-]{1,32}$/.test(code)||!name||!/^\d{1,12}$/.test(raw)||!Number.isSafeInteger(limit)||limit<0||limit>560000000000){setMessage(ar?"راجع الكود والحد الائتماني.":"Check code and credit limit.");return;}
  setDraft({action:"create",accountId:crypto.randomUUID(),code,name,creditLimitMinor:limit});setMessage("");
 }
 async function confirm(){
  if(!draft)return;
  await run(async()=>{
   if(draft.action==="create"){const r=z.object({accountId:uuid}).parse(await call(draft));if(r.accountId!==draft.accountId)throw Error("mismatch");}
   else z.object({ok:z.literal(true)}).parse(await call(draft));
   const id=draft.action==="assign"?draft.groupId:null;
   setDraft(null);setMessage(ar?"تم تسجيل العملية.":"Operation recorded.");setCurrent(null);setItems(null);
   try{await load();if(id)await inspect(id);}catch{setMessage(ar?"تم تسجيل العملية؛ حدّث السجل لعرض النتيجة.":"Operation recorded; refresh to view the result.");}
  });
 }
 return <section className="space-y-3 rounded-xl border bg-card p-4">
  <h3 className="font-semibold">{ar?"حسابات الشركات والحدود الائتمانية":"Corporate accounts and credit limits"}</h3>
  <p className="text-xs text-muted-foreground">{ar?"للإدارة المالية فقط. المستحقات المسجلة لا تشمل تسويات الإلغاء غير المعتمدة. الحجز غير المرتبط ليس ائتمانًا معتمدًا.":"Finance only. Unresolved cancellations remain in exposure. Unassigned bookings are not approved corporate credit."}</p>
  {message&&<p role="status" className="text-sm">{message}</p>}
  <button className={button} disabled={busy||!!draft} onClick={()=>void run(load)}>{ar?"تحميل حسابات الشركات":"Load corporate accounts"}</button>
  {items&&<><form onSubmit={prepare} className="grid gap-2 rounded-lg border p-3">
   <label className="grid gap-1 text-sm">{ar?"كود الشركة":"Account code"}<input name="code" maxLength={32} required disabled={busy||!!draft} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"اسم الشركة":"Company name"}<input name="name" maxLength={160} required disabled={busy||!!draft} className={field}/></label>
   <label className="grid gap-1 text-sm">{ar?"الحد الائتماني بأصغر وحدة للعملة (مثل الهللة)":"Credit limit in minor units (e.g. halalas)"}<input name="limit" inputMode="numeric" maxLength={12} required disabled={busy||!!draft} className={field}/></label>
   <p className="text-xs">{ar?"مثال: 10000 هللة = 100 ريال سعودي. عملة الحساب هي عملة الفندق.":"Example: 10000 halalas = SAR 100. Account uses hotel currency."}</p>
   <button className={button} type="submit" disabled={busy||!!draft}>{ar?"مراجعة إنشاء الحساب":"Review new account"}</button>
  </form>
  {items.map(x=><article key={x.account_id} className="space-y-1 rounded-lg border p-3 text-sm"><p className="font-medium">{x.code} — {x.name}</p><p>{ar?"الحد":"Limit"}: {money(x.credit_limit_minor,x.currency,ar)}</p><p>{ar?"المستحق":"Exposure"}: {money(x.exposure_minor,x.currency,ar)}</p><p>{ar?"الائتمان المتاح":"Available credit"}: {money(x.available_minor,x.currency,ar)}</p></article>)}
  <form className="grid gap-2" onSubmit={e=>{e.preventDefault();const id=uuid.safeParse(group.trim());if(id.success)void run(()=>inspect(id.data));}}>
   <label className="grid gap-1 text-sm">{ar?"معرّف مجموعة الحجز":"Reservation group ID"}<input value={group} onChange={e=>{setGroup(e.target.value);setCurrent(null);}} required maxLength={36} disabled={busy||!!draft} className={field}/></label><button type="submit" className={button} disabled={busy||!!draft}>{ar?"عرض جهة الدفع":"Inspect payer"}</button>
  </form>
  {current&&<div className="space-y-2 rounded-lg border p-3"><p className="text-sm">{current.payerType==="corporate"?current.accountName:(ar?"لم يتم اعتماد جهة دفع للشركة":"No corporate payer approved")}</p>
   {current.payerType==="unassigned"&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();const id=uuid.safeParse(new FormData(e.currentTarget).get("account"));if(id.success)setDraft({action:"assign",groupId:current.groupId,accountId:id.data});}}>
    <select name="account" required className={field} disabled={busy||!!draft} aria-label={ar?"حساب الشركة":"Corporate account"}><option value="">{ar?"اختر الحساب":"Select account"}</option>{items.filter(x=>x.currency===current.currency).map(x=><option key={x.account_id} value={x.account_id}>{x.code} — {x.name}</option>)}</select>
    <button className={button} type="submit" disabled={busy||!!draft}>{ar?"مراجعة اعتماد جهة الدفع":"Review payer assignment"}</button>
   </form>}
  </div>}</>}
  {draft&&<div className="space-y-2 rounded-lg border p-3 text-sm">
   {draft.action==="create"?<p>{draft.code} — {draft.name} · {draft.creditLimitMinor} {ar?"وحدة صغرى":"minor units"}</p>:<><p>{ar?"اعتماد جهة الدفع للمجموعة":"Approve group payer"}: {items?.find(x=>x.account_id===draft.accountId)?.name??draft.accountId}</p><p className="break-all">{draft.groupId}</p><p>{ar?"سيعاد فحص الائتمان، ولا يمكن تغيير الجهة من هذه الواجهة بعد اعتمادها.":"Credit is rechecked; payer cannot be reassigned through this interface."}</p></>}
   <button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد":"Confirm"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setItems(null);setCurrent(null);}}>{ar?"إغلاق ومراجعة السجل":"Close and check register"}</button>
  </div>}
 </section>;
}
