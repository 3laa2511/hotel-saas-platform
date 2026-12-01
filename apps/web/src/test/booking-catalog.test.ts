import { describe, expect, it } from "vitest";

import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { buildBookingCatalog, getBookingCatalog, listBookableProperties } from "@/services/booking-catalog";
import { createPropertyStructureFixture } from "@/fixtures/property-structure";

describe("shared property and booking catalogue", () => {
  it("exposes only active properties with configured sample inventory", () => {
    const properties = listBookableProperties();
    expect(properties.map((property) => property.id)).toEqual([DEMO_PILOT_PROPERTY_ID]);
    expect(properties[0]?.rooms.length).toBeGreaterThan(0);
  });

  it("uses accommodation categories from the same property structure as room operations", () => {
    const catalog = getBookingCatalog(DEMO_PILOT_PROPERTY_ID);
    expect(catalog).not.toBeNull();
    expect(catalog?.roomTypes.map((room) => room.id)).toContain("RT-STD-K");
    expect(catalog?.units.every((unit) => catalog.roomTypes.some((room) => room.id === unit.categoryId))).toBe(true);
    expect(catalog?.units.find((unit) => unit.id === "0101")?.maxOccupancy).toBe(2);
    expect(catalog?.units.find((unit) => unit.id === "0101")?.roomTypeId).toBe("RT-STD-K");
    expect(catalog?.roomTypes.every((room) => room.sampleCount > 0)).toBe(true);
  });

  it("passes newly configured categories and active units through the shared structure adapter", () => {
    const propertyId = "property-preview-2";
    const structure = createPropertyStructureFixture();
    structure.categories.push({
      id: "CAT-NEW", code: "CAT-NEW", name: { ar: "جناح جديد", en: "New Suite" }, kind: "room",
      baseCapacity: 2, maxCapacity: 4, bedConfiguration: "2 beds", amenities: ["Wi-Fi"], accessibilityFeatures: [],
    });
    structure.units.push({
      id: "ROOM-NEW", code: "ROOM-NEW", kind: "room", categoryId: "CAT-NEW", capacity: 4, bedCount: 2,
      bedConfiguration: "2 beds", amenities: ["Wi-Fi"], accessibilityFeatures: [],
      occupancy: "vacant", housekeeping: "clean", maintenance: "clear", inventory: "active",
    });
    const catalog = buildBookingCatalog(propertyId, { propertyId, ...structure, updatedAt: null });
    expect(catalog?.roomTypes.map((room) => room.id)).toContain("CAT-NEW");
    expect(catalog?.units.map((unit) => unit.id)).toContain("ROOM-NEW");
  });

  it("does not invent inventory for properties without a configured operational catalogue", () => {
    expect(getBookingCatalog("PROP-002")).toBeNull();
  });
});
