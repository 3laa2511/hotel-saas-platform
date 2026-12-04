# Group reservation draft workflow — 2026-12-05

- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: frontend-only session preview; no backend or database changes.

## Delivered

The multi-room group reservation builder now lets reception save a reviewed group draft into an in-session list after its review fingerprint is still current.

The saved local draft retains its reviewed summary: group/contact, assigned physical units, guests per room, payer responsibility, room-specific published rate snapshots, room count and guest count. Each saved draft receives a unique session reference even when multiple drafts are saved within the same millisecond. The saved card now retains property, arrival/departure dates, currency and pre-tax/fee room subtotal so the snapshot remains understandable even if the builder inputs later change. Reception can remove an obsolete local draft from the in-session list.

The save action is only enabled for a current reviewed draft. Any change to the source data invalidates the review and prevents saving the stale summary.

## Evidence

- UI: `apps/web/src/components/property/group-reservation-builder.tsx`
- Workflow model: `apps/web/src/fixtures/group-reservation.ts`
- Application boundary: `apps/web/src/services/group-reservations.ts`
- Tests: `apps/web/src/test/group-reservation.test.ts`

## Boundaries and remaining work

This creates a local preview draft only. It does not create separate room reservations, guest folios, inventory holds, charges, deposits, or payments; drafts are not persisted across sessions or synchronized across staff. Saved drafts cannot yet be reopened into the editable builder or converted into live reservations. The backend must later own durable group and per-room reservation records, transactionally reserve inventory, create linked folios, enforce permissions, and maintain audit history.

Decision coverage remains partial; do not count the group reservation decision complete based on this preview.

## Validation

CI run `47436785248` passed for the implementation and tests:
- Lint
- TypeScript
- Unit tests
- Production build
