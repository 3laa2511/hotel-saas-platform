import { describe, expect, it } from "vitest";
import { validateIndividualStay, validateStayCheckIn, type IndividualStayInput } from "@/services/individual-stay-preview";
import type { StayReservation } from "@/services/stay-operations";
const now = "2026-12-10T10:00:00.000Z";
const input: IndividualStayInput = { role: "frontDesk", businessDate: "2026-12-10", arrival: "2026-12-10", departure: "2026-12-12", guestName: "Sample Guest", phone: "sample contact", payerKind: "guest", payerName: "", roomTypeId: "STD", roomIds: ["101"], roomCount: 1, guestCount: 2, maxOccupancy: 2, reservations: [], roomStates: [{ id: "101", roomTypeId: "STD", capacity: 2, occupancy: "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active" }], asOf: now };
const reservation: StayReservation = { id: "RSV-1", guestName: "Sample Guest", phone: "sample contact", guestCount: 2, adults: 2, children: 0, roomTypeId: "STD", roomIds: ["101"], arrival: "2026-12-10", departure: "2026-12-12", source: "direct", status: "confirmed", payerKind: "guest", payerName: "Sample Guest", paymentState: "unpaid", folioBalance: 0, identityReviewed: true, events: [] };
describe("individual stay revalidation", () => {
  it("allows a valid guest-paid single-room booking without a redundant payer name", () => { expect(validateIndividualStay(input)).toBeNull(); });
  it("rejects missing contact and external payer details even after a previous search", () => {
    expect(validateIndividualStay({ ...input, phone: " " })).toBe("missing_details");
    expect(validateIndividualStay({ ...input, payerKind: "company" })).toBe("missing_details");
  });
  it("rejects invalid dates, capacity and multiple rooms", () => {
    expect(validateIndividualStay({ ...input, departure: input.arrival })).toBe("invalid_dates");
    expect(validateIndividualStay({ ...input, arrival: "2026-12-09" })).toBe("invalid_dates");
    expect(validateIndividualStay({ ...input, guestCount: 3 })).toBe("invalid_occupancy");
    expect(validateIndividualStay({ ...input, roomCount: 2, roomIds: ["101", "102"] })).toBe("invalid_occupancy");
  });
  it("rechecks current readiness and booking conflicts", () => {
    expect(validateIndividualStay({ ...input, roomStates: [{ ...input.roomStates[0]!, releaseBlocked: true }] })).toBe("unavailable");
    expect(validateIndividualStay({ ...input, reservations: [reservation] })).toBe("conflict");
  });
  it("allows check-in for the current reservation but rejects a different conflicting reservation", () => {
    const args = { ...input, reservation, reservations: [reservation] };
    expect(validateStayCheckIn(args)).toBeNull();
    expect(validateStayCheckIn({ ...args, reservations: [reservation, { ...reservation, id: "RSV-2" }] })).toBe("conflict");
    expect(validateStayCheckIn({ ...args, reservations: [reservation, { ...reservation, id: "RSV-2", status: "hold", holdExpiresAt: "2026-12-09T10:00:00Z" }] })).toBeNull();
  });
  it("blocks unauthorized, unverified or out-of-window arrivals", () => {
    expect(validateIndividualStay({ ...input, role: "guest" })).toBe("forbidden");
    const args = { ...input, reservation };
    expect(validateStayCheckIn({ ...args, role: "revenueManager" })).toBe("forbidden");
    expect(validateStayCheckIn({ ...args, reservation: { ...reservation, identityReviewed: false } })).toBe("identity_required");
    expect(validateStayCheckIn({ ...args, businessDate: "2026-12-12" })).toBe("invalid_dates");
  });
});
