# Phase 12 — Recruitment to employee lifecycle integration

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: connect accepted-offer preboarding conversion to the shared People & Access employee preview registry. No backend, database, authentication, payroll or deployment work.

## Delivered

- Preboarding conversion now creates an actual `EmployeeRecord` in the shared People & Access preview registry, rather than only changing the recruitment candidate stage.
- The new employee record is created with `onboarding` employment status, the accepted offer's job title, the requisition's department and the property scope from the offer/requisition.
- The conversion is still an explicit action after all required checklist items are complete and the offer is accepted.
- Existing employee IDs are checked before conversion; duplicate IDs block the action.
- A People & Access employee history event records that the record came from accepted preboarding.
- No login account or role assignment is created automatically. Those remain separate, deliberate workflows.
- The recruitment candidate transitions to hired and the preboarding record stores the new employee ID only when the conversion guard succeeds.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — reject employee IDs already present in the shared registry during conversion.
- `apps/web/src/components/property/hr-development-preview.tsx` — construct the onboarding employee record from the accepted offer/requisition and call the shared-registry callback.
- `apps/web/src/routes/people-access.tsx` — append the employee to shared preview state and add a People & Access history event.
- `apps/web/src/test/hr-development.test.ts` — verify employee-ID collision blocks conversion.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — clarify the decision 0013 evidence and remaining scope.

## Verification

- GitHub Actions run **47654005488**, commit `2c80ad28cee5ab618a80bf5487c1ca8684c4fb04`: **success**.
- Lint, typecheck, unit tests and production build passed.
- **579 tests passed across 53 test files.**
- Playwright Chromium desktop (1440px) and narrow mobile (390px) screenshot smoke passed for `/` and `/reports`; artifact `hotel-frontend-browser-smoke` uploaded.
- This is not full browser workflow E2E coverage; screenshots have not been visually reviewed here.

## Limitations

The employee registry is shared local preview state and remains volatile. There is no durable employee master record, authenticated actor, server-side authorization, employee number allocation service, payroll onboarding, account provisioning or role assignment integration. Decision 0013 remains **Partial preview**.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
