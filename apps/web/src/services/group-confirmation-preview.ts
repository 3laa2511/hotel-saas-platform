import { canManageStayReservations } from "@/config/access";
import type { Role } from "@/types";
import { buildGroupReservationDraft, buildGroupBillingPreview, type GroupReservationDraft } from "@/fixtures/group-reservation";
import { canReserveStayRooms, findAvailableStayRooms, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";
import type { RatePlanDraft } from "@/fixtures/revenue-management";
import { createEmptyFolioForReservation, type FolioRecord } from "@/services/folios";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";
import { getCurrencyMetadata } from "@/services/money";
import { isValidCalendarDate } from "@/fixtures/reservation-simulation";
import type { ReceivableAccount } from "@/services/accounts-receivable-preview";

export interface GroupConfirmationInput {
  groupId: string; draft: GroupReservationDraft; propertyId: string; currency: string; role: Role;
  businessDate: string; now: string; reviewedRoomIds: readonly string[];
  reservations: readonly StayReservation[]; folios: readonly FolioRecord[];
  roomStates: readonly StayRoomState[]; roomTypes: readonly { id: string; maxOccupancy: number; baseOccupancy: number }[];
  ratePlans: readonly RatePlanDraft[]; guestProfileIds: readonly string[];
  accounts: readonly ReceivableAccount[]; accountIdByPayerId: Readonly<Record<string, string>>;
}
export type GroupConfirmationResult =
  | { ok: true; reservations: StayReservation[]; folios: FolioRecord[] }
  | { ok: false; reason: "forbidden" | "invalid_group" | "wrong_property" | "invalid_dates" | "invalid_currency" | "duplicate_group" | "stale_allocation" | "stale_quote" | "invalid_profile" | "invalid_account" };

/** Prepare every reservation and blank folio together or return no records. Local preview only. */
export function buildGroupConfirmationPreview(input: GroupConfirmationInput): GroupConfirmationResult {
  if (!canManageStayReservations(input.role)) return { ok: false, reason: "forbidden" };
  if (!input.propertyId || input.draft.propertyId !== input.propertyId) return { ok: false, reason: "wrong_property" };
  if (!/^[A-Z]{3}$/.test(input.currency) || !getCurrencyMetadata(input.currency)) return { ok: false, reason: "invalid_currency" };
  if (!/^[A-Za-z0-9-]{1,100}$/.test(input.groupId)) return { ok: false, reason: "invalid_group" };
  const validated = buildGroupReservationDraft(input.draft);
  const billing = buildGroupBillingPreview(input.draft);
  if (!validated.ok || !billing.ok) return { ok: false, reason: "invalid_group" };
  if (billing.preview.currency !== input.currency) return { ok: false, reason: "invalid_currency" };
  const draft = validated.draft;
  const timestamp = new Date(input.now);
  if (!isValidCalendarDate(input.businessDate) || draft.arrival < input.businessDate
    || !Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== input.now) return { ok: false, reason: "invalid_dates" };
  if (input.reservations.some((reservation) => reservation.groupPreview?.id === input.groupId
    && reservation.groupPreview.propertyId === input.propertyId)) return { ok: false, reason: "duplicate_group" };
  if (input.reviewedRoomIds.length !== draft.rooms.length || new Set(input.reviewedRoomIds).size !== draft.rooms.length) return { ok: false, reason: "stale_allocation" };
  if (draft.rooms.some((room) => room.assignedGuests.some((guest) => guest.profileId && !input.guestProfileIds.includes(guest.profileId)))) return { ok: false, reason: "invalid_profile" };
  for (const [payerId, accountId] of Object.entries(input.accountIdByPayerId)) {
    if (!draft.rooms.some((room) => room.payerId === payerId)
      || !input.accounts.some((account) => account.id === accountId && account.propertyId === input.propertyId && account.currency === input.currency && account.active)) return { ok: false, reason: "invalid_account" };
  }
  const reservations: StayReservation[] = [];
  const folios: FolioRecord[] = [];
  for (const [roomIndex, room] of draft.rooms.entries()) {
    const roomId = input.reviewedRoomIds[roomIndex]!;
    const type = input.roomTypes.find((candidate) => candidate.id === room.roomTypeId);
    const guestCount = room.adults + room.children;
    if (!type || guestCount > type.maxOccupancy || !canReserveStayRooms({ roomIds: [roomId], roomTypeId: room.roomTypeId, guestCount, roomStates: input.roomStates })
      || !findAvailableStayRooms({ roomTypeId: room.roomTypeId, arrival: draft.arrival, departure: draft.departure, count: input.roomStates.length, minCapacity: guestCount, roomStates: input.roomStates, reservations: input.reservations, asOf: input.now }).some((candidate) => candidate.id === roomId)) return { ok: false, reason: "stale_allocation" };
    const snapshot = room.rateSnapshot;
    const plans = input.ratePlans.filter((plan) => plan.id === room.ratePlanId && plan.propertyId === input.propertyId);
    const plan = plans.length === 1 ? plans[0] : undefined;
    const currentQuote = snapshot && plan ? buildReservationRateSnapshot({ propertyId: input.propertyId, propertyCurrency: input.currency, roomTypeId: room.roomTypeId, arrival: draft.arrival, departure: draft.departure, adults: room.adults, children: room.children, baseOccupancy: type.baseOccupancy, ratePlan: plan, capturedAt: snapshot.capturedAt }) : null;
    if (!snapshot || !currentQuote || currentQuote.ratePlanName !== snapshot.ratePlanName || currentQuote.baseOccupancy !== snapshot.baseOccupancy
      || currentQuote.subtotalPiasters !== snapshot.subtotalPiasters || currentQuote.nightlyRates.length !== snapshot.nightlyRates.length
      || currentQuote.nightlyRates.some((night, i) => night.date !== snapshot.nightlyRates[i]?.date || night.amountPiasters !== snapshot.nightlyRates[i]?.amountPiasters)) return { ok: false, reason: "stale_quote" };
    const primary = room.assignedGuests.find((guest) => guest.occupantType === "adult")!;
    const accountId = input.accountIdByPayerId[room.payerId];
    const guestPayer = room.assignedGuests.find((guest) => guest.draftId === room.payerId);
    const id = "RSV-GRP-" + input.groupId + "-" + (roomIndex + 1);
    const folio = createEmptyFolioForReservation({ propertyId: input.propertyId, currency: input.currency, reservationId: id, guestName: primary.displayName, arrival: draft.arrival, departure: draft.departure });
    if (input.reservations.some((item) => item.id === id) || input.folios.some((item) => item.propertyId === input.propertyId && (item.id === folio.id || item.reservationId === id))) return { ok: false, reason: "duplicate_group" };
    const reservation: StayReservation = {
      id, folioId: folio.id, guestName: primary.displayName, phone: draft.contactPhone?.trim() ?? "", guestCount,
      adults: room.adults, children: room.children, roomTypeId: room.roomTypeId, roomIds: [roomId],
      arrival: draft.arrival, departure: draft.departure, source: draft.source, status: "confirmed",
      payerKind: accountId ? "company" : guestPayer ? "guest" : "individual",
      payerName: room.payerName?.trim() || guestPayer?.displayName || draft.groupPayerName?.trim() || primary.displayName,
      ...(primary.profileId ? { guestProfileId: primary.profileId } : {}),
      selectedRatePlanId: snapshot.ratePlanId, rateSnapshot: snapshot, paymentState: "unpaid", folioBalance: 0, identityReviewed: false,
      groupPreview: { id: input.groupId, propertyId: input.propertyId, name: draft.groupName, contactName: draft.contactName, roomIndex, roomCount: draft.rooms.length, payerId: room.payerId,
        ...(accountId ? { receivableAccountId: accountId } : {}), guests: room.assignedGuests.map((guest) => ({ ...guest })) },
      events: [{ id: "EV-1", at: input.now, action: "Group reservation confirmed — local preview only; role: " + input.role }],
    };
    reservations.push(reservation);
    folios.push({ ...folio, events: [{ id: "FE-1", at: input.now, action: "Group folio opened — local preview only" }] });
  }
  return { ok: true, reservations, folios };
}
