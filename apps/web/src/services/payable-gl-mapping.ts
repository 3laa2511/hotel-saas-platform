import {buildJournalEntryDraft,isChartAccountPostingEligible,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {financeActorAllowed,isLocalPeriodOpen,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import type {ProcurementState,SupplierPaymentMethod} from "@/services/procurement-preview";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";

export const payableKinds=["invoice","cash","bank_transfer","card_pos","instapay_wallet"] as const;
export type PayableKind=typeof payableKinds[number];
export type PayableMapping={id:string;propertyId:string;currency:string;kind:PayableKind;supplierId:string;debitAccountId:string;creditAccountId:string;effectiveFrom:string;reason:string;createdBy:string;createdAt:string;status:"draft"|"approved";approvedBy?:string;approvedAt?:string;approvalReason?:string};
type Input={accounts:readonly ChartAccountPreview[];payableMappings:readonly PayableMapping[];procurement:ProcurementState};
const allowed=(c:FinanceContext)=>financeActorAllowed(c)&&["propertyManager","financeDirector"].includes(c.role);
const positive=(n:number)=>Number.isSafeInteger(n)&&n>0;
function validAccounts(m:PayableMapping,accounts:readonly ChartAccountPreview[],date:string){
 const account=(id:string,types:string[])=>accounts.filter(a=>a.id===id&&types.includes(a.type)&&isChartAccountPostingEligible(a,date,m.propertyId)).length===1;
 return m.debitAccountId!==m.creditAccountId&&(m.kind==="invoice"?account(m.debitAccountId,["expense","asset"])&&account(m.creditAccountId,["liability"]):account(m.debitAccountId,["liability"])&&account(m.creditAccountId,["asset"]));
}
export function createPayableMapping(c:FinanceContext,input:Input,d:{id:string;kind:PayableKind;supplierId:string;debitAccountId:string;creditAccountId:string;effectiveFrom:string;reason:string}):PayableMapping|null{
 if(!allowed(c)||!d.id.trim()||!payableKinds.includes(d.kind)||!isValidCalendarDate(d.effectiveFrom)||!d.reason.trim()||d.reason.length>500||!input.procurement.suppliers.some(s=>s.id===d.supplierId&&s.currency===c.currency&&s.status==="approved")||input.payableMappings.some(m=>m.id===d.id||m.propertyId===c.propertyId&&m.currency===c.currency&&m.supplierId===d.supplierId&&m.kind===d.kind))return null;
 const m:PayableMapping={...d,propertyId:c.propertyId,currency:c.currency,status:"draft",createdBy:c.actorId,createdAt:c.at,reason:d.reason.trim()};
 return validAccounts(m,input.accounts,m.effectiveFrom)?m:null;
}
export function approvePayableMapping(c:FinanceContext,input:Input,id:string,reason:string):PayableMapping|null{
 const m=input.payableMappings.find(x=>x.id===id&&x.propertyId===c.propertyId&&x.currency===c.currency);
 if(!allowed(c)||!m||m.status!=="draft"||m.createdBy===c.actorId||!reason.trim()||reason.length>500||!validAccounts(m,input.accounts,m.effectiveFrom)||!input.procurement.suppliers.some(s=>s.id===m.supplierId&&s.currency===c.currency&&s.status==="approved"))return null;
 return {...m,status:"approved",approvedBy:c.actorId,approvedAt:c.at,approvalReason:reason.trim()};
}
export const payableSourcePrefix="supplier-ap:";
export const payableReference=(kind:"invoice"|"payment"|"credit",invoiceId:string,id:string)=>payableSourcePrefix+kind+":"+encodeURIComponent(invoiceId)+":"+encodeURIComponent(id);
type Source={reference:string;invoiceId:string;supplierId:string;kind:"invoice"|"payment"|"credit";method?:SupplierPaymentMethod;amountMinor:number;earliestDate:string;label:string};
const independentlyReviewed=(by:string|undefined,reviewer:string|undefined,at:string|undefined)=>!!by&&!!reviewer&&by!==reviewer&&!!at&&Number.isFinite(Date.parse(at));
export function payableSources(propertyId:string,currency:string,p:ProcurementState):Source[]{
 const rows:Source[]=[];
 for(const i of p.invoices){
 const orders=p.orders.filter(o=>o.id===i.orderId),o=orders[0];
 if(orders.length!==1||!o||o.currency!==currency||!["received","partially_received"].includes(o.status)||!p.requisitions.some(r=>r.id===o.requisitionId&&r.propertyId===propertyId&&r.supplierId===o.supplierId)||!p.suppliers.some(s=>s.id===o.supplierId&&s.currency===currency)||!["approved","partially_paid","paid","settled"].includes(i.status)||!independentlyReviewed(i.recordedBy,i.approvedBy,i.approvedAt)||!positive(i.invoicedTotalMinor)||!positive(i.invoicedQuantity)||i.invoicedQuantity*o.unitCostMinor!==i.invoicedTotalMinor||p.invoices.filter(x=>x.orderId===o.id).reduce((n,x)=>n+x.invoicedQuantity,0)>o.receivedQuantity)continue;
 const payments=p.payments.filter(x=>x.invoiceId===i.id&&x.status==="confirmed"),credits=p.creditNotes.filter(x=>x.invoiceId===i.id&&x.status==="approved");
 const total=[...payments,...credits].reduce((n,x)=>n+x.amountMinor,0);
 if(!Number.isSafeInteger(total)||total>i.invoicedTotalMinor||[...payments,...credits].some(x=>!positive(x.amountMinor)))continue;
 rows.push({reference:payableReference("invoice",i.id,i.id),invoiceId:i.id,supplierId:o.supplierId,kind:"invoice",amountMinor:i.invoicedTotalMinor,earliestDate:i.approvedAt!.slice(0,10),label:i.id+" · "+i.supplierReference});
 for(const pay of payments)if(payableKinds.includes(pay.method)&&independentlyReviewed(pay.createdBy,pay.confirmedBy,pay.confirmedAt))rows.push({reference:payableReference("payment",i.id,pay.id),invoiceId:i.id,supplierId:o.supplierId,kind:"payment",method:pay.method,amountMinor:pay.amountMinor,earliestDate:pay.confirmedAt!.slice(0,10),label:i.id+" · "+pay.id});
 for(const cr of credits)if(independentlyReviewed(cr.createdBy,cr.approvedBy,cr.approvedAt))rows.push({reference:payableReference("credit",i.id,cr.id),invoiceId:i.id,supplierId:o.supplierId,kind:"credit",amountMinor:cr.amountMinor,earliestDate:cr.approvedAt!.slice(0,10),label:i.id+" · "+cr.id});
 }
 return rows;
}
type Sources=Input&{entries:readonly JournalEntry[];periods:readonly LocalPeriod[]};
export function generatePayableDraft(c:FinanceContext,input:Sources,reference:string,date:string,id:string):JournalEntry|null{
 if(!allowed(c)||!isValidCalendarDate(date)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,date))return null;
 const sources=payableSources(c.propertyId,c.currency,input.procurement),matches=sources.filter(x=>x.reference===reference),s=matches[0];
 if(matches.length!==1||!s||date<s.earliestDate)return null;
 const scoped=input.entries.filter(e=>e.propertyId===c.propertyId&&e.currency===c.currency);
 const map=(kind:PayableKind)=>{const rows=input.payableMappings.filter(m=>m.propertyId===c.propertyId&&m.currency===c.currency&&m.kind===kind&&m.supplierId===s.supplierId&&m.status==="approved"&&m.approvedBy&&m.approvedBy!==m.createdBy&&m.effectiveFrom<=date&&validAccounts(m,input.accounts,date));return rows.length===1?rows[0]:undefined;};
 let debit:string,credit:string,memo:string;
 if(s.kind==="invoice"){
 const m=map("invoice");if(!m)return null;debit=m.debitAccountId;credit=m.creditAccountId;memo="Mapping "+m.id;
 }else{
 const invoiceRef=payableReference("invoice",s.invoiceId,s.invoiceId),originals=scoped.filter(e=>e.sourceReference===invoiceRef),original=originals[0],invoice=sources.find(x=>x.reference===invoiceRef);
 if(originals.length!==1||!original||!invoice||original.status!=="posted"||!independentlyReviewed(original.createdBy,original.postedBy,original.postedAt)||original.entryDate>date||original.lines.length!==2||original.debitTotalPiasters!==invoice.amountMinor||original.creditTotalPiasters!==invoice.amountMinor||scoped.some(e=>e.reversedEntryId===original.id))return null;
 const expense=original.lines.find(l=>l.debitPiasters===invoice.amountMinor&&l.creditPiasters===0),ap=original.lines.find(l=>l.creditPiasters===invoice.amountMinor&&l.debitPiasters===0);
 if(!expense||!ap||expense.accountId===ap.accountId)return null;
 const prefixes=["payment","credit"].map(k=>payableSourcePrefix+k+":"+encodeURIComponent(s.invoiceId)+":");
 const used=scoped.filter(e=>!e.reversedEntryId&&prefixes.some(prefix=>e.sourceReference.startsWith(prefix))&&["posted","draft"].includes(e.status));
 if(new Set(used.map(e=>e.sourceReference)).size!==used.length)return null;
 let consumed=0;
 for(const e of used){if(scoped.some(x=>x.reversedEntryId===e.id&&x.status==="posted"))continue;const n=e.lines.filter(l=>l.accountId===ap.accountId).reduce((sum,l)=>sum+l.debitPiasters-l.creditPiasters,0);if(e.entryDate>date||!positive(n)||n!==e.debitTotalPiasters)return null;consumed+=n;}
 if(!Number.isSafeInteger(consumed+s.amountMinor)||consumed+s.amountMinor>invoice.amountMinor)return null;
 debit=ap.accountId;
 if(s.kind==="credit"){credit=expense.accountId;memo="Credit against "+original.id;}
 else{const m=s.method&&map(s.method);if(!m||m.debitAccountId!==debit)return null;credit=m.creditAccountId;memo="Mapping "+m.id+" against "+original.id;}
 }
 if(debit===credit||![debit,credit].every(key=>input.accounts.filter(a=>a.id===key&&isChartAccountPostingEligible(a,date,c.propertyId)).length===1))return null;
 const draft=buildJournalEntryDraft({id,propertyId:c.propertyId,currency:c.currency,entryDate:date,description:"Supplier AP preview "+s.label,sourceReference:reference,createdBy:c.actorId,createdAt:c.at,periodOpen:true,existingEntries:input.entries,lines:[{id:id+"-debit",accountId:debit,memo,debitPiasters:s.amountMinor,creditPiasters:0},{id:id+"-credit",accountId:credit,memo,debitPiasters:0,creditPiasters:s.amountMinor}]});
 return typeof draft==="string"?null:draft;
}
export function payableDraftStillValid(c:FinanceContext,input:Sources,entry:JournalEntry):boolean{
 if(!entry.sourceReference.toLowerCase().startsWith(payableSourcePrefix))return true;
 const expected=generatePayableDraft(c,{...input,entries:input.entries.filter(e=>e.id!==entry.id)},entry.sourceReference,entry.entryDate,entry.id);
 return !!expected&&entry.propertyId===expected.propertyId&&entry.currency===expected.currency&&entry.description===expected.description&&JSON.stringify(entry.lines)===JSON.stringify(expected.lines);
}
