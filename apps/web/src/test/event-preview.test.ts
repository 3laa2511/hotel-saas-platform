import {describe,it,expect} from "vitest";
import {emptyEvents,addEventVenue,recordEventEnquiry,changeEventBooking} from "@/services/event-preview";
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
