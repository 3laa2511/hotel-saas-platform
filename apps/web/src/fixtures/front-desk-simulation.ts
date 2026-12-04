import type { RoomMaintenance, RoomOccupancy, RoomHousekeeping } from "@/fixtures/property-catalog";
import { canReserveStayRooms, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";

export type FrontDeskSampleStay = {
  id: string;
  guest: { ar: string; en: string };
  arrival: string;
  departure: string;
  roomId: string | null;
  status: "arrival" | "in_house";
  reservationConfirmed: boolean;
  identityReviewed: boolean;
  folioBalance: number;
  balanceIsIllustrative: true;
};

export type FrontDeskRoomState = {
  id: string;
  occupancy: RoomOccupancy;
  housekeeping: RoomHousekeeping;
  maintenance: RoomMaintenance;
};

export function isSampleRoomReady(room: FrontDeskRoomState): boolean {
  return room.occupancy === "vacant" && room.housekeeping === "clean" && room.maintenance === "clear";
}

export function getReadySampleRooms<T extends FrontDeskRoomState>(rooms: readonly T[]): T[] {
  return rooms.filter(isSampleRoomReady);
}

export function canPrepareCheckIn(input: { reservationConfirmed: boolean; roomReady: boolean; identityReviewed: boolean }): boolean {
  return input.reservationConfirmed && input.roomReady && input.identityReviewed;
}

export type FrontDeskQueue = "arrivals" | "in_house" | "departures";
export function getFrontDeskQueue(reservations: readonly StayReservation[], queue: FrontDeskQueue, today: string): StayReservation[] {
  const rows = reservations.filter((reservation) => {
    if (queue === "arrivals") return reservation.status === "confirmed" && reservation.arrival <= today && reservation.departure > today;
    if (queue === "in_house") return reservation.status === "checkedIn" && reservation.arrival <= today && reservation.departure > today;
    return reservation.status === "checkedIn" && reservation.arrival <= today && reservation.departure <= today;
  });
  return [...rows].sort((a, b) => (queue === "departures" ? a.departure.localeCompare(b.departure) : a.arrival.localeCompare(b.arrival)) || a.id.localeCompare(b.id));
}


export interface FrontDeskCheckInReadiness {
  ready: boolean;
  reservationConfirmed: boolean;
  roomAssigned: boolean;
  identityReviewed: boolean;
  roomsReady: boolean;
  blockers: ("reservation_not_confirmed" | "room_not_assigned" | "identity_not_reviewed" | "rooms_not_ready")[];
}

/** Derives an arrival preflight checklist from the same reservation and room-readiness records used by check-in. */
export function getFrontDeskCheckInReadiness(
  reservation: StayReservation,
  roomStates: readonly StayRoomState[],
): FrontDeskCheckInReadiness {
  const reservationConfirmed = reservation.status === "confirmed";
  const roomAssigned = reservation.roomIds.length > 0;
  const identityReviewed = reservation.identityReviewed;
  const roomsReady = canReserveStayRooms({
    roomIds: reservation.roomIds,
    roomTypeId: reservation.roomTypeId,
    guestCount: reservation.guestCount,
    roomStates,
  });
  const blockers: FrontDeskCheckInReadiness["blockers"] = [];
  if (!reservationConfirmed) blockers.push("reservation_not_confirmed");
  if (!roomAssigned) blockers.push("room_not_assigned");
  if (!identityReviewed) blockers.push("identity_not_reviewed");
  if (!roomsReady) blockers.push("rooms_not_ready");
  return {
    ready: blockers.length === 0,
    reservationConfirmed,
    roomAssigned,
    identityReviewed,
    roomsReady,
    blockers,
  };
}
