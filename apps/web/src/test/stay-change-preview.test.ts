import { describe, expect, it } from "vitest";
import { planLocalRoomMove, reviewLocalStayExtension, approveLocalStayExtension, type StayExtensionInput } from "@/services/stay-change-preview";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";
import { buildCheckoutRoomNightCharges, createEmptyFolioForReservation, buildReservationRoomNightCharge } from "@/services/folios";
import type { RatePlanDraft } from "@/fixtures/revenue-management";
import type { StayReservation, StayRoomState } from "@/fixtures/stay-operations";
import { buildDepartureCleaningTasks } from "@/services/housekeeping";
const at = "2026-12-11T10:00:00.000Z";
const plan: RatePlanDraft = { id: "RATE-1", propertyId: "hotel-1", name: "Published", roomTypeId: "STD", mealPlanId: "roomOnly", currency: "SAR", baseRatePiasters: 25000, validFrom: "2026-12-01", validTo: "2026-12-31", minimumNights: null, maximumNights: null, closedToArrival: false, closedToDeparture: false, stopSell: false, refundable: true, cancellationDeadlineHours: null, depositPiasters: 0, status: "published", createdBy: "manager", history: [] };
function setup(): StayExtensionInput {
  const snapshot = buildReservationRateSnapshot({ propertyId: "hotel-1", propertyCurrency: "SAR", roomTypeId: "STD", arrival: "2026-12-10", departure: "2026-12-12", adults: 1, children: 0, baseOccupancy: 1, ratePlan: plan, capturedAt: at });
  if (!snapshot) throw Error("invalid fixture");
  const reservation: StayReservation = { id: "RSV-1", folioId: "FOL-RSV-1", guestName: "Guest", phone: "555", guestCount: 1, adults: 1, children: 0, roomTypeId: "STD", roomIds: ["101"], arrival: snapshot.arrival, departure: snapshot.departure, source: "direct", status: "checkedIn", payerKind: "guest", payerName: "Guest", paymentState: "unpaid", folioBalance: 0, identityReviewed: true, rateSnapshot: snapshot, events: [] };
  const roomStates: StayRoomState[] = ["101", "102"].map((id) => ({ id, roomTypeId: "STD", capacity: 2, occupancy: id === "101" ? "occupied" : "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active", releaseBlocked: id === "101" }));
  return { reservation, propertyId: "hotel-1", currency: "SAR", role: "propertyManager", businessDate: "2026-12-11", asOf: at, reservations: [reservation], roomStates, folios: [createEmptyFolioForReservation({ propertyId: "hotel-1", currency: "SAR", reservationId: reservation.id, guestName: reservation.guestName, arrival: reservation.arrival, departure: reservation.departure })], departure: "2026-12-14", reason: "Guest request", actorId: "staff", ratePlans: [{ ...plan, baseRatePiasters: 30000 }], baseOccupancy: 1 };
}
describe("local in-house changes", () => {
  it("moves to an eligible replacement and posts each night to its historical unit once", () => {
    const input = setup();
    const move = planLocalRoomMove({ ...input, fromRoomId: "101", toRoomId: "102", effectiveNight: "2026-12-11" });
    if (!move.ok) throw Error(move.reason);
    expect(move.roomIds).toEqual(["102"]);
    expect(move.roomAssignmentHistory).toEqual([{ physicalUnitId: "101", fromDate: "2026-12-10", toDate: "2026-12-11" }, { physicalUnitId: "102", fromDate: "2026-12-11" }]);
    const reservation = { ...input.reservation, roomIds: move.roomIds, roomAssignmentHistory: move.roomAssignmentHistory };
    const folio = input.folios[0]!;
    const posted = buildCheckoutRoomNightCharges({ folio, reservation });
    if (!posted.ok) throw Error(posted.reason);
    expect(posted.charges.map((charge) => charge.sourceReference)).toEqual(["room-night:RSV-1:2026-12-10:101", "room-night:RSV-1:2026-12-11:102"]);
    expect(buildCheckoutRoomNightCharges({ folio: { ...folio, charges: posted.charges }, reservation })).toEqual({ ok: true, charges: [], skippedAlreadyPosted: 2 });
    expect(buildDepartureCleaningTasks({ reservationId: reservation.id, roomIds: ["101"], existingTasks: [], trigger: "roomMove", triggerReference: "test" })[0]?.roomId).toBe("101");
  });
  it("blocks a room move to an unverified or conflicting room", () => {
    const input = setup(), args = { ...input, fromRoomId: "101", toRoomId: "102", effectiveNight: "2026-12-11" };
    expect(planLocalRoomMove({ ...args, roomStates: input.roomStates.map((room) => ({ ...room, releaseBlocked: true })) })).toEqual({ ok: false, reason: "unavailable" });
    expect(planLocalRoomMove({ ...args, reservations: [...input.reservations, { ...input.reservation, id: "OTHER", roomIds: ["102"], status: "confirmed" }] })).toEqual({ ok: false, reason: "conflict" });
  });
  it("blocks a move when the effective night was already posted", () => {
    const input = setup(), folio = input.folios[0]!;
    const posted = buildReservationRoomNightCharge({ folio, reservation: input.reservation, physicalUnitId: "101", nightDate: "2026-12-11" });
    if (!posted.ok) throw Error(posted.reason);
    expect(planLocalRoomMove({ ...input, folios: [{ ...folio, charges: [posted.charge] }], fromRoomId: "101", toRoomId: "102", effectiveNight: "2026-12-11" })).toEqual({ ok: false, reason: "financial_review" });
  });
  it("captures only additional nights and keeps original nightly prices during approval and checkout", () => {
    const input = setup(), review = reviewLocalStayExtension(input);
    if (!review.ok) throw Error(review.reason);
    expect(review.review.additional.subtotalPiasters).toBe(60000);
    const approved = approveLocalStayExtension(input, review.review);
    if (!approved.ok) throw Error(approved.reason);
    expect(approved.patch.rateSnapshot?.nightlyRates.map((night) => night.amountPiasters)).toEqual([25000, 25000, 30000, 30000]);
    expect(approved.patch.extensionHistory?.[0]?.previousDeparture).toBe("2026-12-12");
    expect(input.reservation.departure).toBe("2026-12-12");
    expect(input.folios[0]?.charges).toEqual([]);
    const result = buildCheckoutRoomNightCharges({ reservation: { ...input.reservation, ...approved.patch }, folio: input.folios[0]! });
    expect(result.ok && result.charges.map((charge) => charge.amountPiasters)).toEqual([25000, 25000, 30000, 30000]);
  });
  it("rejects conflicting dates and stale quotes at approval", () => {
    const input = setup(), review = reviewLocalStayExtension(input);
    if (!review.ok) throw Error(review.reason);
    expect(approveLocalStayExtension({ ...input, ratePlans: [{ ...plan, baseRatePiasters: 31000 }] }, review.review)).toEqual({ ok: false, reason: "quote_changed" });
    expect(approveLocalStayExtension({ ...input, reservations: [...input.reservations, { ...input.reservation, id: "OTHER", status: "confirmed", arrival: "2026-12-12", departure: "2026-12-13" }] }, review.review)).toEqual({ ok: false, reason: "conflict" });
  });
  it("requires a manager and actor, exact folio and published plan", () => {
    const input = setup();
    expect(reviewLocalStayExtension({ ...input, role: "frontDesk" })).toEqual({ ok: false, reason: "forbidden" });
    expect(reviewLocalStayExtension({ ...input, actorId: "" })).toEqual({ ok: false, reason: "invalid_details" });
    expect(reviewLocalStayExtension({ ...input, folios: [] })).toEqual({ ok: false, reason: "folio_mismatch" });
    expect(reviewLocalStayExtension({ ...input, ratePlans: [] })).toEqual({ ok: false, reason: "rate_unavailable" });
  });
});
