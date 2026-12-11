import {buildJournalEntryDraft,isChartAccountPostingEligible,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {financeActorAllowed,isLocalPeriodOpen,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import {isCurrentReconciliation,type StatementRow,type ReconciliationReceipt,type ReconciliationMethod} from "@/services/bank-reconciliation-preview";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
export type SettlementMapping={id:string;propertyId:string;currency:string;method:ReconciliationMethod;bankAccountId:string;clearingAccountId:string;feeAccountId:string;effectiveFrom:string;status:"draft"|"approved";createdBy:string;createdAt:string;reason:string;approvedBy?:string;approvedAt?:string;approvalReason?:string};
type Input={accounts:readonly ChartAccountPreview[];mappings:readonly SettlementMapping[]};
const allowed=(c:FinanceContext)=>financeActorAllowed(c)&&["propertyManager","financeDirector"].includes(c.role);
function accountsValid(m:SettlementMapping,accounts:readonly ChartAccountPreview[],date:string){
 const ids=[m.bankAccountId,m.clearingAccountId,...(m.feeAccountId?[m.feeAccountId]:[])];
 return new Set(ids).size===ids.length&&ids.every((id,i)=>accounts.filter(a=>a.id===id&&a.type===(i===2?"expense":"asset")&&isChartAccountPostingEligible(a,date,m.propertyId)).length===1);
}
export function createSettlementMapping(c:FinanceContext,input:Input,d:{id:string;method:ReconciliationMethod;bankAccountId:string;clearingAccountId:string;feeAccountId:string;effectiveFrom:string;reason:string}):SettlementMapping|null{
 if(!allowed(c)||!d.id.trim()||!["bank_transfer","card_pos"].includes(d.method)||!isValidCalendarDate(d.effectiveFrom)||!d.reason.trim()||d.reason.length>500||input.mappings.some(m=>m.id===d.id||m.propertyId===c.propertyId&&m.currency===c.currency&&m.method===d.method))return null;
 const m:SettlementMapping={...d,propertyId:c.propertyId,currency:c.currency,status:"draft",createdBy:c.actorId,createdAt:c.at,reason:d.reason.trim()};
 return accountsValid(m,input.accounts,m.effectiveFrom)?m:null;
}
export function approveSettlementMapping(c:FinanceContext,input:Input,id:string,reason:string):SettlementMapping|null{
 const m=input.mappings.find(x=>x.id===id&&x.propertyId===c.propertyId&&x.currency===c.currency);
 if(!allowed(c)||!m||m.status!=="draft"||m.createdBy===c.actorId||!reason.trim()||reason.length>500||!accountsValid(m,input.accounts,m.effectiveFrom))return null;
 return {...m,status:"approved",approvedBy:c.actorId,approvedAt:c.at,approvalReason:reason.trim()};
}
export const settlementSourcePrefix="reconciliation:";
type Sources=Input&{rows:readonly StatementRow[];receipts:readonly ReconciliationReceipt[];entries:readonly JournalEntry[];periods:readonly LocalPeriod[]};
function resolve(c:FinanceContext,input:Sources,rowId:string){
 const row=input.rows.find(r=>r.id===rowId&&r.propertyId===c.propertyId&&r.currency===c.currency);
 if(!row||!isCurrentReconciliation(row,input.receipts)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,row.date))return null;
 const found=input.mappings.filter(m=>m.propertyId===c.propertyId&&m.currency===c.currency&&m.method===row.method&&m.status==="approved"&&m.approvedBy&&m.approvedBy!==m.createdBy&&m.effectiveFrom<=row.date);
 const m=found[0],fee=row.feeMinor??0,net=row.netMinor??row.amountMinor;
 if(found.length!==1||!m||!accountsValid(m,input.accounts,row.date)||fee>0&&!m.feeAccountId||!Number.isSafeInteger(net)||!Number.isSafeInteger(fee)||net<=0||fee<0||net+fee!==row.amountMinor)return null;
 return {row,m,fee,net};
}
export function generateSettlementDraft(c:FinanceContext,input:Sources,rowId:string,id:string):JournalEntry|null{
 if(!allowed(c))return null;
 const resolved=resolve(c,input,rowId);if(!resolved)return null;
 const {row,m,fee,net}=resolved,memo="Mapping "+m.id;
 const draft=buildJournalEntryDraft({id,propertyId:c.propertyId,currency:c.currency,entryDate:row.date,description:"Settlement preview "+row.reference,sourceReference:settlementSourcePrefix+row.id,createdBy:c.actorId,createdAt:c.at,periodOpen:true,existingEntries:input.entries,lines:[{id:id+"-bank",accountId:m.bankAccountId,memo,debitPiasters:net,creditPiasters:0},...(fee?[{id:id+"-fee",accountId:m.feeAccountId,memo,debitPiasters:fee,creditPiasters:0}]:[]),{id:id+"-clearing",accountId:m.clearingAccountId,memo,debitPiasters:0,creditPiasters:row.amountMinor}]});
 return typeof draft==="string"?null:draft;
}
export function settlementDraftStillValid(c:FinanceContext,input:Sources,entry:JournalEntry):boolean{
 if(!entry.sourceReference.toLowerCase().startsWith(settlementSourcePrefix))return true;
 const expected=generateSettlementDraft(c,{...input,entries:input.entries.filter(e=>e.id!==entry.id)},entry.sourceReference.slice(settlementSourcePrefix.length),entry.id);
 return !!expected&&entry.propertyId===expected.propertyId&&entry.currency===expected.currency&&entry.entryDate===expected.entryDate&&entry.sourceReference===expected.sourceReference&&JSON.stringify(entry.lines)===JSON.stringify(expected.lines);
}
