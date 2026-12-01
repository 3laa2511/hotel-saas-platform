/**
 * Guest request lifecycle service boundary.
 * Implementations remain fixture-backed until the API phase.
 */
export {
  canCompleteGuestService,
  canDeclineGuestService,
  canEscalateGuestService,
  canGuestCancelGuestService,
  canTransitionGuestService,
  createGuestServiceFixture,
  getGuestServiceFolioLinkState,
  getSampleGuestStayContext,
  guestServiceSlaState,
  GUEST_SERVICE_ASSIGNEES,
  GUEST_SERVICE_CATALOG,
  GUEST_SERVICE_TEAM,
} from "@/fixtures/guest-services";
export type {
  GuestServiceDepartment,
  GuestServiceEvent,
  GuestServiceFolioLinkState,
  GuestServiceRequest,
  GuestServiceStatus,
  GuestStayContext,
} from "@/fixtures/guest-services";
