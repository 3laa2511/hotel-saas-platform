import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import type { HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder } from "@/fixtures/maintenance-operations";
import type { GuestServiceRequest } from "@/fixtures/guest-services";
import type { GuestComplaint } from "@/fixtures/guest-complaints";
import { resolvePropertyEmployeeId, type StaffTaskPriority, type StaffTaskStatus, type StaffWorkTask } from "@/fixtures/staff-work";

type SourceProjectionInput = {
  propertyId: string;
  housekeepingTasks: readonly HousekeepingTask[];
  maintenanceOrders: readonly WorkOrder[];
  guestServiceRequests?: readonly GuestServiceRequest[];
  guestComplaints?: readonly GuestComplaint[];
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

function guestServiceStatus(status: GuestServiceRequest["status"]): StaffTaskStatus {
  switch (status) {
    case "submitted": return "assigned";
    case "acknowledged": return "accepted";
    case "inProgress": return "inProgress";
    case "waitingForGuest": return "blocked";
    case "completed": return "completed";
    case "declined":
    case "cancelled": return "cancelled";
  }
}
function complaintStatus(status: GuestComplaint["status"]): StaffTaskStatus {
  switch (status) {
    case "received":
    case "triaged":
    case "assigned": return "assigned";
    case "investigating":
    case "reopened":
    case "actionInProgress": return "inProgress";
    case "awaitingInformation":
    case "pendingGuestResponse": return "blocked";
    case "resolved": return "completed";
    case "closed": return "verified";
  }
}
function guestDepartment(department: GuestServiceRequest["department"]): "PILOT-FRONT" | "PILOT-HK" | "PILOT-ENG" | "PILOT-FNB" | "PILOT-GUEST" {
  switch (department) {
    case "frontOffice": return "PILOT-FRONT";
    case "housekeeping": return "PILOT-HK";
    case "maintenance": return "PILOT-ENG";
    case "foodBeverage": return "PILOT-FNB";
    case "guestRelations": return "PILOT-GUEST";
  }
}
function complaintDepartment(department: string): "PILOT-FRONT" | "PILOT-HK" | "PILOT-ENG" | "PILOT-FNB" | "PILOT-GUEST" {
  const normalized = department.trim().toLowerCase();
  if (normalized.includes("house")) return "PILOT-HK";
  if (normalized.includes("maint") || normalized.includes("engineer")) return "PILOT-ENG";
  if (normalized.includes("food") || normalized.includes("beverage") || normalized.includes("kitchen")) return "PILOT-FNB";
  if (normalized.includes("front") || normalized.includes("finance") || normalized.includes("billing")) return "PILOT-FRONT";
  return "PILOT-GUEST";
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
    ...(task.assignedEmployeeId ? { assignedEmployeeId: task.assignedEmployeeId } : {}),
    reportedByEmployeeId: "SYSTEM",
    status: housekeepingStatus(task.status),
    ...(task.dueAt ? { dueAt: task.dueAt } : {}),
    createdAt: createdAt(task.events),
    events: task.events.map((event, index) => ({
      id: "SOURCE-HK-" + task.id + "-E" + index,
      action: event.action,
      actorEmployeeId: resolvePropertyEmployeeId(input.propertyId, event.actor) ?? "SYSTEM",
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
    ...(order.assignedEmployeeId ? { assignedEmployeeId: order.assignedEmployeeId } : {}),
    reportedByEmployeeId: "SYSTEM",
    status: maintenanceStatus(order.status),
    ...(order.dueDate ? { dueAt: order.dueDate } : {}),
    createdAt: createdAt(order.events),
    events: order.events.map((event, index) => ({
      id: "SOURCE-WO-" + order.id + "-E" + index,
      action: event.action,
      actorEmployeeId: resolvePropertyEmployeeId(input.propertyId, event.actor) ?? "SYSTEM",
      at: createdAt([event]),
      ...(event.reason ? { note: event.reason } : {}),
    })),
  }));
  // Once the department task is assigned, it becomes the employee's single actionable work item.
  // Keep the guest request visible in My Work until that hand-off is complete.
  const assignedLinkedRequestIds = new Set([
    ...input.housekeepingTasks.filter((task) => task.originGuestServiceRequestId && task.assignedEmployeeId).map((task) => task.originGuestServiceRequestId!),
    ...input.maintenanceOrders.filter((order) => order.originGuestServiceRequestId && order.assignedEmployeeId).map((order) => order.originGuestServiceRequestId!),
  ]);
  const guestRequests = (input.guestServiceRequests ?? [])
    .filter((request) => request.propertyId === input.propertyId && !assignedLinkedRequestIds.has(request.id))
    .map((request): StaffWorkTask => ({
    id: "SOURCE-GS-" + request.id,
    propertyId: request.propertyId,
    source: "guestRequest",
    sourceReference: request.id,
    title: request.service,
    description: request.guestNote?.trim() || "Guest service request",
    location: "Room " + request.roomLabel,
    priority: priority(request.priority),
    targetDepartmentId: guestDepartment(request.department),
    ...(request.assigneeEmployeeId ? { assignedEmployeeId: request.assigneeEmployeeId } : {}),
    reportedByEmployeeId: "SYSTEM",
    status: guestServiceStatus(request.status),
    createdAt: createdAt(request.events),
    events: request.events.map((event, index) => ({
      id: "SOURCE-GS-" + request.id + "-E" + index,
      action: event.action,
      actorEmployeeId: resolvePropertyEmployeeId(input.propertyId, event.actor) ?? "SYSTEM",
      at: createdAt([event]),
    })),
  }));
  const complaints = (input.guestComplaints ?? [])
    .filter((complaint) => complaint.propertyId === input.propertyId)
    .map((complaint): StaffWorkTask => ({
    id: "SOURCE-GC-" + complaint.id,
    propertyId: complaint.propertyId,
    source: "guestRequest",
    sourceReference: complaint.id,
    title: complaint.summary,
    description: complaint.description,
    location: "Guest complaint · " + complaint.category,
    priority: complaint.severity === "critical" ? "urgent" : complaint.severity === "high" ? "high" : complaint.severity === "moderate" ? "normal" : "low",
    targetDepartmentId: complaintDepartment(complaint.department),
    ...(resolvePropertyEmployeeId(input.propertyId, complaint.owner) ? { assignedEmployeeId: resolvePropertyEmployeeId(input.propertyId, complaint.owner)! } : {}),
    reportedByEmployeeId: "SYSTEM",
    status: complaintStatus(complaint.status),
    createdAt: createdAt(complaint.events),
    events: complaint.events.map((event, index) => ({
      id: "SOURCE-GC-" + complaint.id + "-E" + index,
      action: event.action,
      actorEmployeeId: "SYSTEM",
      at: createdAt([event]),
    })),
  }));
  return [...housekeeping, ...maintenance, ...guestRequests, ...complaints];
}
