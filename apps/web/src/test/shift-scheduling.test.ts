import { describe, expect, it } from "vitest";

import {
  cancelShiftAssignment, getEmployeePublishedShifts, publishShiftAssignments, shiftDurationMinutes, updateShiftAssignment,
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
    const other = { ...assignment, id: "ASG-OTHER", templateId: earlyTemplate.id, workDate: "2026-12-04", status: "published" as const };
    const result = updateShiftAssignment({ assignment, next: { ...assignment, workDate: "2026-12-04" }, template, staff, existing: [other], templates: [template, earlyTemplate], reason: "Move shift", occurredAt: "now", eventId: "EV-4" });
    expect(result).toBe("overlapping_shift");
  });
  it("publishes drafts without rewriting already published or cancelled records", () => {
    const published = { ...assignment, status: "published" as const, publishedAt: "old", updatedAt: "old" };
    const cancelled = { ...assignment, id: "ASG-3", status: "cancelled" as const };
    const result = publishShiftAssignments([assignment, published, cancelled], "2026-12-02T12:00:00.000Z");
    expect(result.map((item) => item.status)).toEqual(["published", "published", "cancelled"]);
    expect(result[1]?.publishedAt).toBe("old");
  });
});
