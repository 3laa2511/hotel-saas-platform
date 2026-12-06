import { describe, expect, it } from "vitest";
import {
  decideApprovalRequest, executeApprovedRequest, reviseApprovalRequest,
  submitApprovalRequest, validateApprovalPolicy, type ApprovalPolicy,
} from "@/services/approval-workflows";

const policy: ApprovalPolicy = {
  id: "POLICY-REFUND-PILOT", operation: "refund", scopeType: "property", scopeId: "PILOT-01",
  version: 3, active: true, requireSeparationOfDuties: true, requireSeparateExecutor: true,
  stages: [
    { id: "property-review", label: { ar: "مراجعة الفندق", en: "Property review" }, eligibleRoles: ["propertyManager"] },
    { id: "finance-review", label: { ar: "مراجعة المالية", en: "Finance review" }, eligibleRoles: ["financeManager"] },
  ],
};
const submitted = () => {
  const result = submitApprovalRequest({
    id: "REQ-01", policy, requesterId: "EMP-REQUESTER", summary: "Refund request",
    details: "Guest folio correction", occurredAt: "2026-12-06T08:00:00.000Z",
  });
  if (!result.ok) throw new Error(result.error);
  return result.request;
};
describe("configurable approval workflow preview", () => {
  it("requires an active policy with at least one role-gated stage", () => {
    expect(validateApprovalPolicy({ ...policy, active: false })).toBe("policyInactive");
    expect(validateApprovalPolicy({ ...policy, stages: [] })).toBe("policyMissingStages");
    expect(validateApprovalPolicy({ ...policy, stages: [{ ...policy.stages[0]!, eligibleRoles: [] }] })).toBe("policyMissingStages");
    expect(validateApprovalPolicy({ ...policy, id: " " })).toBe("policyIdentityInvalid");
    expect(validateApprovalPolicy({ ...policy, version: 0 })).toBe("policyVersionInvalid");
    expect(validateApprovalPolicy({ ...policy, stages: [policy.stages[0]!, { ...policy.stages[1]!, id: policy.stages[0]!.id }] })).toBe("duplicateStageId");
    expect(validateApprovalPolicy({ ...policy, stages: [{ ...policy.stages[0]!, label: { ar: "", en: "" } }] })).toBe("policyMissingStages");
    expect(validateApprovalPolicy(policy)).toBeNull();
  });
  it("revalidates policy activation and exact request scope before decisions and execution", () => {
    const request = submitted();
    expect(decideApprovalRequest({ request, policy: { ...policy, active: false }, actorId: "EMP-MANAGER", actorRoles: ["propertyManager"], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 })).toBe("policyInactive");
    expect(decideApprovalRequest({ request: { ...request, scopeId: "OTHER-PROPERTY" }, policy, actorId: "EMP-MANAGER", actorRoles: ["propertyManager"], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 })).toBe("policyRequestMismatch");
    let ready = request;
    for (const [actorId, role] of [["EMP-MANAGER", "propertyManager"], ["EMP-FINANCE", "financeManager"]] as const) {
      const next = decideApprovalRequest({ request: ready, policy, actorId, actorRoles: [role], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 });
      if (typeof next !== "object") throw new Error(next);
      ready = next;
    }
    expect(executeApprovedRequest({ request: ready, policy: { ...policy, active: false }, actorId: "EMP-EXECUTOR", occurredAt: "2026-12-06T09:00:00Z" })).toBe("policyInactive");
    expect(executeApprovedRequest({ request: { ...ready, scopeId: "OTHER-PROPERTY" }, policy, actorId: "EMP-EXECUTOR", occurredAt: "2026-12-06T09:00:00Z" })).toBe("policyRequestMismatch");
  });
  it("submits a request with policy version and initial audit event", () => {
    const request = submitted();
    expect(request.status).toBe("pending");
    expect(request.policyVersion).toBe(3);
    expect(request.audit[0]?.type).toBe("submitted");
  });
  it("enforces stage order, role eligibility, requester separation and reviewer separation", () => {
    const request = submitted();
    expect(decideApprovalRequest({ request, policy, actorId: "EMP-REQUESTER", actorRoles: ["propertyManager"], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 })).toBe("selfApproval");
    expect(decideApprovalRequest({ request, policy, actorId: "EMP-REVIEWER", actorRoles: ["financeManager"], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 })).toBe("roleNotEligible");
    const first = decideApprovalRequest({ request, policy, actorId: "EMP-REVIEWER", actorRoles: ["propertyManager"], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 });
    expect(typeof first).toBe("object");
    if (typeof first !== "object") return;
    expect(first.currentStageIndex).toBe(1);
    expect(decideApprovalRequest({ request: first, policy, actorId: "EMP-REVIEWER", actorRoles: ["financeManager"], decision: "approved", reason: "Second review", occurredAt: "2026-12-06T08:20:00Z", expectedMaterialVersion: 1 })).toBe("separationOfDuties");
  });
  it("rejects with a reason and records rejection without execution eligibility", () => {
    const request = submitted();
    const rejected = decideApprovalRequest({ request, policy, actorId: "EMP-MANAGER", actorRoles: ["propertyManager"], decision: "rejected", reason: "Missing evidence", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 });
    expect(typeof rejected).toBe("object");
    if (typeof rejected !== "object") return;
    expect(rejected.status).toBe("rejected");
    expect(executeApprovedRequest({ request: rejected, policy, actorId: "EMP-EXECUTOR", occurredAt: "2026-12-06T09:00:00Z" })).toBe("executionNotReady");
  });
  it("requires a fresh material version and restarts approvals after material edits", () => {
    const request = submitted();
    expect(decideApprovalRequest({ request, policy, actorId: "EMP-MANAGER", actorRoles: ["propertyManager"], decision: "approved", reason: "OK", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 2 })).toBe("staleRequestVersion");
    const revised = reviseApprovalRequest({ request, actorId: "EMP-REQUESTER", summary: "Updated refund", details: "Changed amount and justification", reason: "Material request change", occurredAt: "2026-12-06T08:30:00Z" });
    expect(typeof revised).toBe("object");
    if (typeof revised !== "object") return;
    expect(revised.materialVersion).toBe(2);
    expect(revised.decisions).toHaveLength(0);
    expect(revised.currentStageIndex).toBe(0);
    expect(revised.audit.at(-1)?.type).toBe("materialChange");
  });
  it("separates approval from execution and preserves execution audit", () => {
    let request = submitted();
    const reviewers: Array<[string, string]> = [["EMP-MANAGER", "propertyManager"], ["EMP-FINANCE", "financeManager"]];
    for (const [actorId, role] of reviewers) {
      const next = decideApprovalRequest({ request, policy, actorId, actorRoles: [role], decision: "approved", reason: "Reviewed", occurredAt: "2026-12-06T08:10:00Z", expectedMaterialVersion: 1 });
      if (typeof next !== "object") throw new Error(next);
      request = next;
    }
    expect(request.status).toBe("executionPending");
    expect(executeApprovedRequest({ request, policy, actorId: "EMP-FINANCE", occurredAt: "2026-12-06T09:00:00Z" })).toBe("executorNotAllowed");
    const executed = executeApprovedRequest({ request, policy, actorId: "EMP-CASHIER", occurredAt: "2026-12-06T09:10:00Z" });
    expect(typeof executed).toBe("object");
    if (typeof executed !== "object") return;
    expect(executed.status).toBe("executed");
    expect(executed.audit.at(-1)?.type).toBe("executed");
  });
});
