/**
 * Property staff directory service boundary.
 *
 * Assignment candidates remain derived from the preview employee/account registry.
 * Replace this adapter with authenticated, property-scoped staff/work APIs later.
 */
export {
  PROPERTY_STAFF,
  buildPropertyStaffRegistry,
  STAFF_DEPARTMENTS,
  canTransitionStaffTask,
  createStaffWorkFixture,
  getActivePropertyStaff,
  filterStaffWorkTasks,
  getAssignablePropertyStaff,
  isStaffEligibleForWorkAssignment,
  isRoleAssignmentEffectiveOn,
  resolvePropertyEmployeeId,
  validateStaffTaskAssignment,
} from "@/fixtures/staff-work";
export type {
  PropertyStaffMember,
  StaffDepartmentId,
  StaffTaskPriority,
  StaffTaskStatus,
  StaffWorkTask,
  StaffWorkViewFilter,
} from "@/fixtures/staff-work";
