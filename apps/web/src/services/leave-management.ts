/** Frontend boundary for leave request previews; policy, balances and approvals remain backend-owned. */
export {
  buildLeaveRequestPreview,
  canTransitionLeaveRequest,
  countLeaveCalendarDays,
  getAllowedLeaveRequestTransitions,
  hasLeaveRequestOverlap,
  getVisibleLeaveRequests,
  getLeaveShiftConflicts,
  getLeaveAttendanceConflicts,\n  transitionLeaveRequestWithAudit,
} from "@/fixtures/leave-management";
export type {
  LeavePayTreatment,
  LeaveRequestPreview,
  LeaveRequestStatus,
  LeaveRequestValidationError,\n  LeaveRequestAuditEvent,\n  LeaveRequestTransitionError,
  LeaveTypePreview,
} from "@/fixtures/leave-management";
export type { LeaveShiftConflictPreview } from "@/fixtures/leave-management";
export type { LeaveAttendanceConflictPreview } from "@/fixtures/leave-management";
