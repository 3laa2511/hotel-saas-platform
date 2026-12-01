import { describe, expect, it } from "vitest";
import { canCompleteHousekeepingTask, canTransitionHousekeeping, createHousekeepingFixture, getHousekeepingStateForTaskStatus } from "@/fixtures/housekeeping-operations";

describe("housekeeping task and inspection workflow", () => {
  it("requires checklist completion before a task can be completed", () => {
    const { tasks } = createHousekeepingFixture();
    expect(canCompleteHousekeepingTask(tasks[0]!)).toBe(false);
    expect(canCompleteHousekeepingTask({ ...tasks[0]!, checklist: tasks[0]!.checklist.map((item) => ({ ...item, done: true })) })).toBe(true);
  });
  it("requires inspection after cleaning before a room is marked passed", () => {
    expect(canTransitionHousekeeping("inProgress", "passed")).toBe(false);
    expect(canTransitionHousekeeping("completed", "awaitingInspection")).toBe(true);
    expect(canTransitionHousekeeping("awaitingInspection", "passed")).toBe(true);
    expect(canTransitionHousekeeping("awaitingInspection", "recleanRequired")).toBe(true);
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
  it("retains a defect record linked to the source housekeeping task", () => {
    const { defects } = createHousekeepingFixture();
    expect(defects.every((item) => item.taskId.startsWith("HK-"))).toBe(true);
    expect(defects[0]?.owner).toBe("maintenance");
  });
});
