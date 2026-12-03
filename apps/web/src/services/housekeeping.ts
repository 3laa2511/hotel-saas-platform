/**
 * Housekeeping domain service boundary.
 *
 * Fixture-backed for the frontend preview. Replace these exports with API-backed
 * implementations without making route components depend on fixture modules.
 */
export {
  canCompleteHousekeepingTask,
  canEmployeePerformHousekeepingAction,
  canEditHousekeepingChecklist,
  buildDepartureCleaningTasks,
  canTransitionHousekeeping,
  createHousekeepingFixture,
  getHousekeepingStateForTaskStatus,
  getRoomHousekeepingStateFromTasks,
  getOpenHousekeepingDefectCount,
  isHousekeepingDefectResolved,
  filterHousekeepingTasksForEmployee,
  HOUSEKEEPING_TRANSITIONS,
} from "@/fixtures/housekeeping-operations";
export type {
  HousekeepingDefect,
  HousekeepingEvent,
  HousekeepingPriority,
  HousekeepingStatus,
  HousekeepingTask,
  HousekeepingTaskType,
  HousekeepingChecklistItem,
} from "@/fixtures/housekeeping-operations";
