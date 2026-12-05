# Frontend progress — Leave & Absence Management

- Date: 2026-12-05
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Decision coverage: Decision 0010 (partial frontend preview)
- Scope: frontend and pure preview-domain logic only

## Delivered

- New `/leave-management` workspace, localized Arabic/English and direction-aware through the existing application shell.
- Employee self-service request form and request withdrawal for the employee's own submitted request.
- HR/company/property manager preview workflow for employee selection, review, approval and rejection.
- Configurable sample leave types with active/inactive state, evidence-reference requirement and explicitly unconfigured pay treatment by default.
- Inclusive calendar-day estimate, strict date validation, employee/property-scoped overlap detection and explicit request transition graph.
- Reviewer comments required for approval/rejection.
- Each request now carries a local preview history beginning with the submitting employee, then appending every status transition with actor ID, timestamp and optional decision note; the route renders this timeline for each visible request.
- Privacy-aware reason display: the requesting employee can see their own reason; only the HR Manager preview role sees reasons across the manager queue, while other managers see limited request details.
- Entry points from People & Access and the employee My Work workspace.

## Decision 0010 safeguards

- No statutory entitlement, accrual, carry-forward, negative balance or payout rule is assumed.
- No leave balance is created, debited or adjusted. A balance ledger and policy versioning remain backend/policy work.
- Calendar days are explicitly not working days; working-day/hour calculations require an approved property calendar and effective-dated shift policy.
- A supporting document field accepts a reference only; no sensitive document upload or storage is implemented.
- Approved leave does not create attendance punches, change shifts or post payroll deductions.
- Date overlaps and related draft/published shift conflicts are surfaced on each affected request, with the work date, shift time, publication state and leave status; they do not automatically reject a request or mutate schedules.
- Local preview state is volatile and not shared across users/sessions; backend authorization, durable append-only audit history, attachment protection and durable workflow remain unimplemented. The displayed timeline is volatile preview data only and must not be treated as authoritative.

## Evidence

- `apps/web/src/routes/leave-management.tsx`
- `apps/web/src/fixtures/leave-management.ts`
- `apps/web/src/services/leave-management.ts`
- `apps/web/src/test/leave-management.test.ts`
- Entry point: `apps/web/src/routes/people-access.tsx`
- Employee shortcut: `apps/web/src/routes/my-work.tsx`

## Validation

Branch CI run 47502824883 passed lint, typecheck, unit tests and production build for the leave decision-history changes. The per-request shift-conflict presentation also passed branch CI run 47502954432 (lint, typecheck, unit tests and production build). This audit must not be treated as a live HR/payroll implementation or a completed Decision 0010.


## Cross-route preview continuity

Leave request/type state is now held in a root-level preview provider so it survives navigation between the employee My Work shortcut, People & Access entry point, and the leave workspace during the same browser session. It remains volatile: refresh, sign-out, another browser, or another staff session does not retain or synchronize it.

Provider evidence: `apps/web/src/providers/leave-management-preview-provider.tsx`, mounted by `apps/web/src/routes/__root.tsx`.


## Leave type / policy change audit preview

- Leave type edits now append a local history event with the active employee actor ID, timestamp, changed field names, before/after values and optional reason.
- The UI shows the per-type history, including who changed it and the exact preview values; a shared optional reason field can annotate the next change.
- No-op changes are ignored, malformed timestamps and missing actors are rejected, and existing history is preserved rather than replaced.
- New leave type creation also records its creator and initial values. Creation is blocked when no active employee identity is available.
- These records remain volatile browser-preview state. They are not tamper-proof, durable, server-authoritative audit records and do not constitute an approved policy version.
- Changing a pay-treatment or balance-consumption preview flag has no payroll, accrual, entitlement or balance side effect. Effective dates, policy approvals, historical request snapshots and backend authorization remain outstanding.


## Leave management access boundary review

- Manager visibility is now role-and-workspace scoped in the frontend preview: company owner, head-office admin and HR manager can manage from company workspace; property manager and operations director can manage only from property workspace.
- Employee self-service is allowed only for the employee role in employee workspace; a manager role cannot use the employee workspace to bypass its own scope.
- Company-wide access for operations directors is intentionally not granted because group membership filtering is not yet implemented. The preview does not treat a company workspace as proof of group authorization.
- This is still a client-side preview boundary. Server-side authorization, account-derived role assignments, group/property membership checks and database row-level security must be implemented before production use.
