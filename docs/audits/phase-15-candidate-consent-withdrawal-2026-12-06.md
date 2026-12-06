# Phase 15 — Candidate consent withdrawal

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: add an explicit consent-withdrawal path and stop further recruitment preview processing. No backend, database, identity verification or deployment work.

## Delivered

- Candidate records can now capture a consent-withdrawal timestamp.
- HR can explicitly withdraw a candidate's consent from the recruitment card.
- Withdrawal moves the candidate to `withdrawn`, records the actor/time/reason in candidate history and adds a dedicated HR audit event.
- Further candidate stage progression is blocked after consent withdrawal.
- New reference-check requests are blocked for candidates whose consent was withdrawn.
- Repeated withdrawal is rejected. Hired candidates cannot be processed through this pre-hire withdrawal action.
- The UI displays the withdrawn-consent state and exposes the stop-processing action only for eligible pre-hire candidates.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — consent withdrawal timestamp, transition guards and audit event.
- `apps/web/src/components/property/hr-development-preview.tsx` — bilingual withdrawal control and state label.
- `apps/web/src/test/hr-development.test.ts` — verify processing stop, repeated withdrawal rejection and reference-check blocking.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — update decision 0013 evidence and latest CI run.

## Verification

- GitHub Actions run **47664390125**, commit `ba84d472559e768b2591371f3d2ac09f841bddf3`: **success**.
- Lint, typecheck, unit tests and production build passed.
- **582 tests passed across 53 test files.**
- Playwright Chromium desktop (1440px) and narrow mobile (390px) screenshot smoke passed for `/` and `/reports`; artifact `hotel-frontend-browser-smoke` uploaded.
- This is not full workflow E2E coverage; screenshots have not been visually reviewed here.

## Limitations

Consent withdrawal is a local preview control, not enforceable privacy compliance. It stops subsequent UI-level recruitment operations but does not erase candidate data, execute a retention/deletion policy, propagate to connected systems, or enforce restrictions server-side. Those require authenticated server workflows and a reviewed retention policy. Decision 0013 remains **Partial preview**.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
