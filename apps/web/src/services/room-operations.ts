/**
 * Application boundary for room availability and readiness in stay workflows.
 * Fixture-backed until the room inventory and operations APIs are available.
 */
export {
  applyRoomReleaseReadinessToStayRoomStates,
  findAvailableStayRooms,
  mapPhysicalUnitsToStayRoomStates,
  type StayRoomState,
  type StayReservation,
} from "@/fixtures/stay-operations";
export { hasOperationalPreview } from "@/fixtures/properties";

export { evaluateSampleRoomReadiness } from "@/fixtures/room-release-gate";
