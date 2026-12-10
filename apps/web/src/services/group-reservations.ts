/**
 * Frontend application boundary for group reservation draft workflows.
 * Implementations remain fixture-backed until the Reservations API is approved.
 */
export { buildGroupReservationDraft, buildGroupBillingPreview, createGroupReservationPreviewId, createUniqueGroupReservationPreviewId, createGroupReservationReviewFingerprint, type GroupBillingPreview, type GroupPayerScope, type GroupReservationDraft } from "@/fixtures/group-reservation";
export { findGuestNameDuplicateCandidates } from "@/fixtures/guest-identity-review";
export { planGroupRoomAllocation, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";
