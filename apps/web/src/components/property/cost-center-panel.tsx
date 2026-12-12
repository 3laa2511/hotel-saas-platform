import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useLocalFinanceLedger} from "@/providers/local-finance-ledger-provider";
import {getPropertyLocalDate} from "@/services/reservation-booking";
import {formatMinorUnits} from "@/services/money";
import {STAFF_DEPARTMENTS,type StaffDepartmentId} from "@/services/staff";
import {financeActorAllowed,isLocalPeriodOpen} from "@/services/local-finance-ledger";
import {costCenterReport,proposeCostAllocation,reviewCostAllocation,type CostAllocation} from "@/services/cost-center-preview";

export function CostCenterPanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,property,previewRole,workspace,canAccess}=useWorkspace();
 const {staff,activeEmployeeId,setActiveEmployeeId}=useStaffWorkPreview();
 const {accounts,entries,periods,costAllocations,setCostAllocations}=useLocalFinanceLedger();
 const currency=property?.currency??"";
 const [month,setMonth]=useState(()=>getPropertyLocalDate(new Date(),property?.timeZone).slice(0,7));
 const [selected,setSelected]=useState(""),[department,setDepartment]=useState<StaffDepartmentId>("PILOT-FRONT"),[reason,setReason]=useState(""),[notice,setNotice]=useState("");
 if(!canAccess("folios")||!["property","company"].includes(workspace)||!["propertyManager","financeDirector"].includes(previewRole))return null;
 const ctx=()=>({propertyId,currency,role:previewRole,actorId:activeEmployeeId,staff,at:new Date().toISOString()});
 const input={propertyId,currency,month,accounts,entries,periods,allocations:costAllocations};
 const report=costCenterReport(input);
 const rows=costAllocations.filter(a=>a.propertyId===propertyId&&a.currency===currency&&a.month===month);
 const active=staff.filter(s=>s.propertyId===propertyId&&s.employmentStatus==="active"&&s.accountStatus==="active");
 const key=(entryId:string,lineId:string)=>JSON.stringify([entryId,lineId]);
 const available=report?.lines.filter(l=>!rows.some(a=>a.entryId===l.entryId&&a.lineId===l.lineId&&a.status!=="rejected"))??[];
 const chosen=available.find(l=>key(l.entryId,l.lineId)===selected);
 const allowed=financeActorAllowed(ctx())&&isLocalPeriodOpen(periods,propertyId,currency,month+"-01")&&report!==null;
 const money=(n:number)=>formatMinorUnits(n,currency,locale);
 const name=(id:StaffDepartmentId)=>STAFF_DEPARTMENTS.find(d=>d.id===id)?.[locale]??id;
 const save=(next:CostAllocation[]|null)=>{if(next){setCostAllocations(next);setReason("");setSelected("");}setNotice(next?(ar?"تم التسجيل في المعاينة المحلية":"Recorded in local preview"):(ar?"تعذر الإجراء، تحقق من الفترة والقيد والصلاحيات":"Rejected: check period, journal and reviewer"));};
 const cls="h-10 w-full rounded-md border bg-background px-2 text-sm";
 return <section className="panel space-y-4 p-4" data-testid="cost-center-preview">
 <h2 className="font-semibold">{ar?"مراكز التكلفة حسب القسم":"Department cost centers"}</h2>
 <p className="text-xs text-muted-foreground">{ar?"تخصيص تحليلي كامل لبند مصروف مرحل إلى قسم واحد، بمراجعة مستقلة. لا يغير القيد المحاسبي ولا يفترض توزيعات تلقائية.":"Analytical allocation of a whole posted expense line to one department, with independent review. Does not modify the journal or infer allocations."}</p>
 <div className="grid gap-3 sm:grid-cols-2">
 <label>{ar?"الشهر":"Cost center month"}<Input type="month" value={month} onChange={e=>{setMonth(e.target.value);setSelected("");}}/></label>
 <label>{ar?"الموظف التجريبي":"Cost allocation actor"}<select className={cls} value={activeEmployeeId} onChange={e=>setActiveEmployeeId(e.target.value)}><option value="">—</option>{active.map(s=><option key={s.employeeId} value={s.employeeId}>{s.name[locale]}</option>)}</select></label>
 <label>{ar?"بند المصروف المرحل":"Posted expense line"}<select className={cls} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">—</option>{available.map(l=><option key={key(l.entryId,l.lineId)} value={key(l.entryId,l.lineId)}>{l.date} · {l.code} · {l.entryId}/{l.lineId} · {money(l.amountMinor)}</option>)}</select></label>
 <label>{ar?"القسم":"Department"}<select className={cls} value={department} onChange={e=>setDepartment(e.target.value as StaffDepartmentId)}>{STAFF_DEPARTMENTS.map(d=><option key={d.id} value={d.id}>{d[locale]}</option>)}</select></label>
 <label>{ar?"سبب التخصيص أو المراجعة":"Allocation or review reason"}<Input value={reason} onChange={e=>setReason(e.target.value)} maxLength={500}/></label>
 <Button disabled={!allowed||!chosen||!reason.trim()} onClick={()=>{if(chosen)save(proposeCostAllocation(ctx(),input,{month,entryId:chosen.entryId,lineId:chosen.lineId,departmentId:department,reason}));}}>{ar?"اقتراح تخصيص":"Propose allocation"}</Button>
 </div>
 {!isLocalPeriodOpen(periods,propertyId,currency,month+"-01")&&<p className="text-xs text-muted-foreground">{ar?"يجب فتح الفترة لإجراء التخصيص أو المراجعة.":"Open the period to propose or review allocations."}</p>}
 {rows.map((a,i)=><article key={key(a.entryId,a.lineId)+":"+i} className="space-y-2 rounded-md border p-3 text-sm"><p className="break-words">{name(a.departmentId)} · {a.entryId}/{a.lineId} · {money(a.amountMinor)} · {a.status==="pending"?(ar?"بانتظار المراجعة":"Pending"):a.status==="approved"?(ar?"معتمد":"Approved"):(ar?"مرفوض":"Rejected")}</p><p className="text-xs break-words text-muted-foreground">{a.createdBy} · {a.createdAt} · {a.reason}</p>{a.reviewedBy&&<p className="text-xs break-words text-muted-foreground">{a.reviewedBy} · {a.reviewedAt} · {a.reviewReason}</p>}{a.status==="pending"&&<div className="flex flex-wrap gap-2"><Button size="sm" disabled={!allowed||a.createdBy===activeEmployeeId||!reason.trim()} onClick={()=>save(reviewCostAllocation(ctx(),input,{entryId:a.entryId,lineId:a.lineId,action:"approve",reason}))}>{ar?"اعتماد مستقل":"Independently approve"}</Button><Button size="sm" variant="outline" disabled={!allowed||a.createdBy===activeEmployeeId||!reason.trim()} onClick={()=>save(reviewCostAllocation(ctx(),input,{entryId:a.entryId,lineId:a.lineId,action:"reject",reason}))}>{ar?"رفض":"Reject"}</Button></div>}</article>)}
 {report===null?<p role="alert" className="text-sm text-destructive">{ar?"تعذر التقرير: تحقق من سلامة القيود والتخصيصات.":"Report unavailable: check journal and allocation integrity."}</p>:<div className="space-y-2" data-testid="cost-center-totals"><h3 className="font-semibold text-sm">{ar?"صافي المصروفات المرحلة":"Net posted expenses"}</h3><p>{ar?"الإجمالي":"Total"}: {money(report.total)} · {ar?"المخصص":"Allocated"}: {money(report.allocated)} · {ar?"غير المخصص":"Unallocated"}: {money(report.unallocated)}</p>{report.rows.map(r=><div key={r.departmentId} className="flex flex-wrap justify-between gap-2 rounded border p-2 text-sm"><span>{name(r.departmentId)}</span><span>{money(r.amountMinor)} ({r.lineCount})</span></div>)}</div>}
 {notice&&<p role="status">{notice}</p>}
 </section>;
}
