export interface VendorEngagement {id:string;propertyId:string;supplierId:string;owner:string;kind:"meeting"|"review"|"concern"|"followUp";summary:string;at:string;nextDate?:string;completedAt?:string;completedBy?:string;outcome?:string;}
export interface SustainabilityInitiative {id:string;propertyId:string;name:string;topic:"energy"|"water"|"waste"|"procurement"|"other";owner:string;baseline:string;target:string;methodology:string;dueDate:string;createdBy:string;status:"planned"|"approved"|"inProgress"|"completed"|"cancelled";events:{action:string;actor:string;at:string;reason:string}[];expectedBenefit:string;observedOutcome?:string;evidenceRef?:string;}
export function validCalendarDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
const validTime=(value:string)=>Number.isFinite(Date.parse(value));
export function recordVendorEngagement(input:VendorEngagement,existingSupplierIds:readonly string[]):VendorEngagement|null {
 if(![input.id,input.propertyId,input.owner,input.supplierId,input.summary].every(v=>v.trim())||!existingSupplierIds.includes(input.supplierId)||!validTime(input.at)||input.summary.length>2000||input.nextDate&&!validCalendarDate(input.nextDate))return null;
 return {...input,summary:input.summary.trim()};
}
export function finishVendorFollowUp(input:{record:VendorEngagement;propertyId:string;actor:string;outcome:string;at:string}):VendorEngagement|null{
 const {record,actor,outcome,at}=input;if(record.propertyId!==input.propertyId||record.owner!==actor||!record.nextDate||record.completedAt||outcome.trim().length<8||!validTime(at))return null;
 return {...record,completedAt:at,completedBy:actor,outcome:outcome.trim()};
}
export function createSustainabilityInitiative(input:Omit<SustainabilityInitiative,"status"|"events">,at:string):SustainabilityInitiative|null{
 if(![input.id,input.propertyId,input.name,input.owner,input.baseline,input.target,input.methodology,input.createdBy,input.expectedBenefit].every(v=>v.trim())||!validCalendarDate(input.dueDate)||!validTime(at))return null;
 return {...input,status:"planned",events:[{action:"planned",actor:input.createdBy,at,reason:""}]};
}
export function transitionSustainabilityInitiative(input:{record:SustainabilityInitiative;propertyId:string;actor:string;at:string;next:"approved"|"inProgress"|"completed"|"cancelled";reason:string;canApprove:boolean;observedOutcome?:string;evidenceRef?:string}):SustainabilityInitiative|null{
 const {record,actor,at,next,reason}=input;
 if(record.propertyId!==input.propertyId||!actor.trim()||!validTime(at)||reason.trim().length<8)return null;
 if(next==="approved"?(record.status!=="planned"||!input.canApprove||actor===record.createdBy):next==="inProgress"?(record.status!=="approved"||actor!==record.owner):next==="completed"?(record.status!=="inProgress"||actor!==record.owner||!input.observedOutcome?.trim()||!input.evidenceRef?.trim()):(!["planned","approved","inProgress"].includes(record.status)||!input.canApprove))return null;
 return {...record,status:next,...(next==="completed"?{observedOutcome:input.observedOutcome!.trim(),evidenceRef:input.evidenceRef!.trim()}:{}),events:[...record.events,{action:next,actor,at,reason:reason.trim()}]};
}
