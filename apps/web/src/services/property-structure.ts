/**
 * Accommodation structure service boundary.
 *
 * The current implementation is fixture-backed. Replace this module's
 * implementation with property-scoped API operations when the backend is ready.
 */
export {
  createPropertyStructureFixture,
  type AccommodationCategory,
  type AccommodationKind,
  type BuildingRecord,
  type PhysicalUnit,
  type OccupancyState,
  type HousekeepingState,
  type MaintenanceState,
  type InventoryState,
} from "@/fixtures/property-structure";

export type { RoomOccupancy } from "@/fixtures/property-catalog";
