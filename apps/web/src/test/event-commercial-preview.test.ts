import {describe,it,expect} from "vitest";
import {emptyEvents,addEventVenue,recordEventEnquiry,reviseEventSchedule,changeEventBooking} from "@/services/event-preview";
import {draftEventQuote,reviewEventQuote,recordEventContractEvidence,eventContractEvidenceCurrent,eventContractReference} from "@/services/event-commercial-preview";
import type {DocumentMetadata} from "@/services/governance-preview";
const c={propertyId:"P",currency:"SAR",actor:"A",allowed:true,activeStaffIds:["A","B"],at:"2026-12-11T10:00:00Z",reservations:[]};
const v=addEventVenue(emptyEvents(),c,{id:"V",name:"Hall",layout:"Theatre",capacity:30})!;
const f=recordEventEnquiry(v,c,{id:"E",venueId:"V",title:"Conference",organizer:"Sample",groupId:"",attendees:20,start:"2026-12-12T10:00",end:"2026-12-12T12:00"})!;
const draft={id:"Q1",lines:[{description:"Venue",quantity:2,unitMinor:15000},{description:"Equipment",quantity:1,unitMinor:5000}],validUntil:"2026-12-11T12:00:00Z",terms:"Sample, tax not determined",reason:"Initial"};
const reviewer={...c,actor:"B"};
describe("event commercial preview",()=>{
 it("uses safe minor units and scoped independent reviews",()=>{
  expect(draftEventQuote(f,{...c,propertyId:"OTHER"},"E",draft)).toBeNull();
  expect(draftEventQuote(f,c,"E",{...draft,lines:[{description:"Invalid",quantity:2,unitMinor:Number.MAX_SAFE_INTEGER}]})).toBeNull();
  const a=draftEventQuote(f,c,"E",draft)!;
  expect(a.bookings[0]?.quotes?.[0]?.totalMinor).toBe(35000);
  expect(reviewEventQuote(a,c,"E","Q1","Review")).toBeNull();
  expect(reviewEventQuote(a,{...reviewer,at:"2026-12-11T13:00:00Z"},"E","Q1","Review")).toBeNull();
  const approved=reviewEventQuote(a,reviewer,"E","Q1","Review")!;
  const revised=draftEventQuote(approved,c,"E",{...draft,id:"Q2"})!;
  expect(revised.bookings[0]?.quotes?.map(q=>q.status)).toEqual(["superseded","draft"]);
  expect(approved.bookings[0]?.quotes?.[0]?.status).toBe("approved");
 });
 it("pins an approved document version and preserves accepted terms",()=>{
  const a=reviewEventQuote(draftEventQuote(f,c,"E",draft)!,reviewer,"E","Q1","Review")!;
  const doc:DocumentMetadata={id:"D",propertyId:"P",title:"Sample acceptance",category:"legal",entityRef:eventContractReference("E","Q1"),owner:"A",createdAt:c.at,status:"active",versions:[{id:"V1",reference:"sample",changeNote:"Registered",actor:"A",at:c.at}],history:[]};
  expect(recordEventContractEvidence(a,reviewer,"E","Q1","D",[{...doc,propertyId:"OTHER"}],"Acceptance")).toBeNull();
  expect(recordEventContractEvidence(a,reviewer,"E","Q1","D",[{...doc,entityRef:"other"}],"Acceptance")).toBeNull();
  const recorded=recordEventContractEvidence(a,reviewer,"E","Q1","D",[doc],"Sample evidence")!;
  const q=recorded.bookings[0]!.quotes![0]!;
  expect(q.contract?.versionId).toBe("V1");
  expect(eventContractEvidenceCurrent(q,[doc],"P")).toBe(true);
  expect(eventContractEvidenceCurrent(q,[{...doc,status:"draft"}],"P")).toBe(false);
  expect(draftEventQuote(recorded,c,"E",{...draft,id:"Q2"})).toBeNull();
  expect(recorded.bookings[0]?.status).toBe("enquiry");
 });
});

it("blocks silent changes of accepted commercial terms and supersedes unaccepted quotes",()=>{
 const a=reviewEventQuote(draftEventQuote(f,c,"E",draft)!,reviewer,"E","Q1","Review")!;
 const revised=reviseEventSchedule(a,c,"E",{venueId:"V",start:"2026-12-13T10:00",end:"2026-12-13T12:00",reason:"New date"},{tasks:[],orders:[]})!;
 expect(revised.bookings[0]?.quotes?.[0]?.status).toBe("superseded");
 const accepted={...a,bookings:a.bookings.map(b=>({...b,quotes:b.quotes?.map(q=>({...q,status:"acceptanceRecorded" as const}))??[]}))};
 expect(reviseEventSchedule(accepted,c,"E",{venueId:"V",start:"2026-12-13T10:00",end:"2026-12-13T12:00",reason:"New date"},{tasks:[],orders:[]})).toBeNull();
 expect(changeEventBooking(accepted,c,"E","cancelled","Cancel")).toBeNull();
});
