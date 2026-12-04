/**
 * Maintenance domain service boundary.
 *
 * Fixture-backed for the frontend preview. Keep cross-module defect conversion
 * here so housekeeping screens do not depend on maintenance fixture internals.
 */
export {
  canCloseWorkOrder,
  canAssignWorkOrder,
  canSubmitWorkOrderForReview,
  filterWorkOrdersForTechnician,
  canTransitionWork,
  createMaintenanceFixture,
  createMaintenanceWorkOrderFromHousekeepingDefect,
  maintenanceCost,
  getRoomMaintenanceStateAfterWorkOrderChange,
  WORK_TRANSITIONS,
} from "@/fixtures/maintenance-operations";
export type {
  AssetStatus,
  MaintenanceAsset,
  PreventivePlan,
  WorkOrder,
  WorkPriority,
  WorkStatus,
  MaintenanceEvent,
} from "@/fixtures/maintenance-operations";
