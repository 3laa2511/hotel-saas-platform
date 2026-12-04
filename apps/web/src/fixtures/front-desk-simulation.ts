import type { RoomMaintenance, RoomOccupancy, RoomHousekeeping } from "@/fixtures/property-catalog";
import type { StayReservation } from "@/fixtures/stay-operations";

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
    if (queue === "in_house") return reservation.status === "checkedIn";
    return reservation.status === "checkedIn" && reservation.departure <= today;
  });
  return [...rows].sort((a, b) => (queue === "departures" ? a.departure.localeCompare(b.departure) : a.arrival.localeCompare(b.arrival)) || a.id.localeCompare(b.id));
}
