# Frontend progress — configurable approval workflows

- **Date:** 2026-12-06
- **Decision:** 0004 — Configurable Approval Workflows and Financial Thresholds
- **Branch:** `feat/mvp-foundation`
- **Status:** Frontend workflow engine and manager preview UI implemented; policy is illustrative and local-only.

## Implemented

- Data-driven policy shape with operation, company/property scope, policy version, ordered stages, eligible role identifiers, and separation-of-duties flags.
- Policy validation rejects blank identity/scope fields, invalid versions, incomplete stage labels/role gates, and duplicate stage IDs.
- Decision and execution paths revalidate policy activation/version and require an exact operation + company/property scope match with the request.
- Request submission captures requester, policy version, scope, operation, summary/details, material version, and initial audit event.
- Sequential approval/rejection with stage order, role eligibility, requester self-approval prevention, reviewer separation, reason requirement, expected request-version check, and timestamp validation.
- Material edits increment the request version, clear previous decisions, restart at the first stage, and append a material-change audit event.
- Final approval transitions to `executionPending`; execution is a separate action and can require an executor distinct from all approvers.
- Audit events retain actor, timestamp, request version, stage/reason, and material version transitions.
- Added bilingual preview workspace to the manager-facing My Work page.

## Files

- `apps/web/src/fixtures/approval-workflows.ts`
- `apps/web/src/services/approval-workflows.ts`
- `apps/web/src/components/approvals/approval-workspace.tsx`
- `apps/web/src/routes/my-work.tsx`
- `apps/web/src/test/approval-workflows.test.ts`

## Not configured / not claimed

- No monetary thresholds, currencies, operation catalogue, escalation deadlines, delegation, reminders, emergency overrides, or final approver matrix are invented. These remain policy decisions under 0004.
- The UI's preview actor and role selectors are demonstration controls, not authenticated identities or permissions.
- No real refund, payment, inventory write-off, payroll change, journal posting, or other operational action is executed.
- State and audit are in-memory only; refresh loses them.

## Backend requirements before operational use

- Load versioned, effective-dated policies from trusted storage and enforce all scope/role/stage rules server-side.
- Derive actor identity and memberships from authenticated session, not client-supplied role/actor fields.
- Lock and validate the exact request version during decisions; invalidate approvals on material edits atomically.
- Persist immutable audit events transactionally and apply idempotency to approval and execution commands.
- Enforce separation of duties and executor boundaries in backend authorization; distinguish approval from provider settlement/accounting posting.
- Add configured delegation, due dates, reminders, escalation and absence handling only after policy approval.

## Verification

- Unit coverage includes inactive/incomplete policy, role eligibility, ordered stages, self-approval, reviewer separation, rejection, stale version, material-change restart, separate execution, and execution separation.
- GitHub Actions result for the final branch head must be checked before marking the batch verified.
- No browser visual/E2E run is claimed.
