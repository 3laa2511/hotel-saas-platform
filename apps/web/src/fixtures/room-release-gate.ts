import { roomVerificationGate, type VerificationRound } from "@/fixtures/physical-inventory";
import type { HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder } from "@/fixtures/maintenance-operations";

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

export interface SampleRoomReadinessInput {
  room: { id: string; occupancy: RoomReleaseGateInput["occupancy"]; housekeeping: RoomReleaseGateInput["housekeeping"]; maintenance: RoomReleaseGateInput["maintenance"]; inventory?: "active" | "outOfService" | "outOfOrder" };
  verificationRound: VerificationRound;
  housekeepingTasks: readonly HousekeepingTask[];
  maintenanceOrders: readonly WorkOrder[];
  doNotDisturbRoomIds?: readonly string[];
}

/** Shared pilot-preview readiness calculation used by room inventory, booking and front desk. */
export function evaluateSampleRoomReadiness(input: SampleRoomReadinessInput): RoomReleaseGateResult {
  const { room, verificationRound, housekeepingTasks, maintenanceOrders } = input;
  const roomTasks = housekeepingTasks.filter((task) => task.roomId === room.id);
  const allTasksPassed = roomTasks.length > 0 && roomTasks.every((task) => task.status === "passed");
  const housekeeping = roomTasks.some((task) => task.status === "recleanRequired") ? "dirty"
    : roomTasks.some((task) => ["completed", "awaitingInspection"].includes(task.status)) ? "inspection"
    : roomTasks.some((task) => ["queued", "assigned", "inProgress", "deferred", "serviceRefused"].includes(task.status)) ? "in_progress"
    : allTasksPassed ? "clean"
    : room.housekeeping;
  const normalizedRoomId = room.id.trim().toLocaleLowerCase();
  const activeWorkOrder = maintenanceOrders.some((order) => {
    const samePhysicalUnit = order.unitId
      ? order.unitId === room.id
      : order.location.trim().toLocaleLowerCase() === normalizedRoomId;
    return samePhysicalUnit && !["closed", "cancelled"].includes(order.status);
  });
  const maintenance = room.maintenance !== "clear" ? room.maintenance : activeWorkOrder ? "reported" : "clear";
  const inVerificationRound = verificationRound.rooms.includes(room.id);
  const verification = inVerificationRound ? roomVerificationGate(verificationRound, room.id) : undefined;
  // Only A001 has an explicitly approved baseline inventory in the sample fixture.
  // Other rooms must belong to a reviewed round; being absent from a round is not approval.
  const baselineVerifiedRoomIds = new Set(["A001"]);
  const approvedRound = ["approved", "conditionally_accepted"].includes(verificationRound.status);
  const inventoryApproved = baselineVerifiedRoomIds.has(room.id) || (inVerificationRound && approvedRound && verification?.verified === true);
  const result = evaluateRoomReleaseGate({
    occupancy: room.occupancy,
    housekeeping,
    inspectionPassed: allTasksPassed,
    maintenance,
    inventoryApproved,
    unresolvedInventoryFindings: verification?.unresolved ? 1 : 0,
    criticalFindings: verification?.critical ? 1 : 0,
    doNotDisturb: input.doNotDisturbRoomIds?.includes(room.id) ?? false,
  });
  if (room.inventory && room.inventory !== "active") result.blockers.push("inventory_not_active");
  return { releasable: result.blockers.length === 0, blockers: result.blockers };
}
