import { describe, expect, it } from "vitest";

import { createGuestProfilePreview, findGuestProfileNameMatches, normalizeGuestProfileName } from "@/services/guest-profiles";
import { canTransitionLoginAccountStatus, createPeopleAccessFixture, getAllowedLoginAccountTransitions, validateEmployeePlacement, validateRoleAssignmentPlacement } from "@/services/people-access";
import { createOrganizationFixture } from "@/services/organization-structure";

describe("guest profile service", () => {
  it("normalizes diacritics and punctuation before exact duplicate matching", () => {
    expect(normalizeGuestProfileName("  أَحْمَدُ، علي  ")).toBe("أحمد علي");
    const profiles = [
      { id: "G-1", propertyId: "P-1", displayName: "أحمد علي", email: "", phone: "", preferredLanguage: "ar" as const, createdAt: "2026-01-01" },
      { id: "G-2", propertyId: "P-2", displayName: "محمود حسن", email: "", phone: "", preferredLanguage: "ar" as const, createdAt: "2026-01-01" },
    ];
    expect(findGuestProfileNameMatches(profiles, "أَحْمَدُ علي").map((profile) => profile.id)).toEqual(["G-1"]);
    expect(findGuestProfileNameMatches(profiles, "   ")).toEqual([]);
  });

  it("creates a preview profile with a stable sequence id and timestamp", () => {
    const profile = createGuestProfilePreview({ propertyId: "P-1", displayName: "Guest", email: "", phone: "", preferredLanguage: "en" }, 7);
    expect(profile).toMatchObject({ id: "GUEST-PREVIEW-0007", propertyId: "P-1", displayName: "Guest" });
    expect(Number.isNaN(Date.parse(profile.createdAt))).toBe(false);
  });
});

describe("people access service", () => {
  it("provides separate employee, login and scoped role assignment records", () => {
    const data = createPeopleAccessFixture();
    expect(data.employees.some((employee) => employee.id === "EMP-1005" && employee.propertyId === "demo-pilot-property")).toBe(true);
    expect(data.accounts.some((account) => account.id === "USR-1005" && account.employeeId === "EMP-1005")).toBe(true);
    expect(data.assignments.some((assignment) => assignment.accountId === "USR-1005" && assignment.scope === "department" && assignment.status === "active")).toBe(true);
  });
});

describe("employee placement and role scope validation", () => {
  const organization = createOrganizationFixture();
  const people = createPeopleAccessFixture();
  const pilotEmployee = people.employees.find((employee) => employee.id === "EMP-1005")!;
  const headOfficeEmployee = people.employees.find((employee) => employee.id === "EMP-1001")!;

  it("rejects unknown departments and cross-property department placement", () => {
    expect(validateEmployeePlacement("demo-pilot-property", "UNKNOWN", organization.departments)).toBe("department_not_found");
    expect(validateEmployeePlacement("PROP-002", "PILOT-HK", organization.departments)).toBe("department_property_mismatch");
    expect(validateEmployeePlacement("demo-pilot-property", "HQ-HR", organization.departments)).toBe("central_department_requires_company");
    expect(validateEmployeePlacement(undefined, "PILOT-HK", organization.departments)).toBe("property_department_requires_property");
  });

  it("accepts only departments that belong to the selected hotel or head office", () => {
    expect(validateEmployeePlacement("demo-pilot-property", "PILOT-HK", organization.departments)).toBeNull();
    expect(validateEmployeePlacement(undefined, "HQ-HR", organization.departments)).toBeNull();
  });

  it("requires role assignments to match the employee's actual scope", () => {
    expect(validateRoleAssignmentPlacement({ scope: "department", scopeRef: "PILOT-HK", employee: pilotEmployee, roleScope: "department", properties: organization.properties })).toBeNull();
    expect(validateRoleAssignmentPlacement({ scope: "department", scopeRef: "PILOT-FRONT", employee: pilotEmployee, roleScope: "department", properties: organization.properties })).toBe("department_scope_mismatch");
    expect(validateRoleAssignmentPlacement({ scope: "company", scopeRef: "COMP-DEMO-001", employee: headOfficeEmployee, roleScope: "company", properties: organization.properties })).toBeNull();
    expect(validateRoleAssignmentPlacement({ scope: "property", scopeRef: "PROP-002", employee: pilotEmployee, roleScope: "property", properties: organization.properties })).toBe("property_scope_mismatch");
  });
});

describe("login account lifecycle", () => {
  it("allows controlled invitation activation and account recovery", () => {
    expect(getAllowedLoginAccountTransitions("invited")).toEqual(["active", "revoked"]);
    expect(canTransitionLoginAccountStatus("locked", "active")).toBe(true);
    expect(canTransitionLoginAccountStatus("suspended", "active")).toBe(true);
    expect(canTransitionLoginAccountStatus("active", "locked")).toBe(true);
    expect(canTransitionLoginAccountStatus("active", "suspended")).toBe(true);
  });

  it("makes revocation terminal and rejects unsupported state changes", () => {
    expect(getAllowedLoginAccountTransitions("revoked")).toEqual([]);
    expect(canTransitionLoginAccountStatus("revoked", "active")).toBe(false);
    expect(canTransitionLoginAccountStatus("invited", "locked")).toBe(false);
  });
});
