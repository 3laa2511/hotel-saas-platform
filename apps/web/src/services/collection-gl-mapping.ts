import {buildJournalEntryDraft,isChartAccountPostingEligible,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {financeActorAllowed,isLocalPeriodOpen,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import {revenueSourceReference} from "@/services/revenue-gl-mapping";
import type {FolioRecord,PaymentMethod} from "@/services/folios";
import type {ReceivablesPreviewState} from "@/services/accounts-receivable-preview";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
export const collectionKinds=["transfer","folio:cash","folio:card_pos","folio:bank_transfer","folio:instapay_wallet","ar:cash","ar:card_pos","ar:bank_transfer","ar:instapay_wallet"] as const;
export type CollectionKind=typeof collectionKinds[number];
export type CollectionMapping={id:string;propertyId:string;currency:string;kind:CollectionKind;debitAccountId:string;creditAccountId:string;effectiveFrom:string;createdBy:string;createdAt:string;reason:string;status:"draft"|"approved";approvedBy?:string;approvedAt?:string;approvalReason?:string};
type Input={accounts:readonly ChartAccountPreview[];collectionMappings:readonly CollectionMapping[]};
const allowed=(c:FinanceContext)=>financeActorAllowed(c)&&["propertyManager","financeDirector"].includes(c.role);
const validAccounts=(m:CollectionMapping,accounts:readonly ChartAccountPreview[],date:string)=>m.debitAccountId!==m.creditAccountId&&[m.debitAccountId,m.creditAccountId].every(id=>accounts.filter(a=>a.id===id&&a.type==="asset"&&isChartAccountPostingEligible(a,date,m.propertyId)).length===1);
export function createCollectionMapping(c:FinanceContext,input:Input,d:{id:string;kind:CollectionKind;debitAccountId:string;creditAccountId:string;effectiveFrom:string;reason:string}):CollectionMapping|null{
 if(!allowed(c)||!d.id.trim()||!collectionKinds.includes(d.kind)||!isValidCalendarDate(d.effectiveFrom)||!d.reason.trim()||d.reason.length>500||input.collectionMappings.some(m=>m.id===d.id||m.propertyId===c.propertyId&&m.currency===c.currency&&m.kind===d.kind))return null;
 const m:CollectionMapping={...d,propertyId:c.propertyId,currency:c.currency,status:"draft",createdBy:c.actorId,createdAt:c.at,reason:d.reason.trim()};
 return validAccounts(m,input.accounts,m.effectiveFrom)?m:null;
}
export function approveCollectionMapping(c:FinanceContext,input:Input,id:string,reason:string):CollectionMapping|null{
 const m=input.collectionMappings.find(m=>m.id===id&&m.propertyId===c.propertyId&&m.currency===c.currency);
 if(!allowed(c)||!m||m.status!=="draft"||m.createdBy===c.actorId||!reason.trim()||reason.length>500||!validAccounts(m,input.accounts,m.effectiveFrom))return null;
 return {...m,status:"approved",approvedBy:c.actorId,approvedAt:c.at,approvalReason:reason.trim()};
}
export const collectionSourcePrefix="collection:";
export const collectionReference=(kind:"folio"|"transfer"|"ar",parent:string,id:string)=>collectionSourcePrefix+kind+":"+encodeURIComponent(parent)+":"+encodeURIComponent(id);
type Source={reference:string;kind:CollectionKind;folioId:string;invoiceId:string;amountMinor:number;label:string;earliestDate:string};
const positive=(n:number)=>Number.isSafeInteger(n)&&n>0;
const methodValid=(method:PaymentMethod)=>["cash","card_pos","bank_transfer","instapay_wallet"].includes(method);
const normalized=(ref:string|undefined)=>ref?.trim().toLowerCase()??"";
export function collectionSources(propertyId:string,currency:string,folios:readonly FolioRecord[],ar:ReceivablesPreviewState):Source[]{
 const scoped=folios.filter(f=>f.propertyId===propertyId&&f.currency===currency);
 const invoices=ar.propertyId===propertyId?ar.invoices.filter(i=>i.propertyId===propertyId&&i.currency===currency&&i.status!=="voided"):[];
 const payments=ar.propertyId===propertyId?ar.payments.filter(p=>invoices.some(i=>i.id===p.invoiceId)&&p.status==="confirmed"):[];
 const folioPayments=scoped.flatMap(f=>f.payments.filter(p=>p.status==="received_preview"||p.status==="verified_preview"));
 const duplicate=(reference:string|undefined)=>!!normalized(reference)&&[...folioPayments,...payments].filter(p=>normalized(p.reference)===normalized(reference)).length!==1;
 const result:Source[]=[];
 for(const f of scoped)for(const p of f.payments){
 if(!methodValid(p.method)||!positive(p.amountPiasters)||duplicate(p.reference)||!((["cash","card_pos"].includes(p.method)&&p.status==="received_preview")||(["bank_transfer","instapay_wallet"].includes(p.method)&&p.status==="verified_preview"&&p.reviewedBy&&p.reviewedBy!==p.recordedBy)))continue;
 result.push({reference:collectionReference("folio",f.id,p.id),kind:`folio:${p.method}` as const,folioId:f.id,invoiceId:"",amountMinor:p.amountPiasters,label:f.id+" · "+p.id,earliestDate:(p.reviewedAt??p.recordedAt??"").slice(0,10)});
 }
 for(const i of invoices){
 const linked=scoped.filter(f=>f.id===i.folioId&&f.reservationId===i.reservationId),f=linked[0],alloc=f?.receivableAllocations?.filter(a=>a.invoiceId===i.id);
 if(linked.length!==1||!f||alloc?.length!==1||alloc[0]?.accountId!==i.accountId||alloc[0]?.amountPiasters!==i.amountMinor||!positive(i.amountMinor)||!ar.accounts.some(a=>a.id===i.accountId&&a.propertyId===propertyId&&a.currency===currency))continue;
 result.push({reference:collectionReference("transfer",f.id,i.id),kind:"transfer",folioId:f.id,invoiceId:i.id,amountMinor:i.amountMinor,label:i.id+" · "+f.id,earliestDate:i.issueDate});
 for(const p of payments.filter(p=>p.invoiceId===i.id)){
 if(!methodValid(p.method)||!positive(p.amountMinor)||duplicate(p.reference)||(ar.refunds??[]).some(x=>x.paymentId===p.id)||(["bank_transfer","instapay_wallet"].includes(p.method)&&(!p.reviewedBy||p.reviewedBy===p.createdBy)))continue;
 result.push({reference:collectionReference("ar",i.id,p.id),kind:`ar:${p.method}` as const,folioId:f.id,invoiceId:i.id,amountMinor:p.amountMinor,label:i.id+" · "+p.id,earliestDate:(p.reviewedAt??p.createdAt).slice(0,10)});
 }
 }
 return result;
}
type Sources=Input&{folios:readonly FolioRecord[];ar:ReceivablesPreviewState;entries:readonly JournalEntry[];periods:readonly LocalPeriod[]};
function postedAt(input:Sources,c:FinanceContext,reference:string,date:string){
 const matches=input.entries.filter(e=>e.propertyId===c.propertyId&&e.currency===c.currency&&e.sourceReference===reference&&e.status==="posted"&&e.entryDate<=date);
 const e=matches[0];
 return matches.length===1&&e&&e.postedBy&&e.postedBy!==e.createdBy&&e.postedAt&&Number.isFinite(Date.parse(e.postedAt))&&!input.entries.some(x=>x.propertyId===c.propertyId&&x.currency===c.currency&&x.reversedEntryId===e.id&&["posted","draft"].includes(x.status))?e:null;
}
function existingUse(input:Sources,c:FinanceContext,prefixes:readonly string[],accountId:string,date:string){
 const rows=input.entries.filter(e=>e.propertyId===c.propertyId&&e.currency===c.currency&&prefixes.some(prefix=>e.sourceReference.startsWith(prefix))&&["draft","posted"].includes(e.status)&&!e.reversedEntryId);
 if(new Set(rows.map(e=>e.sourceReference)).size!==rows.length)return null;
 let total=0;
 for(const e of rows){if(input.entries.some(x=>x.propertyId===c.propertyId&&x.currency===c.currency&&x.reversedEntryId===e.id&&x.status==="posted"))continue;
 const consumed=e.lines.filter(l=>l.accountId===accountId).reduce((n,l)=>n+l.creditPiasters-l.debitPiasters,0);
 if(e.entryDate>date||!positive(consumed)||consumed!==e.creditTotalPiasters)return null;
 total+=consumed;if(!Number.isSafeInteger(total))return null;}
 return total;
}
export function generateCollectionDraft(c:FinanceContext,input:Sources,reference:string,date:string,id:string):JournalEntry|null{
 if(!allowed(c)||!isValidCalendarDate(date)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,date))return null;
 const sources=collectionSources(c.propertyId,c.currency,input.folios,input.ar),matches=sources.filter(s=>s.reference===reference),s=matches[0];
 if(matches.length!==1||!s||s.earliestDate&&date<s.earliestDate)return null;
 const maps=input.collectionMappings.filter(m=>m.propertyId===c.propertyId&&m.currency===c.currency&&m.kind===s.kind&&m.status==="approved"&&m.approvedBy&&m.approvedBy!==m.createdBy&&m.effectiveFrom<=date),m=maps[0];
 if(maps.length!==1||!m||!validAccounts(m,input.accounts,date))return null;
 let recognized=0;let refs:string[];
 if(s.kind.startsWith("ar:")){
 const transfer=postedAt(input,c,collectionReference("transfer",s.folioId,s.invoiceId),date);
 const invoice=input.ar.invoices.find(i=>i.id===s.invoiceId&&i.propertyId===c.propertyId&&i.currency===c.currency&&i.folioId===s.folioId);
 if(!transfer||!invoice||transfer.lines.length!==2||transfer.debitTotalPiasters!==invoice.amountMinor)return null;
 recognized=transfer.lines.filter(l=>l.accountId===m.creditAccountId).reduce((n,l)=>n+l.debitPiasters-l.creditPiasters,0);
 refs=[collectionSourcePrefix+"ar:"+encodeURIComponent(s.invoiceId)+":"];
 }else{
 const folios=input.folios.filter(f=>f.propertyId===c.propertyId&&f.currency===c.currency&&f.id===s.folioId),f=folios[0];
 if(folios.length!==1||!f||!f.charges.length||new Set(f.charges.map(ch=>ch.id)).size!==f.charges.length||f.charges.some(ch=>!positive(ch.amountPiasters)||["taxes","discount"].includes(ch.category)))return null;
 for(const ch of f.charges){const e=postedAt(input,c,revenueSourceReference(f.id,ch.id),date);if(!e||e.lines.length!==2||e.debitTotalPiasters!==ch.amountPiasters||e.lines.filter(l=>l.accountId===m.creditAccountId).reduce((n,l)=>n+l.debitPiasters-l.creditPiasters,0)!==ch.amountPiasters)return null;recognized+=ch.amountPiasters;}
 // Reserve every existing guest receipt or AR transfer, even if the source is later refunded/voided.
 refs=[collectionSourcePrefix+"folio:"+encodeURIComponent(f.id)+":",collectionSourcePrefix+"transfer:"+encodeURIComponent(f.id)+":"];
 }
 const used=existingUse(input,c,refs,m.creditAccountId,date);
 if(used===null||!Number.isSafeInteger(recognized)||!Number.isSafeInteger(used+s.amountMinor)||recognized<used+s.amountMinor)return null;
 const memo="Mapping "+m.id+" · "+s.kind;
 const draft=buildJournalEntryDraft({id,propertyId:c.propertyId,currency:c.currency,entryDate:date,description:"Collection / AR preview "+s.label,sourceReference:reference,createdBy:c.actorId,createdAt:c.at,periodOpen:true,existingEntries:input.entries,lines:[{id:id+"-debit",accountId:m.debitAccountId,memo,debitPiasters:s.amountMinor,creditPiasters:0},{id:id+"-credit",accountId:m.creditAccountId,memo,debitPiasters:0,creditPiasters:s.amountMinor}]});
 return typeof draft==="string"?null:draft;
}
export function collectionDraftStillValid(c:FinanceContext,input:Sources,entry:JournalEntry):boolean{
 if(!entry.sourceReference.toLowerCase().startsWith(collectionSourcePrefix))return true;
 const expected=generateCollectionDraft(c,{...input,entries:input.entries.filter(e=>e.id!==entry.id)},entry.sourceReference,entry.entryDate,entry.id);
 return !!expected&&entry.propertyId===expected.propertyId&&entry.currency===expected.currency&&entry.description===expected.description&&JSON.stringify(entry.lines)===JSON.stringify(expected.lines);
}
