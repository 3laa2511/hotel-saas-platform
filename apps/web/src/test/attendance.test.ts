import { describe, expect, it } from "vitest";
import {
  buildAttendanceCsvImportPreview,
  createManualAttendancePunch,
  getAttendanceShiftSummaries,
  localDateTimeToInstant,
  parseAttendanceCsv,
  type AttendanceCsvRow,
  type AttendancePunch,
} from "@/services/attendance";
import type { ShiftAssignment, ShiftTemplate } from "@/services/shift-scheduling";
import type { PropertyStaffMember } from "@/services/staff";

const template: ShiftTemplate = {
  id: "SHIFT-1", propertyId: "PROP-1", departmentId: "PILOT-HK",
  name: { ar: "صباحية", en: "Morning" }, startTime: "09:00", endTime: "17:00",
  breakMinutes: 30, timezone: "Africa/Cairo", activeFrom: "2026-12-01",
};
const assignment: ShiftAssignment = {
  id: "ASG-1", templateId: template.id, propertyId: "PROP-1",
  departmentId: "PILOT-HK", employeeId: "EMP-1", workDate: "2026-12-05",
  status: "published", updatedAt: "2026-12-01T10:00:00.000Z",
};
const staff: PropertyStaffMember = {
  employeeId: "EMP-1", accountId: "ACC-1", email: "employee@example.test",
  name: { ar: "موظف", en: "Employee" }, jobTitle: { ar: "عامل", en: "Attendant" },
  role: "housekeeping", propertyId: "PROP-1", departmentId: "PILOT-HK",
  employmentStatus: "active", accountStatus: "active",
};
const baseRow = (overrides: Partial<AttendanceCsvRow> = {}): AttendanceCsvRow => ({
  rowNumber: 2, employeeId: "EMP-1", assignmentId: "ASG-1",
  type: "check_in", localDateTime: "2026-12-05T09:00", sourceEventId: "DEVICE-1",
  ...overrides,
});

describe("attendance CSV import", () => {
  it("rejects duplicate headers instead of silently choosing one column", () => {
    const parsed = parseAttendanceCsv(
      "employee_id,assignment_id,type,local_datetime,source_event_id,TYPE\n" +
      "EMP-1,ASG-1,check_in,2026-12-05T09:00,DEVICE-1,check_out\n",
    );
    expect(parsed.rows).toEqual([]);
    expect(parsed.errors[0]?.message).toContain("Duplicate column headers: type");
  });

  it("stages rows in file order so a valid check-in can precede its check-out", () => {
    const preview = buildAttendanceCsvImportPreview({
      rows: [
        baseRow(),
        baseRow({ rowNumber: 3, type: "check_out", localDateTime: "2026-12-05T17:00", sourceEventId: "DEVICE-2" }),
      ],
      assignments: [assignment], templates: [template], staff: [staff],
      propertyId: "PROP-1", existing: [], createdAt: "2026-12-05T15:00:00.000Z",
    });
    expect(preview.map((item) => Boolean(item.punch))).toEqual([true, true]);
    expect(preview[1]?.punch?.source).toBe("device_import");
  });

  it("rejects repeated source event IDs within the same file", () => {
    const preview = buildAttendanceCsvImportPreview({
      rows: [baseRow(), baseRow({ rowNumber: 3, sourceEventId: "DEVICE-1" })],
      assignments: [assignment], templates: [template], staff: [staff],
      propertyId: "PROP-1", existing: [], createdAt: "2026-12-05T15:00:00.000Z",
    });
    expect(preview[0]?.punch).toBeDefined();
    expect(preview[1]?.error).toBe("Duplicate source_event_id.");
  });

  it("rejects a second punch of the same type for one shift even with a different source ID", () => {
    const preview = buildAttendanceCsvImportPreview({
      rows: [baseRow(), baseRow({ rowNumber: 3, sourceEventId: "DEVICE-2" })],
      assignments: [assignment], templates: [template], staff: [staff],
      propertyId: "PROP-1", existing: [], createdAt: "2026-12-05T15:00:00.000Z",
    });
    expect(preview[0]?.punch).toBeDefined();
    expect(preview[1]?.error).toBe("duplicate_punch");
  });

  it("rejects a row whose assignment belongs to another property", () => {
    const preview = buildAttendanceCsvImportPreview({
      rows: [baseRow()],
      assignments: [{ ...assignment, propertyId: "PROP-2" }],
      templates: [template], staff: [staff], propertyId: "PROP-1",
      existing: [], createdAt: "2026-12-05T15:00:00.000Z",
    });
    expect(preview[0]?.error).toBe("Assignment, employee or property does not match.");
  });
});

describe("property-local attendance timestamps", () => {
  it("converts an unambiguous property-local time to the correct instant", () => {
    expect(localDateTimeToInstant("2026-12-05T09:00", "Asia/Riyadh")).toBe("2026-12-05T06:00:00.000Z");
  });

  it("rejects nonexistent wall-clock times during a daylight-saving jump", () => {
    expect(localDateTimeToInstant("2026-10-04T02:15", "Australia/Lord_Howe")).toBe("invalid_local_datetime");
  });

  it("rejects ambiguous wall-clock times during a 30-minute daylight-saving fold", () => {
    expect(localDateTimeToInstant("2026-04-05T01:45", "Australia/Lord_Howe")).toBe("ambiguous_local_time");
  });

  it("rejects malformed local date-times and unknown timezones", () => {
    expect(localDateTimeToInstant("2026-02-30T09:00", "Asia/Riyadh")).toBe("invalid_local_datetime");
    expect(localDateTimeToInstant("2026-12-05T09:00", "Invalid/Timezone")).toBe("invalid_timezone");
  });
});

describe("attendance shift summaries", () => {
  const event = (overrides: Partial<AttendancePunch> = {}): AttendancePunch => ({
    id: "PUNCH-IN", propertyId: "PROP-1", departmentId: "PILOT-HK",
    assignmentId: "ASG-1", employeeId: "EMP-1", type: "check_in",
    occurredAt: "2026-12-05T07:00:00.000Z", timezone: "Africa/Cairo",
    source: "manual", reason: "Correction", createdAt: "2026-12-05T07:00:00.000Z",
    ...overrides,
  });

  it("calculates elapsed time from a valid ordered check-in/check-out pair", () => {
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template],
      punches: [event(), event({ id: "PUNCH-OUT", type: "check_out", occurredAt: "2026-12-05T15:00:00.000Z" })],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]).toMatchObject({ status: "complete", elapsedMinutes: 480 });
  });

  it("ignores malformed timestamps instead of producing a NaN attendance duration", () => {
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template],
      punches: [
        event({ occurredAt: "not-a-date" }),
        event({ id: "PUNCH-OUT", type: "check_out", occurredAt: "2026-12-05T15:00:00.000Z" }),
      ],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]).toMatchObject({ status: "sequence_issue", sequenceIssue: "checkout_without_checkin" });
    expect(summaries[0]?.elapsedMinutes).toBeUndefined();
  });

  it("flags an orphan checkout as a sequence anomaly without discarding the source event", () => {
    const checkout = event({ id: "ORPHAN-OUT", type: "check_out", occurredAt: "2026-12-05T15:00:00.000Z", source: "device_import" });
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template], punches: [checkout],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]).toMatchObject({
      status: "sequence_issue", sequenceIssue: "checkout_without_checkin",
      anomalousPunches: [checkout],
    });
  });

  it("flags a checkout timestamp earlier than check-in instead of silently ignoring it", () => {
    const checkout = event({ id: "OUT", type: "check_out", occurredAt: "2026-12-05T06:00:00.000Z" });
    const checkin = event({ id: "IN", type: "check_in", occurredAt: "2026-12-05T07:00:00.000Z" });
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template], punches: [checkout, checkin],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]).toMatchObject({
      status: "sequence_issue", sequenceIssue: "checkout_before_checkin",
      anomalousPunches: [checkout],
    });
    expect(summaries[0]?.elapsedMinutes).toBeUndefined();
  });

  it("flags duplicate event types in the shift summary", () => {
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template],
      punches: [
        event({ id: "IN-1" }),
        event({ id: "IN-2", occurredAt: "2026-12-05T07:05:00.000Z" }),
      ],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]).toMatchObject({ status: "sequence_issue", sequenceIssue: "duplicate_check_in" });
  });

  it("does not combine punches belonging to another employee or property", () => {
    const summaries = getAttendanceShiftSummaries({
      assignments: [assignment], templates: [template],
      punches: [
        event({ propertyId: "PROP-2" }),
        event({ id: "PUNCH-OUT", type: "check_out", employeeId: "EMP-2", occurredAt: "2026-12-05T15:00:00.000Z" }),
      ],
      propertyId: "PROP-1", fromDate: "2026-12-05", toDate: "2026-12-05",
    });
    expect(summaries[0]?.status).toBe("not_recorded");
  });
});

describe("manual punch sequence safeguards", () => {
  const create = (existing: AttendancePunch[], type: "check_in" | "check_out" = "check_out", localDateTime = "2026-12-05T17:00") =>
    createManualAttendancePunch({
      punchId: "MANUAL-NEW", assignment, template, staff, type, localDateTime,
      reason: "Approved attendance correction", createdAt: "2026-12-05T16:00:00.000Z",
      existing,
    });

  it("rejects checkout when the existing check-in timestamp is malformed", () => {
    expect(create([{
      id: "BROKEN", propertyId: "PROP-1", departmentId: "PILOT-HK",
      assignmentId: "ASG-1", employeeId: "EMP-1", type: "check_in",
      occurredAt: "not-a-date", timezone: "Africa/Cairo", source: "device_import",
      createdAt: "2026-12-05T07:00:00.000Z",
    }])).toBe("invalid_existing_punch_history");
  });

  it("rejects a checkout earlier than the existing check-in", () => {
    const checkIn: AttendancePunch = {
      id: "IN", propertyId: "PROP-1", departmentId: "PILOT-HK",
      assignmentId: "ASG-1", employeeId: "EMP-1", type: "check_in",
      occurredAt: "2026-12-05T15:00:00.000Z", timezone: "Africa/Cairo",
      source: "manual", createdAt: "2026-12-05T15:00:00.000Z",
    };
    expect(create([checkIn], "check_out", "2026-12-05T16:00")).toBe("check_out_before_check_in");
  });

  it("rejects a shift history that already contains an orphan checkout", () => {
    const orphan: AttendancePunch = {
      id: "OUT", propertyId: "PROP-1", departmentId: "PILOT-HK",
      assignmentId: "ASG-1", employeeId: "EMP-1", type: "check_out",
      occurredAt: "2026-12-05T15:00:00.000Z", timezone: "Africa/Cairo",
      source: "device_import", createdAt: "2026-12-05T15:00:00.000Z",
    };
    expect(create([orphan], "check_in", "2026-12-05T09:00")).toBe("invalid_existing_punch_history");
  });

  it("keeps an existing valid check-in eligible for a later checkout", () => {
    const checkIn: AttendancePunch = {
      id: "IN", propertyId: "PROP-1", departmentId: "PILOT-HK",
      assignmentId: "ASG-1", employeeId: "EMP-1", type: "check_in",
      occurredAt: "2026-12-05T07:00:00.000Z", timezone: "Africa/Cairo",
      source: "manual", createdAt: "2026-12-05T07:00:00.000Z",
    };
    expect(create([checkIn])).toMatchObject({ type: "check_out", assignmentId: "ASG-1" });
  });
});
