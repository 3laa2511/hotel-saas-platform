import { describe, expect, it } from "vitest";
import { evaluateRoomReleaseGate, evaluateSampleRoomReadiness } from "@/fixtures/room-release-gate";
import { initialVerificationRound } from "@/fixtures/physical-inventory";
import { createHousekeepingFixture } from "@/fixtures/housekeeping-operations";
import { createMaintenanceFixture } from "@/fixtures/maintenance-operations";
import { buildDepartureCleaningTasks } from "@/fixtures/housekeeping-operations";
import { sampleRooms } from "@/fixtures/property-catalog";

const ready = { occupancy: "vacant" as const, housekeeping: "clean" as const, inspectionPassed: true, maintenance: "clear" as const, inventoryApproved: true, unresolvedInventoryFindings: 0, criticalFindings: 0, doNotDisturb: false };
describe("room release readiness gate", () => {
  it("allows release only when every independent readiness dimension passes", () => {
    expect(evaluateRoomReleaseGate(ready)).toEqual({ releasable: true, blockers: [] });
  });
  it("blocks occupied, blocked, dirty, uninspected and maintenance-affected rooms", () => {
    const result = evaluateRoomReleaseGate({ ...ready, occupancy: "occupied", housekeeping: "dirty", inspectionPassed: false, maintenance: "reported" });
    expect(result.releasable).toBe(false);
    expect(result.blockers).toEqual(["room_occupied", "housekeeping_not_clean", "inspection_not_passed", "maintenance_not_clear"]);
  });
  it("allows only the sample room with a passed inspection and no active blockers", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    expect(evaluateSampleRoomReadiness({ room, verificationRound: initialVerificationRound, housekeepingTasks: housekeeping.tasks, maintenanceOrders: maintenance.orders })).toEqual({ releasable: true, blockers: [] });
    const underWork = sampleRooms.find((item) => item.id === "0101")!;
    const blocked = evaluateSampleRoomReadiness({ room: underWork, verificationRound: initialVerificationRound, housekeepingTasks: housekeeping.tasks, maintenanceOrders: maintenance.orders });
    expect(blocked.releasable).toBe(false);
    expect(blocked.blockers).toContain("physical_inventory_not_approved");
    expect(blocked.blockers).toContain("inspection_not_passed");
  });
  it("does not let a newer passed task hide another unresolved task for the same room", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const olderUnresolved = {
      ...housekeeping.tasks.find((task) => task.roomId === "A001")!,
      id: "HK-A001-OLDER",
      status: "inProgress" as const,
      events: [{ id: "E1", at: "2026-11-30T08:00:00.000Z", actor: "Attendant", action: "Started earlier task" }],
    };
    const newerPassed = {
      ...olderUnresolved,
      id: "HK-A001-NEWER",
      status: "passed" as const,
      events: [{ id: "E1", at: "2026-12-02T08:00:00.000Z", actor: "Inspector", action: "Passed newer task" }],
    };
    const result = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [olderUnresolved, newerPassed],
      maintenanceOrders: maintenance.orders,
    });
    expect(result.releasable).toBe(false);
    expect(result.blockers).toContain("housekeeping_not_clean");
    expect(result.blockers).toContain("inspection_not_passed");
  });

  it("treats service refusal as a temporary task outcome without creating a permanent DND flag", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const refused = {
      ...housekeeping.tasks.find((task) => task.roomId === "A001")!,
      id: "HK-A001-REFUSED",
      status: "serviceRefused" as const,
      dnd: false,
    };
    const blocked = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [refused],
      maintenanceOrders: maintenance.orders,
    });
    expect(blocked.releasable).toBe(false);
    expect(blocked.blockers).not.toContain("do_not_disturb_active");

    const reassignedAndPassed = { ...refused, id: "HK-A001-PASSED", status: "passed" as const };
    const released = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [reassignedAndPassed],
      maintenanceOrders: maintenance.orders,
    });
    expect(released.releasable).toBe(true);
    expect(released.blockers).toEqual([]);
  });

  it("keeps guest DND independent from housekeeping task lifecycle", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const task = {
      ...housekeeping.tasks.find((item) => item.roomId === "A001")!,
      id: "HK-A001-PASSED-WITH-DND",
      status: "passed" as const,
    };
    const blocked = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [task],
      maintenanceOrders: maintenance.orders,
      doNotDisturbRoomIds: ["A001"],
    });
    expect(blocked.releasable).toBe(false);
    expect(blocked.blockers).toContain("do_not_disturb_active");

    const cleared = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [task],
      maintenanceOrders: maintenance.orders,
      doNotDisturbRoomIds: [],
    });
    expect(cleared.releasable).toBe(true);
    expect(cleared.blockers).toEqual([]);
  });

  it("keeps a checked-out room blocked until departure cleaning passes inspection, and still honors maintenance", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const departureTasks = buildDepartureCleaningTasks({
      reservationId: "RSV-CHECKOUT-PIPELINE",
      roomIds: [room.id],
      existingTasks: housekeeping.tasks,
      at: "2026-12-03T10:00:00.000Z",
    });
    expect(departureTasks).toHaveLength(1);
    const afterCheckout = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [...housekeeping.tasks, ...departureTasks],
      maintenanceOrders: [],
    });
    expect(afterCheckout.releasable).toBe(false);
    expect(afterCheckout.blockers).toContain("housekeeping_not_clean");
    expect(afterCheckout.blockers).toContain("inspection_not_passed");

    const inspected = {
      ...departureTasks[0]!,
      status: "passed" as const,
      checklist: departureTasks[0]!.checklist.map((item) => ({ ...item, done: true })),
    };
    const afterInspection = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [...housekeeping.tasks, inspected],
      maintenanceOrders: [],
    });
    expect(afterInspection).toEqual({ releasable: true, blockers: [] });

    const openRepair = { ...maintenance.orders[0]!, unitId: room.id, status: "review" as const };
    const maintenanceBlocked = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: [...housekeeping.tasks, inspected],
      maintenanceOrders: [openRepair],
    });
    expect(maintenanceBlocked.releasable).toBe(false);
    expect(maintenanceBlocked.blockers).toContain("maintenance_not_clear");
  });

  it("does not treat a room outside the verification round as inventory-approved by default", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const unverified = { ...sampleRooms.find((item) => item.id === "A001")!, id: "0301" };
    const result = evaluateSampleRoomReadiness({ room: unverified, verificationRound: initialVerificationRound, housekeepingTasks: housekeeping.tasks, maintenanceOrders: maintenance.orders });
    expect(result.releasable).toBe(false);
    expect(result.blockers).toContain("physical_inventory_not_approved");
  });
  it("keeps inventory availability independent from occupancy and maintenance", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = { ...sampleRooms.find((item) => item.id === "A001")!, inventory: "outOfService" as const };
    const result = evaluateSampleRoomReadiness({
      room,
      verificationRound: initialVerificationRound,
      housekeepingTasks: housekeeping.tasks,
      maintenanceOrders: maintenance.orders.filter((order) => order.unitId !== room.id),
    });
    expect(result.releasable).toBe(false);
    expect(result.blockers).toContain("inventory_not_active");
  });

  it("blocks a previously ready room when new housekeeping or maintenance work appears", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const reclean = housekeeping.tasks.map((task) => task.roomId === "A001" ? { ...task, status: "recleanRequired" as const } : task);
    expect(evaluateSampleRoomReadiness({ room, verificationRound: initialVerificationRound, housekeepingTasks: reclean, maintenanceOrders: maintenance.orders }).blockers).toContain("housekeeping_not_clean");
    const workOrder = { ...maintenance.orders[0]!, unitId: room.id, location: "Room A001", status: "assigned" as const };
    expect(evaluateSampleRoomReadiness({ room, verificationRound: initialVerificationRound, housekeepingTasks: housekeeping.tasks, maintenanceOrders: [workOrder] }).blockers).toContain("maintenance_not_clear");
  });
  it("matches legacy maintenance locations exactly and never by partial room-code substring", () => {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    const room = sampleRooms.find((item) => item.id === "A001")!;
    const legacyOrder = { ...maintenance.orders[0]! };
    delete legacyOrder.unitId;
    const similarlyNamedRoomOrder = { ...legacyOrder, location: "A0010", status: "assigned" as const };
    const exactLegacyRoomOrder = { ...similarlyNamedRoomOrder, location: " a001 " };
    const safe = evaluateSampleRoomReadiness({
      room, verificationRound: initialVerificationRound,
      housekeepingTasks: housekeeping.tasks, maintenanceOrders: [similarlyNamedRoomOrder],
    });
    expect(safe.blockers).not.toContain("maintenance_not_clear");
    const blocked = evaluateSampleRoomReadiness({
      room, verificationRound: initialVerificationRound,
      housekeepingTasks: housekeeping.tasks, maintenanceOrders: [exactLegacyRoomOrder],
    });
    expect(blocked.blockers).toContain("maintenance_not_clear");
  });
  it("blocks unapproved inventory rounds, unresolved findings, critical findings and DND", () => {
    const result = evaluateRoomReleaseGate({ ...ready, inventoryApproved: false, unresolvedInventoryFindings: 1, criticalFindings: 1, doNotDisturb: true });
    expect(result.blockers).toEqual(["physical_inventory_not_approved", "inventory_findings_unresolved", "critical_inventory_findings", "do_not_disturb_active"]);
  });
});
