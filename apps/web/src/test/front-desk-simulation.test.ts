import { describe, expect, it } from "vitest";

import { canPrepareCheckIn, getFrontDeskQueue, getReadySampleRooms, isSampleRoomReady } from "@/fixtures/front-desk-simulation";
import { createStayOperationsFixture } from "@/fixtures/stay-operations";
import { sampleRooms } from "@/fixtures/property-catalog";

describe("front desk preview rules", () => {
  it("projects arrivals, in-house guests and departures from the shared reservation lifecycle", () => {
    const { reservations } = createStayOperationsFixture();
    expect(getFrontDeskQueue(reservations, "arrivals", "2026-12-01").map((item) => item.id)).toEqual(["RSV-26001"]);
    const expiredArrival = { ...reservations[0]!, id: "RSV-EXPIRED", arrival: "2026-11-28", departure: "2026-11-30" };
    const futureArrival = { ...reservations[0]!, id: "RSV-FUTURE", arrival: "2026-12-02", departure: "2026-12-04" };
    expect(getFrontDeskQueue([...reservations, expiredArrival, futureArrival], "arrivals", "2026-12-01").map((item) => item.id)).toEqual(["RSV-26001"]);
    expect(getFrontDeskQueue(reservations, "in_house", "2026-12-01").map((item) => item.id)).toEqual(["RSV-26003"]);
    expect(getFrontDeskQueue(reservations, "departures", "2026-12-01")).toEqual([]);
    const extended = reservations.map((item) => item.id === "RSV-26003" ? { ...item, departure: "2026-12-01" } : item);
    expect(getFrontDeskQueue(extended, "departures", "2026-12-01").map((item) => item.id)).toEqual(["RSV-26003"]);
  });
  it("requires all three independent room states to be ready", () => {
    expect(isSampleRoomReady({ occupancy: "vacant", housekeeping: "clean", maintenance: "clear", id: "x" })).toBe(true);
    expect(isSampleRoomReady({ occupancy: "occupied", housekeeping: "clean", maintenance: "clear", id: "x" })).toBe(false);
    expect(isSampleRoomReady({ occupancy: "vacant", housekeeping: "dirty", maintenance: "clear", id: "x" })).toBe(false);
    expect(isSampleRoomReady({ occupancy: "vacant", housekeeping: "clean", maintenance: "reported", id: "x" })).toBe(false);
  });

  it("only lists sample rooms that are vacant, clean and maintenance-clear", () => {
    const rooms = getReadySampleRooms(sampleRooms);
    expect(rooms.map((room) => room.id)).toEqual(["0101", "A001"]);
  });

  it("requires room readiness and identity review before preparing a check-in preview", () => {
    expect(canPrepareCheckIn({ reservationConfirmed: true, roomReady: false, identityReviewed: true })).toBe(false);
    expect(canPrepareCheckIn({ reservationConfirmed: true, roomReady: true, identityReviewed: false })).toBe(false);
    expect(canPrepareCheckIn({ reservationConfirmed: false, roomReady: true, identityReviewed: true })).toBe(false);
    expect(canPrepareCheckIn({ reservationConfirmed: true, roomReady: true, identityReviewed: true })).toBe(true);
  });
});
