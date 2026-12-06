export type ApprovalStatus = "pending" | "rejected" | "approved" | "executionPending" | "executed";
export type ApprovalDecision = "approved" | "rejected";
export interface ApprovalStage {
  id: string;
  label: { ar: string; en: string };
  eligibleRoles: string[];
}
export interface ApprovalPolicy {
  id: string;
  operation: string;
  scopeType: "company" | "property";
  scopeId: string;
  version: number;
  stages: ApprovalStage[];
  requireSeparationOfDuties: boolean;
  requireSeparateExecutor: boolean;
  active: boolean;
}
export interface ApprovalAuditEvent {
  id: string;
  requestVersion: number;
  type: "submitted" | "approved" | "rejected" | "materialChange" | "executed";
  actorId: string;
  occurredAt: string;
  stageId?: string;
  reason?: string;
  fromVersion?: number;
  toVersion?: number;
}
export interface ApprovalRequest {
  id: string;
  policyId: string;
  policyVersion: number;
  operation: string;
  scopeType: "company" | "property";
  scopeId: string;
  requesterId: string;
  summary: string;
  details: string;
  materialVersion: number;
  currentStageIndex: number;
  status: ApprovalStatus;
  decisions: { stageId: string; actorId: string; decision: ApprovalDecision; reason: string; occurredAt: string; requestVersion: number }[];
  executorId?: string;
  audit: ApprovalAuditEvent[];
}
export type ApprovalError =
  | "policyInactive" | "policyMissingStages" | "invalidRequest" | "requestNotPending"
  | "actorRequired" | "reasonRequired" | "timestampInvalid" | "stageMissing"
  | "roleNotEligible" | "selfApproval" | "separationOfDuties" | "staleRequestVersion"
  | "executionNotReady" | "executorNotAllowed" | "policyIdentityInvalid" | "policyVersionInvalid" | "duplicateStageId" | "policyRequestMismatch";

export function validateApprovalPolicy(policy: ApprovalPolicy): ApprovalError | null {
  if (!policy.active) return "policyInactive";
  if (!policy.id.trim() || !policy.operation.trim() || !policy.scopeId.trim()) return "policyIdentityInvalid";
  if (!Number.isInteger(policy.version) || policy.version < 1) return "policyVersionInvalid";
  if (!policy.stages.length || policy.stages.some((stage) =>
    !stage.id.trim() || !stage.label.ar.trim() || !stage.label.en.trim() ||
    !stage.eligibleRoles.length || stage.eligibleRoles.some((role) => !role.trim())
  )) return "policyMissingStages";
  const stageIds = policy.stages.map((stage) => stage.id.trim());
  if (new Set(stageIds).size !== stageIds.length) return "duplicateStageId";
  return null;
}
export function submitApprovalRequest(input: {
  id: string; policy: ApprovalPolicy; requesterId: string; summary: string; details: string; occurredAt: string;
}): { ok: true; request: ApprovalRequest } | { ok: false; error: ApprovalError } {
  const policyError = validateApprovalPolicy(input.policy);
  if (policyError) return { ok: false, error: policyError };
  if (!input.id.trim() || !input.requesterId.trim() || !input.summary.trim() || !input.details.trim()) return { ok: false, error: "invalidRequest" };
  if (!Number.isFinite(Date.parse(input.occurredAt))) return { ok: false, error: "timestampInvalid" };
  const request: ApprovalRequest = {
    id: input.id, policyId: input.policy.id, policyVersion: input.policy.version,
    operation: input.policy.operation, scopeType: input.policy.scopeType, scopeId: input.policy.scopeId,
    requesterId: input.requesterId.trim(), summary: input.summary.trim(), details: input.details.trim(),
    materialVersion: 1, currentStageIndex: 0, status: "pending", decisions: [],
    audit: [{ id: input.id + "-A1", requestVersion: 1, type: "submitted", actorId: input.requesterId.trim(), occurredAt: input.occurredAt }],
  };
  return { ok: true, request };
}
export function decideApprovalRequest(input: {
  request: ApprovalRequest; policy: ApprovalPolicy; actorId: string; actorRoles: string[];
  decision: ApprovalDecision; reason: string; occurredAt: string; expectedMaterialVersion: number;
}): ApprovalRequest | ApprovalError {
  const { request, policy } = input;
  const policyError = validateApprovalPolicy(policy);
  if (policyError) return policyError;
  if (request.policyId !== policy.id || request.policyVersion !== policy.version) return "requestNotPending";
  if (request.operation !== policy.operation || request.scopeType !== policy.scopeType || request.scopeId !== policy.scopeId) return "policyRequestMismatch";
  if (request.status !== "pending") return "requestNotPending";
  if (request.materialVersion !== input.expectedMaterialVersion) return "staleRequestVersion";
  if (!input.actorId.trim()) return "actorRequired";
  if (!input.reason.trim()) return "reasonRequired";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "timestampInvalid";
  const stage = policy.stages[request.currentStageIndex];
  if (!stage) return "stageMissing";
  if (!input.actorRoles.some((role) => stage.eligibleRoles.includes(role))) return "roleNotEligible";
  if (input.actorId === request.requesterId) return "selfApproval";
  if (policy.requireSeparationOfDuties && request.decisions.some((decision) => decision.actorId === input.actorId)) return "separationOfDuties";
  const decision = { stageId: stage.id, actorId: input.actorId, decision: input.decision, reason: input.reason.trim(), occurredAt: input.occurredAt, requestVersion: request.materialVersion };
  const audit: ApprovalAuditEvent = {
    id: request.id + "-A" + (request.audit.length + 1), requestVersion: request.materialVersion,
    type: input.decision, actorId: input.actorId, occurredAt: input.occurredAt,
    stageId: stage.id, reason: input.reason.trim(),
  };
  if (input.decision === "rejected") return { ...request, status: "rejected", decisions: [...request.decisions, decision], audit: [...request.audit, audit] };
  const nextStage = request.currentStageIndex + 1;
  const completed = nextStage >= policy.stages.length;
  return {
    ...request, currentStageIndex: nextStage, status: completed ? "executionPending" : "pending",
    decisions: [...request.decisions, decision], audit: [...request.audit, audit],
  };
}
export function reviseApprovalRequest(input: {
  request: ApprovalRequest; actorId: string; summary: string; details: string; reason: string; occurredAt: string;
}): ApprovalRequest | ApprovalError {
  if (!["pending", "rejected", "approved", "executionPending"].includes(input.request.status)) return "requestNotPending";
  if (!input.actorId.trim()) return "actorRequired";
  if (!input.reason.trim()) return "reasonRequired";
  if (!input.summary.trim() || !input.details.trim()) return "invalidRequest";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "timestampInvalid";
  const nextVersion = input.request.materialVersion + 1;
  const { executorId: _previousExecutor, ...requestWithoutExecutor } = input.request;
  return {
    ...requestWithoutExecutor, summary: input.summary.trim(), details: input.details.trim(),
    materialVersion: nextVersion, currentStageIndex: 0, status: "pending", decisions: [],
    audit: [...input.request.audit, {
      id: input.request.id + "-A" + (input.request.audit.length + 1), requestVersion: nextVersion,
      type: "materialChange", actorId: input.actorId.trim(), occurredAt: input.occurredAt,
      reason: input.reason.trim(), fromVersion: input.request.materialVersion, toVersion: nextVersion,
    }],
  };
}
export function executeApprovedRequest(input: {
  request: ApprovalRequest; policy: ApprovalPolicy; actorId: string; occurredAt: string;
}): ApprovalRequest | ApprovalError {
  const policyError = validateApprovalPolicy(input.policy);
  if (policyError) return policyError;
  if (input.request.policyId !== input.policy.id || input.request.policyVersion !== input.policy.version) return "executionNotReady";
  if (input.request.operation !== input.policy.operation || input.request.scopeType !== input.policy.scopeType || input.request.scopeId !== input.policy.scopeId) return "policyRequestMismatch";
  if (input.request.status !== "executionPending") return "executionNotReady";
  if (!input.actorId.trim()) return "actorRequired";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "timestampInvalid";
  if (input.policy.requireSeparateExecutor && input.request.decisions.some((decision) => decision.actorId === input.actorId)) return "executorNotAllowed";
  return {
    ...input.request, status: "executed", executorId: input.actorId.trim(),
    audit: [...input.request.audit, {
      id: input.request.id + "-A" + (input.request.audit.length + 1), requestVersion: input.request.materialVersion,
      type: "executed", actorId: input.actorId.trim(), occurredAt: input.occurredAt,
    }],
  };
}
