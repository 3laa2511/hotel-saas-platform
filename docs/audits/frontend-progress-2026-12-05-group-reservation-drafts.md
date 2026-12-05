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


## Saved-draft usability refinement

The in-session saved-draft list now exposes an expandable per-room snapshot: allocated physical unit, room type, guest names and occupant types, payer, selected rate plan, room subtotal and nightly amounts. This makes the saved review inspectable without relying on the currently edited builder form.

Saving the exact same reviewed source snapshot twice is prevented. After saving, the action is disabled with a clear already-saved label; editing the source creates a new review fingerprint and permits a new distinct draft. A saved draft can still be deleted from the session list.

These controls do not change the persistence boundary: the list remains memory-only and saved drafts cannot yet be reopened for editing or converted into live reservations.

Implementation commit: `1bd389bf7dc92a1ed5a1943fb51098753fe94402`.


## Group payer integrity validation

The group-draft domain validator now rejects mixed payer scopes within one group. For group-level responsibility, it requires a non-empty group payer name and contact, and every room must reference the same payer ID, name and contact. This closes a gap where a caller could mark the group as single-payer while passing inconsistent room-level payer metadata. Unit tests cover consistent group payer data, missing group payer details, conflicting payer IDs and mixed room/group scopes.

Implementation commits: `a02752a993dca2712ec920f750a863adebc9a7cb` and `e5c29410fb5880bccf673de4fc1313087ed6b916`.


## Reopen saved drafts for editing

Each in-session saved card now retains the validated source draft in addition to its read-only review summary. Reception can reopen a compatible draft into the builder, restoring group/contact details, payer scope, room types, guest names and profile references, room-level payer selection, and rate-plan selections. Reopening does not silently overwrite or delete the saved snapshot; it returns the source to the editable form, where current allocation and rate validation must be reviewed again before another save.

The reopen action is disabled when the active property, stay dates or currency differ from the saved draft context. This avoids loading a draft into an unrelated property/date/monetary context. The original saved item remains available until explicitly deleted.

Implementation commit: `a4433daff004fab8ecaba4271c5ab9ad941bba41`.

This remains session-memory functionality: refresh, sign-out or another staff session loses the draft. It does not create live room reservations, holds, folios, charges, deposits or payments. No backend or database behavior was added.

Validation for this change is tracked by CI run `47460628352`.
