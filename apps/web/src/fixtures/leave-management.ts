export type LeaveRequestStatus = "draft" | "submitted" | "underReview" | "approved" | "rejected" | "cancelled" | "withdrawn";
export type LeavePayTreatment = "unconfigured" | "paid" | "unpaid" | "conditional";
export interface LeaveTypeAuditChange {
  field: "name" | "payTreatment" | "consumesBalance" | "requiresEvidence" | "active";
  before: string | boolean | null | { ar: string; en: string };
  after: string | boolean | null | { ar: string; en: string };
}
export interface LeaveTypeAuditEvent {
  actorId: string;
  occurredAt: string;
  changes: LeaveTypeAuditChange[];
  reason?: string;
}
export interface LeaveTypePreview {
  id: string;
  name: { ar: string; en: string };
  payTreatment: LeavePayTreatment;
  consumesBalance: boolean | null;
  requiresEvidence: boolean;
  active: boolean;
  history?: LeaveTypeAuditEvent[];
}
export interface LeaveRequestAuditEvent {
  status: LeaveRequestStatus;
  actorId: string;
  occurredAt: string;
  comment?: string;
  shiftCoverageReviewed?: boolean;
}
export interface LeaveRequestPreview {
  id: string;
  propertyId: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  calendarDays: number;
  reason: string;
  status: LeaveRequestStatus;
  submittedAt: string;
  decisionComment?: string;
  history?: LeaveRequestAuditEvent[];
}
export type LeaveRequestValidationError = "missingDetails" | "invalidDates" | "inactiveLeaveType" | "overlappingRequest" | "evidenceRequired";
export type LeaveRequestActorError = "actorRequired";
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
function parseDate(value: string): number | null {
  if (!datePattern.test(value)) return null;
  const time = Date.parse(value + "T00:00:00.000Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
}
/** Inclusive calendar-day count only. Working days/hours require an approved property calendar and shift policy. */
export function countLeaveCalendarDays(startDate: string, endDate: string): number {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (start === null || end === null || end < start) return 0;
  return Math.floor((end - start) / 86_400_000) + 1;
}
export function hasLeaveRequestOverlap(
  candidate: Pick<LeaveRequestPreview, "employeeId" | "propertyId" | "startDate" | "endDate">,
  existing: readonly LeaveRequestPreview[],
): boolean {
  return existing.some((item) =>
    item.employeeId === candidate.employeeId &&
    item.propertyId === candidate.propertyId &&
    !["rejected", "cancelled", "withdrawn"].includes(item.status) &&
    candidate.startDate <= item.endDate && item.startDate <= candidate.endDate
  );
}
export function buildLeaveRequestPreview(input: {
  id: string;
  propertyId: string;
  employeeId: string;
  actorEmployeeId: string;
  leaveType: LeaveTypePreview | undefined;
  startDate: string;
  endDate: string;
  reason: string;
  evidenceReference?: string;
  existing: readonly LeaveRequestPreview[];
  submittedAt: string;
}): { ok: true; request: LeaveRequestPreview } | { ok: false; reason: LeaveRequestValidationError | LeaveRequestActorError } {
  if (!input.actorEmployeeId.trim()) return { ok: false, reason: "actorRequired" };
  if (!input.id.trim() || !input.propertyId.trim() || !input.employeeId.trim() || !input.leaveType || !input.reason.trim()) {
    return { ok: false, reason: "missingDetails" };
  }
  const calendarDays = countLeaveCalendarDays(input.startDate, input.endDate);
  if (!calendarDays) return { ok: false, reason: "invalidDates" };
  if (!input.leaveType.active) return { ok: false, reason: "inactiveLeaveType" };
  if (input.leaveType.requiresEvidence && !input.evidenceReference?.trim()) return { ok: false, reason: "evidenceRequired" };
  const candidate = { employeeId: input.employeeId, propertyId: input.propertyId, startDate: input.startDate, endDate: input.endDate };
  if (hasLeaveRequestOverlap(candidate, input.existing)) return { ok: false, reason: "overlappingRequest" };
  return {
    ok: true,
    request: {
      id: input.id, propertyId: input.propertyId, employeeId: input.employeeId,
      leaveTypeId: input.leaveType.id, startDate: input.startDate, endDate: input.endDate,
      calendarDays, reason: input.reason.trim(), status: "submitted", submittedAt: input.submittedAt,
      history: [{ status: "submitted", actorId: input.actorEmployeeId.trim(), occurredAt: input.submittedAt }],
    },
  };
}
const transitions: Record<LeaveRequestStatus, readonly LeaveRequestStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["underReview", "approved", "rejected", "withdrawn"],
  underReview: ["approved", "rejected", "withdrawn"],
  approved: ["cancelled"],
  rejected: [],
  cancelled: [],
  withdrawn: [],
};
export function getAllowedLeaveRequestTransitions(status: LeaveRequestStatus): readonly LeaveRequestStatus[] {
  return transitions[status];
}
export function canTransitionLeaveRequest(status: LeaveRequestStatus, next: LeaveRequestStatus): boolean {
  return transitions[status].includes(next);
}


export type LeaveTypeUpdateError = "actorRequired" | "timestampInvalid" | "noChanges";
export function updateLeaveTypeWithAudit(input: {
  leaveType: LeaveTypePreview;
  patch: Partial<Omit<LeaveTypePreview, "id" | "history">>;
  actorId: string;
  occurredAt: string;
  reason?: string;
}): LeaveTypePreview | LeaveTypeUpdateError {
  if (!input.actorId.trim()) return "actorRequired";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "timestampInvalid";
  const fields = ["name", "payTreatment", "consumesBalance", "requiresEvidence", "active"] as const;
  const changes: LeaveTypeAuditChange[] = [];
  for (const field of fields) {
    if (!(field in input.patch)) continue;
    const before = input.leaveType[field];
    const after = input.patch[field];
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changes.push({ field, before: before as string | boolean | null | { ar: string; en: string }, after: after as string | boolean | null | { ar: string; en: string } });
  }
  if (changes.length === 0) return "noChanges";
  const event: LeaveTypeAuditEvent = {
    actorId: input.actorId.trim(),
    occurredAt: input.occurredAt,
    changes,
    ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
  };
  return {
    ...input.leaveType,
    ...input.patch,
    history: [...(input.leaveType.history ?? []), event],
  };
}

export type LeaveRequestTransitionError = "invalidTransition" | "actorRequired" | "timestampInvalid" | "decisionCommentRequired" | "selfApproval";
export function transitionLeaveRequestWithAudit(input: {
  request: LeaveRequestPreview;
  nextStatus: LeaveRequestStatus;
  actorId: string;
  occurredAt: string;
  comment?: string;
  shiftCoverageReviewed?: boolean;
}): LeaveRequestPreview | LeaveRequestTransitionError {
  if (!canTransitionLeaveRequest(input.request.status, input.nextStatus)) return "invalidTransition";
  if (!input.actorId.trim()) return "actorRequired";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "timestampInvalid";
  if (["underReview","approved","rejected"].includes(input.nextStatus) && !canIndependentlyReviewLeave(input.request,input.actorId)) return "selfApproval";
  const comment = input.comment?.trim() ?? "";
  if (["approved", "rejected"].includes(input.nextStatus) && !comment) return "decisionCommentRequired";
  const event: LeaveRequestAuditEvent = {
    status: input.nextStatus, actorId: input.actorId.trim(), occurredAt: input.occurredAt,
    ...(comment ? { comment } : {}),
    ...(input.shiftCoverageReviewed ? { shiftCoverageReviewed: true } : {}),
  };
  return {
    ...input.request, status: input.nextStatus,
    ...(comment ? { decisionComment: comment } : {}),
    history: [...(input.request.history ?? []), event],
  };
}

export function getVisibleLeaveRequests(input: {
  requests: readonly LeaveRequestPreview[];
  workspace: "company" | "property" | "employee";
  propertyId: string;
  employeeId?: string;
  manager: boolean;
  status?: LeaveRequestStatus | "all";
}): LeaveRequestPreview[] {
  return input.requests.filter((item) =>
    (input.workspace === "company" || item.propertyId === input.propertyId) &&
    (input.manager || (!!input.employeeId && item.employeeId === input.employeeId)) &&
    (!input.status || input.status === "all" || item.status === input.status)
  );
}


import type { ShiftAssignment, ShiftTemplate } from "@/services/shift-scheduling";

export interface LeaveShiftConflictPreview {
  requestId: string;
  assignmentId: string;
  propertyId: string;
  employeeId: string;
  workDate: string;
  shiftStart: string;
  shiftEnd: string;
  leaveStatus: "pending" | "approved";
  assignmentStatus: "draft" | "published";
}
/** Preview only: finds published shifts falling within active leave dates; it never edits schedules. */
export function getLeaveShiftConflicts(input: {
  requests: readonly LeaveRequestPreview[];
  assignments: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
}): LeaveShiftConflictPreview[] {
  const conflicts: LeaveShiftConflictPreview[] = [];
  for (const request of input.requests) {
    if (!["submitted", "underReview", "approved"].includes(request.status)) continue;
    for (const assignment of input.assignments) {
      if (assignment.status === "cancelled" ||
          assignment.employeeId !== request.employeeId ||
          assignment.propertyId !== request.propertyId ||
          assignment.workDate < request.startDate ||
          assignment.workDate > request.endDate) continue;
      const template = input.templates.find((item) =>
        item.id === assignment.templateId &&
        item.propertyId === assignment.propertyId &&
        item.departmentId === assignment.departmentId
      );
      if (!template) continue;
      conflicts.push({
        requestId: request.id,
        assignmentId: assignment.id,
        propertyId: assignment.propertyId,
        employeeId: assignment.employeeId,
        workDate: assignment.workDate,
        shiftStart: template.startTime,
        shiftEnd: template.endTime,
        leaveStatus: request.status === "approved" ? "approved" : "pending",
        assignmentStatus: assignment.status,
      });
    }
  }
  return conflicts.sort((a, b) => a.workDate.localeCompare(b.workDate) ||
    a.employeeId.localeCompare(b.employeeId) || a.shiftStart.localeCompare(b.shiftStart));
}


import type { AttendancePunch } from "@/services/attendance";

export interface LeaveAttendanceConflictPreview {
  requestId: string;
  punchId: string;
  employeeId: string;
  propertyId: string;
  localDate: string;
  punchType: "check_in" | "check_out";
  source: AttendancePunch["source"];
}
/** Flags attendance events recorded during approved leave using the punch's recorded property timezone. */
export function getLeaveAttendanceConflicts(input: {
  requests: readonly LeaveRequestPreview[];
  punches: readonly AttendancePunch[];
}): LeaveAttendanceConflictPreview[] {
  const conflicts: LeaveAttendanceConflictPreview[] = [];
  for (const punch of input.punches) {
    if (!Number.isFinite(Date.parse(punch.occurredAt))) continue;
    let localDate: string;
    try {
      const parts = new Intl.DateTimeFormat("en", {
        timeZone: punch.timezone, year: "numeric", month: "2-digit", day: "2-digit",
      }).formatToParts(new Date(punch.occurredAt));
      const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
      localDate = part("year") + "-" + part("month") + "-" + part("day");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate)) continue;
    } catch {
      continue;
    }
    for (const request of input.requests) {
      if (request.status !== "approved" || request.employeeId !== punch.employeeId ||
          request.propertyId !== punch.propertyId || localDate < request.startDate || localDate > request.endDate) continue;
      conflicts.push({
        requestId: request.id, punchId: punch.id, employeeId: punch.employeeId,
        propertyId: punch.propertyId, localDate, punchType: punch.type, source: punch.source,
      });
    }
  }
  return conflicts.sort((a, b) => a.localDate.localeCompare(b.localDate) || a.employeeId.localeCompare(b.employeeId));
}

export function canIndependentlyReviewLeave(request: LeaveRequestPreview, actorId: string): boolean {
  const actor=actorId.trim();
  return !!actor && actor!==request.employeeId && !(request.history??[]).some(event=>event.status==="submitted"&&event.actorId===actor);
}
