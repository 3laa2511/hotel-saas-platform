import { describe, expect, it } from "vitest";
import { buildPropertyStaffRegistry, canTransitionStaffTask, createStaffWorkFixture, getActivePropertyStaff, getAssignablePropertyStaff, isStaffEligibleForWorkAssignment, PROPERTY_STAFF, validateStaffTaskAssignment } from "@/services/staff";
import { createPeopleAccessFixture } from "@/services/people-access";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

describe("property-scoped employee work routing", () => {
  it("routes front desk reports to active housekeeping staff in the same property and department", () => {
    const { tasks } = createStaffWorkFixture();
    const task = tasks.find((item) => item.id === "TASK-26001")!;
    const employee = PROPERTY_STAFF.find((item) => item.employeeId === "EMP-1005");
    expect(task.propertyId).toBe(DEMO_PILOT_PROPERTY_ID);
    expect(task.targetDepartmentId).toBe("PILOT-HK");
    expect(validateStaffTaskAssignment(task, employee)).toBeNull();
  });
  it("rejects assigning a task across properties or departments", () => {
    const { tasks } = createStaffWorkFixture();
    const task = tasks[0]!;
    expect(validateStaffTaskAssignment(task, { ...PROPERTY_STAFF[0]!, propertyId: "another-property" })).toBe("cross_property_assignment");
    expect(validateStaffTaskAssignment(task, { ...PROPERTY_STAFF[0]!, departmentId: "PILOT-ENG" })).toBe("department_mismatch");
  });
  it("does not assign work to inactive employees or inactive login accounts", () => {
    const task = createStaffWorkFixture().tasks[0]!;
    expect(validateStaffTaskAssignment(task, { ...PROPERTY_STAFF[0]!, employmentStatus: "onLeave" })).toBe("employee_not_active");
    expect(validateStaffTaskAssignment(task, { ...PROPERTY_STAFF[0]!, accountStatus: "suspended" })).toBe("account_not_active");
  });
  it("only exposes employees with active employment and active, unlocked login accounts", () => {
    expect(isStaffEligibleForWorkAssignment("active", "active")).toBe(true);
    for (const employmentStatus of ["applicant", "onboarding", "onLeave", "suspended", "ended"] as const) {
      expect(isStaffEligibleForWorkAssignment(employmentStatus, "active")).toBe(false);
    }
    for (const accountStatus of ["invited", "locked", "suspended", "revoked"] as const) {
      expect(isStaffEligibleForWorkAssignment("active", accountStatus)).toBe(false);
    }
    expect(getActivePropertyStaff(DEMO_PILOT_PROPERTY_ID).every((employee) => employee.employmentStatus === "active" && employee.accountStatus === "active")).toBe(true);
    expect(getAssignablePropertyStaff(DEMO_PILOT_PROPERTY_ID, "PILOT-HK").every((employee) => employee.departmentId === "PILOT-HK")).toBe(true);
  });
  it("enforces an explicit task lifecycle and requires supervisor verification after completion", () => {
    expect(canTransitionStaffTask("assigned", "accepted")).toBe(true);
    expect(canTransitionStaffTask("accepted", "inProgress")).toBe(true);
    expect(canTransitionStaffTask("inProgress", "completed")).toBe(true);
    expect(canTransitionStaffTask("completed", "verified")).toBe(true);
    expect(canTransitionStaffTask("assigned", "verified")).toBe(false);
    expect(canTransitionStaffTask("verified", "inProgress")).toBe(false);
  });
});

describe("live preview employee registry integration", () => {
  it("projects newly created active employees into department assignment candidates", () => {
    const people = createPeopleAccessFixture();
    people.employees.push({
      id: "EMP-NEW-HK", name: { ar: "موظف جديد", en: "New Housekeeper" },
      jobTitle: "Room Attendant", departmentId: "PILOT-HK",
      propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-NEW-HK",
    });
    people.accounts.push({ id: "USR-NEW-HK", identifier: "new.hk@demo.hotel", status: "active", employeeId: "EMP-NEW-HK" });
    people.assignments.push({
      id: "ASN-NEW-HK", accountId: "USR-NEW-HK", role: "housekeeping",
      scope: "department", scopeRef: "PILOT-HK", effectiveFrom: "2026-12-02", status: "active",
    });

    const registry = buildPropertyStaffRegistry(people);
    expect(getAssignablePropertyStaff(DEMO_PILOT_PROPERTY_ID, "PILOT-HK", registry).some((employee) => employee.employeeId === "EMP-NEW-HK")).toBe(true);
  });

  it("removes employees from active assignment choices when their account is invited or their role scope is wrong", () => {
    const people = createPeopleAccessFixture();
    people.accounts.find((account) => account.id === "USR-1005")!.status = "invited";
    people.assignments.find((assignment) => assignment.id === "ASN-1005-A")!.scopeRef = "PILOT-ENG";

    const registry = buildPropertyStaffRegistry(people);
    expect(getActivePropertyStaff(DEMO_PILOT_PROPERTY_ID, registry).some((employee) => employee.employeeId === "EMP-1005")).toBe(false);
  });
});
