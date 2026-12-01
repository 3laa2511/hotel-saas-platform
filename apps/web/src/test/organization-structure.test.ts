import { describe, expect, it } from "vitest";

import { createOrganizationFixture, DEPARTMENT_TEMPLATES } from "@/fixtures/organization-structure";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

describe("company organization structure", () => {
  it("provides separate central and property-level department templates", () => {
    expect(DEPARTMENT_TEMPLATES.some((item) => item.scope === "central")).toBe(true);
    expect(DEPARTMENT_TEMPLATES.some((item) => item.scope === "property")).toBe(true);
  });
  it("keeps central functional oversight separate from property administration", () => {
    const { departments } = createOrganizationFixture();
    const finance = departments.find((item) => item.id === "PILOT-FRONT");
    expect(finance?.administrativeReportsTo).toBe("Property General Manager");
    expect(finance?.functionalReportsTo).toBe("HQ-OPS");
  });
  it("does not assume every property has the same local departments", () => {
    const { departments } = createOrganizationFixture();
    expect(departments.filter((item) => item.propertyId === DEMO_PILOT_PROPERTY_ID).length).not.toBe(departments.filter((item) => item.propertyId === "PROP-003").length);
  });
  it("uses canonical property ids for every local department and shared service", () => {
    const { properties, departments, services } = createOrganizationFixture();
    const propertyIds = new Set(properties.map((item) => item.id));
    expect(departments.filter((item) => item.scope === "property").every((item) => item.propertyId && propertyIds.has(item.propertyId))).toBe(true);
    expect(services.every((item) => item.eligiblePropertyIds.every((id) => propertyIds.has(id)))).toBe(true);
  });
  it("keeps shared service scope explicit and leaves service hours and SLA unconfigured", () => {
    const { services } = createOrganizationFixture();
    expect(services.every((item) => item.eligiblePropertyIds.length > 0)).toBe(true);
    expect(services.every((item) => item.sla === "Not configured")).toBe(true);
  });
});
