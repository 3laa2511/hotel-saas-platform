# Phase 13 — Recruitment offer expiry controls

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: enforce offer expiry in the recruitment preview workflow. No backend, database, messaging, authentication or deployment work.

## Delivered

- Offer creation rejects invalid expiry dates and expiry dates that are already elapsed at creation time.
- Candidate acceptance is blocked once the offer's expiry date has passed; the action returns the explicit `offer_expired` result and does not mark the candidate hired.
- HR can explicitly transition an approved offer to `expired` after its expiry date.
- An offer already expired cannot be expired a second time.
- The recruitment UI shows the expiry action only for approved offers whose expiry date has elapsed.
- Existing approved offer acceptance/rejection flows remain available while the offer is still valid.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — expiry validation, late-acceptance guard, explicit expiry transition and audit event.
- `apps/web/src/components/property/hr-development-preview.tsx` — show the expired-offer action when appropriate.
- `apps/web/src/test/hr-development.test.ts` — verify late acceptance rejection and one-time expiry transition.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — update decision 0013 evidence and CI verification.

## Verification

- GitHub Actions run **47663690128**, commit `da7483da6677ccb7f89699b9a430be3b1f2e5645`: **success**.
- Lint, typecheck, unit tests and production build passed.
- **580 tests passed across 53 test files.**
- Playwright Chromium desktop (1440px) and narrow mobile (390px) screenshot smoke passed for `/` and `/reports`; artifact `hotel-frontend-browser-smoke` uploaded.
- This is not full workflow E2E coverage; screenshots have not been visually reviewed here.

## Remaining recruitment gaps

Reference checks and structured candidate communication templates/delivery are still absent. Candidate identity verification, secure candidate document collection and consent lifecycle enforcement need server-backed workflows. The preview still uses local volatile state and does not create an authenticated employee account.

## Product status

Decision 0013 remains **Partial preview**. The 132-decision matrix currently records:
- 50 partial frontend previews;
- 79 not implemented;
- 1 architecture/registry preview;
- 2 architecture-only decisions.

These are evidence classifications, not completion percentages. All 50 partial decisions still need gap closure and verification; 82 decisions have no implemented workflow beyond architecture/registry preview. Source decision 0115 is missing and cannot be implemented accurately until restored.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
