# Phase 14 — Candidate reference-check workflow

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: add a consent-gated reference-check workflow to recruitment preview. No external communications, backend, database, authentication or deployment work.

## Delivered

- Added reference-check records linked to a candidate, including reference name, professional relationship, contact metadata, request timestamp and status.
- Reference checks can only be created after the candidate reaches the `reference_checks` stage and has recorded candidate consent.
- A reference outcome can be recorded once, by an HR-side actor rather than the candidate, with a required note and a timestamp no earlier than the request.
- Supported outcomes are `verified`, `unable_to_verify` and `declined`; no universal pass/fail interpretation is assumed.
- Added bilingual Arabic/English UI to record a request and then capture its outcome.
- The UI explicitly labels contact details as metadata and states that no message or call is sent automatically.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — reference-check data model, state, ID uniqueness, consent/stage guard, outcome transition and audit events.
- `apps/web/src/components/property/hr-development-preview.tsx` — bilingual reference-check request/outcome workflow.
- `apps/web/src/test/hr-development.test.ts` — stage/consent lifecycle, actor separation, chronology and one-time outcome tests.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — updated decision 0013 evidence and latest CI run.

## Verification

- GitHub Actions run **47664055714**, commit `feaa254c476e6ca5a310090a8a314c8a58a49fda`: **success**.
- Lint, typecheck, unit tests and production build passed.
- **581 tests passed across 53 test files.**
- Playwright Chromium desktop (1440px) and narrow mobile (390px) screenshot smoke passed for `/` and `/reports`; artifact `hotel-frontend-browser-smoke` uploaded.
- This is not full workflow E2E coverage; screenshots have not been visually reviewed here.

## Limitations

Reference contact data and outcomes remain local volatile preview metadata. The system does not send email/SMS, initiate calls, validate reference identity, securely collect candidate documents, or enforce candidate consent on a server. Decision 0013 remains **Partial preview**.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
