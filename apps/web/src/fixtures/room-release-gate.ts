export type RoomReleaseGateInput = {
  occupancy: "vacant" | "occupied" | "blocked";
  housekeeping: "clean" | "dirty" | "inspection" | "in_progress";
  inspectionPassed: boolean;
  maintenance: "clear" | "reported" | "out_of_order";
  inventoryApproved: boolean;
  unresolvedInventoryFindings: number;
  criticalFindings: number;
  doNotDisturb: boolean;
};
export type RoomReleaseGateResult = { releasable: boolean; blockers: string[] };
export function evaluateRoomReleaseGate(input: RoomReleaseGateInput): RoomReleaseGateResult {
  const blockers: string[] = [];
  if (input.occupancy === "occupied") blockers.push("room_occupied");
  if (input.occupancy === "blocked") blockers.push("room_blocked");
  if (input.housekeeping !== "clean") blockers.push("housekeeping_not_clean");
  if (!input.inspectionPassed) blockers.push("inspection_not_passed");
  if (input.maintenance !== "clear") blockers.push("maintenance_not_clear");
  if (!input.inventoryApproved) blockers.push("physical_inventory_not_approved");
  if (input.unresolvedInventoryFindings > 0) blockers.push("inventory_findings_unresolved");
  if (input.criticalFindings > 0) blockers.push("critical_inventory_findings");
  if (input.doNotDisturb) blockers.push("do_not_disturb_active");
  return { releasable: blockers.length === 0, blockers };
}
