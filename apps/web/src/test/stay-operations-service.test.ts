import { describe, expect, it } from "vitest";

import {
  canTransitionReservation,
  findAvailableStayRooms,
  hasRoomConflict,
  isBlockingReservation,
  type StayReservation,
  type StayRoomState,
} from "@/services/stay-operations";

describe("stay operations service boundary", () => {
  it("exposes the reservation transition policy through the service layer", () => {
    expect(canTransitionReservation("confirmed", "checkedIn")).toBe(true);
    expect(canTransitionReservation("cancelled", "checkedIn")).toBe(false);
    expect(isBlockingReservation("checkedIn")).toBe(true);
    expect(isBlockingReservation("checkedOut")).toBe(false);
  });

  it("keeps availability and conflict checks property inventory aware", () => {
    const rooms: StayRoomState[] = [
      { id: "ROOM-READY", roomTypeId: "TYPE-A", capacity: 2, occupancy: "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active" },
      { id: "ROOM-BLOCKED", roomTypeId: "TYPE-A", capacity: 2, occupancy: "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active", releaseBlocked: true, releaseBlockers: ["maintenance"] },
    ];
    const reservations: StayReservation[] = [];
    expect(findAvailableStayRooms({ roomTypeId: "TYPE-A", arrival: "2026-12-01", departure: "2026-12-02", count: 2, reservations, roomStates: rooms }).map((room) => room.id)).toEqual(["ROOM-READY"]);
    expect(hasRoomConflict({ roomIds: ["ROOM-READY"], arrival: "2026-12-01", departure: "2026-12-02", reservations })).toBe(false);
    expect(hasRoomConflict({ roomIds: ["ROOM-READY"], arrival: "2026-12-01", departure: "2026-12-02", reservations: [{ id: "RSV-1", roomIds: ["ROOM-READY"], arrival: "2026-12-01", departure: "2026-12-02", status: "confirmed" } as StayReservation] })).toBe(true);
  });
});
