import { useEffect, useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import { employeeRecords,roomWork } from "@/lib/room-work";

import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";

const s=z.string();
const n=z.number().int().safe();
const response=z.object({
 currency:s,
 employees:z.array(z.object({userId:s,displayName:s,roles:z.array(s)})),
 accounts:z.array(z.object({id:s,name:s,accountType:s,balanceMinor:n})),
 runs:z.array(z.object({
  id:s,periodStart:s,periodEnd:s,status:s,grossMinor:n,deductionsMinor:n,
  advanceRecoveryMinor:n,employerContributionsMinor:n,netMinor:n,costMinor:n,
  createdAt:s,accruedAt:s.nullable(),createdBy:s,paidMinor:n,employeeCount:n
 })),
 lines:z.array(z.object({
  id:s,employeeId:s,employeeName:s,baseMinor:n,allowancesMinor:n,overtimeMinor:n,
  incentivesMinor:n,deductionsMinor:n,advanceRecoveryMinor:n,employerContributionsMinor:n,
  grossMinor:n,netMinor:n,employerCostMinor:n
 }))
});
type Data=z.infer<typeof response>;
type Command=Record<string,string|number|boolean>;
const input="h-10 min-w-0 rounded-lg border bg-background px-3 text-sm";
const btn="inline-flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50";
const panel="rounded-xl border bg-card p-4 space-y-3";
function localDate(date:Date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");}
const now=new Date();
const monthStart=localDate(new Date(now.getFullYear(),now.getMonth(),1));
const monthEnd=localDate(new Date(now.getFullYear(),now.getMonth()+1,0));

export function PayrollPanel({scope,token,ar}:{scope:{companyId:string;propertyId:string};token:string;ar:boolean}){
 const [data,setData]=useState<Data|null>(null);
 const [selectedRun,setSelectedRun]=useState("");
 const [employeeId,setEmployeeId]=useState("");
 const [periodStart,setPeriodStart]=useState(monthStart);
 const [periodEnd,setPeriodEnd]=useState(monthEnd);
 const [accountId,setAccountId]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [amounts,setAmounts]=useState({base:"",allowances:"0",overtime:"0",incentives:"0",deductions:"0",advanceRecovery:"0",employerContributions:"0"});
 const [paymentAmount,setPaymentAmount]=useState("");
 const [paymentReference,setPaymentReference]=useState("");
 const t=(a:string,b:string)=>ar?a:b;
 const money=(minor:number)=>formatMinorUnits(minor,data?.currency??"SAR",ar?"ar":"en");
 const selected=data?.runs.find(r=>r.id===selectedRun);
 const remaining=selected?Math.max(0,selected.netMinor-selected.paidMinor):0;
 const canPay=!!selected&&["accrued","partially_paid"].includes(selected.status)&&remaining>0;
 const accountOptions=useMemo(()=>data?.accounts.filter(a=>["bank","cash_safe","cash_drawer"].includes(a.accountType))??[],[data]);
 async function call(command:Command){
  const result=await fetch("/api/customer/offers",{
   method:"POST",
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
   body:JSON.stringify({...scope,action:"operationalFinance",command}),
   cache:"no-store"
  });
  if(!result.ok)throw new Error(result.status===403?"denied":"request_failed");
  return result.json() as Promise<unknown>;
 }
 async function loadContractSalary(){
  if(!employeeId||busy||!data)return;
  const target=employeeId;setBusy(true);setNotice("");
  try{
   const result=employeeRecords.parse(await roomWork(token,scope,{action:"employeeRecords",command:{op:"read"}}));
   const employee=result.items.find(x=>x.id===target&&x.active);
   if(employee?.monthlyMinor==null||result.currency!==data.currency){setNotice(t("لا يوجد راتب أساسي مسجل بهذه العملة","No recorded base salary in this currency"));return;}
   const digits=new Intl.NumberFormat("en",{style:"currency",currency:data.currency}).resolvedOptions().maximumFractionDigits??2;
   setAmounts(a=>({...a,base:(employee.monthlyMinor!/10**digits).toFixed(digits)}));
  }catch{setNotice(t("تعذر تحميل الراتب أو لا توجد صلاحية","Unable to load salary or access denied"));}
  finally{setBusy(false);}
 }
 async function read(runId=selectedRun){
  const next=response.parse(await call({op:"payrollRead",...(runId?{runId}:{})}));
  setData(next);
  if(!employeeId&&next.employees[0])setEmployeeId(next.employees[0].userId);
  if(!accountId&&next.accounts[0])setAccountId(next.accounts[0].id);
  if(runId)setSelectedRun(runId);
  else if(!selectedRun&&next.runs[0])setSelectedRun(next.runs[0].id);
  return next;
 }
 async function load(){
  if(busy)return;
  setBusy(true);setNotice("");
  try{
   const loaded=await read("");
   const latest=loaded.runs[0];
   if(latest){
    setSelectedRun(latest.id);
    await read(latest.id);
   }
  }
  catch{setNotice(t("تعذر تحميل مسيرات الرواتب أو لا توجد صلاحية موارد بشرية/مالية.","Unable to load payroll or payroll access is not granted."));}
  finally{setBusy(false);}
 }
 async function submit(command:Command,runId=selectedRun){
  if(busy)return;
  setBusy(true);setNotice("");
  try{
   const saved=z.object({ok:z.literal(true),id:s}).parse(await call({...command,requestId:crypto.randomUUID()}));
   const nextRunId=runId===""?saved.id:runId;
   await read(nextRunId);
   if(nextRunId)setSelectedRun(nextRunId);
   setNotice(t("تم حفظ العملية بنجاح.","Payroll action saved."));
  }catch(error){
   setNotice(error instanceof Error&&error.message==="denied"
    ?t("تم رفض العملية بسبب الصلاحيات أو مراجعة مستقلة مطلوبة.","The action was denied by access or independent-review controls.")
    :t("لم يتأكد الحفظ. راجع المسير قبل إعادة المحاولة.","Save was not confirmed. Review the payroll run before retrying."));
  }finally{setBusy(false);}
 }
 useEffect(()=>{void load();},[]);
 function addLine(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const v={base:0,allowances:0,overtime:0,incentives:0,deductions:0,advanceRecovery:0,employerContributions:0};
  try{
   const keys=Object.keys(amounts) as Array<keyof typeof amounts>;
   for(const key of keys){
    const parsed=parseMoneyToMinorUnits(amounts[key],data?.currency??"");
    if(parsed===null||parsed<0)throw new Error("amount");
    v[key]=parsed;
   }
   if(!employeeId||!selectedRun)throw new Error("selection");
   void submit({op:"setPayrollLine",runId:selectedRun,employeeId,
    baseMinor:v.base,allowancesMinor:v.allowances,overtimeMinor:v.overtime,
    incentivesMinor:v.incentives,deductionsMinor:v.deductions,
    advanceRecoveryMinor:v.advanceRecovery,employerContributionsMinor:v.employerContributions});
  }catch{setNotice(t("راجع المبالغ والموظف المختار.","Check the amounts and selected employee."));}
 }
 function pay(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const amount=parseMoneyToMinorUnits(paymentAmount,data?.currency??"");
  if(amount===null||amount<=0||amount>remaining||!accountId||!paymentReference.trim()){
   setNotice(t("المبلغ أو الحساب أو مرجع الصرف غير صحيح.","Check payment amount, account and reference."));return;
  }
  void submit({op:"payrollPayment",runId:selectedRun,accountId,amountMinor:amount,reference:paymentReference.trim()});
  setPaymentAmount("");setPaymentReference("");
 }
 const statusLabel=(status:string)=>({
  draft:t("مسودة","Draft"),accrued:t("مستحق للصرف","Accrued"),
  partially_paid:t("صرف جزئي","Partially paid"),paid:t("مدفوع","Paid"),voided:t("ملغي","Voided")
 }[status]??status);
 const field=(key:keyof typeof amounts,label:string,required=false)=><label className="grid gap-1 text-sm"><span>{label}</span><input className={input} type="number" min="0" step="0.01" value={amounts[key]} required={required} onChange={e=>setAmounts(v=>({...v,[key]:e.target.value}))}/></label>;

 return <section className="space-y-4" dir={ar?"rtl":"ltr"}>
  <header className="flex flex-wrap items-start justify-between gap-3">
   <div><h2 className="text-xl font-semibold">{t("مسيرات الرواتب","Payroll runs")}</h2>
    <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t("الراتب يُثبت كمصروف عند الاعتماد، ثم تُسجل دفعاته من الصندوق أو البنك بشكل منفصل. الضرائب والتأمينات النظامية ليست محسوبة تلقائيًا.","Payroll cost is recognized once at accrual; payments are recorded separately from a cash or bank account. Statutory tax and social-insurance calculations are not automated.")}</p>
   </div>
   <button className={btn} type="button" disabled={busy} onClick={()=>void load()}>{t("تحديث","Refresh")}</button>
  </header>
  {notice&&<p role="status" className="rounded-lg border p-3 text-sm">{notice}</p>}
  <div className={panel}>
   <h3 className="font-semibold">{t("إنشاء مسير جديد","Create a payroll run")}</h3>
   <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={e=>{e.preventDefault();if(periodEnd<periodStart){setNotice(t("نهاية الفترة لا يمكن أن تسبق بدايتها.","Period end cannot precede period start."));return;}void submit({op:"createPayrollRun",periodStart,periodEnd},"");}}>
    <label className="grid gap-1 text-sm">{t("من تاريخ","Period start")}<input className={input} type="date" value={periodStart} onChange={e=>setPeriodStart(e.target.value)} required/></label>
    <label className="grid gap-1 text-sm">{t("إلى تاريخ","Period end")}<input className={input} type="date" min={periodStart} value={periodEnd} onChange={e=>setPeriodEnd(e.target.value)} required/></label>
    <button className="h-10 self-end rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50" disabled={busy}>{t("إنشاء المسير","Create run")}</button>
   </form>
  </div>
  <div className="grid gap-3 xl:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.6fr)]">
   <div className={panel}>
    <h3 className="font-semibold">{t("المسيرات السابقة","Payroll history")}</h3>
    {!data?.runs.length&&<p className="text-sm text-muted-foreground">{t("لا توجد مسيرات مسجلة بعد.","No payroll runs recorded yet.")}</p>}
    <div className="space-y-2">
     {data?.runs.map(run=><button key={run.id} type="button" onClick={()=>{setSelectedRun(run.id);void read(run.id);}} className={"w-full rounded-lg border p-3 text-start "+(selectedRun===run.id?"border-primary bg-primary/5":"hover:bg-muted/40")}>
      <div className="flex items-center justify-between gap-2"><strong className="text-sm">{run.periodStart} — {run.periodEnd}</strong><span className="text-xs">{statusLabel(run.status)}</span></div>
      <div className="mt-2 flex justify-between gap-2 text-sm"><span>{t("صافي المستحق","Net payable")}</span><strong className="tabular-nums">{money(run.netMinor)}</strong></div>
      <p className="mt-1 text-xs text-muted-foreground">{run.employeeCount} · {t("موظف","employees")} · {t("مدفوع","Paid")}: {money(run.paidMinor)}</p>
     </button>)}
    </div>
   </div>
   <div className={panel}>
    {!selected?<p className="text-sm text-muted-foreground">{t("اختر مسيرًا من القائمة أو أنشئ مسيرًا جديدًا.","Select a payroll run or create a new one.")}</p>:<>
     <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-semibold">{t("تفاصيل مسير الرواتب","Payroll run details")}</h3><p className="text-sm text-muted-foreground">{selected.periodStart} — {selected.periodEnd} · {statusLabel(selected.status)}</p></div>
      {selected.status==="draft"&&<button className={btn} type="button" disabled={busy} onClick={()=>void submit({op:"approvePayrollRun",runId:selected.id,reason:"Approved after payroll review"})}>{t("اعتماد وإثبات المصروف","Approve & accrue")}</button>}
     </div>
     <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {[[t("إجمالي الرواتب","Gross salaries"),selected.grossMinor],[t("الاستقطاعات","Deductions"),selected.deductionsMinor],[t("صافي المستحق","Net payable"),selected.netMinor],[t("تكلفة الرواتب","Payroll cost"),selected.costMinor]].map(([label,value])=><div key={String(label)} className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{label}</p><strong className="mt-1 block text-lg tabular-nums">{money(Number(value))}</strong></div>)}
     </div>
     {selected.status==="draft"&&<form className="space-y-3 rounded-lg border p-3" onSubmit={addLine}>
      <h4 className="font-medium">{t("إضافة أو تحديث موظف في المسير","Add or update an employee")}</h4>
      <label className="grid gap-1 text-sm">{t("الموظف","Employee")}<select className={input} value={employeeId} disabled={busy} onChange={e=>{setEmployeeId(e.target.value);setAmounts(a=>({...a,base:""}))}} required><option value="">{t("اختر الموظف","Select employee")}</option>{data?.employees.map(emp=><option key={emp.userId} value={emp.userId}>{emp.displayName}</option>)}</select></label>
      <button className={btn} type="button" disabled={busy||!employeeId} onClick={()=>void loadContractSalary()}>{t("استخدم الراتب من ملف الموظف","Use salary from employee profile")}</button>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
       {field("base",t("الراتب الأساسي","Base salary"),true)}
       {field("allowances",t("البدلات","Allowances"))}
       {field("overtime",t("العمل الإضافي","Overtime"))}
       {field("incentives",t("الحوافز","Incentives"))}
       {field("deductions",t("الاستقطاعات العامة","Other deductions"))}
       {field("advanceRecovery",t("استرداد سلفة","Advance recovery"))}
       {field("employerContributions",t("تكاليف صاحب العمل الإضافية","Employer contributions"))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{t("صافي المستحق = الأساسي + البدلات + الإضافي + الحوافز − الاستقطاعات − استرداد السلف.","Net payable = base + allowances + overtime + incentives − deductions − advance recovery.")}</p><button className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground" disabled={busy}>{t("حفظ بيانات الموظف","Save employee line")}</button></div>
     </form>}
     <div className="overflow-x-auto"><table className="w-full min-w-[730px] text-sm"><thead><tr className="border-b text-start"><th className="p-2 text-start">{t("الموظف","Employee")}</th><th className="p-2 text-end">{t("الأساسي","Base")}</th><th className="p-2 text-end">{t("البدلات/الإضافي","Extras")}</th><th className="p-2 text-end">{t("الاستقطاعات","Deductions")}</th><th className="p-2 text-end">{t("صافي المستحق","Net")}</th></tr></thead><tbody>{data?.lines.map(line=><tr key={line.id} className="border-b"><td className="p-2">{line.employeeName}</td><td className="p-2 text-end tabular-nums">{money(line.baseMinor)}</td><td className="p-2 text-end tabular-nums">{money(line.allowancesMinor+line.overtimeMinor+line.incentivesMinor)}</td><td className="p-2 text-end tabular-nums">{money(line.deductionsMinor+line.advanceRecoveryMinor)}</td><td className="p-2 text-end tabular-nums">{money(line.netMinor)}</td></tr>)}</tbody></table></div>
     {canPay&&<form className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={pay}>
      <h4 className="font-medium sm:col-span-2 xl:col-span-4">{t("صرف راتب كامل أو جزئي","Record full or partial salary payment")}</h4>
      <p className="text-sm">{t("المتبقي للصرف","Remaining payable")}: <strong>{money(remaining)}</strong></p>
      <label className="grid gap-1 text-sm">{t("حساب الصرف","Pay from account")}<select className={input} value={accountId} onChange={e=>setAccountId(e.target.value)} required><option value="">{t("اختر الحساب","Select account")}</option>{accountOptions.map(a=><option key={a.id} value={a.id}>{a.name} · {money(a.balanceMinor)}</option>)}</select></label>
      <label className="grid gap-1 text-sm">{t("المبلغ","Amount")}<input className={input} type="number" step="0.01" min="0.01" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} required/></label>
      <label className="grid gap-1 text-sm">{t("مرجع الصرف","Payment reference")}<input className={input} value={paymentReference} onChange={e=>setPaymentReference(e.target.value)} maxLength={120} required/></label>
      <button className="h-10 self-end rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground" disabled={busy}>{t("تسجيل دفعة","Record payment")}</button>
     </form>}
    </>}
   </div>
  </div>
 </section>;
}
