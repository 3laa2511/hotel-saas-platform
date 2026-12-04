# Front-desk arrival readiness — 2026-12-05

- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: frontend preview only; no backend, database, or production deployment.

## Delivered

The Front Desk guest detail panel now includes an arrival check-in readiness checklist for confirmed arrivals. It derives four independent gates from shared preview records:

1. Reservation is confirmed.
2. A physical room is assigned.
3. Identity review is complete.
4. Every assigned room is uniquely present, matches the reservation room type, has sufficient aggregate capacity, is vacant, clean, maintenance-clear, active, and not blocked by room-release readiness.

The checklist consumes the same property-scoped accommodation, housekeeping, maintenance, inventory-verification, and reservation preview sources used by the stay lifecycle. It does not create a second copy of operational state. The actual check-in action remains in the Stay Lifecycle workspace, where the same room readiness validation is enforced.

The queue date now comes from the active property timezone. In-house records must be within the active stay interval; checked-in records whose departure date has passed are routed to the departure queue instead of remaining in-house indefinitely.

## Evidence

- Readiness rule: `apps/web/src/fixtures/front-desk-simulation.ts`
- Front Desk screen: `apps/web/src/components/property/front-desk-workflow-page.tsx`
- Tests: `apps/web/src/test/front-desk-simulation.test.ts`

## Validation

CI run `47436371039` passed for the complete front-desk change set:
- Dependency installation
- Lint
- TypeScript
- Unit tests
- Production build

## Remaining limitations

This is a local in-memory frontend preview. It does not verify identity documents, perform legal guest registration, persist a check-in checklist, synchronize concurrent reception users, or replace server-side authorization. Those capabilities remain backend/integration work. The overall Front Desk and reservation decision coverage remains partial until the full decision catalogue is re-audited.
