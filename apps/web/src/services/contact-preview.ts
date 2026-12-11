export type ConversationStatus="open"|"assigned"|"waiting"|"resolved"|"closed";
export interface LocalMessage {id:string;sender:"guest"|"staff";actor:string;body:string;at:string;}
export interface LocalConversation {id:string;propertyId:string;reservationRef:string;topic:string;status:ConversationStatus;assignee?:string;messages:LocalMessage[];events:{action:string;actor:string;at:string;reason?:string}[];}
export interface ManualInteraction {id:string;propertyId:string;channel:"phone"|"email"|"inPerson"|"website";direction:"inbound"|"outbound";reference:string;summary:string;actor:string;at:string;callback?:{dueAt:string;owner:string;status:"pending"|"completed";outcome?:string;completedBy?:string;completedAt?:string};}
const timestamp=(s:string)=>Number.isFinite(Date.parse(s));
export function openLocalConversation(input:{id:string;propertyId:string;reservationRef:string;topic:string;body:string;at:string;guestVerified:boolean}):LocalConversation|null{
 if(!input.guestVerified||![input.id,input.propertyId,input.reservationRef,input.topic,input.body].every(s=>s.trim())||input.topic.length>120||input.body.length>2000||!timestamp(input.at))return null;
 return {id:input.id,propertyId:input.propertyId,reservationRef:input.reservationRef,topic:input.topic.trim(),status:"open",messages:[{id:input.id+"-M1",sender:"guest",actor:"Sample guest",body:input.body.trim(),at:input.at}],events:[{action:"opened",actor:"Sample guest",at:input.at}]};
}
export function appendLocalMessage(input:{record:LocalConversation;propertyId:string;reservationRef?:string;guestVerified:boolean;staffAllowed:boolean;sender:"guest"|"staff";actor:string;body:string;at:string}):LocalConversation|null{
 const {record,sender,actor,body,at}=input;
 if(record.propertyId!==input.propertyId||record.status==="closed"||!body.trim()||body.length>2000||!timestamp(at)||!actor.trim())return null;
 if(sender==="guest"?(!input.guestVerified||record.reservationRef!==input.reservationRef):(!input.staffAllowed||record.assignee!==actor))return null;
 return {...record,status:sender==="guest"&&["waiting","resolved"].includes(record.status)?"open":record.status,messages:[...record.messages,{id:record.id+"-M"+(record.messages.length+1),sender,actor,body:body.trim(),at}]};
}
export function transitionConversation(input:{record:LocalConversation;propertyId:string;actor:string;at:string;staffAllowed:boolean;next:"assigned"|"waiting"|"resolved"|"closed";reason:string;assignee?:string}):LocalConversation|null{
 const {record,actor,at,next,reason}=input;
 if(!input.staffAllowed||record.propertyId!==input.propertyId||!actor.trim()||!timestamp(at)||!reason.trim()||record.status==="closed")return null;
 if(next==="assigned"?(!["open","assigned","waiting"].includes(record.status)||!input.assignee?.trim()):record.assignee!==actor||!(next==="waiting"?record.status==="assigned":next==="resolved"?["assigned","waiting"].includes(record.status):record.status==="resolved"))return null;
 return {...record,status:next,...(next==="assigned"&&input.assignee?{assignee:input.assignee}:{}),events:[...record.events,{action:next,actor,at,reason:reason.trim()}]};
}
export function recordManualInteraction(input:ManualInteraction):ManualInteraction|null{
 if(![input.id,input.propertyId,input.actor,input.reference,input.summary].every(s=>s.trim())||!timestamp(input.at)||input.summary.length>2000)return null;
 if(input.callback&&(!timestamp(input.callback.dueAt)||Date.parse(input.callback.dueAt)<=Date.parse(input.at)||!input.callback.owner.trim()||input.callback.status!=="pending"))return null;
 return input;
}
export function completeManualCallback(input:{record:ManualInteraction;propertyId:string;actor:string;outcome:string;at:string}):ManualInteraction|null{
 const {record,actor,outcome,at}=input;if(record.propertyId!==input.propertyId||record.callback?.status!=="pending"||record.callback.owner!==actor||!outcome.trim()||!timestamp(at))return null;
 return {...record,callback:{...record.callback,status:"completed",outcome:outcome.trim(),completedBy:actor,completedAt:at}};
}
