import { describe, expect, it } from "vitest";

import { createOrganizationFixture, DEPARTMENT_TEMPLATES } from "@/fixtures/organization-structure";
import { validateOrganizationDepartment, validateSharedService } from "@/services/organization-structure";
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


describe("organization configuration validation", () => {
  const fixture = createOrganizationFixture();
  const propertyIds = fixture.properties.map((item) => item.id);

  it("accepts the existing department and shared-service catalogue", () => {
    expect(fixture.departments.every((item) => validateOrganizationDepartment(item, fixture.departments, propertyIds) === null)).toBe(true);
    expect(fixture.services.every((item) => validateSharedService(item, fixture.departments, propertyIds) === null)).toBe(true);
  });

  it("rejects department codes that duplicate another code case-insensitively", () => {
    const candidate = { ...fixture.departments[0]!, id: "NEW-ID", code: fixture.departments[0]!.code.toLowerCase() };
    expect(validateOrganizationDepartment(candidate, fixture.departments, propertyIds)).toBe("duplicate_department_code");
  });

  it("rejects a department template that belongs to the other scope", () => {
    const candidate = { ...fixture.departments[0]!, id: "NEW-ID", code: "NEW-CODE", templateId: "frontOffice" };
    expect(validateOrganizationDepartment(candidate, fixture.departments, propertyIds)).toBe("department_template_scope_mismatch");
  });

  it("requires a known property for local departments and forbids binding central departments to one property", () => {
    const local = { ...fixture.departments.find((item) => item.scope === "property")!, id: "NEW-LOCAL", code: "NEW-LOCAL", propertyId: "UNKNOWN" };
    expect(validateOrganizationDepartment(local, fixture.departments, propertyIds)).toBe("unknown_property");
    const central = { ...fixture.departments[0]!, id: "NEW-CENTRAL", code: "NEW-CENTRAL", propertyId: propertyIds[0]! };
    expect(validateOrganizationDepartment(central, fixture.departments, propertyIds)).toBe("central_department_cannot_be_property_bound");
  });

  it("requires an active central department to own a shared service", () => {
    const inactiveOwner = { ...fixture.departments[0]!, status: "inactive" as const };
    const candidate = { ...fixture.services[0]!, owner: inactiveOwner.id };
    expect(validateSharedService(candidate, [inactiveOwner, ...fixture.departments.slice(1)], propertyIds)).toBe("service_owner_must_be_active_central_department");
    const localOwner = fixture.departments.find((item) => item.scope === "property")!;
    expect(validateSharedService({ ...candidate, owner: localOwner.id }, fixture.departments, propertyIds)).toBe("service_owner_must_be_active_central_department");
  });

  it("rejects empty, duplicated, and unknown service property scopes", () => {
    const service = fixture.services[0]!;
    expect(validateSharedService({ ...service, eligiblePropertyIds: [] }, fixture.departments, propertyIds)).toBe("service_property_required");
    expect(validateSharedService({ ...service, eligiblePropertyIds: [propertyIds[0]!, propertyIds[0]!] }, fixture.departments, propertyIds)).toBe("duplicate_service_property");
    expect(validateSharedService({ ...service, eligiblePropertyIds: ["UNKNOWN"] }, fixture.departments, propertyIds)).toBe("unknown_service_property");
  });

  it("requires a bilingual service name", () => {
    expect(validateSharedService({ ...fixture.services[0]!, name: { ar: " ", en: "Support" } }, fixture.departments, propertyIds)).toBe("service_name_required");
  });
});
