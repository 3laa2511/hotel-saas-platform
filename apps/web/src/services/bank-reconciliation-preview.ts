import type {FolioRecord} from "@/services/folios";
import type {ReceivablesPreviewState} from "@/services/accounts-receivable-preview";
import {getCurrencyMetadata} from "@/services/money";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
export type ReconciliationMethod="bank_transfer"|"card_pos";
export interface ReconciliationReceipt {key:string;method:ReconciliationMethod;reference:string;amountMinor:number}
export interface StatementRow {id:string;propertyId:string;currency:string;method:ReconciliationMethod;reference:string;date:string;amountMinor:number;status:"unmatched"|"proposed"|"matched"|"exception";receiptKey?:string;batchReferences?:string[];feeMinor?:number;netMinor?:number;receiptEvidence?:{key:string;amountMinor:number}[];recordedBy:string;proposedBy?:string;events:{actor:string;at:string;action:string;reason:string}[]}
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
export function addStatementRow(rows:readonly StatementRow[],c:Context,d:{id:string;method:ReconciliationMethod;reference:string;date:string;amountMinor:number;batchReferences?:string[];feeMinor?:number;netMinor?:number}):StatementRow[]|null{
 if(!permitted(c)||!d.id.trim()||!supported(d.method)||!d.reference.trim()||d.reference.length>120||!isValidCalendarDate(d.date)||!Number.isSafeInteger(d.amountMinor)||d.amountMinor<=0||rows.some(r=>r.id===d.id||scoped(r,c)&&r.method===d.method&&norm(r.reference)===norm(d.reference)))return null;
 const refs=d.batchReferences?.map(x=>x.trim())??[];
 const fee=d.feeMinor??0,net=d.netMinor??d.amountMinor;
 if(!Number.isSafeInteger(fee)||fee<0||!Number.isSafeInteger(net)||net<=0||d.amountMinor-fee!==net||refs.length>100||refs.some(x=>!x||x.length>120)||new Set(refs.map(norm)).size!==refs.length||(refs.length>0&&d.method!=="card_pos")||(!refs.length&&fee!==0))return null;
 return [...rows,{...d,batchReferences:refs,feeMinor:fee,netMinor:net,reference:d.reference.trim(),propertyId:c.propertyId,currency:c.currency,status:"unmatched",recordedBy:c.actor,events:[{actor:c.actor,at:c.at,action:"recorded",reason:"Sample statement entry"}]}];
}
export function reconciliationCandidates(row:StatementRow,receipts:readonly ReconciliationReceipt[]){
 const refs=row.batchReferences?.length?row.batchReferences:[row.reference];
 return receipts.filter(p=>p.method===row.method&&refs.some(ref=>norm(p.reference)===norm(ref)));
}
function exactEvidence(row:StatementRow,receipts:readonly ReconciliationReceipt[]){
 const refs=row.batchReferences?.length?row.batchReferences:[row.reference],candidates=reconciliationCandidates(row,receipts);
 if(candidates.length!==refs.length||refs.some(ref=>candidates.filter(p=>norm(p.reference)===norm(ref)).length!==1)||new Set(candidates.map(p=>p.key)).size!==candidates.length||candidates.some(p=>!Number.isSafeInteger(p.amountMinor)||p.amountMinor<=0))return null;
 const gross=candidates.reduce((n,p)=>n+p.amountMinor,0);
 if(!Number.isSafeInteger(gross)||gross!==row.amountMinor||gross-(row.feeMinor??0)!==(row.netMinor??row.amountMinor))return null;
 return candidates.map(p=>({key:p.key,amountMinor:p.amountMinor})).sort((a,b)=>a.key.localeCompare(b.key));
}
const keys=(row:StatementRow)=>row.receiptEvidence?.map(p=>p.key)??(row.receiptKey?[row.receiptKey]:[]);
function evidenceMatches(row:StatementRow,evidence:{key:string;amountMinor:number}[]){
 return row.receiptEvidence?JSON.stringify(row.receiptEvidence)===JSON.stringify(evidence):evidence.length===1&&evidence[0]?.key===row.receiptKey;
}
export function isCurrentReconciliation(row:StatementRow,receipts:readonly ReconciliationReceipt[]){
 const evidence=exactEvidence(row,receipts);
 return row.status==="matched"&&!!evidence&&evidenceMatches(row,evidence);
}
export function changeReconciliation(rows:readonly StatementRow[],c:Context,id:string,action:"propose"|"approve"|"exception"|"reopen",reason:string,receipts:readonly ReconciliationReceipt[]):StatementRow[]|null{
 const row=rows.find(r=>r.id===id&&scoped(r,c));
 if(!permitted(c)||!row||!reason.trim()||reason.length>500)return null;
 const evidence=exactEvidence(row,receipts);
 const free=!!evidence&&!rows.some(r=>r.id!==id&&scoped(r,c)&&["proposed","matched"].includes(r.status)&&keys(r).some(k=>evidence.some(p=>p.key===k)));
 let next:StatementRow;
 if(action==="propose"){if(row.status!=="unmatched"||!free||!evidence)return null;next={...row,status:"proposed",receiptEvidence:evidence,proposedBy:c.actor};if(evidence.length===1)next.receiptKey=evidence[0]!.key;}
 else if(action==="approve"){if(row.status!=="proposed"||!free||!evidence||!evidenceMatches(row,evidence)||!row.proposedBy||row.proposedBy===c.actor||row.recordedBy===c.actor)return null;next={...row,status:"matched"};}
 else if(action==="exception"){if(!["unmatched","proposed"].includes(row.status))return null;next={...row,status:"exception"};delete next.receiptKey;delete next.receiptEvidence;delete next.proposedBy;}
 else {if(!["matched","exception","proposed"].includes(row.status)||row.events.at(-1)?.actor===c.actor)return null;next={...row,status:"unmatched"};delete next.receiptKey;delete next.receiptEvidence;delete next.proposedBy;}
 return rows.map(r=>r===row?{...next,events:[...r.events,{actor:c.actor,at:c.at,action,reason:reason.trim()}]}:r);
}
