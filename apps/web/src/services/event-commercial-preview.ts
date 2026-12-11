import type {EventPreview,EventBooking} from "@/services/event-preview";
import type {DocumentMetadata} from "@/services/governance-preview";
import {getCurrencyMetadata} from "@/services/money";
export interface EventQuoteLine {description:string;quantity:number;unitMinor:number}
export interface EventQuote {id:string;revision:number;currency:string;lines:EventQuoteLine[];totalMinor:number;validUntil:string;terms:string;createdBy:string;createdAt:string;status:"draft"|"approved"|"superseded"|"acceptanceRecorded";reviewedBy?:string;reviewedAt?:string;reviewReason?:string;contract?:{documentId:string;versionId:string;recordedBy:string;at:string;reason:string}}
type Context={propertyId:string;currency:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string};
const permitted=(c:Context)=>c.allowed&&!!c.propertyId&&!!c.actor&&c.activeStaffIds.includes(c.actor)&&!!getCurrencyMetadata(c.currency)&&Number.isFinite(Date.parse(c.at));
const editable=(f:EventPreview,c:Context,id:string)=>f.bookings.find(b=>b.id===id&&b.propertyId===c.propertyId&&["enquiry","held","scheduled"].includes(b.status));
function update(f:EventPreview,b:EventBooking,quotes:EventQuote[],c:Context,action:string,reason:string):EventPreview{
 return {...f,bookings:f.bookings.map(x=>x===b?{...x,quotes,events:[...x.events,{actor:c.actor,at:c.at,action,reason}]}:x)};
}
export function draftEventQuote(f:EventPreview,c:Context,eventId:string,d:{id:string;lines:readonly EventQuoteLine[];validUntil:string;terms:string;reason:string}):EventPreview|null{
 const b=editable(f,c,eventId),currency=getCurrencyMetadata(c.currency)?.code;
 if(!permitted(c)||!b||!currency||!d.id.trim()||!d.terms.trim()||d.terms.length>1000||!d.reason.trim()||d.reason.length>500||!Number.isFinite(Date.parse(d.validUntil))||Date.parse(d.validUntil)<=Date.parse(c.at)||!d.lines.length||d.lines.length>30)return null;
 const previous=b.quotes??[];
 if(previous.some(q=>q.id===d.id||q.status==="acceptanceRecorded"))return null;
 const lines=d.lines.map(l=>({...l,description:l.description.trim()}));
 if(lines.some(l=>!l.description||l.description.length>120||!Number.isSafeInteger(l.quantity)||l.quantity<1||!Number.isSafeInteger(l.unitMinor)||l.unitMinor<0||!Number.isSafeInteger(l.quantity*l.unitMinor)))return null;
 const totalMinor=lines.reduce((sum,l)=>sum+l.quantity*l.unitMinor,0);
 if(!Number.isSafeInteger(totalMinor)||totalMinor<=0)return null;
 const next:EventQuote={id:d.id,revision:previous.length+1,currency,lines,totalMinor,validUntil:new Date(d.validUntil).toISOString(),terms:d.terms.trim(),createdBy:c.actor,createdAt:c.at,status:"draft"};
 return update(f,b,[...previous.map(q=>q.status==="draft"||q.status==="approved"?{...q,status:"superseded" as const}:q),next],c,"quoteDrafted",d.reason.trim());
}
export function reviewEventQuote(f:EventPreview,c:Context,eventId:string,quoteId:string,reason:string):EventPreview|null{
 const b=editable(f,c,eventId),q=b?.quotes?.at(-1);
 if(!permitted(c)||!b||!q||q.id!==quoteId||q.status!=="draft"||q.createdBy===c.actor||q.currency!==getCurrencyMetadata(c.currency)?.code||Date.parse(q.validUntil)<=Date.parse(c.at)||!reason.trim()||reason.length>500)return null;
 return update(f,b,(b.quotes??[]).map(x=>x===q?{...x,status:"approved",reviewedBy:c.actor,reviewedAt:c.at,reviewReason:reason.trim()}:x),c,"quoteReviewed",reason.trim());
}
export const eventContractReference=(eventId:string,quoteId:string)=>"event:"+eventId+":quote:"+quoteId;
export function recordEventContractEvidence(f:EventPreview,c:Context,eventId:string,quoteId:string,documentId:string,documents:readonly DocumentMetadata[],reason:string):EventPreview|null{
 const b=editable(f,c,eventId),q=b?.quotes?.at(-1);
 const doc=documents.find(d=>d.id===documentId&&d.propertyId===c.propertyId&&d.category==="legal"&&d.status==="active"&&d.entityRef===eventContractReference(eventId,quoteId));
 const version=doc?.versions.at(-1);
 if(!permitted(c)||!b||!q||q.id!==quoteId||q.status!=="approved"||q.createdBy===c.actor||q.currency!==getCurrencyMetadata(c.currency)?.code||Date.parse(q.validUntil)<=Date.parse(c.at)||!doc||!version||doc.expiryDate&&doc.expiryDate<c.at.slice(0,10)||!reason.trim()||reason.length>500)return null;
 return update(f,b,(b.quotes??[]).map(x=>x===q?{...x,status:"acceptanceRecorded",contract:{documentId:doc.id,versionId:version.id,recordedBy:c.actor,at:c.at,reason:reason.trim()}}:x),c,"contractEvidenceRecorded",reason.trim());
}
export function eventContractEvidenceCurrent(q:EventQuote,documents:readonly DocumentMetadata[],propertyId:string):boolean{
 return !!q.contract&&documents.some(d=>d.id===q.contract?.documentId&&d.propertyId===propertyId&&d.status==="active"&&d.versions.at(-1)?.id===q.contract?.versionId);
}
