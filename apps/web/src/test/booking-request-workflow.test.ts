import { describe, expect, it } from "vitest";
import { canTransitionPublicBookingRequest, createPublicBookingRequestId, listPropertyStayRequests } from "@/fixtures/booking-request-workflow";
import type { PublicBookingRequest } from "@/providers/booking-request-preview-provider";

function request(overrides: Partial<PublicBookingRequest> = {}): PublicBookingRequest {
  return {
    id: "WEB-1", createdAt: "2026-12-01T10:00:00.000Z", status: "new", kind: "stay",
    guestName: "Guest", email: "guest@example.com", phone: "000", destination: "Hotel",
    propertyId: "PROP-1", paymentPreference: "pay_at_property", specialRequests: "",
    ...overrides,
  };
}

describe("property-scoped public booking request workflow", () => {
  it("shows only stay requests explicitly belonging to the active property", () => {
    const requests = [
      request({ id: "WEB-1", propertyId: "PROP-1" }),
      request({ id: "WEB-2", propertyId: "PROP-2" }),
      request({ id: "WEB-3", propertyId: "" }),
      request({ id: "WEB-4", kind: "service", propertyId: "PROP-1" }),
    ];
    expect(listPropertyStayRequests(requests, "PROP-1").map((item) => item.id)).toEqual(["WEB-1"]);
    expect(listPropertyStayRequests(requests, "PROP-2").map((item) => item.id)).toEqual(["WEB-2"]);
    expect(listPropertyStayRequests(requests, "")).toEqual([]);
  });

  it("requires an explicit review-ready step before conversion and makes terminal states immutable", () => {
    expect(canTransitionPublicBookingRequest("new", "reviewing")).toBe(true);
    expect(canTransitionPublicBookingRequest("new", "ready")).toBe(false);
    expect(canTransitionPublicBookingRequest("reviewing", "ready")).toBe(true);
    expect(canTransitionPublicBookingRequest("ready", "converted")).toBe(true);
    expect(canTransitionPublicBookingRequest("converted", "reviewing")).toBe(false);
    expect(canTransitionPublicBookingRequest("declined", "ready")).toBe(false);
  });
});

describe("public booking request identifiers", () => {
  it("generates distinct sortable identifiers for requests created in the same millisecond", () => {
    const timestamp = 1_796_414_400_000;
    const first = createPublicBookingRequestId(timestamp, 1);
    const second = createPublicBookingRequestId(timestamp, 2);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^WEB-[0-9A-Z]+-1$/);
    expect(second).toMatch(/^WEB-[0-9A-Z]+-2$/);
  });

  it("rejects invalid timestamp and sequence inputs", () => {
    expect(() => createPublicBookingRequestId(-1, 1)).toThrow(RangeError);
    expect(() => createPublicBookingRequestId(1, 0)).toThrow(RangeError);
    expect(() => createPublicBookingRequestId(Number.MAX_SAFE_INTEGER + 1, 1)).toThrow(RangeError);
  });
});
