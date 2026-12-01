# Frontend-to-Backend Readiness Audit — 2026-12-01

Repository: 3laa2511/hotel-saas-platform  
Branch: feat/mvp-foundation  
Reviewed head: 4196109c31c60d983ffaff334b5265b2896ca59d

Scope: frontend routes, providers, fixtures, services, P0 implementation work order, and master roadmap. This is a frontend-only review. No backend, database, authentication, payment gateway, production data, merge, or deployment was introduced.

## 1. Existing foundations

- Role-aware workspace previews for platform, company/head office, property, employee, guest, and owner/investor.
- P0 route foundations for administration, company lifecycle, portfolio, organization structure, people/access, property setup, accommodation setup, rooms, reservations, front desk, folios, housekeeping, maintenance, guest services, and reports.
- Arabic/English foundations, RTL/LTR support, responsive shell components, reusable loading/empty/error/permission states, and shared navigation.
- Typed preview providers for rate plans, booking requests, folios, room operations, and workspace context.
- A documented services seam: screens should consume typed services; services may adapt fixtures now and later switch to APIs without rewriting screens.
- Booking catalogue checks configured physical inventory and room readiness before listing bookable room categories.
- Public booking only lists published rate plans matching property, room type, and stay dates.
- Folio preview models charge lines, partial payments, split tender, third-party payer attribution, and pending bank-transfer verification without claiming live collection.

These are foundations, not a complete operational hotel system. The P0 work order remains in progress. Browser end-to-end verification has not been completed.

## 2. Current cross-screen data connections

| Data | Shared source | Consumers | Boundary |
| --- | --- | --- | --- |
| Active property and role preview | Workspace provider | Shell and role-aware screens | Preview only; not authentication or authorization |
| Published rate plans | Rate-plan preview provider | Revenue management and public booking | In-memory |
| Bookable room catalogue | Booking catalog service | Public booking | Fixture-backed; not transactional availability |
| Booking inquiries | Booking-request preview provider | Booking and reservation preview | Request only, not a confirmed reservation |
| Folios and payments | Folio preview provider | Folio/cashiering screens | Preview ledger; no posting or collection |
| Room operational status | Room-operations preview provider | Room/readiness/housekeeping surfaces | Not yet the same state store as accommodation setup |
| Property tax/fee policy | Property charge-policy preview provider (added in this slice) | Revenue management and booking quote | In-memory only |

## 3. Confirmed gaps before backend implementation

### P0 — shared data and domain ownership

1. Accommodation setup keeps buildings, categories, and units in page-local state. Those edits do not yet feed the booking catalogue, room register, housekeeping, or maintenance. One property-scoped accommodation source/service is required.
2. Public booking creates a preview inquiry/request only. It does not create an inventory hold, confirmed reservation, physical-unit allocation, or stay. The internal workflow must distinguish inquiry, request, hold, confirmed reservation, and stay.
3. Room state is fragmented. Physical-unit setup, room operations, housekeeping, maintenance, and booking availability need one room identity and explicit state-transition model. Occupancy, housekeeping, maintenance, and sellable inventory remain separate dimensions.
4. Reservation-to-folio linkage is incomplete. Booking requests/reservations do not yet generate a linked guest folio or room-charge schedule.
5. Guest extras and guest-service requests are not yet linked to a shared service catalogue, property enablement, capacity/schedule/pricing rules, fulfilment, and folio charge.

### P0 — property configuration and commercial correctness

6. Property master settings are fragmented across property profile, active workspace, accommodation setup, revenue management, booking catalogue, and finance preview.
7. Currency requires an explicit decision. The quote model currently uses EGP, while property setup exposes an editable accounting currency. Either constrain the pilot to EGP with validation or define supported multi-currency behavior before API contracts. Never calculate in a different currency from the property's configured currency.
8. Rate plans contain a fixed deposit amount or an unset value. The complete deposit lifecycle still needs approved rules for due timing, due date, partial collection, balance due, and non-payment. Do not infer a schedule.
9. Tax/fee configuration is now editable and shared with booking quotes, but remains volatile and resets on reload. It distinguishes unconfigured from explicitly configured empty lists. No statutory percentage, tax applicability, or service fee is prefilled.
10. Revenue management remains partial: promotions, packages, corporate/contract rates, channel restrictions, forecasting, and richer supplement/child-policy management remain gaps or later phases.

### P0 — operational and enterprise journeys

11. Company/portfolio, departments, people/access, and property setup need shared entity relationships and identifiers. Page-local demo records are not enough.
12. Front desk needs one reservation/stay state machine covering arrival, verification, room assignment, check-in, in-house, room move, extension, check-out, and room release.
13. Folio and cashiering need one preview transaction flow for charges, adjustments, payment attempts, verified transfers, refunds, cashier shifts, drawer movements, and closeout. Pending transfer is not collected money; payment is not checkout.
14. Reports must derive KPIs from the same domain records as operations, not unrelated hardcoded sample values.

### Cross-cutting

15. Service-layer coverage is small relative to the module count. Implemented workflows need typed service/query boundaries instead of screen-to-fixture imports or isolated component state.
16. Preview providers are in-memory and lose changes on reload. Keep preview provenance explicit; do not silently add browser storage as a substitute for the future source of truth.
17. API contracts are not yet a complete integration baseline. Define DTOs, IDs, property/department scope, pagination/filter/sort, error format, concurrency/idempotency, audit metadata, and lifecycle transitions per vertical slice.
18. CI currently checks lint, typecheck, unit tests, and production build. It does not prove complete browser journeys or responsive visual correctness.

## 4. Required frontend completion order

1. Property master data and accommodation inventory: one shared property configuration, building/category/physical-unit source, room identity, capacity, amenities, and operational status. Connect setup, room register, housekeeping, maintenance, and booking catalogue.
2. Reservation lifecycle: one request-to-reservation preview workflow with explicit review, hold, confirmation, modification, cancellation, source, guest party, payer, and room allocation.
3. Stay/front desk lifecycle: link reservations to stays, arrivals, check-in/out, room moves, extensions, readiness, and release.
4. Guest folio/cashiering: link folio to stay; preview room-night and completed-service charges; support partial/split tender and third-party payers; connect cashier shifts.
5. Property commercial settings: currency/timezone/business day, taxes/fees, rate plans, cancellation/deposit terms, and quote display. Require explicit configuration for every commercial value.
6. Guest services fulfilment: shared property service catalogue and flow from request to queue, assignment, completion, and folio charge where applicable.
7. Company, people, access, and approvals: shared company/property/department/employee/account/role entities, scoped memberships, approval policies, and audit history.
8. Reports/dashboards: derive KPIs from shared service/query models and show sample/preview provenance.
9. API contract/adapters: versioned request/response schemas and contract tests for each vertical slice; fixture and API adapters behind the same service interfaces.
10. Browser acceptance: automated end-to-end journeys plus manual responsive and RTL/LTR review.

## 5. Backend handoff gate

Do not begin backend implementation for a vertical slice until the frontend has a demonstrable happy path and important failure/empty/loading/permission states; one shared domain model and stable identifiers across affected screens; documented state transitions and invariants; typed service interfaces with fixture adapters; validated forms and money/date/currency handling; domain and cross-screen tests; and a reviewed API contract that can replace the fixture adapter without rewriting the UI.

Passing lint/typecheck/unit tests/build alone is not sufficient to declare frontend readiness.

## 6. Changes in this review slice

- Added a property-scoped tax/fee policy preview provider.
- Added a Revenue Management editor with explicit Not configured versus Configured states. A configured empty list explicitly means no tax or no fee.
- Connected the same policy to the public booking quote calculator.
- Booking displays a total only when selected room plans and all required tax/fee/deposit/cancellation inputs are complete.
- No tax percentage, fee amount, deposit schedule, or live price was invented.
- No backend, database, authentication, payment gateway, merge, or production deployment was added.


## Progress update — shared accommodation source slice

- Added `PropertyAccommodationPreviewProvider` as the property-scoped shared in-memory source for the accommodation profile, buildings, categories, and physical units.
- Accommodation Setup now reads and updates that shared source instead of keeping page-local copies. Building/category/unit edits and room status edits therefore remain visible when navigating to other connected screens in the same preview session.
- Refactored the booking catalogue into a pure adapter that accepts the shared accommodation structure. Public booking now derives room categories and capacity from the same configured structure; only active physical units contribute to bookable sample counts and the returned bookable unit list.
- Room Inventory now derives its room register, building/category labels, counts, and readiness input from the shared accommodation structure rather than the separate static room fixture.
- Housekeeping task creation now selects from active physical units in the current property's accommodation register; public-area tasks remain separate. This prevents new room tasks from silently referencing arbitrary room identifiers.
- Added a regression test proving a newly configured category and active physical unit flow through the shared booking catalogue adapter.
- This is still a local in-memory preview. It does not reserve inventory, persist edits after reload, or connect live housekeeping/maintenance work orders.
- Remaining in this vertical slice: make maintenance work orders reference room/unit IDs explicitly; synchronize housekeeping and maintenance state transitions back to the shared unit's separate operational dimensions; reconcile existing sample task IDs with the pilot accommodation fixture; add browser end-to-end tests for create category/unit → room register → public booking → housekeeping task.
- GitHub Actions run 46577815702 completed successfully: lint, typecheck, unit tests, and production build passed.


## Progress update — maintenance-to-accommodation identity

- Maintenance work orders now support an explicit `unitId` reference to the property accommodation register; new room-related maintenance requests must select an existing unit rather than entering a free-text room/location.
- Creating a linked work order updates only that unit’s `maintenance` dimension to `reported`. It does not alter occupancy, housekeeping, or sellable inventory.
- Work-order transitions update the linked unit maintenance dimension; closing/cancelling clears it only when no other open linked work order remains. This remains an in-memory preview and does not reconcile legacy sample work orders that have no unit reference.
- Maintenance asset-only work orders remain supported and are not forced onto accommodation units.
- Remaining: reconcile legacy sample work orders and asset locations against physical units only where identity can be verified; connect housekeeping completion/inspection transitions to the same unit housekeeping dimension; add cross-domain regression tests and browser E2E coverage.


## Progress update — housekeeping state synchronization

- Housekeeping task status now maps to the shared physical unit housekeeping dimension by exact `roomId`/unit ID match only.
- Starting work maps the unit to `inProgress`; completion and inspection queue map it to `inspection`; a passed inspection maps it to `clean`; re-clean required maps it to `dirty`.
- Deferred and service-refused outcomes deliberately do not overwrite the unit housekeeping state. Public-area tasks and unmatched legacy room IDs do not mutate accommodation units.
- The mapping is covered by unit tests. Occupancy, maintenance, and inventory dimensions are not changed by housekeeping transitions.
- This remains an in-memory preview; no photos, persistence, live staff dispatch, or automatic room release are implied.


## Progress update — reservation/stay operations use canonical accommodation units

- The reservation-to-stay workspace no longer maintains an independent local copy of physical room states. It derives the operational room list from the shared property accommodation register using exact physical unit IDs and category IDs.
- Availability selection now evaluates canonical unit identity/type and its separate occupancy, housekeeping, maintenance, and inventory dimensions; it no longer looks up the room type from a second static room fixture.
- Check-in updates the shared physical unit occupancy to `occupied`; checkout returns occupancy to `vacant` and housekeeping to `dirty`; room moves release the previous unit as vacant/dirty and mark the replacement unit occupied.
- Reservation status remains distinct from physical occupancy: a hold or confirmed reservation blocks date overlap in the reservation ledger but does not mark a unit occupied. Occupancy changes only at check-in/checkout/move.
- Added adapter regression coverage against the property structure fixture. This remains in-memory preview; reservation records themselves are still local to the lifecycle workspace and are not persisted or transactionally protected.
- Remaining: reconcile all reservation sample IDs with the canonical property structure; add browser E2E for create/hold/confirm/check-in/checkout and verify folio linkage before backend handoff.


## Progress update — public website request conversion preview

- Added a shared review queue for public stay requests inside the reservation-to-stay workspace. Requests remain inquiries until an authorized staff member explicitly reviews them.
- The review action validates stay dates, a single requested room category, guest capacity, and an actual physical unit that is active, vacant, clean, maintenance-clear, and non-conflicting for the requested dates.
- A successful conversion creates a manually initiated temporary hold linked to the originating website request. It does not auto-confirm, auto-expire, collect payment, or send a guest confirmation.
- The reservation preserves website source, originating request ID, guest email, and the selected rate-plan reference when one was supplied. The request status is marked converted only after the local reservation record is created; duplicate conversion is guarded in the preview flow.
- Multi-room website requests are deliberately not converted by this first slice; the staff UI explains that they require a separate allocation review. Public requests also do not currently collect payer identity, so the preview uses the guest as a provisional payer and requires staff review before any future confirmation.
- This is still in-memory preview state. It does not provide cross-session durability, database idempotency, transaction-time locking, or atomic persistence. Those are backend requirements, not claims of this UI integration.
- Next: add browser E2E for request → review → allocation → hold → confirmation and test rejection paths (unavailable unit, capacity mismatch, duplicate conversion); reconcile sample reservation IDs with canonical physical units; complete folio linkage before backend handoff.


## Progress update — public request allocation validation and regression coverage

- Extracted public stay request allocation validation into a pure domain helper shared by the staff review flow and unit tests.
- The helper rejects already-converted/linked requests, non-stay requests, multi-room requests, invalid date ranges, invalid adult/child counts, room-category mismatches, and requests for which no physical unit is ready and available.
- Physical-unit capacity is now carried through the stay-room adapter and checked in addition to the room-category maximum. Availability still requires active inventory, vacant occupancy, clean housekeeping, clear maintenance, exact category match, and no overlapping blocking reservation.
- The conversion path now preserves adult/child counts separately, guest email, website source, originating request ID, and the selected rate-plan ID when present. The request status is updated to converted only after the local reservation is created.
- Added regression cases for duplicate conversion, unavailable dates, category capacity mismatch, physical-unit capacity mismatch, and successful exact-unit allocation. Removed a duplicate accommodation-adapter test.
- GitHub Actions run 46580806400 completed successfully on commit 5f886b272a48ef05bc041dc8df82e1a7b6c4ea1d: lint, typecheck, unit tests, and production build passed.
- Limitations remain: one room per request; no atomic DB transaction/idempotency or concurrent inventory lock; payer identity is not collected on the public request (guest is only a provisional preview payer); no folio creation or payment capture is triggered by conversion.


## Progress update — reservation-to-folio preview linkage

- Added a blank guest folio for each reservation in the pilot stay-operations preview when no folio already exists for that reservation.
- Newly created reservations now receive a stable preview folio reference (folioId) and an empty folio record linked by reservation ID and property ID.
- Existing sample folios remain intact; missing sample folios are initialized without overwriting existing charges, payments, or events.
- The reservation detail shows a link to the guest-folio workspace when a matching folio exists.
- The folio opens with no invented room-night charges, service charges, taxes, fees, deposits, discounts, or payments. Those require configured commercial rules and actual service/room-night posting events.
- Folio creation is scoped to the pilot property. This remains in-memory preview and does not create a database record or a financial posting.
- GitHub Actions run 46581241554 completed successfully on commit 152f68f038a7dfa1c48f01937e756699d068fd3a: lint, typecheck, unit tests, and production build passed.
- Remaining: ensure the folio workspace opens the exact selected folio (rather than defaulting to the first folio); link stay night posting and fulfilled guest services to folio charges; define folio lifecycle/close/reopen and balance/settlement rules; add browser E2E across request → reservation → folio → check-in/out.


## Progress update — direct reservation-to-folio navigation

- Added a folioId search parameter to the folio workspace route and now pass the selected reservation's folio ID in the reservation detail link.
- The folio workspace selects the requested folio when it belongs to the active property's folio set; otherwise it falls back to the first available folio. This prevents cross-property folio selection.
- GitHub Actions run 46581510575 completed successfully on commit 15cb991aa7b00b519a67ca43cb684dda3153bb53: lint, typecheck, unit tests, and production build passed.


## Progress update — idempotent folio charge-posting primitives

- Added a stable `sourceReference` to folio charge records so charges can be traced to the originating room-night or guest-service event.
- Added a pure room-night charge builder. It requires a matching property/reservation folio, a checked-in or checked-out stay, a valid night inside the stay interval, a non-empty physical-unit ID, and an explicitly supplied published rate with a positive integer-piaster amount. Draft/unpublished rates are rejected.
- Added a pure guest-service charge builder. It requires the exact property/reservation link, a completed request, a non-complimentary service, explicit price approval, and a positive integer-piaster amount.
- Both builders reject an existing source reference, providing preview-level duplicate protection for repeated posting attempts. Room-night posting also requires the charged physical unit to be assigned to the reservation. The caller must append the returned charge to the folio; these helpers do not persist or post automatically.
- Added unit coverage for eligible/ineligible nights, unpublished rates, invalid prices, fulfilled/unfulfilled services, complimentary services, mismatched folios, and duplicate source references.
- No rate plan was activated, no sample price was treated as approved, and no service charge was inferred from the guest-service catalogue. The current pilot rate-plan sample remains draft, so no room-night charge is eligible until a published plan is explicitly configured.
- Folio close/reopen/settlement lifecycle remains intentionally untouched because the business rules and authorization policy are not yet approved. Payment status remains separate from checkout.
- Preview only: source-reference checks are in-memory and are not a substitute for database unique constraints or transactional idempotency.
- GitHub Actions run 46582402404 completed successfully on commit 4196109c31c60d983ffaff334b5265b2896ca59d: lint, typecheck, unit tests, and production build passed (146 unit tests).


## Progress update — manual folio charge traceability

- Manual preview charges now receive a deterministic source reference scoped to the selected folio and generated charge ID (`manual-charge:<folioId>:<chargeId>`).
- The folio statement displays this source reference alongside the charge ID, so staff can trace a manually entered adjustment or charge to its preview origin during review.
- Added a regression test proving the reference is stable and isolated between folios.
- This is an auditability improvement for the local preview only. It does not create authorization, approval workflow, immutable audit storage, or database uniqueness guarantees. Manual values remain staff-entered preview data and must not be mistaken for approved tariffs or actual financial postings.


## Progress update — guest-service billing classification

- Guest service requests now retain their catalogue billing classification (`complimentary`, `requestOnly`, or `subjectToConfirmation`) from request creation through the request record.
- Existing preview requests are explicitly classified rather than relying on service-name inference. New guest-portal requests inherit the selected catalogue item's classification.
- The team request detail now displays the billing treatment so staff can distinguish complimentary services from requests that require explicit pricing approval before any folio posting.
- This update does not invent service prices or automatically post a charge. Actual posting remains blocked unless a matching property/reservation folio exists, the request is completed, and an explicit price is approved. Preview role labels remain non-authoritative.

## Progress update — guest-service folio linkage visibility

- Guest-service details now resolve the exact folio by both propertyId and reservationRef and display: no matching folio, awaiting fulfilment, complimentary/no charge, explicit price approval required, or already posted in preview.
- The status is read-only. It does not create a folio, approve a price, or post a charge. Complimentary requests never imply a charge; paid requests remain blocked until explicit pricing approval and fulfilment.
- Added regression tests for missing folio, property mismatch, reservation mismatch, incomplete service, complimentary treatment, and an existing source reference.
- Important remaining limitation: guest-service request state is still local to the route and is not shared with the folio posting workflow; current catalogue/portal demo reservation references do not guarantee a matching folio. This change makes that gap visible rather than pretending the workflows are connected.

## Progress update — planned module frontend coverage

- The module catalogue still contains 38 module keys. The 22 entries previously marked `planned` now have a dedicated bilingual frontend blueprint page, reachable from desktop sidebar, mobile primary navigation and the mobile "More" catalogue.
- Each blueprint defines purpose, work areas, proposed lifecycle, domain records/entities, and integration dependencies. This is a structured scope and data-contract preparation surface, not an operational workflow or a claim that the module is implemented.
- Added a completeness test that compares every module marked `planned` in navigation against the blueprint catalogue and validates bilingual content for every section.
- Planned modules remain visibly labelled "Soon" in navigation to preserve delivery status. No fake transactions, rates, approvals, attendance, stock, supplier, safety or guest records are created.
- This closes the "disabled navigation only" gap for planned modules, but does not close their implementation gap. They still require approved policies, typed service contracts, role/scope validation, persistence, and module-specific E2E tests before being marked partial/preview.
- The route is shared at `/module-catalogue?module=<moduleKey>`; the underlying module key remains the stable domain identifier.

## Navigation implementation correction

- Planned module blueprints are surfaced through the existing developer-reference route using `/ui-states?module=<moduleKey>`; this avoids introducing a second generic route and keeps the route tree generated from the existing file-route configuration.
- The `catalogue` navigation flag identifies planned entries. They are linked from desktop sidebar, mobile navigation and global search while retaining the visible `Soon` status.

## Progress update — connected planned-module navigation and CI evidence

- Added explicit cross-module relationships for all 22 planned modules. Their blueprint pages now link to related modules that the current preview role can access; the links are navigation hints only and do not grant permissions.
- Added automated coverage asserting that every planned module has a blueprint, bilingual content, and valid related-module keys.
- Latest source validation: GitHub Actions run `46585337593` for commit `a25e8f48` completed successfully across lint, typecheck, unit tests, and production build.
- The previous intermediate run `46585240022` failed typecheck because the related-module lookup did not narrow optional values. This was corrected with an explicit type guard; the final run above is green.
- Remaining status: planned modules have scoped frontend blueprints and cross-links, not complete operational forms or live transactions. Backend readiness still requires the P0 vertical slices, shared service adapters/contracts, authorization, persistence, and E2E coverage.


## Progress update — canonical organization and access references

- Audited the company organization, employee, account, role-assignment, and shared-service preview fixtures against the canonical property IDs returned by the portfolio source.
- Corrected employee property references and property-scoped role assignments that had used the human-facing property code (`PILOT-01`) where the domain property ID (`demo-pilot-property`) is required.
- Corrected the shared engineering service eligibility reference to use the canonical property ID. Display codes remain display codes and are not interchangeable with entity IDs.
- Added regression checks that local departments, employee property links, department links, property-scoped role assignments, and shared-service eligibility all resolve against the same fixture entity sets.
- This is a frontend fixture-integrity correction only. Preview role assignments remain non-authoritative; no authentication, authorization enforcement, persistence, or backend contract has been introduced.


## Progress update — property setup reads the shared accommodation source

- Replaced the property setup page's direct imports of static sample buildings and room types with the active property's `PropertyAccommodationPreviewProvider` structure.
- Property setup now derives its building list, floor details, accommodation categories, unit counts, and profile preview from the same property-scoped in-memory source used by accommodation setup and the booking catalogue.
- The screen remains read-only. It does not imply that profile settings, currency, timezone, or operating times have been approved or persisted; those values remain illustrative pending a reviewed property-master-data workflow.
- Properties without an operational accommodation preview continue to receive an explicit empty state rather than borrowing the pilot property's data.
- This narrows one confirmed cross-screen duplication gap. The portfolio editor and commercial configuration still require a canonical shared property master service and are not considered unified by this change.


## Progress update — shared property master fields

- Extended the shared `Property` workspace record with optional currency, timezone, accommodation type, and lifecycle status fields while preserving compatibility for consumers that only require identity and display fields.
- The canonical sample property catalogue now maps those fields from the portfolio fixture into workspace property records.
- Property Portfolio registration now passes the full master-field subset into the workspace context for both existing sample properties and newly created preview records. Workspace registration compares these fields so a changed master value refreshes the selected property instead of being ignored as an unchanged record.
- Property Setup now reads the selected property's name, code, location, currency, and timezone from the active workspace record. It no longer displays a second hard-coded sample profile for those values. Operating-day and check-in/check-out policies are explicitly shown as not configured rather than inferred from illustrative times.
- Building and accommodation category counts continue to come from the shared property-scoped accommodation preview provider.
- This is still volatile frontend preview state. Property master fields are not persisted, and currency-dependent quote/rate-plan contracts remain an open integration issue; this slice does not claim those downstream workflows are currency-safe.

## Progress update — currency consistency audit

- Reviewed the property portfolio/workspace currency field, property setup display, rate-plan model/editor/calculator, property tax/fee policy, booking quote selection/display, folio ledger/cashiering, cashier-shift arithmetic, and finance reports.
- Confirmed the property master currency is configurable/displayed, while the downstream preview still hardcodes EGP and piaster arithmetic. Folio charge/payment records and cashier-shift totals do not carry an explicit currency identity.
- Confirmed the booking quote does not currently reject a published rate plan whose currency differs from the property's accounting currency.
- Added `docs/audits/currency-consistency-audit-2026-12-01.md` with a domain-by-domain inventory, code locations, risks, unresolved product decisions, and a proposed (not approved) v1 boundary.
- No conversion, FX rate, alternate currency precision, payment-currency behavior, or API/database contract was invented. This slice is audit-only because a display-label change would leave the underlying two-decimal/piaster arithmetic incorrect.
- Before implementation, approve whether each property has one accounting currency, whether tender currency must match the folio currency, whether FX is excluded from v1, and how multi-property reports handle different currencies.


## Progress update — property currency and employee workspaces

### Property accounting currency v1

- Accepted policy: `docs/decisions/0024-property-accounting-currency-v1.md`.
- Added shared currency metadata and precision-aware minor-unit parsing/formatting for EGP, USD, EUR, GBP, SAR, AED, JPY, KWD and BHD.
- Rate plans, booking quotes and tax/fee policies now validate against the active property's currency.
- New folios snapshot their currency; cashiering blocks postings when a folio currency differs from the property's current accounting currency.
- Cashier shift and finance report displays use source/property currency and avoid silently reinterpreting totals.
- Remaining gaps: legacy piaster field names, maintenance-cost source currency, and a controlled currency-change/financial closeout flow. No FX or backend contract has been added.

### Employee property scope and task routing

- Accepted design: `docs/decisions/0025-employee-property-scope-and-work-routing.md`.
- Added active sample employee accounts (email identities), employee records, department-scoped role assignments and property links to the existing People & Access fixture.
- The new `My Work & Requests` module is available to employee, front-desk, housekeeping, maintenance, F&B, guest-services and property/operations roles according to their scope.
- The shared staff-work fixture derives assignees from the People & Access employee/account/role-assignment registry rather than maintaining a second employee directory.
- Added a property-filtered task inbox with department queues, issue reporting, assignment/reassignment, acceptance, in-progress, blocked, completion, supervisor verification, and task event history.
- Assignment validation checks same property, same target department, active employment and active login account. Department managers are restricted to their department; property/operations managers can oversee the property.
- Current identity selector is a preview-only account switcher. Real email/password authentication, session-to-employee resolution, server-side authorization/property isolation, persistent task history, notifications and concurrency controls remain backend work.
- Existing Housekeeping and Maintenance domain records are not yet synchronized with the new generic staff-work task model. They need explicit service adapters and mapping rules; the new inbox must not be mistaken for completed integration with every legacy work-order record.
- Preview state is in-memory and resets on reload. No backend, database, deployment or production data was changed.

- Added a role/property-aware employee landing dashboard. The preview identity is linked to an employee record and email account, the assigned property context follows that employee, and the dashboard shows department, active/high-priority task counts, and recent assigned work. The selected preview employee is shared between the landing dashboard and the My Work inbox.


## Progress update — operational source projections into My Work

- Added stable read-through projections for the existing Housekeeping tasks and Maintenance work orders in the unified My Work inbox.
- Projection IDs are deterministic and retain the source record reference, so refreshes do not create a second task record.
- The projection is property-scoped to the pilot property because the existing operational fixtures are pilot-only. It does not copy those records into other hotels.
- Existing domain status is mapped to a display status for the unified inbox. The source module remains authoritative: projected records are read-only in My Work and link back to the Housekeeping or Maintenance screen for assignment, checklist, diagnosis, work evidence, inspection and closure.
- Legacy assignee display names are not silently mapped to real employee accounts. Until an explicit employee-ID mapping is configured, these records remain in the department queue in My Work.
- The shared provider hierarchy now supplies workspace and operational contexts to the staff-work projection layer.
- Added adapter tests for stable identity, property isolation and status projection.
- Not yet integrated: Guest Services requests and complaints, housekeeping defects → maintenance work-order creation, and write-through synchronization of assignment/status changes. These require explicit mappings and lifecycle ownership rules; no duplicate task authority is being introduced.
- Verification on the latest code commit: GitHub Actions run 46592845746 completed with Lint, Typecheck, Unit Tests (28 files / 166 tests) and Production Build all successful. Lint reports 12 warnings and 0 errors.
- This remains frontend-only preview behavior. No backend, database, deployment or production data was changed.


## Progress update — shared guest operations lifecycle preview

- Added a property-scoped `GuestOperationsPreviewProvider` as the shared in-memory source for Guest Services requests and guest complaints.
- Guest Services now reads and writes requests/complaints through that shared provider rather than route-local state. The unified My Work projections consume the same live collections, so request creation and lifecycle changes made in Guest Services are reflected in the employee inbox during the same app session.
- The provider is scoped inside the selected workspace/property context. Changing property resets the preview collections to that property's supported fixture; the existing pilot-only data is not copied into other properties.
- Stable source projection IDs are retained for guest requests and complaints (`SOURCE-GS-*` and `SOURCE-GC-*`). The original Guest Services module remains authoritative for status transitions, evidence, guest visibility, complaint recovery and closure.
- My Work remains read-only for projected domain records. Staff use the source module to perform transitions; this avoids two independent status writers until explicit command/service boundaries are introduced.
- This is same-session frontend preview synchronization only. It does not provide persistence across reloads, server authorization, multi-user real-time updates, notifications or durable audit history.
- No backend, database, production data or deployment changes were made.


## Employee assignment identity update

- Operational assignment selectors for Guest Services, Housekeeping, and Maintenance now read from the People & Access-derived property staff registry.
- Selectable assignees must be active employees with active login accounts in the current property and target department.
- New selections persist the employee ID alongside a display name in the local preview record.
- Existing free-text sample assignees are intentionally not auto-mapped; the UI flags them for review and reassignment because their identity cannot be inferred safely.
- This remains frontend preview state. The employee IDs are fixture identifiers, not authenticated server principals; backend authorization and durable assignment history remain pending.


## Housekeeping defect → Maintenance work-order preview integration

- A new maintenance-owned defect now creates a maintenance work order in the shared room-operations preview state.
- The work order retains stable origin references to both the defect and its housekeeping task, plus the matching property accommodation unit when one is found.
- Severity is translated into the existing maintenance priority scale; the work order begins in `reported` and is not auto-approved or assigned.
- The housekeeping defect moves to `referred` and stores the created work-order ID. The originating housekeeping task is not completed or closed automatically.
- Duplicate creation is guarded by the stable `originDefectId` lookup in the shared preview order collection.
- This is same-session in-memory integration only. It is not a durable cross-user transaction, notification, or server-side idempotency guarantee.


## Unified staff inbox activity and assignment projection

- Housekeeping, Maintenance, and Guest Services read-through projections now carry their explicit assigned employee IDs into My Work, so the employee's own-work filter can include those source records.
- Source event actors are resolved to employee IDs only on an exact match against the People & Access registry (English name, Arabic name, or login identifier). Unmatched actors remain explicitly represented as `SYSTEM`; no fuzzy name matching is used.
- My Work assignment selectors now exclude employees on leave, ended/suspended employees, and accounts that are not active.
- Existing source event timestamps remain the source module timestamps and are rendered in the My Work activity history. The preview still does not provide durable audit storage or server-authenticated actor attribution.

- Housekeeping defect cards and Maintenance work-order details now expose cross-navigation and retain the originating defect/task identifiers, making the handoff traceable in both module screens.


## Progress update — capacity planning and employee eligibility hardening

- Clarified the backend capacity baseline as an aggregate platform-wide planning envelope: 2,000–3,000 guest/client records per year or busy season (scope to be confirmed), plus 15,000–20,000 employee records/accounts across all companies, hotels and branches. The employee number is not a per-property headcount and neither figure is a concurrency target.
- Added load-test coverage requirements for the aggregate employee population, directory/search/filter operations, concurrent department workflows, multi-property isolation, and noisy-tenant fairness. Peak simultaneous sessions and request rates remain measured inputs, not invented assumptions.
- Centralized frontend preview eligibility for operational assignment: an employee must have active employment and an active login account. Applicants, onboarding, leave, suspended/ended employment, invited/locked/suspended/revoked accounts are excluded from active staff and assignment selectors.
- My Work now consumes the shared eligibility helpers for both the active employee identity list and department assignee list. This remains preview-only; server-side enforcement must independently repeat these checks after authentication is implemented.
- No backend, database, authentication, deployment or production data was introduced.


## Progress update — property-scoped folio and cashier preview

- Folio preview state now initializes from the selected property. Only the designated pilot property receives the sample folios; every other property starts with an empty folio collection.
- The Folio provider now consumes the active Workspace property and remounts its state when the property changes, preventing local folio/payment edits from carrying across hotel switches.
- Provider hierarchy was adjusted so Workspace context is available before the Folio provider mounts.
- Added regression coverage for pilot sample visibility, empty non-pilot state and independent charge/payment arrays.
- This is frontend preview isolation only. Durable tenant/property isolation, authenticated access, database constraints/RLS and cross-user concurrency must be enforced by the future backend; this change is not a security boundary.


## Progress update — mobile-first responsive acceptance baseline

- Added a dedicated phone checklist-card presentation for physical room verification; the four-column comparison table is now reserved for medium/desktop widths. Mobile users can read item identity, classification/owner, expected quantity and latest observation without horizontal table scrolling.
- Hardened the application frame against child intrinsic-width overflow (`min-w-0`, horizontal clipping at the shell boundary) and increased mobile main-content bottom clearance to account for the fixed navigation and iOS safe-area inset.
- Increased mobile navigation touch-row height, stacking priority and safe-area-aware sizing so it remains usable without obscuring the final form controls.
- Tightened the mobile property selector width and top-bar spacing to preserve room for utility controls on narrow viewports.
- Responsive acceptance is now a release gate, not a cosmetic follow-up: validate 320/360/390/414 CSS-pixel phones, 768/1024 tablets, and desktop; Arabic RTL and English LTR; portrait and landscape; safe-area devices; keyboard focus and touch targets; no document-level horizontal overflow; no fixed-nav overlap; long labels and empty/error/loading states.
- Remaining: run browser/device visual acceptance across the full route inventory, not just the room checklist; CI lint/typecheck/unit/build does not prove responsive correctness. Add automated browser viewport checks and capture screenshots before frontend completion is declared.


## Progress update — public website request to reservation and folio handoff

- Added a guarded conversion path for a website stay request that has explicitly reached `ready` and belongs to the active property.
- Conversion creates a property-scoped `website`-source inquiry reservation with the original request ID, guest contact, dates, room allocation and a traceable event. The reservation remains `inquiry`; it is not confirmed and does not block inventory as a confirmed booking.
- A blank folio is created in the property's accounting currency and linked back through `folioId`. No room charges, deposit, payment or paid status are invented from the guest's payment preference.
- The conversion rechecks current room availability, capacity, operational room-release readiness, property currency and current published rate-plan validity. Only one-room requests are converted in this slice; multi-room requests are rejected without creating partial records.
- Duplicate source-request links are rejected in the conversion helper; state setters also guard duplicate insertion in the local preview.
- Added unit tests for successful inquiry/folio linkage, property scope, ready-state gating, duplicate conversion, multi-room rejection, missing currency and the rule that a payment preference is not a received payment.
- Critical limitation: this is still client-side, same-session preview state. The production backend must perform request consumption, reservation creation, folio creation and request status transition in one database transaction, with a unique constraint/idempotency key on the source request, property authorization, row-level concurrency protection and durable audit attribution. The UI guard is not a cross-user idempotency or security guarantee.


## Progress update — all-or-nothing group room allocation preview

- Added a pure group allocation planner that accepts one room request per requested room and returns one physical-unit assignment per request index.
- The planner validates the full date range and every room's guest count/category capacity before returning a successful plan.
- It excludes rooms already selected earlier in the same group plan, preventing one physical unit from being assigned twice.
- Allocation is all-or-nothing: if any requested room cannot be allocated, the result is a failure and no partial assignment is returned or persisted.
- Added unit coverage for successful distinct-room assignment, insufficient inventory, empty groups, invalid dates, and invalid guest counts.
- This is a deterministic in-memory planning helper only. The current public-request conversion and booking UI still explicitly reject multi-room requests; no group reservation records, group folios, guest-to-room membership, or multi-payer allocation have been implemented.
- Backend handoff must persist group header, room-level reservation allocations, guest-party membership, payer responsibility, rate-plan selection per room, and folio linkage in one transaction, with idempotency and database-enforced inventory concurrency protection.
- Browser E2E and responsive verification remain outstanding.


## Progress update — group reservation draft domain

- Added a validated group reservation draft model with a parent-level property, group identity, dates, contact and source, plus room-level occupancy, assigned guest references, payer responsibility and optional rate/quote snapshots.
- Validates required parent details, date range, non-empty room list, occupancy values, duplicate guest assignment across rooms, payer reference, and non-negative safe-integer quote amounts with ISO currency codes.
- The builder is pure and does not create inventory holds, reservations, folios, charges or payments.
- Added tests for valid multi-room drafts, invalid parent/date/group data, occupancy, duplicate guests, missing payer, invalid quote and input immutability.
- The booking UI still does not expose group creation or conversion; this is a domain-validation foundation only. Physical room assignment, per-room guest profile creation/matching, group-level vs room-level payer settlement rules, and backend transactional persistence remain open.


## Progress update — responsive group reservation builder

- Added a responsive multi-room group draft editor to the Reservations workspace, gated to properties with operational preview inventory.
- The editor supports group name/contact, adding/removing room requests, per-room room type and adult/child counts, group totals, and a complete allocation preview against current property-scoped ready room inventory and existing stay reservations.
- Allocation is all-or-nothing and reuses the shared group planner; the review action is disabled until header details and all requested rooms validate and can be allocated.
- The UI explicitly labels itself preview-only and does not create group reservations, folios, charges, payments, or inventory holds. It does not yet collect guest identity lists or payer assignments; those require real guest/payer records and approved settlement policy.
- Responsive layout uses single-column controls on narrow screens and expands on larger screens. Device/browser E2E and accessibility testing remain outstanding; this code change alone is not evidence of visual QA on a physical phone.



## Progress update — group guest assignment and payer responsibility

- Extended the group reservation draft contract to retain group-level payer name/contact and room-level payer name/contact without inventing persistent customer/company records.
- Expanded the responsive group builder with guest-name fields for every adult/child slot, group-level payer mode, or per-room payer mode (first guest or named external person/organization).
- Draft review now requires every guest name and required payer details, validates the group draft through `buildGroupReservationDraft`, and reports the resulting room/guest counts.
- Guest IDs and payer IDs generated by this UI are temporary draft references only. No identity verification, customer/company profile creation, payment collection, bill splitting, reservation persistence, or folio creation is performed.
- Added fixture coverage for retaining group- and room-level payer metadata. Browser/device E2E and physical mobile QA remain outstanding.


## Progress update — group guest party data contract (2026-12-01)

- Corrected a gap between the group builder and its validated draft: guest names previously appeared in the UI but only temporary guest IDs reached the draft contract.
- Each room draft now carries one structured guest-party entry per adult/child slot, including a temporary draft reference, trimmed display name and the adult/child role already selected in the room occupancy controls.
- The pure validator now requires the guest-party count and role counts to match the room occupancy, rejects blank names and duplicate temporary references, and preserves the guest details in the validated result.
- The builder's review action is now disabled until room allocation, all guest names and payer responsibility are ready. The name prompt no longer implies that identity-document data is being collected.
- No passport, national ID, visa, document image, date of birth, biometric or medical data is collected. The approved guest identity decision requires a separately justified, restricted workflow before sensitive identity data can be introduced.
- This remains local draft data with temporary IDs; it does not create or match canonical guest profiles. Directory lookup, duplicate candidate review, authorized profile creation and cross-property privacy controls remain future work.


## Progress update — room-by-room group draft review (2026-12-01)

- The validated group draft now opens a read-only review summary showing the group coordinator, dates, room and guest totals, each room's selected physical unit, room type, adult/child counts, guest names/roles and payer responsibility.
- The review snapshots the allocation and payer/guest details from the validated draft so the operator can inspect the complete rooming list before any future conversion workflow.
- The review remains a local preview only. It creates no group or room reservation records, folios, financial postings, inventory holds or durable guest profiles.
- Mobile presentation uses a single-column room-card stack and expands to two columns at larger widths. Real-device/browser visual QA remains a separate release gate.


## Progress update — group rooming-list duplicate review (2026-12-01)

- Added exact normalized-name collision detection across group rooming-list slots, including case/whitespace/punctuation normalization and Arabic diacritic/tatweel normalization.
- Collisions are displayed as review candidates with room/occupant context. Staff must explicitly confirm that matching names belong to different people before the group draft can be reviewed.
- The matching signal is deliberately limited to exact normalized names; it does not claim identity confidence, automatically link profiles, merge records, or change guest assignments.
- No canonical guest directory exists in the current frontend routes/models. The next separate frontend slice is the property/company-scoped Guest Directory preview and its privacy-aware selection/create journey; do not fake a directory by treating rooming-list names as canonical profiles.


## Progress update — Guest Directory preview slice

- Added a responsive Guest Directory route with a property-scoped, in-memory preview list, search, and minimal profile creation.
- Profiles remain distinct from reservations, login accounts, payers, and invoice recipients. Creating a profile does not grant authentication or reservation access.
- The form collects display name, optional email/phone, and preferred language only; it excludes identity documents, payment-card, biometric, and medical data.
- Exact normalized-name matches are review candidates only. Staff must confirm a separate person before creating another profile; no automatic linking or merge occurs.
- The directory starts empty and has no fictional seeded guests. Records reset on reload or property switch.
- Company-wide canonical identity, verified contact points, audit history, durable retention, reservation/group-rooming-list linking, and backend authorization remain outstanding.
- Narrow layouts use stacked form controls and cards. No physical-device visual QA or browser E2E claim is made.


## Progress update — mobile room verification layout correction (2026-12-01)

- The supplied iPhone screenshot is a defect capture, not a target design. It shows the room verification screen rendered with desktop navigation/table behavior and a large unused left-side area.
- Moved the shell navigation breakpoint from `md` to `lg`: tablet and phone widths use the bottom navigation and no longer reserve the desktop sidebar rail. The main content keeps mobile bottom clearance until the desktop breakpoint.
- Moved the physical-inventory checklist table breakpoint from `md` to `lg`, so narrower screens use stacked checklist cards instead of a wide table. The desktop table remains available at large widths.
- This is a code-level responsive correction only. It is not yet verified against a fresh Vercel deployment or a physical iPhone screenshot; the supplied screenshot remains the visual QA baseline.


## Progress update — group reservation guest profile selection (2026-12-01)

- Group reservation guest slots can select an existing profile from the active property's Guest Directory preview, or remain manually entered without a profile link.
- Selected profile references are retained on the room-level guest draft. Editing a name manually clears its profile link.
- The picker filters by the active property ID. It does not auto-match names, merge records, select another property's profiles, or change payer/booking-contact semantics.
- Preview records reset on reload/property switch. Canonical identity, persistence, reservation conversion, backend authorization, and browser E2E remain outstanding.

## Full frontend review checkpoint — 2026-12-01 (current branch review)

Reviewed branch head before this checkpoint: `18b042547f5988806667571c4e801edbe71d9a6f`. This review reconciles the current route/provider implementation with the master roadmap and the frontend workspace rules. It is a source-level review; browser/device execution has not been performed.

### Responsive defect addressed in source

- The room register previously rendered its eight-column, 900px-minimum table at every viewport and relied on horizontal scrolling on phones.
- Replaced the narrow-screen presentation with stacked room cards that retain room identity, building/floor, category/capacity, occupancy, housekeeping and maintenance status. The dense comparison table is now large-screen-only.
- The physical inventory checklist uses stacked cards below the large breakpoint; the room register now keeps stacked cards through tablet widths and switches to the dense table only at the extra-large breakpoint; the app shell uses bottom navigation below the large breakpoint.
- Remaining acceptance: run browser viewport screenshots and interaction checks at 320/360/390/414, 768/1024 and desktop widths, in Arabic RTL and English LTR. The source change is not physical-device verification.

### P0 blockers still open before backend handoff

1. **Room identity and operational state ownership:** accommodation structure is shared by setup, room register and booking catalogue, but room operational preview state remains a separate provider. Define one stable physical-unit identity and explicit independent dimensions/transitions for inventory, occupancy, housekeeping, inspection and maintenance; reconcile sample IDs and prove cross-screen propagation.
2. **Reservation and stay lifecycle:** request, inquiry, hold, confirmed reservation and stay must remain distinct. Complete individual guest-profile selection, payer directory references, rate/quote snapshots, modification/cancellation rules, room allocation, reservation-to-stay transitions and linked folio semantics. Group booking remains a draft/allocation preview; group conversion and group-versus-room folio policy are not closed.
3. **Folio and cashier journey:** the folio preview supports financial concepts, but the complete linked stay → room-night/service charge → payment attempt/verification/refund → cashier shift/drawer/closeout flow is not yet proven end-to-end. Pending transfers must remain distinct from received funds; payment must not imply checkout.
4. **Guest services integration:** service requests, catalogue enablement, department fulfilment, pricing approval and folio posting still lack one authoritative cross-screen workflow. Current request/complaint state and folio posting boundaries are not a completed transactional integration.
5. **Property master/configuration:** property profile, currency/timezone/business day, accommodation, tax/fee policy, rate plans, booking and finance still need one validated property-scoped configuration contract. Explicitly configured versus not configured values must survive navigation and be consumed consistently.
6. **People, access and identity:** current role/workspace selectors are previews, not authentication or authorization. Employee, login account, property membership, department assignment, role grants, invitation lifecycle, approvals, separation of duties and audit actor identity need canonical contracts and server-side enforcement.
7. **Service boundary compliance:** audit screen/component imports against the required `fixtures → services → screens` boundary. Screens should consume typed service interfaces; fixture-backed adapters should be replaceable by API adapters without rewriting components.
8. **Reporting correctness:** every KPI and report must derive from the same shared domain/query models as operations, with property scope, currency/timezone and sample provenance; unrelated illustrative metrics must not look live.
9. **Browser and accessibility acceptance:** add automated browser E2E for the critical pilot loop and representative route/viewport checks. Unit tests and CI build do not establish route navigation, form behavior, responsive visual correctness, keyboard access or screen-reader behavior.
10. **API contract baseline:** define versioned DTOs, stable IDs, property/department scope, pagination/filter/sort, validation/error envelopes, lifecycle commands, idempotency/concurrency, audit metadata and API-adapter contract tests for each vertical slice.

### Known policy decisions that must not be invented

- Group folio versus per-room folio/hybrid allocation and split-bill/tax-recipient rules.
- Final deposit timing, due dates, partial deposit and non-payment policy.
- Tax applicability/rates and service fees.
- Approval thresholds, detailed role delegation and separation-of-duties matrix.
- Guest identity documents, verification, retention and consent.
- Attendance device/protocol and statutory payroll/tax calculations.
- Payment provider/gateway, OTA/channel manager, communications and recording vendors.

### Readiness verdict

`FRONTEND_FOUNDATION_PARTIAL — BACKEND_HANDOFF_NOT_READY`.

The responsive room-register source correction is committed separately. No backend, database, authentication, migration, production data, merge or deployment is included. Do not start backend implementation until the P0 blockers above have either been closed or explicitly excluded from the pilot with an approved product decision and documented acceptance criteria.

### Follow-up implementation — shared room release gate in reservation availability

- Reservation availability now applies the same `evaluateSampleRoomReadiness` policy used by the room register, instead of checking only the accommodation unit's raw occupancy/housekeeping/maintenance fields.
- The stay-room projection carries derived `releaseBlocked` and blocker codes without overwriting the physical unit's independent dimensions.
- The shared gate is enforced when searching/allocating rooms, creating a booking (including direct confirmation), confirming an existing reservation, checking in, and selecting a room-move target. Public-request and group allocation helpers inherit the same filter through `findAvailableStayRooms`.
- Maintenance readiness now recognizes a linked work order by stable `unitId` as well as the legacy location label.
- Added a regression test: room 0101 remains unavailable while its verification/housekeeping blockers are open; baseline-cleared A001 remains allocatable when its dates are free.
- CI run `46711938016` passed Lint, Typecheck, Unit Tests and Production Build on commit `7915255a9e5c607b61d161d46252142d414481b8`.

This closes one cross-screen inconsistency only. The gate is still a client-side preview projection; it is not a transactional inventory lock, and the backend must repeat all checks atomically.

### Follow-up implementation — single-reservation guest profile linking

- Added optional active-property Guest Directory selection to the direct single-reservation / walk-in creation flow and to the reservation booking draft preview.
- Selecting a profile fills the guest name and available contact snapshot. Manually editing the guest name clears the profile reference; no name-based auto-link or merge is performed.
- Added optional `guestProfileId` to the local `StayReservation` preview model. It is kept separate from `payerKind` and `payerName`; when the guest is the payer, the guest name is used as payer display, while third-party payer details remain independent.
- The profile reference is checked against the active property's profile list before local reservation creation. Switching properties clears the guest form/profile selection to avoid carrying a reference across property scopes.
- Public booking requests are not automatically linked to Guest Directory records; staff must explicitly select a profile if appropriate.
- Added a model-level regression test for guest-profile and payer separation.
- CI: run `46712804573` passed all four checks for direct reservation linking; run `46712913684` passed all four checks for property-switch reset; run `46713008466` passed Lint, Typecheck, Unit Tests and Production Build for the booking-draft profile selector.

This remains preview-only: Guest Directory records and reservation profile references are in-memory and property-scoped. No persistent identity, backend validation, authorization, deduplication or cross-property identity service is implemented.

### Frontend navigation cleanup — disconnected Operations dashboard

- The legacy `/operations` route contained hardcoded room, reservation, arrival and folio figures that were separate from the shared room/reservation/folio preview providers.
- Replaced those disconnected sample panels with a responsive operations hub linking to the actual Rooms, Reservations, Front Desk, Folios, Housekeeping and Maintenance workspaces.
- Removed the misleading duplicate KPIs and sample guest/room rows; the hub now states that it is navigation only and that destination workflows may still be local previews.
- CI run `46713811543` passed Lint, Typecheck, Unit Tests and Production Build on commit `26eabaa9c2a1ea25c3b9de5134d4d259e190d125`.

The data-access boundary remains an open architecture task: `apps/web/src/services/README.md` says screens/components must not import fixtures directly, while several routes/components still do. Audit and migrate those consumers incrementally behind typed services before API integration.

### Service-boundary migration started — Reports

- Moved report snapshot assembly behind `apps/web/src/services/reports.ts`, with typed input/output, a property/date-scoped TanStack Query key, and a fixture-backed service implementation.
- `/reports` now consumes the service through `useQuery`, respects the reports permission before fetching, and has explicit pending/error/no-data states instead of calling fixture builders directly.
- Added tests for pilot report snapshot output and empty results for a non-pilot property.
- CI run `46714292563` passed Lint, Typecheck, Unit Tests and Production Build on commit `324fde11bacb2b77e1edfa6f53c49506b3cd3c52`.

This is the first targeted service-boundary migration, not proof that the entire app complies. Continue auditing and moving other high-impact route/component data access behind typed services; preserve property scope and sample provenance in every adapter.


### Reservation pricing snapshot — published quote captured at conversion

- Added `services/reservation-quote.ts` as a typed quote-capture boundary. It validates property, room type, currency and published status, then records the nightly amount/date mapping, subtotal in minor units, guest mix and capture timestamp.
- Public website request conversion now receives the property's rate plans and base occupancy, and stores the snapshot on the inquiry reservation only when exactly one selected plan resolves to a valid published quote.
- The Stay Operations public-request-to-hold path uses the same snapshot builder. The reservation retains both the selected rate-plan ID and the captured snapshot; later rate-plan edits do not recalculate the historical snapshot.
- Added conversion tests for dated nightly amounts, subtotal/capture time, unpublished plans and currency mismatch. No taxes, fees, discounts, deposits or cancellation terms are inferred into this snapshot.
- CI run `46715985670` passed Lint, Typecheck, Unit Tests and Production Build on code commit `937dc16bfbb2523b76a4007cb492b393a17d19aa`. The earlier test-fixture correction commit `ba3b2a64903f0a1e7d2d86283d013fa052ea7d35` also passed all checks in run `46715798947`.

**Remaining limitation:** the snapshot is currently attached to local in-memory preview reservations. The booking-form draft still does not persist a reservation, and direct manual reservation creation has no explicit rate-plan selection yet. Backend persistence, server-side re-quote/validation, concurrency protection and approved tax/fee/deposit policies remain required before a binding commercial quote can be issued.


### Folio & cashiering typed service boundary — 2026-12-01

- Added `apps/web/src/services/folios.ts` as the first typed service boundary for folio cashiering reads and commands. It provides property-scoped folio selection, centralized totals, payment draft validation, manual charge construction, and guarded payment state transitions.
- Migrated `folio-cashiering-page.tsx` away from direct `fixtures/folio-simulation` imports. The UI now delegates these operations to the service while retaining the existing property-scoped in-memory preview provider.
- Payment draft rules remain explicit: positive integer minor-unit amounts, cannot exceed the unallocated balance, third-party payer name required, bank transfer/Instapay reference required, and transfer/wallet remain pending until a manual preview verification action.
- Manual discounts require a reason; manual charge source references reject duplicates. Refunds require a received/verified payment and a reason; verification requires a pending transfer with a reference. Preview status changes do not imply real bank confirmation, money movement, or ledger reversal.
- Added service tests for property scope, totals, split-tender draft validation, pending transfer state, discount reason/idempotency, and payment transitions.
- CI run `46717583019` passed Lint, Typecheck, Unit Tests and Production Build on code commit `dc9074d2196734a37812120d6e4e52f304bc0a4e`.

**Remaining limitation:** state is still in-memory preview data; no persistence, authenticated server authorization, payment-provider/bank reconciliation, double-entry ledger, receipt numbering, or real refund/void integration exists. Folio split-bill allocation across multiple guests remains undecided and is intentionally not implemented.


### Folio room-night and fulfilled-service posting — 2026-12-01

- Added service-level room-night posting that reads only the reservation's immutable rateSnapshot; it does not look up or recalculate from the current mutable rate plan. The snapshot must match the reservation room type and stay dates, and its property/currency must match the folio.
- A room-night charge is created per assigned physical unit for the selected [arrival, departure) night, using the captured nightly amount in integer minor units. Missing snapshots, unquoted dates, ineligible stay states, unassigned units and duplicate source references are rejected.
- Added a folio UI action to select a quoted night and post all assigned room units. The folio receives distinct source references per reservation/night/unit, and an event entry records the local preview action.
- Connected completed guest-service requests to the folio screen by exact property and reservation reference. A charge requires completion, a non-complimentary service, a positive currency-precision amount and an explicit operator confirmation that the price is approved. Duplicate service source references are rejected.
- Added one clearly marked sample completed laundry request linked to the sample reservation so the end-to-end preview is exercisable without inventing a live price; the operator must still enter and confirm the approved amount.
- Added regression tests for historical nightly rate use, per-unit posting, missing/mismatched snapshots, currency mismatch, unquoted dates, duplicate room-night posting, exact reservation linkage, incomplete services and price approval.
- GitHub Actions run 46723778128 passed Lint, Typecheck, Unit Tests and Production Build on code commit ddd304990cdc3ef6ab4e049813b346dcfcaca5d3.

**Remaining limitation:** all changes remain in-memory preview behavior. There is no backend persistence, server authorization, transactional idempotency/concurrency control, accounting ledger, tax/fee computation, invoice/receipt issuance or automatic nightly posting. Manual reservation creation still needs explicit rate-plan selection before it can have a valid snapshot.


### Manual reservation rate-plan capture — 2026-12-01

- The Stay Operations manual booking form now offers only published rate plans matching the active property, selected room type, property currency and the full occupied-night date range.
- The operator sees the selected plan, per-night amounts and stay subtotal before searching/creating the reservation. Amounts are formatted using the property's currency minor-unit precision.
- Manual booking creation now requires a valid quote and stores both selectedRatePlanId and the immutable rateSnapshot on the reservation. A missing, unpublished, out-of-range, wrong-currency or incomplete quote blocks creation.
- A single reservation currently supports one room quote. The manual multi-unit path is blocked with an explanation rather than applying one room's rate to every room. Create separate one-room reservations until per-room guest allocation, separate rate plans and group folio semantics are implemented.
- Website request conversion can preselect its single requested plan; when no unique requested plan exists, the operator can select a matching published plan.
- CI run 46725890848 passed Lint, Typecheck, Unit Tests and Production Build on commit e690fd3b0697c10451681b462485b8730aa02818.

**Remaining limitation:** the rate-plan preview provider is still in-memory and starts with an unpriced draft. A revenue manager must publish a correctly configured plan before this workflow can create a priced manual reservation. There is no backend quote locking, persistence or concurrent inventory/rate revalidation yet.


### Group reservation room-level guest and rate allocation — 2026-12-01

- Connected the existing group reservation builder to the booking journey; this remains a draft review and does not create reservations or inventory holds.
- Every requested room retains its own room type, adult/child counts, named guest assignments and payer reference. Rate-plan selection is also room-scoped.
- Eligible plans are restricted to the active property, exact room type, property currency, published status and complete occupied-night date coverage. The quote is recalculated using that room's own adult/child mix and base occupancy.
- The group review is blocked until every room has a valid quote. Each room carries its own immutable ReservationRateSnapshot, plan ID, currency and minor-unit subtotal; nightly prices are displayed independently. A plan from another room cannot silently be reused after changing room type.
- Group draft validation now checks that each supplied snapshot matches its room type, property, dates, guest mix, currency, rate-plan reference, subtotal and night count.
- Added regression coverage for two rooms with different rate plans and totals, and rejection of a mismatched room snapshot. GitHub Actions run 46728090926 passed Lint, Typecheck, Unit Tests and Production Build on commit 52e784ee55c1e9e9a11f3830734480d8ff5f7bdc.

**Remaining limitation:** this is still local in-memory draft behavior. Group conversion/persistence, server-side rate and inventory revalidation, transactional idempotency and group folio semantics remain open. No assumption has been made about one group folio versus per-room or hybrid folios.
