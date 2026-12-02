import { describe, expect, it } from "vitest";
import { buildPropertyStaffRegistry, canTransitionStaffTask, createStaffWorkFixture, filterStaffWorkTasks, getActivePropertyStaff, getAssignablePropertyStaff, isStaffEligibleForWorkAssignment, PROPERTY_STAFF, validateStaffTaskAssignment } from "@/services/staff";
import { createPeopleAccessFixture } from "@/services/people-access";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createOperationalStaffTaskProjections } from "@/fixtures/staff-work-source-adapters";
import { createGuestServiceFixture } from "@/fixtures/guest-services";
import { createGuestComplaintFixture } from "@/fixtures/guest-complaints";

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

  it("excludes role grants that are not yet effective or have expired", () => {
    const people = createPeopleAccessFixture();
    const assignment = people.assignments.find((item) => item.id === "ASN-1005-A")!;
    expect(buildPropertyStaffRegistry(people, "2026-11-24").some((employee) => employee.employeeId === "EMP-1005")).toBe(false);
    assignment.effectiveTo = "2026-12-01";
    expect(buildPropertyStaffRegistry(people, "2026-12-02").some((employee) => employee.employeeId === "EMP-1005")).toBe(false);
    expect(buildPropertyStaffRegistry(people, "2026-12-01").some((employee) => employee.employeeId === "EMP-1005")).toBe(true);
  });

  it("does not attach an account explicitly linked to a different employee", () => {
    const people = createPeopleAccessFixture();
    people.accounts.find((account) => account.id === "USR-1005")!.employeeId = "EMP-1006";
    expect(buildPropertyStaffRegistry(people).some((employee) => employee.employeeId === "EMP-1005")).toBe(false);
  });

  it("removes employees from active assignment choices when their account is invited or their role scope is wrong", () => {
    const people = createPeopleAccessFixture();
    people.accounts.find((account) => account.id === "USR-1005")!.status = "invited";
    people.assignments.find((assignment) => assignment.id === "ASN-1005-A")!.scopeRef = "PILOT-ENG";

    const registry = buildPropertyStaffRegistry(people);
    expect(getActivePropertyStaff(DEMO_PILOT_PROPERTY_ID, registry).some((employee) => employee.employeeId === "EMP-1005")).toBe(false);
  });
});

describe("employee workspace task visibility", () => {
  it("shows only tasks assigned to the signed-in employee, not tasks they merely reported", () => {
    const tasks = createStaffWorkFixture().tasks;
    const visible = filterStaffWorkTasks(tasks, {
      propertyId: DEMO_PILOT_PROPERTY_ID, employeeId: "EMP-1007",
      filter: "all", employeeWorkspace: true, canViewAll: false,
    });
    expect(visible.map((task) => task.id)).toEqual([]);
    const assignedToAhmed = filterStaffWorkTasks(tasks, {
      propertyId: DEMO_PILOT_PROPERTY_ID, employeeId: "EMP-1005",
      filter: "department", employeeWorkspace: true, canViewAll: false,
    });
    expect(assignedToAhmed.map((task) => task.id)).toEqual(["TASK-26002", "TASK-26001"]);
  });

  it("keeps employee work private to the selected property even if a task is assigned by ID", () => {
    const tasks = createStaffWorkFixture().tasks;
    const visible = filterStaffWorkTasks(tasks, {
      propertyId: "another-property", employeeId: "EMP-1005",
      filter: "mine", employeeWorkspace: true, canViewAll: true,
    });
    expect(visible).toEqual([]);
  });

  it("preserves manager department and property views outside the employee workspace", () => {
    const tasks = createStaffWorkFixture().tasks;
    const department = filterStaffWorkTasks(tasks, {
      propertyId: DEMO_PILOT_PROPERTY_ID, employeeId: "EMP-1007",
      departmentId: "PILOT-HK", filter: "department", employeeWorkspace: false, canViewAll: false,
    });
    expect(department.every((task) => task.targetDepartmentId === "PILOT-HK")).toBe(true);
    const all = filterStaffWorkTasks(tasks, {
      propertyId: DEMO_PILOT_PROPERTY_ID, employeeId: "EMP-1007",
      filter: "all", employeeWorkspace: false, canViewAll: true,
    });
    expect(all).toHaveLength(tasks.length);
  });
});


describe("guest request projections in My Work", () => {
  it("keeps internal guest-service notes out of employee task projections", () => {
    const request = createGuestServiceFixture().find((item) => item.id === "GS-26045")!;
    const tasks = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID, housekeepingTasks: [], maintenanceOrders: [],
      guestServiceRequests: [{ ...request, guestNote: "Please check the air conditioner", internalNote: "VIP guest; do not mention internal escalation" }],
    });
    expect(tasks[0]?.description).toBe("Please check the air conditioner");
    expect(tasks[0]?.description).not.toContain("internal escalation");
  });

  it("routes an assigned complaint to the exact active property employee", () => {
    const complaint = createGuestComplaintFixture().find((item) => item.id === "GC-26013")!;
    const tasks = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID, housekeepingTasks: [], maintenanceOrders: [],
      guestComplaints: [complaint],
    });
    expect(tasks[0]?.assignedEmployeeId).toBe("EMP-1006");
  });

  it("does not expose guest names or reservation references in complaint task locations", () => {
    const complaint = createGuestComplaintFixture().find((item) => item.id === "GC-26013")!;
    const tasks = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID, housekeepingTasks: [], maintenanceOrders: [],
      guestComplaints: [complaint],
    });
    expect(tasks[0]?.location).toBe("Guest complaint · " + complaint.category);
    expect(tasks[0]?.location).not.toContain(complaint.guestName);
    expect(tasks[0]?.location).not.toContain(complaint.reservationRef);
  });
});
