import { describe, expect, it } from "vitest";
import { calculateStayQuote, calculateRatePlanQuote, canEditRatePlan, canPublishRatePlan, canSubmitRatePlan, evaluateRateRestrictions, ratePlanCoversStay, sampleRatePlan, validateOccupancyRate, validateRateCalendarRule, validateRatePlan } from "@/fixtures/revenue-management";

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
  it("reports each nested calendar and occupancy validation error once", () => {
    const plan = { ...sampleRatePlan, calendarRules: [{ id: "bad", label: "", kind: "weekday" as const, validFrom: "2026-12-10", validTo: "2026-12-01", weekdays: [], nightlyRatePiasters: 0 }], occupancyRates: [{ occupancy: 0, nightlyRatePiasters: 0 }] };
    const errors = validateRatePlan(plan);
    expect(errors.filter((error) => error === "invalid_calendar_dates")).toHaveLength(1);
    expect(errors.filter((error) => error === "weekday_required")).toHaveLength(1);
    expect(errors.filter((error) => error === "invalid_calendar_rate")).toHaveLength(1);
    expect(errors.filter((error) => error === "invalid_occupancy")).toHaveLength(1);
    expect(errors.filter((error) => error === "invalid_occupancy_rate")).toHaveLength(1);
  });
  it("resolves a booking quote only from a published rate plan and its effective calendar", () => {
    const plan = { ...sampleRatePlan, status: "published" as const, baseRatePiasters: 100000, validFrom: "2026-12-01", validTo: "2026-12-31" };
    expect(calculateRatePlanQuote(plan, { arrival: "2026-12-10", departure: "2026-12-12", adults: 2, children: 0, baseOccupancy: 2 })).toEqual({ subtotalPiasters: 200000, nightlyRatesPiasters: [100000, 100000], errors: [] });
    expect(calculateRatePlanQuote({ ...plan, status: "draft" }, { arrival: "2026-12-10", departure: "2026-12-12", adults: 2, children: 0, baseOccupancy: 2 }).errors).toContain("rate_plan_not_published");
  });
  it("rejects impossible calendar dates instead of normalizing them", () => {
    const plan = { ...sampleRatePlan, status: "published" as const, baseRatePiasters: 100000, validFrom: "2026-01-01", validTo: "2026-12-31" };
    expect(calculateRatePlanQuote(plan, { arrival: "2026-02-31", departure: "2026-03-02", adults: 2, children: 0, baseOccupancy: 2 }).errors).toContain("invalid_dates");
  });
  it("treats checkout as exclusive when checking effective rate-plan dates", () => {
    const plan = { ...sampleRatePlan, status: "published" as const, baseRatePiasters: 100000, validFrom: "2026-12-01", validTo: "2026-12-10" };
    expect(ratePlanCoversStay(plan, "2026-12-09", "2026-12-11")).toBe(true);
    expect(calculateRatePlanQuote(plan, { arrival: "2026-12-09", departure: "2026-12-11", adults: 2, children: 0, baseOccupancy: 2 }).errors).toEqual([]);
  });
  it("rejects invalid occupancy overrides during quote resolution", () => {
    const plan = { ...sampleRatePlan, status: "published" as const, baseRatePiasters: 100000, validFrom: "2026-12-01", validTo: "2026-12-31", occupancyRates: [{ occupancy: 2, nightlyRatePiasters: -1 }] };
    expect(calculateRatePlanQuote(plan, { arrival: "2026-12-10", departure: "2026-12-11", adults: 2, children: 0, baseOccupancy: 2 }).errors).toContain("invalid_occupancy_rate");
  });
  it("requires explicit child policy and flags ambiguous calendar matches", () => {
    const plan = { ...sampleRatePlan, status: "published" as const, baseRatePiasters: 100000, validFrom: "2026-12-01", validTo: "2026-12-31" };
    expect(calculateRatePlanQuote(plan, { arrival: "2026-12-10", departure: "2026-12-11", adults: 2, children: 1, baseOccupancy: 2 }).errors).toContain("child_policy_not_configured");
    const overlap = { ...plan, calendarRules: [
      { id: "A", label: "Season", kind: "season" as const, validFrom: "2026-12-01", validTo: "2026-12-31", weekdays: [], nightlyRatePiasters: 120000 },
      { id: "B", label: "Special date", kind: "specialDate" as const, validFrom: "2026-12-10", validTo: "2026-12-10", weekdays: [], nightlyRatePiasters: 130000 },
    ] };
    expect(calculateRatePlanQuote(overlap, { arrival: "2026-12-10", departure: "2026-12-11", adults: 2, children: 0, baseOccupancy: 2 }).errors).toContain("ambiguous_calendar_rule");
  });
  it("requires an independent approver before publication", () => {
    const approved = { ...sampleRatePlan, status: "approved" as const, approvedBy: "financeDirector" };
    expect(canPublishRatePlan(approved, "revenueManager")).toBe(true);
    expect(canPublishRatePlan(approved, "housekeepingManager")).toBe(false);
    expect(canPublishRatePlan(approved, "revenue.manager")).toBe(false);
    expect(canPublishRatePlan({ ...approved, approvedBy: approved.createdBy }, "financeDirector")).toBe(false);
  });
  it("validates date-based, seasonal, special-date and weekday calendar rules without default prices", () => {
    const rule = { id: "CAL-1", label: "Winter period", kind: "season" as const, validFrom: "2026-12-01", validTo: "2026-12-31", weekdays: [], nightlyRatePiasters: 120000 };
    expect(validateRateCalendarRule(rule)).toEqual([]);
    expect(validateRateCalendarRule({ ...rule, validTo: "2026-11-30" })).toContain("invalid_calendar_dates");
    expect(validateRateCalendarRule({ ...rule, kind: "weekday", weekdays: [] })).toContain("weekday_required");
    expect(validateRateCalendarRule({ ...rule, kind: "weekday", weekdays: [1, 7] })).toContain("invalid_weekday_selection");
    expect(validateRateCalendarRule({ ...rule, kind: "weekday", weekdays: [1, 1] })).toContain("invalid_weekday_selection");
    expect(validateRateCalendarRule({ ...rule, validFrom: "2026-02-31" })).toContain("invalid_calendar_dates");
    expect(sampleRatePlan.calendarRules).toEqual([]);
  });
  it("validates supplements as safe positive minor-unit amounts", () => {
    const errors = validateRatePlan({ ...sampleRatePlan, supplements: { extraPersonPiasters: Number.MAX_SAFE_INTEGER + 1, extraBedPiasters: 0, childPolicy: "custom", childRatePiasters: Number.MAX_SAFE_INTEGER + 1 } });
    expect(errors).toContain("invalid_extra_person_rate");
    expect(errors).toContain("invalid_extra_bed_rate");
    expect(errors).toContain("invalid_child_rate");
  });
  it("validates occupancy rates and rejects non-positive amounts", () => {
    expect(validateOccupancyRate({ occupancy: 2, nightlyRatePiasters: 100000 })).toEqual([]);
    expect(validateOccupancyRate({ occupancy: 0, nightlyRatePiasters: 0 })).toEqual(["invalid_occupancy", "invalid_occupancy_rate"]);
  });
  it("evaluates stop sell, arrival/departure closures and stay length", () => {
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: true, closedToArrival: false, closedToDeparture: false, minimumNights: null, maximumNights: null })).toContain("stop_sell");
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: false, closedToArrival: true, closedToDeparture: false, minimumNights: 2, maximumNights: 4 })).toContain("closed_to_arrival");
    expect(evaluateRateRestrictions({ arrival: "2026-12-10", departure: "2026-12-11", stopSell: false, closedToArrival: false, closedToDeparture: false, minimumNights: 2, maximumNights: 4 })).toContain("below_minimum_stay");
  });
});


describe("strict multi-room stay quote", () => {
  const publishedPlan = {
    ...sampleRatePlan,
    status: "published" as const,
    baseRatePiasters: 10000,
    refundable: false,
    depositPiasters: 0,
    mealPlanId: "roomOnly" as const,
    validFrom: "2026-12-01",
    validTo: "2026-12-31",
  };

  it("prices each room against its own published plan and applies explicit taxes and fees", () => {
    const result = calculateStayQuote({
      propertyId: "demo-pilot-property",
      propertyCurrency: "EGP",
      chargePolicyCurrency: "EGP",
      arrival: "2026-12-10",
      departure: "2026-12-12",
      rooms: [
        { roomTypeId: "RT-STD-K", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: publishedPlan },
        { roomTypeId: "RT-DLX-T", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: { ...publishedPlan, id: "RATE-2", roomTypeId: "RT-DLX-T", baseRatePiasters: 15000 } },
      ],
      taxes: [{ id: "VAT", label: "Configured tax", kind: "percentage", amount: 1400 }],
      fees: [{ id: "SERVICE", label: "Configured nightly fee", kind: "fixedPerNight", amount: 500 }],
    });
    expect(result).toMatchObject({
      complete: true,
      nights: 2,
      roomSubtotalsPiasters: [20000, 30000],
      subtotalPiasters: 50000,
      taxesPiasters: 7000,
      feesPiasters: 1000,
      totalPiasters: 58000,
      errors: [],
    });
  });

  it("rejects a room stay subtotal that exceeds safe integer minor units", () => {
    const result = calculateRatePlanQuote({ ...publishedPlan, baseRatePiasters: 5_000_000_000_000_000 }, { arrival: "2026-12-10", departure: "2026-12-12", adults: 2, children: 0, baseOccupancy: 2 });
    expect(result.subtotalPiasters).toBeNull();
    expect(result.errors).toContain("stay_quote_out_of_range");
  });

  it("does not return any total when tax or fee configuration is missing", () => {
    const result = calculateStayQuote({
      propertyId: "demo-pilot-property",
      propertyCurrency: "EGP",
      chargePolicyCurrency: "EGP",
      arrival: "2026-12-10",
      departure: "2026-12-11",
      rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: publishedPlan }],
      taxes: null,
      fees: [],
    });
    expect(result.errors).toContain("tax_policy_not_configured");
    expect(result.totalPiasters).toBeNull();
    expect(result.subtotalPiasters).toBeNull();
    expect(result.complete).toBe(false);
  });

  it("rejects multi-room subtotals outside safe integer minor units", () => {
    const result = calculateStayQuote({
      propertyId: "demo-pilot-property", propertyCurrency: "EGP", chargePolicyCurrency: "EGP",
      arrival: "2026-12-10", departure: "2026-12-11",
      rooms: [
        { roomTypeId: "RT-STD-K", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: { ...publishedPlan, baseRatePiasters: 5_000_000_000_000_000 } },
        { roomTypeId: "RT-STD-K", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: { ...publishedPlan, id: "RATE-2", baseRatePiasters: 5_000_000_000_000_000 } },
      ], taxes: [], fees: [],
    });
    expect(result.complete).toBe(false);
    expect(result.subtotalPiasters).toBeNull();
    expect(result.totalPiasters).toBeNull();
    expect(result.errors).toContain("stay_subtotal_out_of_range");
  });

  it("requires valid child ages, an explicit child policy and consistent room-plan mapping", () => {
    const result = calculateStayQuote({
      propertyId: "demo-pilot-property",
      propertyCurrency: "EGP",
      chargePolicyCurrency: "EGP",
      arrival: "2026-12-10",
      departure: "2026-12-11",
      rooms: [{ roomTypeId: "RT-OTHER", adults: 2, children: 1, childAges: [22], baseOccupancy: 2, maxOccupancy: 3, ratePlan: publishedPlan }],
      taxes: [],
      fees: [],
    });
    expect(result.errors).toContain("invalid_child_ages");
    expect(result.errors).toContain("rate_plan_room_type_mismatch");
    expect(result.errors).toContain("child_policy_not_configured");
    expect(result.totalPiasters).toBeNull();
  });

  it("rejects a plan belonging to another property", () => {
    const result = calculateStayQuote({
      propertyId: "another-property",
      propertyCurrency: "EGP",
      chargePolicyCurrency: "EGP",
      arrival: "2026-12-10",
      departure: "2026-12-11",
      rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0, childAges: [], baseOccupancy: 2, maxOccupancy: 3, ratePlan: publishedPlan }],
      taxes: [],
      fees: [],
    });
    expect(result.errors).toContain("rate_plan_property_mismatch");
    expect(result.totalPiasters).toBeNull();
  });
});

it("locks approved and published pricing and rejects cross-property and currency edits",()=>{expect(canEditRatePlan(sampleRatePlan,sampleRatePlan.propertyId,"EGP")).toBe(true);for(const status of ["pendingApproval","approved","published","retired"] as const) expect(canEditRatePlan({...sampleRatePlan,status},sampleRatePlan.propertyId,"EGP")).toBe(false);expect(canEditRatePlan(sampleRatePlan,"other","EGP")).toBe(false);expect(canEditRatePlan(sampleRatePlan,sampleRatePlan.propertyId,"KWD")).toBe(false);});
it("rejects calendar rules outside the parent plan",()=>{const plan={...sampleRatePlan,baseRatePiasters:10000,calendarRules:[{id:"x",kind:"season" as const,label:"Winter",validFrom:"2026-11-01",validTo:"2026-12-10",weekdays:[],nightlyRatePiasters:15000}]};expect(validateRatePlan(plan)).toContain("outside_plan_dates");expect(canSubmitRatePlan(plan)).toBe(false);});
