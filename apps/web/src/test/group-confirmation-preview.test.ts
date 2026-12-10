import { describe, expect, it } from "vitest";
import { addReceivableAccount, createReceivablesPreview, getReceivableCustomerStatement, transferLinkedGroupFoliosToReceivables } from "@/services/accounts-receivable-preview";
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

describe("confirmed group linked receivables handoff", () => {
  function handoff() {
    const confirmed = buildGroupConfirmationPreview(setup());
    if (!confirmed.ok) throw new Error(confirmed.reason);
    const account = addReceivableAccount(createReceivablesPreview("hotel-1"), { id: "company-1", name: "Company", type: "corporate", currency: "SAR", actorId: "staff", creditLimitMinor: 100000, paymentTermsDays: 14 });
    if (!account.ok) throw new Error(account.reason);
    const folios = confirmed.folios.map((folio) => ({ ...folio, charges: [{ id: "charge", description: { ar: "غرفة", en: "Room" }, category: "room" as const, amountPiasters: 30000 }] }));
    return { state: account.state, input: { groupId: "GRP-DRAFT-1", propertyId: "hotel-1", currency: "SAR", role: "frontDesk" as const, actorId: "staff", reservations: confirmed.reservations, folios, accountIdByPayerId: { "GROUP-PAYER": "company-1" }, issueDate: "2026-12-10", at } };
  }
  it("uses posted charges, creates separate invoices and aggregates the company statement", () => {
    const { state, input } = handoff();
    const result = transferLinkedGroupFoliosToReceivables(state, input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.invoices.map((invoice) => invoice.amountMinor)).toEqual([30000, 30000]);
    expect(new Set(result.value.invoices.map((invoice) => invoice.folioId)).size).toBe(2);
    expect(result.value.invoices.every((invoice) => invoice.dueDate === "2026-12-24")).toBe(true);
    expect(result.value.folios.every((folio) => folio.receivableAllocations?.length === 1 && !folio.payments.length)).toBe(true);
    expect(getReceivableCustomerStatement(result.state, "company-1", "2026-12-10", "2026-12-31")?.closingBalanceMinor).toBe(60000);
    expect(state.invoices).toEqual([]);
    expect(transferLinkedGroupFoliosToReceivables(result.state, { ...input, folios: result.value.folios })).toEqual({ ok: false, reason: "already_transferred" });
  });
  it("rejects blank folios even with a captured room quote", () => {
    const { state, input } = handoff();
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, folios: input.folios.map((folio) => ({ ...folio, charges: [] })) })).toEqual({ ok: false, reason: "invalid_amount" });
  });
  it("rolls back the entire group if the cumulative credit limit would be exceeded", () => {
    const { state, input } = handoff();
    const limited = { ...state, accounts: state.accounts.map((account) => ({ ...account, creditLimitMinor: 40000 })) };
    expect(transferLinkedGroupFoliosToReceivables(limited, input)).toEqual({ ok: false, reason: "credit_limit_exceeded" });
    expect(limited.invoices).toEqual([]);
    expect(input.folios.every((folio) => !folio.receivableAllocations?.length)).toBe(true);
  });
  it("rejects missing members and mismatched folio linkage", () => {
    const { state, input } = handoff();
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, reservations: input.reservations.slice(0, 1) })).toEqual({ ok: false, reason: "invalid_membership" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, folios: input.folios.slice(0, 1) })).toEqual({ ok: false, reason: "folio_mismatch" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, folios: input.folios.map((folio, i) => i === 1 ? { ...folio, currency: "EGP" } : folio) })).toEqual({ ok: false, reason: "folio_mismatch" });
  });
  it("rejects cancelled members and pending guest payments", () => {
    const { state, input } = handoff();
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, reservations: input.reservations.map((member, i) => i === 1 ? { ...member, status: "cancelled" } : member) })).toEqual({ ok: false, reason: "group_not_confirmed" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, folios: input.folios.map((folio) => ({ ...folio, payments: [{ id: "pending", method: "bank_transfer", amountPiasters: 1000, payerType: "guest", payerName: "Guest", status: "pending_verification" }] })) })).toEqual({ ok: false, reason: "pending_folio_payment" });
  });
  it("subtracts verified payments and refuses existing allocations", () => {
    const { state, input } = handoff();
    const partial = input.folios.map((folio) => ({ ...folio, payments: [{ id: "paid", method: "cash" as const, amountPiasters: 5000, payerType: "guest" as const, payerName: "Guest", status: "received_preview" as const }] }));
    const result = transferLinkedGroupFoliosToReceivables(state, { ...input, folios: partial });
    expect(result.ok && result.value.invoices.map((invoice) => invoice.amountMinor)).toEqual([25000, 25000]);
    if (!result.ok) return;
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, folios: result.value.folios })).toEqual({ ok: false, reason: "existing_folio_invoice" });
  });
  it("requires authorized role, active actor and scoped account mapping", () => {
    const { state, input } = handoff();
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, role: "guest" })).toEqual({ ok: false, reason: "forbidden" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, actorId: "" })).toEqual({ ok: false, reason: "actor_required" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, accountIdByPayerId: {} })).toEqual({ ok: false, reason: "payer_account_missing" });
    expect(transferLinkedGroupFoliosToReceivables(state, { ...input, accountIdByPayerId: { "GROUP-PAYER": "unknown" } })).toEqual({ ok: false, reason: "account_not_found" });
  });
  it("does not silently replace the previously mapped active company", () => {
    const { state, input } = handoff();
    const other = addReceivableAccount(state, { id: "company-2", name: "Other company", type: "corporate", currency: "SAR", actorId: "staff" });
    if (!other.ok) throw new Error(other.reason);
    expect(transferLinkedGroupFoliosToReceivables(other.state, { ...input, reservations: input.reservations.map((member) => ({ ...member, groupPreview: { ...member.groupPreview!, receivableAccountId: "company-1" } })), accountIdByPayerId: { "GROUP-PAYER": "company-2" } })).toEqual({ ok: false, reason: "idempotency_conflict" });
  });
});
