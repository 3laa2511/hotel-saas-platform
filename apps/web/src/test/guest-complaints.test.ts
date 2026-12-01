import { describe, expect, it } from "vitest";
import { canApproveRecovery, canCloseComplaint, canEscalateComplaint, canResolveComplaint, canTransitionComplaint, createGuestComplaintFixture } from "@/fixtures/guest-complaints";

describe("guest complaint and service recovery workflow", () => {
  it("enforces triage, investigation and resolution transitions", () => {
    expect(canTransitionComplaint("received", "triaged")).toBe(true);
    expect(canTransitionComplaint("triaged", "assigned")).toBe(true);
    expect(canTransitionComplaint("investigating", "actionInProgress")).toBe(true);
    expect(canTransitionComplaint("closed", "reopened")).toBe(false);
  });
  it("requires resolution evidence and a separate close reason", () => {
    const complaint = createGuestComplaintFixture()[1]!;
    expect(canResolveComplaint(complaint, "fixed")).toBe(false);
    expect(canResolveComplaint(complaint, "Bathroom re-cleaned and supervisor inspected")).toBe(true);
    expect(canCloseComplaint({ ...complaint, status: "resolved" }, "short")).toBe(false);
    expect(canCloseComplaint({ ...complaint, status: "resolved" }, "Guest was updated and case reviewed")).toBe(true);
  });
  it("keeps recovery approval independent and blocks self-approval", () => {
    const complaint = { ...createGuestComplaintFixture()[0]!, recoveryAction: "apology" as const, recoveryReason: "Approved apology and follow-up" };
    expect(canApproveRecovery(complaint, complaint.createdBy)).toBe(false);
    expect(canApproveRecovery(complaint, "propertyManager")).toBe(true);
    expect(canApproveRecovery({ ...complaint, recoveryAction: undefined }, "propertyManager")).toBe(false);
  });
  it("escalates high-risk cases without inventing response targets", () => {
    const complaint = createGuestComplaintFixture()[0]!;
    expect(complaint.slaTargetMinutes).toBeUndefined();
    expect(canEscalateComplaint(complaint)).toBe(true);
    expect(canEscalateComplaint({ ...complaint, escalated: true })).toBe(false);
    expect(canEscalateComplaint({ ...complaint, severity: "low" })).toBe(false);
  });
});
