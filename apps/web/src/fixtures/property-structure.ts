import { sampleBuildings, samplePropertyProfile, sampleRoomTypes, sampleRooms } from "@/fixtures/property-catalog";

export type AccommodationKind = "room" | "apartment" | "chalet" | "villa" | "guesthouseRoom" | "bed" | "other";
export type OccupancyState = "vacant" | "reserved" | "occupied";
export type HousekeepingState = "clean" | "dirty" | "inspection" | "inProgress" | "notApplicable";
export type MaintenanceState = "clear" | "reported" | "outOfOrder" | "notApplicable";
export type InventoryState = "active" | "outOfService" | "outOfOrder";
export interface BuildingRecord {
  id: string; code: string; name: { ar: string; en: string }; floors: number[];
  blocks: string[]; wings: string[];
}
export interface AccommodationCategory {
  id: string; code: string; name: { ar: string; en: string }; kind: AccommodationKind;
  baseCapacity: number; maxCapacity: number; bedConfiguration: string;
  amenities: string[]; accessibilityFeatures: string[];
}
export interface PhysicalUnit {
  id: string; code: string; kind: AccommodationKind; buildingId?: string;
  block?: string; wing?: string; floor?: number; categoryId: string;
  capacity: number; bedCount: number; bedConfiguration: string;
  amenities: string[]; accessibilityFeatures: string[];
  occupancy: OccupancyState; housekeeping: HousekeepingState;
  maintenance: MaintenanceState; inventory: InventoryState;
}
export function createPropertyStructureFixture() {
  const buildings: BuildingRecord[] = sampleBuildings.map((item) => ({
    id: item.id, code: item.id, name: item.name, floors: [...item.floors],
    blocks: item.id === "BLD-A" ? ["Main"] : ["Annex"], wings: item.id === "BLD-A" ? ["East", "West"] : ["North"],
  }));
  const categories: AccommodationCategory[] = sampleRoomTypes.map((item) => ({
    id: item.id, code: item.id, name: item.name, kind: "room",
    baseCapacity: item.baseOccupancy, maxCapacity: item.maxOccupancy,
    bedConfiguration: item.beds.en, amenities: [...item.amenities], accessibilityFeatures: [],
  }));
  categories.push(
    { id: "CAT-APT-01", code: "CAT-APT-01", name: { ar: "شقة فندقية بغرفة نوم", en: "One-bedroom serviced apartment" }, kind: "apartment", baseCapacity: 2, maxCapacity: 4, bedConfiguration: "1 queen bed + sofa bed", amenities: ["Wi-Fi", "Kitchenette", "Living area"], accessibilityFeatures: [] },
    { id: "CAT-CHT-01", code: "CAT-CHT-01", name: { ar: "شاليه عائلي", en: "Family chalet" }, kind: "chalet", baseCapacity: 4, maxCapacity: 6, bedConfiguration: "2 bedrooms", amenities: ["Wi-Fi", "Kitchen", "Terrace"], accessibilityFeatures: [] },
  );
  const units: PhysicalUnit[] = sampleRooms.map((item) => {
    const category = categories.find((type) => type.id === item.roomTypeId)!;
    return {
      id: item.id, code: item.id, kind: "room", buildingId: item.buildingId,
      floor: item.floor, categoryId: item.roomTypeId, capacity: item.maxOccupancy,
      bedCount: category.bedConfiguration.toLowerCase().includes("2 ") ? 2 : 1,
      bedConfiguration: category.bedConfiguration, amenities: [...category.amenities], accessibilityFeatures: [],
      occupancy: item.occupancy === "blocked" ? "vacant" : item.occupancy,
      housekeeping: item.housekeeping === "in_progress" ? "inProgress" : item.housekeeping,
      maintenance: item.maintenance === "out_of_order" ? "outOfOrder" : item.maintenance,
      inventory: item.occupancy === "blocked" ? "outOfOrder" : "active",
    };
  });
  return { profile: { ...samplePropertyProfile }, buildings, categories, units };
}
