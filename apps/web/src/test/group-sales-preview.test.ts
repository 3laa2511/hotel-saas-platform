import {describe,it,expect} from "vitest";
import {createGroupEnquiry,changeEnquiry,addGroupProposal,reviewGroupProposal} from "@/services/group-sales-preview";
import type {SavedGroupDraft} from "@/services/group-draft-preview";
const at="2026-12-11T10:00:00Z",propertyId="P",actor="A";
const enquiry=createGroupEnquiry({id:"E",propertyId,name:"Sample group",organization:"Sample company",coordinator:"Coordinator",arrival:"2026-12-20",departure:"2026-12-22",requestedRooms:2,requirements:"Breakfast",createdBy:actor},at)!;
const draft={id:"D",propertyId,currency:"EGP",arrival:enquiry.arrival,departure:enquiry.departure,sourceKey:"review1",sourceDraft:{propertyId},summary:{roomCount:2,roomSubtotalPiasters:100000}} as SavedGroupDraft;
const qualified=changeEnquiry({record:enquiry,propertyId,actor,at,next:"qualified",reason:"Reviewed request"})!;
const proposal={record:qualified,propertyId,currency:"EGP",draft,id:"P1",validThrough:"2026-12-19",businessDate:"2026-12-11",terms:"Room subtotal only",actor,at};
describe("group commercial proposals",()=>{
it("validates property, dates and room counts before snapshotting",()=>{expect(addGroupProposal({...proposal,draft:{...draft,propertyId:"X"}})).toBeNull();expect(addGroupProposal({...proposal,validThrough:"2026-12-01"})).toBeNull();expect(addGroupProposal(proposal)?.proposals[0]).toMatchObject({version:1,draftId:"D",roomSubtotalMinor:100000});});
it("requires independent review, fresh draft and validity, then records handoff without booking",()=>{const record=addGroupProposal(proposal)!;const review={record,propertyId,currency:"EGP",draft,actor:"B",at,businessDate:"2026-12-11",reason:"Reviewed snapshot",next:"reviewed" as const};expect(reviewGroupProposal({...review,actor:"A"})).toBeNull();expect(reviewGroupProposal({...review,draft:{...draft,sourceKey:"changed"}})).toBeNull();expect(reviewGroupProposal({...review,businessDate:"2026-12-20"})).toBeNull();const reviewed=reviewGroupProposal(review)!;expect(reviewed.proposals[0]?.reviewedBy).toBe("B");expect(reviewGroupProposal({...review,record:reviewed,next:"handoff"})).toMatchObject({status:"handoff"});expect(addGroupProposal({...proposal,record:reviewed,id:"P2"})?.proposals).toHaveLength(2);});
});
