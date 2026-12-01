import type { RoomMaintenance, RoomOccupancy, RoomHousekeeping } from "@/fixtures/property-catalog";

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
