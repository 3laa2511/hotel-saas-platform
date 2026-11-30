# Implementation 003 — Complete role-aware workspaces and P0 frontend map

- **Status:** In progress — role/workspace, administration, and five property operations screen foundations implemented; remaining P0 coverage and browser review remain
- **Branch:** `feat/mvp-foundation`
- **Depends on:** Accepted ADR-0001, imported Lovable frontend, frontend scope gap audit
- **Scope:** Frontend information architecture and screen foundations only. No real authentication or backend implementation.

## Implementation progress

### Completed in the first vertical slice

- Expanded the preview catalogue to 22 role templates spanning platform, company/head office, property departments, employee self-service, guest, and owner/investor.
- Added typed workspace and scope models: platform, company, group/region, property, department, self, guest, and owner.
- Replaced shared admin navigation assumptions with differentiated role-specific preview module sets and mobile shortcuts.
- Updated role preview labels to use bilingual role definitions rather than the former seven-role translation map.
- Added distinct Arabic/English landing dashboards for Platform, Company/Head Office, Employee, Guest, and Owner/Investor; property operations retains the existing dashboard.
- Landing cards are explicitly marked not connected and do not claim real operational data or successful actions.
- Added tests for role catalogue completeness, workspace/scope coverage, role navigation differentiation, and mobile navigation invariants.

### Validation evidence

- `bun install --frozen-lockfile`: passed in isolated Vercel sandbox.
- `bun run lint`: passed with existing non-blocking React Fast Refresh warnings.
- `bun run typecheck`: passed.
- `bun run test`: 3 test files, 8 tests passed.
- `VERCEL=1 bun run build`: passed; existing chunk-size warning remains.
- No browser end-to-end test, GitHub Actions run, production deployment, authentication, or backend integration was performed.

### Remaining in this work order

- Add route foundations for the full P0 screen list, including Platform Overview, Companies & Properties, Activation & Trial, Entitlements, Support Access, Platform Audit, Company Portfolio, Central Departments, People & Access, Employee Directory, Role Assignments, Property Setup, Accommodation & Rooms, Reservations, Front Desk, Folios & Cashiering, Housekeeping, Maintenance, Guest Services, and Reports.
- Add explicit employee-record versus login-account/role-assignment UI models and foundations.
- Add tests for route coverage and denied/unavailable states, then perform responsive/browser review.
- Keep preview roles non-authoritative; backend authentication and authorization remain out of scope.

## Second implementation slice — administration foundations

- Added a dedicated `/administration` route with workspace-aware tabs for properties, company/central administration, platform activation/support, employee directory, and role assignments.
- Added explicit sample property, company/activation/support, employee, and role-assignment records; every record is marked as illustrative and non-live.
- Added employee directory messaging that employee records do not automatically create login accounts.
- Added visible distinction between employee records and login accounts/role assignments.
- Added clear no-op states: this screen does not create records, activate subscriptions, or grant permissions; backend APIs and server-side authorization are required.
- Linked non-property workspace landing pages to the administration foundation.

### Second-slice validation

- `bun install --frozen-lockfile`: passed.
- `bun run lint`: passed.
- `bun run typecheck`: passed.
- `bun run test`: passed (3 test files, 8 tests).
- `VERCEL=1 bun run build`: passed.
- Build generated the TanStack route tree; the sandbox working tree remained clean after validation.
- No browser E2E, GitHub Actions run, production deployment, or live integration was performed.

## Third implementation slice — property operations foundations

- Replaced the planned-state placeholders for Property Setup, Rooms, Reservations, Front Desk and Folios with bilingual, responsive screen foundations.
- Property Setup now shows the property profile, stay-policy review, room-type setup and user/role connection state.
- Rooms shows a sample room register, room readiness counts and illustrative room statuses.
- Reservations shows sample arrival/departure metrics and reservation register; no create/amend/confirm actions are exposed.
- Front Desk shows arrival/departure movement and special-request indicators; check-in/out and identity verification remain disabled.
- Folios shows a unified guest account covering room charges, F&B, services, taxes/fees, discounts, partial collections and outstanding balance. The example illustrates split tender (cash + card), third-party payer support and the absence of a remote payment gateway in the initial release. No payment is posted or collected by this UI.
- Navigation now marks these five foundations as available; housekeeping, maintenance, guest services and reports remain explicitly planned.
- Added a navigation regression test to protect the implemented/planned module boundary.

### Third-slice validation

- `bun install --frozen-lockfile`: passed.
- `bun run lint`: passed with pre-existing non-blocking React Fast Refresh warnings.
- `bun run typecheck`: passed after the TanStack route tree was regenerated by the build.
- `bun run test`: passed.
- `VERCEL=1 bun run build`: passed.
- No browser E2E, live API, database, payment processing, real check-in/out, or production deployment was performed.

## Source of truth

- Product roadmap: `docs/planning/master-product-scope-architecture-and-parallel-delivery-roadmap.md`
- Approved role baseline: Decision Record 0001 and related decisions 0002–0008.
- Gap audit: `docs/audits/frontend-scope-gap-audit.md`
- Existing frontend: `apps/web/`

## Goal

Evolve the imported property dashboard into the complete role-aware Hotel SaaS application shell, with separate Platform, Company/Head Office, Property, Guest, and Owner/Investor workspaces. Preserve the existing visual language and current dashboard; do not redesign the application from scratch.

## Required implementation

1. Create a typed workspace/context model for platform, company, group/region (where configured), property, department, self/assigned records, guest, and owner/investor scopes.
2. Replace the fixed seven-role preview catalogue with configurable role templates based on the approved role catalogue:
   - Internal Platform Super Admin.
   - Company Owner / Executive.
   - Head Office Administrator.
   - Operations Director / Regional Manager.
   - Finance Director / Accountant.
   - HR Manager / HR Officer.
   - Revenue / Reservations Manager.
   - Property General Manager.
   - Front Office / Reception Manager and Receptionist.
   - Housekeeping Manager and Staff.
   - Maintenance Manager and Technician.
   - F&B Manager and Staff.
   - Store / Inventory Manager.
   - Sales / Guest Relations / Customer Support.
   - Internal Auditor / Read-only Reviewer.
   - Employee self-service user.
   - Guest.
   - Owner / Investor / Board stakeholder.
3. Treat roles as UI preview templates only. Do not claim that preview roles are authenticated users or enforce authorization.
4. Add distinct workspace landing dashboards and navigation groups for:
   - Platform control plane.
   - Company / Head Office and portfolio.
   - Property operations (retain and extend the existing dashboard).
   - Employee self-service.
   - Guest portal.
   - Owner / Investor reports.
5. Add P0 route/screen foundations for Platform Overview, Companies & Properties, Activation & Trial, Entitlements, Support Access, Platform Audit, Company Portfolio, Central Departments, People & Access, Employee Directory, Role Assignments, Property Setup, Accommodation & Rooms, Reservations, Front Desk, Folios & Cashiering, Housekeeping, Maintenance, Guest Services, and Reports.
6. Keep the broader approved product catalogue discoverable as phased modules, including HR, procurement, inventory, F&B, CRM, guest portal, direct booking, call center, revenue management, assets/facilities, safety, transport, events, owner reporting, BI, audit, privacy, integrations, and enterprise governance.
7. Make the employee record, login account, role assignment, department membership, and reporting relationship visibly distinct concepts. The UI must not imply that creating an employee automatically creates a login.
8. Represent company-wide and property-level departments, shared services, and dual administrative/functional reporting without hard-coding department names as permission rules.
9. Provide differentiated navigation and mobile primary actions by role/workspace. Do not give Platform Super Admin and Company Admin identical menus.
10. Preserve Arabic/English parity, RTL/LTR, accessibility, responsive desktop/tablet/mobile layouts, sample-data markers, and existing design tokens.
11. Add typed fixture/service boundaries and tests for role navigation, workspace scope presentation, route coverage, translation parity, and denied/unavailable states.
12. Keep all not-yet-connected operations visibly disabled or sample-only. No fake check-in, payment, booking, approval, attendance, payroll, or employee-action success.

## Explicitly out of scope

- Supabase Auth integration, real user sessions, database schema/migrations, RLS, or production credentials.
- NestJS API or domain logic.
- Real employee, guest, property or financial records.
- Production Vercel deployment.
- Commercial subscription checkout, public marketplace, or automatic trial lockout.
- Any unapproved statutory HR/payroll calculations or sensitive identity-document processing.

## Acceptance criteria

- [ ] The shell can render each workspace distinctly using fixtures.
- [ ] Platform Super Admin, Company Owner/Head Office, Property Manager, department managers, employees, guests, and owners see differentiated navigation.
- [ ] Role/scope preview is clearly labelled as non-authoritative.
- [ ] Employee and account concepts are separate in UI models and forms.
- [ ] P0 routes exist with localized, responsive page foundations and explicit unconnected/sample states.
- [ ] Arabic and English message catalogues remain structurally identical.
- [ ] Unit tests cover access-preview and workspace navigation.
- [ ] Lint, typecheck, tests, and Vercel-target production build pass.
- [ ] No changes to `main`, production Supabase, or live property operations.

## Progress update — property operations workspace slice

- Added `apps/web/src/routes/operations.tsx` as a localized, responsive property operations preview with four areas: room status, reservations, front desk queue, and guest folios/cashiering.
- Added a property-workspace entry link from the workspace landing dashboard in `apps/web/src/routes/index.tsx`.
- The screen uses illustrative fixtures only. It does not create or update reservations, assign rooms, check guests in/out, post folio charges, or record payments.
- Folio presentation reflects the approved design constraints: combined guest folio, partial payments, split tender, third-party payer attribution, and no online gateway in the initial release.
- Validation is pending. A fresh Vercel sandbox could not be provisioned from the private GitHub source (Vercel API returned `bad_request`); the previous validation sandbox has no resumable snapshot. Therefore no lint, typecheck, test, build, or browser verification is claimed for this slice.
- This work order remains in progress; the broader P0 route map and backend/API contracts are not complete.

## Progress update — housekeeping, maintenance and guest services slice

- Replaced the planned-state placeholders for `/housekeeping`, `/maintenance`, and `/guest-services` with responsive, bilingual property-workspace previews.
- Housekeeping includes a room-task board, status filters, search, assignee and priority visibility.
- Maintenance includes a work-order register, search, priority/status visibility, and an explicit boundary that the UI does not control building systems or safety equipment.
- Guest Services includes a multi-channel request inbox, channel filters, search, priority/status visibility, and an explicit no-message/no-state-change sample-only boundary.
- Updated navigation module status for these three areas from planned to available preview screens. The role catalogue remains a UI preview only; backend authorization is not implemented.
- Sample fixtures only. No task assignment, work-order state transition, guest communication, approval, or live operational data mutation is implemented.
- Static review fixes applied for safe localized status/channel labels and unused imports.
- Automated validation remains pending because no usable sandbox could be created from this private repository through the available Vercel sandbox source path. No lint, typecheck, tests, build, browser E2E, CI, or deployment success is claimed for this slice.
- Work order remains in progress; property setup, deeper room/reservation/front-desk/folio workflows, API contracts, and backend authorization are still outstanding.


## Progress update — searchable registers and room-state separation

- Added localized search across the existing property setup, room, reservation, front-desk and folio sample registers. Search covers visible row values and record identifiers, and shows the filtered/total count plus an empty-result state.
- Expanded the room register to present occupancy, housekeeping readiness and maintenance condition as separate dimensions rather than combining them into one ambiguous room status.
- The room examples remain illustrative fixtures. No room inventory, occupancy, housekeeping or maintenance record is created or changed.
- This is a frontend-only enhancement. Automated validation is pending; no lint, typecheck, tests, build, browser E2E, CI or deployment is claimed for this change.


## Validation recovery — GitHub Actions run 50

- The first CI run exposed stale TanStack route types for the `/administration` and `/operations` routes. The generated route tree was updated and committed so TypeScript sees both routes before the build step.
- The next run exposed an outdated navigation test that still expected housekeeping, maintenance and guest services to be planned. The test now asserts those implemented preview screens are available while Reports remains planned.
- GitHub Actions **Web quality run 50** completed successfully on commit `92e9bcfee6dda5fd1967810c75e8176e930f87b0`.
- Verified steps: frozen Bun install, lint, typecheck, unit tests, and production build all passed. Unit tests: 3 files / 9 tests passed. Lint reports 8 existing non-blocking React Fast Refresh warnings.
- This is CI evidence for the committed branch snapshot. It is not browser E2E, a live backend/database integration, or a production deployment.


## Progress update — property structure and room inventory

- Added a dedicated property setup view at `/settings` with property identity, address, timezone, currency, operating-day start, illustrative arrival/departure times, building/floor structure, and room type catalogue (capacity, bed configuration and amenities).
- Added a dedicated room inventory view at `/rooms` with building/floor/type/capacity columns, localized search and occupancy filters.
- Introduced a shared illustrative property catalogue fixture with stable IDs and explicit references between rooms, buildings, floors and room types.
- Kept occupancy, housekeeping and maintenance as three separate room-state dimensions. A vacant room is not automatically considered sellable; housekeeping readiness and maintenance clearance also matter.
- Sample profile values, counts, names, times, currency, room categories and amenities are placeholders only and require property-owner review. No final rates, live records, mutations, check-in, room assignment or booking were introduced.
- Added catalogue integrity tests for unique IDs, valid building/floor/type references, capacities and independent room-state dimensions.
- GitHub Actions **Web quality run 56** passed on commit `b97e4e1285ef00f0a136432dda59fc912fcc2587`: frozen dependency install, lint, typecheck, 13 unit tests across 4 files, and production build.
- No browser E2E, backend/API/database integration, production deployment or live property operation is claimed. Work order remains in progress while deeper workflows and API contracts are pending.


## Progress update — reservation availability and draft review workflow

- Replaced the `/reservations` placeholder with a bilingual interactive booking workflow preview: arrival/departure dates, room type, adults/children, availability search, eligible-room selection, guest contact details and a local draft review.
- Added an isolated reservation simulation module with sample room blocks, sample nightly amounts and sample stay-length restrictions. All values are clearly illustrative and not approved hotel rates or policies.
- Availability simulation applies the hotel-night interval `[arrival, departure)`, excludes overlapping sample room reservations, rooms administratively blocked from sale, rooms not clean, rooms with maintenance blocks, and guest counts above the selected room type's capacity.
- Added an explicit review subtotal before taxes/fees/extras and documented that final pricing/cancellation/tax rules must come from the revenue engine. The preview does not save guest data, create a reservation, hold a room, collect payment or send confirmation.
- Documented required backend safeguards: recheck availability and price inside the booking transaction, prevent concurrent overlapping allocations at database level, and audit any authorized override. This UI simulation is not a substitute for those safeguards.
- Added reservation-engine tests for night counting, checkout-day boundary behavior, overlap detection, room readiness, capacity and sample rate/restriction metadata.
- GitHub Actions **Web quality run 61** passed on commit `5cf0525331cafd936fb6c6a621e9aa6d964e6d77`: dependency install, lint, typecheck, 20 unit tests across 5 files, and production build. The first test run caught a test expectation using the wrong room type; the fixture expectation was corrected and the subsequent full run passed.
- No browser E2E, real booking persistence, API/database integration, production deployment or live guest-data processing is claimed.


## Progress update — front desk arrival and departure workflow preview

- Replaced the /front-desk generic placeholder with a dedicated bilingual workflow preview covering expected arrivals, in-house guests, and guests due to depart on the pilot sample date.
- Added searchable guest movement queues and a selected-stay detail panel.
- Arrival review supports local room selection from the sample inventory, but only lists rooms that are vacant, clean, and maintenance-clear. These are independent room-state checks; no room is actually assigned.
- Added an explicit identity-review checkbox that stores no identity document. The local check-in preview can only be prepared when both the selected room passes the sample readiness checks and identity review is acknowledged.
- Departure review surfaces an illustrative folio balance and links to Folios & Cashiering. It does not collect payment, settle a balance, check a guest out, or assume that a zero balance or outstanding balance determines departure eligibility.
- Added pure front-desk simulation rules and unit tests for the three independent room readiness dimensions, eligible room filtering, and check-in preview gating.
- Explicitly leaves identity verification policy, deposits, early arrival, late checkout, and payment/settlement requirements configurable and unresolved pending property approval.
- No live guest data, identity documents, reservation status, room occupancy, folio, or payment is created or modified. No API/database integration or browser E2E is claimed.
- Automated GitHub Actions validation is pending for this commit.

- Tightened the check-in preview gate to require a confirmed sample reservation as well as a ready room and explicit identity-review acknowledgement. The room picker also excludes rooms already assigned to another sample arrival, preventing contradictory local preview allocations.


## Progress update — guest folio and cashiering workflow preview

- Replaced the `/folios` generic operations screen with a dedicated bilingual guest statement and cashiering preview.
- Added an itemized guest folio with separate room accommodation, food and beverage, services, early/late fees, taxes and discount categories. Sample values are illustrative only and are calculated in integer piasters to avoid floating-point currency drift.
- Added payment preview lines for cash, card through POS, bank transfer, and Instapay/local wallet. The UI demonstrates split tender across methods and retains payer attribution as guest, another person, or company/organization.
- Partial payments are supported in the local preview. Cash and POS card lines are treated as received in the sample only; bank transfers and Instapay/local wallet lines remain pending verification and do not reduce the amount due until reconciled.
- Added validation for positive amounts, preventing over-allocation of the folio, and requiring a named payer for third-party payments. Preview lines can be removed locally.
- Tests cover integer-piaster totals, split tender, pending-transfer treatment, and third-party payer validation.
- The screen explicitly states that no money is collected or posted, no bank/POS/Instapay connection exists, and no remote payment gateway is included in the initial release. Real posting requires backend authorization, evidence, reconciliation, idempotency and audit logging.
- Guest-to-guest split billing remains optional and undecided; refunds, voids, write-offs, adjustments and reversing accounting entries remain outside this preview and require controlled server-side workflows.
- Automated validation is pending for this slice. No live accounting, payment processing, bank reconciliation, API/database integration, browser E2E or deployment is claimed.

### Folio/cashiering validation evidence

- Validated exact branch snapshot `66e7538d0d42f56335531e29076dab27d0182fbd` in the isolated Vercel validation sandbox after fetching the branch from GitHub.
- `bun install --frozen-lockfile`: passed (546 installs checked, no lockfile changes).
- `bun run lint`: passed; 8 existing non-blocking React Fast Refresh warnings remain in shared UI/provider files.
- `bun run typecheck`: passed after correcting typed payment-validation error codes.
- `bun run test`: 7 test files / 27 tests passed, including 4 new folio simulation tests and the existing reservation, front-desk, property catalogue, access, routing and i18n suites.
- `VERCEL=1 bun run build`: passed; Vercel/Nitro output generated. Existing large-chunk warning remains.
- No browser E2E, real payment, bank/POS reconciliation, API/database integration or production deployment was performed.

### Cashier shift lifecycle preview

- Added a dedicated `/cashier-shift` preview for opening float, cash receipts, safe deposits, expected closing cash, physical cash count, shift close, and over/short variance.
- Drawer arithmetic uses integer piasters. Only received cash tender contributes to drawer receipts; card POS and pending bank/Instapay transfers are excluded. Cash payouts/refunds, real drawer hardware, bank/POS integrations, and persisted shift records remain out of scope pending backend contracts and approval.
- Added pure calculation and validation tests for cash-only inclusion, safe deposits, over/short variance, EGP-to-piaster parsing, and close guards.
- The route reuses the folio permission boundary and is preview-only; no financial close or real cash movement is recorded.


## Progress update — operations and finance reporting preview

- Replaced the Reports placeholder with a bilingual, responsive dashboard covering room inventory/occupancy, housekeeping status, maintenance exceptions, folio charges, received collections by payment method, balance due, and cashier shift reconciliation.
- Added pure report builders derived from existing room, folio and cashier-shift fixtures. Financial amounts remain integer piasters until display formatting.
- The dashboard labels the dataset as sample-only, explains that the current snapshot covers one pilot property, and explicitly defers date-range filtering, export, multi-property aggregation and database-backed reporting.
- Added unit tests for room-count reconciliation, sample occupancy, folio collection totals, payment-method separation and cash drawer reconciliation; updated the navigation status regression assertion to include Reports.
- Reports navigation is now marked available as a preview screen. No real financial statements, audit-grade reporting, scheduled reports, exports, or server authorization are claimed.
- GitHub Actions Web quality run 84 passed on commit `b729380fd46d606777fbfd9dca02187c3706075c`: frozen Bun install, lint, typecheck, 9 test files / 35 tests, and production build all passed. Lint retains 8 existing non-blocking React Fast Refresh warnings.


### Reporting preview validation evidence

- GitHub Actions **Web quality run 84**: https://github.com/3laa2511/hotel-saas-platform/actions/runs/46521715912
- Validated commit: `b729380fd46d606777fbfd9dca02187c3706075c`.
- Frozen Bun install, ESLint, TypeScript typecheck, all unit tests (9 files / 35 tests), and production build passed.
- ESLint reports 8 existing non-blocking React Fast Refresh warnings.
- The initial run 83 caught the expected stale navigation assertion after Reports became available; the assertion was updated in the next commit and run 84 passed.
- No browser E2E, live API/database integration, production financial reporting, export, multi-property aggregation or deployment was performed.


## Progress update — date-filtered reservation movement reporting preview

- Added a dedicated sample reservation movement dataset with confirmed arrivals, checked-in departures, cancellations, and no-shows.
- Added inclusive date-range calculations and daily rows for arrivals, departures, cancellations, and no-shows. Cancellation and no-show events are attributed to their planned arrival date; departures count only stays already checked in.
- Added date filters, validation for malformed/reversed ranges, daily movement table, and range totals to the bilingual Reports page.
- Added tests for multi-day totals, a single-day range, status separation, and invalid date handling.
- All records and counts are illustrative fixtures. This does not read live reservations, infer real occupancy, or change any reservation. Financial reports remain unfiltered and sample-only; export, multi-property aggregation, API/database integration, and browser E2E remain out of scope.
- Validation is pending until the GitHub Actions run completes.
