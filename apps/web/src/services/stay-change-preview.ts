import { canOperateFrontDesk } from "@/config/access";
import type { Role } from "@/types";
import { countNights } from "@/services/reservation-booking";
import { isValidCalendarDate } from "@/fixtures/reservation-simulation";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";
import { canMoveStayRoom, buildRoomMoveAssignmentHistory, hasRoomConflict, type StayReservation, type StayRoomState, type ReservationRateSnapshot } from "@/services/stay-operations";
import type { RatePlanDraft } from "@/fixtures/revenue-management";
import type { FolioRecord } from "@/services/folios";

export type StayChangeFailure = "forbidden" | "invalid_details" | "invalid_status" | "folio_mismatch" | "unavailable" | "conflict" | "rate_unavailable" | "quote_changed" | "financial_review" | "invalid_history";
type Inventory = { reservation: StayReservation; propertyId: string; currency: string; role: Role; businessDate: string; asOf: string; reservations: readonly StayReservation[]; roomStates: readonly StayRoomState[]; folios: readonly FolioRecord[] };
type Failure = { ok: false; reason: StayChangeFailure };
const fail = (reason: StayChangeFailure): Failure => ({ ok: false, reason });
function linkedFolio(input: Inventory) {
  const rows = input.folios.filter((f) => f.propertyId === input.propertyId && f.reservationId === input.reservation.id);
  return rows.length === 1 && (!input.reservation.folioId || rows[0]!.id === input.reservation.folioId) && rows[0]!.currency === input.currency ? rows[0] : undefined;
}
const roomNightPrefix = (reservationId: string) => "room-night:" + reservationId + ":";
function postedNightOnOrAfter(folio: FolioRecord, reservationId: string, date: string) {
  const prefix = roomNightPrefix(reservationId);
  return folio.charges.some((charge) => charge.sourceReference?.startsWith(prefix) && charge.sourceReference.slice(prefix.length, prefix.length + 10) >= date);
}

/** Move planning validates real inventory readiness and refuses to reassign already posted nights. */
export function planLocalRoomMove(input: Inventory & { fromRoomId: string; toRoomId: string; effectiveNight: string; reason: string }): Failure | { ok: true; roomIds: string[]; roomAssignmentHistory: NonNullable<StayReservation["roomAssignmentHistory"]> } {
  const r = input.reservation;
  if (!canOperateFrontDesk(input.role)) return fail("forbidden");
  if (r.status !== "checkedIn") return fail("invalid_status");
  if (!input.reason.trim() || !isValidCalendarDate(input.effectiveNight) || input.effectiveNight !== input.businessDate || input.effectiveNight < r.arrival || input.effectiveNight >= r.departure) return fail("invalid_details");
  const folio = linkedFolio(input);
  if (!folio) return fail("folio_mismatch");
  if (postedNightOnOrAfter(folio, r.id, input.effectiveNight)) return fail("financial_review");
  const source = input.roomStates.filter((room) => room.id === input.fromRoomId);
  const targets = input.roomStates.filter((room) => room.id === input.toRoomId);
  const target = targets[0];
  if (!source[0] || source[0].roomTypeId !== r.roomTypeId || !target || !canMoveStayRoom({
    assignedRoomIds: r.roomIds, fromRoomId: input.fromRoomId, toRoomId: input.toRoomId, fromRoomTypeId: r.roomTypeId, toRoomTypeId: target.roomTypeId,
    fromRoomOccupancy: source[0].occupancy, fromRoomMatchCount: source.length, toRoomMatchCount: targets.length,
    toRoomCapacity: target.capacity, guestCount: r.guestCount, toRoomOccupancy: target.occupancy,
    toRoomHousekeeping: target.housekeeping, toRoomMaintenance: target.maintenance, toRoomInventory: target.inventory, toRoomReleaseBlocked: target.releaseBlocked,
  })) return fail("unavailable");
  if (hasRoomConflict({ roomIds: [input.toRoomId], arrival: input.effectiveNight, departure: r.departure, reservations: input.reservations, excludeReservationId: r.id, asOf: input.asOf })) return fail("conflict");
  const history = buildRoomMoveAssignmentHistory({ ...(r.roomAssignmentHistory ? { history: r.roomAssignmentHistory } : {}), assignedRoomIds: r.roomIds, fromRoomId: input.fromRoomId, toRoomId: input.toRoomId, arrival: r.arrival, departure: r.departure, effectiveNight: input.effectiveNight });
  if (!history) return fail("invalid_history");
  return { ok: true, roomIds: r.roomIds.map((id) => id === input.fromRoomId ? input.toRoomId : id), roomAssignmentHistory: history };
}

export type StayExtensionInput = Inventory & { departure: string; reason: string; actorId: string; ratePlans: readonly RatePlanDraft[]; baseOccupancy: number };
export interface StayExtensionReview { reservationId: string; propertyId: string; folioId: string; reason: string; original: ReservationRateSnapshot; additional: ReservationRateSnapshot; roomId: string }
export const canApproveStayExtensionPreview = (role: Role) => role === "propertyManager" || role === "frontDeskManager";

function validHistoricalQuote(snapshot: ReservationRateSnapshot, r: StayReservation, propertyId: string, currency: string) {
  const nights = countNights(r.arrival, r.departure);
  return snapshot.propertyId === propertyId && snapshot.currency === currency && snapshot.roomTypeId === r.roomTypeId && snapshot.arrival === r.arrival && snapshot.departure === r.departure
    && snapshot.adults === r.adults && snapshot.children === r.children && nights > 0 && snapshot.nightlyRates.length === nights
    && snapshot.nightlyRates.every((night, i) => Number.isSafeInteger(night.amountPiasters) && night.amountPiasters > 0 && night.date === new Date(Date.parse(r.arrival + "T00:00:00Z") + i * 86400000).toISOString().slice(0, 10))
    && Number.isSafeInteger(snapshot.subtotalPiasters) && snapshot.nightlyRates.reduce((sum, night) => sum + night.amountPiasters, 0) === snapshot.subtotalPiasters;
}
export function reviewLocalStayExtension(input: StayExtensionInput): Failure | { ok: true; review: StayExtensionReview } {
  const r = input.reservation, old = r.rateSnapshot;
  if (!canApproveStayExtensionPreview(input.role)) return fail("forbidden");
  if (!input.actorId.trim() || !input.reason.trim() || !isValidCalendarDate(input.departure) || !isValidCalendarDate(input.businessDate) || !isValidCalendarDate(r.departure)
    || input.departure <= r.departure || input.businessDate > r.departure || input.businessDate < r.arrival) return fail("invalid_details");
  if (r.status !== "checkedIn" || r.groupPreview || r.roomIds.length !== 1) return fail("invalid_status");
  const folio = linkedFolio(input);
  if (!folio) return fail("folio_mismatch");
  // Existing public commercial quotes or receivable allocations need a separate approved adjustment workflow.
  if (r.publicQuoteSnapshot || (folio.receivableAllocations ?? []).length || postedNightOnOrAfter(folio, r.id, r.departure)) return fail("financial_review");
  if (!old || !validHistoricalQuote(old, r, input.propertyId, input.currency) || old.baseOccupancy !== input.baseOccupancy) return fail("rate_unavailable");
  const roomId = r.roomIds[0]!;
  const rooms = input.roomStates.filter((room) => room.id === roomId);
  const room = rooms[0];
  if (rooms.length !== 1 || !room || room.roomTypeId !== r.roomTypeId || room.occupancy !== "occupied" || room.inventory !== "active" || room.maintenance !== "clear" || room.capacity < r.guestCount) return fail("unavailable");
  if (r.roomAssignmentHistory && (r.roomAssignmentHistory.filter((p) => !p.toDate).length !== 1 || !r.roomAssignmentHistory.some((p) => !p.toDate && p.physicalUnitId === roomId))) return fail("invalid_history");
  if (hasRoomConflict({ roomIds: [roomId], arrival: r.departure, departure: input.departure, reservations: input.reservations, excludeReservationId: r.id, asOf: input.asOf })) return fail("conflict");
  const plans = input.ratePlans.filter((plan) => plan.id === old.ratePlanId && plan.propertyId === input.propertyId);
  const additional = plans.length === 1 ? buildReservationRateSnapshot({ propertyId: input.propertyId, propertyCurrency: input.currency, roomTypeId: r.roomTypeId, arrival: r.departure, departure: input.departure, adults: r.adults, children: r.children, baseOccupancy: input.baseOccupancy, ratePlan: plans[0]!, capturedAt: input.asOf }) : null;
  if (!additional || !Number.isSafeInteger(old.subtotalPiasters + additional.subtotalPiasters)) return fail("rate_unavailable");
  return { ok: true, review: { reservationId: r.id, propertyId: input.propertyId, folioId: folio.id, reason: input.reason.trim(), original: old, additional, roomId } };
}
/** Explicit local approval, with a fresh validation of the same quote and allocation. */
export function approveLocalStayExtension(input: StayExtensionInput, reviewed: StayExtensionReview): Failure | { ok: true; patch: Pick<StayReservation, "departure" | "rateSnapshot" | "extensionHistory"> } {
  const fresh = reviewLocalStayExtension(input);
  if (!fresh.ok) return fresh;
  const stable = (review: StayExtensionReview) => JSON.stringify({ ...review, additional: { ...review.additional, capturedAt: "" } });
  if (stable(fresh.review) !== stable(reviewed)) return fail("quote_changed");
  const { original, additional } = fresh.review;
  return { ok: true, patch: {
    departure: additional.departure,
    rateSnapshot: { ...original, departure: additional.departure, nightlyRates: [...original.nightlyRates, ...additional.nightlyRates], subtotalPiasters: original.subtotalPiasters + additional.subtotalPiasters },
    extensionHistory: [...(input.reservation.extensionHistory ?? []), { quote: additional, previousDeparture: original.departure, folioId: fresh.review.folioId, reason: fresh.review.reason, actorId: input.actorId, approvedAt: input.asOf }],
  } };
}
