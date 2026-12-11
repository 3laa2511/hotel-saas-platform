import type {TransferRequest} from "@/services/transfer-request-preview";
export interface Vehicle {id:string;propertyId:string;label:string;capacity:number;available:boolean;availabilityReason?:string}
export interface Driver {employeeId:string;propertyId:string;authorizedVehicleIds:string[]}
export interface Trip {id:string;propertyId:string;requestId:string;vehicleId:string;driverId:string;date:string;start:string;end:string;status:"assigned"|"dispatched"|"inProgress"|"completed"|"cancelled";progress?:{status:"dispatched"|"inProgress";actor:string;at:string}[];actor:string;at:string;closedBy?:string;closedAt?:string;closeReason?:string}
export interface FleetPreview {vehicles:Vehicle[];drivers:Driver[];trips:Trip[]}
export const emptyFleet=():FleetPreview=>({vehicles:[],drivers:[],trips:[]});
type Context={propertyId:string;actor:string;allowed:boolean;activeStaffIds:readonly string[];at:string};
const allowed=(c:Context)=>c.allowed&&!!c.propertyId&&!!c.actor&&c.activeStaffIds.includes(c.actor)&&Number.isFinite(Date.parse(c.at));
export function addVehicle(f:FleetPreview,c:Context,v:Omit<Vehicle,"propertyId">):FleetPreview|null{
 if(!allowed(c)||!v.id.trim()||!v.label.trim()||v.label.length>100||!Number.isSafeInteger(v.capacity)||v.capacity<1||f.vehicles.some(x=>x.id===v.id||x.propertyId===c.propertyId&&x.label.toLowerCase()===v.label.trim().toLowerCase()))return null;
 return {...f,vehicles:[...f.vehicles,{...v,label:v.label.trim(),propertyId:c.propertyId}]};
}
export function authorizeDriver(f:FleetPreview,c:Context,employeeId:string,vehicleId:string):FleetPreview|null{
 if(!allowed(c)||!c.activeStaffIds.includes(employeeId)||!f.vehicles.some(v=>v.id===vehicleId&&v.propertyId===c.propertyId))return null;
 const d=f.drivers.find(x=>x.employeeId===employeeId&&x.propertyId===c.propertyId);
 if(d?.authorizedVehicleIds.includes(vehicleId))return null;
 return {...f,drivers:[...f.drivers.filter(x=>x!==d),{employeeId,propertyId:c.propertyId,authorizedVehicleIds:[...(d?.authorizedVehicleIds??[]),vehicleId]}]};
}
export function assignTrip(f:FleetPreview,c:Context,requests:readonly TransferRequest[],d:Pick<Trip,"id"|"requestId"|"vehicleId"|"driverId"|"end">):FleetPreview|null{
 const req=requests.find(x=>x.id===d.requestId&&x.propertyId===c.propertyId&&x.status==="reviewed");
 const v=f.vehicles.find(x=>x.id===d.vehicleId&&x.propertyId===c.propertyId&&x.available);
 const driver=f.drivers.find(x=>x.employeeId===d.driverId&&x.propertyId===c.propertyId&&x.authorizedVehicleIds.includes(d.vehicleId));
 if(!allowed(c)||!req||!v||!driver||!c.activeStaffIds.includes(d.driverId)||v.capacity<req.passengers||!d.id.trim()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.end)||d.end<=req.time||f.trips.some(t=>t.id===d.id||t.propertyId===c.propertyId&&(t.requestId===req.id&&t.status!=="cancelled"||isActiveTrip(t)&&t.date===req.date&&t.start<d.end&&req.time<t.end&&(t.vehicleId===v.id||t.driverId===driver.employeeId))))return null;
 return {...f,trips:[...f.trips,{...d,propertyId:c.propertyId,date:req.date,start:req.time,status:"assigned",actor:c.actor,at:c.at}]};
}
export const isActiveTrip=(t:Trip)=>["assigned","dispatched","inProgress"].includes(t.status);
export function advanceTrip(f:FleetPreview,c:Context,id:string,requests:readonly TransferRequest[],status:"dispatched"|"inProgress"):FleetPreview|null{
 const t=f.trips.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!allowed(c)||!t||!requests.some(r=>r.id===t.requestId&&r.propertyId===c.propertyId&&r.status==="reviewed"&&r.date===t.date&&r.time===t.start)||!c.activeStaffIds.includes(t.driverId)||!f.vehicles.some(v=>v.id===t.vehicleId&&v.propertyId===c.propertyId&&v.available)||!f.drivers.some(d=>d.propertyId===c.propertyId&&d.employeeId===t.driverId&&d.authorizedVehicleIds.includes(t.vehicleId))||!(t.status==="assigned"&&status==="dispatched"||t.status==="dispatched"&&status==="inProgress"))return null;
 return {...f,trips:f.trips.map(x=>x===t?{...x,status,progress:[...(x.progress??[]),{status,actor:c.actor,at:c.at}]}:x)};
}
export function finishTrip(f:FleetPreview,c:Context,id:string,status:"completed"|"cancelled",reason:string):FleetPreview|null{
 if(!allowed(c)||!reason.trim()||reason.length>500||!["completed","cancelled"].includes(status)||!f.trips.some(t=>t.id===id&&t.propertyId===c.propertyId&&(status==="completed"?t.status==="inProgress":isActiveTrip(t))))return null;
 return {...f,trips:f.trips.map(t=>t.id===id&&t.propertyId===c.propertyId?{...t,status,closedBy:c.actor,closedAt:c.at,closeReason:reason.trim()}:t)};
}

export function setVehicleAvailability(f:FleetPreview,c:Context,id:string,available:boolean,reason:string):FleetPreview|null{
 const v=f.vehicles.find(x=>x.id===id&&x.propertyId===c.propertyId);
 if(!allowed(c)||!v||v.available===available||!reason.trim()||reason.length>500||f.trips.some(t=>t.propertyId===c.propertyId&&t.vehicleId===id&&isActiveTrip(t)))return null;
 return {...f,vehicles:f.vehicles.map(x=>x===v?{...x,available,availabilityReason:reason.trim()}:x)};
}
export function revokeDriver(f:FleetPreview,c:Context,employeeId:string,vehicleId:string):FleetPreview|null{
 const d=f.drivers.find(x=>x.propertyId===c.propertyId&&x.employeeId===employeeId&&x.authorizedVehicleIds.includes(vehicleId));
 if(!allowed(c)||!d||f.trips.some(t=>t.propertyId===c.propertyId&&t.driverId===employeeId&&t.vehicleId===vehicleId&&isActiveTrip(t)))return null;
 return {...f,drivers:f.drivers.map(x=>x===d?{...x,authorizedVehicleIds:x.authorizedVehicleIds.filter(id=>id!==vehicleId)}:x)};
}
