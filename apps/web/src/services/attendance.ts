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
  | "scope_mismatch" | "duplicate_punch" | "check_in_required" | "check_out_before_check_in" | "invalid_existing_punch_history";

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
  // Detect repeated wall-clock times across non-hour DST transitions as well as the common one-hour fold.
  for (let minutes = 15; minutes <= 180; minutes += 15) {
    const delta = minutes * 60_000;
    if (sameParts(wanted, zonedParts(candidate - delta, timezone)) ||
        sameParts(wanted, zonedParts(candidate + delta, timezone))) return "ambiguous_local_time";
  }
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
  const shiftHistory = input.existing.filter((item) =>
    item.assignmentId === assignment.id && item.propertyId === assignment.propertyId &&
    item.employeeId === assignment.employeeId
  );
  if (shiftHistory.some((item) => !Number.isFinite(Date.parse(item.occurredAt)) ||
      (item.type !== "check_in" && item.type !== "check_out"))) return "invalid_existing_punch_history";
  if (shiftHistory.some((item) => item.type === input.type)) return "duplicate_punch";
  const checkIns = shiftHistory.filter((item) => item.type === "check_in");
  const checkOuts = shiftHistory.filter((item) => item.type === "check_out");
  if (checkIns.length > 1 || checkOuts.length > 1 ||
      (checkOuts.length > 0 && checkIns.length === 0) ||
      (checkIns[0] && checkOuts[0] && checkOuts[0].occurredAt <= checkIns[0].occurredAt)) return "invalid_existing_punch_history";
  const checkIn = checkIns[0];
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
  status: "not_recorded" | "checked_in" | "complete" | "missing_check_in" | "missing_check_out" | "sequence_issue";
  sequenceIssue?: "checkout_without_checkin" | "checkout_before_checkin" | "duplicate_check_in" | "duplicate_check_out";
  anomalousPunches?: AttendancePunch[];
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
      item.employeeId === assignment.employeeId && Number.isFinite(Date.parse(item.occurredAt)) &&
      (item.type === "check_in" || item.type === "check_out")).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    const checkIns = events.filter((item) => item.type === "check_in");
    const checkOuts = events.filter((item) => item.type === "check_out");
    const checkIn = checkIns[0];
    const checkOut = checkOuts.find((item) => !checkIn || item.occurredAt > checkIn.occurredAt);
    const orphanCheckOut = checkOuts.find((item) => checkIn && item.occurredAt <= checkIn.occurredAt);
    const sequenceIssue = checkIns.length > 1 ? "duplicate_check_in" as const :
      checkOuts.length > 1 ? "duplicate_check_out" as const :
      orphanCheckOut ? "checkout_before_checkin" as const :
      !checkIn && checkOuts.length > 0 ? "checkout_without_checkin" as const : undefined;
    const status: AttendanceShiftSummary["status"] = sequenceIssue ? "sequence_issue" : checkIn && checkOut ? "complete" : checkIn ? "checked_in" : checkOut ? "missing_check_in" : "not_recorded";
    return [{
      assignment, template, ...(checkIn ? { checkIn } : {}), ...(checkOut ? { checkOut } : {}),
      status, ...(sequenceIssue ? { sequenceIssue, anomalousPunches: events } : {}),
      ...(checkIn && checkOut && !sequenceIssue ? { elapsedMinutes: Math.round((Date.parse(checkOut.occurredAt) - Date.parse(checkIn.occurredAt)) / 60_000) } : {}),
    }];
  }).sort((a, b) => a.assignment.workDate.localeCompare(b.assignment.workDate) || a.template.startTime.localeCompare(b.template.startTime));
}


export interface AttendanceCsvRow {
  rowNumber: number;
  employeeId: string;
  assignmentId: string;
  type: AttendancePunchType;
  localDateTime: string;
  sourceEventId: string;
}
export interface AttendanceCsvParseResult {
  rows: AttendanceCsvRow[];
  errors: { rowNumber: number; message: string }[];
}
const attendanceCsvHeaders = ["employee_id", "assignment_id", "type", "local_datetime", "source_event_id"] as const;
function parseCsvRecords(source: string): { cells: string[]; rowNumber: number }[] | "malformed_csv" {
  const records: { cells: string[]; rowNumber: number }[] = [];
  let cells: string[] = [], cell = "", quoted = false, rowNumber = 1, recordStart = 1;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]!;
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ",") { cells.push(cell.trim()); cell = ""; }
    else if (char === "\n" || char === "\r") {
      cells.push(cell.trim()); cell = "";
      if (cells.some((value) => value.length > 0)) records.push({ cells, rowNumber: recordStart });
      cells = [];
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      rowNumber += 1; recordStart = rowNumber;
    } else cell += char;
  }
  if (quoted) return "malformed_csv";
  cells.push(cell.trim());
  if (cells.some((value) => value.length > 0)) records.push({ cells, rowNumber: recordStart });
  return records;
}
export function parseAttendanceCsv(source: string): AttendanceCsvParseResult {
  const records = parseCsvRecords(source.replace(/^\uFEFF/, ""));
  if (records === "malformed_csv") return { rows: [], errors: [{ rowNumber: 1, message: "Malformed CSV: an opening quote was not closed." }] };
  if (!records.length) return { rows: [], errors: [{ rowNumber: 1, message: "The CSV file is empty." }] };
  const headers = records[0]!.cells.map((value) => value.toLowerCase());
  const errors: AttendanceCsvParseResult["errors"] = [];
  const duplicateHeaders = headers.filter((header, index) => headers.indexOf(header) !== index);
  if (duplicateHeaders.length) {
    return { rows: [], errors: [{ rowNumber: records[0]!.rowNumber, message: "Duplicate column headers: " + [...new Set(duplicateHeaders)].join(", ") }] };
  }
  const missing = attendanceCsvHeaders.filter((header) => !headers.includes(header));
  if (missing.length) return { rows: [], errors: [{ rowNumber: records[0]!.rowNumber, message: "Missing required columns: " + missing.join(", ") }] };
  const indexes = attendanceCsvHeaders.map((header) => headers.indexOf(header));
  const rows: AttendanceCsvRow[] = [];
  for (const record of records.slice(1)) {
    if (record.cells.length !== headers.length) {
      errors.push({ rowNumber: record.rowNumber, message: "Column count does not match the header." });
      continue;
    }
    const values = indexes.map((index) => record.cells[index] ?? "");
    const [employeeId, assignmentId, type, localDateTime, sourceEventId] = values;
    if (!employeeId || !assignmentId || !type || !localDateTime || !sourceEventId) {
      errors.push({ rowNumber: record.rowNumber, message: "All five fields are required." });
      continue;
    }
    if (type !== "check_in" && type !== "check_out") {
      errors.push({ rowNumber: record.rowNumber, message: "type must be check_in or check_out." });
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(localDateTime)) {
      errors.push({ rowNumber: record.rowNumber, message: "local_datetime must use YYYY-MM-DDTHH:mm." });
      continue;
    }
    rows.push({ rowNumber: record.rowNumber, employeeId, assignmentId, type, localDateTime, sourceEventId });
  }
  return { rows, errors };
}
export interface AttendanceCsvImportPreviewRow {
  row: AttendanceCsvRow;
  punch?: AttendancePunch;
  error?: string;
}
export function buildAttendanceCsvImportPreview(input: {
  rows: readonly AttendanceCsvRow[];
  assignments: readonly ShiftAssignment[];
  templates: readonly ShiftTemplate[];
  staff: readonly PropertyStaffMember[];
  propertyId: string;
  existing: readonly AttendancePunch[];
  createdAt: string;
}): AttendanceCsvImportPreviewRow[] {
  const staged: AttendancePunch[] = [...input.existing];
  const seenSourceIds = new Set(input.existing.flatMap((punch) => punch.sourceEventId ? [punch.sourceEventId] : []));
  return input.rows.map((row) => {
    if (seenSourceIds.has(row.sourceEventId)) return { row, error: "Duplicate source_event_id." };
    const assignment = input.assignments.find((item) => item.id === row.assignmentId);
    const template = input.templates.find((item) => item.id === assignment?.templateId);
    const staff = input.staff.find((item) => item.employeeId === row.employeeId);
    if (!assignment || assignment.propertyId !== input.propertyId || assignment.employeeId !== row.employeeId) return { row, error: "Assignment, employee or property does not match." };
    const result = createManualAttendancePunch({
      punchId: "CSV-" + row.sourceEventId, assignment, template, staff, type: row.type,
      localDateTime: row.localDateTime, reason: "CSV import", createdAt: input.createdAt, existing: staged,
    });
    if (typeof result === "string") return { row, error: result };
    const punch: AttendancePunch = { ...result, source: "device_import", sourceEventId: row.sourceEventId, reason: "Imported from CSV" };
    staged.push(punch);
    seenSourceIds.add(row.sourceEventId);
    return { row, punch };
  });
}


/** Returns published shifts that can accept the selected punch without creating a duplicate or an orphan checkout. */
export function getAttendancePunchableAssignments(input: {
  assignments: readonly ShiftAssignment[];
  punches: readonly AttendancePunch[];
  propertyId: string;
  type: AttendancePunchType;
}): ShiftAssignment[] {
  return input.assignments.filter((assignment) => {
    if (assignment.propertyId !== input.propertyId || assignment.status !== "published") return false;
    const events = input.punches.filter((punch) =>
      punch.assignmentId === assignment.id &&
      punch.propertyId === assignment.propertyId &&
      punch.employeeId === assignment.employeeId
    );
    if (events.some((punch) => punch.type === input.type)) return false;
    return input.type === "check_in" || events.some((punch) => punch.type === "check_in");
  });
}


export type AttendanceCorrectionStatus = "pending" | "approved" | "rejected";
export interface AttendanceCorrectionProposal {
  id: string;
  sourcePunch: AttendancePunch;
  proposedOccurredAt: string;
  proposedType: AttendancePunchType;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: AttendanceCorrectionStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}
export type AttendanceCorrectionError =
  | "correction_reason_required" | "correction_actor_required" | "correction_timestamp_invalid"
  | "correction_source_not_found" | "correction_already_pending" | "correction_already_approved"
  | "correction_not_pending" | "correction_self_approval" | "correction_review_note_required"
  | "correction_reviewer_required";

/** Creates a separate proposal; the original attendance punch is never mutated. */
export function createAttendanceCorrectionProposal(input: {
  id: string;
  sourcePunch: AttendancePunch | undefined;
  proposedLocalDateTime: string;
  proposedType: AttendancePunchType;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  existing: readonly AttendanceCorrectionProposal[];
}): AttendanceCorrectionProposal | AttendanceCorrectionError {
  if (!input.sourcePunch) return "correction_source_not_found";
  if (!input.requestedBy.trim()) return "correction_actor_required";
  if (!input.reason.trim()) return "correction_reason_required";
  if (!Number.isFinite(Date.parse(input.requestedAt))) return "correction_timestamp_invalid";
  const converted = localDateTimeToInstant(input.proposedLocalDateTime, input.sourcePunch.timezone);
  if (converted === "invalid_local_datetime" || converted === "invalid_timezone" || converted === "ambiguous_local_time") return "correction_timestamp_invalid";
  if (input.existing.some((item) => item.sourcePunch.id === input.sourcePunch!.id && item.status === "pending")) return "correction_already_pending";
  if (input.existing.some((item) => item.sourcePunch.id === input.sourcePunch!.id && item.status === "approved")) return "correction_already_approved";
  return {
    id: input.id, sourcePunch: input.sourcePunch, proposedOccurredAt: converted,
    proposedType: input.proposedType, reason: input.reason.trim(), requestedBy: input.requestedBy.trim(),
    requestedAt: input.requestedAt, status: "pending",
  };
}

/** A second reviewer is required; review changes proposal status only, never the source punch. */
export function reviewAttendanceCorrectionProposal(input: {
  proposal: AttendanceCorrectionProposal;
  decision: "approved" | "rejected";
  reviewerId: string;
  reviewedAt: string;
  reviewNote: string;
  reviewerAuthorized: boolean;
}): AttendanceCorrectionProposal | AttendanceCorrectionError {
  if (input.proposal.status !== "pending") return "correction_not_pending";
  if (!input.reviewerAuthorized) return "correction_reviewer_required";
  if (!input.reviewerId.trim()) return "correction_reviewer_required";
  if (input.reviewerId === input.proposal.requestedBy) return "correction_self_approval";
  if (!input.reviewNote.trim()) return "correction_review_note_required";
  if (!Number.isFinite(Date.parse(input.reviewedAt))) return "correction_timestamp_invalid";
  return {
    ...input.proposal, status: input.decision, reviewedBy: input.reviewerId.trim(),
    reviewedAt: input.reviewedAt, reviewNote: input.reviewNote.trim(),
  };
}
