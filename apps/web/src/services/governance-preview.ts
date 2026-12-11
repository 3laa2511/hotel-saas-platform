import {validCalendarDate} from "@/services/vendor-sustainability-preview";
export interface DocumentVersion {id:string;reference:string;changeNote:string;actor:string;at:string;}
export interface DocumentMetadata {id:string;propertyId:string;title:string;category:"operations"|"procurement"|"hr"|"finance"|"legal"|"other";entityRef:string;owner:string;createdAt:string;expiryDate?:string;status:"draft"|"active"|"archived";versions:DocumentVersion[];history:{action:string;actor:string;at:string;reason:string}[];}
export interface PrivacyCase {id:string;propertyId:string;reservationRef:string;kind:"access"|"correction"|"restriction"|"deletion"|"consent";note:string;submittedAt:string;status:"pendingVerification"|"reviewing"|"decisionRecorded";decision?:string;reviewer?:string;reviewedAt?:string;history:{action:string;actor:string;at:string;reason:string}[];}
export interface AuditFinding {id:string;propertyId:string;title:string;criterion:string;condition:string;evidenceRef:string;owner:string;dueDate:string;createdBy:string;createdAt:string;status:"open"|"remediationReported"|"closed";response?:string;responseEvidence?:string;respondedBy?:string;closedBy?:string;closureEvidence?:string;history:{action:string;actor:string;at:string;reason:string}[];}
const validTime=(v:string)=>Number.isFinite(Date.parse(v));
const nonempty=(...values:string[])=>values.every(v=>Boolean(v.trim()));
export function createDocumentMetadata(input:Omit<DocumentMetadata,"status"|"versions"|"history">,version:DocumentVersion):DocumentMetadata|null{
 if(!nonempty(input.id,input.propertyId,input.title,input.entityRef,input.owner,version.id,version.actor,version.reference,version.changeNote)||!validTime(input.createdAt)||!validTime(version.at)||input.expiryDate&&!validCalendarDate(input.expiryDate))return null;
 return {...input,status:"draft",versions:[version],history:[{action:"created",actor:version.actor,at:version.at,reason:version.changeNote}]};
}
export function addDocumentVersion(input:{record:DocumentMetadata;propertyId:string;version:DocumentVersion}):DocumentMetadata|null{
 const {record,version}=input;if(record.propertyId!==input.propertyId||record.status==="archived"||!nonempty(version.id,version.actor,version.reference,version.changeNote)||!validTime(version.at)||record.versions.some(row=>row.id===version.id||row.reference.trim()===version.reference.trim()))return null;
 return {...record,status:"draft",versions:[...record.versions,version],history:[...record.history,{action:"versionAdded",actor:version.actor,at:version.at,reason:version.changeNote}]};
}
export function changeDocumentMetadataStatus(input:{record:DocumentMetadata;propertyId:string;actor:string;at:string;next:"active"|"archived";reason:string}):DocumentMetadata|null{
 const {record,actor,at,next,reason}=input;
 if(record.propertyId!==input.propertyId||!nonempty(actor,reason)||!validTime(at)||record.status==="archived"||(next==="active"&&(record.status!=="draft"||record.versions.at(-1)?.actor===actor)))return null;
 return {...record,status:next,history:[...record.history,{action:next,actor,at,reason:reason.trim()}]};
}
export function submitPrivacyCase(input:Omit<PrivacyCase,"status"|"history">,verifiedSample:boolean):PrivacyCase|null{
 if(!verifiedSample||!nonempty(input.id,input.propertyId,input.reservationRef,input.note)||input.note.length>1000||!validTime(input.submittedAt))return null;
 return {...input,status:"pendingVerification",history:[{action:"submitted",actor:"Sample guest",at:input.submittedAt,reason:"Identity verification required"}]};
}
export function reviewPrivacyCase(input:{record:PrivacyCase;propertyId:string;actor:string;at:string;next:"reviewing"|"decisionRecorded";reason:string}):PrivacyCase|null{
 const {record,actor,at,next,reason}=input;if(record.propertyId!==input.propertyId||!actor.trim()||reason.trim().length<8||!validTime(at)||(next==="reviewing"?record.status!=="pendingVerification":record.status!=="reviewing"))return null;
 return {...record,status:next,...(next==="decisionRecorded"?{decision:reason.trim(),reviewer:actor,reviewedAt:at}:{}),history:[...record.history,{action:next,actor,at,reason:reason.trim()}]};
}
export function createAuditFinding(input:Omit<AuditFinding,"status"|"history">):AuditFinding|null{
 if(!nonempty(input.id,input.propertyId,input.title,input.criterion,input.condition,input.evidenceRef,input.owner,input.createdBy)||input.owner===input.createdBy||!validCalendarDate(input.dueDate)||!validTime(input.createdAt))return null;
 return {...input,status:"open",history:[{action:"findingRecorded",actor:input.createdBy,at:input.createdAt,reason:input.evidenceRef}]};
}
export function respondAuditFinding(input:{record:AuditFinding;propertyId:string;actor:string;at:string;response:string;evidence:string}):AuditFinding|null{
 const {record,actor,at,response,evidence}=input;
 if(record.propertyId!==input.propertyId||record.status!=="open"||record.owner!==actor||record.createdBy===actor||response.trim().length<8||!evidence.trim()||!validTime(at))return null;
 return {...record,status:"remediationReported",response:response.trim(),responseEvidence:evidence.trim(),respondedBy:actor,history:[...record.history,{action:"remediationReported",actor,at,reason:response.trim()}]};
}
export function validateAuditClosure(input:{record:AuditFinding;propertyId:string;actor:string;at:string;evidence:string}):AuditFinding|null{
 const {record,actor,at,evidence}=input;if(record.propertyId!==input.propertyId||record.status!=="remediationReported"||!actor.trim()||actor===record.owner||actor===record.respondedBy||evidence.trim().length<8||!validTime(at))return null;
 return {...record,status:"closed",closedBy:actor,closureEvidence:evidence.trim(),history:[...record.history,{action:"independentValidation",actor,at,reason:evidence.trim()}]};
}
