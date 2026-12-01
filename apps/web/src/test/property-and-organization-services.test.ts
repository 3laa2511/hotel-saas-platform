import { describe, expect, it } from "vitest";

import { createOrganizationFixture, DEPARTMENT_TEMPLATES } from "@/services/organization-structure";
import { createPropertyStructureFixture } from "@/services/property-structure";

describe("property structure service", () => {
  it("provides a coherent property profile, buildings, categories and physical units", () => {
    const structure = createPropertyStructureFixture();
    const buildingIds = new Set(structure.buildings.map((building) => building.id));
    const categoryIds = new Set(structure.categories.map((category) => category.id));

    expect(structure.profile.code).toBeTruthy();
    expect(structure.buildings.length).toBeGreaterThan(0);
    expect(structure.categories.length).toBeGreaterThan(0);
    expect(structure.units.length).toBeGreaterThan(0);
    expect(structure.units.every((unit) => categoryIds.has(unit.categoryId))).toBe(true);
    expect(structure.units.every((unit) => !unit.buildingId || buildingIds.has(unit.buildingId))).toBe(true);
  });
});

describe("organization structure service", () => {
  it("keeps central departments, property teams and shared services linked to known properties", () => {
    const organization = createOrganizationFixture();
    const propertyIds = new Set(organization.properties.map((property) => property.id));
    const templateIds = new Set(DEPARTMENT_TEMPLATES.map((template) => template.id));

    expect(organization.departments.some((department) => department.scope === "central")).toBe(true);
    expect(organization.departments.some((department) => department.scope === "property")).toBe(true);
    expect(organization.departments.every((department) => department.scope === "central" || Boolean(department.propertyId && propertyIds.has(department.propertyId)))).toBe(true);
    expect(organization.departments.every((department) => templateIds.has(department.templateId))).toBe(true);
    expect(organization.services.every((service) => service.eligiblePropertyIds.every((id) => propertyIds.has(id)))).toBe(true);
  });
});
