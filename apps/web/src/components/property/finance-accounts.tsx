import { useState, type FormEvent } from "react";
import { z } from "zod";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";
import { Download, ArrowLeftRight, Wallet, ReceiptText, CalendarDays, Users } from "lucide-react";

const integer = z.number().int().safe();
const text = z.string();
const fundAmounts = z.object({ cash: integer, card: integer, bank: integer });
const reportRow = z.object({
  property_id: text, hotel_name: text, active: z.boolean(), currency: text,
  room: integer, cafe: integer, refunds: integer, expenses: integer, salaries: integer, wages: integer,
  cash: integer, card: integer, bank: integer, funds: fundAmounts,
});
const categoryRow = z.object({ property_id: text, hotel_name: text, currency: text, category: text, amount_minor: integer, vouchers: integer });
const voucher = z.object({
  id: text, property_id: text, hotel_name: text, currency: text, category: text, description: text, payee: text,
  amount_minor: integer, method: text, reference: text, recorded_at: text, drawer: z.boolean(), void_reason: text.nullable(),
});
const reportSchema = z.object({
  central: z.boolean(), scope: z.enum(["company", "property"]), period: text, anchor: text, from: text, to: text, category: text, page: integer,
  properties: z.array(z.object({id: text, name: text, currency: text, active: z.boolean()})),
  rows: z.array(reportRow), categories: z.array(categoryRow), voucherCount: integer, vouchers: z.array(voucher),
});
const treasurySchema = z.object({
  currency: text, balances: fundAmounts, reservedCash: integer, availableCash: integer,
  openings: z.array(text), count: integer, page: integer,
  entries: z.array(z.object({id: text, kind: text, from_method: text.nullable(), to_method: text, amount_minor: integer,
    reference: text, reason: text, original_id: text.nullable(), recorded_at: text, employee: text, reversed: z.boolean()})),
});
type Report = z.infer<typeof reportSchema>;
type Treasury = z.infer<typeof treasurySchema>;
type Voucher = z.infer<typeof voucher>;
type Scope = {companyId: string; propertyId: string};
type Command = Record<string, string | number | boolean>;
type Tab = "report" | "payroll" | "treasury" | "voucher";
type Period = "day" | "month" | "year";
type Draft = {action: "treasury" | "operationalFinance"; property: string; currency: string; command: Command};
const categories = [
  ["cafe_supplier", "مشتريات وفواتير الكوفي", "Café supplier bills"],
  ["electricity", "كهرباء", "Electricity"], ["water", "مياه", "Water"],
  ["operating_service", "خدمات تشغيلية وإيواء", "Operating services"], ["salary", "رواتب الموظفين", "Salaries"],
  ["worker_wages", "أجور العمال", "Worker wages"], ["room_supplies", "مستلزمات الغرف", "Room supplies"],
  ["maintenance", "صيانة", "Maintenance"], ["other", "مصروفات أخرى", "Other"],
] as const;
const methods = [["cash","الكاش / الصندوق","Cash"],["externalCard","الشبكة / تسويات البطاقة","Card clearing"],["bankTransfer","البنك","Bank"]] as const;
const field = "w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const primary = button+" bg-primary text-primary-foreground hover:bg-primary/90";
const panel = "min-w-0 rounded-xl border bg-card p-4 space-y-3";
const formatDate = (value: string, ar: boolean) => new Date(value).toLocaleString(ar?"ar":"en");
// Prefix spreadsheet formula-like text and escape quotes; amount columns remain numeric minor units.
function csvCell(value: string | number) {
  if (typeof value === "number") return String(value);
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? "'"+value : value;
  return '"'+safe.replace(/"/g,'""')+'"';
}
function downloadCsv(filename: string, rows: (string | number)[][]) {
  const blob = new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob), el = document.createElement("a");
  el.href=url;el.download=filename;el.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function FinanceAccounts({scope, token, ar, reportsOnly = false}: {reportsOnly?: boolean; scope: Scope; token: string; ar: boolean}) {
  const [tab,setTab]=useState<Tab>("report");
  const [period,setPeriod]=useState<Period>("month");
  const [anchor,setAnchor]=useState("");
  const [choice,setChoice]=useState(scope.propertyId);
  const [category,setCategory]=useState("all");
  const [report,setReport]=useState<Report|null>(null);
  const [treasury,setTreasury]=useState<Treasury|null>(null);
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const [draft,setDraft]=useState<Draft|null>(null);
  const [selectedVoucher,setSelectedVoucher]=useState<Voucher|null>(null);
  const [transferFrom,setTransferFrom]=useState("cash"),[transferTo,setTransferTo]=useState("bankTransfer");
  const [openingChoice,setOpeningChoice]=useState("cash");
  const [expenseMethod,setExpenseMethod]=useState("cash");
  const [reversing,setReversing]=useState<string|null>(null);
  const t=(a:string,b:string)=>ar?a:b;
  const money=(n:number,cur:string)=>formatMinorUnits(n,cur,ar?"ar":"en");
  const methodName=(m:string)=>methods.find(x=>x[0]===m)?.[ar?1:2]??m;
  const categoryName=(c:string)=>categories.find(x=>x[0]===c)?.[ar?1:2]??c;
  const property=choice==="company"?scope.propertyId:choice;
  const cur=report?.properties.find(p=>p.id===property)?.currency??treasury?.currency;
  const writable=choice!=="company"&&!!report?.properties.find(p=>p.id===property&&p.active);
  const props=report?.properties??[];
  const get=(form:FormData,key:string)=>String(form.get(key)??"").trim();
  const amount=(form:FormData,currency:string)=>{
    const n=parseMoneyToMinorUnits(get(form,"amount"),currency);
    if(n===null||n<=0||n>28000000000)throw Error("amount");
    return n;
  };
  async function call(action:string,prop:string,command:Command) {
    const r=await fetch("/api/customer/offers",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
      body:JSON.stringify({companyId:scope.companyId,propertyId:prop,action,command}),cache:"no-store"});
    if(!r.ok)throw Error(r.status===403?"denied":r.status===409?"conflict":"failed");
    return r.json() as Promise<unknown>;
  }
  async function readReport(page=0, nextChoice=choice, nextTab=tab, nextCategory=category) {
    const p=nextChoice==="company"?scope.propertyId:nextChoice;
    const next=reportSchema.parse(await call("financeReporting",p,{scope:nextChoice==="company"?"company":"property",period,
      ...(anchor?{anchor}:{}),category:nextTab==="payroll"?"payroll":nextCategory,page}));
    setReport(next);setAnchor(next.anchor);setSelectedVoucher(null);
    return next;
  }
  async function readTreasury(page=0, prop=property) {
    const next=treasurySchema.parse(await call("treasury",prop,{op:"read",page}));
    setTreasury(next);
  }
  async function load(nextTab=tab,page=0,nextChoice=choice,nextCategory=category) {
    if(busy||draft)return;
    setBusy(true);setNotice("");setSelectedVoucher(null);
    try{
      const next=await readReport(nextTab==="report"||nextTab==="payroll"?page:0,nextChoice,nextTab,nextCategory);
      if(nextTab==="treasury"&&nextChoice!=="company"&&next.properties.some(p=>p.id===nextChoice&&p.active))await readTreasury(page,nextChoice);
      else setTreasury(null);
    }catch(e){setReport(null);setTreasury(null);setNotice(e instanceof Error&&e.message==="denied"?t("الحسابات الكاملة متاحة للمسؤول المالي المصرح له فقط.","Finance manager access required."):t("تعذر تحميل البيانات المالية. حاول مرة أخرى.","Unable to load finance data. Try again."));}
    finally{setBusy(false);}
  }
  function selectTab(next: Tab) {
    if(busy||draft)return;
    setTab(next);setSelectedVoucher(null);setReversing(null);
    const nextChoice=(next==="treasury"||next==="voucher")&&choice==="company"?scope.propertyId:choice;
    setChoice(nextChoice);void load(next,0,nextChoice);
  }
  function changeChoice(next:string) {
    if(busy||draft)return;
    setChoice(next);setReversing(null);void load(tab,0,next);
  }
  function prepare(e:FormEvent<HTMLFormElement>,action:Draft["action"],build:(f:FormData,currency:string)=>Command) {
    e.preventDefault();if(busy||draft||!cur||!writable)return;
    try{setDraft({action,property,currency:cur,command:{...build(new FormData(e.currentTarget),cur),requestId:crypto.randomUUID()}});setNotice("");}
    catch{setNotice(t("راجع المبلغ والبيانات.","Check the amount and details."));}
  }
  async function save() {
    if(!draft||busy)return;
    setBusy(true);setNotice("");
    try{
      z.object({ok:z.literal(true)}).parse(await call(draft.action,draft.property,draft.command));
      const saved=draft;setDraft(null);setReversing(null);
      setNotice(saved.action==="operationalFinance"?t("تم تسجيل سند المصروف. رقم السند: ","Expense voucher recorded. Voucher ID: ")+String(saved.command["requestId"]):t("تم تسجيل الحركة بين الصناديق.","Treasury entry recorded."));
      try{await readReport();if(tab==="treasury")await readTreasury();}
      catch{setReport(null);setTreasury(null);}
    }catch(e){setNotice(e instanceof Error&&e.message==="conflict"?t("تعذر التسجيل: راجع الرصيد والمرجع والبيانات. إذا كنت سجلت سابقًا فراجع السجل أو أعد نفس الطلب.","Entry rejected. Check available balance, reference and details; reconcile or retry the same request."):t("لم يتأكد التسجيل. أعد المحاولة بنفس الطلب، ولا تنشئ حركة جديدة قبل مراجعة السجل.","Recording not confirmed. Retry the same request; reconcile before creating another entry."));}
    finally{setBusy(false);}
  }
  const aggregate=Object.values((report?.rows??[]).reduce<Record<string,{currency:string;room:number;cafe:number;refunds:number;expenses:number;salaries:number;wages:number;cash:number;card:number;bank:number;funds:{cash:number;card:number;bank:number}}>>((acc,r)=>{
    const x=acc[r.currency]??={currency:r.currency,room:0,cafe:0,refunds:0,expenses:0,salaries:0,wages:0,cash:0,card:0,bank:0,funds:{cash:0,card:0,bank:0}};
    x.room+=r.room;x.cafe+=r.cafe;x.refunds+=r.refunds;x.expenses+=r.expenses;x.salaries+=r.salaries;x.wages+=r.wages;x.cash+=r.cash;x.card+=r.card;x.bank+=r.bank;
    x.funds.cash+=r.funds.cash;x.funds.card+=r.funds.card;x.funds.bank+=r.funds.bank;return acc;
  },{}));
  const metric=(label:string,value:number,currency:string)=><div className="rounded-lg border bg-muted/20 p-3 min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-lg font-semibold tabular-nums">{money(value,currency)}</p></div>;
  const label=(name:string,caption:string,placeholder="",max=120)=><label className="grid gap-1 text-sm">{caption}<input name={name} className={field} required placeholder={placeholder} maxLength={max}/></label>;
  const methodSelect=(name:string,caption:string,value:string,onChange:(v:string)=>void,exclude?:string)=><label className="grid gap-1 text-sm">{caption}<select name={name} value={value} onChange={e=>onChange(e.target.value)} className={field}>{methods.filter(m=>m[0]!==exclude).map(m=><option key={m[0]} value={m[0]}>{m[ar?1:2]}</option>)}</select></label>;
  const submit=<button className={primary} disabled={busy||!!draft} type="submit">{t("مراجعة التسجيل","Review registration")}</button>;
  const vouchersExport=()=>{if(!report)return;downloadCsv("expense-vouchers-"+report.from+"-page-"+(report.page+1)+".csv",[
    [t("رقم السند","Voucher ID"),t("الفندق","Hotel"),t("التاريخ","Date"),t("الفئة","Category"),t("المستفيد","Payee"),t("البيان","Description"),t("المبلغ بالوحدة الصغرى","Amount minor units"),t("العملة","Currency"),t("الطريقة","Method"),t("المرجع","Reference"),t("سبب الإلغاء","Void reason")],
    ...report.vouchers.map(v=>[v.id,v.hotel_name,v.recorded_at,categoryName(v.category),v.payee,v.description,v.amount_minor,v.currency,methodName(v.method),v.reference,v.void_reason??""]),
  ]);};
  const reportExport=()=>{if(!report)return;
    if(tab==="payroll"){
      downloadCsv("payroll-"+report.from+"-"+report.to+".csv",[
        [t("الفندق","Hotel"),t("العملة","Currency"),t("الرواتب (وحدة صغرى)","Salaries (minor units)"),t("أجور العمال (وحدة صغرى)","Wages (minor units)"),t("إجمالي الرواتب والأجور (وحدة صغرى)","Payroll total (minor units)")],
        ...report.rows.map(r=>[r.hotel_name,r.currency,r.salaries,r.wages,r.salaries+r.wages]),
      ]);return;
    }
    downloadCsv("finance-"+report.from+"-"+report.to+".csv",[
      [t("الفندق","Hotel"),t("العملة","Currency"),...[t("الغرف","Rooms"),t("الكوفي","Café"),t("الاستردادات","Refunds"),t("المصروفات","Expenses"),t("الرواتب","Salaries"),t("أجور العمال","Wages"),t("صافي الحركة","Net movement"),t("نقد الفترة","Period cash"),t("شبكة الفترة","Period card"),t("بنك الفترة","Period bank")].map(label=>label+t(" (وحدة صغرى)"," (minor units)"))],
      ...report.rows.map(r=>[r.hotel_name,r.currency,r.room,r.cafe,r.refunds,r.expenses,r.salaries,r.wages,r.room+r.cafe-r.refunds-r.expenses,r.cash,r.card,r.bank]),
    ]);
  };
  return <section className="rounded-2xl border bg-card p-4 space-y-4 sm:p-5" dir={ar?"rtl":"ltr"}>
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">{reportsOnly?t("تقارير الإيرادات والمصروفات","Revenue and expense reports"):t("لوحة الحسابات والتقارير","Accounts & reporting")}</h2><p className="text-sm text-muted-foreground">{t("تقارير التحصيل والمصروفات الفعلية وصناديق كل فندق.","Recorded receipts, paid expenses and property treasury balances.")}</p></div>
    <button className={button} disabled={busy||!!draft} onClick={()=>void load()}>{busy?t("جاري التحميل…","Loading…"):t("تحميل / تحديث","Load / refresh")}</button></header>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("أقسام الحسابات","Finance sections")}>
      {([{id:"report",icon:CalendarDays,ar:"التقارير المالية",en:"Financial reports"},{id:"payroll",icon:Users,ar:"الرواتب والأجور",en:"Payroll expenses"},{id:"treasury",icon:Wallet,ar:"الصناديق المالية",en:"Treasury"},{id:"voucher",icon:ReceiptText,ar:"سند مصروفات",en:"Expense voucher"}] as const).filter(x=>!reportsOnly||x.id==="report"||x.id==="payroll").map(x=><button key={x.id} type="button" className={tab===x.id?primary:button} aria-pressed={tab===x.id} disabled={busy||!!draft} onClick={()=>selectTab(x.id)}><x.icon className="size-4"/>{ar?x.ar:x.en}</button>)}
    </div>
    {notice&&<p role="status" className="rounded-lg border bg-muted/30 p-3 text-sm break-words">{notice}</p>}
    {report&&<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="grid gap-1 text-sm">{t("الشركة / الفندق","Company / property")}<select value={choice} onChange={e=>changeChoice(e.target.value)} disabled={busy||!!draft} className={field}>{report.central&&(tab==="report"||tab==="payroll")&&<option value="company">{t("الشركة بالكامل","Entire company")}</option>}{props.map(p=><option value={p.id} key={p.id}>{p.name}{!p.active?t(" (موقوف)"," (inactive)"):""}</option>)}</select></label>
      {(tab==="report"||tab==="payroll")&&<><label className="grid gap-1 text-sm">{t("نوع التقرير","Report period")}<select value={period} disabled={busy||!!draft} onChange={e=>setPeriod(e.target.value as Period)} className={field}><option value="day">{t("يومي","Daily")}</option><option value="month">{t("شهري","Monthly")}</option><option value="year">{t("سنوي","Annual")}</option></select></label>
      <label className="grid gap-1 text-sm">{t("تاريخ داخل الفترة","Date in period")}<input type="date" value={anchor} min="2000-01-01" max="2100-12-31" disabled={busy||!!draft} onChange={e=>setAnchor(e.target.value)} className={field}/></label><button className={primary} disabled={busy||!!draft} onClick={()=>void load(tab,0)}>{t("عرض التقرير المحدد","Apply report filters")}</button></>}
    </div>}
    {draft&&<div className="rounded-lg border border-primary/40 bg-muted/20 p-4 space-y-2"><h3 className="font-semibold">{t("تأكيد تسجيل الحركة المكتملة","Confirm completed transaction")}</h3>
      <p className="text-sm">{props.find(p=>p.id===draft.property)?.name??draft.property}{draft.command["op"]==="expense"?" · "+categoryName(String(draft.command["category"])):draft.command["op"]==="opening"?" · "+t("رصيد افتتاحي","Opening balance"):" · "+t("تحويل داخلي / عكسي","Internal transfer / reversal")}</p>
      <p className="text-sm">{draft.command["fromMethod"]?methodName(String(draft.command["fromMethod"]))+" → ":""}{draft.command["toMethod"]?methodName(String(draft.command["toMethod"])):draft.command["method"]?methodName(String(draft.command["method"])):""} {typeof draft.command["amountMinor"]==="number"?money(draft.command["amountMinor"],draft.currency):""}</p>
      <p className="text-sm break-words">{String(draft.command["reference"]??"")} · {String(draft.command["payee"]??draft.command["reason"]??"")} {String(draft.command["description"]??"")}</p>
      <p className="text-xs text-muted-foreground">{t("هذا تسجيل لحركة تمت خارج البرنامج، وليس إرسال أموال أو تحويلًا مصرفيًا آليًا.","This records a completed external movement; it does not send money or initiate a bank transfer.")}</p>
      <button className={primary} disabled={busy} onClick={()=>void save()}>{t("تأكيد / إعادة نفس الطلب","Confirm / retry same request")}</button>{" "}<button className={button} disabled={busy} onClick={()=>{setDraft(null);setReport(null);setTreasury(null);setNotice(t("أعد تحميل السجل قبل تسجيل حركة أخرى.","Reload records before another entry."));}}>{t("إغلاق ومراجعة السجل","Close and reconcile")}</button>
    </div>}
    {report&&(tab==="report"||tab==="payroll")&&<>
      <div className="flex flex-wrap justify-between items-center gap-2"><p className="text-sm font-medium">{report.from} — {report.to} · {report.scope==="company"?t("الشركة بالكامل","Entire company"):props.find(p=>p.id===property)?.name}</p><button className={button} onClick={reportExport}><Download className="size-4"/>{t("تصدير ملخص التقرير CSV","Export report CSV")}</button></div>
      {aggregate.map(r=><div className={panel} key={r.currency}><h3 className="font-semibold">{r.currency}</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {tab==="report"&&<>{metric(t("تحصيل الغرف والإضافات","Rooms & extras receipts"),r.room,r.currency)}{metric(t("تحصيل الكوفي","Café receipts"),r.cafe,r.currency)}{metric(t("الاستردادات","Refunds"),r.refunds,r.currency)}{metric(t("المصروفات المدفوعة","Paid expenses"),r.expenses,r.currency)}{metric(t("صافي حركة الأموال","Net money movement"),r.room+r.cafe-r.refunds-r.expenses,r.currency)}{metric(t("صافي الكاش خلال الفترة","Period net cash"),r.cash,r.currency)}{metric(t("صافي الشبكة خلال الفترة","Period net card"),r.card,r.currency)}{metric(t("صافي البنك خلال الفترة","Period net bank"),r.bank,r.currency)}</>}
        {metric(t("رواتب الموظفين","Staff salaries"),r.salaries,r.currency)}{metric(t("أجور العمال","Worker wages"),r.wages,r.currency)}{metric(t("إجمالي الرواتب والأجور","Total payroll expenses"),r.salaries+r.wages,r.currency)}
        {tab==="payroll"&&metric(t("باقي المصروفات","Other expenses"),r.expenses-r.salaries-r.wages,r.currency)}
      </div>{tab==="payroll"&&<p className="text-sm">{t("نسبة الرواتب والأجور من المصروفات","Payroll share of expenses")}: {r.expenses>0?((r.salaries+r.wages)/r.expenses*100).toFixed(1)+"%":"—"}</p>}
      {tab==="report"&&<div className="border-t pt-3"><p className="text-sm font-medium mb-2">{t("أرصدة الصناديق الحالية (وليست أرصدة الفترة)","Current fund balances (not period balances)")}</p><div className="grid gap-2 sm:grid-cols-3">{metric(t("الكاش","Cash"),r.funds.cash,r.currency)}{metric(t("الشبكة","Card clearing"),r.funds.card,r.currency)}{metric(t("البنك","Bank"),r.funds.bank,r.currency)}</div></div>}</div>)}
      <div className={panel}><h3 className="font-semibold">{t("التوزيع حسب الفندق","By property")}</h3><div className="overflow-x-auto"><table className="w-full text-sm whitespace-nowrap"><thead className="text-start text-muted-foreground"><tr><th className="p-2 text-start">{t("الفندق","Hotel")}</th><th className="p-2 text-start">{t("الرواتب","Salaries")}</th><th className="p-2 text-start">{t("الأجور","Wages")}</th><th className="p-2 text-start">{t("المصروفات","Expenses")}</th>{tab==="report"&&<><th className="p-2 text-start">{t("التحصيل","Receipts")}</th><th className="p-2 text-start">{t("الصافي","Net")}</th></>}</tr></thead><tbody>{report.rows.map(r=><tr className="border-t" key={r.property_id+r.currency}><td className="p-2">{r.hotel_name} · {r.currency}{!r.active?t(" (موقوف)"," (inactive)"):""}</td><td className="p-2">{money(r.salaries,r.currency)}</td><td className="p-2">{money(r.wages,r.currency)}</td><td className="p-2">{money(r.expenses,r.currency)}</td>{tab==="report"&&<><td className="p-2">{money(r.room+r.cafe,r.currency)}</td><td className="p-2">{money(r.room+r.cafe-r.refunds-r.expenses,r.currency)}</td></>}</tr>)}</tbody></table></div></div>
      {tab==="report"&&<div className={panel}><h3 className="font-semibold">{t("المصروفات حسب النوع والفندق","Expenses by category and property")}</h3>{report.categories.length===0?<p className="text-sm text-muted-foreground">{t("لا توجد مصروفات مدفوعة مسجلة خلال الفترة.","No recorded paid expenses in the period.")}</p>:report.categories.map(x=><div key={x.property_id+x.currency+x.category} className="flex justify-between gap-2 border-b py-2 text-sm"><span>{categoryName(x.category)} · {x.hotel_name} ({x.vouchers})</span><strong>{money(x.amount_minor,x.currency)}</strong></div>)}</div>}
      <div className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{tab==="payroll"?t("تفاصيل سندات الرواتب والأجور","Payroll expense vouchers"):t("سندات المصروفات","Expense vouchers")} ({report.voucherCount})</h3><button className={button} onClick={vouchersExport}><Download className="size-4"/>{t("تصدير الصفحة CSV","Export page CSV")}</button></div>
      {tab==="report"&&<label className="grid gap-1 text-sm">{t("فلترة السندات","Voucher category")}<select value={category} disabled={busy||!!draft} onChange={e=>{setCategory(e.target.value);void load(tab,0,choice,e.target.value);}} className={field}><option value="all">{t("كل المصروفات","All expenses")}</option><option value="payroll">{t("الرواتب والأجور","Payroll")}</option>{categories.map(x=><option key={x[0]} value={x[0]}>{x[ar?1:2]}</option>)}</select></label>}
      {report.vouchers.length===0&&<p className="text-sm text-muted-foreground">{t("لا توجد سندات في هذه الفترة.","No vouchers in this period.")}</p>}
      {report.vouchers.map(v=><button type="button" key={v.id} className="w-full text-start flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm hover:bg-muted" onClick={()=>setSelectedVoucher(v)}><span>{v.payee} · {categoryName(v.category)} · {v.hotel_name} · {v.reference}{v.void_reason?t(" (ملغى)"," (voided)"):""}</span><strong>{money(v.amount_minor,v.currency)}</strong></button>)}
      <div className="flex gap-2 items-center"><button className={button} disabled={busy||report.page===0} onClick={()=>void load(tab,report.page-1)}>{t("السابق","Previous")}</button><span className="text-sm">{report.page+1}</span><button className={button} disabled={busy||(report.page+1)*100>=report.voucherCount} onClick={()=>void load(tab,report.page+1)}>{t("التالي","Next")}</button></div>
      {selectedVoucher&&<div className="rounded-lg border p-3 space-y-1 text-sm"><h4 className="font-semibold">{t("سند مصروفات","Expense voucher")} — {selectedVoucher.reference}</h4><p className="break-all">{selectedVoucher.id}</p><p>{selectedVoucher.hotel_name} · {formatDate(selectedVoucher.recorded_at,ar)}</p><p>{categoryName(selectedVoucher.category)} · {selectedVoucher.payee}</p><p>{selectedVoucher.description}</p><p>{money(selectedVoucher.amount_minor,selectedVoucher.currency)} · {methodName(selectedVoucher.method)}{selectedVoucher.drawer?t(" · من خزينة الشيفت"," · from shift drawer"):""}</p>{selectedVoucher.void_reason&&<p>{t("سبب الإلغاء: ","Void reason: ")}{selectedVoucher.void_reason}</p>}<button className={button} onClick={()=>setSelectedVoucher(null)}>{t("إغلاق","Close")}</button></div>}</div>
      <p className="text-xs text-muted-foreground">{t("التقارير على أساس الحركات المالية المسجلة، حسب التاريخ المحلي لكل فندق. لا تُجمع العملات المختلفة. السندات الملغاة تظهر للمراجعة ولا تدخل في الإجماليات.","Reports use recorded cash movements and each property's local dates. Currencies are not mixed. Voided vouchers remain visible but are excluded from totals.")}</p>
    </>}
    {report&&tab==="treasury"&&(!writable?<p className="text-sm">{t("اختر فندقًا نشطًا لإدارة صناديقه.","Choose an active hotel to manage funds.")}</p>:treasury&&<>
      <div className="grid gap-2 sm:grid-cols-3">{metric(t("رصيد صندوق الكاش","Cash fund"),treasury.balances.cash,treasury.currency)}{metric(t("رصيد الشبكة غير المسوّى","Card clearing fund"),treasury.balances.card,treasury.currency)}{metric(t("رصيد البنك المسجل","Recorded bank fund"),treasury.balances.bank,treasury.currency)}</div>
      <div className="grid gap-2 sm:grid-cols-2">{metric(t("كاش محجوز للشيفتات المفتوحة","Cash reserved for open shifts"),treasury.reservedCash,treasury.currency)}{metric(t("كاش متاح للتحويل من الصندوق المركزي","Cash available for transfer from safe"),Math.max(0,treasury.availableCash),treasury.currency)}</div>
      {(treasury.availableCash<0||Object.values(treasury.balances).some(v=>v<0))&&<p role="alert" className="rounded border border-amber-500/50 p-3 text-sm">{t("يوجد رصيد يحتاج مطابقة. راجع الأرصدة الافتتاحية والحركات المسجلة قبل التحويل.","A balance requires reconciliation. Review starting funds and recorded movements before transferring.")}</p>}
      <div className={panel}><h3 className="flex items-center gap-2 font-semibold"><ArrowLeftRight className="size-4"/>{t("تحويل بين الصناديق","Transfer between funds")}</h3><p className="text-sm text-muted-foreground">{t("مثلاً إيداع الكاش بالبنك أو تسوية الشبكة بالبنك. لا ينتج عن التحويل إيراد أو مصروف جديد. الكاش المفتوح في الشيفت محجوز حتى الإغلاق.","Record cash deposits or card settlements. Transfers produce neither new revenue nor expenses. Open drawer cash remains reserved until close.")}</p>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e=>prepare(e,"treasury",(f,c)=>({op:"transfer",fromMethod:transferFrom,toMethod:transferTo,amountMinor:amount(f,c),reference:get(f,"reference"),reason:get(f,"reason")}))}>
      {methodSelect("fromMethod",t("من صندوق","From fund"),transferFrom,v=>{setTransferFrom(v);if(v===transferTo)setTransferTo(methods.find(m=>m[0]!==v)![0]);})}{methodSelect("toMethod",t("إلى صندوق","To fund"),transferTo,setTransferTo,transferFrom)}
      {label("amount",t("المبلغ","Amount"))}{label("reference",t("مرجع الإيداع / التحويل","Deposit / transfer reference"))}{label("reason",t("البيان","Description"),t("إيداع نقدي بالبنك","Cash deposited at bank"),500)}{submit}</form></div>
      <details className={panel}><summary className="cursor-pointer font-semibold">{t("تسجيل الرصيد الافتتاحي (اختياري)","Register opening balance (optional)")}</summary><p className="text-sm text-muted-foreground">{t("مرة واحدة لكل صندوق. أدخل الرصيد الموجود قبل الحركات المسجلة في النظام، وليس إجمالي الرصيد الحالي حتى لا يتكرر الإيراد.","Once per fund. Enter only the balance that existed before recorded transactions, not today's total, to avoid double counting.")}</p>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e=>prepare(e,"treasury",(f,c)=>({op:"opening",toMethod:openingChoice,amountMinor:amount(f,c),reference:get(f,"reference"),reason:get(f,"reason")}))}>
      {methodSelect("toMethod",t("الصندوق","Fund"),openingChoice,setOpeningChoice)}{label("amount",t("الرصيد الافتتاحي","Opening balance"))}{label("reference",t("مرجع إثبات الرصيد","Balance evidence reference"))}{label("reason",t("البيان","Description"),"",500)}
      <button className={primary} disabled={busy||!!draft||treasury.openings.includes(openingChoice)}>{treasury.openings.includes(openingChoice)?t("تم تسجيل رصيد هذا الصندوق","Opening already recorded"):t("مراجعة الرصيد الافتتاحي","Review opening balance")}</button></form></details>
      <div className={panel}><h3 className="font-semibold">{t("سجل الصناديق","Treasury movements")} ({treasury.count})</h3>{treasury.entries.length===0&&<p className="text-sm text-muted-foreground">{t("لا توجد تحويلات أو أرصدة افتتاحية مسجلة.","No transfers or opening balances recorded.")}</p>}
      {treasury.entries.map(x=><div key={x.id} className="border-b py-3 space-y-2 text-sm"><div className="flex flex-wrap justify-between gap-2"><span>{x.kind==="opening"?t("رصيد افتتاحي","Opening balance"):x.kind==="reversal"?t("عكس تحويل","Transfer reversal"):t("تحويل","Transfer")} · {x.from_method?methodName(x.from_method)+" → ":""}{methodName(x.to_method)}{x.reversed?t(" (معكوس)"," (reversed)"):""}</span><strong>{money(x.amount_minor,treasury.currency)}</strong></div><p>{x.reference} · {x.reason} · {formatDate(x.recorded_at,ar)} · {x.employee}</p>
      {x.kind==="transfer"&&!x.reversed&&(reversing!==x.id?<button className={button} disabled={busy||!!draft} onClick={()=>setReversing(x.id)}>{t("عكس التحويل","Reverse transfer")}</button>:<form className="grid gap-2 sm:grid-cols-2" onSubmit={e=>prepare(e,"treasury",f=>({op:"reverse",originalId:x.id,reference:get(f,"reference"),reason:get(f,"reason")}))}>{label("reference",t("مرجع الحركة العكسية","Reversal reference"))}{label("reason",t("سبب العكس","Reason"),"",500)}{submit}<button type="button" className={button} onClick={()=>setReversing(null)}>{t("إلغاء","Cancel")}</button></form>)}</div>)}
      <div className="flex gap-2 items-center"><button className={button} disabled={busy||treasury.page===0} onClick={()=>void load("treasury",treasury.page-1)}>{t("السابق","Previous")}</button><span className="text-sm">{treasury.page+1}</span><button className={button} disabled={busy||(treasury.page+1)*100>=treasury.count} onClick={()=>void load("treasury",treasury.page+1)}>{t("التالي","Next")}</button></div></div>
    </>)}
    {report&&tab==="voucher"&&<div className={panel}><h3 className="font-semibold">{t("إنشاء سند صرف مصروف فعلي","Create paid expense voucher")}</h3>{!writable?<p>{t("اختر فندقًا نشطًا لتسجيل المصروف.","Select an active property to record an expense.")}</p>:<form className="grid gap-3 sm:grid-cols-2" onSubmit={e=>prepare(e,"operationalFinance",(f,c)=>({op:"expense",category:get(f,"category"),payee:get(f,"payee"),description:get(f,"description"),method:expenseMethod,amountMinor:amount(f,c),reference:get(f,"reference"),drawer:expenseMethod==="cash"&&f.has("drawer")}))}>
      <label className="grid gap-1 text-sm">{t("بند المصروف","Expense category")}<select name="category" className={field}>{categories.filter(x=>x[0]!=="salary").map(x=><option key={x[0]} value={x[0]}>{x[ar?1:2]}</option>)}</select></label>
      {label("payee",t("اسم المستفيد / الموظف / المورد","Payee / employee / supplier"))}{label("description",t("البيان","Description"),"",500)}{label("amount",t("المبلغ المدفوع","Paid amount")+" ("+cur+")")}{methodSelect("method",t("الصندوق المدفوع منه","Paid from fund"),expenseMethod,setExpenseMethod)}{label("reference",t("رقم مرجع السند","Voucher payment reference"))}
      {expenseMethod==="cash"&&<label className="flex gap-2 items-center text-sm"><input type="checkbox" name="drawer"/>{t("دُفع من شيفتي النقدي المفتوح (وإلا فمن الصندوق المركزي)","Paid from my open cash drawer (otherwise general cash fund)")}</label>}{submit}</form>}<p className="text-xs text-muted-foreground">{t("سند الصرف يخصم من الصندوق ويظهر في التقارير تلقائيًا. تسجيل شراء المخزون وحده لا ينشئ دفعة أخرى. عند اختيار الرواتب أو الأجور يظهر السند في تقرير الرواتب.","The voucher reduces the selected fund and appears in reports automatically. Stock receipt alone does not create another payment. Salary and wage vouchers appear in payroll reports.")}</p></div>}
  </section>;
}
