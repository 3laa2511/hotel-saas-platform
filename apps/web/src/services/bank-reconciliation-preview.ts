import type {FolioRecord} from "@/services/folios";
import type {ReceivablesPreviewState} from "@/services/accounts-receivable-preview";
import {getCurrencyMetadata} from "@/services/money";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
export type ReconciliationMethod="bank_transfer"|"card_pos";
export interface ReconciliationReceipt {key:string;method:ReconciliationMethod;reference:string;amountMinor:number}
export interface StatementRow {id:string;propertyId:string;currency:string;method:ReconciliationMethod;reference:string;date:string;amountMinor:number;status:"unmatched"|"proposed"|"matched"|"exception";receiptKey?:string;recordedBy:string;proposedBy?:string;events:{actor:string;at:string;action:string;reason:string}[]}
type Context={propertyId:string;currency:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string};
const norm=(s:string)=>s.trim().toLowerCase();
const permitted=(c:Context)=>c.allowed&&!!c.propertyId&&!!c.actor&&c.activeStaffIds.includes(c.actor)&&!!getCurrencyMetadata(c.currency)&&Number.isFinite(Date.parse(c.at));
const scoped=(r:StatementRow,c:Context)=>r.propertyId===c.propertyId&&r.currency===c.currency;
const supported=(m:string):m is ReconciliationMethod=>m==="bank_transfer"||m==="card_pos";
export function reconciliationReceipts(propertyId:string,currency:string,folios:readonly FolioRecord[],ar:ReceivablesPreviewState):ReconciliationReceipt[]{
 const result:ReconciliationReceipt[]=[];
 for(const f of folios.filter(f=>f.propertyId===propertyId&&f.currency===currency))for(const p of f.payments){
 if(supported(p.method)&&((p.method==="bank_transfer"&&p.status==="verified_preview")||(p.method==="card_pos"&&p.status==="received_preview"))&&p.reference?.trim()&&Number.isSafeInteger(p.amountPiasters)&&p.amountPiasters>0)result.push({key:"folio:"+f.id+":"+p.id,method:p.method,reference:p.reference.trim(),amountMinor:p.amountPiasters});
 }
 if(ar.propertyId===propertyId)for(const p of ar.payments){
 if(supported(p.method)&&p.status==="confirmed"&&p.reference?.trim()&&Number.isSafeInteger(p.amountMinor)&&p.amountMinor>0&&ar.invoices.some(i=>i.id===p.invoiceId&&i.propertyId===propertyId&&i.currency===currency&&i.status!=="voided")&&!(ar.refunds??[]).some(r=>r.paymentId===p.id))result.push({key:"ar:"+p.invoiceId+":"+p.id,method:p.method,reference:p.reference.trim(),amountMinor:p.amountMinor});
 }
 return result;
}
export function addStatementRow(rows:readonly StatementRow[],c:Context,d:{id:string;method:ReconciliationMethod;reference:string;date:string;amountMinor:number}):StatementRow[]|null{
 if(!permitted(c)||!d.id.trim()||!supported(d.method)||!d.reference.trim()||d.reference.length>120||!isValidCalendarDate(d.date)||!Number.isSafeInteger(d.amountMinor)||d.amountMinor<=0||rows.some(r=>r.id===d.id||scoped(r,c)&&r.method===d.method&&norm(r.reference)===norm(d.reference)))return null;
 return [...rows,{...d,reference:d.reference.trim(),propertyId:c.propertyId,currency:c.currency,status:"unmatched",recordedBy:c.actor,events:[{actor:c.actor,at:c.at,action:"recorded",reason:"Sample statement entry"}]}];
}
export function reconciliationCandidates(row:StatementRow,receipts:readonly ReconciliationReceipt[]){
 return receipts.filter(p=>p.method===row.method&&norm(p.reference)===norm(row.reference));
}
export function isCurrentReconciliation(row:StatementRow,receipts:readonly ReconciliationReceipt[]){
 const candidates=reconciliationCandidates(row,receipts);
 return row.status==="matched"&&candidates.length===1&&candidates[0]?.key===row.receiptKey&&candidates[0].amountMinor===row.amountMinor;
}
export function changeReconciliation(rows:readonly StatementRow[],c:Context,id:string,action:"propose"|"approve"|"exception"|"reopen",reason:string,receipts:readonly ReconciliationReceipt[]):StatementRow[]|null{
 const row=rows.find(r=>r.id===id&&scoped(r,c));
 if(!permitted(c)||!row||!reason.trim()||reason.length>500)return null;
 const candidates=reconciliationCandidates(row,receipts),p=candidates.length===1?candidates[0]:undefined;
 const free=p&&!rows.some(r=>r.id!==id&&scoped(r,c)&&["proposed","matched"].includes(r.status)&&r.receiptKey===p.key);
 const exact=free&&p.amountMinor===row.amountMinor;
 let next:StatementRow;
 if(action==="propose"){if(row.status!=="unmatched"||!exact||!p)return null;next={...row,status:"proposed",receiptKey:p.key,proposedBy:c.actor};}
 else if(action==="approve"){if(row.status!=="proposed"||!exact||!p||row.receiptKey!==p.key||!row.proposedBy||row.proposedBy===c.actor||row.recordedBy===c.actor)return null;next={...row,status:"matched"};}
 else if(action==="exception"){if(!["unmatched","proposed"].includes(row.status))return null;next={...row,status:"exception"};delete next.receiptKey;delete next.proposedBy;}
 else {if(!["matched","exception","proposed"].includes(row.status)||row.events.at(-1)?.actor===c.actor)return null;next={...row,status:"unmatched"};delete next.receiptKey;delete next.proposedBy;}
 return rows.map(r=>r===row?{...next,events:[...r.events,{actor:c.actor,at:c.at,action,reason:reason.trim()}]}:r);
}
