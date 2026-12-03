/**
 * Reservation and in-house stay service boundary.
 *
 * The current implementation delegates to deterministic preview rules. Keeping
 * route consumers on this boundary allows the fixture-backed implementation to
 * be replaced by API-backed operations without changing page components.
 */
export {
  SAMPLE_TODAY,
  RESERVATION_TRANSITIONS,
  applyRoomReleaseReadinessToStayRoomStates,
  canTransitionReservation,
  canCheckInStayRooms,
  canReserveStayRooms,
  isCheckInDateAllowed,
  isNoShowDateAllowed,
  isStayDateAmendmentNoop,
  canCheckOutStayRooms,
  canMoveStayRoom,
  buildRoomMoveAssignmentHistory,
  createStayOperationsFixture,
  createStayEventId,
  getActiveDoNotDisturbRoomIds,
  findAvailableStayRooms,
  hasRoomConflict,
  isBlockingReservation,
  mapPhysicalUnitsToStayRoomStates,
  planGroupRoomAllocation,
  validatePublicStayRequestAllocation,
} from "@/fixtures/stay-operations";

export type {
  BookingSource,
  GroupRoomAllocationResult,
  PayerKind,
  PaymentState,
  PublicStayAllocationResult,
  ReservationRateSnapshot,
  RoomAssignmentPeriod,
  ReservationStatus,
  StayEvent,
  StayReservation,
  StayRoomState,
} from "@/fixtures/stay-operations";
