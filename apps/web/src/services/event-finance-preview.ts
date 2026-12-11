import type {JournalEntry} from "@/services/accounting-ledger";
import type {EventBooking,EventPreview} from "@/services/event-preview";
import type {DocumentMetadata} from "@/services/governance-preview";
import {eventContractEvidenceCurrent} from "@/services/event-commercial-preview";
export interface EventFinanceReview {actor:string;at:string;reason:string;quoteId:string;fingerprint:string}
type Context={propertyId:string;currency:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string};
export const eventFinancePrefix=(id:string)=>"event:"+id+":finance:";
export function eventFinanceEntries(b:EventBooking,currency:string,entries:readonly JournalEntry[]){
 const scoped=entries.filter(e=>e.propertyId===b.propertyId&&e.currency===currency);
 const originals=scoped.filter(e=>e.sourceReference.startsWith(eventFinancePrefix(b.id))&&e.sourceReference.length>eventFinancePrefix(b.id).length&&!e.reversedEntryId);
 return scoped.filter(e=>originals.some(o=>o.id===e.id||o.id===e.reversedEntryId));
}
export function summarizeEventOperations(f:EventPreview,propertyId:string){
 const rows=f.bookings.filter(b=>b.propertyId===propertyId);
 const completed=rows.filter(b=>b.status==="completed");
 return {enquiries:rows.filter(b=>b.status==="enquiry").length,held:rows.filter(b=>b.status==="held").length,scheduled:rows.filter(b=>["scheduled","ready","inProgress"].includes(b.status)).length,completed:completed.length,cancelled:rows.filter(b=>b.status==="cancelled").length,expected:completed.reduce((n,b)=>n+b.attendees,0),actual:completed.reduce((n,b)=>n+(b.attendeeRegister??[]).filter(a=>a.status==="checkedIn").length,0)};
}
export function financeReviewEvidence(b:EventBooking,currency:string,entries:readonly JournalEntry[],documents:readonly DocumentMetadata[]){
 const q=b.quotes?.at(-1),linked=eventFinanceEntries(b,currency,entries);
 if(b.status!=="completed"||!q||q.status!=="acceptanceRecorded"||q.currency!==currency||!eventContractEvidenceCurrent(q,documents,b.propertyId)||!linked.length||new Set(linked.map(e=>e.id)).size!==linked.length||linked.some(e=>e.status==="draft"||e.status==="posted"&&(!e.postedAt||!e.postedBy||e.createdBy===e.postedBy)))return null;
 if(!linked.some(e=>e.status==="posted"&&!e.reversedEntryId&&!linked.some(x=>x.reversedEntryId===e.id&&x.status==="posted")))return null;
 if(linked.some(e=>e.status==="reversed"&&!linked.some(x=>x.reversedEntryId===e.id&&x.status==="posted")))return null;
 return {quoteId:q.id,fingerprint:JSON.stringify(linked.map(e=>({id:e.id,status:e.status,postedAt:e.postedAt,lines:e.lines})).sort((a,b)=>a.id.localeCompare(b.id)))};
}
export function eventFinanceReviewCurrent(b:EventBooking,currency:string,entries:readonly JournalEntry[],documents:readonly DocumentMetadata[]){
 const last=b.financeReviews?.at(-1),now=financeReviewEvidence(b,currency,entries,documents);
 return !!last&&!!now&&last.quoteId===now.quoteId&&last.fingerprint===now.fingerprint;
}
export function recordEventFinanceReview(f:EventPreview,c:Context,id:string,entries:readonly JournalEntry[],documents:readonly DocumentMetadata[],reason:string):EventPreview|null{
 const b=f.bookings.find(b=>b.propertyId===c.propertyId&&b.id===id);
 if(!c.allowed||!c.actor||!c.activeStaffIds.includes(c.actor)||!Number.isFinite(Date.parse(c.at))||!b||!reason.trim()||reason.length>500)return null;
 const evidence=financeReviewEvidence(b,c.currency,entries,documents);
 if(!evidence||eventFinanceEntries(b,c.currency,entries).some(e=>e.createdBy===c.actor)||b.quotes?.at(-1)?.createdBy===c.actor||eventFinanceReviewCurrent(b,c.currency,entries,documents))return null;
 return {...f,bookings:f.bookings.map(x=>x===b?{...b,financeReviews:[...(b.financeReviews??[]),{...evidence,actor:c.actor,at:c.at,reason:reason.trim()}],events:[...b.events,{actor:c.actor,at:c.at,action:"financeEvidenceReviewed",reason:reason.trim()}]}:x)};
}
