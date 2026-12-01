import { describe, expect, it } from "vitest";
import { evaluateRoomReleaseGate } from "@/fixtures/room-release-gate";

const ready = { occupancy: "vacant" as const, housekeeping: "clean" as const, inspectionPassed: true, maintenance: "clear" as const, inventoryApproved: true, unresolvedInventoryFindings: 0, criticalFindings: 0, doNotDisturb: false };
describe("room release readiness gate", () => {
  it("allows release only when every independent readiness dimension passes", () => {
    expect(evaluateRoomReleaseGate(ready)).toEqual({ releasable: true, blockers: [] });
  });
  it("blocks occupied, blocked, dirty, uninspected and maintenance-affected rooms", () => {
    const result = evaluateRoomReleaseGate({ ...ready, occupancy: "occupied", housekeeping: "dirty", inspectionPassed: false, maintenance: "reported" });
    expect(result.releasable).toBe(false);
    expect(result.blockers).toEqual(["room_occupied", "housekeeping_not_clean", "inspection_not_passed", "maintenance_not_clear"]);
  });
  it("blocks unapproved inventory rounds, unresolved findings, critical findings and DND", () => {
    const result = evaluateRoomReleaseGate({ ...ready, inventoryApproved: false, unresolvedInventoryFindings: 1, criticalFindings: 1, doNotDisturb: true });
    expect(result.blockers).toEqual(["physical_inventory_not_approved", "inventory_findings_unresolved", "critical_inventory_findings", "do_not_disturb_active"]);
  });
});
