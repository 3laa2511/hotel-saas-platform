/**
 * Guest request lifecycle and cross-module routing builders.
 * Implementations remain fixture-backed until the API phase.
 */
import type { GuestServiceRequest } from "@/fixtures/guest-services";
import type { HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder } from "@/fixtures/maintenance-operations";

export {
  canCompleteGuestService,
  canDeclineGuestService,
  canEscalateGuestService,
  canGuestCancelGuestService,
  canTransitionGuestService,
  createGuestServiceFixture,
  getGuestServiceFolioLinkState,
  getSampleGuestStayContext,
  guestServiceSlaState,
  GUEST_SERVICE_ASSIGNEES,
  GUEST_SERVICE_CATALOG,
  GUEST_SERVICE_TEAM,
} from "@/fixtures/guest-services";
export type {
  GuestServiceDepartment,
  GuestServiceEvent,
  GuestServiceFolioLinkState,
  GuestServiceRequest,
  GuestServiceStatus,
  GuestStayContext,
} from "@/fixtures/guest-services";

export type GuestServiceOperationalTask =
  | { type: "housekeeping"; task: HousekeepingTask }
  | { type: "maintenance"; task: WorkOrder };

/** Builds a department task only when the request resolves to a real unit in the active property's inventory. */
export function buildGuestServiceOperationalTask(input: {
  request: GuestServiceRequest;
  roomId: string;
  roomCode: string;
  createdAt: string;
}): GuestServiceOperationalTask | null {
  const { request } = input;
  if (!input.roomId.trim() || !input.roomCode.trim()) return null;
  const priority = request.priority === "urgent" ? "urgent" : request.priority === "high" ? "high" : "normal";
  if (request.department === "housekeeping") {
    return {
      type: "housekeeping",
      task: {
        id: "HK-GS-" + request.id,
        roomId: input.roomId,
        originGuestServiceRequestId: request.id,
        type: "stayover",
        priority,
        status: request.assigneeEmployeeId ? "assigned" : "queued",
        ...(request.assigneeEmployeeId ? { assignedEmployeeId: request.assigneeEmployeeId } : {}),
        ...(request.assignee ? { assignee: request.assignee } : {}),
        inspectionRequired: false,
        dnd: false,
        checklistVersion: "HK-GUEST-SERVICE-v1",
        checklist: [{ id: "guest-request", label: { ar: "تنفيذ طلب النزيل", en: "Fulfil guest request" }, required: true, done: false }],
        notes: [request.service, request.guestNote?.trim()].filter(Boolean).join(" — "),
        events: [
          { id: "E1", at: input.createdAt, actor: "Guest Services", action: "Created from guest request " + request.id },
          ...(request.assigneeEmployeeId ? [{ id: "E2", at: input.createdAt, actor: "Guest Services", action: "Assigned to " + (request.assignee ?? request.assigneeEmployeeId) }] : []),
        ],
      },
    };
  }
  if (request.department === "maintenance") {
    return {
      type: "maintenance",
      task: {
        id: "WO-GS-" + request.id,
        unitId: input.roomId,
        originGuestServiceRequestId: request.id,
        location: input.roomCode,
        issue: [request.service, request.guestNote?.trim()].filter(Boolean).join(" — "),
        priority,
        status: "reported",
        reporter: "Guest Services",
        diagnosis: "",
        workPerformed: "",
        parts: [],
        laborMinutes: 0,
        downtimeMinutes: 0,
        events: [{ id: "E1", at: input.createdAt, actor: "Guest Services", action: "Created from guest request " + request.id }],
      },
    };
  }
  return null;
}
