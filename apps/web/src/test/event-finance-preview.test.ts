import {it,expect} from "vitest";
import {eventFinancePrefix,eventFinanceEntries,recordEventFinanceReview,eventFinanceReviewCurrent,summarizeEventOperations} from "@/services/event-finance-preview";
import type {EventBooking,EventPreview} from "@/services/event-preview";
import type {JournalEntry} from "@/services/accounting-ledger";
import type {DocumentMetadata} from "@/services/governance-preview";
const at="2026-12-11T10:00:00Z";
const b:EventBooking={id:"E",propertyId:"P",venueId:"V",title:"Sample",organizer:"Sample",groupId:"",attendees:20,start:"2026-12-10T10:00",end:"2026-12-10T12:00",status:"completed",events:[],quotes:[{id:"Q",revision:1,currency:"SAR",lines:[{description:"Venue",quantity:1,unitMinor:1000}],totalMinor:1000,validUntil:at,terms:"Sample",createdBy:"A",createdAt:at,status:"acceptanceRecorded",contract:{documentId:"D",versionId:"V1",recordedBy:"B",at,reason:"Evidence"}}]};
const f:EventPreview={venues:[],bookings:[b]};
const doc:DocumentMetadata={id:"D",propertyId:"P",title:"Sample",category:"legal",entityRef:"event:E:quote:Q",owner:"A",createdAt:at,status:"active",versions:[{id:"V1",reference:"sample",changeNote:"Registered",actor:"A",at}],history:[]};
const entry:JournalEntry={id:"J",propertyId:"P",currency:"SAR",entryDate:"2026-12-10",description:"Sample",sourceReference:eventFinancePrefix("E")+"1",status:"posted",lines:[{id:"L1",accountId:"A1",memo:"",debitPiasters:1000,creditPiasters:0},{id:"L2",accountId:"A2",memo:"",debitPiasters:0,creditPiasters:1000}],debitTotalPiasters:1000,creditTotalPiasters:1000,createdBy:"A",createdAt:at,postedBy:"B",postedAt:at,events:[]};
const c={propertyId:"P",currency:"SAR",actor:"B",allowed:true,activeStaffIds:["A","B"],at};
it("scopes financial evidence and requires posted records and an independent actor",()=>{
 expect(eventFinanceEntries(b,"SAR",[entry,{...entry,id:"OTHER",propertyId:"X"},{...entry,id:"WRONG",currency:"EGP"},{...entry,id:"PREFIX",sourceReference:"event:E2:finance:1"}])).toEqual([entry]);
 expect(recordEventFinanceReview(f,c,"E",[],[doc],"Review")).toBeNull();
 expect(recordEventFinanceReview(f,c,"E",[{...entry,status:"draft"}],[doc],"Review")).toBeNull();
 expect(recordEventFinanceReview(f,{...c,actor:"A"},"E",[entry],[doc],"Review")).toBeNull();
});
it("records only evidence review and detects changed sources",()=>{
 const reviewed=recordEventFinanceReview(f,c,"E",[entry],[doc],"Reviewed")!;
 expect(reviewed.bookings[0]?.status).toBe("completed");
 expect(eventFinanceReviewCurrent(reviewed.bookings[0]!,"SAR",[entry],[doc])).toBe(true);
 expect(eventFinanceReviewCurrent(reviewed.bookings[0]!,"SAR",[entry,{...entry,id:"J2",sourceReference:eventFinancePrefix("E")+"2"}],[doc])).toBe(false);
 expect(eventFinanceReviewCurrent(reviewed.bookings[0]!,"SAR",[entry],[{...doc,status:"draft"}])).toBe(false);
 expect(recordEventFinanceReview(reviewed,c,"E",[entry],[doc],"Duplicate")).toBeNull();
});
it("reports scoped operational counts",()=>{
 expect(summarizeEventOperations({...f,bookings:[b,{...b,id:"X",propertyId:"OTHER"}]},"P")).toEqual({enquiries:0,held:0,scheduled:0,completed:1,cancelled:0,expected:20,actual:0});
});
