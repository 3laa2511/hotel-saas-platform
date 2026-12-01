/**
 * Property staff directory service boundary.
 *
 * Assignment candidates remain derived from the preview employee/account registry.
 */
export {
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
