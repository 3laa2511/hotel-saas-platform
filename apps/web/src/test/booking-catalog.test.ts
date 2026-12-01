import { describe, expect, it } from "vitest";

import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { getBookingCatalog, listBookableProperties } from "@/services/booking-catalog";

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
    expect(catalog?.units.every((unit) => catalog.roomTypes.some((room) => room.id === unit.categoryId))).toBe(true);\n    expect(catalog?.roomTypes.every((room) => room.sampleCount > 0)).toBe(true);
  });

  it("does not invent inventory for properties without a configured operational catalogue", () => {
    expect(getBookingCatalog("PROP-002")).toBeNull();
  });
});
