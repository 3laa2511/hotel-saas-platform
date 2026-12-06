# HR role-grant eligibility guard — 2026-12-06

## Change

- Added `validateRoleAssignmentEligibility` in `apps/web/src/services/people-access.ts`.
- New role assignments in `apps/web/src/routes/people-access.tsx` now require the employee record to be active, the linked login account to be active, and the account-to-employee relationship to match.
- The UI reports a specific bilingual reason and does not append the assignment or audit preview event when eligibility fails.
- Added fixture-backed coverage in `apps/web/src/test/people-access.test.ts` for the valid path, invited account, non-active employment, and mismatched account identity.
- Added `getRoleAssignmentLifecycleStatus` to resolve scheduled, active, and expired assignments from effective dates and an explicit business date.
- New assignments no longer compare against a fixed historical date; invalid calendar dates and end-before-start ranges are rejected.
- The UI derives the current business date from the assigned property's configured time zone (falling back to the browser time zone only when no property can be resolved).

## Boundary and rationale

An employee record and a login identity remain separate concepts. Being employed, being on leave, having an invitation, and having an active sign-in account are not interchangeable. In particular, an invited account must not receive a newly active role assignment before activation. Existing assignments are retained as historical records; this guard applies to creation of new assignments and does not silently revoke or rewrite existing ones.

## Verification status

GitHub Actions is the source of truth for lint, typecheck, unit tests, and production build. This is a client-side preview safeguard only. It is not authentication or authorization enforcement: the future backend must derive the actor from the authenticated session, validate account status and employment, verify company/property/department membership and effective dates, prevent privilege escalation, and persist assignment and audit changes transactionally. No backend, database, or production deployment was changed.
