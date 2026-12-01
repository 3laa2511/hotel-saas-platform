# Decision Record 0004 — Configurable Approval Workflows and Financial Thresholds

**Project:** Hotel SaaS Platform  
**Status:** Approval-workflow direction confirmed; operation-specific matrices, thresholds, and escalation rules remain to be configured and approved.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The platform will provide configurable, multi-step approval workflows. The company can define, by operation and organizational scope, who may:
- Initiate or submit a request.
- Review or validate it.
- Approve or reject it.
- Execute or post the approved action, where execution is a separate responsibility.

Not every operation requires every stage. Workflows must be configurable without code changes.

## 2. Configurable policy dimensions

Authorized administrators must be able to configure approval policies using relevant conditions, including:
- Operation type (for example refunds, discounts, purchasing, supplier payments, cash adjustments, payroll changes, journal entries, reservation exceptions, or inventory write-offs).
- Amount or value thresholds, with currency and effective dates.
- Property, department, and company-wide scope.
- Requester's role and organizational assignment.
- Required approval count and approval sequence.
- Whether approval is local, central, dual, or escalated.
- Delegation, absence coverage, and time limits.
- Exceptional cases and documented reasons.

The examples above are illustrative categories, not a finalized mandatory workflow list.

## 3. Illustrative example: guest refund

A possible workflow may be:
1. A front-desk employee submits a refund request with the reason and supporting reservation/folio reference.
2. The property manager reviews it.
3. If the amount or policy requires central finance approval, the request is routed to the authorized Head Office finance approver.
4. An authorized user executes the refund after approval, where payment-provider or accounting rules require a separate execution step.

The actual sequence and thresholds must be set by the company; this example does not establish fixed monetary limits.

## 4. Enforcement and audit requirements

- Approval policies are data-driven and versioned; do not hard-code monetary thresholds or approver names in application logic.
- Enforce requester, reviewer, approver, executor, operation, and scope permissions server-side.
- Approval must be tied to the exact request/version and material changes must invalidate or restart affected approvals.
- Record each submission, review, approval, rejection, delegation, escalation, and execution with actor, timestamp, scope, reason, and relevant before/after values.
- Prevent self-approval for restricted operations by default; any exception must be an explicit, audited company policy.
- Support separation of duties so the same person cannot perform incompatible stages when policy prohibits it.
- Do not treat an approval as proof that an external payment, refund, or accounting posting has successfully executed.
- Preserve an immutable history of the workflow and its policy version for audit.

## 5. Failure, delay, and escalation

The design must support configurable due times, reminders, escalation paths, and authorized reassignment/delegation. A timeout or unavailable approver must not silently approve a request. The fallback behavior is to remain pending or escalate according to the configured policy.

## 6. Still to be decided

- The operation catalogue and workflow required for each operation.
- Monetary thresholds and currencies.
- Which operations require local, central, dual, or sequential approval.
- Approval deadlines, reminders, escalation, and delegation policies.
- Which stages must be separated for each sensitive operation.
- Whether any emergency override is permitted and who can invoke it.

## 7. Implementation guardrails

- No invented default prices or monetary thresholds.
- No automatic approval solely because a timer expired.
- No self-approval for restricted actions unless explicitly permitted by an approved, audited policy.
- No client-side-only approval enforcement.
- Keep approval, execution, payment settlement, and accounting posting as distinct states where applicable.
- Do not create database migrations or production changes until the relevant workflows and authorization rules are sufficiently specified and approved.
