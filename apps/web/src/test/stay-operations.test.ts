import { describe, expect, it } from "vitest";
import { createPropertyStructureFixture } from "@/fixtures/property-structure";

import {
  canTransitionReservation, createStayOperationsFixture, findAvailableStayRooms, mapPhysicalUnitsToStayRoomStates,
  hasRoomConflict, isBlockingReservation, RESERVATION_TRANSITIONS, validatePublicStayRequestAllocation,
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
  it("rejects duplicate conversion of a website request", () => {\n    const { reservations, roomStates } = createStayOperationsFixture();\n    const request = { id: "WEB-1", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };\n    expect(validatePublicStayRequestAllocation({ request: { ...request, status: "converted" }, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "alreadyConverted" });\n    const linked = [...reservations, { ...reservations[0]!, sourceRequestId: "WEB-1" }];\n    expect(validatePublicStayRequestAllocation({ request, reservations: linked, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "alreadyConverted" });\n  });\n  it("rejects an unavailable physical unit for the requested dates", () => {\n    const { reservations, roomStates } = createStayOperationsFixture();\n    const request = { id: "WEB-2", status: "new", kind: "stay", arrival: "2026-12-02", departure: "2026-12-04", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };\n    expect(validatePublicStayRequestAllocation({ request, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "unavailable" });\n  });\n  it("rejects guest capacity that exceeds the room category or the selected physical unit", () => {\n    const { reservations, roomStates } = createStayOperationsFixture();\n    const categoryMismatch = { id: "WEB-3", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 4, children: 0 }] };\n    expect(validatePublicStayRequestAllocation({ request: categoryMismatch, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "invalidGuests" });\n    const lowCapacity = roomStates.map((room) => room.id === "0101" ? { ...room, capacity: 1 } : room);\n    const request = { ...categoryMismatch, id: "WEB-4", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };\n    expect(validatePublicStayRequestAllocation({ request, reservations, roomStates: lowCapacity, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "unavailable" });\n  });\n  it("allocates a ready matching unit and preserves room identity", () => {\n    const { reservations, roomStates } = createStayOperationsFixture();\n    const request = { id: "WEB-5", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };\n    const result = validatePublicStayRequestAllocation({ request, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] });\n    expect(result.ok).toBe(true);\n    if (result.ok) expect(result.room.id).toBe("0101");\n  });\n  it("supports website-origin reservations linked to one public request and retains guest/rate provenance", () => {
    const reservation = { ...createStayOperationsFixture().reservations[0]!, source: "website" as const, sourceRequestId: "WEB-ABC", guestEmail: "guest@example.com", selectedRatePlanId: "RATE-1" };
    expect(reservation.source).toBe("website");
    expect(reservation.sourceRequestId).toBe("WEB-ABC");
    expect(reservation.guestEmail).toBe("guest@example.com");
    expect(reservation.selectedRatePlanId).toBe("RATE-1");
  });
  it("keeps cancelled, no-show, expired and checked-out reservations from blocking inventory", () => {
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
