import type { StayReservation } from "@/fixtures/stay-operations";
import { isValidCalendarDate } from "@/fixtures/reservation-simulation";
export interface TransferRequest {
 id:string; propertyId:string; reservationId:string; direction:"pickup"|"dropoff"; date:string; time:string; origin:string; destination:string; passengers:number; luggage:number; travelRef:string; status:"requested"|"reviewed"|"cancelled"; events:{actor:string;at:string;action:string;reason:string}[];
}
type Context={propertyId:string;actor:string;activeStaffIds:readonly string[];allowed:boolean;at:string;reservations:readonly StayReservation[]};
type Draft=Omit<TransferRequest,"propertyId"|"status"|"events">;
const authorized=(c:Context)=>c.allowed&&!!c.propertyId&&!!c.actor&&c.activeStaffIds.includes(c.actor)&&Number.isFinite(Date.parse(c.at));
export function requestTransfer(rows:readonly TransferRequest[],c:Context,d:Draft):TransferRequest[]|null {
 if(!authorized(c))return null;
 return recordTransfer(rows,c,d);
}
function recordTransfer(rows:readonly TransferRequest[],c:Pick<Context,"propertyId"|"actor"|"at"|"reservations">,d:Draft):TransferRequest[]|null{
 const stay=c.reservations.find(s=>s.id===d.reservationId);
 if(!stay||!["confirmed","checkedIn"].includes(stay.status)||!d.id.trim()||rows.some(x=>x.id===d.id)||!["pickup","dropoff"].includes(d.direction)||!isValidCalendarDate(d.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)||!d.origin.trim()||!d.destination.trim()||d.origin.trim().toLowerCase()===d.destination.trim().toLowerCase()||d.origin.length>160||d.destination.length>160||d.travelRef.length>80||!Number.isSafeInteger(d.passengers)||d.passengers<1||d.passengers>stay.guestCount||!Number.isSafeInteger(d.luggage)||d.luggage<0) return null;
 if(rows.some(x=>x.propertyId===c.propertyId&&x.reservationId===d.reservationId&&x.direction===d.direction&&x.date===d.date&&x.time===d.time&&x.status!=="cancelled"))return null;
 return [...rows,{...d,origin:d.origin.trim(),destination:d.destination.trim(),travelRef:d.travelRef.trim(),propertyId:c.propertyId,status:"requested",events:[{actor:c.actor,at:c.at,action:"requested",reason:""}]}];
}
export function reviewTransfer(rows:readonly TransferRequest[],c:Context,id:string,status:"reviewed"|"cancelled",reason:string):TransferRequest[]|null {
 const row=rows.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!authorized(c)||!row||row.status==="cancelled"||!reason.trim()||reason.length>500||!["reviewed","cancelled"].includes(status)||status==="reviewed"&&(row.status!=="requested"||[...row.events].reverse().find(e=>e.action==="requested"||e.action==="rescheduled")?.actor===c.actor||!c.reservations.some(s=>s.id===row.reservationId&&["confirmed","checkedIn"].includes(s.status))))return null;
 return rows.map(x=>x===row?{...x,status,events:[...x.events,{actor:c.actor,at:c.at,action:status,reason:reason.trim()}]}:x);
}

export function rescheduleTransfer(rows:readonly TransferRequest[],c:Context,id:string,date:string,time:string,reason:string):TransferRequest[]|null {
 const row=rows.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!authorized(c)||!row||row.status==="cancelled"||!reason.trim()||reason.length>500||(date===row.date&&time===row.time))return null;
 const validated=requestTransfer(rows.filter(x=>x!==row),c,{...row,date,time});
 if(!validated)return null;
 return rows.map(x=>x===row?{...x,date,time,status:"requested",events:[...x.events,{actor:c.actor,at:c.at,action:"rescheduled",reason:reason.trim()}]}:x);
}

type GuestContext={propertyId:string;reservationId:string;verified:boolean;at:string;reservations:readonly StayReservation[]};
export function requestGuestTransfer(rows:readonly TransferRequest[],c:GuestContext,d:Omit<Draft,"reservationId">):TransferRequest[]|null{
 if(!c.verified||!c.propertyId||!c.reservationId||!Number.isFinite(Date.parse(c.at)))return null;
 return recordTransfer(rows,{propertyId:c.propertyId,actor:"Guest portal",at:c.at,reservations:c.reservations},{...d,reservationId:c.reservationId});
}
export function guestTransferSummary(rows:readonly TransferRequest[],c:Pick<GuestContext,"propertyId"|"reservationId"|"verified">){
 if(!c.verified||!c.propertyId||!c.reservationId)return [];
 return rows.filter(r=>r.propertyId===c.propertyId&&r.reservationId===c.reservationId).map(({id,direction,date,time,origin,destination,passengers,status})=>({id,direction,date,time,origin,destination,passengers,status}));
}
