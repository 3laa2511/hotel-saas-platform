import { describe, expect, it } from "vitest";

import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { getReportsSnapshot } from "@/services/reports";

describe("reports service boundary", () => {
  it("returns one property-scoped snapshot for the pilot property", async () => {
    const snapshot = await getReportsSnapshot({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      fromDate: "2026-11-30",
      toDate: "2026-12-03",
    });
    expect(snapshot).not.toBeNull();
    expect(snapshot?.operations.totalRooms).toBeGreaterThan(0);
    expect(snapshot?.movement.validRange).toBe(true);
  });

  it("does not return pilot sample reports for another property", async () => {
    await expect(getReportsSnapshot({
      propertyId: "property-secondary",
      fromDate: "2026-11-30",
      toDate: "2026-12-03",
    })).resolves.toBeNull();
  });
});
