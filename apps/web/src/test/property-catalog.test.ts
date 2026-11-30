import { describe, expect, it } from "vitest";

import { sampleBuildings, sampleRoomTypes, sampleRooms } from "@/fixtures/property-catalog";

describe("illustrative property catalogue integrity", () => {
  it("uses unique building, room type and room identifiers", () => {
    expect(new Set(sampleBuildings.map((item) => item.id)).size).toBe(sampleBuildings.length);
    expect(new Set(sampleRoomTypes.map((item) => item.id)).size).toBe(sampleRoomTypes.length);
    expect(new Set(sampleRooms.map((item) => item.id)).size).toBe(sampleRooms.length);
  });

  it("references an existing building, floor and room type for every room", () => {
    for (const room of sampleRooms) {
      const building = sampleBuildings.find((item) => item.id === room.buildingId);
      expect(building).toBeDefined();
      expect(building?.floors).toContain(room.floor);
      expect(sampleRoomTypes.some((item) => item.id === room.roomTypeId)).toBe(true);
    }
  });

  it("keeps room type and room occupancy capacities valid", () => {
    for (const type of sampleRoomTypes) {
      expect(type.baseOccupancy).toBeGreaterThan(0);
      expect(type.maxOccupancy).toBeGreaterThanOrEqual(type.baseOccupancy);
    }
    for (const room of sampleRooms) {
      expect(room.maxOccupancy).toBeGreaterThan(0);
    }
  });

  it("models occupancy, housekeeping and maintenance as separate dimensions", () => {
    expect(new Set(sampleRooms.map((room) => room.occupancy))).toEqual(new Set(["vacant", "occupied", "blocked"]));
    expect(new Set(sampleRooms.map((room) => room.housekeeping))).toEqual(new Set(["clean", "dirty", "inspection", "in_progress"]));
    expect(new Set(sampleRooms.map((room) => room.maintenance))).toEqual(new Set(["clear", "reported", "out_of_order"]));
  });
});
