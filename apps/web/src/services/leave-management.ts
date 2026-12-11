/** Frontend boundary for leave request previews; policy, balances and approvals remain backend-owned. */
export {
  buildLeaveRequestPreview,
  canTransitionLeaveRequest,
  countLeaveCalendarDays,
  getAllowedLeaveRequestTransitions,
  hasLeaveRequestOverlap,
  getVisibleLeaveRequests,
  getLeaveShiftConflicts,
  getLeaveAttendanceConflicts,
  transitionLeaveRequestWithAudit,
  canIndependentlyReviewLeave,
  updateLeaveTypeWithAudit,
} from "@/fixtures/leave-management";
export type {
  LeavePayTreatment,
  LeaveRequestPreview,
  LeaveRequestStatus,
  LeaveRequestValidationError,
  LeaveRequestActorError,
  LeaveRequestAuditEvent,
  LeaveRequestTransitionError,
  LeaveTypePreview,
  LeaveTypeAuditEvent,
  LeaveTypeAuditChange,
  LeaveTypeUpdateError,
} from "@/fixtures/leave-management";
export type { LeaveShiftConflictPreview } from "@/fixtures/leave-management";
export type { LeaveAttendanceConflictPreview } from "@/fixtures/leave-management";
