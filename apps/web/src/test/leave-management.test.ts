import { describe, expect, it } from "vitest";
import { buildLeaveRequestPreview, canTransitionLeaveRequest, countLeaveCalendarDays, getAllowedLeaveRequestTransitions, getLeaveShiftConflicts, getLeaveAttendanceConflicts, getVisibleLeaveRequests, hasLeaveRequestOverlap, transitionLeaveRequestWithAudit, updateLeaveTypeWithAudit, type LeaveRequestPreview, type LeaveTypePreview } from "@/services/leave-management";

const annual: LeaveTypePreview = {
  id: "ANNUAL", name: { ar: "إجازة سنوية", en: "Annual leave" },
  payTreatment: "unconfigured", consumesBalance: null, requiresEvidence: false, active: true,
};
const request = (overrides: Partial<LeaveRequestPreview> = {}): LeaveRequestPreview => ({
  id: "LR-1", propertyId: "P-1", employeeId: "E-1", leaveTypeId: "ANNUAL",
  startDate: "2026-12-10", endDate: "2026-12-12", calendarDays: 3,
  reason: "Personal plans", status: "submitted", submittedAt: "2026-12-01T10:00:00.000Z",
  ...overrides,
});

describe("leave request preview", () => {
  it("counts inclusive calendar days without claiming working-day entitlement", () => {
    expect(countLeaveCalendarDays("2026-12-10", "2026-12-10")).toBe(1);
    expect(countLeaveCalendarDays("2026-12-10", "2026-12-12")).toBe(3);
    expect(countLeaveCalendarDays("2026-12-31", "2027-01-02")).toBe(3);
    expect(countLeaveCalendarDays("2026-02-30", "2026-03-01")).toBe(0);
    expect(countLeaveCalendarDays("2026-12-12", "2026-12-10")).toBe(0);
  });

  it("creates a submitted request with an explicit unconfigured policy and no assumed balance", () => {
    const result = buildLeaveRequestPreview({
      id: "LR-2", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "E-1", leaveType: annual,
      startDate: "2026-12-10", endDate: "2026-12-12", reason: "Family plans",
      existing: [], submittedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.request.status).toBe("submitted");
      expect(result.request.calendarDays).toBe(3);
      expect(annual.payTreatment).toBe("unconfigured");
      expect(annual.consumesBalance).toBeNull();
    }
  });

  it("requires supporting evidence only when the selected type policy requires it", () => {
    const type = { ...annual, id: "SICK", requiresEvidence: true };
    const input = { id: "LR-3", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "E-1", leaveType: type, startDate: "2026-12-10", endDate: "2026-12-10", reason: "Sick leave", existing: [], submittedAt: "2026-12-01T10:00:00.000Z" };
    expect(buildLeaveRequestPreview(input)).toEqual({ ok: false, reason: "evidenceRequired" });
    expect(buildLeaveRequestPreview({ ...input, evidenceReference: "DOC-REF-1" }).ok).toBe(true);
  });

  it("rejects invalid details, invalid dates and inactive leave types", () => {
    const base = { id: "LR-4", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "E-1", leaveType: annual, startDate: "2026-12-10", endDate: "2026-12-10", reason: "Personal", existing: [], submittedAt: "2026-12-01T10:00:00.000Z" };
    expect(buildLeaveRequestPreview({ ...base, employeeId: " " })).toEqual({ ok: false, reason: "missingDetails" });
    expect(buildLeaveRequestPreview({ ...base, endDate: "2026-12-09" })).toEqual({ ok: false, reason: "invalidDates" });
    expect(buildLeaveRequestPreview({ ...base, leaveType: { ...annual, active: false } })).toEqual({ ok: false, reason: "inactiveLeaveType" });
  });

  it("detects overlapping active requests for the same employee and property only", () => {
    const existing = [request()];
    expect(hasLeaveRequestOverlap({ employeeId: "E-1", propertyId: "P-1", startDate: "2026-12-12", endDate: "2026-12-14" }, existing)).toBe(true);
    expect(hasLeaveRequestOverlap({ employeeId: "E-2", propertyId: "P-1", startDate: "2026-12-11", endDate: "2026-12-12" }, existing)).toBe(false);
    expect(hasLeaveRequestOverlap({ employeeId: "E-1", propertyId: "P-2", startDate: "2026-12-11", endDate: "2026-12-12" }, existing)).toBe(false);
    expect(hasLeaveRequestOverlap({ employeeId: "E-1", propertyId: "P-1", startDate: "2026-12-11", endDate: "2026-12-12" }, [request({ status: "rejected" })])).toBe(false);
  });

  it("prevents duplicate overlapping active requests during creation", () => {
    const result = buildLeaveRequestPreview({
      id: "LR-5", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "E-1", leaveType: annual,
      startDate: "2026-12-11", endDate: "2026-12-13", reason: "Personal",
      existing: [request()], submittedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(result).toEqual({ ok: false, reason: "overlappingRequest" });
  });

  it("enforces an explicit request transition graph", () => {
    expect(getAllowedLeaveRequestTransitions("submitted")).toEqual(["underReview", "approved", "rejected", "withdrawn"]);
    expect(canTransitionLeaveRequest("submitted", "underReview")).toBe(true);
    expect(canTransitionLeaveRequest("underReview", "approved")).toBe(true);
    expect(canTransitionLeaveRequest("approved", "rejected")).toBe(false);
    expect(canTransitionLeaveRequest("rejected", "approved")).toBe(false);
  });

  it("shows all properties to company managers while keeping property and employee queues isolated", () => {
    const requests = [
      request({ id: "LR-P1", propertyId: "P-1", employeeId: "E-1" }),
      request({ id: "LR-P2", propertyId: "P-2", employeeId: "E-2" }),
    ];
    expect(getVisibleLeaveRequests({ requests, workspace: "company", propertyId: "P-1", manager: true }).map((item) => item.id)).toEqual(["LR-P1", "LR-P2"]);
    expect(getVisibleLeaveRequests({ requests, workspace: "property", propertyId: "P-1", manager: true }).map((item) => item.id)).toEqual(["LR-P1"]);
    expect(getVisibleLeaveRequests({ requests, workspace: "employee", propertyId: "P-1", employeeId: "E-2", manager: false })).toEqual([]);
    expect(getVisibleLeaveRequests({ requests, workspace: "employee", propertyId: "P-1", employeeId: "E-1", manager: false }).map((item) => item.id)).toEqual(["LR-P1"]);
  });
});

describe("leave and shift coordination preview", () => {
  const template = { id: "T-1", propertyId: "P-1", departmentId: "PILOT-HK" as const, name: { ar: "صباحي", en: "Morning" }, startTime: "09:00", endTime: "17:00", breakMinutes: 30, timezone: "Africa/Cairo", activeFrom: "2026-01-01" };
  const assignment = { id: "A-1", templateId: "T-1", propertyId: "P-1", departmentId: "PILOT-HK" as const, employeeId: "E-1", workDate: "2026-12-11", status: "published" as const, updatedAt: "2026-12-01T00:00:00.000Z" };
  it("flags pending and approved leave against the same employee's published shift only", () => {
    const conflicts = getLeaveShiftConflicts({
      requests: [request(), request({ id: "LR-APPROVED", status: "approved" })],
      assignments: [assignment, { ...assignment, id: "A-DRAFT", status: "draft" }, { ...assignment, id: "A-OTHER", employeeId: "E-2" }, { ...assignment, id: "A-OTHER-PROPERTY", propertyId: "P-2" }],
      templates: [template],
    });
    expect(conflicts).toHaveLength(4);
    expect(conflicts.map((item) => item.leaveStatus)).toEqual(["pending", "pending", "approved", "approved"]);
    expect(conflicts.map((item) => item.assignmentStatus)).toEqual(["published", "draft", "published", "draft"]);
    expect(conflicts[0]).toMatchObject({ requestId: "LR-1", assignmentId: "A-1", workDate: "2026-12-11", shiftStart: "09:00", shiftEnd: "17:00" });
  });
  it("flags an approved leave conflict against a draft before publication and ignores cancelled shifts", () => {
    expect(getLeaveShiftConflicts({
      requests: [request({ status: "approved" })],
      assignments: [{ ...assignment, status: "draft" }, { ...assignment, id: "A-CANCELLED", status: "cancelled" }],
      templates: [template],
    })).toMatchObject([{ assignmentId: "A-1", leaveStatus: "approved", assignmentStatus: "draft" }]);
  });
  it("does not flag shifts outside the leave dates or requests that are no longer active", () => {
    expect(getLeaveShiftConflicts({
      requests: [request({ status: "rejected" })],
      assignments: [{ ...assignment, workDate: "2026-12-20" }],
      templates: [template],
    })).toEqual([]);
  });
});

describe("approved leave and attendance coordination preview", () => {
  const punch = {
    id: "PUNCH-1", propertyId: "P-1", departmentId: "PILOT-HK" as const,
    assignmentId: "ASG-1", employeeId: "E-1", type: "check_in" as const,
    occurredAt: "2026-12-10T23:00:00.000Z", timezone: "Africa/Cairo",
    source: "manual" as const, createdAt: "2026-12-10T23:00:00.000Z",
  };
  it("flags a punch on an approved leave day using the punch property's local date", () => {
    const conflicts = getLeaveAttendanceConflicts({ requests: [request({ status: "approved" })], punches: [punch] });
    expect(conflicts).toMatchObject([{ requestId: "LR-1", punchId: "PUNCH-1", localDate: "2026-12-11", punchType: "check_in", source: "manual" }]);
  });
  it("ignores pending leave, different employees/properties and invalid timezones", () => {
    expect(getLeaveAttendanceConflicts({ requests: [request()], punches: [punch] })).toEqual([]);
    expect(getLeaveAttendanceConflicts({ requests: [request({ status: "approved", employeeId: "E-2" })], punches: [punch] })).toEqual([]);
    expect(getLeaveAttendanceConflicts({ requests: [request({ status: "approved" })], punches: [{ ...punch, timezone: "Invalid/Timezone" }] })).toEqual([]);
  });
});


describe("leave request decision audit preview", () => {
  it("records the submitting employee as the initial history actor", () => {
    const result = buildLeaveRequestPreview({
      id: "LR-AUDIT", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "E-1", leaveType: annual,
      startDate: "2026-12-10", endDate: "2026-12-10", reason: "Personal",
      existing: [], submittedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.request.history).toEqual([
      { status: "submitted", actorId: "E-1", occurredAt: "2026-12-01T10:00:00.000Z" },
    ]);
  });

  it("records the manager as actor when submitting a request for another employee", () => {
    const result = buildLeaveRequestPreview({
      id: "LR-ON-BEHALF", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: "HR-1",
      leaveType: annual, startDate: "2026-12-10", endDate: "2026-12-10",
      reason: "Submitted by HR", existing: [], submittedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(result).toMatchObject({ ok: true, request: { employeeId: "E-1", history: [{ actorId: "HR-1" }] } });
  });

  it("rejects a missing submitting actor independently of the leave owner", () => {
    const result = buildLeaveRequestPreview({
      id: "LR-NO-ACTOR", propertyId: "P-1", employeeId: "E-1", actorEmployeeId: " ",
      leaveType: annual, startDate: "2026-12-10", endDate: "2026-12-10",
      reason: "Personal", existing: [], submittedAt: "2026-12-01T10:00:00.000Z",
    });
    expect(result).toEqual({ ok: false, reason: "actorRequired" });
  });

  it("appends reviewer identity, timestamp and decision note without replacing prior history", () => {
    const original = request({
      history: [{ status: "submitted", actorId: "E-1", occurredAt: "2026-12-01T10:00:00.000Z" }],
    });
    const underReview = transitionLeaveRequestWithAudit({
      request: original, nextStatus: "underReview", actorId: "HR-1",
      occurredAt: "2026-12-02T09:00:00.000Z",
    });
    expect(typeof underReview).not.toBe("string");
    if (typeof underReview === "string") return;
    const approved = transitionLeaveRequestWithAudit({
      request: underReview, nextStatus: "approved", actorId: "HR-2",
      occurredAt: "2026-12-02T10:00:00.000Z", comment: "Coverage confirmed",
    });
    expect(approved).toMatchObject({
      status: "approved",
      decisionComment: "Coverage confirmed",
      history: [
        { status: "submitted", actorId: "E-1" },
        { status: "underReview", actorId: "HR-1", occurredAt: "2026-12-02T09:00:00.000Z" },
        { status: "approved", actorId: "HR-2", occurredAt: "2026-12-02T10:00:00.000Z", comment: "Coverage confirmed" },
      ],
    });
    expect(original.history).toHaveLength(1);
  });

  it("records an explicit shift coverage review acknowledgement on approval", () => {
    const approved = transitionLeaveRequestWithAudit({
      request: request(), nextStatus: "approved", actorId: "HR-1",
      occurredAt: "2026-12-02T10:00:00.000Z", comment: "Coverage confirmed",
      shiftCoverageReviewed: true,
    });
    expect(approved).toMatchObject({
      status: "approved",
      history: [{ status: "approved", actorId: "HR-1", shiftCoverageReviewed: true, comment: "Coverage confirmed" }],
    });
  });

  it("does not invent a shift coverage acknowledgement when no review was recorded", () => {
    const approved = transitionLeaveRequestWithAudit({
      request: request(), nextStatus: "approved", actorId: "HR-1",
      occurredAt: "2026-12-02T10:00:00.000Z", comment: "Approved",
    });
    expect(approved).toMatchObject({ status: "approved", history: [{ status: "approved", actorId: "HR-1", comment: "Approved" }] });
    if (typeof approved !== "string") expect("shiftCoverageReviewed" in (approved.history?.[0] ?? {})).toBe(false);
  });

  it("rejects missing actors, invalid timestamps, missing decision notes and invalid transitions", () => {
    const base = { request: request(), nextStatus: "approved" as const, actorId: "HR-1", occurredAt: "2026-12-02T10:00:00.000Z", comment: "Approved" };
    expect(transitionLeaveRequestWithAudit({ ...base, actorId: " " })).toBe("actorRequired");
    expect(transitionLeaveRequestWithAudit({ ...base, occurredAt: "not-a-date" })).toBe("timestampInvalid");
    expect(transitionLeaveRequestWithAudit({ ...base, comment: " " })).toBe("decisionCommentRequired");
    expect(transitionLeaveRequestWithAudit({ ...base, request: request({ status: "rejected" }) })).toBe("invalidTransition");
  });
});


describe("leave type policy change audit preview", () => {
  it("appends actor, timestamp, reason and before/after values without mutating prior history", () => {
    const original: LeaveTypePreview = { ...annual, history: [{ actorId: "HR-1", occurredAt: "2026-12-01T09:00:00.000Z", changes: [{ field: "active", before: null, after: true }] }] };
    const updated = updateLeaveTypeWithAudit({
      leaveType: original,
      patch: { requiresEvidence: true, payTreatment: "conditional" },
      actorId: "HR-2",
      occurredAt: "2026-12-02T10:00:00.000Z",
      reason: "Policy review",
    });
    expect(typeof updated).not.toBe("string");
    if (typeof updated === "string") return;
    expect(updated).toMatchObject({
      requiresEvidence: true,
      payTreatment: "conditional",
      history: [
        { actorId: "HR-1", changes: [{ field: "active", before: null, after: true }] },
        { actorId: "HR-2", occurredAt: "2026-12-02T10:00:00.000Z", reason: "Policy review", changes: [
          { field: "payTreatment", before: "unconfigured", after: "conditional" },
          { field: "requiresEvidence", before: false, after: true },
        ] },
      ],
    });
    expect(original.requiresEvidence).toBe(false);
    expect(original.history).toHaveLength(1);
  });

  it("rejects missing actors and invalid timestamps and ignores no-op edits", () => {
    const base = { leaveType: annual, patch: { active: false }, actorId: "HR-1", occurredAt: "2026-12-02T10:00:00.000Z" };
    expect(updateLeaveTypeWithAudit({ ...base, actorId: " " })).toBe("actorRequired");
    expect(updateLeaveTypeWithAudit({ ...base, occurredAt: "not-a-date" })).toBe("timestampInvalid");
    expect(updateLeaveTypeWithAudit({ ...base, patch: { active: true } })).toBe("noChanges");
  });

  it("records policy flags without applying entitlement or payroll side effects", () => {
    const updated = updateLeaveTypeWithAudit({
      leaveType: annual,
      patch: { consumesBalance: true },
      actorId: "HR-1",
      occurredAt: "2026-12-02T10:00:00.000Z",
    });
    expect(updated).not.toBe("noChanges");
    if (typeof updated !== "string") {
      expect(updated.consumesBalance).toBe(true);
      expect(updated.history?.[0]?.changes).toEqual([{ field: "consumesBalance", before: null, after: true }]);
    }
  });
});

it("requires an independent reviewer different from both employee and submitting actor",()=>{const r=request({history:[{status:"submitted",actorId:"HR-SUBMIT",occurredAt:"2026-12-01T10:00:00Z"}]});const base={request:r,nextStatus:"approved" as const,occurredAt:"2026-12-02T10:00:00Z",comment:"Reviewed"};expect(transitionLeaveRequestWithAudit({...base,actorId:"E-1"})).toBe("selfApproval");expect(transitionLeaveRequestWithAudit({...base,actorId:"HR-SUBMIT"})).toBe("selfApproval");expect(transitionLeaveRequestWithAudit({...base,actorId:"HR-OTHER"})).toMatchObject({status:"approved"});});
