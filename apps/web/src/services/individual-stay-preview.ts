import { canManageStayReservations, canOperateFrontDesk } from "@/config/access";
import type { Role } from "@/types";
import { countNights, isBookingArrivalAllowed } from "@/services/reservation-booking";
import { canReserveStayRooms, hasRoomConflict, isCheckInDateAllowed, type PayerKind, type StayReservation, type StayRoomState } from "@/services/stay-operations";

export type IndividualStayFailure = "forbidden" | "missing_details" | "invalid_dates" | "invalid_occupancy" | "unavailable" | "conflict" | "identity_required" | "invalid_status";
type Inventory = { roomStates: readonly StayRoomState[]; reservations: readonly StayReservation[]; asOf: string };
export interface IndividualStayInput extends Inventory {
  role: Role; businessDate: string; arrival: string; departure: string;
  guestName: string; phone: string; payerKind: PayerKind; payerName: string;
  roomTypeId: string; roomIds: readonly string[]; roomCount: number; guestCount: number;
  maxOccupancy: number;
}
/** Revalidate at creation, not only when a user searches for rooms. No state is mutated. */
export function validateIndividualStay(input: IndividualStayInput): IndividualStayFailure | null {
  if (!canManageStayReservations(input.role)) return "forbidden";
  if (!input.guestName.trim() || !input.phone.trim() || !["guest", "individual", "company"].includes(input.payerKind)
    || (input.payerKind !== "guest" && !input.payerName.trim())) return "missing_details";
  if (!isBookingArrivalAllowed({ arrival: input.arrival, businessDate: input.businessDate }) || countNights(input.arrival, input.departure) < 1) return "invalid_dates";
  if (input.roomCount !== 1 || input.roomIds.length !== 1 || !Number.isSafeInteger(input.guestCount) || input.guestCount < 1
    || !Number.isSafeInteger(input.maxOccupancy) || input.guestCount > input.maxOccupancy) return "invalid_occupancy";
  if (!canReserveStayRooms(input)) return "unavailable";
  if (hasRoomConflict(input)) return "conflict";
  return null;
}
export function validateStayCheckIn(input: Inventory & { reservation: StayReservation; role: Role; businessDate: string }): IndividualStayFailure | null {
  const { reservation } = input;
  if (!canOperateFrontDesk(input.role)) return "forbidden";
  if (reservation.status !== "confirmed") return "invalid_status";
  if (!isCheckInDateAllowed({ ...reservation, businessDate: input.businessDate })) return "invalid_dates";
  if (!reservation.identityReviewed) return "identity_required";
  if (!canReserveStayRooms({ ...reservation, roomStates: input.roomStates })) return "unavailable";
  if (hasRoomConflict({ roomIds: reservation.roomIds, arrival: input.businessDate, departure: reservation.departure, reservations: input.reservations, excludeReservationId: reservation.id, asOf: input.asOf })) return "conflict";
  return null;
}
