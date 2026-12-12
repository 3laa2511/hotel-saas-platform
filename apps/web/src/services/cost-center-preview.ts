import {buildLocalTrialBalance,financeActorAllowed,isLocalPeriodOpen,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import type {ChartAccountPreview,JournalEntry} from "@/services/accounting-ledger";
import {STAFF_DEPARTMENTS,type StaffDepartmentId} from "@/services/staff";
import {getCurrencyMetadata} from "@/services/money";

export interface CostAllocation {
 propertyId:string;currency:string;entryId:string;lineId:string;accountId:string;month:string;amountMinor:number;
 departmentId:StaffDepartmentId;status:"pending"|"approved"|"rejected";createdBy:string;createdAt:string;reason:string;
 reviewedBy?:string;reviewedAt?:string;reviewReason?:string;
}
type LedgerInput={propertyId:string;currency:string;month:string;accounts:readonly ChartAccountPreview[];entries:readonly JournalEntry[]};
type ControlInput={accounts:readonly ChartAccountPreview[];entries:readonly JournalEntry[];periods:readonly LocalPeriod[];allocations:readonly CostAllocation[]};
const allowed=(c:FinanceContext)=>financeActorAllowed(c)&&!!getCurrencyMetadata(c.currency)&&["propertyManager","financeDirector"].includes(c.role);
const validReason=(s:string)=>!!s.trim()&&s.length<=500;
const validDepartment=(id:string)=>STAFF_DEPARTMENTS.some(d=>d.id===id);
const monthValid=(s:string)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const inScope=(a:CostAllocation,c:{propertyId:string;currency:string})=>a.propertyId===c.propertyId&&a.currency===c.currency;
const lineKey=(entryId:string,lineId:string)=>JSON.stringify([entryId,lineId]);

/** Expense lines, including credits/reversals, from validated posted journal movements only. */
export function costExpenseLines(input:LedgerInput){
 if(!monthValid(input.month)||!getCurrencyMetadata(input.currency)||!buildLocalTrialBalance(input))return null;
 const result:{entryId:string;lineId:string;accountId:string;code:string;name:string;date:string;amountMinor:number}[]=[];
 for(const entry of input.entries.filter(e=>e.propertyId===input.propertyId&&e.currency===input.currency&&e.status==="posted"&&e.entryDate.slice(0,7)===input.month)){
  if(new Set(entry.lines.map(l=>l.id)).size!==entry.lines.length)return null;
  for(const line of entry.lines){
   const accounts=input.accounts.filter(a=>a.id===line.accountId&&(a.scope==="company"||a.propertyId===input.propertyId));
   const account=accounts[0];if(accounts.length!==1||!account)return null;
   if(account.type!=="expense")continue;
   const amountMinor=line.debitPiasters-line.creditPiasters;
   if(!Number.isSafeInteger(amountMinor))return null;
   result.push({entryId:entry.id,lineId:line.id,accountId:account.id,code:account.code,name:account.name,date:entry.entryDate,amountMinor});
  }
 }
 return result;
}
export function proposeCostAllocation(c:FinanceContext,input:ControlInput,d:{month:string;entryId:string;lineId:string;departmentId:StaffDepartmentId;reason:string}):CostAllocation[]|null{
 if(!allowed(c)||!validDepartment(d.departmentId)||!validReason(d.reason)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,d.month+"-01"))return null;
 const line=costExpenseLines({...input,...c,month:d.month})?.find(l=>l.entryId===d.entryId&&l.lineId===d.lineId);
 if(!line||input.allocations.some(a=>inScope(a,c)&&a.entryId===d.entryId&&a.lineId===d.lineId&&a.status!=="rejected"))return null;
 return [...input.allocations,{propertyId:c.propertyId,currency:c.currency,entryId:line.entryId,lineId:line.lineId,accountId:line.accountId,month:d.month,amountMinor:line.amountMinor,departmentId:d.departmentId,status:"pending",createdBy:c.actorId,createdAt:c.at,reason:d.reason.trim()}];
}
export function reviewCostAllocation(c:FinanceContext,input:ControlInput,d:{entryId:string;lineId:string;action:"approve"|"reject";reason:string}):CostAllocation[]|null{
 const matches=input.allocations.filter(a=>inScope(a,c)&&a.entryId===d.entryId&&a.lineId===d.lineId&&a.status!=="rejected");
 const a=matches[0];
 if(!allowed(c)||matches.length!==1||!a||a.status!=="pending"||a.createdBy===c.actorId||!validReason(d.reason)||!Number.isFinite(Date.parse(a.createdAt))||Date.parse(c.at)<Date.parse(a.createdAt)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,a.month+"-01"))return null;
 if(d.action==="approve"){
  const line=costExpenseLines({...input,...c,month:a.month})?.find(l=>l.entryId===a.entryId&&l.lineId===a.lineId);
  if(!line||line.accountId!==a.accountId||line.amountMinor!==a.amountMinor||!validDepartment(a.departmentId))return null;
 }
 return input.allocations.map(row=>row===a?{...a,status:d.action==="approve"?"approved":"rejected",reviewedBy:c.actorId,reviewedAt:c.at,reviewReason:d.reason.trim()}:row);
}
export function costCenterReport(input:LedgerInput&{allocations:readonly CostAllocation[]}){
 const lines=costExpenseLines(input);if(!lines)return null;
 const approved=input.allocations.filter(a=>inScope(a,input)&&a.month===input.month&&a.status==="approved");
 const byLine=new Map<string,CostAllocation>();
 for(const a of approved){
  const key=lineKey(a.entryId,a.lineId),line=lines.find(l=>lineKey(l.entryId,l.lineId)===key);
  if(byLine.has(key)||!line||a.accountId!==line.accountId||a.amountMinor!==line.amountMinor||!validDepartment(a.departmentId)||!a.reviewedBy||a.createdBy===a.reviewedBy||!Number.isFinite(Date.parse(a.createdAt))||!Number.isFinite(Date.parse(a.reviewedAt??""))||Date.parse(a.reviewedAt??"")<Date.parse(a.createdAt))return null;
  byLine.set(key,a);
 }
 const rows=STAFF_DEPARTMENTS.map(d=>({departmentId:d.id,amountMinor:0,lineCount:0}));
 let total=0,unallocated=0;
 for(const line of lines){
  total+=line.amountMinor;const a=byLine.get(lineKey(line.entryId,line.lineId));
  if(a){const row=rows.find(r=>r.departmentId===a.departmentId);if(!row)return null;row.amountMinor+=line.amountMinor;row.lineCount++;if(!Number.isSafeInteger(row.amountMinor))return null;}
  else unallocated+=line.amountMinor;
  if(!Number.isSafeInteger(total)||!Number.isSafeInteger(unallocated))return null;
 }
 const allocated=total-unallocated;if(!Number.isSafeInteger(allocated))return null;
 return {rows,total,allocated,unallocated,lines:lines.map(l=>({...l,departmentId:byLine.get(lineKey(l.entryId,l.lineId))?.departmentId??null}))};
}
