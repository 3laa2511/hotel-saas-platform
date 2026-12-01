/**
 * Property staff directory service boundary.
 *
 * Assignment candidates remain derived from the preview employee/account registry.
 * Replace this adapter with authenticated, property-scoped staff/work APIs later.
 */
export {
  STAFF_DEPARTMENTS,
  canTransitionStaffTask,
  getActivePropertyStaff,
  getAssignablePropertyStaff,
  isStaffEligibleForWorkAssignment,
  resolvePropertyEmployeeId,
  validateStaffTaskAssignment,
} from "@/fixtures/staff-work";
export type {
  PropertyStaffMember,
  StaffDepartmentId,
  StaffTaskPriority,
  StaffTaskStatus,
  StaffWorkTask,
} from "@/fixtures/staff-work";
