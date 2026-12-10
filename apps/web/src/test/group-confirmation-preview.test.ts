import { describe, expect, it } from "vitest";
import { buildGroupConfirmationPreview, type GroupConfirmationInput } from "@/services/group-confirmation-preview";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";
import type { GroupReservationDraft } from "@/fixtures/group-reservation";
import type { RatePlanDraft } from "@/fixtures/revenue-management";
import type { StayRoomState } from "@/fixtures/stay-operations";

const plan: RatePlanDraft = { id: "RATE-1", propertyId: "hotel-1", name: "Published", roomTypeId: "STD", mealPlanId: "roomOnly", currency: "SAR", baseRatePiasters: 25000, validFrom: "2026-12-01", validTo: "2026-12-31", minimumNights: null, maximumNights: null, closedToArrival: false, closedToDeparture: false, stopSell: false, refundable: true, cancellationDeadlineHours: null, depositPiasters: 0, status: "published", createdBy: "manager", history: [] };
const at = "2026-12-10T10:00:00.000Z";
function setup(): GroupConfirmationInput {
  const snapshot = buildReservationRateSnapshot({ propertyId: "hotel-1", propertyCurrency: "SAR", roomTypeId: "STD", arrival: "2026-12-12", departure: "2026-12-14", adults: 1, children: 0, baseOccupancy: 1, ratePlan: plan, capturedAt: at });
  if (!snapshot) throw new Error("Rate fixture invalid");
  const draft: GroupReservationDraft = { propertyId: "hotel-1", groupName: "Conference", contactName: "Coordinator", contactPhone: "555", arrival: "2026-12-12", departure: "2026-12-14", payerScope: "group", groupPayerName: "Company", groupPayerContact: "accounts@example.com", source: "direct",
    rooms: ["1", "2"].map((id) => ({ roomTypeId: "STD", adults: 1, children: 0, assignedGuests: [{ draftId: "guest-" + id, displayName: "Guest " + id, occupantType: "adult" }], payerScope: "group", payerId: "GROUP-PAYER", payerName: "Company", payerContact: "accounts@example.com", ratePlanId: plan.id, baseOccupancy: 1, currency: "SAR", quotedAmountMinor: snapshot.subtotalPiasters, rateSnapshot: snapshot })) };
  const roomStates: StayRoomState[] = ["101", "102"].map((id) => ({ id, roomTypeId: "STD", capacity: 2, occupancy: "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active" }));
  return { groupId: "GRP-DRAFT-1", draft, propertyId: "hotel-1", currency: "SAR", role: "frontDesk", businessDate: "2026-12-10", now: at, reviewedRoomIds: ["101", "102"], reservations: [], folios: [], roomStates, roomTypes: [{ id: "STD", maxOccupancy: 2, baseOccupancy: 1 }], ratePlans: [plan], guestProfileIds: [], accounts: [], accountIdByPayerId: {} };
}
describe("group confirmation preview", () => {
  it("creates one confirmed reservation and blank folio per reviewed room without mutating inputs", () => {
    const input = setup();
    const result = buildGroupConfirmationPreview(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reservations).toHaveLength(2);
    expect(result.folios).toHaveLength(2);
    expect(result.reservations.map((room) => room.roomIds)).toEqual([["101"], ["102"]]);
    expect(result.reservations.every((room) => room.status === "confirmed" && room.paymentState === "unpaid")).toBe(true);
    expect(result.reservations.map((room) => room.folioId)).toEqual(result.folios.map((folio) => folio.id));
    expect(result.folios.every((folio) => !folio.charges.length && !folio.payments.length && folio.currency === "SAR")).toBe(true);
    expect(result.reservations.map((room) => room.groupPreview?.roomIndex)).toEqual([0, 1]);
    expect(input.reservations).toEqual([]);
    expect(input.folios).toEqual([]);
  });
  it("rejects a repeated confirmation even when inventory remains available", () => {
    const input = setup();
    const first = buildGroupConfirmationPreview(input);
    if (!first.ok) throw new Error(first.reason);
    expect(buildGroupConfirmationPreview({ ...input, reservations: first.reservations })).toEqual({ ok: false, reason: "duplicate_group" });
    expect(buildGroupConfirmationPreview({ ...input, folios: first.folios })).toEqual({ ok: false, reason: "duplicate_group" });
  });
  it("rejects the entire group when one reviewed room becomes unavailable", () => {
    const input = setup();
    const result = buildGroupConfirmationPreview({ ...input, roomStates: input.roomStates.map((room) => room.id === "102" ? { ...room, releaseBlocked: true } : room) });
    expect(result).toEqual({ ok: false, reason: "stale_allocation" });
    expect(input.folios).toHaveLength(0);
  });
  it("does not silently substitute a reviewed room or accept duplicate allocation", () => {
    const input = setup();
    expect(buildGroupConfirmationPreview({ ...input, reviewedRoomIds: ["101", "101"] })).toEqual({ ok: false, reason: "stale_allocation" });
    expect(buildGroupConfirmationPreview({ ...input, reviewedRoomIds: ["101", "103"] })).toEqual({ ok: false, reason: "stale_allocation" });
  });
  it("rejects stale room rates and missing published plans", () => {
    const input = setup();
    expect(buildGroupConfirmationPreview({ ...input, ratePlans: [{ ...plan, baseRatePiasters: 30000 }] })).toEqual({ ok: false, reason: "stale_quote" });
    expect(buildGroupConfirmationPreview({ ...input, ratePlans: [] })).toEqual({ ok: false, reason: "stale_quote" });
  });
  it("rejects unauthorized roles, wrong property, currency and past arrival", () => {
    const input = setup();
    expect(buildGroupConfirmationPreview({ ...input, role: "guest" })).toEqual({ ok: false, reason: "forbidden" });
    expect(buildGroupConfirmationPreview({ ...input, propertyId: "hotel-2" })).toEqual({ ok: false, reason: "wrong_property" });
    expect(buildGroupConfirmationPreview({ ...input, currency: "EGP" })).toEqual({ ok: false, reason: "invalid_currency" });
    expect(buildGroupConfirmationPreview({ ...input, businessDate: "2026-12-13" })).toEqual({ ok: false, reason: "invalid_dates" });
  });
  it("rejects invalid account mappings and guest profiles", () => {
    const input = setup();
    expect(buildGroupConfirmationPreview({ ...input, accountIdByPayerId: { "GROUP-PAYER": "missing" } })).toEqual({ ok: false, reason: "invalid_account" });
    const room = input.draft.rooms[0]!;
    const guest = room.assignedGuests[0]!;
    const draft = { ...input.draft, rooms: [{ ...room, assignedGuests: [{ ...guest, profileId: "foreign" }] }, input.draft.rooms[1]!] };
    expect(buildGroupConfirmationPreview({ ...input, draft })).toEqual({ ok: false, reason: "invalid_profile" });
  });
  it("rejects overlapping confirmed group reservations without creating a partial group", () => {
    const input = setup();
    const first = buildGroupConfirmationPreview(input);
    if (!first.ok) throw new Error(first.reason);
    expect(buildGroupConfirmationPreview({ ...input, groupId: "GRP-DRAFT-2", reservations: first.reservations })).toEqual({ ok: false, reason: "stale_allocation" });
  });
});
