/** Guest complaint lifecycle rules and domain types; fixture-backed until the support API is available. */
export {
  canApproveRecovery,
  canCloseComplaint,
  canEscalateComplaint,
  canResolveComplaint,
  canTransitionComplaint,
  createGuestComplaintFixture,
  COMPLAINT_TRANSITIONS,
  type ComplaintEvent,
  type ComplaintSeverity,
  type ComplaintStatus,
  type GuestComplaint,
  type RecoveryAction,
} from "@/fixtures/guest-complaints";
