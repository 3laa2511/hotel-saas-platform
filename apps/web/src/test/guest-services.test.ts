import { describe, expect, it } from "vitest";
import { canCompleteGuestService, canDeclineGuestService, canEscalateGuestService, canGuestCancelGuestService, canTransitionGuestService, createGuestServiceFixture, guestServiceSlaState } from "@/fixtures/guest-services";

describe("guest service request workflow", () => {
  it("routes catalog items to their owning operational department", () => {
    const requests = createGuestServiceFixture();
    expect(requests.find((item) => item.id === "GS-26041")?.department).toBe("housekeeping");
    expect(requests.find((item) => item.id === "GS-26045")?.department).toBe("maintenance");
  });
  it("enforces the request lifecycle and prevents terminal-state changes", () => {
    expect(canTransitionGuestService("submitted", "acknowledged")).toBe(true);
    expect(canTransitionGuestService("acknowledged", "inProgress")).toBe(true);
    expect(canTransitionGuestService("inProgress", "completed")).toBe(true);
    expect(canTransitionGuestService("completed", "inProgress")).toBe(false);
    expect(canTransitionGuestService("declined", "completed")).toBe(false);
  });
  it("requires completion evidence and a reason before closing or declining", () => {
    const request = createGuestServiceFixture().find((item) => item.id === "GS-26045")!;
    expect(canCompleteGuestService(request, "short")).toBe(false);
    expect(canCompleteGuestService(request, "Repaired cooling unit")).toBe(true);
    expect(canDeclineGuestService({ ...request, status: "acknowledged" }, "no")).toBe(false);
    expect(canDeclineGuestService({ ...request, status: "acknowledged" }, "Service unavailable today")).toBe(true);
  });
  it("flags SLA due and overdue requests without inventing an SLA duration", () => {
    const [onTrack, overdue] = createGuestServiceFixture();
    expect(guestServiceSlaState(onTrack!)).toBe("unconfigured");
    expect(guestServiceSlaState(overdue!)).toBe("unconfigured");
    expect(canEscalateGuestService(overdue!)).toBe(false);
    const configured = { ...overdue!, slaMinutes: 30 };
    expect(guestServiceSlaState(configured)).toBe("overdue");
    expect(canEscalateGuestService(configured)).toBe(true);
    expect(canEscalateGuestService({ ...configured, escalatedAt: "2026-12-01T00:00:00Z" })).toBe(false);
  });
  it("allows guest cancellation only before work starts", () => {
    expect(canGuestCancelGuestService("submitted")).toBe(true);
    expect(canGuestCancelGuestService("acknowledged")).toBe(true);
    expect(canGuestCancelGuestService("inProgress")).toBe(false);
    expect(canGuestCancelGuestService("completed")).toBe(false);
  });
});
