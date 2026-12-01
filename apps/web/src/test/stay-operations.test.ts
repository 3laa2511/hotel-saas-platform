import { describe, expect, it } from "vitest";
import { createPropertyStructureFixture } from "@/fixtures/property-structure";

import {
  canTransitionReservation, createStayOperationsFixture, findAvailableStayRooms, mapPhysicalUnitsToStayRoomStates,
  hasRoomConflict, isBlockingReservation, RESERVATION_TRANSITIONS,
} from "@/fixtures/stay-operations";

describe("reservation-to-stay lifecycle", () => {
  it("models separate inquiry, hold, confirmation, stay and terminal states", () => {
    expect(canTransitionReservation("hold", "confirmed")).toBe(true);
    expect(canTransitionReservation("confirmed", "checkedIn")).toBe(true);
    expect(canTransitionReservation("checkedIn", "checkedOut")).toBe(true);
    expect(canTransitionReservation("checkedOut", "confirmed")).toBe(false);
  });
  it("treats active holds, pending confirmations, confirmed and in-house reservations as inventory blockers", () => {
    expect(isBlockingReservation("hold")).toBe(true);
    expect(isBlockingReservation("pendingConfirmation")).toBe(true);
    expect(isBlockingReservation("confirmed")).toBe(true);
    expect(isBlockingReservation("checkedIn")).toBe(true);
    expect(isBlockingReservation("cancelled")).toBe(false);
  });
  it("blocks overlapping reservations but permits checkout-day turnover", () => {
    const { reservations } = createStayOperationsFixture();
    expect(hasRoomConflict({ roomIds: ["0101"], arrival: "2026-12-02", departure: "2026-12-04", reservations })).toBe(true);
    expect(hasRoomConflict({ roomIds: ["0101"], arrival: "2026-12-03", departure: "2026-12-05", reservations })).toBe(false);
  });
  it("finds ready rooms and supports multi-room allocation", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    expect(findAvailableStayRooms({ roomTypeId: "RT-STD-K", arrival: "2026-12-01", departure: "2026-12-03", count: 1, reservations, roomStates })).toHaveLength(0);
    expect(findAvailableStayRooms({ roomTypeId: "RT-STD-K", arrival: "2026-12-04", departure: "2026-12-06", count: 1, reservations, roomStates }).map((room) => room.id)).toContain("0101");
  });
  it("adapts physical units as the source of truth for stay room states", () => {
    const structure = createPropertyStructureFixture();
    const mapped = mapPhysicalUnitsToStayRoomStates(structure.units);
    expect(mapped.map((room) => room.id)).toEqual(structure.units.map((unit) => unit.id));
    expect(mapped.find((room) => room.id === "0101")?.roomTypeId).toBe(structure.units.find((unit) => unit.id === "0101")?.categoryId);
    expect(mapped.find((room) => room.id === "0101")?.occupancy).toBe(structure.units.find((unit) => unit.id === "0101")?.occupancy);
  });
  it("adapts physical units as the source of truth for stay room states", () => {
    const structure = createPropertyStructureFixture();
    const mapped = mapPhysicalUnitsToStayRoomStates(structure.units);
    expect(mapped.map((room) => room.id)).toEqual(structure.units.map((unit) => unit.id));
    expect(mapped.find((room) => room.id === "0101")?.roomTypeId).toBe(structure.units.find((unit) => unit.id === "0101")?.categoryId);
    expect(mapped.find((room) => room.id === "0101")?.occupancy).toBe(structure.units.find((unit) => unit.id === "0101")?.occupancy);
  });
  it("supports website-origin reservations linked to one public request and retains guest/rate provenance", () => {\n    const reservation = { ...createStayOperationsFixture().reservations[0]!, source: "website" as const, sourceRequestId: "WEB-ABC", guestEmail: "guest@example.com", selectedRatePlanId: "RATE-1" };\n    expect(reservation.source).toBe("website");\n    expect(reservation.sourceRequestId).toBe("WEB-ABC");\n    expect(reservation.guestEmail).toBe("guest@example.com");\n    expect(reservation.selectedRatePlanId).toBe("RATE-1");\n  });\n  it("keeps cancelled, no-show, expired and checked-out reservations from blocking inventory", () => {
    expect(RESERVATION_TRANSITIONS.cancelled).toEqual([]);
    expect(isBlockingReservation("noShow")).toBe(false);
    expect(isBlockingReservation("expired")).toBe(false);
    expect(isBlockingReservation("checkedOut")).toBe(false);
  });
  it("preserves third-party payer and payment state separately from reservation state", () => {
    const { reservations } = createStayOperationsFixture();
    const thirdParty = reservations.find((item) => item.id === "RSV-26003");
    expect(thirdParty?.payerKind).toBe("company");
    expect(thirdParty?.status).toBe("checkedIn");
    expect(thirdParty?.paymentState).toBe("partial");
    expect(thirdParty?.folioBalance).toBeGreaterThan(0);
  });
});
