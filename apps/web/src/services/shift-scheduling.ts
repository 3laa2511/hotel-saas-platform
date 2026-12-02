import type { PropertyStaffMember } from "@/services/staff";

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
function intervalFor(assignment: ShiftAssignment, template: ShiftTemplate) {
  const start = new Date(assignment.workDate + "T" + template.startTime + ":00");
  const duration = shiftDurationMinutes(template)!;
  return { start: start.getTime(), end: start.getTime() + duration * 60_000 };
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
  for (const other of input.existing) {
    if (other.id === assignment.id || other.employeeId !== assignment.employeeId || other.status === "cancelled") continue;
    const otherTemplate = input.templates.find((item) => item.id === other.templateId);
    if (!otherTemplate) continue;
    const interval = intervalFor(other, otherTemplate);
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
