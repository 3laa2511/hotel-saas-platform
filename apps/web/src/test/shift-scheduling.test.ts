import { describe, expect, it } from "vitest";

import {
  authorizeShiftScheduleManager, cancelShiftAssignment, createShiftPublicationAuditEvents, createShiftSwapAuditEvent, createShiftSwapRequest, getEmployeePublishedShifts, publishShiftAssignments, respondToShiftSwapRequest, reviewShiftSwapRequest, shiftDurationMinutes, updateShiftAssignment,
  validateShiftAssignment, validateShiftTemplate,
  type ShiftAssignment, type ShiftTemplate,
} from "@/services/shift-scheduling";
import type { PropertyStaffMember } from "@/services/staff";

const template: ShiftTemplate = {
  id: "SHIFT-NIGHT", propertyId: "PROP-1", departmentId: "PILOT-HK",
  name: { ar: "وردية ليلية", en: "Night shift" }, startTime: "22:00", endTime: "06:00",
  breakMinutes: 30, timezone: "Africa/Cairo", activeFrom: "2026-12-01",
};
const staff: PropertyStaffMember = {
  employeeId: "EMP-1", accountId: "ACC-1", email: "staff@example.test",
  name: { ar: "موظف", en: "Employee" }, jobTitle: { ar: "عامل", en: "Attendant" },
  role: "housekeeping", propertyId: "PROP-1", departmentId: "PILOT-HK",
  employmentStatus: "active", accountStatus: "active",
};
const assignment: ShiftAssignment = {
  id: "ASG-1", templateId: template.id, propertyId: "PROP-1", departmentId: "PILOT-HK",
  employeeId: "EMP-1", workDate: "2026-12-02", status: "draft", updatedAt: "2026-12-01T10:00:00.000Z",
};

describe("shift schedule management authorization", () => {
  const manager = { ...staff, employeeId: "EMP-MANAGER", role: "housekeeping" as const };
  it("requires an authorized manager role and an active employee in the same property", () => {
    const input = { actorRole: "propertyManager" as const, actorEmployeeId: "EMP-MANAGER", propertyId: "PROP-1", staff: [manager] };
    expect(authorizeShiftScheduleManager(input)).toBeNull();
    expect(authorizeShiftScheduleManager({ ...input, actorRole: "frontDesk" })).toBe("actor_not_authorized");
    expect(authorizeShiftScheduleManager({ ...input, actorEmployeeId: "" })).toBe("actor_identity_required");
    expect(authorizeShiftScheduleManager({ ...input, actorEmployeeId: "UNKNOWN" })).toBe("actor_not_eligible");
    expect(authorizeShiftScheduleManager({ ...input, propertyId: "PROP-2" })).toBe("actor_not_eligible");
    expect(authorizeShiftScheduleManager({ ...input, staff: [{ ...manager, employmentStatus: "ended" }] })).toBe("actor_not_eligible");
    expect(authorizeShiftScheduleManager({ ...input, staff: [{ ...manager, accountStatus: "locked" }] })).toBe("actor_not_eligible");
  });
});

describe("shift scheduling service", () => {
  it("calculates overnight shift duration without hard-coded shift hours", () => {
    expect(shiftDurationMinutes(template)).toBe(480);
  });
  it("rejects invalid times, dates, and break durations", () => {
    expect(validateShiftTemplate({ ...template, startTime: "25:00" })).toBe("invalid_time");
    expect(validateShiftTemplate({ ...template, activeFrom: "2026-02-31" })).toBe("invalid_date");
    expect(validateShiftTemplate({ ...template, breakMinutes: 480 })).toBe("invalid_break");
  });
  it("accepts an eligible employee within matching property and department scope", () => {
    expect(validateShiftAssignment({ assignment, template, staff, existing: [], templates: [template] })).toBeNull();
  });
  it("rejects an employee from another department or an inactive account", () => {
    expect(validateShiftAssignment({ assignment, template, staff: { ...staff, departmentId: "PILOT-FRONT" }, existing: [], templates: [template] })).toBe("scope_mismatch");
    expect(validateShiftAssignment({ assignment, template, staff: { ...staff, accountStatus: "locked" }, existing: [], templates: [template] })).toBe("employee_not_eligible");
  });
  it("detects overlapping overnight shifts across calendar dates", () => {
    const nextDay: ShiftAssignment = { ...assignment, id: "ASG-2", templateId: "SHIFT-EARLY", workDate: "2026-12-03" };
    const early: ShiftTemplate = { ...template, id: "SHIFT-EARLY", startTime: "05:00", endTime: "09:00", breakMinutes: 0 };
    expect(validateShiftAssignment({ assignment: nextDay, template: early, staff, existing: [assignment], templates: [template, early] })).toBe("overlapping_shift");
  });
  it("calculates shift overlap in the property's timezone, not the browser timezone", () => {
    const overnight: ShiftAssignment = { ...assignment, workDate: "2026-12-02" };
    const nextDay: ShiftAssignment = { ...assignment, id: "ASG-NEXT", templateId: "SHIFT-EARLY", workDate: "2026-12-03" };
    const early: ShiftTemplate = { ...template, id: "SHIFT-EARLY", startTime: "05:00", endTime: "09:00", breakMinutes: 0 };
    expect(validateShiftAssignment({ assignment: nextDay, template: early, staff, existing: [overnight], templates: [template, early] })).toBe("overlapping_shift");
  });
  it("rejects shift intervals that fall into a daylight-saving gap or fold", () => {
    const dstTemplate: ShiftTemplate = { ...template, timezone: "America/New_York", startTime: "02:30", endTime: "04:00", breakMinutes: 0, activeFrom: "2026-03-01" };
    const dstAssignment: ShiftAssignment = { ...assignment, workDate: "2026-03-08" };
    expect(validateShiftAssignment({ assignment: dstAssignment, template: dstTemplate, staff, existing: [], templates: [dstTemplate] })).toBe("invalid_time");
  });
  it("rejects duplicate employee/template/date assignments", () => {
    const existing = { ...assignment, id: "ASG-EXISTING", status: "published" as const };
    expect(validateShiftAssignment({ assignment, template, staff, existing: [existing], templates: [template] })).toBe("duplicate_assignment");
  });
  it("returns only the employee's own published shifts in the requested property/date range", () => {
    const published = { ...assignment, status: "published" as const };
    const rows = getEmployeePublishedShifts([published, { ...published, id: "OTHER", employeeId: "EMP-2" }], [template], "EMP-1", "PROP-1", "2026-12-01", "2026-12-05");
    expect(rows.map((row) => row.assignment.id)).toEqual(["ASG-1"]);
  });
  it("cancels a shift only with a reason and returns an auditable before/after event", () => {
    expect(cancelShiftAssignment({ assignment, reason: "  ", occurredAt: "2026-12-02T12:00:00.000Z", eventId: "EV-1" })).toBeNull();
    const result = cancelShiftAssignment({ assignment, reason: "Employee requested leave", occurredAt: "2026-12-02T12:00:00.000Z", eventId: "EV-1" });
    expect(result?.assignment.status).toBe("cancelled");
    expect(result?.assignment.changeReason).toBe("Employee requested leave");
    expect(result?.event).toMatchObject({ action: "cancelled", reason: "Employee requested leave", before: { status: "draft" }, after: { status: "cancelled" } });
    expect(cancelShiftAssignment({ assignment: result!.assignment, reason: "Again", occurredAt: "later", eventId: "EV-2" })).toBeNull();
  });
  it("updates a shift with a reason and records before/after values", () => {
    const next = { ...assignment, workDate: "2026-12-04" };
    const result = updateShiftAssignment({ assignment, next, template, staff, existing: [], templates: [template], reason: "Manager adjustment", occurredAt: "2026-12-02T12:00:00.000Z", eventId: "EV-2" });
    expect(result).toMatchObject({ assignment: { workDate: "2026-12-04", changeReason: "Manager adjustment" }, event: { action: "updated", before: { workDate: "2026-12-02" }, after: { workDate: "2026-12-04" } } });
    expect(updateShiftAssignment({ assignment, next, template, staff, existing: [], templates: [template], reason: " ", occurredAt: "now", eventId: "EV-3" })).toBe("reason_required");
  });
  it("rejects an edit that conflicts with another employee shift", () => {
    const earlyTemplate: ShiftTemplate = { ...template, id: "SHIFT-EARLY", startTime: "05:00", endTime: "09:00", breakMinutes: 0 };
    const other = { ...assignment, id: "ASG-OTHER", templateId: earlyTemplate.id, workDate: "2026-12-05", status: "published" as const };
    const result = updateShiftAssignment({ assignment, next: { ...assignment, workDate: "2026-12-04" }, template, staff, existing: [other], templates: [template, earlyTemplate], reason: "Move shift", occurredAt: "now", eventId: "EV-4" });
    expect(result).toBe("overlapping_shift");
  });
  it("records an audit event for each draft shift published", () => {
    const published = { ...assignment, id: "ASG-PUBLISHED", status: "published" as const };
    const cancelled = { ...assignment, id: "ASG-CANCELLED", status: "cancelled" as const };
    const events = createShiftPublicationAuditEvents({
      assignments: [assignment, published, cancelled], actorEmployeeId: "MANAGER-1",
      occurredAt: "2026-12-02T12:00:00.000Z", eventIdPrefix: "PUB",
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      id: "PUB-1", assignmentId: assignment.id, propertyId: assignment.propertyId,
      actorEmployeeId: "MANAGER-1", action: "published",
      before: { status: "draft" }, after: { status: "published" },
    });
  });
  it("publishes drafts without rewriting already published or cancelled records", () => {
    const published = { ...assignment, status: "published" as const, publishedAt: "old", updatedAt: "old" };
    const cancelled = { ...assignment, id: "ASG-3", status: "cancelled" as const };
    const result = publishShiftAssignments([assignment, published, cancelled], "2026-12-02T12:00:00.000Z");
    expect(result.map((item) => item.status)).toEqual(["published", "published", "cancelled"]);
    expect(result[1]?.publishedAt).toBe("old");
  });
});


describe("shift swap workflow", () => {
  const secondStaff: PropertyStaffMember = { ...staff, employeeId: "EMP-2", accountId: "ACC-2", email: "second@example.test" };
  const managerStaff: PropertyStaffMember = { ...staff, employeeId: "EMP-MANAGER", accountId: "ACC-MANAGER", email: "manager@example.test" };
  const firstPublished = { ...assignment, status: "published" as const };
  const secondPublished: ShiftAssignment = { ...assignment, id: "ASG-2", employeeId: "EMP-2", workDate: "2026-12-03", status: "published" };
  const swapTemplates = [template];

  it("creates a property and department scoped request for two published shifts", () => {
    const result = createShiftSwapRequest({ requestId: "SW-1", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: "Personal commitment", occurredAt: "now" });
    expect(result).toMatchObject({ status: "pending_target", requesterEmployeeId: "EMP-1", targetEmployeeId: "EMP-2", reason: "Personal commitment" });
    expect(createShiftSwapRequest({ requestId: "SW-2", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: " ", occurredAt: "now" })).toBe("reason_required");
    expect(createShiftSwapRequest({ requestId: "SW-3", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: { ...secondStaff, propertyId: "PROP-2" }, reason: "Swap", occurredAt: "now" })).toBe("scope_mismatch");
  });
  it("requires the named target employee to accept or decline", () => {
    const request = createShiftSwapRequest({ requestId: "SW-1", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: "Swap", occurredAt: "now" });
    if (typeof request === "string") throw new Error(request);
    expect(respondToShiftSwapRequest({ request, actorEmployeeId: "EMP-3", accept: true, occurredAt: "later" })).toBe("actor_not_target");
    expect(respondToShiftSwapRequest({ request, actorEmployeeId: "EMP-2", accept: true, occurredAt: "later" })).toMatchObject({ status: "pending_manager" });
    expect(respondToShiftSwapRequest({ request, actorEmployeeId: "EMP-2", accept: false, occurredAt: "later" })).toMatchObject({ status: "declined_by_target" });
  });
  it("manager approval swaps the employees only after revalidating both assignments", () => {
    const created = createShiftSwapRequest({ requestId: "SW-1", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: "Swap", occurredAt: "now" });
    if (typeof created === "string") throw new Error(created);
    const accepted = respondToShiftSwapRequest({ request: created, actorEmployeeId: "EMP-2", accept: true, occurredAt: "later" });
    if (typeof accepted === "string") throw new Error(accepted);
    const result = reviewShiftSwapRequest({ request: accepted, assignments: [firstPublished, secondPublished], templates: swapTemplates, staff: [staff, secondStaff, managerStaff], managerPropertyId: "PROP-1", actorEmployeeId: "EMP-MANAGER", actorRole: "propertyManager", approve: true, reason: "Approved by manager", occurredAt: "final" });
    expect(result).toMatchObject({ request: { status: "approved" } });
    if (typeof result === "object" && "assignments" in result) {
      expect(result.assignments.map((item) => item.employeeId)).toEqual(["EMP-2", "EMP-1"]);
    }
  });
  it("rejects self-approval by either employee and requires an active in-property manager identity", () => {
    const created = createShiftSwapRequest({ requestId: "SW-INDEPENDENCE", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: "Swap", occurredAt: "now" });
    if (typeof created === "string") throw new Error(created);
    const accepted = respondToShiftSwapRequest({ request: created, actorEmployeeId: "EMP-2", accept: true, occurredAt: "later" });
    if (typeof accepted === "string") throw new Error(accepted);
    const input = { request: accepted, assignments: [firstPublished, secondPublished], templates: swapTemplates, staff: [staff, secondStaff, managerStaff], managerPropertyId: "PROP-1", actorRole: "propertyManager" as const, approve: true, reason: "Reviewed", occurredAt: "final" };
    expect(reviewShiftSwapRequest({ ...input, actorRole: "frontDesk", actorEmployeeId: "EMP-MANAGER" })).toBe("actor_not_authorized");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "EMP-1" })).toBe("actor_not_independent");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "EMP-2" })).toBe("actor_not_independent");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "" })).toBe("actor_not_independent");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "EMP-UNKNOWN" })).toBe("employee_not_eligible");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "EMP-MANAGER", staff: [staff, secondStaff, { ...managerStaff, employmentStatus: "ended" }] })).toBe("employee_not_eligible");
    expect(reviewShiftSwapRequest({ ...input, actorEmployeeId: "EMP-MANAGER", staff: [staff, secondStaff, { ...managerStaff, propertyId: "PROP-2" }] })).toBe("employee_not_eligible");
  });
  it("does not change assignments when manager rejects or a different property reviews", () => {
    const created = createShiftSwapRequest({ requestId: "SW-1", requesterAssignment: firstPublished, targetAssignment: secondPublished, requesterStaff: staff, targetStaff: secondStaff, reason: "Swap", occurredAt: "now" });
    if (typeof created === "string") throw new Error(created);
    const accepted = respondToShiftSwapRequest({ request: created, actorEmployeeId: "EMP-2", accept: true, occurredAt: "later" });
    if (typeof accepted === "string") throw new Error(accepted);
    expect(reviewShiftSwapRequest({ request: accepted, assignments: [firstPublished, secondPublished], templates: swapTemplates, staff: [staff, secondStaff, managerStaff], managerPropertyId: "PROP-2", actorEmployeeId: "EMP-MANAGER", actorRole: "propertyManager", approve: true, reason: "No", occurredAt: "final" })).toBe("scope_mismatch");
    const rejected = reviewShiftSwapRequest({ request: accepted, assignments: [firstPublished, secondPublished], templates: swapTemplates, staff: [staff, secondStaff, managerStaff], managerPropertyId: "PROP-1", actorEmployeeId: "EMP-MANAGER", actorRole: "propertyManager", approve: false, reason: "Operational coverage", occurredAt: "final" });
    expect(rejected).toMatchObject({ request: { status: "rejected_by_manager" }, assignments: [firstPublished, secondPublished] });
  });
});


describe("shift swap audit trail", () => {
  it("captures each workflow decision and the approved assignment exchange", () => {
    const request = createShiftSwapRequest({ requestId: "SW-AUDIT", requesterAssignment: { ...assignment, status: "published" }, targetAssignment: { ...assignment, id: "ASG-2", employeeId: "EMP-2", workDate: "2026-12-03", status: "published" }, requesterStaff: staff, targetStaff: { ...staff, employeeId: "EMP-2", accountId: "ACC-2" }, reason: "Personal commitment", occurredAt: "created" });
    if (typeof request === "string") throw new Error(request);
    const requested = createShiftSwapAuditEvent({ eventId: "AUD-1", request, action: "requested", occurredAt: "created", actorEmployeeId: "EMP-1", reason: request.reason });
    const accepted = createShiftSwapAuditEvent({ eventId: "AUD-2", request: { ...request, status: "pending_manager" }, action: "accepted", occurredAt: "accepted", actorEmployeeId: "EMP-2", reason: "Target employee accepted" });
    const approved = createShiftSwapAuditEvent({ eventId: "AUD-3", request: { ...request, status: "approved" }, action: "approved", occurredAt: "approved", actorEmployeeId: "MANAGER-1", reason: "Coverage confirmed", before: { requesterEmployeeId: "EMP-1", targetEmployeeId: "EMP-2" }, after: { requesterEmployeeId: "EMP-2", targetEmployeeId: "EMP-1" } });
    expect([requested.action, accepted.action, approved.action]).toEqual(["requested", "accepted", "approved"]);
    expect(approved).toMatchObject({ before: { requesterEmployeeId: "EMP-1" }, after: { requesterEmployeeId: "EMP-2" }, reason: "Coverage confirmed" });
  });
});


describe("attendance preview service", () => {
  it("converts a property-local punch to an unambiguous UTC instant", async () => {
    const { localDateTimeToInstant } = await import("@/services/attendance");
    expect(localDateTimeToInstant("2026-12-02T09:30", "Africa/Cairo")).toMatch(/^2026-12-02T\d\d:\d\d:00\.000Z$/);
    expect(localDateTimeToInstant("2026-12-02T09:30", "Not/A-Timezone")).toBe("invalid_timezone");
    expect(localDateTimeToInstant("2026-02-31T09:30", "Africa/Cairo")).toBe("invalid_local_datetime");
  });
  it("records check-in and check-out with a required reason and preserves source", async () => {
    const { createManualAttendancePunch, getAttendanceShiftSummaries } = await import("@/services/attendance");
    const published = { ...assignment, status: "published" as const };
    const input = { assignment: published, template, staff, reason: "Device unavailable", createdAt: "2026-12-02T08:00:00.000Z", existing: [] as import("@/services/attendance").AttendancePunch[] };
    expect(createManualAttendancePunch({ ...input, reason: " ", punchId: "P-0", type: "check_in", localDateTime: "2026-12-02T09:00" })).toBe("reason_required");
    const checkIn = createManualAttendancePunch({ ...input, punchId: "P-1", type: "check_in", localDateTime: "2026-12-02T09:00" });
    if (typeof checkIn === "string") throw new Error(checkIn);
    expect(checkIn).toMatchObject({ source: "manual", type: "check_in", reason: "Device unavailable", timezone: "Africa/Cairo" });
    expect(createManualAttendancePunch({ ...input, existing: [checkIn], punchId: "P-2", type: "check_out", localDateTime: "2026-12-02T08:30" })).toBe("check_out_before_check_in");
    const checkOut = createManualAttendancePunch({ ...input, existing: [checkIn], punchId: "P-3", type: "check_out", localDateTime: "2026-12-02T17:00" });
    if (typeof checkOut === "string") throw new Error(checkOut);
    expect(createManualAttendancePunch({ ...input, existing: [checkIn], punchId: "P-4", type: "check_in", localDateTime: "2026-12-02T09:05" })).toBe("duplicate_punch");
    const summary = getAttendanceShiftSummaries({ assignments: [published], templates: [template], punches: [checkOut, checkIn], propertyId: "PROP-1", fromDate: "2026-12-01", toDate: "2026-12-03" });
    expect(summary[0]).toMatchObject({ status: "complete", elapsedMinutes: 480 });
  });
});



  it("offers only published shifts that can accept the selected attendance event", async () => {
    const { getAttendancePunchableAssignments } = await import("@/services/attendance");
    const published = { ...assignment, status: "published" as const };
    const checkIn = {
      id: "P-IN", propertyId: published.propertyId, departmentId: published.departmentId,
      assignmentId: published.id, employeeId: published.employeeId, type: "check_in" as const,
      occurredAt: "2026-12-02T07:00:00.000Z", timezone: template.timezone, source: "manual" as const,
      createdAt: "2026-12-02T07:00:00.000Z",
    };
    const checkOut = { ...checkIn, id: "P-OUT", type: "check_out" as const, occurredAt: "2026-12-02T15:00:00.000Z" };
    expect(getAttendancePunchableAssignments({
      assignments: [published, { ...published, id: "DRAFT", status: "draft" }, { ...published, id: "OTHER", propertyId: "PROP-2" }],
      punches: [], propertyId: "PROP-1", type: "check_in",
    }).map((item) => item.id)).toEqual(["ASG-1"]);
    expect(getAttendancePunchableAssignments({
      assignments: [published], punches: [], propertyId: "PROP-1", type: "check_out",
    })).toEqual([]);
    expect(getAttendancePunchableAssignments({
      assignments: [published], punches: [checkIn], propertyId: "PROP-1", type: "check_out",
    }).map((item) => item.id)).toEqual(["ASG-1"]);
    expect(getAttendancePunchableAssignments({
      assignments: [published], punches: [checkIn, checkOut], propertyId: "PROP-1", type: "check_out",
    })).toEqual([]);
    expect(getAttendancePunchableAssignments({
      assignments: [published], punches: [checkIn], propertyId: "PROP-1", type: "check_in",
    })).toEqual([]);
  });

describe("attendance CSV import", () => {
  it("parses the standard template and quoted CSV values", async () => {
    const { parseAttendanceCsv } = await import("@/services/attendance");
    const parsed = parseAttendanceCsv('employee_id,assignment_id,type,local_datetime,source_event_id\nEMP-1,ASG-1,check_in,2026-12-02T09:00,"DEVICE,001"\n');
    expect(parsed.errors).toEqual([]);
    expect(parsed.rows[0]).toMatchObject({ employeeId: "EMP-1", sourceEventId: "DEVICE,001", rowNumber: 2 });
  });
  it("rejects missing columns, malformed quoting and invalid event types", async () => {
    const { parseAttendanceCsv } = await import("@/services/attendance");
    expect(parseAttendanceCsv("employee_id,assignment_id\n").errors[0]?.message).toContain("Missing required columns");
    expect(parseAttendanceCsv('employee_id,assignment_id,type,local_datetime,source_event_id\nEMP-1,ASG-1,check_in,2026-12-02T09:00,"OPEN').errors[0]?.message).toContain("Malformed CSV");
    expect(parseAttendanceCsv("employee_id,assignment_id,type,local_datetime,source_event_id\nEMP-1,ASG-1,break,2026-12-02T09:00,E-1\n").errors[0]?.message).toContain("type must");
  });
  it("previews exact employee and assignment matches, duplicate events and punch order", async () => {
    const { buildAttendanceCsvImportPreview } = await import("@/services/attendance");
    const published = { ...assignment, status: "published" as const };
    const rows = [
      { rowNumber: 2, employeeId: "EMP-1", assignmentId: "ASG-1", type: "check_in" as const, localDateTime: "2026-12-02T09:00", sourceEventId: "DEV-1" },
      { rowNumber: 3, employeeId: "EMP-1", assignmentId: "ASG-1", type: "check_out" as const, localDateTime: "2026-12-02T17:00", sourceEventId: "DEV-2" },
      { rowNumber: 4, employeeId: "EMP-1", assignmentId: "ASG-1", type: "check_in" as const, localDateTime: "2026-12-02T09:00", sourceEventId: "DEV-1" },
      { rowNumber: 5, employeeId: "EMP-2", assignmentId: "ASG-1", type: "check_in" as const, localDateTime: "2026-12-02T09:00", sourceEventId: "DEV-3" },
    ];
    const preview = buildAttendanceCsvImportPreview({ rows, assignments: [published], templates: [template], staff: [staff], propertyId: "PROP-1", existing: [], createdAt: "2026-12-02T08:00:00.000Z" });
    expect(preview[0]?.punch).toMatchObject({ source: "device_import", sourceEventId: "DEV-1" });
    expect(preview[1]?.punch?.type).toBe("check_out");
    expect(preview[2]?.error).toContain("Duplicate source_event_id");
    expect(preview[3]?.error).toContain("does not match");
  });
});
