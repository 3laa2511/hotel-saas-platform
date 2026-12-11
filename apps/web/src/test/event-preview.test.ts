import {describe,it,expect} from "vitest";
import {emptyEvents,addEventVenue,recordEventEnquiry,changeEventBooking,linkEventTask,advanceEvent,linkEventResource,eventResourcesReady,eventCateringReference,registerEventAttendee,changeEventAttendance,getEventAttendance,reviseEventSchedule} from "@/services/event-preview";
const c={propertyId:"P",actor:"A",allowed:true,activeStaffIds:["A","B"],at:"2026-12-11T10:00:00Z",reservations:[]};
const v=addEventVenue(emptyEvents(),c,{id:"V",name:"Hall",layout:"Theatre",capacity:30})!;
const draft={id:"E",venueId:"V",title:"Sample conference",organizer:"Sample organizer",groupId:"",attendees:20,start:"2026-12-12T10:00",end:"2026-12-12T12:00"};
describe("event preview",()=>{
 it("validates capacity, group and scope",()=>{
 expect(recordEventEnquiry(v,c,{...draft,attendees:31})).toBeNull();
 expect(recordEventEnquiry(v,c,{...draft,groupId:"missing"})).toBeNull();
 expect(recordEventEnquiry(v,{...c,propertyId:"Q"},draft)).toBeNull();
 });
 it("holds time windows and requires an independent schedule review",()=>{
 const a=recordEventEnquiry(v,c,draft)!;
 const held=changeEventBooking(a,c,"E","held","Option","2026-12-11T12:00:00Z")!;
 expect(changeEventBooking(held,c,"E","scheduled","Review")).toBeNull();
 const booked=changeEventBooking(held,{...c,actor:"B"},"E","scheduled","Review")!;
 const b=recordEventEnquiry(booked,c,{...draft,id:"E2"})!;
 expect(changeEventBooking(b,c,"E2","held","Option","2026-12-11T12:00:00Z")).toBeNull();
 const cancelled=changeEventBooking(b,c,"E","cancelled","Changed plans")!;
 expect(changeEventBooking(cancelled,c,"E2","held","Option","2026-12-11T12:00:00Z")).not.toBeNull();
 });
 it("does not allow scheduling an expired hold",()=>{
 const a=recordEventEnquiry(v,c,draft)!;
 const held=changeEventBooking(a,c,"E","held","Option","2026-12-11T11:00:00Z")!;
 expect(changeEventBooking(held,{...c,actor:"B",at:"2026-12-11T12:00:00Z"},"E","scheduled","Review")).toBeNull();
 });
});

it("requires independently reviewed, verified preparation tasks before execution",()=>{
 const a=recordEventEnquiry(v,c,draft)!;
 const h=changeEventBooking(a,c,"E","held","Option","2026-12-11T12:00:00Z")!;
 const b=changeEventBooking(h,{...c,actor:"B"},"E","scheduled","Review")!;
 const task={id:"TASK-E",propertyId:"P",source:"general" as const,title:"Setup",description:"Setup",location:"Hall",priority:"normal" as const,targetDepartmentId:"PILOT-HK" as const,assignedEmployeeId:"A",reportedByEmployeeId:"A",status:"assigned" as const,createdAt:c.at,events:[]};
 expect(advanceEvent(b,c,"E","ready","Inspect",[])).toBeNull();
 expect(linkEventTask(b,c,"E",task.id,[{...task,propertyId:"Q"}])).toBeNull();
 const linked=linkEventTask(b,c,"E",task.id,[task])!;
 expect(linkEventTask(linked,c,"E",task.id,[task])).toBeNull();
 expect(advanceEvent(linked,{...c,actor:"B"},"E","ready","Inspect",[task])).toBeNull();
 const tasks=[{...task,status:"verified" as const}];
 expect(advanceEvent(linked,c,"E","ready","Inspect",tasks)).toBeNull();
 const ready=advanceEvent(linked,{...c,actor:"B"},"E","ready","Inspect",tasks)!;
 expect(advanceEvent(ready,c,"E","completed","Skip",tasks)).toBeNull();
 const live=advanceEvent(ready,c,"E","inProgress","Start",tasks)!;
 expect(changeEventBooking(live,c,"E","cancelled","Cancel")).toBeNull();
 expect(advanceEvent(live,c,"E","completed","Close",tasks)?.bookings[0]?.status).toBe("completed");
});

it("links only scoped event resources and rechecks live source status",()=>{
 const a=recordEventEnquiry(v,c,draft)!;
 const h=changeEventBooking(a,c,"E","held","Option","2026-12-11T12:00:00Z")!;
 const b=changeEventBooking(h,{...c,actor:"B"},"E","scheduled","Review")!;
 const asset={id:"AV",name:"Projector",category:"Event equipment",location:"Store",status:"inService" as const,custodian:"Engineering",events:[]};
 const order={id:"FNB",propertyId:"P",outletId:"OUT",serviceMode:"dineIn" as const,currency:"SAR",tableLabel:eventCateringReference("E"),status:"draft" as const,items:[],createdAt:c.at,createdBy:"A",events:[]};
 const res={assets:[asset],orders:[order],workOrders:[]};
 const equipped=linkEventResource(b,c,"E","asset","AV",res)!;
 expect(linkEventResource(equipped,c,"E","asset","AV",res)).toBeNull();
 expect(linkEventResource(equipped,c,"E","catering","FNB",{...res,orders:[{...order,propertyId:"Q"}]})).toBeNull();
 const linked=linkEventResource(equipped,c,"E","catering","FNB",res)!;
 expect(eventResourcesReady(linked,linked.bookings[0]!,c,res)).toBe(false);
 const accepted={...res,orders:[{...order,status:"accepted" as const}]};
 expect(eventResourcesReady(linked,linked.bookings[0]!,c,accepted)).toBe(true);
 expect(eventResourcesReady(linked,linked.bookings[0]!,c,accepted,true)).toBe(false);
 expect(eventResourcesReady(linked,linked.bookings[0]!,c,{...accepted,assets:[{...asset,status:"underMaintenance"}]})).toBe(false);
 expect(eventResourcesReady(linked,linked.bookings[0]!,c,{...res,orders:[{...order,status:"served"}]},true)).toBe(true);
});

it("minimizes sample attendee records and enforces event scope, capacity and ordered attendance",()=>{
 const a=recordEventEnquiry(v,c,{...draft,attendees:1})!;
 const h=changeEventBooking(a,c,"E","held","Option","2026-12-11T12:00:00Z")!;
 const b=changeEventBooking(h,{...c,actor:"B"},"E","scheduled","Review")!;
 expect(registerEventAttendee(b,{...c,propertyId:"Q"},"E","G1","Sample 1")).toBeNull();
 const invited=registerEventAttendee(b,c,"E","G1","Sample 1")!;
 expect(registerEventAttendee(invited,c,"E","G2","sample 1")).toBeNull();
 expect(registerEventAttendee(invited,c,"E","G2","Sample 2")).toBeNull();
 expect(changeEventAttendance(invited,c,"E","G1","checkedIn","Early")).toBeNull();
 const accepted=changeEventAttendance(invited,c,"E","G1","accepted","RSVP")!;
 const live={...accepted,bookings:accepted.bookings.map(x=>({...x,status:"inProgress" as const}))};
 const checked=changeEventAttendance(live,c,"E","G1","checkedIn","Sample arrival")!;
 expect(getEventAttendance(checked.bookings[0]!)).toEqual({expected:1,registered:1,accepted:1,checkedIn:1,declined:0});
 expect(changeEventAttendance(checked,c,"E","G1","checkedIn","Duplicate")).toBeNull();
 expect(changeEventAttendance(checked,{...c,allowed:false},"E","G1","checkedIn","Unauthorized")).toBeNull();
});

it("reopens review after a schedule revision and preserves the previous window",()=>{
 const a=recordEventEnquiry(v,c,draft)!;
 const h=changeEventBooking(a,c,"E","held","Option","2026-12-11T12:00:00Z")!;
 const b=changeEventBooking(h,{...c,actor:"B"},"E","scheduled","Review")!;
 const invited=registerEventAttendee(b,c,"E","G1","Sample 1")!;
 const accepted=changeEventAttendance(invited,c,"E","G1","accepted","RSVP")!;
 const change={venueId:"V",start:"2026-12-13T10:00",end:"2026-12-13T12:00",reason:"Postponed"};
 const deps={tasks:[],orders:[]};
 const revised=reviseEventSchedule(accepted,c,"E",change,deps)!;
 expect(revised.bookings[0]?.status).toBe("enquiry");
 expect(revised.bookings[0]?.holdUntil).toBeUndefined();
 expect(revised.bookings[0]?.scheduleHistory?.[0]?.start).toBe(draft.start);
 expect(revised.bookings[0]?.attendeeRegister?.[0]?.status).toBe("invited");
 expect(changeEventBooking(revised,{...c,actor:"B"},"E","scheduled","Skip hold")).toBeNull();
 const linked={...accepted,bookings:accepted.bookings.map(x=>({...x,cateringOrderIds:["PENDING"]}))};
 expect(reviseEventSchedule(linked,c,"E",change,deps)).toBeNull();
 expect(changeEventBooking(linked,c,"E","cancelled","Cancel")).toBeNull();
 const other=recordEventEnquiry(accepted,c,{...draft,id:"E2",start:change.start,end:change.end})!;
 const held=changeEventBooking(other,c,"E2","held","Option","2026-12-11T12:00:00Z")!;
 expect(reviseEventSchedule(held,c,"E",change,deps)).toBeNull();
});
