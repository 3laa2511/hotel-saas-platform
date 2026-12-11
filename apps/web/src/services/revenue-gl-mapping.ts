import {buildJournalEntryDraft,isChartAccountPostingEligible,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {financeActorAllowed,isLocalPeriodOpen,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import type {FolioRecord,FolioChargeCategory} from "@/services/folios";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
export const revenueCategories=["room","food_beverage","services","fees"] as const;
export type RevenueCategory=typeof revenueCategories[number];
const eligibleCategory=(category:FolioChargeCategory):category is RevenueCategory=>revenueCategories.some(x=>x===category);
export type RevenueMapping={id:string;propertyId:string;currency:string;category:RevenueCategory;receivableAccountId:string;revenueAccountId:string;effectiveFrom:string;reason:string;createdBy:string;createdAt:string;status:"draft"|"approved";approvedBy?:string;approvedAt?:string;approvalReason?:string};
type Input={accounts:readonly ChartAccountPreview[];revenueMappings:readonly RevenueMapping[]};
const allowed=(c:FinanceContext)=>financeActorAllowed(c)&&["propertyManager","financeDirector"].includes(c.role);
function validAccounts(m:RevenueMapping,accounts:readonly ChartAccountPreview[],date:string){
 return m.receivableAccountId!==m.revenueAccountId&&accounts.filter(a=>a.id===m.receivableAccountId&&a.type==="asset"&&isChartAccountPostingEligible(a,date,m.propertyId)).length===1&&accounts.filter(a=>a.id===m.revenueAccountId&&a.type==="revenue"&&isChartAccountPostingEligible(a,date,m.propertyId)).length===1;
}
export function createRevenueMapping(c:FinanceContext,input:Input,d:{id:string;category:RevenueCategory;receivableAccountId:string;revenueAccountId:string;effectiveFrom:string;reason:string}):RevenueMapping|null{
 if(!allowed(c)||!d.id.trim()||!eligibleCategory(d.category)||!isValidCalendarDate(d.effectiveFrom)||!d.reason.trim()||d.reason.length>500||input.revenueMappings.some(m=>m.id===d.id||m.propertyId===c.propertyId&&m.currency===c.currency&&m.category===d.category))return null;
 const m:RevenueMapping={...d,propertyId:c.propertyId,currency:c.currency,createdBy:c.actorId,createdAt:c.at,status:"draft",reason:d.reason.trim()};
 return validAccounts(m,input.accounts,m.effectiveFrom)?m:null;
}
export function approveRevenueMapping(c:FinanceContext,input:Input,id:string,reason:string):RevenueMapping|null{
 const m=input.revenueMappings.find(m=>m.id===id&&m.propertyId===c.propertyId&&m.currency===c.currency);
 if(!allowed(c)||!m||m.status!=="draft"||m.createdBy===c.actorId||!reason.trim()||reason.length>500||!validAccounts(m,input.accounts,m.effectiveFrom))return null;
 return {...m,status:"approved",approvedBy:c.actorId,approvedAt:c.at,approvalReason:reason.trim()};
}
export const revenueSourcePrefix="folio-charge:";
export const revenueSourceReference=(folioId:string,chargeId:string)=>revenueSourcePrefix+encodeURIComponent(folioId)+":"+encodeURIComponent(chargeId);
export function revenueSources(propertyId:string,currency:string,folios:readonly FolioRecord[]){
 return folios.filter(f=>f.propertyId===propertyId&&f.currency===currency).flatMap(f=>f.charges.filter(ch=>eligibleCategory(ch.category)&&Number.isSafeInteger(ch.amountPiasters)&&ch.amountPiasters>0).map(ch=>({folioId:f.id,charge:ch,reference:revenueSourceReference(f.id,ch.id)})));
}
type Sources=Input&{folios:readonly FolioRecord[];entries:readonly JournalEntry[];periods:readonly LocalPeriod[]};
export function generateRevenueDraft(c:FinanceContext,input:Sources,reference:string,date:string,id:string):JournalEntry|null{
 if(!allowed(c)||!isValidCalendarDate(date)||!isLocalPeriodOpen(input.periods,c.propertyId,c.currency,date))return null;
 const matches=revenueSources(c.propertyId,c.currency,input.folios).filter(s=>s.reference===reference),source=matches[0];
 if(matches.length!==1||!source)return null;
 const {charge}=source;
 const maps=input.revenueMappings.filter(m=>m.propertyId===c.propertyId&&m.currency===c.currency&&m.category===charge.category&&m.status==="approved"&&m.approvedBy&&m.approvedBy!==m.createdBy&&m.effectiveFrom<=date),m=maps[0];
 if(maps.length!==1||!m||!validAccounts(m,input.accounts,date))return null;
 const memo="Mapping "+m.id+" · "+charge.category;
 const draft=buildJournalEntryDraft({id,propertyId:c.propertyId,currency:c.currency,entryDate:date,description:"Folio charge preview "+charge.description.en,sourceReference:reference,createdBy:c.actorId,createdAt:c.at,periodOpen:true,existingEntries:input.entries,lines:[{id:id+"-receivable",accountId:m.receivableAccountId,memo,debitPiasters:charge.amountPiasters,creditPiasters:0},{id:id+"-revenue",accountId:m.revenueAccountId,memo,debitPiasters:0,creditPiasters:charge.amountPiasters}]});
 return typeof draft==="string"?null:draft;
}
export function revenueDraftStillValid(c:FinanceContext,input:Sources,entry:JournalEntry):boolean{
 if(!entry.sourceReference.toLowerCase().startsWith(revenueSourcePrefix))return true;
 const expected=generateRevenueDraft(c,{...input,entries:input.entries.filter(e=>e.id!==entry.id)},entry.sourceReference,entry.entryDate,entry.id);
 return !!expected&&entry.propertyId===expected.propertyId&&entry.currency===expected.currency&&entry.description===expected.description&&JSON.stringify(entry.lines)===JSON.stringify(expected.lines);
}
