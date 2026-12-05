export type LeaveRequestStatus = "draft" | "submitted" | "underReview" | "approved" | "rejected" | "cancelled" | "withdrawn";
export type LeavePayTreatment = "unconfigured" | "paid" | "unpaid" | "conditional";
export interface LeaveTypePreview {
  id: string;
  name: { ar: string; en: string };
  payTreatment: LeavePayTreatment;
  consumesBalance: boolean | null;
  requiresEvidence: boolean;
  active: boolean;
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
}
export type LeaveRequestValidationError = "missingDetails" | "invalidDates" | "inactiveLeaveType" | "overlappingRequest" | "evidenceRequired";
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
  leaveType: LeaveTypePreview | undefined;
  startDate: string;
  endDate: string;
  reason: string;
  evidenceReference?: string;
  existing: readonly LeaveRequestPreview[];
  submittedAt: string;
}): { ok: true; request: LeaveRequestPreview } | { ok: false; reason: LeaveRequestValidationError } {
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
