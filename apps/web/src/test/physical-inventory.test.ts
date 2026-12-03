import { describe, expect, it } from "vitest";
import { canApproveRound, canSubmitRound, initialVerificationRound, inventoryCatalogue, observationNeedsFollowUp, roomVerificationGate, validateObservation } from "@/services/physical-inventory";

describe("physical room inventory and condition verification", () => {
 it("keeps inventory ownership in the canonical domain", () => {
  expect(inventoryCatalogue.find(i=>i.id==="TOWEL-001")?.owner).toBe("laundry");
  expect(inventoryCatalogue.find(i=>i.id==="SOAP-001")?.owner).toBe("inventory");
  expect(inventoryCatalogue.find(i=>i.id==="SHOWER-001")?.owner).toBe("facilities");
 });
 it("requires factual notes for discrepancies and unable-to-verify outcomes", () => {
  const item=inventoryCatalogue.find(i=>i.id==="TV-001")!;
  expect(validateObservation({outcome:"damaged",condition:"functional_defect",observedQuantity:1,note:"",severity:"moderate"},item)).toContain("finding_note");
  expect(validateObservation({outcome:"unable_to_verify",condition:"unable_to_assess",observedQuantity:null,note:"",severity:"observation"},item)).toContain("unable_to_verify_note");
 });
 it("detects quantity variance and routes it for follow-up", () => {
  const item=inventoryCatalogue.find(i=>i.id==="TOWEL-001")!;
  expect(observationNeedsFollowUp({outcome:"present",condition:"good",observedQuantity:1,itemId:item.id},item)).toBe(true);
 });
 it("does not treat missing required checks as room clearance", () => {
  expect(roomVerificationGate(initialVerificationRound,"0101").missingRequired).toBe(true);
  expect(roomVerificationGate(initialVerificationRound,"0101").availability).toBe("not_cleared");
 });
 it("requires all required items and valid observations before submission", () => {
  expect(canSubmitRound(initialVerificationRound)).toBe(false);
 });
 it("requires the assigned approver to be distinct from coordinator, verifier and reviewer", () => {
  const review={...initialVerificationRound,status:"final_review" as const,observations:[]};
  expect(canApproveRound(review,review.approver)).toBe(true);
  expect(canApproveRound(review,review.verifier)).toBe(false);
  expect(canApproveRound(review,review.coordinator)).toBe(false);
  expect(canApproveRound(review,review.reviewer)).toBe(false);
  expect(canApproveRound(review,"unassigned.approver")).toBe(false);
  expect(canApproveRound(review," ")).toBe(false);
  expect(canApproveRound({...review,reviewer:review.coordinator},review.approver)).toBe(false);
  expect(canApproveRound({...review,approver:review.verifier},review.verifier)).toBe(false);
 });

 it("prevents verifier self-approval and approval with open findings", () => {
  const review={...initialVerificationRound,status:"final_review" as const};
  expect(canApproveRound(review,review.verifier)).toBe(false);
  expect(canApproveRound(review,"property.approver")).toBe(false);
 });
});
