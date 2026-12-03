import { describe, expect, it } from "vitest";
import { buildPublicBookingConversion } from "@/fixtures/booking-request-conversion";
import { createStayOperationsFixture } from "@/fixtures/stay-operations";
import type { PublicBookingRequest } from "@/providers/booking-request-preview-provider";

function request(overrides: Partial<PublicBookingRequest> = {}): PublicBookingRequest {
  return {
    id: "WEB-ABC", createdAt: "2026-12-01T10:00:00.000Z", status: "ready", kind: "stay",
    guestName: "Guest One", email: "guest@example.com", phone: "01000000000", destination: "Pilot Hotel",
    propertyId: "demo-pilot-property", arrival: "2026-12-04", departure: "2026-12-06",
    rooms: [{ roomTypeId: "RT-STD-K", roomName: "Standard", adults: 2, children: 0, childAges: [] }],
    paymentPreference: "pay_at_property", specialRequests: "",
    ...overrides,
  };
}
const setup = () => {
  const { reservations, roomStates } = createStayOperationsFixture();
  return { reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3, baseOccupancy: 2 }] };
};

describe("public booking request conversion", () => {
  it("creates a website inquiry and a blank property-currency folio without posting charges or payments", () => {
    const state = setup();
    const result = buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, now: "2026-12-01T12:00:00.000Z" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reservation.status).toBe("inquiry");
    expect(result.reservation.source).toBe("website");
    expect(result.reservation.sourceRequestId).toBe("WEB-ABC");
    expect(result.reservation.roomIds).toEqual(["0101"]);
    expect(result.reservation.folioId).toBe(result.folio.id);
    expect(result.reservation.childAges).toEqual([]);
    expect(result.reservation.guestSpecialRequests).toBe("");
    expect(result.reservation.requestedPaymentPreference).toBe("pay_at_property");
    expect(result.folio.propertyId).toBe("demo-pilot-property");
    expect(result.folio.currency).toBe("EGP");
    expect(result.folio.charges).toEqual([]);
    expect(result.folio.payments).toEqual([]);
  });
  it("requires ready state and exact property ownership", () => {
    const state = setup();
    expect(buildPublicBookingConversion({ request: request({ status: "reviewing" }), propertyId: "demo-pilot-property", currency: "EGP", ...state }).ok).toBe(false);
    expect(buildPublicBookingConversion({ request: request({ propertyId: "another-property" }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "wrong_property" });
  });
  it("rejects duplicate conversion, multi-room requests and missing currency", () => {
    const state = setup();
    const linked = [{ ...state.reservations[0]!, sourceRequestId: "WEB-ABC" }];
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, reservations: linked })).toEqual({ ok: false, reason: "already_converted" });
    expect(buildPublicBookingConversion({ request: request({ rooms: [request().rooms![0]!, request().rooms![0]!] }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "multi_room" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "", ...state })).toEqual({ ok: false, reason: "missing_currency" });
  });
  it("keeps generated reservation identifiers distinct when request IDs contain punctuation", () => {
    const state = setup();
    const first = buildPublicBookingConversion({ request: request({ id: "WEB/A" }), propertyId: "demo-pilot-property", currency: "EGP", ...state });
    const second = buildPublicBookingConversion({ request: request({ id: "WEB?A" }), propertyId: "demo-pilot-property", currency: "EGP", ...state });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.reservation.id).not.toBe(second.reservation.id);
      expect(first.folio.id).not.toBe(second.folio.id);
    }
  });
  it("captures dated minor-unit prices from a valid published rate plan", () => {
    const state = setup();
    const plan = { id: "RATE-PUB-1", propertyId: "demo-pilot-property", name: "Winter published", roomTypeId: "RT-STD-K", mealPlanId: "roomOnly" as const, currency: "EGP", baseRatePiasters: 125000, validFrom: "2026-12-01", validTo: "2026-12-31", minimumNights: null, maximumNights: null, closedToArrival: false, closedToDeparture: false, stopSell: false, refundable: false, cancellationDeadlineHours: null, depositPiasters: 0, status: "published" as const, createdBy: "revenue.manager", history: [] };
    const pricedRequest = request({ roomRatePlans: [{ roomTypeId: "RT-STD-K", ratePlanId: plan.id, mealPlanId: "roomOnly", refundable: false, cancellationDeadlineHours: null, depositPiasters: 0 }] });
    const result = buildPublicBookingConversion({ request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [plan], now: "2026-12-01T12:00:00.000Z" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reservation.selectedRatePlanId).toBe(plan.id);
    expect(result.reservation.rateSnapshot?.ratePlanId).toBe(plan.id);
    expect(result.reservation.rateSnapshot).toMatchObject({ currency: "EGP", subtotalPiasters: 250000, capturedAt: "2026-12-01T12:00:00.000Z", nightlyRates: [{ date: "2026-12-04", amountPiasters: 125000 }, { date: "2026-12-05", amountPiasters: 125000 }] });
    const snapshot = result.reservation.rateSnapshot;
    const stalePolicyRequest = request({ roomRatePlans: [{ roomTypeId: "RT-STD-K", ratePlanId: plan.id, mealPlanId: "roomOnly", refundable: false, cancellationDeadlineHours: null, depositPiasters: 500 }] });
    expect(buildPublicBookingConversion({ request: stalePolicyRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [plan] })).toEqual({ ok: false, reason: "invalid_rate_plan" });
    const revisedPlan = { ...plan, baseRatePiasters: 999999 };
    expect(snapshot?.nightlyRates[0]?.amountPiasters).toBe(125000);
    expect(revisedPlan.baseRatePiasters).not.toBe(snapshot?.nightlyRates[0]?.amountPiasters);
  });

  it("accepts a complete public quote only when the current rate and charge policies still match", () => {
    const state = setup();
    const plan = {
      id: "RATE-LOCK-1", propertyId: "demo-pilot-property", name: "Locked preview",
      roomTypeId: "RT-STD-K", mealPlanId: "roomOnly" as const, currency: "EGP",
      baseRatePiasters: 125000, validFrom: "2026-12-01", validTo: "2026-12-31",
      minimumNights: null, maximumNights: null, closedToArrival: false, closedToDeparture: false,
      stopSell: false, refundable: false, cancellationDeadlineHours: null, depositPiasters: 0,
      status: "published" as const, createdBy: "revenue.manager", history: [],
    };
    const pricedRequest = request({
      roomRatePlans: [{ roomTypeId: "RT-STD-K", ratePlanId: plan.id, mealPlanId: "roomOnly", refundable: false, cancellationDeadlineHours: null, depositPiasters: 0 }],
      quoteSnapshot: {
        version: 1, currency: "EGP", arrival: "2026-12-04", departure: "2026-12-06",
        ratePlanId: plan.id, nightlyRatesPiasters: [125000, 125000], roomSubtotalPiasters: 250000, taxesPiasters: 0, feesPiasters: 0, totalPiasters: 250000,
        capturedAt: "2026-12-01T12:00:00.000Z",
      },
    });
    const chargePolicy = { currency: "EGP", taxes: [], fees: [] };
    const accepted = buildPublicBookingConversion({
      request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state,
      ratePlans: [plan], chargePolicy,
    });
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.reservation.rateSnapshot?.subtotalPiasters).toBe(250000);
      expect(accepted.reservation.publicQuoteSnapshot).toEqual(pricedRequest.quoteSnapshot);
    }

    const sameSubtotalDifferentNightlyRates = { ...plan, calendarRules: [
      { id: "N1", label: "Night one", kind: "specialDate" as const, validFrom: "2026-12-04", validTo: "2026-12-04", weekdays: [], nightlyRatePiasters: 100000 },
      { id: "N2", label: "Night two", kind: "specialDate" as const, validFrom: "2026-12-05", validTo: "2026-12-05", weekdays: [], nightlyRatePiasters: 150000 },
    ] };
    expect(buildPublicBookingConversion({
      request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state,
      ratePlans: [sameSubtotalDifferentNightlyRates], chargePolicy,
    })).toEqual({ ok: false, reason: "stale_quote" });

    const changedRate = { ...plan, baseRatePiasters: 130000 };
    expect(buildPublicBookingConversion({
      request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state,
      ratePlans: [changedRate], chargePolicy,
    })).toEqual({ ok: false, reason: "stale_quote" });

    const changedTaxPolicy = { currency: "EGP", taxes: [{ id: "VAT", label: "VAT", kind: "percentage" as const, amount: 1400 }], fees: [] };
    expect(buildPublicBookingConversion({
      request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state,
      ratePlans: [plan], chargePolicy: changedTaxPolicy,
    })).toEqual({ ok: false, reason: "stale_quote" });
  });
  it("rejects unpublished, wrong-currency, wrong-property and wrong-room-type selected plans", () => {
    const state = setup();
    const plan = { id: "RATE-DRAFT-2", propertyId: "demo-pilot-property", name: "Draft plan", roomTypeId: "RT-STD-K", currency: "EGP", baseRatePiasters: 125000, validFrom: "2026-12-01", validTo: "2026-12-31", minimumNights: null, maximumNights: null, closedToArrival: false, closedToDeparture: false, stopSell: false, refundable: false, cancellationDeadlineHours: null, depositPiasters: 0, status: "draft" as const, createdBy: "revenue.manager", history: [] };
    const pricedRequest = request({ roomRatePlans: [{ roomTypeId: "RT-STD-K", ratePlanId: plan.id, mealPlanId: "roomOnly", refundable: false, cancellationDeadlineHours: null, depositPiasters: 0 }] });
    const draftResult = buildPublicBookingConversion({ request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [plan] });
    expect(draftResult).toEqual({ ok: false, reason: "invalid_rate_plan" });
    const publishedWrongCurrency = { ...plan, status: "published" as const, currency: "USD" };
    const currencyResult = buildPublicBookingConversion({ request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [publishedWrongCurrency] });
    expect(currencyResult).toEqual({ ok: false, reason: "invalid_rate_plan" });
    const wrongProperty = { ...plan, status: "published" as const, propertyId: "another-property" };
    expect(buildPublicBookingConversion({ request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [wrongProperty] })).toEqual({ ok: false, reason: "invalid_rate_plan" });
    const wrongRoomType = { ...plan, status: "published" as const, roomTypeId: "RT-DLX-T" };
    expect(buildPublicBookingConversion({ request: pricedRequest, propertyId: "demo-pilot-property", currency: "EGP", ...state, ratePlans: [wrongRoomType] })).toEqual({ ok: false, reason: "invalid_rate_plan" });
  });

  it("rejects incomplete guest details and deterministic reservation ID collisions", () => {
    const state = setup();
    expect(buildPublicBookingConversion({ request: request({ guestName: " " }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "invalid_request" });
    expect(buildPublicBookingConversion({ request: request({ phone: "" }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "invalid_request" });
    expect(buildPublicBookingConversion({ request: request({ email: "not-an-email" }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "invalid_request" });
    expect(buildPublicBookingConversion({ request: request({ id: " WEB-ABC " }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "invalid_request" });
    const collision = [{ ...state.reservations[0]!, id: "RSV-WEB-WEB-ABC" }];
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, reservations: collision })).toEqual({ ok: false, reason: "already_converted" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, folios: [{ propertyId: "demo-pilot-property", currency: "EGP", id: "FOL-RSV-WEB-WEB-ABC", reservationId: "other", guestName: "Other", stayDates: "", charges: [], payments: [], events: [] }] })).toEqual({ ok: false, reason: "already_converted" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, folios: [{ propertyId: "demo-pilot-property", currency: "EGP", id: "FOL-ALTERNATE", reservationId: "RSV-WEB-WEB-ABC", guestName: "Guest One", stayDates: "", charges: [], payments: [], events: [] }] })).toEqual({ ok: false, reason: "already_converted" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, folios: [{ propertyId: "another-property", currency: "EGP", id: "FOL-RSV-WEB-WEB-ABC", reservationId: "RSV-WEB-WEB-ABC", guestName: "Other", stayDates: "", charges: [], payments: [], events: [] }] })).toMatchObject({ ok: true });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "XYZ", ...state })).toEqual({ ok: false, reason: "missing_currency" });
  });
  it("rejects multiple selected room-rate plans instead of silently dropping the quote", () => {
    const state = setup();
    const selected = { roomTypeId: "RT-STD-K", ratePlanId: "RATE-1", mealPlanId: "roomOnly" as const, refundable: false, cancellationDeadlineHours: null, depositPiasters: 0 };
    expect(buildPublicBookingConversion({ request: request({ roomRatePlans: [selected, selected] }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "invalid_rate_plan" });
  });

  it("preserves child ages, special requests, extras and payment preference without recording payment", () => {
    const state = setup();
    const result = buildPublicBookingConversion({
      request: request({
        rooms: [{ roomTypeId: "RT-STD-K", roomName: "Standard", adults: 1, children: 1, childAges: [7] }],
        specialRequests: "Late arrival",
        extraIds: ["EX-BREAKFAST"],
        extras: ["Breakfast"],
        paymentPreference: "instapay",
      }),
      propertyId: "demo-pilot-property", currency: "EGP", ...state,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reservation.childAges).toEqual([7]);
    expect(result.reservation.guestSpecialRequests).toBe("Late arrival");
    expect(result.reservation.requestedExtraIds).toEqual(["EX-BREAKFAST"]);
    expect(result.reservation.requestedExtras).toEqual(["Breakfast"]);
    expect(result.reservation.requestedPaymentPreference).toBe("instapay");
    expect(result.reservation.paymentState).toBe("unpaid");
    expect(result.folio.payments).toEqual([]);
  });

  it("rejects non-canonical conversion audit timestamps", () => {
    const state = setup();
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, now: "not-a-date" })).toEqual({ ok: false, reason: "invalid_request" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, now: "2026-12-01T12:00:00Z" })).toEqual({ ok: false, reason: "invalid_request" });
  });
  it("rechecks physical room readiness at conversion time instead of trusting the earlier review", () => {
    const state = setup();
    const changedInventory = state.roomStates.map((room) => room.id === "0101" ? { ...room, occupancy: "occupied" as const } : room);
    expect(buildPublicBookingConversion({
      request: request(), propertyId: "demo-pilot-property", currency: "EGP",
      ...state, roomStates: changedInventory,
    })).toEqual({ ok: false, reason: "unavailable" });
  });

  it("rechecks reservation overlap at conversion time and rejects a room that became occupied by another stay", () => {
    const state = setup();
    const conflictingReservation = {
      ...state.reservations[0]!,
      id: "RSV-CONCURRENT-CONFLICT",
      status: "confirmed" as const,
      roomIds: ["0101"],
      arrival: "2026-12-04",
      departure: "2026-12-06",
    };
    expect(buildPublicBookingConversion({
      request: request(), propertyId: "demo-pilot-property", currency: "EGP",
      ...state, reservations: [...state.reservations, conflictingReservation],
    })).toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects child age data that does not match the requested child count", () => {
    const state = setup();
    const result = buildPublicBookingConversion({
      request: request({ rooms: [{ roomTypeId: "RT-STD-K", roomName: "Standard", adults: 1, children: 1, childAges: [] }] }),
      propertyId: "demo-pilot-property", currency: "EGP", ...state,
    });
    expect(result).toEqual({ ok: false, reason: "invalid_request" });
  });
  it("does not record payment merely because the guest selected a payment preference", () => {
    const state = setup();
    const result = buildPublicBookingConversion({ request: request({ paymentPreference: "instapay" }), propertyId: "demo-pilot-property", currency: "EGP", ...state });
    expect(result.ok && result.folio.payments).toEqual([]);
    expect(result.ok && result.reservation.paymentState).toBe("unpaid");
  });
});
