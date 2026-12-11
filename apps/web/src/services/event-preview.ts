import type {EventFinanceReview} from "@/services/event-finance-preview";
import type {EventQuote} from "@/services/event-commercial-preview";
import type {FnbOrder} from "@/services/food-beverage";
import type {MaintenanceAsset,WorkOrder} from "@/services/maintenance";
import type {StaffWorkTask} from "@/services/staff";
import type {StayReservation} from "@/fixtures/stay-operations";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
import {listGroupExperienceSummaries} from "@/services/group-experience-preview";
export interface EventVenue {id:string;propertyId:string;name:string;layout:string;capacity:number;available:boolean}
export type EventStatus="enquiry"|"held"|"scheduled"|"ready"|"inProgress"|"completed"|"cancelled";
export interface EventAttendee {id:string;reference:string;status:"invited"|"accepted"|"declined"|"checkedIn";events:{actor:string;at:string;action:string;reason:string}[]}
export interface EventScheduleRevision {venueId:string;start:string;end:string;status:EventStatus;holdUntil:string;taskIds:string[];assetIds:string[];cateringOrderIds:string[];actor:string;at:string;reason:string}
export interface EventBooking {id:string;propertyId:string;venueId:string;title:string;organizer:string;groupId:string;attendees:number;start:string;end:string;status:EventStatus;holdUntil?:string;taskIds?:string[];assetIds?:string[];cateringOrderIds?:string[];attendeeRegister?:EventAttendee[];quotes?:EventQuote[];scheduleHistory?:EventScheduleRevision[];financeReviews?:EventFinanceReview[];events:{actor:string;at:string;action:string;reason:string}[]}
export interface EventPreview {venues:EventVenue[];bookings:EventBooking[]}
export const emptyEvents=():EventPreview=>({venues:[],bookings:[]});
type Context={propertyId:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string;reservations:readonly StayReservation[]};
const permitted=(c:Context)=>c.allowed&&!!c.propertyId&&c.activeStaffIds.includes(c.actor)&&Number.isFinite(Date.parse(c.at));
const timeValid=(s:string)=>/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(s)&&isValidCalendarDate(s.slice(0,10));
const blocks=(b:EventBooking,at:string)=>["scheduled","ready","inProgress","completed"].includes(b.status)||b.status==="held"&&Date.parse(b.holdUntil??"")>Date.parse(at);
const conflict=(f:EventPreview,b:EventBooking,c:Context)=>f.bookings.some(x=>x.id!==b.id&&x.propertyId===c.propertyId&&x.venueId===b.venueId&&blocks(x,c.at)&&x.start<b.end&&b.start<x.end);
const eligible=(c:Context,groupId:string)=>!groupId||listGroupExperienceSummaries(c.propertyId,c.reservations).some(g=>g.id===groupId&&["expected","inHouse"].includes(g.status));
export function addEventVenue(f:EventPreview,c:Context,v:Omit<EventVenue,"propertyId"|"available">):EventPreview|null{
 if(!permitted(c)||!v.id.trim()||!v.name.trim()||v.name.length>120||!v.layout.trim()||v.layout.length>80||!Number.isSafeInteger(v.capacity)||v.capacity<1||f.venues.some(x=>x.id===v.id||x.propertyId===c.propertyId&&x.name.toLowerCase()===v.name.trim().toLowerCase()))return null;
 return {...f,venues:[...f.venues,{...v,name:v.name.trim(),layout:v.layout.trim(),propertyId:c.propertyId,available:true}]};
}
export function recordEventEnquiry(f:EventPreview,c:Context,d:Omit<EventBooking,"propertyId"|"status"|"events"|"holdUntil"|"taskIds"|"assetIds"|"cateringOrderIds"|"attendeeRegister"|"quotes"|"scheduleHistory"|"financeReviews">):EventPreview|null{
 const venue=f.venues.find(v=>v.id===d.venueId&&v.propertyId===c.propertyId&&v.available);
 if(!permitted(c)||!venue||!d.id.trim()||f.bookings.some(b=>b.id===d.id)||!d.title.trim()||d.title.length>120||!d.organizer.trim()||d.organizer.length>120||!eligible(c,d.groupId)||!Number.isSafeInteger(d.attendees)||d.attendees<1||d.attendees>venue.capacity||!timeValid(d.start)||!timeValid(d.end)||d.start>=d.end)return null;
 return {...f,bookings:[...f.bookings,{...d,title:d.title.trim(),organizer:d.organizer.trim(),propertyId:c.propertyId,status:"enquiry",events:[{actor:c.actor,at:c.at,action:"enquiry",reason:""}]}]};
}
export function changeEventBooking(f:EventPreview,c:Context,id:string,status:"held"|"scheduled"|"cancelled",reason:string,holdUntil="",dependencies:EventChangeDependencies={tasks:[],orders:[]}):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!permitted(c)||!b||!["enquiry","held","scheduled","ready"].includes(b.status)||!reason.trim()||reason.length>500)return null;
 if(status==="cancelled"&&!canReleaseEventDependencies(b,dependencies))return null;
 if(status!=="cancelled"){
 const venue=f.venues.find(v=>v.id===b.venueId&&v.propertyId===c.propertyId&&v.available);
 if(!venue||venue.capacity<b.attendees||!eligible(c,b.groupId)||conflict(f,b,c))return null;
 if(status==="held"&&(b.status!=="enquiry"&&!(b.status==="held"&&!blocks(b,c.at))||!Number.isFinite(Date.parse(holdUntil))||Date.parse(holdUntil)<=Date.parse(c.at)))return null;
 if(status==="scheduled"&&(b.status!=="held"||!blocks(b,c.at)||b.events.at(-1)?.actor===c.actor))return null;
 }
 const next:EventBooking={...b,status,...(status==="held"?{holdUntil}:{}),...(status==="cancelled"?{quotes:supersedeOpenQuotes(b),scheduleHistory:[...(b.scheduleHistory??[]),scheduleSnapshot(b,c,reason)]}:{}),events:[...b.events,{actor:c.actor,at:c.at,action:status,reason:reason.trim()}]};
 return {...f,bookings:f.bookings.map(x=>x===b?next:x)};
}

export function linkEventTask(f:EventPreview,c:Context,id:string,taskId:string,tasks:readonly StaffWorkTask[]):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId&&x.status==="scheduled");
 const task=tasks.find(t=>t.id===taskId&&t.propertyId===c.propertyId&&t.status!=="cancelled"&&t.source==="general"&&!t.sourceReference);
 if(!permitted(c)||!b||!task||f.bookings.some(x=>x.propertyId===c.propertyId&&x.taskIds?.includes(taskId)))return null;
 const next:EventBooking={...b,taskIds:[...(b.taskIds??[]),taskId],events:[...b.events,{actor:c.actor,at:c.at,action:"taskLinked",reason:taskId}]};
 return {...f,bookings:f.bookings.map(x=>x===b?next:x)};
}
export function eventTasksVerified(b:EventBooking,tasks:readonly StaffWorkTask[]):boolean{
 return !!b.taskIds?.length&&b.taskIds.every(id=>tasks.some(t=>t.id===id&&t.propertyId===b.propertyId&&t.status==="verified"));
}
export function advanceEvent(f:EventPreview,c:Context,id:string,status:"ready"|"inProgress"|"completed",reason:string,tasks:readonly StaffWorkTask[],resources:EventResources={assets:[],orders:[],workOrders:[]}):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!permitted(c)||!b||!reason.trim()||reason.length>500)return null;
 const valid=(b.status==="scheduled"&&status==="ready")||(b.status==="ready"&&status==="inProgress")||(b.status==="inProgress"&&status==="completed");
 if(!valid||!eventResourcesReady(f,b,c,resources,status==="completed"))return null;
 if(status!=="completed"&&(!eventTasksVerified(b,tasks)||!eligible(c,b.groupId)||!f.venues.some(v=>v.id===b.venueId&&v.propertyId===c.propertyId&&v.available)))return null;
 if(status==="ready"&&(b.events.filter(e=>e.action==="taskLinked").some(e=>e.actor===c.actor)||tasks.some(t=>b.taskIds?.includes(t.id)&&t.assignedEmployeeId===c.actor)))return null;
 return {...f,bookings:f.bookings.map(x=>x===b?{...b,status,events:[...b.events,{actor:c.actor,at:c.at,action:status,reason:reason.trim()}]}:x)};
}

export type EventResources={assets:readonly MaintenanceAsset[];orders:readonly FnbOrder[];workOrders:readonly WorkOrder[]};
export const eventCateringReference=(id:string)=>"event:"+id;
function equipmentAvailable(f:EventPreview,b:EventBooking,c:Context,id:string,r:EventResources){
 return r.assets.some(a=>a.id===id&&a.category==="Event equipment"&&a.status==="inService")&&!r.workOrders.some(w=>w.assetId===id&&w.status!=="closed"&&w.status!=="cancelled")&&!f.bookings.some(x=>x.id!==b.id&&x.propertyId===c.propertyId&&blocks(x,c.at)&&x.assetIds?.includes(id)&&x.start<b.end&&b.start<x.end);
}
export function linkEventResource(f:EventPreview,c:Context,id:string,kind:"asset"|"catering",resourceId:string,r:EventResources):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId&&x.status==="scheduled");
 if(!permitted(c)||!b)return null;
 if(kind==="asset"&&(!equipmentAvailable(f,b,c,resourceId,r)||b.assetIds?.includes(resourceId)))return null;
 if(kind==="catering"&&(!r.orders.some(o=>o.id===resourceId&&o.propertyId===c.propertyId&&o.serviceMode==="dineIn"&&o.tableLabel===eventCateringReference(b.id)&&o.status!=="cancelled")||f.bookings.some(x=>x.propertyId===c.propertyId&&x.cateringOrderIds?.includes(resourceId))))return null;
 const next:EventBooking={...b,...(kind==="asset"?{assetIds:[...(b.assetIds??[]),resourceId]}:{cateringOrderIds:[...(b.cateringOrderIds??[]),resourceId]}),events:[...b.events,{actor:c.actor,at:c.at,action:kind+"Linked",reason:resourceId}]};
 return {...f,bookings:f.bookings.map(x=>x===b?next:x)};
}
export function eventResourcesReady(f:EventPreview,b:EventBooking,c:Context,r:EventResources,closing=false):boolean{
 return (closing||(b.assetIds??[]).every(id=>equipmentAvailable(f,b,c,id,r)))&&(b.cateringOrderIds??[]).every(id=>r.orders.some(o=>o.id===id&&o.propertyId===c.propertyId&&o.serviceMode==="dineIn"&&o.tableLabel===eventCateringReference(b.id)&&(closing?["served","billed"]:["accepted","preparing","ready","served","billed"]).includes(o.status)));
}

export function registerEventAttendee(f:EventPreview,c:Context,eventId:string,id:string,reference:string):EventPreview|null{
 const b=f.bookings.find(x=>x.id===eventId&&x.propertyId===c.propertyId&&["scheduled","ready"].includes(x.status));
 if(!permitted(c)||!b||!id.trim()||!reference.trim()||reference.trim().length>80)return null;
 const rows=b.attendeeRegister??[];
 if(rows.some(x=>x.id===id||x.reference.toLowerCase()===reference.trim().toLowerCase()))return null;
 const venue=f.venues.find(v=>v.id===b.venueId&&v.propertyId===c.propertyId);
 if(!venue||!venue.available||rows.length>=Math.min(venue.capacity,b.attendees))return null;
 const attendee:EventAttendee={id,reference:reference.trim(),status:"invited",events:[{actor:c.actor,at:c.at,action:"invited",reason:""}]};
 return {...f,bookings:f.bookings.map(x=>x===b?{...b,attendeeRegister:[...rows,attendee]}:x)};
}
export function changeEventAttendance(f:EventPreview,c:Context,eventId:string,attendeeId:string,status:"accepted"|"declined"|"checkedIn",reason:string):EventPreview|null{
 const b=f.bookings.find(x=>x.id===eventId&&x.propertyId===c.propertyId);
 const a=b?.attendeeRegister?.find(x=>x.id===attendeeId);
 if(!permitted(c)||!b||!a||!reason.trim()||reason.length>500)return null;
 if(status==="checkedIn"){
  const venue=f.venues.find(v=>v.id===b.venueId&&v.propertyId===c.propertyId);
  if(b.status!=="inProgress"||a.status!=="accepted"||!venue||!venue.available||(b.attendeeRegister??[]).filter(x=>x.status==="checkedIn").length>=Math.min(venue.capacity,b.attendees))return null;
 }else if(!["scheduled","ready"].includes(b.status)||!(a.status==="invited"||a.status==="accepted"&&status==="declined"||a.status==="declined"&&status==="accepted"))return null;
 const updated:EventAttendee={...a,status,events:[...a.events,{actor:c.actor,at:c.at,action:status,reason:reason.trim()}]};
 return {...f,bookings:f.bookings.map(x=>x===b?{...b,attendeeRegister:(b.attendeeRegister??[]).map(y=>y===a?updated:y)}:x)};
}
export function getEventAttendance(b:EventBooking){
 const rows=b.attendeeRegister??[];
 return {expected:b.attendees,registered:rows.length,accepted:rows.filter(a=>a.status==="accepted"||a.status==="checkedIn").length,checkedIn:rows.filter(a=>a.status==="checkedIn").length,declined:rows.filter(a=>a.status==="declined").length};
}

export type EventChangeDependencies={tasks:readonly StaffWorkTask[];orders:readonly FnbOrder[]};
export function canReleaseEventDependencies(b:EventBooking,d:EventChangeDependencies):boolean{
 // An accepted quote requires a separate commercial amendment/settlement workflow.
 if(b.quotes?.some(q=>q.status==="acceptanceRecorded"))return false;
 return (b.taskIds??[]).every(id=>d.tasks.some(t=>t.id===id&&t.propertyId===b.propertyId&&["verified","cancelled"].includes(t.status)))&&(b.cateringOrderIds??[]).every(id=>d.orders.some(o=>o.id===id&&o.propertyId===b.propertyId&&o.status==="cancelled"));
}
function supersedeOpenQuotes(b:EventBooking):EventQuote[]{
 return (b.quotes??[]).map(q=>q.status==="draft"||q.status==="approved"?{...q,status:"superseded"}:q);
}
function scheduleSnapshot(b:EventBooking,c:Context,reason:string):EventScheduleRevision{
 return {venueId:b.venueId,start:b.start,end:b.end,status:b.status,holdUntil:b.holdUntil??"",taskIds:[...(b.taskIds??[])],assetIds:[...(b.assetIds??[])],cateringOrderIds:[...(b.cateringOrderIds??[])],actor:c.actor,at:c.at,reason:reason.trim()};
}
export function reviseEventSchedule(f:EventPreview,c:Context,id:string,d:{venueId:string;start:string;end:string;reason:string},dependencies:EventChangeDependencies):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId);
 const venue=f.venues.find(v=>v.id===d.venueId&&v.propertyId===c.propertyId&&v.available);
 if(!permitted(c)||!b||!venue||!["enquiry","held","scheduled","ready"].includes(b.status)||!d.reason.trim()||d.reason.length>500||!canReleaseEventDependencies(b,dependencies)||!eligible(c,b.groupId)||b.attendees>venue.capacity||!timeValid(d.start)||!timeValid(d.end)||d.start>=d.end||(b.venueId===d.venueId&&b.start===d.start&&b.end===d.end))return null;
 const next:EventBooking={...b,venueId:d.venueId,start:d.start,end:d.end,status:"enquiry",taskIds:[],assetIds:[],cateringOrderIds:[],quotes:supersedeOpenQuotes(b),attendeeRegister:(b.attendeeRegister??[]).map(a=>a.status==="accepted"?{...a,status:"invited",events:[...a.events,{actor:c.actor,at:c.at,action:"reconfirmationRequired",reason:d.reason.trim()}]}:a),scheduleHistory:[...(b.scheduleHistory??[]),scheduleSnapshot(b,c,d.reason)],events:[...b.events,{actor:c.actor,at:c.at,action:"scheduleRevised",reason:d.reason.trim()}]};
 delete next.holdUntil;
 if(conflict(f,next,c))return null;
 return {...f,bookings:f.bookings.map(x=>x===b?next:x)};
}
