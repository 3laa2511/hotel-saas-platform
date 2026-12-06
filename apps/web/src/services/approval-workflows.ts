/** Frontend-only approval workflow engine. Server-side policy enforcement and durable audit are backend responsibilities. */
export {
  validateApprovalPolicy, submitApprovalRequest, decideApprovalRequest,
  reviseApprovalRequest, executeApprovedRequest,
} from "@/fixtures/approval-workflows";
export type {
  ApprovalStatus, ApprovalDecision, ApprovalStage, ApprovalPolicy,
  ApprovalAuditEvent, ApprovalRequest, ApprovalError,
} from "@/fixtures/approval-workflows";
