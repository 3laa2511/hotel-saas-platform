import { sampleRooms, type RoomHousekeeping, type RoomMaintenance, type RoomOccupancy } from "@/fixtures/property-catalog";
import type { PhysicalUnit } from "@/fixtures/property-structure";
import type { VerificationRound } from "@/fixtures/physical-inventory";
import type { HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder } from "@/fixtures/maintenance-operations";
import { evaluateSampleRoomReadiness } from "@/fixtures/room-release-gate";
import { countNights, datesOverlap, isValidCalendarDate } from "@/fixtures/reservation-simulation";

export type ReservationStatus = "inquiry" | "hold" | "pendingConfirmation" | "confirmed" | "checkedIn" | "checkedOut" | "cancelled" | "noShow" | "expired";
export type PaymentState = "unpaid" | "partial" | "paid" | "refunded" | "notApplicable";
export type BookingSource = "website" | "direct" | "phone" | "walkIn" | "corporate" | "travelAgent";
export type PayerKind = "guest" | "individual" | "company";
export interface StayRoomState {
  id: string; roomTypeId: string; capacity: number; occupancy: RoomOccupancy; housekeeping: RoomHousekeeping;
  maintenance: RoomMaintenance; inventory: "active" | "outOfService" | "outOfOrder";
  /** Derived preview gate; the physical-unit dimensions remain the source values. */
  releaseBlocked?: boolean; releaseBlockers?: string[];
}
export interface StayEvent { id: string; at: string; action: string; reason?: string; }

/** Generates a collision-free event identifier within one reservation preview record. */
export function createStayEventId(reservation: Pick<StayReservation, "events">): string {
  const existing = new Set(reservation.events.map((event) => event.id));
  let sequence = reservation.events.length + 1;
  let candidate = "EV-" + sequence;
  while (existing.has(candidate)) {
    sequence += 1;
    candidate = "EV-" + sequence;
  }
  return candidate;
}
export interface RoomAssignmentPeriod { physicalUnitId: string; fromDate: string; /** Exclusive end date; omitted for the current assignment. */ toDate?: string; }
export interface ReservationRateSnapshot {
  version: 1;
  propertyId: string;
  ratePlanId: string;
  ratePlanName: string;
  currency: string;
  roomTypeId: string;
  arrival: string;
  departure: string;
  adults: number;
  children: number;
  baseOccupancy: number;
  nightlyRates: { date: string; amountPiasters: number }[];
  subtotalPiasters: number;
  capturedAt: string;
}
export interface StayCommercialQuoteSnapshot {
  version: 1; currency: string; arrival: string; departure: string;
  roomSubtotalPiasters: number; taxesPiasters: number; feesPiasters: number; totalPiasters: number; capturedAt: string;
}
/** Local group membership; not a persisted contract or financial record. */
export interface StayGroupPreview {
  id: string; propertyId: string; name: string; contactName: string; roomIndex: number; roomCount: number;
  payerId: string; receivableAccountId?: string;
  guests: { draftId: string; displayName: string; occupantType: "adult" | "child"; profileId?: string }[];
}
export interface StayReservation {
  groupPreview?: StayGroupPreview;
  id: string; guestName: string; phone: string; guestCount: number; adults: number; children: number;
  roomTypeId: string; roomIds: string[]; arrival: string; departure: string; roomAssignmentHistory?: RoomAssignmentPeriod[];
  source: BookingSource; status: ReservationStatus; payerKind: PayerKind; payerName: string;
  paymentState: PaymentState; /** Legacy preview cache in major currency units; a linked folio is authoritative. */ folioBalance: number; identityReviewed: boolean;
  /** Guest-requested DND applies only while this reservation is checked in. */
  doNotDisturb?: boolean;
  holdExpiresAt?: string; cancellationReason?: string; folioId?: string; sourceRequestId?: string; guestProfileId?: string; guestEmail?: string; childAges?: number[]; guestSpecialRequests?: string; requestedExtraIds?: string[]; requestedExtras?: string[]; requestedPaymentPreference?: string; selectedRatePlanId?: string; rateSnapshot?: ReservationRateSnapshot; extensionHistory?: { quote: ReservationRateSnapshot; previousDeparture: string; folioId: string; reason: string; actorId: string; approvedAt: string }[]; publicQuoteSnapshot?: StayCommercialQuoteSnapshot; events: StayEvent[];
}
export const SAMPLE_TODAY = "2026-12-01";
export function createStayOperationsFixture() {
  const roomStates: StayRoomState[] = sampleRooms.map((room) => ({
    id: room.id,
    roomTypeId: room.roomTypeId,
    capacity: room.maxOccupancy,
    occupancy: room.id === "A101" ? "vacant" : room.occupancy,
    housekeeping: room.id === "A101" ? "dirty" : room.housekeeping,
    maintenance: room.maintenance,
    inventory: room.occupancy === "blocked" ? "outOfOrder" : "active",
  }));
  const reservations: StayReservation[] = [
    { id: "RSV-26001", guestName: "Sample Guest One", phone: "Sample contact", guestCount: 2, adults: 2, children: 0, roomTypeId: "RT-STD-K", roomIds: ["0101"], arrival: "2026-12-01", departure: "2026-12-03", source: "direct", status: "confirmed", payerKind: "guest", payerName: "Sample Guest One", paymentState: "unpaid", folioBalance: 0, identityReviewed: false, events: [{ id: "EV-1", at: "2026-11-30T10:00", action: "Reservation confirmed — sample" }] },
    { id: "RSV-26002", guestName: "Sample Guest Two", phone: "Sample contact", guestCount: 2, adults: 2, children: 0, roomTypeId: "RT-DLX-T", roomIds: ["A001"], arrival: "2026-12-02", departure: "2026-12-04", source: "phone", status: "hold", payerKind: "individual", payerName: "Sample third-party payer", paymentState: "unpaid", folioBalance: 0, identityReviewed: false, holdExpiresAt: "2026-12-01T23:59", events: [{ id: "EV-2", at: "2026-12-01T08:00", action: "Temporary inventory hold created — sample" }] },
    { id: "RSV-26003", guestName: "Sample Guest Three", phone: "Sample contact", guestCount: 2, adults: 2, children: 0, roomTypeId: "RT-DLX-T", roomIds: ["0102"], arrival: "2026-11-30", departure: "2026-12-03", source: "corporate", status: "checkedIn", payerKind: "company", payerName: "Sample Corporate Payer", paymentState: "partial", folioBalance: 3450, identityReviewed: true, events: [{ id: "EV-3", at: "2026-11-30T15:00", action: "Guest checked in — sample" }] },
    { id: "RSV-26004", guestName: "Sample Guest Four", phone: "Sample contact", guestCount: 2, adults: 2, children: 0, roomTypeId: "RT-DLX-K", roomIds: ["A101"], arrival: "2026-11-28", departure: "2026-12-01", source: "walkIn", status: "checkedOut", payerKind: "guest", payerName: "Sample Guest Four", paymentState: "unpaid", folioBalance: 1250, identityReviewed: true, events: [{ id: "EV-4", at: "2026-12-01T11:00", action: "Checked out — sample; outstanding balance retained" }] },
    { id: "RSV-26005", guestName: "Sample Guest Five", phone: "Sample contact", guestCount: 1, adults: 1, children: 0, roomTypeId: "RT-STD-K", roomIds: [], arrival: "2026-12-02", departure: "2026-12-03", source: "direct", status: "cancelled", payerKind: "guest", payerName: "Sample Guest Five", paymentState: "refunded", folioBalance: 0, identityReviewed: false, cancellationReason: "Sample cancellation", events: [{ id: "EV-5", at: "2026-12-01T09:00", action: "Cancelled — sample", reason: "Sample cancellation" }] },
  ];
  return { reservations, roomStates };
}
export const RESERVATION_TRANSITIONS: Record<ReservationStatus, readonly ReservationStatus[]> = {
  inquiry: ["hold", "pendingConfirmation", "cancelled"],
  hold: ["pendingConfirmation", "confirmed", "cancelled", "expired"],
  pendingConfirmation: ["confirmed", "cancelled", "expired"],
  confirmed: ["checkedIn", "cancelled", "noShow"],
  checkedIn: ["checkedOut"],
  checkedOut: [], cancelled: [], noShow: [], expired: [],
};
export function canTransitionReservation(from: ReservationStatus, to: ReservationStatus): boolean {
  return RESERVATION_TRANSITIONS[from].includes(to);
}
/** A check-in is valid only during the reserved half-open stay interval [arrival, departure). */
export function isCheckInDateAllowed(input: { arrival: string; departure: string; businessDate: string }): boolean {
  return [input.arrival, input.departure, input.businessDate].every(isValidCalendarDate)
    && input.arrival <= input.businessDate
    && input.businessDate < input.departure;
}

/** A no-show can only be recorded during the reserved arrival-to-departure interval. */
export function isNoShowDateAllowed(input: { arrival: string; departure: string; businessDate: string }): boolean {
  return [input.arrival, input.departure, input.businessDate].every(isValidCalendarDate)
    && input.arrival <= input.businessDate
    && input.businessDate < input.departure;
}

/** Validates a reservation's complete room allocation; guest capacity is aggregated across assigned rooms. */
export function canReserveStayRooms(input: {
  roomIds: readonly string[];
  roomTypeId: string;
  guestCount: number;
  roomStates: readonly StayRoomState[];
}): boolean {
  if (input.roomIds.length === 0 || input.roomIds.some((id) => !id.trim())
    || new Set(input.roomIds).size !== input.roomIds.length
    || !input.roomTypeId.trim()
    || !Number.isSafeInteger(input.guestCount) || input.guestCount < 1) return false;
  const roomCounts = new Map<string, number>();
  for (const room of input.roomStates) roomCounts.set(room.id, (roomCounts.get(room.id) ?? 0) + 1);
  let totalCapacity = 0;
  for (const id of input.roomIds) {
    if (roomCounts.get(id) !== 1) return false;
    const room = input.roomStates.find((candidate) => candidate.id === id);
    if (!room || room.roomTypeId !== input.roomTypeId || !Number.isSafeInteger(room.capacity)
      || room.capacity < 1 || room.releaseBlocked || room.inventory !== "active"
      || room.occupancy !== "vacant" || room.housekeeping !== "clean" || room.maintenance !== "clear") return false;
    totalCapacity += room.capacity;
    if (!Number.isSafeInteger(totalCapacity)) return false;
  }
  return totalCapacity >= input.guestCount;
}

export function canCheckInStayRooms(input: {
  roomIds: readonly string[];
  roomTypeId: string;
  guestCount: number;
  roomStates: readonly StayRoomState[];
}): boolean {
  if (input.roomIds.length === 0 || input.roomIds.some((id) => !id.trim())
    || new Set(input.roomIds).size !== input.roomIds.length
    || !input.roomTypeId.trim()
    || !Number.isSafeInteger(input.guestCount) || input.guestCount < 1) return false;
  const roomCounts = new Map<string, number>();
  for (const room of input.roomStates) roomCounts.set(room.id, (roomCounts.get(room.id) ?? 0) + 1);
  return input.roomIds.every((id) => {
    // Duplicate inventory records make the physical unit's state ambiguous; fail closed.
    if (roomCounts.get(id) !== 1) return false;
    const room = input.roomStates.find((candidate) => candidate.id === id);
    return Boolean(room && room.roomTypeId === input.roomTypeId
      && Number.isSafeInteger(room.capacity) && room.capacity >= input.guestCount
      && !room.releaseBlocked && room.inventory === "active" && room.occupancy === "vacant"
      && room.housekeeping === "clean" && room.maintenance === "clear");
  });
}

export function canCheckOutStayRooms(input: {
  roomIds: readonly string[];
  roomStates: readonly StayRoomState[];
}): boolean {
  if (input.roomIds.length === 0 || input.roomIds.some((id) => !id.trim())
    || new Set(input.roomIds).size !== input.roomIds.length) return false;
  const roomCounts = new Map<string, number>();
  for (const room of input.roomStates) roomCounts.set(room.id, (roomCounts.get(room.id) ?? 0) + 1);
  return input.roomIds.every((id) => roomCounts.get(id) === 1
    && input.roomStates.some((room) => room.id === id && room.occupancy === "occupied"));
}

export function canMoveStayRoom(input: {
  assignedRoomIds: readonly string[];
  fromRoomId: string;
  toRoomId: string;
  /** Optional until callers can provide the current and replacement room categories. */
  fromRoomTypeId?: string;
  toRoomTypeId?: string | undefined;
  /** When supplied, prevent moving a room that is no longer occupied by this in-house stay. */
  fromRoomOccupancy?: StayRoomState["occupancy"];
  /** Inventory-backed callers pass match counts so duplicate physical IDs fail closed. */
  fromRoomMatchCount?: number;
  toRoomMatchCount?: number;
  toRoomCapacity?: number | undefined;
  guestCount?: number | undefined;
  toRoomOccupancy?: StayRoomState["occupancy"] | undefined;
  toRoomHousekeeping?: StayRoomState["housekeeping"] | undefined;
  toRoomMaintenance?: StayRoomState["maintenance"] | undefined;
  toRoomInventory?: StayRoomState["inventory"] | undefined;
  toRoomReleaseBlocked?: boolean | undefined;
}): boolean {
  const hasTargetReadiness = input.toRoomCapacity !== undefined
    || input.guestCount !== undefined
    || input.toRoomOccupancy !== undefined
    || input.toRoomHousekeeping !== undefined
    || input.toRoomMaintenance !== undefined
    || input.toRoomInventory !== undefined
    || input.toRoomReleaseBlocked !== undefined;
  const targetReady = !hasTargetReadiness || (
    Number.isSafeInteger(input.toRoomCapacity) && Number.isSafeInteger(input.guestCount)
    && input.toRoomCapacity! >= input.guestCount!
    && input.toRoomOccupancy === "vacant"
    && input.toRoomHousekeeping === "clean"
    && input.toRoomMaintenance === "clear"
    && input.toRoomInventory === "active"
    && input.toRoomReleaseBlocked !== true
  );
  return Boolean(input.fromRoomId && input.toRoomId
    && input.fromRoomId !== input.toRoomId
    && input.assignedRoomIds.includes(input.fromRoomId)
    && !input.assignedRoomIds.includes(input.toRoomId)
    && (input.fromRoomOccupancy === undefined || input.fromRoomOccupancy === "occupied")
    && (input.fromRoomMatchCount === undefined || input.fromRoomMatchCount === 1)
    && (input.toRoomMatchCount === undefined || input.toRoomMatchCount === 1)
    && targetReady
    && (!input.fromRoomTypeId || !input.toRoomTypeId || input.fromRoomTypeId === input.toRoomTypeId));
}
/**
 * Records a room move against the first night charged to the replacement unit.
 * Date ranges are half-open [fromDate, toDate), so one night can belong to
 * exactly one physical unit. Legacy stays are seeded from their current units.
 */
export function buildRoomMoveAssignmentHistory(input: {
  history?: readonly RoomAssignmentPeriod[];
  assignedRoomIds: readonly string[];
  fromRoomId: string;
  toRoomId: string;
  arrival: string;
  departure: string;
  effectiveNight: string;
}): RoomAssignmentPeriod[] | null {
  const { assignedRoomIds, fromRoomId, toRoomId, arrival, departure, effectiveNight } = input;
  if (![arrival, departure, effectiveNight].every(isValidCalendarDate) || countNights(arrival, departure) < 1 || effectiveNight < arrival || effectiveNight >= departure
    || !canMoveStayRoom({ assignedRoomIds, fromRoomId, toRoomId })) return null;
  if (!assignedRoomIds.length || new Set(assignedRoomIds).size !== assignedRoomIds.length) return null;
  const history: RoomAssignmentPeriod[] = input.history
    ? input.history.map((period) => ({ ...period }))
    : assignedRoomIds.map((physicalUnitId) => ({ physicalUnitId, fromDate: arrival }));
  if (history.length === 0 || history.some((period) =>
    !period.physicalUnitId.trim()
    || !isValidCalendarDate(period.fromDate)
    || period.fromDate < arrival
    || period.fromDate >= departure
    || (period.toDate !== undefined && (!isValidCalendarDate(period.toDate) || period.toDate <= period.fromDate || period.toDate > departure))
  )) return null;

  // A physical unit cannot be assigned to the same stay in overlapping periods.
  const periodsByUnit = new Map<string, RoomAssignmentPeriod[]>();
  for (const period of history) {
    const periods = periodsByUnit.get(period.physicalUnitId) ?? [];
    periods.push(period);
    periodsByUnit.set(period.physicalUnitId, periods);
  }
  for (const periods of periodsByUnit.values()) {
    const ordered = [...periods].sort((a, b) => a.fromDate.localeCompare(b.fromDate));
    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1]!;
      const current = ordered[index]!;
      if (!previous.toDate || current.fromDate < previous.toDate) return null;
    }
  }

  const activeAtNight = (period: RoomAssignmentPeriod, night: string) =>
    period.fromDate <= night && (!period.toDate || night < period.toDate);

  // Validate every historical night before the move, not just the move date.
  // Otherwise a malformed gap could be accepted now and only discovered at checkout.
  const arrivalTime = Date.parse(arrival + "T00:00:00Z");
  const effectiveTime = Date.parse(effectiveNight + "T00:00:00Z");
  for (let nightTime = arrivalTime; nightTime < effectiveTime; nightTime += 86_400_000) {
    const night = new Date(nightTime).toISOString().slice(0, 10);
    const assignments = history.filter((period) => activeAtNight(period, night));
    const roomIds = new Set(assignments.map((period) => period.physicalUnitId));
    if (assignments.length !== assignedRoomIds.length || roomIds.size !== assignedRoomIds.length) return null;
  }

  const activeAssignments = history.filter((period) => activeAtNight(period, effectiveNight));
  const activeRoomIds = new Set(activeAssignments.map((period) => period.physicalUnitId));
  if (activeAssignments.length !== activeRoomIds.size
    || activeRoomIds.size !== assignedRoomIds.length
    || assignedRoomIds.some((id) => !activeRoomIds.has(id))) return null;
  const sourceAssignments = history.filter((period) => period.physicalUnitId === fromRoomId && activeAtNight(period, effectiveNight));
  const targetAlreadyAssigned = history.some((period) => period.physicalUnitId === toRoomId && activeAtNight(period, effectiveNight));
  if (sourceAssignments.length !== 1 || targetAlreadyAssigned) return null;
  const next = history.flatMap((period) => {
    if (period.physicalUnitId !== fromRoomId || !activeAtNight(period, effectiveNight)) return [period];
    if (period.fromDate === effectiveNight) return [];
    return [{ ...period, toDate: effectiveNight }];
  });
  return [...next, { physicalUnitId: toRoomId, fromDate: effectiveNight }];
}
/** Returns true when a proposed date amendment leaves the stay unchanged. */
export function isStayDateAmendmentNoop(
  current: Pick<StayReservation, "arrival" | "departure">,
  proposed: Pick<StayReservation, "arrival" | "departure">,
): boolean {
  return current.arrival === proposed.arrival && current.departure === proposed.departure;
}

export function isBlockingReservation(status: ReservationStatus): boolean {
  return status === "hold" || status === "pendingConfirmation" || status === "confirmed" || status === "checkedIn";
}

/** A temporary hold stops blocking inventory at its explicit expiry timestamp. */
export function isBlockingReservationAt(
  reservation: Pick<StayReservation, "status" | "holdExpiresAt">,
  asOf: string = new Date().toISOString(),
): boolean {
  if (!isBlockingReservation(reservation.status)) return false;
  if (reservation.status !== "hold" || !reservation.holdExpiresAt) return true;
  const expiry = Date.parse(reservation.holdExpiresAt);
  const referenceTime = Date.parse(asOf);
  // Invalid timestamps fail closed so malformed holds cannot silently release inventory.
  if (!Number.isFinite(expiry) || !Number.isFinite(referenceTime)) return true;
  return expiry > referenceTime;
}
export interface PublicStayRequestForAllocation {
  id: string; status: string; kind: string; arrival?: string; departure?: string;
  rooms?: { roomTypeId: string; adults: number; children: number }[];
}
export type PublicStayAllocationResult =
  | { ok: true; room: StayRoomState }
  | { ok: false; reason: "alreadyConverted" | "notStay" | "multiRoom" | "invalidDates" | "invalidGuests" | "categoryMismatch" | "unavailable" };

export function validatePublicStayRequestAllocation(input: {
  request: PublicStayRequestForAllocation; reservations: readonly StayReservation[];
  roomStates: readonly StayRoomState[]; roomTypes: readonly { id: string; maxOccupancy: number }[];
}): PublicStayAllocationResult {
  const { request, reservations, roomStates, roomTypes } = input;
  if (request.status === "converted" || reservations.some((item) => item.sourceRequestId === request.id)) return { ok: false, reason: "alreadyConverted" };
  if (request.kind !== "stay" || !request.rooms?.length) return { ok: false, reason: "notStay" };
  if (request.rooms.length !== 1) return { ok: false, reason: "multiRoom" };
  if (!request.arrival || !request.departure || countNights(request.arrival, request.departure) < 1) return { ok: false, reason: "invalidDates" };
  const requested = request.rooms[0]!;
  const guests = requested.adults + requested.children;
  const type = roomTypes.find((item) => item.id === requested.roomTypeId);
  if (!type || !Number.isSafeInteger(type.maxOccupancy) || type.maxOccupancy < 1
    || !Number.isSafeInteger(requested.adults) || !Number.isSafeInteger(requested.children)
    || !Number.isSafeInteger(guests) || requested.adults < 1 || requested.children < 0 || guests > type.maxOccupancy) return { ok: false, reason: "invalidGuests" };
  if (!roomStates.some((room) => room.roomTypeId === requested.roomTypeId && room.inventory === "active")) return { ok: false, reason: "categoryMismatch" };
  const available = findAvailableStayRooms({ roomTypeId: requested.roomTypeId, arrival: request.arrival, departure: request.departure, count: 12, reservations, roomStates });
  const room = available.find((candidate) => candidate.capacity >= guests);
  return room ? { ok: true, room } : { ok: false, reason: "unavailable" };
}

export interface GroupRoomRequest {
  roomTypeId: string;
  adults: number;
  children: number;
}
export type GroupRoomAllocationResult =
  | { ok: true; allocations: { requestIndex: number; room: StayRoomState }[] }
  | { ok: false; reason: "emptyGroup" | "invalidDates" | "invalidGuests" | "unavailable" };

/**
 * Plans an all-or-nothing room assignment for a group request.
 * It is a deterministic preview planner only; persistence and concurrency safety
 * must be implemented by the backend in one database transaction.
 */
export function planGroupRoomAllocation(input: {
  rooms: readonly GroupRoomRequest[];
  arrival: string;
  departure: string;
  reservations: readonly StayReservation[];
  roomStates: readonly StayRoomState[];
  roomTypes: readonly { id: string; maxOccupancy: number }[];
  asOf?: string;
}): GroupRoomAllocationResult {
  if (input.rooms.length === 0) return { ok: false, reason: "emptyGroup" };
  if (countNights(input.arrival, input.departure) < 1) return { ok: false, reason: "invalidDates" };

  const allocations: { requestIndex: number; room: StayRoomState }[] = [];
  const allocatedRoomIds = new Set<string>();

  const orderedRequests = input.rooms
    .map((requested, requestIndex) => ({ requested, requestIndex }))
    .sort((a, b) => (b.requested.adults + b.requested.children) - (a.requested.adults + a.requested.children));

  for (const { requested, requestIndex } of orderedRequests) {
    const type = input.roomTypes.find((item) => item.id === requested.roomTypeId);
    const guestCount = requested.adults + requested.children;
    if (!type || !Number.isSafeInteger(type.maxOccupancy) || type.maxOccupancy < 1
      || !Number.isInteger(requested.adults) || !Number.isInteger(requested.children)
      || requested.adults < 1 || requested.children < 0 || guestCount > type.maxOccupancy) {
      return { ok: false, reason: "invalidGuests" };
    }

    const room = findAvailableStayRooms({
      roomTypeId: requested.roomTypeId,
      arrival: input.arrival,
      departure: input.departure,
      count: input.roomStates.length,
      reservations: input.reservations,
      ...(input.asOf !== undefined ? { asOf: input.asOf } : {}),
      roomStates: input.roomStates.filter((candidate) =>
        !allocatedRoomIds.has(candidate.id) && Number.isSafeInteger(candidate.capacity) && candidate.capacity >= guestCount,
      ),
    })[0];

    if (!room) return { ok: false, reason: "unavailable" };
    allocatedRoomIds.add(room.id);
    allocations.push({ requestIndex, room });
  }

  return { ok: true, allocations: allocations.sort((a, b) => a.requestIndex - b.requestIndex) };
}

/** Checks whether a physical unit was assigned to a reservation during any part of a requested date range. */
export function reservationUsesRoomDuring(input: {
  reservation: Pick<StayReservation, "roomIds" | "arrival" | "departure" | "roomAssignmentHistory">;
  roomId: string;
  arrival: string;
  departure: string;
}): boolean {
  if (!datesOverlap(input.arrival, input.departure, input.reservation.arrival, input.reservation.departure)) return false;
  const assignments: readonly RoomAssignmentPeriod[] = input.reservation.roomAssignmentHistory?.length
    ? input.reservation.roomAssignmentHistory
    : input.reservation.roomIds.map((physicalUnitId): RoomAssignmentPeriod => ({ physicalUnitId, fromDate: input.reservation.arrival }));
  return assignments.some((period) => {
    if (period.physicalUnitId !== input.roomId) return false;
    const assignmentStart = period.fromDate > input.reservation.arrival ? period.fromDate : input.reservation.arrival;
    const periodEnd = period.toDate ?? input.reservation.departure;
    const assignmentEnd = periodEnd < input.reservation.departure ? periodEnd : input.reservation.departure;
    return assignmentStart < input.departure && input.arrival < assignmentEnd;
  });
}

export function findAvailableStayRooms(input: {
  roomTypeId: string; arrival: string; departure: string; count: number; minCapacity?: number;
  reservations: readonly StayReservation[]; roomStates: readonly StayRoomState[]; excludeReservationId?: string; asOf?: string;
}): StayRoomState[] {
  if (countNights(input.arrival, input.departure) < 1 || !Number.isSafeInteger(input.count) || input.count < 1
    || !Number.isSafeInteger(input.minCapacity ?? 1) || (input.minCapacity ?? 1) < 1) return [];
  const asOf = input.asOf ?? new Date().toISOString();
  const roomIdCounts = new Map<string, number>();
  for (const room of input.roomStates) {
    if (room.id.trim()) roomIdCounts.set(room.id, (roomIdCounts.get(room.id) ?? 0) + 1);
  }
  return input.roomStates.filter((room) => {
    if (!room.id.trim() || roomIdCounts.get(room.id) !== 1 || !Number.isSafeInteger(room.capacity) || room.capacity < 1) return false;
    if (room.releaseBlocked || room.inventory !== "active" || room.occupancy !== "vacant" || room.housekeeping !== "clean" || room.maintenance !== "clear") return false;
    if (room.capacity < (input.minCapacity ?? 1) || room.roomTypeId !== input.roomTypeId) return false;
    return !input.reservations.some((reservation) =>
      reservation.id !== input.excludeReservationId &&
      isBlockingReservationAt(reservation, asOf) &&
      reservationUsesRoomDuring({ reservation, roomId: room.id, arrival: input.arrival, departure: input.departure }),
    );
  }).slice(0, input.count);
}
export function hasRoomConflict(input: {
  roomIds: readonly string[]; arrival: string; departure: string;
  reservations: readonly StayReservation[]; excludeReservationId?: string; asOf?: string;
}): boolean {
  const asOf = input.asOf ?? new Date().toISOString();
  return input.reservations.some((reservation) =>
    reservation.id !== input.excludeReservationId &&
    isBlockingReservationAt(reservation, asOf) &&
    input.roomIds.some((roomId) => reservationUsesRoomDuring({ reservation, roomId, arrival: input.arrival, departure: input.departure })),
  );
}


/** Room-level DND projection from active stays; checked-out/cancelled reservations never block rooms. */
export function getActiveDoNotDisturbRoomIds(reservations: readonly StayReservation[]): string[] {
  return [...new Set(reservations
    .filter((reservation) => reservation.status === "checkedIn" && reservation.doNotDisturb === true)
    .flatMap((reservation) => reservation.roomIds))];
}

/**
 * Adds the same pilot room-release policy used by the room register to the
 * reservation availability projection. This is derived preview data, not a
 * second source of physical-unit state.
 */
export function applyRoomReleaseReadinessToStayRoomStates(input: {
  roomStates: readonly StayRoomState[];
  reservations?: readonly StayReservation[];
  verificationRound: VerificationRound;
  housekeepingTasks: readonly HousekeepingTask[];
  maintenanceOrders: readonly WorkOrder[];
}): StayRoomState[] {
  return input.roomStates.map((room) => {
    const gate = evaluateSampleRoomReadiness({
      room: { id: room.id, occupancy: room.occupancy, housekeeping: room.housekeeping, maintenance: room.maintenance, inventory: room.inventory },
      verificationRound: input.verificationRound,
      housekeepingTasks: input.housekeepingTasks,
      maintenanceOrders: input.maintenanceOrders,
      doNotDisturbRoomIds: getActiveDoNotDisturbRoomIds(input.reservations ?? []),
    });
    return { ...room, releaseBlocked: !gate.releasable, releaseBlockers: gate.blockers };
  });
}

/** Adapter from the canonical accommodation register to stay availability state. */
export function mapPhysicalUnitsToStayRoomStates(units: readonly PhysicalUnit[]): StayRoomState[] {
  return units.map((unit) => ({
    id: unit.id,
    roomTypeId: unit.categoryId,
    capacity: unit.capacity,
    occupancy: unit.occupancy === "reserved" ? "blocked" : unit.occupancy,
    housekeeping: unit.housekeeping === "inProgress" ? "in_progress" : unit.housekeeping === "notApplicable" ? "inspection" : unit.housekeeping,
    maintenance: unit.maintenance === "outOfOrder" ? "out_of_order" : unit.maintenance === "notApplicable" ? "reported" : unit.maintenance,
    inventory: unit.inventory,
  }));
}
