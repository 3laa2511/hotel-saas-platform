import { describe, expect, it } from "vitest";
import { buildGuestServiceOperationalTask, canCompleteGuestService, canDeclineGuestService, canEscalateGuestService, canGuestCancelGuestService, canTransitionGuestService, createGuestServiceFixture, guestServiceSlaState } from "@/fixtures/guest-services";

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


describe("guest request department routing", () => {
  const request = createGuestServiceFixture().find((item) => item.id === "GS-26045")!;

  it("creates a maintenance work order linked to the exact room and source request", () => {
    const result = buildGuestServiceOperationalTask({
      request, roomId: "unit-a001", roomCode: "A001", createdAt: "2026-12-01T12:00:00Z",
    });
    expect(result).toMatchObject({
      type: "maintenance",
      task: {
        id: "WO-GS-GS-26045", unitId: "unit-a001", location: "A001",
        originGuestServiceRequestId: "GS-26045", reporter: "Guest Services", status: "reported",
      },
    });
  });

  it("creates a housekeeping task for housekeeping-owned requests", () => {
    const housekeepingRequest = { ...request, id: "GS-HK-1", department: "housekeeping" as const, service: "Extra towels" };
    const result = buildGuestServiceOperationalTask({
      request: housekeepingRequest, roomId: "unit-108", roomCode: "108", createdAt: "2026-12-01T12:00:00Z",
    });
    expect(result).toMatchObject({
      type: "housekeeping",
      task: {
        id: "HK-GS-GS-HK-1", roomId: "unit-108",
        originGuestServiceRequestId: "GS-HK-1", type: "stayover", status: "queued",
      },
    });
  });

  it("does not build a task without a resolved property room or for another department", () => {
    expect(buildGuestServiceOperationalTask({
      request, roomId: "", roomCode: "A001", createdAt: "2026-12-01T12:00:00Z",
    })).toBeNull();
    expect(buildGuestServiceOperationalTask({
      request: { ...request, department: "frontOffice" }, roomId: "unit-a001", roomCode: "A001",
      createdAt: "2026-12-01T12:00:00Z",
    })).toBeNull();
  });
});
