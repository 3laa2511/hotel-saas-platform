import { describe, expect, it } from "vitest";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createHousekeepingFixture } from "@/fixtures/housekeeping-operations";
import { createMaintenanceFixture } from "@/fixtures/maintenance-operations";
import { createGuestServiceFixture } from "@/fixtures/guest-services";
import { createGuestComplaintFixture } from "@/fixtures/guest-complaints";
import { createOperationalStaffTaskProjections } from "@/fixtures/staff-work-source-adapters";
import { buildGuestServiceOperationalTask } from "@/services/guest-services";
import { getAssignablePropertyStaff } from "@/fixtures/staff-work";

describe("operational source records in the unified staff inbox", () => {
  it("projects housekeeping and maintenance records with stable source IDs", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const projected = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      housekeepingTasks: housekeeping.tasks,
      maintenanceOrders: maintenance.orders,
      guestServiceRequests: createGuestServiceFixture(),
      guestComplaints: createGuestComplaintFixture(),
    });
    expect(projected).toHaveLength(housekeeping.tasks.length + maintenance.orders.length + createGuestServiceFixture().length + createGuestComplaintFixture().length);
    expect(projected.find((task) => task.sourceReference === "HK-26001")?.id).toBe("SOURCE-HK-HK-26001");
    expect(projected.find((task) => task.sourceReference === "WO-1038")?.id).toBe("SOURCE-WO-WO-1038");
    expect(projected.find((task) => task.sourceReference === "GS-26041")?.targetDepartmentId).toBe("PILOT-HK");
    expect(projected.find((task) => task.sourceReference === "GC-26013")?.targetDepartmentId).toBe("PILOT-HK");
    expect(projected.find((task) => task.sourceReference === "GS-26045")?.status).toBe("inProgress");
    const assignedHousekeeping = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      housekeepingTasks: housekeeping.tasks.map((task) => task.id === "HK-26001" ? { ...task, assignedEmployeeId: "EMP-1005" } : task),
      maintenanceOrders: maintenance.orders.map((order) => order.id === "WO-1038" ? { ...order, assignedEmployeeId: "EMP-1008" } : order),
      guestServiceRequests: createGuestServiceFixture().map((request) => request.id === "GS-26041" ? { ...request, assigneeEmployeeId: "EMP-1005" } : request),
    });
    expect(assignedHousekeeping.find((task) => task.sourceReference === "HK-26001")?.assignedEmployeeId).toBe("EMP-1005");
    expect(assignedHousekeeping.find((task) => task.sourceReference === "WO-1038")?.assignedEmployeeId).toBe("EMP-1008");
    expect(assignedHousekeeping.find((task) => task.sourceReference === "GS-26041")?.assignedEmployeeId).toBe("EMP-1005");
  });
  it("hands assigned housekeeping requests to one department task without duplicating My Work", () => {
    const request = { ...createGuestServiceFixture()[0]!, assignee: "Sample Attendant A", assigneeEmployeeId: "EMP-1005" };
    const built = buildGuestServiceOperationalTask({ request, roomId: "UNIT-108", roomCode: "108", createdAt: "2026-12-02T08:00:00.000Z" });
    expect(built?.type).toBe("housekeeping");
    if (built?.type !== "housekeeping") throw new Error("Expected a housekeeping task");
    expect(built.task).toMatchObject({ status: "assigned", assignedEmployeeId: "EMP-1005", assignee: "Sample Attendant A" });
    const projected = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      housekeepingTasks: [built.task],
      maintenanceOrders: [],
      guestServiceRequests: [{ ...request, operationalTaskId: built.task.id, operationalTaskType: "housekeeping" }],
    });
    expect(projected.map((task) => task.sourceReference)).toEqual([built.task.id]);
  });
  it("does not bypass maintenance triage when the guest request has a coordinator", () => {
    const request = { ...createGuestServiceFixture()[4]!, assignee: "Sample Engineer", assigneeEmployeeId: "EMP-1008" };
    const built = buildGuestServiceOperationalTask({ request, roomId: "UNIT-220", roomCode: "220", createdAt: "2026-12-02T08:00:00.000Z" });
    expect(built?.type).toBe("maintenance");
    if (built?.type !== "maintenance") throw new Error("Expected a maintenance work order");
    expect(built.task).toMatchObject({ status: "reported" });
    expect(built.task.assignedEmployeeId).toBeUndefined();
  });

  it("excludes guest requests and complaints owned by another property", () => {
    const guestRequest = createGuestServiceFixture()[0]!;
    const complaint = createGuestComplaintFixture()[0]!;
    const projected = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      housekeepingTasks: [],
      maintenanceOrders: [],
      guestServiceRequests: [{ ...guestRequest, propertyId: "another-property" }],
      guestComplaints: [{ ...complaint, propertyId: "another-property" }],
    });
    expect(projected).toEqual([]);
  });

  it("keeps source records isolated to their owning property", () => {
    expect(createOperationalStaffTaskProjections({
      propertyId: "another-property",
      housekeepingTasks: createHousekeepingFixture().tasks,
      maintenanceOrders: createMaintenanceFixture().orders,
    })).toEqual([]);
  });
  it("maps domain statuses without inventing a second source lifecycle", () => {
    const projected = createOperationalStaffTaskProjections({
      propertyId: DEMO_PILOT_PROPERTY_ID,
      housekeepingTasks: createHousekeepingFixture().tasks,
      maintenanceOrders: createMaintenanceFixture().orders,
    });
    expect(projected.find((task) => task.sourceReference === "HK-26003")?.status).toBe("verified");
    expect(projected.find((task) => task.sourceReference === "WO-1040")?.status).toBe("blocked");
    expect(projected.every((task) => task.assignedEmployeeId === undefined)).toBe(true);
  });
});

describe("property-scoped employee assignment", () => {
  it("only returns active employees with active accounts in the requested department and property", () => {
    const housekeeping = getAssignablePropertyStaff(DEMO_PILOT_PROPERTY_ID, "PILOT-HK");
    expect(housekeeping.map((employee) => employee.employeeId)).toEqual(["EMP-1005", "EMP-1006"]);
    expect(housekeeping.every((employee) => employee.employmentStatus === "active" && employee.accountStatus === "active")).toBe(true);
    expect(getAssignablePropertyStaff("another-property", "PILOT-HK")).toEqual([]);
    expect(getAssignablePropertyStaff(DEMO_PILOT_PROPERTY_ID, "PILOT-ENG").map((employee) => employee.employeeId)).toEqual(["EMP-1008"]);
  });
});
