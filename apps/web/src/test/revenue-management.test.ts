import { describe, expect, it } from "vitest";
import { canPublishRatePlan, canSubmitRatePlan, evaluateRateRestrictions, sampleRatePlan, validateRatePlan } from "@/fixtures/revenue-management";

describe("rate plan governance and restrictions", () => {
  it("does not assume an approved price in the starter plan", () => {
    expect(sampleRatePlan.baseRatePiasters).toBeNull();
    expect(canSubmitRatePlan(sampleRatePlan)).toBe(false);
  });
  it("requires a valid effective date range and positive integer minor-unit price", () => {
    expect(validateRatePlan({ ...sampleRatePlan, validTo: "2026-11-30", baseRatePiasters: 10000 })).toContain("invalid_effective_dates");
    expect(validateRatePlan({ ...sampleRatePlan, baseRatePiasters: 0 })).toContain("invalid_base_rate");
  });
  it("rejects contradictory minimum and maximum stay rules", () => {
    expect(validateRatePlan({ ...sampleRatePlan, baseRatePiasters: 10000, minimumNights: 5, maximumNights: 2 })).toContain("stay_range_conflict");
  });
  it("requires an independent approver before publication", () => {
    const approved = { ...sampleRatePlan, status: "approved" as const, approvedBy: "financeDirector" };
    expect(canPublishRatePlan(approved, "revenueManager")).toBe(true);
    expect(canPublishRatePlan(approved, "revenue.manager")).toBe(false);
    expect(canPublishRatePlan({ ...approved, approvedBy: approved.createdBy }, "financeDirector")).toBe(false);
  });
  it("evaluates stop sell, arrival/departure closures and stay length", () => {
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: true, closedToArrival: false, closedToDeparture: false, minimumNights: null, maximumNights: null })).toContain("stop_sell");
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: false, closedToArrival: true, closedToDeparture: false, minimumNights: 2, maximumNights: 4 })).toContain("closed_to_arrival");
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: false, closedToArrival: false, closedToDeparture: false, minimumNights: 2, maximumNights: 4 })).toContain("below_minimum_stay");
  });
});
