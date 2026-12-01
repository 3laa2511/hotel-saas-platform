import { describe, expect, it } from "vitest";
import { buildPublicBookingConversion } from "@/fixtures/booking-request-conversion";
import { createStayOperationsFixture } from "@/fixtures/stay-operations";
import type { PublicBookingRequest } from "@/providers/booking-request-preview-provider";

function request(overrides: Partial<PublicBookingRequest> = {}): PublicBookingRequest {
  return {
    id: "WEB-ABC", createdAt: "2026-12-01T10:00:00.000Z", status: "ready", kind: "stay",
    guestName: "Guest One", email: "guest@example.com", phone: "01000000000", destination: "Pilot Hotel",
    propertyId: "demo-pilot-property", arrival: "2026-12-04", departure: "2026-12-06",
    rooms: [{ roomTypeId: "RT-STD-K", roomName: "Standard", adults: 2, children: 0, childAges: [] }],
    paymentPreference: "pay_at_property", specialRequests: "",
    ...overrides,
  };
}
const setup = () => {
  const { reservations, roomStates } = createStayOperationsFixture();
  return { reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] };
};

describe("public booking request conversion", () => {
  it("creates a website inquiry and a blank property-currency folio without posting charges or payments", () => {
    const state = setup();
    const result = buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, now: "2026-12-01T12:00:00.000Z" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reservation.status).toBe("inquiry");
    expect(result.reservation.source).toBe("website");
    expect(result.reservation.sourceRequestId).toBe("WEB-ABC");
    expect(result.reservation.roomIds).toEqual(["0101"]);
    expect(result.reservation.folioId).toBe(result.folio.id);
    expect(result.folio.propertyId).toBe("demo-pilot-property");
    expect(result.folio.currency).toBe("EGP");
    expect(result.folio.charges).toEqual([]);
    expect(result.folio.payments).toEqual([]);
  });
  it("requires ready state and exact property ownership", () => {
    const state = setup();
    expect(buildPublicBookingConversion({ request: request({ status: "reviewing" }), propertyId: "demo-pilot-property", currency: "EGP", ...state }).ok).toBe(false);
    expect(buildPublicBookingConversion({ request: request({ propertyId: "another-property" }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "wrong_property" });
  });
  it("rejects duplicate conversion, multi-room requests and missing currency", () => {
    const state = setup();
    const linked = [{ ...state.reservations[0]!, sourceRequestId: "WEB-ABC" }];
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "EGP", ...state, reservations: linked })).toEqual({ ok: false, reason: "already_converted" });
    expect(buildPublicBookingConversion({ request: request({ rooms: [request().rooms![0]!, request().rooms![0]!] }), propertyId: "demo-pilot-property", currency: "EGP", ...state })).toEqual({ ok: false, reason: "multi_room" });
    expect(buildPublicBookingConversion({ request: request(), propertyId: "demo-pilot-property", currency: "", ...state })).toEqual({ ok: false, reason: "missing_currency" });
  });
  it("does not record payment merely because the guest selected a payment preference", () => {
    const state = setup();
    const result = buildPublicBookingConversion({ request: request({ paymentPreference: "instapay" }), propertyId: "demo-pilot-property", currency: "EGP", ...state });
    expect(result.ok && result.folio.payments).toEqual([]);
    expect(result.ok && result.reservation.paymentState).toBe("unpaid");
  });
});
