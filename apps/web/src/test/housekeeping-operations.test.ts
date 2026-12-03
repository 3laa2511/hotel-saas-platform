import { describe, expect, it } from "vitest";
import { getOpenHousekeepingDefectCount, buildDepartureCleaningTasks, canCompleteHousekeepingTask, canEditHousekeepingChecklist, canEmployeePerformHousekeepingAction, canTransitionHousekeeping, createHousekeepingFixture, filterHousekeepingTasksForEmployee, getHousekeepingStateForTaskStatus, getRoomHousekeepingStateFromTasks, isHousekeepingDefectResolved } from "@/fixtures/housekeeping-operations";

describe("housekeeping task and inspection workflow", () => {
  it("requires checklist completion before a task can be completed", () => {
    const { tasks } = createHousekeepingFixture();
    expect(canCompleteHousekeepingTask(tasks[0]!)).toBe(false);
    expect(canCompleteHousekeepingTask({ ...tasks[0]!, checklist: tasks[0]!.checklist.map((item) => ({ ...item, done: true })) })).toBe(true);
  });
  it("limits an employee to directly assigned housekeeping tasks", () => {
    const { tasks } = createHousekeepingFixture();
    const visible = filterHousekeepingTasksForEmployee(tasks, "EMP-A", (assignee) => assignee === "Sample Attendant A" ? "EMP-A" : assignee === "Sample Attendant B" ? "EMP-B" : "EMP-C");
    expect(visible.map((task) => task.id)).toEqual(["HK-26001", "HK-26004"]);
    expect(filterHousekeepingTasksForEmployee(tasks, "")).toEqual([]);
  });
  it("allows an attendant to start and complete only their own assigned task", () => {
    const { tasks } = createHousekeepingFixture();
    const resolve = (assignee: string | undefined) => assignee === "Sample Attendant A" ? "EMP-A" : assignee === "Sample Attendant B" ? "EMP-B" : "EMP-C";
    const ownInProgress = tasks[0]!;
    const completedChecklist = { ...ownInProgress, checklist: ownInProgress.checklist.map((item) => ({ ...item, done: true })) };
    expect(canEmployeePerformHousekeepingAction(ownInProgress, "EMP-A", "checklist", resolve)).toBe(true);
    expect(canEmployeePerformHousekeepingAction(completedChecklist, "EMP-A", "complete", resolve)).toBe(true);
    expect(canEmployeePerformHousekeepingAction(ownInProgress, "EMP-B", "complete", resolve)).toBe(false);
    expect(canEmployeePerformHousekeepingAction({ ...completedChecklist, status: "assigned" }, "EMP-A", "start", resolve)).toBe(true);
    expect(canEmployeePerformHousekeepingAction({ ...completedChecklist, status: "assigned" }, "EMP-B", "start", resolve)).toBe(false);
  });

  it("allows an attendant to submit completed work for inspection but not approve it", () => {
    const { tasks } = createHousekeepingFixture();
    const resolve = (assignee: string | undefined) => assignee === "Sample Attendant A" ? "EMP-A" : "EMP-B";
    expect(canEmployeePerformHousekeepingAction({ ...tasks[0]!, status: "completed" }, "EMP-A", "submitInspection", resolve)).toBe(true);
    expect(canEmployeePerformHousekeepingAction({ ...tasks[0]!, status: "awaitingInspection" }, "EMP-A", "submitInspection", resolve)).toBe(false);
  });

  it("does not let attendants approve inspections, request recleans, defer or refuse service", () => {
    const { tasks } = createHousekeepingFixture();
    const resolve = (assignee: string | undefined) => assignee === "Sample Attendant A" ? "EMP-A" : "EMP-B";
    const ownTask = tasks[0]!;
    expect(canEmployeePerformHousekeepingAction({ ...ownTask, status: "awaitingInspection" }, "EMP-A", "complete", resolve)).toBe(false);
    expect(canEmployeePerformHousekeepingAction({ ...ownTask, status: "recleanRequired" }, "EMP-A", "start", resolve)).toBe(false);
    expect(canEmployeePerformHousekeepingAction({ ...ownTask, status: "deferred" }, "EMP-A", "start", resolve)).toBe(false);
    expect(canEmployeePerformHousekeepingAction({ ...ownTask, status: "serviceRefused" }, "EMP-A", "start", resolve)).toBe(false);
    expect(canEmployeePerformHousekeepingAction(ownTask, "", "checklist", resolve)).toBe(false);
  });

  it("queues unassigned departure cleaning after checkout and is idempotent", () => {
    const created = buildDepartureCleaningTasks({
      reservationId: "RSV-NEW", roomIds: ["R-101", "R-102", "R-101"], existingTasks: [], at: "2026-12-02T10:00:00.000Z",
    });
    expect(created).toHaveLength(2);
    expect(created.map((task) => task.roomId)).toEqual(["R-101", "R-102"]);
    expect(created.every((task) => task.status === "queued" && task.assignee === undefined && task.type === "departureClean")).toBe(true);
    expect(created[0]?.events[0]?.actor).toBe("Front Desk");
    expect(buildDepartureCleaningTasks({ reservationId: "RSV-NEW", roomIds: ["R-101", "R-102"], existingTasks: created })).toEqual([]);
  });

  it("queues a distinct cleaning task for a room released by a room move", () => {
    const created = buildDepartureCleaningTasks({
      reservationId: "RSV-MOVE",
      roomIds: ["R-101"],
      existingTasks: [],
      trigger: "roomMove",
      triggerReference: "2026-12-02-4",
      at: "2026-12-02T11:00:00.000Z",
    });
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      id: "HK-MOVE-RSV-MOVE-R-101-2026-12-02-4",
      roomId: "R-101",
      type: "departureClean",
      status: "queued",
      notes: "Created after room move from reservation RSV-MOVE",
    });
    expect(created[0]?.events[0]?.action).toBe("Cleaning queued for room released by a room move");
    expect(buildDepartureCleaningTasks({
      reservationId: "RSV-MOVE",
      roomIds: ["R-101"],
      existingTasks: created,
      trigger: "roomMove",
      triggerReference: "2026-12-02-4",
    })).toEqual([]);
  });

  it("creates a fresh room-move task for a later move after the earlier task passed", () => {
    const first = buildDepartureCleaningTasks({ reservationId: "RSV-MOVE", roomIds: ["R-101"], existingTasks: [], trigger: "roomMove", triggerReference: "2026-12-02-4" });
    const completed = first.map((task) => ({ ...task, status: "passed" as const }));
    const second = buildDepartureCleaningTasks({ reservationId: "RSV-MOVE", roomIds: ["R-101"], existingTasks: completed, trigger: "roomMove", triggerReference: "2026-12-03-8" });
    expect(second).toHaveLength(1);
    expect(second[0]?.id).toBe("HK-MOVE-RSV-MOVE-R-101-2026-12-03-8");
  });

  it("does not duplicate an active departure-clean task already queued for the room", () => {
    const { tasks } = createHousekeepingFixture();
    const created = buildDepartureCleaningTasks({ reservationId: "RSV-NEW", roomIds: ["0101", "0102"], existingTasks: tasks });
    expect(created.map((task) => task.roomId)).toEqual(["0102"]);
  });

  it("does not allow a completed room-cleaning task to bypass supervisor inspection", () => {
    expect(canTransitionHousekeeping("completed", "passed")).toBe(false);
    expect(canTransitionHousekeeping("completed", "awaitingInspection")).toBe(true);
    expect(canTransitionHousekeeping("awaitingInspection", "passed")).toBe(true);
  });

  it("locks checklists after work leaves assigned or in-progress states", () => {
    expect(canEditHousekeepingChecklist("queued")).toBe(false);
    expect(canEditHousekeepingChecklist("assigned")).toBe(true);
    expect(canEditHousekeepingChecklist("inProgress")).toBe(true);
    expect(canEditHousekeepingChecklist("completed")).toBe(false);
    expect(canEditHousekeepingChecklist("awaitingInspection")).toBe(false);
    expect(canEditHousekeepingChecklist("passed")).toBe(false);
  });

  it("requires inspection after cleaning before a room is marked passed", () => {
    expect(canTransitionHousekeeping("inProgress", "passed")).toBe(false);
    expect(canTransitionHousekeeping("completed", "awaitingInspection")).toBe(true);
    expect(canTransitionHousekeeping("awaitingInspection", "passed")).toBe(true);
    expect(canTransitionHousekeeping("awaitingInspection", "recleanRequired")).toBe(true);
  });
  it("keeps a room dirty until every housekeeping task has passed inspection", () => {
    const { tasks } = createHousekeepingFixture();
    const roomTasks = [
      { ...tasks[0]!, roomId: "R-101", status: "passed" as const },
      { ...tasks[1]!, roomId: "R-101", status: "assigned" as const },
    ];
    expect(getRoomHousekeepingStateFromTasks(roomTasks, "R-101")).toBe("dirty");
    expect(getRoomHousekeepingStateFromTasks(roomTasks.map((task) => ({ ...task, status: "passed" as const })), "R-101")).toBe("clean");
    expect(getRoomHousekeepingStateFromTasks(roomTasks.map((task) => ({ ...task, status: "awaitingInspection" as const })), "R-101")).toBe("inspection");
    expect(getRoomHousekeepingStateFromTasks([
      { ...roomTasks[0]!, status: "awaitingInspection" },
      { ...roomTasks[1]!, status: "queued" },
    ], "R-101")).toBe("dirty");
    expect(getRoomHousekeepingStateFromTasks([
      { ...roomTasks[0]!, status: "awaitingInspection" },
      { ...roomTasks[1]!, status: "assigned" },
    ], "R-101")).toBe("dirty");
    expect(getRoomHousekeepingStateFromTasks([
      { ...roomTasks[0]!, status: "awaitingInspection" },
      { ...roomTasks[1]!, status: "inProgress" },
    ], "R-101")).toBe("inProgress");
    expect(getRoomHousekeepingStateFromTasks([], "R-101")).toBeUndefined();
  });

  it("maps task transitions to housekeeping only, without changing occupancy or maintenance", () => {
    expect(getHousekeepingStateForTaskStatus("inProgress")).toBe("inProgress");
    expect(getHousekeepingStateForTaskStatus("completed")).toBe("inspection");
    expect(getHousekeepingStateForTaskStatus("awaitingInspection")).toBe("inspection");
    expect(getHousekeepingStateForTaskStatus("passed")).toBe("clean");
    expect(getHousekeepingStateForTaskStatus("recleanRequired")).toBe("dirty");
    expect(getHousekeepingStateForTaskStatus("deferred")).toBeUndefined();
    expect(getHousekeepingStateForTaskStatus("serviceRefused")).toBeUndefined();
  });
  it("supports DND and deferred service as explicit outcomes", () => {
    expect(canTransitionHousekeeping("assigned", "serviceRefused")).toBe(true);
    expect(canTransitionHousekeeping("inProgress", "deferred")).toBe(true);
  });
  it("resolves a maintenance-referred defect only when its linked work order is closed", () => {
    const defect = { id: "DEF-1", status: "referred" as const, workOrderId: "WO-1" };
    expect(isHousekeepingDefectResolved(defect, [{ id: "WO-1", status: "inProgress" }])).toBe(false);
    expect(isHousekeepingDefectResolved(defect, [{ id: "WO-1", status: "cancelled" }])).toBe(false);
    expect(isHousekeepingDefectResolved(defect, [{ id: "WO-2", status: "closed" }])).toBe(false);
    expect(isHousekeepingDefectResolved(defect, [{ id: "WO-1", status: "closed" }])).toBe(true);
    expect(isHousekeepingDefectResolved({ status: "closed" }, [])).toBe(true);
    expect(isHousekeepingDefectResolved({ status: "closed", workOrderId: "WO-1" }, [{ id: "WO-1", status: "inProgress" }])).toBe(false);
    expect(isHousekeepingDefectResolved({ status: "closed", workOrderId: "WO-1" }, [{ id: "WO-1", status: "closed" }])).toBe(true);
    expect(isHousekeepingDefectResolved({ status: "reported" }, [])).toBe(false);
  });

  it("excludes a maintenance-referred defect from the open count only after its linked work order closes", () => {
    const defects = [
      { id: "DEF-1", taskId: "HK-1", description: "Referred defect", severity: "high" as const, status: "referred" as const, owner: "maintenance" as const, workOrderId: "WO-1" },
      { id: "DEF-2", taskId: "HK-2", description: "Cancelled repair", severity: "moderate" as const, status: "referred" as const, owner: "maintenance" as const, workOrderId: "WO-2" },
      { id: "DEF-3", taskId: "HK-3", description: "Closed manually", severity: "low" as const, status: "closed" as const, owner: "quality" as const },
    ];
    expect(getOpenHousekeepingDefectCount(defects, [
      { id: "WO-1", status: "inProgress" },
      { id: "WO-2", status: "cancelled" },
    ])).toBe(2);
    expect(getOpenHousekeepingDefectCount(defects, [
      { id: "WO-1", status: "closed" },
      { id: "WO-2", status: "cancelled" },
    ])).toBe(1);
  });

  it("retains a defect record linked to the source housekeeping task", () => {
    const { defects } = createHousekeepingFixture();
    expect(defects.every((item) => item.taskId.startsWith("HK-"))).toBe(true);
    expect(defects[0]?.owner).toBe("maintenance");
  });
});
