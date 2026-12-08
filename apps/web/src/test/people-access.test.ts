import { describe, expect, it } from "vitest";

import { createPeopleAccessFixture } from "@/fixtures/people-access";
import { createOrganizationFixture } from "@/fixtures/organization-structure";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { getRoleAssignmentLifecycleStatus, transitionEmploymentStatus, validateRoleAssignmentEligibility } from "@/services/people-access";

describe("people, identity and access model", () => {
  it("resolves scheduled, active and expired role grants using the supplied business date", () => {
    expect(getRoleAssignmentLifecycleStatus("2026-12-10", undefined, "2026-12-06")).toBe("scheduled");
    expect(getRoleAssignmentLifecycleStatus("2026-12-01", undefined, "2026-12-06")).toBe("active");
    expect(getRoleAssignmentLifecycleStatus("2026-11-01", "2026-12-05", "2026-12-06")).toBe("expired");
    expect(getRoleAssignmentLifecycleStatus("2026-12-10", "2026-12-09", "2026-12-06")).toBeNull();
    expect(getRoleAssignmentLifecycleStatus("2026-02-31", undefined, "2026-03-01")).toBeNull();
    expect(getRoleAssignmentLifecycleStatus("not-a-date", undefined, "2026-03-01")).toBeNull();
  });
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


describe("reasoned employment lifecycle", () => {
  const employee = createPeopleAccessFixture().employees.find((item) => item.id === "EMP-1005")!;
  const base = { employee, reason: "Contract ended after final shift", actorEmployeeId: "HR-1", occurredAt: "2026-12-06T10:00:00.000Z", eventId: "EMP-EVT-1" };
  it("requires a reason and a valid actor/timestamp", () => {
    expect(transitionEmploymentStatus({ ...base, nextStatus: "ended", reason: " " })).toBe("employment_reason_required");
    expect(transitionEmploymentStatus({ ...base, nextStatus: "ended", actorEmployeeId: " " })).toBe("employment_timestamp_invalid");
    expect(transitionEmploymentStatus({ ...base, nextStatus: "ended", occurredAt: "invalid" })).toBe("employment_timestamp_invalid");
  });
  it("requires legal status transitions and makes ended employment terminal", () => {
    expect(transitionEmploymentStatus({ ...base, nextStatus: "applicant" })).toBe("employment_transition_not_allowed");
    const ended = transitionEmploymentStatus({ ...base, nextStatus: "ended" });
    expect(ended).toMatchObject({ employee: { employmentStatus: "ended" }, accessReviewRequired: true });
    if (typeof ended !== "string") {
      expect(transitionEmploymentStatus({ ...base, employee: ended.employee, nextStatus: "active" })).toBe("employment_transition_not_allowed");
    }
  });
  it("does not activate an onboarding employee before the accepted offer hire date", () => {
    const onboarding = { ...employee, employmentStatus: "onboarding" as const, hireDate: "2027-01-01" };
    const input = { ...base, employee: onboarding, nextStatus: "active" as const };
    expect(transitionEmploymentStatus({ ...input, businessDate: "2026-12-31" })).toBe("employment_start_date_not_reached");
    expect(transitionEmploymentStatus({ ...input, businessDate: "2027-01-01" })).toMatchObject({ employee: { employmentStatus: "active" } });
    expect(transitionEmploymentStatus({ ...input, employee: { ...onboarding, hireDate: "2027-02-30" }, businessDate: "2027-03-01" })).toBe("employment_start_date_invalid");
  });
  it("preserves login access as a separate explicit review instead of silently revoking it", () => {
    const result = transitionEmploymentStatus({ ...base, nextStatus: "ended" });
    expect(result).toMatchObject({ accessReviewRequired: true, event: { employeeId: employee.id } });
    expect(createPeopleAccessFixture().accounts.find((item) => item.id === employee.accountId)?.status).toBe("active");
  });
  it("does not require an access review for an ordinary leave transition", () => {
    expect(transitionEmploymentStatus({ ...base, nextStatus: "onLeave" })).toMatchObject({ accessReviewRequired: false, employee: { employmentStatus: "onLeave" } });
  });
});
