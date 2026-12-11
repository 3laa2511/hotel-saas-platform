import type {StayReservation} from "@/fixtures/stay-operations";
import {isValidCalendarDate} from "@/fixtures/reservation-simulation";
import {listGroupExperienceSummaries} from "@/services/group-experience-preview";
export interface EventVenue {id:string;propertyId:string;name:string;layout:string;capacity:number;available:boolean}
export type EventStatus="enquiry"|"held"|"scheduled"|"cancelled";
export interface EventBooking {id:string;propertyId:string;venueId:string;title:string;organizer:string;groupId:string;attendees:number;start:string;end:string;status:EventStatus;holdUntil?:string;events:{actor:string;at:string;action:string;reason:string}[]}
export interface EventPreview {venues:EventVenue[];bookings:EventBooking[]}
export const emptyEvents=():EventPreview=>({venues:[],bookings:[]});
type Context={propertyId:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string;reservations:readonly StayReservation[]};
const permitted=(c:Context)=>c.allowed&&!!c.propertyId&&c.activeStaffIds.includes(c.actor)&&Number.isFinite(Date.parse(c.at));
const timeValid=(s:string)=>/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(s)&&isValidCalendarDate(s.slice(0,10));
const blocks=(b:EventBooking,at:string)=>b.status==="scheduled"||b.status==="held"&&Date.parse(b.holdUntil??"")>Date.parse(at);
const conflict=(f:EventPreview,b:EventBooking,c:Context)=>f.bookings.some(x=>x.id!==b.id&&x.propertyId===c.propertyId&&x.venueId===b.venueId&&blocks(x,c.at)&&x.start<b.end&&b.start<x.end);
const eligible=(c:Context,groupId:string)=>!groupId||listGroupExperienceSummaries(c.propertyId,c.reservations).some(g=>g.id===groupId&&["expected","inHouse"].includes(g.status));
export function addEventVenue(f:EventPreview,c:Context,v:Omit<EventVenue,"propertyId"|"available">):EventPreview|null{
 if(!permitted(c)||!v.id.trim()||!v.name.trim()||v.name.length>120||!v.layout.trim()||v.layout.length>80||!Number.isSafeInteger(v.capacity)||v.capacity<1||f.venues.some(x=>x.id===v.id||x.propertyId===c.propertyId&&x.name.toLowerCase()===v.name.trim().toLowerCase()))return null;
 return {...f,venues:[...f.venues,{...v,name:v.name.trim(),layout:v.layout.trim(),propertyId:c.propertyId,available:true}]};
}
export function recordEventEnquiry(f:EventPreview,c:Context,d:Omit<EventBooking,"propertyId"|"status"|"events"|"holdUntil">):EventPreview|null{
 const venue=f.venues.find(v=>v.id===d.venueId&&v.propertyId===c.propertyId&&v.available);
 if(!permitted(c)||!venue||!d.id.trim()||f.bookings.some(b=>b.id===d.id)||!d.title.trim()||d.title.length>120||!d.organizer.trim()||d.organizer.length>120||!eligible(c,d.groupId)||!Number.isSafeInteger(d.attendees)||d.attendees<1||d.attendees>venue.capacity||!timeValid(d.start)||!timeValid(d.end)||d.start>=d.end)return null;
 return {...f,bookings:[...f.bookings,{...d,title:d.title.trim(),organizer:d.organizer.trim(),propertyId:c.propertyId,status:"enquiry",events:[{actor:c.actor,at:c.at,action:"enquiry",reason:""}]}]};
}
export function changeEventBooking(f:EventPreview,c:Context,id:string,status:"held"|"scheduled"|"cancelled",reason:string,holdUntil=""):EventPreview|null{
 const b=f.bookings.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!permitted(c)||!b||b.status==="cancelled"||!reason.trim()||reason.length>500)return null;
 if(status!=="cancelled"){
 const venue=f.venues.find(v=>v.id===b.venueId&&v.propertyId===c.propertyId&&v.available);
 if(!venue||venue.capacity<b.attendees||!eligible(c,b.groupId)||conflict(f,b,c))return null;
 if(status==="held"&&(b.status!=="enquiry"&&!(b.status==="held"&&!blocks(b,c.at))||!Number.isFinite(Date.parse(holdUntil))||Date.parse(holdUntil)<=Date.parse(c.at)))return null;
 if(status==="scheduled"&&(b.status!=="held"||!blocks(b,c.at)||b.events.at(-1)?.actor===c.actor))return null;
 }
 const next:EventBooking={...b,status,...(status==="held"?{holdUntil}:{}),events:[...b.events,{actor:c.actor,at:c.at,action:status,reason:reason.trim()}]};
 return {...f,bookings:f.bookings.map(x=>x===b?next:x)};
}
