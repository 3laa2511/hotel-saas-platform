# Frontend progress — organization configuration validation

- **Date:** 2026-12-06
- **Branch:** `feat/mvp-foundation`
- **Scope:** Decision 0002 frontend preview safeguards
- **Status:** Implemented in the local fixture-backed preview; not a persisted organization service.

## Implemented

- Added a reusable department configuration validator.
- Department codes are unique case-insensitively.
- Department templates must exist and match the selected central/property scope.
- Property-level departments require a known property.
- Central departments cannot be bound to one property.
- Shared-service names must be present in Arabic and English.
- Shared-service owners must resolve to an active central department.
- Shared-service coverage must contain at least one known property and cannot contain duplicates.
- Connected both validators to the organization setup screen; invalid drafts are rejected with bilingual feedback.
- Added tests for valid seeded records and all validation failures.

## Files

- `apps/web/src/services/organization-structure.ts`
- `apps/web/src/routes/organization-structure.tsx`
- `apps/web/src/test/organization-structure.test.ts`

## Verification

- GitHub Actions frontend workflow is the authoritative verification for lint, typecheck, unit tests, and production build. Record its result against the final commit before treating this batch as verified.
- No browser visual/E2E run is claimed.

## Remaining limitations

- The page remains a local preview using fixture state; refresh loses changes.
- Reporting lines are still free-text labels, not validated department/employee relationships.
- There is no approval workflow, effective-dated organization history, membership assignment, server authorization, or immutable audit.
- Backend implementation must validate company/property membership, ownership, scope, effective dates, and audit changes transactionally before operational use.
