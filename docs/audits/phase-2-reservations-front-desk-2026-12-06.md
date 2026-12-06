# Phase 2 — Reservations, front desk and guest stay lifecycle

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Scope reviewed

- Individual and walk-in booking creation with room availability, capacity, published rate-plan quote snapshots and distinct guest/payer identities.
- Public booking request review, physical room proposal and inquiry conversion.
- Reservation lifecycle: inquiry, temporary hold, pending confirmation, confirmed, checked in, checked out, cancelled, no-show and expired.
- Reservation event history, cancellation/expiry reasons, room/date amendment controls and room-move history.
- Arrival, in-house and departure queues; identity review; room readiness; guest folio linkage; checkout room-night posting; departure cleaning task creation.
- Group reservation draft validation and all-or-nothing room allocation.
- Guest profile linking and property isolation.

## Fixes in this phase

1. Reservation/front-desk operational dates now derive from the current date in the active property's configured timezone. New booking defaults, check-in eligibility, no-show eligibility and immediate room moves no longer rely on the historical `SAMPLE_TODAY` constant.
2. New manual bookings reject arrival dates earlier than the active property's business date.
3. A temporary hold no longer stores the fabricated string `Manual expiry policy not configured` as an expiry timestamp. Without an approved hold-duration policy, the hold remains inventory-blocking until a staff member explicitly expires it with a required reason. The expiry action now uses the operator-entered reason rather than a hardcoded sample reason.
4. Hold expiry tests cover both no configured expiry (continues blocking) and an explicit valid expiry timestamp.
5. Reservation date amendments now require the original linked rate plan to remain published and cover the entire amended stay, capture a fresh immutable nightly rate snapshot, revalidate room readiness and room conflicts, and record the reason. If the original plan cannot quote the new dates, the amendment is rejected without mutating the reservation. Taxes, fees and discounts are not fabricated or silently recalculated.
6. Folio synchronization remains tied to reservation date/guest updates; checkout continues to preserve outstanding balance and avoid duplicate room-night postings.

## Validation status

- GitHub Actions run `47617294274` for commit `84bc56f9296e82f2c90fdd5089dbc3cd7a2a309a` completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 45 test files passed, 528 tests passed. The initial new hold-expiry test had a strict optional-property typing issue; it was corrected by representing an absent expiry as an absent property. Added direct tests for property-business-date arrival eligibility, including past and malformed dates.
- No browser visual/E2E run is claimed here.

## Remaining explicit dependencies

- Reservation, room inventory, guest identity, folio, housekeeping and audit mutations are preview-state only. The production backend must execute them atomically and enforce no-overbooking constraints at database transaction time.
- Hold duration/expiry, no-show cutoff, cancellation/refund/fee policy and payment capture require approved property/company policy. No default durations, cutoff hours or fees are invented.
- Guest identity document capture/verification and retention requirements are policy- and jurisdiction-dependent; the preview records a review flag only and stores no identity document.
- Date amendments can re-quote only while the original rate plan remains published and valid. If the plan is retired or no longer covers the stay, the user must choose an approved replacement rate plan through a separately reviewed pricing workflow.
- Stay extensions remain blocked until the additional-night quote and folio posting workflow is explicitly reviewed; no old rate is silently carried forward.
- Multi-room public booking conversion remains blocked until per-room guest, allocation and pricing snapshots are supported.
- Messaging, payment gateways and external booking channel synchronization are not active.

## Exit criteria

1. Current-head CI passes all checks.
2. Browser acceptance review covers create/search/confirm/hold-expire/amend/check-in/room-move/checkout and public request conversion in Arabic RTL and English LTR.
3. The 132-decision audit links reservation/front-desk decisions to screens, implementation evidence, tests and backend dependencies.
4. No preview-only mutation is described as a persisted production action.
