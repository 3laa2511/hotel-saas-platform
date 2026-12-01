import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import type { HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder } from "@/fixtures/maintenance-operations";
import type { StaffTaskPriority, StaffTaskStatus, StaffWorkTask } from "@/fixtures/staff-work";

type SourceProjectionInput = {
  propertyId: string;
  housekeepingTasks: readonly HousekeepingTask[];
  maintenanceOrders: readonly WorkOrder[];
};

function housekeepingStatus(status: HousekeepingTask["status"]): StaffTaskStatus {
  switch (status) {
    case "queued":
    case "assigned": return "assigned";
    case "inProgress": return "inProgress";
    case "completed":
    case "awaitingInspection": return "completed";
    case "passed": return "verified";
    case "recleanRequired":
    case "deferred": return "blocked";
    case "serviceRefused": return "cancelled";
  }
}
function maintenanceStatus(status: WorkOrder["status"]): StaffTaskStatus {
  switch (status) {
    case "reported":
    case "triaged":
    case "approved":
    case "assigned": return "assigned";
    case "inProgress": return "inProgress";
    case "waitingParts": return "blocked";
    case "review": return "completed";
    case "closed": return "verified";
    case "cancelled": return "cancelled";
  }
}
function priority(value: "urgent" | "high" | "normal" | "low"): StaffTaskPriority { return value; }
function createdAt(events: readonly { at: string }[]): string {
  const first = events[0]?.at;
  if (!first) return "2026-12-01T00:00:00.000Z";
  const parsed = new Date(first);
  return Number.isNaN(parsed.getTime()) ? "2026-12-01T00:00:00.000Z" : parsed.toISOString();
}

/** Stable, read-through projections. Source module records remain authoritative for lifecycle changes. */
export function createOperationalStaffTaskProjections(input: SourceProjectionInput): StaffWorkTask[] {
  if (input.propertyId !== DEMO_PILOT_PROPERTY_ID) return [];
  const housekeeping = input.housekeepingTasks.map((task): StaffWorkTask => ({
    id: "SOURCE-HK-" + task.id,
    propertyId: input.propertyId,
    source: "housekeeping",
    sourceReference: task.id,
    title: ({
      departureClean: "تنظيف مغادرة",
      stayover: "خدمة أثناء الإقامة",
      arrivalPrep: "تجهيز وصول",
      deepClean: "تنظيف عميق",
      inspection: "فحص غرفة",
      publicArea: "تنظيف منطقة عامة",
    })[task.type],
    description: task.notes || task.checklist.map((item) => item.label.en).join(" · "),
    location: task.roomId ? "Room " + task.roomId : task.area || "Public area",
    priority: priority(task.priority),
    targetDepartmentId: "PILOT-HK",
    reportedByEmployeeId: "SYSTEM",
    status: housekeepingStatus(task.status),
    ...(task.dueAt ? { dueAt: task.dueAt } : {}),
    createdAt: createdAt(task.events),
    events: task.events.map((event, index) => ({
      id: "SOURCE-HK-" + task.id + "-E" + index,
      action: event.action,
      actorEmployeeId: "SYSTEM",
      at: createdAt([event]),
      ...(event.reason ? { note: event.reason } : {}),
    })),
  }));
  const maintenance = input.maintenanceOrders.map((order): StaffWorkTask => ({
    id: "SOURCE-WO-" + order.id,
    propertyId: input.propertyId,
    source: "maintenance",
    sourceReference: order.id,
    title: order.issue,
    description: [order.diagnosis, order.workPerformed].filter(Boolean).join(" · "),
    location: order.location,
    priority: priority(order.priority),
    targetDepartmentId: "PILOT-ENG",
    reportedByEmployeeId: "SYSTEM",
    status: maintenanceStatus(order.status),
    ...(order.dueDate ? { dueAt: order.dueDate } : {}),
    createdAt: createdAt(order.events),
    events: order.events.map((event, index) => ({
      id: "SOURCE-WO-" + order.id + "-E" + index,
      action: event.action,
      actorEmployeeId: "SYSTEM",
      at: createdAt([event]),
      ...(event.reason ? { note: event.reason } : {}),
    })),
  }));
  return [...housekeeping, ...maintenance];
}
