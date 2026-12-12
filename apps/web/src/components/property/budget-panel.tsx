import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useLocalFinanceLedger} from "@/providers/local-finance-ledger-provider";
import {getPropertyLocalDate} from "@/services/reservation-booking";
import {formatMinorUnits,parseMoneyToMinorUnits} from "@/services/money";
import {isChartAccountPostingEligible} from "@/services/accounting-ledger";
import {financeActorAllowed} from "@/services/local-finance-ledger";
import {createBudgetVersion,transitionBudget,budgetVariance,type BudgetVersion} from "@/services/budget-preview";
export function BudgetPanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,property,previewRole,workspace,canAccess}=useWorkspace();
 const {staff,activeEmployeeId,setActiveEmployeeId}=useStaffWorkPreview();
 const {accounts,entries,budgets,setBudgets}=useLocalFinanceLedger();
 const currency=property?.currency??"";
 const [month,setMonth]=useState(()=>getPropertyLocalDate(new Date(),property?.timeZone).slice(0,7)),[accountId,setAccount]=useState(""),[amount,setAmount]=useState(""),[reason,setReason]=useState(""),[notice,setNotice]=useState("");
 const ctx=()=>({propertyId,currency,role:previewRole,actorId:activeEmployeeId,staff,at:new Date().toISOString()});
 const allowed=canAccess("folios")&&["property","company"].includes(workspace)&&["propertyManager","financeDirector"].includes(previewRole);
 if(!allowed)return null;
 const active=staff.filter(s=>s.propertyId===propertyId&&s.employmentStatus==="active"&&s.accountStatus==="active");
 const eligible=accounts.filter(a=>["expense","revenue"].includes(a.type)&&isChartAccountPostingEligible(a,month+"-01",propertyId));
 const rows=budgets.filter(b=>b.propertyId===propertyId&&b.currency===currency&&b.month===month);
 const variance=budgetVariance({propertyId,currency,month,accounts,entries,budgets});
 const money=(n:number|null)=>n===null?"—":formatMinorUnits(n,currency,locale);
 const save=(next:BudgetVersion[]|null)=>{if(next){setBudgets(next);setReason("");}setNotice(next?(ar?"تم التسجيل في المعاينة المحلية":"Recorded in local preview"):(ar?"تعذر الإجراء: تحقق من الحساب والمبلغ والصلاحيات وحالة النسخة":"Rejected: check account, amount, actor and revision state"));return !!next;};
 const labels={draft:ar?"مسودة":"Draft",submitted:ar?"بانتظار الاعتماد":"Submitted",approved:ar?"معتمدة":"Approved",superseded:ar?"نسخة سابقة":"Superseded",rejected:ar?"مرفوضة":"Rejected"};
 const cls="h-10 w-full rounded-md border bg-background px-2 text-sm";
 const actorAllowed=financeActorAllowed(ctx());
 return <section className="panel space-y-4 p-4" data-testid="budget-preview"><h2 className="font-semibold">{ar?"الميزانية الشهرية ومقارنة الفعلي":"Monthly budget & actuals"}</h2><p className="text-xs text-muted-foreground">{ar?"معاينة ميزانية الفندق على مستوى الحساب والعملة. الفعلي من القيود المرحلة محليًا فقط، وليس من أوامر الشراء أو توقعات الإيراد. لا حظر تلقائي للصرف ولا حدود مفترضة.":"Property/account/currency preview. Actuals come only from locally posted journal movements, not purchase commitments or revenue forecasts. No automatic spending block or assumed thresholds."}</p>
 <div className="grid gap-3 sm:grid-cols-2"><label>{ar?"الشهر":"Budget month"}<Input type="month" value={month} onChange={e=>{setMonth(e.target.value);setAccount("");}}/></label><label>{ar?"الموظف التجريبي":"Budget preview actor"}<select aria-label={ar?"الموظف التجريبي":"Budget preview actor"} className={cls} value={activeEmployeeId} onChange={e=>setActiveEmployeeId(e.target.value)}><option value="">—</option>{active.map(s=><option key={s.employeeId} value={s.employeeId}>{s.name[locale]}</option>)}</select></label><label>{ar?"حساب الإيراد أو المصروف":"Budget account"}<select aria-label={ar?"حساب الإيراد أو المصروف":"Budget account"} className={cls} value={accountId} onChange={e=>setAccount(e.target.value)}><option value="">—</option>{eligible.map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label><label>{ar?"المبلغ المخطط":"Planned amount"} ({currency})<Input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>{ar?"سبب الإجراء":"Budget action reason"}<Input value={reason} onChange={e=>setReason(e.target.value)} maxLength={500}/></label><Button disabled={!actorAllowed||!accountId||!amount.trim()||!reason.trim()} onClick={()=>{const minor=parseMoneyToMinorUnits(amount,currency);if(save(minor===null?null:createBudgetVersion(ctx(),budgets,accounts,{id:crypto.randomUUID(),month,accountId,amountMinor:minor,reason})))setAmount("");}}>{ar?"إنشاء نسخة ميزانية":"Create budget revision"}</Button></div>
 {!eligible.length&&<p className="text-sm text-muted-foreground">{ar?"أضف حساب إيراد أو مصروف صالحًا في دليل الحسابات أولًا.":"Create an eligible revenue or expense account in the chart first."}</p>}
 {!rows.length&&<p className="text-sm text-muted-foreground">{ar?"لا توجد نسخ ميزانية لهذا الشهر.":"No budget revisions for this month."}</p>}
 {rows.map(b=><article key={b.id} className="space-y-2 rounded-md border p-3 text-sm"><p className="break-words">{accounts.find(a=>a.id===b.accountId)?.name??b.accountId} · {ar?"نسخة":"Revision"} {b.revision} · {labels[b.status]} · {money(b.amountMinor)}</p><div className="flex flex-wrap gap-2">{b.status==="draft"&&<Button size="sm" disabled={!actorAllowed||!reason.trim()||b.createdBy!==activeEmployeeId} onClick={()=>save(transitionBudget(ctx(),budgets,accounts,b.id,"submit",reason))}>{ar?"إرسال للمراجعة":"Submit budget"}</Button>}{b.status==="submitted"&&<><Button size="sm" disabled={!actorAllowed||!reason.trim()||b.createdBy===activeEmployeeId} onClick={()=>save(transitionBudget(ctx(),budgets,accounts,b.id,"approve",reason))}>{ar?"اعتماد مستقل":"Independently approve budget"}</Button><Button size="sm" variant="outline" disabled={!actorAllowed||!reason.trim()||b.createdBy===activeEmployeeId} onClick={()=>save(transitionBudget(ctx(),budgets,accounts,b.id,"reject",reason))}>{ar?"رفض النسخة":"Reject budget revision"}</Button></>}</div>{b.events.map((e,i)=><p key={i} className="text-xs break-words text-muted-foreground">{e.action} · {e.actor} · {e.at} · {e.reason}</p>)}</article>)}
 <h3 className="text-sm font-semibold">{ar?"مقارنة الميزانية المعتمدة بالفعلي":"Approved budget vs posted actuals"}</h3><p className="text-xs text-muted-foreground">{ar?"الفرق الموجب ملائم، والسالب غير ملائم. الحساب دون ميزانية لا يعامل كميزانية صفر.":"Positive variance is favorable; negative is unfavorable. Unbudgeted accounts are not treated as zero budgets."}</p>
 {variance===null?<p role="alert" className="text-sm text-destructive">{ar?"تعذر احتساب التقرير: راجع سلامة القيود والميزانيات.":"Report unavailable: check journal and budget integrity."}</p>:variance.length===0?<p className="text-sm text-muted-foreground">{ar?"لا توجد ميزانيات معتمدة أو حركات مرحلة.":"No approved budgets or posted activity."}</p>:<div className="space-y-2" data-testid="budget-variance">{variance.map(v=><article key={v.accountId} className="rounded border p-3 text-sm"><p className="font-medium break-words">{v.code} · {v.name}</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><p>{ar?"المخطط":"Budget"}: {money(v.budget)}</p><p>{ar?"الفعلي":"Actual"}: {money(v.actual)}</p><p>{ar?"الفرق":"Variance"}: {money(v.variance)}</p></div>{v.budget===null&&<p className="text-xs text-muted-foreground">{ar?"لا توجد ميزانية معتمدة":"No approved budget"}</p>}</article>)}</div>}{notice&&<p role="status">{notice}</p>}</section>;
}
