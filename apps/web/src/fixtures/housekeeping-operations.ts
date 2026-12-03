export type HousekeepingTaskType = "departureClean" | "stayover" | "arrivalPrep" | "deepClean" | "inspection" | "publicArea";
export type HousekeepingPriority = "urgent" | "high" | "normal" | "low";
export type HousekeepingStatus = "queued" | "assigned" | "inProgress" | "completed" | "awaitingInspection" | "passed" | "recleanRequired" | "deferred" | "serviceRefused";
export interface HousekeepingChecklistItem { id: string; label: { ar: string; en: string }; required: boolean; done: boolean; }
export interface HousekeepingEvent { id: string; action: string; reason?: string; at: string; actor: string; }
export interface HousekeepingTask {
  id: string; roomId?: string; area?: string; originGuestServiceRequestId?: string; type: HousekeepingTaskType; priority: HousekeepingPriority;
  status: HousekeepingStatus; assignee?: string | undefined; assignedEmployeeId?: string | undefined; dueAt?: string; inspectionRequired: boolean;
  dnd: boolean; checklistVersion: string; checklist: HousekeepingChecklistItem[];
  notes: string; events: HousekeepingEvent[];
}
export interface HousekeepingDefect {
  id: string; taskId: string; roomId?: string; description: string;
  severity: "critical" | "high" | "moderate" | "low" | "observation";
  status: "reported" | "triaged" | "referred" | "closed"; owner: "maintenance" | "safety" | "quality" | "housekeeping"; workOrderId?: string | undefined;
}

/** A maintenance referral is resolved only after its linked work order is closed.
 * Cancelling a work order does not prove that the underlying defect was repaired.
 */
export function isHousekeepingDefectResolved(
  defect: Pick<HousekeepingDefect, "status" | "workOrderId">,
  maintenanceOrders: readonly { id: string; status: string }[],
): boolean {
  // A linked maintenance order is authoritative even if a stale defect flag says "closed".
  if (defect.workOrderId) {
    return maintenanceOrders.some((order) => order.id === defect.workOrderId && order.status === "closed");
  }
  return defect.status === "closed";
}

/** Counts unresolved defects using the linked maintenance outcome, not the stale referral label. */
export function getOpenHousekeepingDefectCount(
  defects: readonly HousekeepingDefect[],
  maintenanceOrders: readonly { id: string; status: string }[],
): number {
  return defects.filter((defect) => !isHousekeepingDefectResolved(defect, maintenanceOrders)).length;
}

export const HOUSEKEEPING_TRANSITIONS: Record<HousekeepingStatus, readonly HousekeepingStatus[]> = {
  queued: ["assigned", "deferred", "serviceRefused"],
  assigned: ["inProgress", "deferred", "serviceRefused"],
  inProgress: ["completed", "deferred", "serviceRefused"],
  completed: ["awaitingInspection"],
  awaitingInspection: ["passed", "recleanRequired"],
  passed: [], recleanRequired: ["assigned", "inProgress"],
  deferred: ["assigned", "inProgress"], serviceRefused: ["assigned"],
};
/** Checklist edits are allowed only while work is assigned or actively in progress. */
export function canEditHousekeepingChecklist(status: HousekeepingStatus): boolean {
  return status === "assigned" || status === "inProgress";
}
export function canTransitionHousekeeping(from: HousekeepingStatus, to: HousekeepingStatus): boolean {
  return HOUSEKEEPING_TRANSITIONS[from].includes(to);
}
/** A room is clean only when every housekeeping task for that room has passed inspection. */
export function getRoomHousekeepingStateFromTasks(
  tasks: readonly HousekeepingTask[],
  roomId: string,
): "clean" | "dirty" | "inspection" | "inProgress" | undefined {
  const roomTasks = tasks.filter((task) => task.roomId === roomId);
  if (roomTasks.length === 0) return undefined;
  if (roomTasks.some((task) => task.status === "recleanRequired")) return "dirty";
  if (roomTasks.some((task) => task.status === "inProgress")) return "inProgress";
  // An inspection cannot represent the whole room while another task is still queued,
  // assigned, deferred or refused; all outstanding work must be resolved first.
  if (roomTasks.some((task) => ["queued", "assigned", "deferred", "serviceRefused"].includes(task.status))) return "dirty";
  if (roomTasks.some((task) => task.status === "completed" || task.status === "awaitingInspection")) return "inspection";
  return roomTasks.every((task) => task.status === "passed") ? "clean" : "dirty";
}

export function getHousekeepingStateForTaskStatus(status: HousekeepingStatus): "clean" | "dirty" | "inspection" | "inProgress" | undefined {
  if (status === "inProgress") return "inProgress";
  if (status === "completed" || status === "awaitingInspection") return "inspection";
  if (status === "passed") return "clean";
  if (status === "recleanRequired") return "dirty";
  return undefined;
}
/** Creates one unassigned departure-clean task per checked-out room, without duplicating active room work. */
export function buildDepartureCleaningTasks(input: {
  reservationId: string;
  roomIds: readonly string[];
  existingTasks: readonly HousekeepingTask[];
  at?: string;
  trigger?: "checkout" | "roomMove";
  triggerReference?: string;
}): HousekeepingTask[] {
  if (!input.reservationId.trim()) return [];
  const trigger = input.trigger ?? "checkout";
  const roomIds = [...new Set(input.roomIds.filter(Boolean))];
  return roomIds.flatMap((roomId) => {
    const triggerSuffix = trigger === "roomMove" && input.triggerReference ? "-" + input.triggerReference.replace(/[^a-zA-Z0-9-]/g, "-") : "";
    const id = (trigger === "roomMove" ? "HK-MOVE-" : "HK-DEP-") + input.reservationId + "-" + roomId + triggerSuffix;
    const alreadyQueuedForStay = input.existingTasks.some((task) => task.id === id);
    const activeDepartureTask = input.existingTasks.some((task) =>
      task.roomId === roomId && task.type === "departureClean"
      && task.status !== "passed" && task.status !== "serviceRefused",
    );
    if (alreadyQueuedForStay || activeDepartureTask) return [];
    return [{
      id, roomId, type: "departureClean" as const, status: "queued" as const, assignee: undefined,
      priority: "high" as const, inspectionRequired: true, dnd: false, checklistVersion: "HK-ROOM-v1",
      checklist: [
        item("bed", "تجهيز السرير والبياضات", "Bed and linen reset"),
        item("bath", "تنظيف وتعقيم الحمام", "Clean and sanitize bathroom"),
        item("surfaces", "تنظيف الأسطح والأرضيات", "Clean surfaces and floors"),
        item("amenities", "تجديد المستلزمات", "Replenish amenities"),
        item("safety", "مراجعة الملاحظات الظاهرة", "Review visible safety observations"),
      ],
      notes: (trigger === "roomMove" ? "Created after room move from reservation " : "Created after checkout of reservation ") + input.reservationId,
      events: [{ id: id + "-E1", at: input.at ?? new Date().toISOString(), actor: "Front Desk", action: trigger === "roomMove" ? "Cleaning queued for room released by a room move" : "Departure cleaning queued after checkout" }],
    }];
  });
}

/** Employee actions are restricted to their own assigned task and the attendant lifecycle. */
export function canEmployeePerformHousekeepingAction(
  task: HousekeepingTask,
  employeeId: string,
  action: "checklist" | "start" | "complete" | "submitInspection",
  resolveAssigneeId?: (assignee: string | undefined) => string | undefined,
): boolean {
  if (!employeeId) return false;
  const assignedEmployeeId = task.assignedEmployeeId ?? resolveAssigneeId?.(task.assignee);
  if (assignedEmployeeId !== employeeId) return false;
  if (action === "checklist") return canEditHousekeepingChecklist(task.status);
  if (action === "start") return task.status === "assigned";
  if (action === "complete") return task.status === "inProgress" && canCompleteHousekeepingTask(task);
  return task.status === "completed";
}

export function canCompleteHousekeepingTask(task: HousekeepingTask): boolean {
  return task.checklist.filter((item) => item.required).every((item) => item.done);
}

/** Employee task list: only directly assigned work is visible; managers use the full property queue. */
export function filterHousekeepingTasksForEmployee(
  tasks: readonly HousekeepingTask[],
  employeeId: string,
  resolveAssigneeId?: (assignee: string | undefined) => string | undefined,
): HousekeepingTask[] {
  if (!employeeId) return [];
  return tasks.filter((task) =>
    (task.assignedEmployeeId ?? resolveAssigneeId?.(task.assignee)) === employeeId,
  );
}
const item = (id: string, ar: string, en: string, done = false): HousekeepingChecklistItem => ({ id, label: { ar, en }, required: true, done });
const task = (id: string, roomId: string, type: HousekeepingTaskType, status: HousekeepingStatus, assignee: string, priority: HousekeepingPriority, checklist: HousekeepingChecklistItem[]): HousekeepingTask => ({
  id, roomId, type, status, assignee, priority, inspectionRequired: true, dnd: false, checklistVersion: "HK-ROOM-v1",
  checklist, notes: "", events: [{ id: id + "-E1", at: "2026-12-01T08:00", actor: "Sample Supervisor", action: "Task created — sample" }],
});
export function createHousekeepingFixture() {
  const tasks: HousekeepingTask[] = [
    task("HK-26001", "0101", "departureClean", "inProgress", "Sample Attendant A", "high", [
      item("bed", "تجهيز السرير والبياضات", "Bed and linen reset", true),
      item("bath", "تنظيف وتعقيم الحمام", "Clean and sanitize bathroom", true),
      item("surfaces", "تنظيف الأسطح والأرضيات", "Clean surfaces and floors", false),
      item("amenities", "تجديد المستلزمات", "Replenish amenities", false),
      item("safety", "مراجعة الملاحظات الظاهرة", "Review visible safety observations", false),
    ]),
    task("HK-26002", "0102", "stayover", "assigned", "Sample Attendant B", "normal", [
      item("towels", "تجديد المناشف", "Refresh towels"),
      item("amenities", "تجديد المستلزمات", "Replenish amenities"),
      item("surfaces", "تنظيف الأسطح", "Clean surfaces"),
    ]),
    task("HK-26003", "A001", "arrivalPrep", "passed", "Sample Attendant C", "urgent", [
      item("bed", "تجهيز السرير", "Prepare bed", true),
      item("bath", "فحص الحمام", "Inspect bathroom", true),
      item("amenities", "تجهيز المستلزمات", "Prepare amenities", true),
      item("final", "مراجعة التجهيز النهائي", "Final room setup check", true),
    ]),
    task("HK-26004", "0202", "deepClean", "queued", "Sample Attendant A", "normal", [
      item("deep", "تنظيف عميق حسب القائمة", "Deep clean per checklist"),
      item("fixtures", "فحص التجهيزات", "Check fixtures"),
      item("linen", "مراجعة البياضات", "Review linen"),
    ]),
    task("HK-26005", "", "publicArea", "assigned", "Sample Attendant B", "low", [
      item("lobby", "تنظيف منطقة الاستقبال", "Clean reception area"),
      item("restroom", "فحص دورات المياه العامة", "Inspect public restrooms"),
    ]),
  ];
  tasks[2]!.dnd = false;
  const defects: HousekeepingDefect[] = [
    { id: "DEF-26001", taskId: "HK-26004", roomId: "0202", description: "Sample visible fixture defect", severity: "moderate", status: "referred", owner: "maintenance" },
  ];
  return { tasks, defects, attendants: ["Sample Attendant A", "Sample Attendant B", "Sample Attendant C", "Sample Inspector"] };
}
