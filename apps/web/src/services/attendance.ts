import type { PropertyStaffMember } from "@/services/staff";
import type { ShiftAssignment, ShiftTemplate } from "@/services/shift-scheduling";

export type AttendancePunchType = "check_in" | "check_out";
export type AttendancePunchSource = "manual" | "device_import" | "mobile";
export interface AttendancePunch {
  id: string;
  propertyId: string;
  departmentId: PropertyStaffMember["departmentId"];
  assignmentId: string;
  employeeId: string;
  type: AttendancePunchType;
  occurredAt: string;
  timezone: string;
  source: AttendancePunchSource;
  sourceEventId?: string;
  reason?: string;
  actorEmployeeId?: string;
  createdAt: string;
}
export type AttendanceError =
  | "reason_required" | "invalid_local_datetime" | "invalid_timezone" | "ambiguous_local_time"
  | "assignment_not_found" | "assignment_not_published" | "employee_not_eligible"
  | "scope_mismatch" | "duplicate_punch" | "check_in_required" | "check_out_before_check_in";

const localDateTimePattern = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;
function localParts(value: string) {
  const match = localDateTimePattern.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const y = Number(year), m = Number(month), d = Number(day), h = Number(hour), min = Number(minute);
  const check = new Date(Date.UTC(y, m - 1, d, h, min));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return { y, m, d, h, min };
}
function zonedParts(instant: number, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(instant));
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { y: Number(value["year"]), m: Number(value["month"]), d: Number(value["day"]), h: Number(value["hour"]), min: Number(value["minute"]) };
}
function sameParts(a: ReturnType<typeof localParts>, b: ReturnType<typeof zonedParts>) {
  return !!a && a.y === b.y && a.m === b.m && a.d === b.d && a.h === b.h && a.min === b.min;
}
export function localDateTimeToInstant(value: string, timezone: string): string | AttendanceError {
  const wanted = localParts(value);
  if (!wanted) return "invalid_local_datetime";
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });
    formatter.format(new Date(0));
  } catch {
    return "invalid_timezone";
  }
  const naive = Date.UTC(wanted.y, wanted.m - 1, wanted.d, wanted.h, wanted.min);
  let candidate = naive;
  for (let i = 0; i < 4; i += 1) {
    const shown = zonedParts(candidate, timezone);
    const represented = Date.UTC(shown.y, shown.m - 1, shown.d, shown.h, shown.min);
    candidate += naive - represented;
  }
  if (!sameParts(wanted, zonedParts(candidate, timezone))) return "invalid_local_datetime";
  if (sameParts(wanted, zonedParts(candidate + 60 * 60_000, timezone))) return "ambiguous_local_time";
  return new Date(candidate).toISOString();
}

export function createManualAttendancePunch(input: {
  punchId: string;
  assignment: ShiftAssignment | undefined;
  template: ShiftTemplate | undefined;
  staff: PropertyStaffMember | undefined;
  type: AttendancePunchType;
  localDateTime: string;
  reason: string;
  actorEmployeeId?: string;
  createdAt: string;
  existing: readonly AttendancePunch[];
}): AttendancePunch | AttendanceError {
  const reason = input.reason.trim();
  if (!reason) return "reason_required";
  const { assignment, template, staff } = input;
  if (!assignment || !template) return "assignment_not_found";
  if (assignment.status !== "published") return "assignment_not_published";
  if (assignment.propertyId !== template.propertyId || assignment.departmentId !== template.departmentId ||
      assignment.templateId !== template.id || staff?.employeeId !== assignment.employeeId ||
      staff.propertyId !== assignment.propertyId || staff.departmentId !== assignment.departmentId) return "scope_mismatch";
  if (staff.employmentStatus !== "active" || staff.accountStatus !== "active") return "employee_not_eligible";
  const occurredAt = localDateTimeToInstant(input.localDateTime, template.timezone);
  if (occurredAt === "invalid_timezone" || occurredAt === "invalid_local_datetime" || occurredAt === "ambiguous_local_time") return occurredAt;
  if (input.existing.some((item) => item.assignmentId === assignment.id && item.type === input.type)) return "duplicate_punch";
  const checkIn = input.existing.find((item) => item.assignmentId === assignment.id && item.type === "check_in");
  if (input.type === "check_out" && !checkIn) return "check_in_required";
  if (input.type === "check_out" && checkIn && occurredAt <= checkIn.occurredAt) return "check_out_before_check_in";
  return {
    id: input.punchId, propertyId: assignment.propertyId, departmentId: assignment.departmentId,
    assignmentId: assignment.id, employeeId: assignment.employeeId, type: input.type,
    occurredAt, timezone: template.timezone, source: "manual", reason,
    ...(input.actorEmployeeId ? { actorEmployeeId: input.actorEmployeeId } : {}),
    createdAt: input.createdAt,
  };
}

export interface AttendanceShiftSummary {
  assignment: ShiftAssignment;
  template: ShiftTemplate;
  checkIn?: AttendancePunch;
  checkOut?: AttendancePunch;
  status: "not_recorded" | "checked_in" | "complete" | "missing_check_in" | "missing_check_out";
  elapsedMinutes?: number;
}
export function getAttendanceShiftSummaries(input: {
  assignments: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
  punches: readonly AttendancePunch[];
  propertyId: string;
  employeeId?: string;
  fromDate: string;
  toDate: string;
}): AttendanceShiftSummary[] {
  return input.assignments.flatMap((assignment) => {
    if (assignment.propertyId !== input.propertyId || assignment.status !== "published" ||
        assignment.workDate < input.fromDate || assignment.workDate > input.toDate ||
        (input.employeeId && assignment.employeeId !== input.employeeId)) return [];
    const template = input.templates.find((item) => item.id === assignment.templateId &&
      item.propertyId === assignment.propertyId && item.departmentId === assignment.departmentId);
    if (!template) return [];
    const events = input.punches.filter((item) => item.assignmentId === assignment.id && item.propertyId === assignment.propertyId &&
      item.employeeId === assignment.employeeId).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    const checkIn = events.find((item) => item.type === "check_in");
    const checkOut = events.find((item) => item.type === "check_out" && (!checkIn || item.occurredAt > checkIn.occurredAt));
    const status: AttendanceShiftSummary["status"] = checkIn && checkOut ? "complete" : checkIn ? "checked_in" : checkOut ? "missing_check_in" : "not_recorded";
    return [{
      assignment, template, ...(checkIn ? { checkIn } : {}), ...(checkOut ? { checkOut } : {}),
      status, ...(checkIn && checkOut ? { elapsedMinutes: Math.round((Date.parse(checkOut.occurredAt) - Date.parse(checkIn.occurredAt)) / 60_000) } : {}),
    }];
  }).sort((a, b) => a.assignment.workDate.localeCompare(b.assignment.workDate) || a.template.startTime.localeCompare(b.template.startTime));
}
