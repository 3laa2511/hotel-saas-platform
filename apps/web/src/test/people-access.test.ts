import { describe, expect, it } from "vitest";

import { createPeopleAccessFixture } from "@/fixtures/people-access";
import { createOrganizationFixture } from "@/fixtures/organization-structure";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { validateRoleAssignmentEligibility } from "@/services/people-access";

describe("people, identity and access model", () => {
  it("uses canonical property and department ids across employees and role assignments", () => {
    const { employees, assignments } = createPeopleAccessFixture();
    const { properties, departments } = createOrganizationFixture();
    const propertyIds = new Set(properties.map((item) => item.id));
    const departmentIds = new Set(departments.map((item) => item.id));
    expect(employees.filter((item) => item.propertyId).every((item) => propertyIds.has(item.propertyId!))).toBe(true);
    expect(employees.filter((item) => item.propertyId).every((item) => departmentIds.has(item.departmentId))).toBe(true);
    expect(employees.find((item) => item.id === "EMP-1002")?.propertyId).toBe(DEMO_PILOT_PROPERTY_ID);
    expect(assignments.find((item) => item.id === "ASN-1001-B")?.scopeRef).toBe(DEMO_PILOT_PROPERTY_ID);
    expect(assignments.filter((item) => item.scope === "department").every((item) => departmentIds.has(item.scopeRef))).toBe(true);
  });
  it("keeps employee records separate from login accounts", () => {
    const { employees, accounts } = createPeopleAccessFixture();
    expect(employees.some((item) => item.id === "EMP-1003" && !item.accountId)).toBe(true);
    expect(accounts.every((account) => employees.some((employee) => employee.accountId === account.id))).toBe(true);
  });
  it("supports multiple scoped role assignments for one account", () => {
    const { assignments } = createPeopleAccessFixture();
    const userAssignments = assignments.filter((item) => item.accountId === "USR-1001");
    expect(userAssignments).toHaveLength(2);
    expect(new Set(userAssignments.map((item) => item.scope)).size).toBe(2);
  });
  it("keeps employment status independent from login account status", () => {
    const { employees, accounts } = createPeopleAccessFixture();
    const ended = employees.find((item) => item.id === "EMP-1004");
    const account = accounts.find((item) => item.id === ended?.accountId);
    expect(ended?.employmentStatus).toBe("ended");
    expect(account?.status).toBe("suspended");
  });
  it("preserves expired or revoked assignments instead of deleting their history", () => {
    const { assignments } = createPeopleAccessFixture();
    expect(assignments.some((item) => item.status === "revoked" && item.effectiveTo)).toBe(true);
  });
});
