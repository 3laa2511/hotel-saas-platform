import { describe, expect, it } from "vitest";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createHousekeepingFixture } from "@/fixtures/housekeeping-operations";
import { createMaintenanceFixture } from "@/fixtures/maintenance-operations";
import { createGuestServiceFixture } from "@/fixtures/guest-services";
import { createGuestComplaintFixture } from "@/fixtures/guest-complaints";
import { createOperationalStaffTaskProjections } from "@/fixtures/staff-work-source-adapters";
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
