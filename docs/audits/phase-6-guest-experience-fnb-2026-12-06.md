# Phase 6 — Guest experience, F&B and supporting services

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Scope implemented in this batch

- Guest service request intake, department routing, SLA preview, task linkage to housekeeping/maintenance, request lifecycle and guest complaint/recovery workflow.
- Guest profile creation and potential duplicate review.
- Food and beverage outlet/menu setup, order capture, kitchen item states, service delivery and room-service folio linkage.

## Changes

1. Guest service requests marked completed with a chargeable price type no longer remain indefinitely at a "price approval required" status. Managers can enter an explicit approved amount and reason; the app validates the exact property/reservation folio, uses the service's unique source reference to prevent duplicate charging, appends a folio history event and surfaces the charge in the folio. It is explicitly a local preview charge, not a durable accounting posting or payment collection.
2. Guest profile duplicate detection now checks normalized display name, email and phone. It reports which signals matched, resets the separate-person confirmation when contact details change, and never auto-merges records or treats a match as proof of identity.
3. Added an F&B preview workspace for creating property outlets and priced menu items, opening dine-in/takeaway/room-service orders, routing item tickets through queued/preparing/ready states, serving orders, and posting room-service charges only to the exact matching checked-in guest folio.
4. F&B order lines snapshot menu prices at creation. The workflow requires an open outlet, matching currency, available menu item, positive safe quantity and active employee actor. Room service requires a checked-in reservation with a room assignment.
5. F&B room-service folio charges require a served order and a reason, match property/reservation/currency, preserve the folio event history, and reject duplicate source references. A folio charge does not imply payment collection.
6. F&B outlets, menu items and orders reset when the active property changes; the same is true for the existing guest-service preview state.

## Verification status

- GitHub Actions run `47620241387` for commit `8da8b6b8676dd167bebf98eb51fdb8661c73c807` completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 47 test files passed, 550 tests passed. Coverage includes guest-profile name/email/phone duplicate signals, F&B outlet currency and checked-in stay requirements, menu price snapshots, kitchen transitions, cancellation reasons and duplicate-safe room-service folio charges.
- No browser visual/E2E run is claimed here.

## Explicit gaps remaining in Phase 6

- F&B is a local preview only. No recipes, inventory depletion, tax/service-charge policy, table map, kitchen printer/KDS integration, online ordering, payment collection, refunds or durable order persistence.
- Guest portal identity verification remains a simulated preview; no OTP, secure guest session, external messaging or real guest authentication is connected.
- Marketing campaigns, consent-managed communication, loyalty tiers/points/benefits and redemption are not implemented. No earning rates, expiry periods or reward values are invented.
- Facilities management, security incident management, safety inspections and emergency response workflows are not yet implemented in this phase.
- Guest-service, complaint and F&B mutations remain in-memory; backend must enforce authenticated actors, property membership, idempotency, immutable audit events and atomic folio linkage.

## Exit criteria

1. Current-head CI passes all checks.
2. Browser acceptance review covers guest intake, request routing, complaint recovery, explicit folio pricing, duplicate guest review, outlet/menu/order/kitchen/room-service flows in Arabic RTL and English LTR.
3. Loyalty/marketing and facilities/security decisions are either implemented with approved rules or explicitly tracked as not implemented in the 132-decision audit.
