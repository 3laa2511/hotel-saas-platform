import type { PropertyStaffMember } from "@/services/staff";
import { localDateTimeToInstant } from "@/services/attendance";
import type { Role } from "@/types";


const shiftScheduleManagerRoles: readonly Role[] = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "hrManager", "frontDeskManager", "housekeepingManager", "maintenanceManager", "foodBeverageManager"];
export type ShiftScheduleAuthorizationError = "actor_not_authorized" | "actor_identity_required" | "actor_not_eligible";
/** Preview guard for schedule administration. Production authorization must use the authenticated server principal. */
export function authorizeShiftScheduleManager(input: { actorRole: Role; actorEmployeeId: string; propertyId: string; staff: readonly PropertyStaffMember[] }): ShiftScheduleAuthorizationError | null {
  if (!shiftScheduleManagerRoles.includes(input.actorRole)) return "actor_not_authorized";
  const actorEmployeeId = input.actorEmployeeId.trim();
  if (!actorEmployeeId) return "actor_identity_required";
  const actor = input.staff.find((member) => member.employeeId === actorEmployeeId);
  if (!actor || actor.propertyId !== input.propertyId || actor.employmentStatus !== "active" || actor.accountStatus !== "active") return "actor_not_eligible";
  return null;
}

export type ShiftScheduleStatus = "draft" | "published" | "cancelled";
export interface ShiftTemplate {
  id: string;
  propertyId: string;
  departmentId: PropertyStaffMember["departmentId"];
  name: { ar: string; en: string };
  startTime: string;
  endTime: string;
  breakMinutes: number;
  timezone: string;
  activeFrom: string;
  activeTo?: string;
}
export interface ShiftAssignment {
  id: string;
  templateId: string;
  propertyId: string;
  departmentId: PropertyStaffMember["departmentId"];
  employeeId: string;
  workDate: string;
  status: ShiftScheduleStatus;
  publishedAt?: string;
  updatedAt: string;
  changeReason?: string;
}
export type ShiftValidationError =
  | "invalid_time" | "invalid_date" | "invalid_duration" | "invalid_break"
  | "template_not_effective" | "employee_not_eligible" | "scope_mismatch"
  | "overlapping_shift" | "duplicate_assignment";

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number);
  return (hours ?? Number.NaN) * 60 + (mins ?? Number.NaN);
}
function validDate(value: string): boolean {
  if (!datePattern.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export function shiftDurationMinutes(template: Pick<ShiftTemplate, "startTime" | "endTime">): number | null {
  if (!timePattern.test(template.startTime) || !timePattern.test(template.endTime)) return null;
  const start = minutes(template.startTime);
  const rawEnd = minutes(template.endTime);
  const duration = rawEnd > start ? rawEnd - start : rawEnd + 1440 - start;
  return duration;
}
export function validateShiftTemplate(template: ShiftTemplate): ShiftValidationError | null {
  if (!timePattern.test(template.startTime) || !timePattern.test(template.endTime)) return "invalid_time";
  if (!validDate(template.activeFrom) || (template.activeTo && !validDate(template.activeTo))) return "invalid_date";
  if (template.activeTo && template.activeTo < template.activeFrom) return "invalid_date";
  const duration = shiftDurationMinutes(template);
  if (!duration || duration > 24 * 60) return "invalid_duration";
  if (!Number.isSafeInteger(template.breakMinutes) || template.breakMinutes < 0 || template.breakMinutes >= duration) return "invalid_break";
  if (!template.propertyId || !template.departmentId || !template.timezone.trim()) return "scope_mismatch";
  return null;
}
function intervalFor(assignment: ShiftAssignment, template: ShiftTemplate): { start: number; end: number } | null {
  const startValue = localDateTimeToInstant(assignment.workDate + "T" + template.startTime, template.timezone);
  if (startValue === "invalid_timezone" || startValue === "invalid_local_datetime" || startValue === "ambiguous_local_time") return null;
  const endDate = new Date(assignment.workDate + "T00:00:00.000Z");
  if (minutes(template.endTime) <= minutes(template.startTime)) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const endLocalDate = endDate.toISOString().slice(0, 10);
  const endValue = localDateTimeToInstant(endLocalDate + "T" + template.endTime, template.timezone);
  if (endValue === "invalid_timezone" || endValue === "invalid_local_datetime" || endValue === "ambiguous_local_time") return null;
  const start = Date.parse(startValue);
  const end = Date.parse(endValue);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}
export function validateShiftAssignment(input: {
  assignment: ShiftAssignment;
  template: ShiftTemplate | undefined;
  staff: PropertyStaffMember | undefined;
  existing: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
}): ShiftValidationError | null {
  const { assignment, template, staff } = input;
  if (!validDate(assignment.workDate)) return "invalid_date";
  if (!template) return "template_not_effective";
  const templateError = validateShiftTemplate(template);
  if (templateError) return templateError;
  if (template.propertyId !== assignment.propertyId || template.departmentId !== assignment.departmentId ||
      template.id !== assignment.templateId) return "scope_mismatch";
  if (assignment.workDate < template.activeFrom || (template.activeTo && assignment.workDate > template.activeTo)) return "template_not_effective";
  if (!staff || staff.employmentStatus !== "active" || staff.accountStatus !== "active") return "employee_not_eligible";
  if (staff.employeeId !== assignment.employeeId || staff.propertyId !== assignment.propertyId ||
      staff.departmentId !== assignment.departmentId) return "scope_mismatch";
  if (input.existing.some((item) => item.id !== assignment.id && item.employeeId === assignment.employeeId &&
      item.workDate === assignment.workDate && item.templateId === assignment.templateId && item.status !== "cancelled")) return "duplicate_assignment";
  const candidate = intervalFor(assignment, template);
  if (!candidate) return "invalid_time";
  for (const other of input.existing) {
    if (other.id === assignment.id || other.employeeId !== assignment.employeeId || other.status === "cancelled") continue;
    const otherTemplate = input.templates.find((item) => item.id === other.templateId);
    if (!otherTemplate) continue;
    const interval = intervalFor(other, otherTemplate);
    if (!interval) return "invalid_time";
    if (candidate.start < interval.end && interval.start < candidate.end) return "overlapping_shift";
  }
  return null;
}
export function getEmployeePublishedShifts(
  assignments: readonly ShiftAssignment[], templates: readonly ShiftTemplate[], employeeId: string, propertyId: string,
  fromDate: string, toDate: string,
): Array<{ assignment: ShiftAssignment; template: ShiftTemplate }> {
  return assignments.flatMap((assignment) => {
    if (assignment.employeeId !== employeeId || assignment.propertyId !== propertyId ||
        assignment.status !== "published" || assignment.workDate < fromDate || assignment.workDate > toDate) return [];
    const template = templates.find((item) => item.id === assignment.templateId &&
      item.propertyId === propertyId && item.departmentId === assignment.departmentId);
    return template ? [{ assignment, template }] : [];
  }).sort((a, b) => a.assignment.workDate.localeCompare(b.assignment.workDate) ||
    a.template.startTime.localeCompare(b.template.startTime));
}
export function publishShiftAssignments(assignments: readonly ShiftAssignment[], publishedAt: string): ShiftAssignment[] {
  return assignments.map((item) => item.status === "draft"
    ? { ...item, status: "published", publishedAt, updatedAt: publishedAt }
    : item);
}


export interface ShiftScheduleAuditEvent {
  id: string;
  assignmentId: string;
  propertyId: string;
  actorEmployeeId?: string;
  action: "created" | "published" | "updated" | "cancelled";
  occurredAt: string;
  reason?: string;
  before?: Pick<ShiftAssignment, "templateId" | "employeeId" | "workDate" | "status">;
  after?: Pick<ShiftAssignment, "templateId" | "employeeId" | "workDate" | "status">;
}
export function createShiftPublicationAuditEvents(input: {
  assignments: readonly ShiftAssignment[];
  actorEmployeeId?: string;
  occurredAt: string;
  eventIdPrefix: string;
}): ShiftScheduleAuditEvent[] {
  return input.assignments.filter((assignment) => assignment.status === "draft").map((assignment, index) => ({
    id: `${input.eventIdPrefix}-${index + 1}`,
    assignmentId: assignment.id,
    propertyId: assignment.propertyId,
    ...(input.actorEmployeeId ? { actorEmployeeId: input.actorEmployeeId } : {}),
    action: "published",
    occurredAt: input.occurredAt,
    reason: "weekly_publish",
    before: { templateId: assignment.templateId, employeeId: assignment.employeeId, workDate: assignment.workDate, status: assignment.status },
    after: { templateId: assignment.templateId, employeeId: assignment.employeeId, workDate: assignment.workDate, status: "published" },
  }));
}

export function cancelShiftAssignment(input: {
  assignment: ShiftAssignment;
  reason: string;
  occurredAt: string;
  eventId: string;
}): { assignment: ShiftAssignment; event: ShiftScheduleAuditEvent } | null {
  const reason = input.reason.trim();
  if (!reason || input.assignment.status === "cancelled") return null;
  const before = {
    templateId: input.assignment.templateId,
    employeeId: input.assignment.employeeId,
    workDate: input.assignment.workDate,
    status: input.assignment.status,
  };
  const assignment: ShiftAssignment = {
    ...input.assignment,
    status: "cancelled",
    updatedAt: input.occurredAt,
    changeReason: reason,
  };
  return {
    assignment,
    event: {
      id: input.eventId,
      assignmentId: assignment.id,
      propertyId: assignment.propertyId,
      action: "cancelled",
      occurredAt: input.occurredAt,
      reason,
      before,
      after: { ...before, status: "cancelled" },
    },
  };
}


export function updateShiftAssignment(input: {
  assignment: ShiftAssignment;
  next: ShiftAssignment;
  template: ShiftTemplate | undefined;
  staff: PropertyStaffMember | undefined;
  existing: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
  reason: string;
  occurredAt: string;
  eventId: string;
}): { assignment: ShiftAssignment; event: ShiftScheduleAuditEvent } | ShiftValidationError | "reason_required" | "immutable_status" {
  const reason = input.reason.trim();
  if (!reason) return "reason_required";
  if (input.assignment.status === "cancelled" || input.next.status !== input.assignment.status) return "immutable_status";
  const next = { ...input.next, id: input.assignment.id, updatedAt: input.occurredAt, changeReason: reason };
  const validation = validateShiftAssignment({
    assignment: next,
    template: input.template,
    staff: input.staff,
    existing: input.existing,
    templates: input.templates,
  });
  if (validation) return validation;
  const snapshot = (item: ShiftAssignment) => ({
    templateId: item.templateId,
    employeeId: item.employeeId,
    workDate: item.workDate,
    status: item.status,
  });
  return {
    assignment: next,
    event: {
      id: input.eventId,
      assignmentId: next.id,
      propertyId: next.propertyId,
      action: "updated",
      occurredAt: input.occurredAt,
      reason,
      before: snapshot(input.assignment),
      after: snapshot(next),
    },
  };
}


export type ShiftSwapStatus = "pending_target" | "pending_manager" | "approved" | "declined_by_target" | "rejected_by_manager";
export interface ShiftSwapRequest {
  id: string;
  propertyId: string;
  departmentId: PropertyStaffMember["departmentId"];
  requesterEmployeeId: string;
  requesterAssignmentId: string;
  targetEmployeeId: string;
  targetAssignmentId: string;
  status: ShiftSwapStatus;
  createdAt: string;
  updatedAt: string;
  reason: string;
  targetResponseAt?: string;
  managerResponseAt?: string;
  managerReason?: string;
}
export type ShiftSwapError =
  | "reason_required" | "request_not_found" | "request_not_pending_target"
  | "request_not_pending_manager" | "actor_not_target" | "actor_not_independent" | "actor_not_authorized" | "scope_mismatch"
  | "assignment_not_found" | "assignment_not_published" | "same_employee"
  | "employee_not_eligible" | "overlapping_shift" | "duplicate_assignment" | ShiftValidationError;

export function createShiftSwapRequest(input: {
  requestId: string;
  requesterAssignment: ShiftAssignment | undefined;
  targetAssignment: ShiftAssignment | undefined;
  requesterStaff: PropertyStaffMember | undefined;
  targetStaff: PropertyStaffMember | undefined;
  reason: string;
  occurredAt: string;
}): ShiftSwapRequest | ShiftSwapError {
  const reason = input.reason.trim();
  if (!reason) return "reason_required";
  const { requesterAssignment: own, targetAssignment: theirs, requesterStaff, targetStaff } = input;
  if (!own || !theirs) return "assignment_not_found";
  if (own.status !== "published" || theirs.status !== "published") return "assignment_not_published";
  if (own.employeeId === theirs.employeeId) return "same_employee";
  if (own.propertyId !== theirs.propertyId || own.departmentId !== theirs.departmentId ||
      own.employeeId !== requesterStaff?.employeeId || theirs.employeeId !== targetStaff?.employeeId ||
      requesterStaff?.propertyId !== own.propertyId || targetStaff?.propertyId !== own.propertyId ||
      requesterStaff.departmentId !== own.departmentId || targetStaff.departmentId !== own.departmentId) return "scope_mismatch";
  if (requesterStaff.employmentStatus !== "active" || requesterStaff.accountStatus !== "active" ||
      targetStaff.employmentStatus !== "active" || targetStaff.accountStatus !== "active") return "employee_not_eligible";
  return {
    id: input.requestId, propertyId: own.propertyId, departmentId: own.departmentId,
    requesterEmployeeId: own.employeeId, requesterAssignmentId: own.id,
    targetEmployeeId: theirs.employeeId, targetAssignmentId: theirs.id,
    status: "pending_target", createdAt: input.occurredAt, updatedAt: input.occurredAt, reason,
  };
}

export function respondToShiftSwapRequest(input: {
  request: ShiftSwapRequest | undefined;
  actorEmployeeId: string;
  accept: boolean;
  occurredAt: string;
}): ShiftSwapRequest | ShiftSwapError {
  const request = input.request;
  if (!request) return "request_not_found";
  if (request.status !== "pending_target") return "request_not_pending_target";
  if (request.targetEmployeeId !== input.actorEmployeeId) return "actor_not_target";
  return {
    ...request,
    status: input.accept ? "pending_manager" : "declined_by_target",
    targetResponseAt: input.occurredAt,
    updatedAt: input.occurredAt,
  };
}

export function reviewShiftSwapRequest(input: {
  request: ShiftSwapRequest | undefined;
  assignments: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
  staff: readonly PropertyStaffMember[];
  managerPropertyId: string;
  actorEmployeeId: string;
  actorRole: Role;
  approve: boolean;
  reason: string;
  occurredAt: string;
}): { request: ShiftSwapRequest; assignments: ShiftAssignment[] } | ShiftSwapError {
  const request = input.request;
  if (!request) return "request_not_found";
  if (request.status !== "pending_manager") return "request_not_pending_manager";
  if (request.propertyId !== input.managerPropertyId) return "scope_mismatch";
  if (!["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "hrManager", "frontDeskManager", "housekeepingManager", "maintenanceManager", "foodBeverageManager"].includes(input.actorRole)) return "actor_not_authorized";
  const actorEmployeeId = input.actorEmployeeId.trim();
  if (!actorEmployeeId || actorEmployeeId === request.requesterEmployeeId || actorEmployeeId === request.targetEmployeeId) return "actor_not_independent";
  const managerStaff = input.staff.find((item) => item.employeeId === actorEmployeeId);
  if (!managerStaff || managerStaff.propertyId !== request.propertyId ||
      managerStaff.employmentStatus !== "active" || managerStaff.accountStatus !== "active") return "employee_not_eligible";
  const managerReason = input.reason.trim();
  if (!managerReason) return "reason_required";
  if (!input.approve) return {
    request: { ...request, status: "rejected_by_manager", managerReason, managerResponseAt: input.occurredAt, updatedAt: input.occurredAt },
    assignments: [...input.assignments],
  };
  const own = input.assignments.find((item) => item.id === request.requesterAssignmentId);
  const theirs = input.assignments.find((item) => item.id === request.targetAssignmentId);
  if (!own || !theirs) return "assignment_not_found";
  if (own.status !== "published" || theirs.status !== "published") return "assignment_not_published";
  if (own.propertyId !== request.propertyId || theirs.propertyId !== request.propertyId ||
      own.departmentId !== request.departmentId || theirs.departmentId !== request.departmentId ||
      own.employeeId !== request.requesterEmployeeId || theirs.employeeId !== request.targetEmployeeId) return "scope_mismatch";
  const requesterStaff = input.staff.find((item) => item.employeeId === request.requesterEmployeeId);
  const targetStaff = input.staff.find((item) => item.employeeId === request.targetEmployeeId);
  if (!requesterStaff || !targetStaff || requesterStaff.employmentStatus !== "active" || requesterStaff.accountStatus !== "active" ||
      targetStaff.employmentStatus !== "active" || targetStaff.accountStatus !== "active") return "employee_not_eligible";
  const swappedOwn = { ...own, employeeId: request.targetEmployeeId, updatedAt: input.occurredAt, changeReason: managerReason };
  const swappedTheirs = { ...theirs, employeeId: request.requesterEmployeeId, updatedAt: input.occurredAt, changeReason: managerReason };
  const remaining = input.assignments.filter((item) => item.id !== own.id && item.id !== theirs.id);
  const ownTemplate = input.templates.find((item) => item.id === own.templateId);
  const theirTemplate = input.templates.find((item) => item.id === theirs.templateId);
  const ownValidation = validateShiftAssignment({
    assignment: swappedOwn, template: ownTemplate, staff: targetStaff, existing: [...remaining, swappedTheirs], templates: input.templates,
  });
  if (ownValidation) return ownValidation;
  const theirValidation = validateShiftAssignment({
    assignment: swappedTheirs, template: theirTemplate, staff: requesterStaff, existing: [...remaining, swappedOwn], templates: input.templates,
  });
  if (theirValidation) return theirValidation;
  return {
    request: { ...request, status: "approved", managerReason, managerResponseAt: input.occurredAt, updatedAt: input.occurredAt },
    assignments: input.assignments.map((item) => item.id === own.id ? swappedOwn : item.id === theirs.id ? swappedTheirs : item),
  };
}


export interface ShiftSwapAuditEvent {
  id: string;
  requestId: string;
  propertyId: string;
  actorEmployeeId?: string;
  action: "requested" | "accepted" | "declined" | "approved" | "rejected";
  occurredAt: string;
  reason: string;
  requesterEmployeeId: string;
  targetEmployeeId: string;
  requesterAssignmentId: string;
  targetAssignmentId: string;
  before?: { requesterEmployeeId: string; targetEmployeeId: string };
  after?: { requesterEmployeeId: string; targetEmployeeId: string };
}
export function createShiftSwapAuditEvent(input: {
  eventId: string;
  request: ShiftSwapRequest;
  action: ShiftSwapAuditEvent["action"];
  occurredAt: string;
  actorEmployeeId?: string;
  reason: string;
  before?: ShiftSwapAuditEvent["before"];
  after?: ShiftSwapAuditEvent["after"];
}): ShiftSwapAuditEvent {
  return {
    id: input.eventId,
    requestId: input.request.id,
    propertyId: input.request.propertyId,
    ...(input.actorEmployeeId ? { actorEmployeeId: input.actorEmployeeId } : {}),
    action: input.action,
    occurredAt: input.occurredAt,
    reason: input.reason.trim(),
    requesterEmployeeId: input.request.requesterEmployeeId,
    targetEmployeeId: input.request.targetEmployeeId,
    requesterAssignmentId: input.request.requesterAssignmentId,
    targetAssignmentId: input.request.targetAssignmentId,
    ...(input.before ? { before: input.before } : {}),
    ...(input.after ? { after: input.after } : {}),
  };
}
