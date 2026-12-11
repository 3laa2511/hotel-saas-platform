import {describe,it,expect} from "vitest";
import {emptyFleet,addVehicle,authorizeDriver,assignTrip,finishTrip,advanceTrip,setVehicleAvailability,revokeDriver} from "@/services/fleet-preview";
import type {TransferRequest} from "@/services/transfer-request-preview";
const c={propertyId:"P",actor:"A",allowed:true,activeStaffIds:["A","D"],at:"2026-12-11T10:00:00Z"};
const req:TransferRequest={id:"R",propertyId:"P",reservationId:"S",direction:"pickup",date:"2026-12-12",time:"10:00",origin:"Airport",destination:"Hotel",passengers:2,luggage:0,travelRef:"",status:"reviewed",events:[]};
const v=addVehicle(emptyFleet(),c,{id:"V",label:"Sample van",capacity:4,available:true})!;
const f=authorizeDriver(v,c,"D","V")!;
const d={id:"T",requestId:"R",vehicleId:"V",driverId:"D",end:"11:00"};
describe("fleet preview",()=>{
 it("rejects unauthorized, unavailable and oversized assignments",()=>{
 expect(assignTrip(v,c,[req],d)).toBeNull();
 expect(assignTrip(f,c,[{...req,passengers:5}],d)).toBeNull();
 expect(assignTrip(f,{...c,propertyId:"Q"},[req],d)).toBeNull();
 expect(assignTrip(setVehicleAvailability(f,c,"V",false,"Maintenance")!,c,[req],d)).toBeNull();
 });
 it("prevents overlapping trips and active resource changes",()=>{
 const assigned=assignTrip(f,c,[req],d)!;
 const other={...req,id:"R2",time:"10:30"};
 expect(assignTrip(assigned,c,[other],{...d,id:"T2",requestId:"R2",end:"12:00"})).toBeNull();
 expect(setVehicleAvailability(assigned,c,"V",false,"Maintenance")).toBeNull();
 expect(revokeDriver(assigned,c,"D","V")).toBeNull();
 expect(finishTrip(assigned,c,"T","cancelled","")).toBeNull();
 const closed=finishTrip(assigned,c,"T","cancelled","Changed plans")!;
 expect(closed.trips[0]?.closeReason).toBe("Changed plans");
 expect(revokeDriver(closed,c,"D","V")?.drivers[0]?.authorizedVehicleIds).toEqual([]);
 });
});

it("requires ordered trip transitions and retains resource locks during travel",()=>{
 const a=assignTrip(f,c,[req],d)!;
 expect(finishTrip(a,c,"T","completed","Done")).toBeNull();
 expect(advanceTrip(a,c,"T",[req],"inProgress")).toBeNull();
 expect(advanceTrip(a,c,"T",[{...req,status:"cancelled"}],"dispatched")).toBeNull();
 const dispatched=advanceTrip(a,c,"T",[req],"dispatched")!;
 const moving=advanceTrip(dispatched,c,"T",[req],"inProgress")!;
 expect(setVehicleAvailability(moving,c,"V",false,"Maintenance")).toBeNull();
 expect(finishTrip(moving,c,"T","completed","Arrived")?.trips[0]?.status).toBe("completed");
});
