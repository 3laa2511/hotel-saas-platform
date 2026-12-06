# Phase 13 — Laundry and linen core workflow preview

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Decision: 0027 — Laundry and Linen Management
- Scope: first responsive frontend preview slice for linen catalogue and laundry batch processing. No backend, database, supplier connector, hardware integration or deployment work.

## Delivered

- Added a property-workspace Laundry & Linen route with Arabic and English labels.
- Added a shared linen catalogue preview with stable shared item codes, item categories, units, reusable flag and property-level par references.
- Added laundry batch creation with item, positive whole-number quantity, source and destination locations, and in-house or outsourced processing designation.
- Outsourced batches require a named provider; this is a record only and does not create a provider connection or acknowledgement.
- Added a guarded processing lifecycle: collected → received → sorted → washing → drying → finishing → inspection.
- Inspection can route a batch to ready, rewash, quarantine or condemn. Rewash loops back to washing. Quarantine, rewash and condemnation require a reason.
- Every local batch transition appends an event with actor, timestamp and optional reason.
- Added a compact operations summary for active batches, inspection queue and returned batches.
- Added access presets for property managers, housekeeping managers/staff and inventory managers. The route is limited to the property workspace.

## Files changed

- `apps/web/src/services/laundry-preview.ts` — local domain model, seeded linen catalogue, batch creation and guarded stage transitions.
- `apps/web/src/test/laundry-preview.test.ts` — four tests for quantity validation, ordered transitions, quality decisions/rewash loop and outsourced-provider requirement.
- `apps/web/src/routes/laundry.tsx` — responsive bilingual route and preview interactions.
- `apps/web/src/types/access.ts` — registered the laundry module key.
- `apps/web/src/config/navigation.ts` — property-only navigation route and icon.
- `apps/web/src/config/access.ts` — preview role access for property leadership, housekeeping and inventory.
- `apps/web/src/i18n/messages.ar.ts`, `apps/web/src/i18n/messages.en.ts` — Arabic/English module names and summaries.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — decision 0027 updated to Partial preview; counts now 50 partial, 79 not implemented and 2 architecture-only.
  
## Verification

- GitHub Actions run **47652734280**, code commit `b7a539897efffa31487e94acde646962c450d713`: lint, typecheck, unit tests, production build, desktop/mobile browser screenshot smoke and artifact upload all passed.
- Unit tests: **578 passed across 53 test files** (four new laundry tests).
- Browser smoke captured the existing home and reports routes at desktop and narrow mobile viewport sizes. This is rendering smoke only; the new laundry workflow was not covered by an automated browser E2E test, and screenshots were not visually reviewed.

## Explicit limitations

- All laundry data is local in-memory preview state and may be lost on reload.
- The catalogue and par levels are illustrative; there is no stock quantity ledger or reconciliation with Inventory.
- Batch movement does not issue/return stock, reserve linen, calculate partial returns, or reconcile shortages/damage.
- No supplier acknowledgements, contracts, pricing, invoice matching, cost allocation, laundry capacity, machine telemetry, or maintenance integration.
- No verified identity, server-side role/property authorization, durable audit history or concurrency protection.
- The preview does not certify hygiene, infection control or regulatory compliance.

## Next implementation slice

Continue decision 0027 with linen issue/return reconciliation, partial batch returns and discrepancy handling, then connect those workflows to the existing Inventory preview without creating a duplicate stock ledger. After that, add par-level demand planning and outsourced provider reconciliation.
