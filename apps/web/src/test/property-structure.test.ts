import { describe, expect, it } from "vitest";

import { createPropertyStructureFixture } from "@/fixtures/property-structure";

describe("property accommodation structure", () => {
  it("supports building, floor, block and wing structures", () => {
    const { buildings } = createPropertyStructureFixture();
    expect(buildings.some((item) => item.floors.includes(0))).toBe(true);
    expect(buildings.some((item) => item.blocks.length > 0 && item.wings.length > 0)).toBe(true);
  });
  it("distinguishes accommodation categories from physical sellable units", () => {
    const { categories, units } = createPropertyStructureFixture();
    expect(categories.length).toBeGreaterThan(units.length / 2);
    expect(units.every((unit) => categories.some((category) => category.id === unit.categoryId))).toBe(true);
  });
  it("supports hotel rooms and non-room accommodation types", () => {
    const { categories } = createPropertyStructureFixture();
    expect(categories.some((item) => item.kind === "room")).toBe(true);
    expect(categories.some((item) => item.kind === "apartment")).toBe(true);
    expect(categories.some((item) => item.kind === "chalet")).toBe(true);
  });
  it("keeps occupancy, housekeeping, maintenance and inventory as separate dimensions", () => {
    const { units } = createPropertyStructureFixture();
    const unit = units[0]!;
    expect(unit).toHaveProperty("occupancy");
    expect(unit).toHaveProperty("housekeeping");
    expect(unit).toHaveProperty("maintenance");
    expect(unit).toHaveProperty("inventory");
  });
});
