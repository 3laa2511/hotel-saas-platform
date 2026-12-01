# Hotel SaaS Platform — Master Product Scope, Architecture & Parallel Delivery Roadmap

**Status:** Consolidated proposal for one comprehensive user review  
**Repository:** `3laa2511/hotel-saas-platform`  
**Planning branch:** `docs/phase-0-blueprint-import`  
**Purpose:** Replace serial micro-approvals with one reviewable product and delivery baseline  
**Implementation status:** Not authorized by this document

---

## 1. Executive summary

The project has accumulated a broad product catalogue and extensive operational governance decisions. The next step should not be another isolated module proposal. The next step is to reconcile the approved decisions into one implementation-ready product baseline, define a genuinely small first release, establish the architecture and interfaces, then build in parallel without allowing the frontend and backend to drift apart.

The recommended delivery model is:
- **One responsive browser-based Web Application** for platform administration, company/portfolio management, property staff, and guests.
- **One operating company** managing multiple accommodation properties, with a central Head Office and property-level operations.
- **One pilot property for rollout**, while the data model and permissions support the full property portfolio.
- **One modular monolith initially**, avoiding microservices and unnecessary distributed-system overhead.
- **Lovable for frontend experience and UI implementation**, working against agreed API contracts and mock adapters.
- **Codex for backend, database, security, migrations, domain logic, tests, and integration**, with a single authoritative repository and branch/PR workflow.
- **One shared API contract** owned and versioned before parallel implementation.
- **Vertical-slice delivery**: each module is completed from UI through API, authorization, database, tests, and acceptance before expanding scope.

The product catalogue is intentionally much broader than the first release. The approved modules are the long-term capability map, not a requirement to build every capability before the first pilot.

## 2. Canonical product direction

The following is the consolidated direction based on approved project decisions. It supersedes conflicting assumptions in the original imported blueprint where explicitly stated.

### 2.1 Operating model

- One operating company owns or manages multiple properties.
- A central Head Office provides portfolio oversight and shared services.
- Each property has local management, departments, staff, operations, and appropriately scoped records.
- Functional reporting and oversight do not automatically grant access to another property or permission to execute local transactions.
- The first rollout is one pilot property; the architecture must support the rest of the company's portfolio without a redesign.
- Property types remain configurable: traditional hotels, resorts where applicable, serviced/hotel apartments, tourist units/chalets, guesthouses, and other approved accommodation types.
- The platform is not currently a public commercial marketplace for unrelated hotel owners.
- Do not build independent-customer acquisition, public SaaS pricing tiers, public tenant self-registration, or marketplace commission flows in the first release.
- Keep an internal platform control plane separate from company ownership and hotel management.

### 2.2 Platform and commercial controls

- Internal Platform Super Admin provisions and controls platform resources.
- Trial begins 14 days after first property activation, followed by a 7-day grace period.
- Super Admin can extend, pause, waive, or override trial/limits with a recorded reason and audit trail.
- No lockout during rollout.
- No billing or public subscription monetization until separately agreed.
- Do not implement public pricing tiers or a commercial subscription checkout in the pilot.

### 2.3 User-facing application model

- One responsive Web Application only.
- Desktop, tablet, and mobile browser layouts are required.
- Staff workspaces, management dashboards, guest portal, QR service flows, and external direct-booking pages are browser-based.
- No separate Android/iOS apps or app-store distribution.
- Arabic and English are first-class, with correct RTL/LTR.
- Light/dark theme and accessibility are part of the shared design system.
- Property branding may be configurable within centrally governed brand rules.

### 2.4 Core business invariants

- Reservation, room assignment, stay, folio, payment, invoice, and room-readiness states remain separate concepts.
- A reservation does not become paid merely because it is confirmed.
- A payment does not automatically mean the guest has checked out.
- A room is not sellable merely because it is physically vacant; maintenance/housekeeping and inventory restrictions apply.
- Availability must be allocated transactionally; concurrent last-room bookings must not overbook.
- Financial posting is auditable and immutable after posting; corrections use reversals/adjustments.
- Money uses integer minor units and explicit currency codes, never floating-point arithmetic.
- Guest profiles, user accounts, guest parties, payers, and loyalty memberships are distinct concepts.
- Personal and identity data is minimized, purpose-restricted, and access-audited.
- All consequential actions require server-side authorization; UI visibility is not a security control.

## 3. Product scope: what we are actually building

### 3.1 Platform control plane

Internal-only capabilities:
- Platform Super Admin access and protected administration.
- Provisioning of the operating company and properties.
- Property activation and deactivation with safeguards.
- Trial/entitlement status and audited overrides.
- Support access with narrow scope, explicit approval, time limitation, and audit.
- Platform health, audit, and operational controls.
- No public self-service SaaS signup or billing in the pilot.

### 3.2 Company and portfolio management

- Company profile and central Head Office.
- Property portfolio and property status.
- Central and property department structures.
- Shared-services catalogue and assignments.
- Property-specific settings, branding, language, currency, timezone, and approved local configuration.
- Consolidated portfolio reporting subject to explicit permissions.
- Dual administrative/functional reporting boundaries.
- Approval workflows and configurable approval policies; no invented financial thresholds.

### 3.3 Identity, users, employees, roles, and access

- Employee record separate from login account.
- User membership separate from job/employee status.
- Scoped role assignments at platform, company, property, and department levels as applicable.
- Multiple roles and effective-dated role history.
- Employment lifecycle and account lifecycle remain separate.
- Server-side authorization, deny-by-default permissions, separation of duties, MFA for privileged roles, session controls, and audit.
- Guest accounts remain optional; guests must not be forced to register to make a booking or request a service where a secure alternative is approved.
- Support staff cannot inherit unrestricted property access.

### 3.4 Property setup and accommodation inventory

- Property profile and accommodation type.
- Buildings, blocks, floors, wings, units, rooms, room categories, beds, and amenities as applicable.
- Physical unit inventory and stable identifiers.
- Room condition, readiness, housekeeping, maintenance, and out-of-service states.
- Room features and accessibility attributes.
- Controlled room moves and full history.
- Room inspection and physical-asset survey evidence.
- Property-specific configuration rather than hardcoded assumptions.

### 3.5 Reservations, booking, and front office

- Availability search and room inventory calendar.
- Temporary inventory holds with configurable expiry.
- Transactional confirmation and cancellation/modification workflows.
- Walk-in, direct booking, phone/call-center, group, corporate, and approved agency sources.
- Multi-room and multi-guest reservations.
- Guest party and payer roles.
- Rate plans, seasons, restrictions, promotions, packages, and configurable fees.
- Check-in, in-house stay, room assignment, room move, extension, early arrival, late departure, and check-out.
- No overbooking by default.
- Group and corporate blocks are phased after core inventory correctness.
- External OTA/channel-manager connections are not required for the first pilot.

### 3.6 Guest folio, payments, cashiering, and finance

- One guest folio aggregates room charges, services, F&B, early/late fees, taxes, discounts, and adjustments.
- Partial payments and split tender across enabled methods.
- Payment by a third-party/company payer.
- Cash, physical POS/card, bank transfer, and approved local/manual methods.
- Split billing among multiple guests remains optional and requires clear allocation/tax-recipient rules before implementation.
- No online payment gateway in the first release.
- Guest payment summary and staff settlement workflow.
- Multiple drawers/outlets and cashier shifts.
- Shift closeout, counted cash, variance explanation, review, and approval.
- Property-level books with group consolidation.
- Double-entry accounting, AP/AR, procurement finance, inventory valuation, fixed assets, tax, and advanced budgets are phased modules, not prerequisites for the first reception workflow.
- Saudi tax and ZATCA obligations require current specialist validation before production use; no compliance claim is assumed.

### 3.7 Guest portal and service operations

- Secure browser-based guest portal.
- QR-based service request tied to a valid property/room/stay context.
- Service catalogue and property-specific availability/pricing.
- Department queues, assignment, status, escalation, and completion evidence.
- Guest-facing request status.
- Guest messaging, attachments, and voice messages as a later capability after privacy, storage, moderation, and operational policies are defined.
- Complaints and service recovery as tracked cases.
- Guest profile, preferences, consent, privacy, and stay history within the owning company under approved purpose and role rules.
- No cross-company profile sharing by default.
- No unnecessary medical or highly sensitive guest data.

### 3.8 Housekeeping, maintenance, and property operations

- Housekeeping boards and room-readiness workflow.
- Cleaning assignments, checklists, inspections, and room release.
- Defect reports and maintenance work orders.
- Preventive maintenance schedules and asset lifecycle.
- Technician assignments, shifts, competence, and contractor handover.
- Procurement and inventory links for parts and consumables.
- Facilities, energy, water, wastewater, waste, HVAC, electrical, safety, and building infrastructure governance.
- Engineering and safety systems remain specialist-owned; software tracks records and workflows but does not control or certify physical systems.

### 3.9 HR, procurement, inventory, and enterprise capabilities

The long-term scope includes:
- Attendance, shifts, leave, payroll, compensation, recruitment, training, performance, and employee self-service.
- Procurement, supplier management, purchase orders, receiving, invoice matching, and approvals.
- Inventory, warehouses, transfers, counts, batches/expiry where relevant, and valuation.
- F&B/POS/KDS, recipes, room service, minibar, banquets, and outlet accounting.
- Events, sales, marketing, corporate accounts, transportation/fleet, parking/valet, laundry, recreation, quality, sustainability, risk, legal, government relations, audit, owner relations, shared services, and strategic planning.
- These capabilities are phased according to pilot value, operational readiness, and integration dependencies.

### 3.10 Guest experience extensions

The approved long-term catalogue also covers:
- Direct booking websites and property discovery pages.
- Guest identity, membership, loyalty, referrals, vouchers, gift cards, packages, corporate benefits, VIP recognition, and special occasions.
- Concierge, luggage, errands, package receiving, mail handling, valuables custody, wake-up calls, safe deposit, in-room telephone/TV/printing, climate, lighting, kitchenette, refreshments, water, bathroom amenities, sleep comfort, and accessibility.
- Excursions, local experiences, airport/station transfers, parking, and guest group/tour coordination.
- These are not all first-release commitments. Each is enabled only when the property actually offers the service and its operational owner is ready.

## 4. Recommended release boundaries

### 4.1 Pilot MVP — build this first

The first usable pilot should focus on a complete, reliable hotel operating loop:

1. Internal Super Admin provisioning of the operating company and pilot property.
2. Company, property, department, user, employee, role, and permission foundations.
3. Property settings and accommodation/room inventory.
4. Room status, housekeeping readiness, maintenance blocks, and room calendar.
5. Reservation creation, availability, holds, confirmation, cancellation, and walk-in.
6. Front desk arrivals, check-in, in-house stays, room moves, extensions, and check-out.
7. Guest folio with charge lines and auditable adjustments.
8. Manual/in-person payment recording, partial payment, split tender, third-party payer, and cashier shift closeout.
9. Basic housekeeping tasks and maintenance work orders.
10. Basic guest portal/QR service requests and staff task routing.
11. Basic company/property dashboard and operational reports.
12. Arabic/English, RTL/LTR, responsive layouts, audit trails, backups, monitoring, and core security tests.

The MVP is a complete vertical slice, not a collection of attractive screens. A booking or payment is not considered complete until the server and database confirm it.

### 4.2 Release 1.1 — operational depth

- Group/corporate booking enhancements.
- Guest CRM and communication.
- More advanced housekeeping, preventive maintenance, asset register, procurement, and stock.
- F&B and outlet workflows where the pilot requires them.
- More complete finance/accounting and cost-centre reporting.
- Attendance, shift planning, leave, and selected HR workflows.
- Call center and operational notification improvements.

### 4.3 Release 1.2 — portfolio and enterprise

- Multi-property rollup and comparative dashboards.
- Shared services, central procurement, and central finance workflows.
- Advanced HR/payroll, recruitment, training, performance, and employee self-service.
- Events, fleet, parking/valet, laundry, recreation, quality, sustainability, risk, legal, and audit workflows.
- Owner/investor reporting where applicable.
- Advanced BI and configurable reporting.

### 4.4 Later releases / explicitly deferred

Unless separately approved:
- Public multi-owner SaaS marketplace and public tenant signup.
- Public pricing plans and subscription checkout.
- Online payment gateway and remote online settlement.
- OTA/channel manager and GDS integrations.
- Native mobile applications.
- Loyalty point redemption as cash or monetary liability.
- AI taking consequential actions or approving payments/payroll/legal/HR decisions.
- Unnecessary guest medical data collection.
- Live CCTV viewing, facial recognition, continuous guest/staff tracking, or default call recording.
- Remote control of building OT, electrical, generator, fire, lift, or other safety systems.
- Unvalidated legal/tax/compliance claims.

## 5. Technical architecture recommendation

### 5.1 Architecture style

Use a **modular monolith** for the first production system:
- One deployable application and one primary transactional database.
- Clear domain modules and service boundaries.
- No microservices until measured scale, team ownership, or isolation requirements justify them.
- Durable background jobs for notifications, scheduled work, imports, and provider reconciliation.
- Provider adapters for external services.
- Versioned API contracts between the browser frontend and trusted server operations.

This is the fastest maintainable path for a small team and avoids premature infrastructure complexity.

### 5.1.1 Capacity and seasonal-load planning baseline

The following figures are planning inputs supplied by the product owner, not measured production traffic or a claim that all accounts are simultaneously online:
- Approximately **2,000–3,000 guest/customer clients during a year or operating season** (the exact scope—per property, per company, or across the platform—still needs confirmation).
- Approximately **15,000–20,000 employee records/accounts across the operation**, spanning every department and role, including housekeeping, front desk, maintenance, food and beverage, security, finance/accounting, HR and management.
- Employee and guest totals are registered population/throughput estimates. They must not be treated as peak concurrent sessions. Peak concurrent active users, requests per second, booking burst rates, number of properties, room inventory, data-retention period and seasonal multiplier remain explicit sizing inputs to be measured or agreed.

Architecture and engineering requirements:
- Model company, property, department, employee membership, role and data scope explicitly. A large employee population must not require loading all employees/tasks into one browser view or one unbounded API response.
- Keep web/API instances stateless and horizontally scalable behind the hosting platform's load balancer. Sessions and authorization state must not depend on one application instance's memory.
- PostgreSQL remains the transactional source of truth. Design tenant/property-scoped indexes around real query paths (for example company/property + status + operational date, employee + assignment status + due date, reservation + room + date range). Validate indexes with query plans and representative data; do not add indexes blindly.
- Use bounded pagination/cursor pagination, server-side filtering and aggregation, explicit query limits, and avoid N+1 query patterns. Dashboards must request aggregates rather than download every reservation, employee or task.
- Use a managed connection pooler and explicit application pool limits. Capacity planning must account for the total connections from all horizontally scaled application instances, background workers, migrations and monitoring; never let each web instance independently exhaust PostgreSQL connections.
- Keep slow or bursty work—notifications, bulk imports, payroll calculations, report generation, exports and integration retries—in durable background jobs with bounded concurrency, retry/backoff and idempotency. Do not block interactive requests on these tasks.
- Use caching only for appropriate derived/read-heavy data with clear invalidation and tenant/property isolation. Cache is never authoritative for room availability, folio balances, payment state or permissions.
- Use object storage for documents and exports rather than database blobs; deliver static assets through a CDN where supported.
- Preserve transactional integrity for reservation allocation, check-in/out, folio postings, payments and inventory changes. Concurrency protection must live in PostgreSQL transactions/constraints or equivalent authoritative server-side mechanisms, not browser state or cache.
- Monitor request latency, error rate, database CPU/IO, slow queries, lock waits, pool saturation, queue depth/age, worker failures and per-tenant usage. Add tenant-aware rate limits and abuse protection without allowing one large property to starve others.
- Keep the modular monolith initially. Add read replicas, Redis, partitioning, separate worker pools or service extraction only when load tests and production telemetry identify a concrete bottleneck or isolation requirement.

Required validation before production:
- Create realistic synthetic data sets for at least the estimated 20,000 employee population and the agreed guest/reservation volume, spread across representative companies, properties and departments.
- Define peak concurrent staff sessions, guest booking bursts and seasonal traffic with the product owner; the 2,000–3,000 and 15,000–20,000 estimates alone do not define concurrency.
- Run load, stress, soak and burst tests against a production-like environment using realistic role-scoped list/search/dashboard, reservation availability, check-in/out and folio/payment workloads.
- Test at the agreed peak and at **2× the agreed peak workload** as a resilience/headroom exercise; publish measured throughput, p50/p95/p99 latency, error rates, database utilization, pool saturation and queue lag. The exact pass/fail SLOs must be approved before the test, not invented after it.
- Test noisy-neighbour behavior, cross-property isolation under load, failover/restart recovery, job retries, duplicate requests and concurrent last-room booking attempts.
- Do not claim the platform can handle the target population until these tests pass on the selected hosting/database tier. Capacity is a release gate and may require infrastructure sizing changes based on evidence.

### 5.2 Recommended application shape

The original imported plan proposes Next.js, React, TypeScript, Tailwind, shadcn/ui, PostgreSQL/Supabase, server-side operations, Vitest, Playwright, and GitHub Actions. Retain these as the baseline for evaluation, but finalize the exact repository structure and hosting/runtime choices during the architecture gate.

Recommended boundaries:
- **Web UI:** React/TypeScript, responsive, Arabic/English, RTL/LTR, shared design system.
- **Trusted application/backend layer:** server-only modules for authorization, workflows, calculations, and database operations.
- **Database:** PostgreSQL as source of truth, versioned SQL migrations, constraints, transactions, indexes, and tested row-level security where used.
- **Files:** private object storage for controlled documents and attachments.
- **Jobs:** retryable and idempotent background processing for messages, notifications, reports, and integration events.
- **Observability:** structured logs, error monitoring, audit events, metrics, and alerts.
- **Testing:** unit, database integration, authorization/security, concurrency, and browser E2E.
- **Delivery:** Git branches, pull requests, CI quality gates, preview builds, and controlled environment promotion.

### 5.3 Supabase boundary

A Supabase project already exists, but the current project context records no approved production schema or migrations.

Recommended initial use:
- PostgreSQL may be used as the managed database after architecture approval.
- Do not enable or rely on Lovable-managed Supabase for the production data model.
- Do not let the frontend directly perform privileged business transactions.
- Authentication, authorization, RLS strategy, Storage, Realtime, and server-side integration choices must be finalized together; do not mix two competing identity systems.
- No schema/migration or production-resource change is authorized by this planning document.

### 5.4 Security architecture

- Deny by default.
- Server-side authorization for every sensitive read/write.
- Explicit company/property/department scope derived from trusted membership records.
- Database constraints prevent cross-company and unauthorized cross-property references.
- RLS is defense in depth where selected, not a substitute for server authorization.
- Privileged credentials remain server-only.
- MFA for privileged staff/admins.
- Private storage and audited access for identity documents.
- Append-only audit records for sensitive actions.
- Idempotency and transactions for reservation, folio, payment, inventory, and webhook flows.
- Automated cross-property and privilege-escalation tests.

### 5.5 Data and domain boundaries

The following domains own their authoritative records:
- Reservations owns reservation inventory and room assignment.
- Revenue owns rate plans and pricing rules.
- Finance owns ledger, payment, refund, accounting, tax, and financial posting.
- CRM owns canonical guest profile and preferences.
- HR owns employee and employment records.
- Housekeeping owns room-cleaning readiness.
- Maintenance owns work orders and maintenance execution.
- Facilities owns building infrastructure and utilities.
- Fire/Life Safety owns fire strategy, system impairment, evacuation, and specialist acceptance.
- IT/OT owns approved network and building-control security boundaries.
- BI owns KPI definitions and governed reporting semantics.

A user interface may combine these domains, but must not duplicate or silently override their sources of truth.

## 6. Lovable + Codex parallel delivery model

### 6.1 Division of responsibility

**Lovable — frontend experience and UI**
- Design system implementation and reusable visual components.
- Navigation shell and role-aware screen layouts.
- Responsive desktop/tablet/mobile UI.
- Arabic/English and RTL/LTR behavior.
- Forms, tables, calendars, dashboards, task boards, dialogs, and empty/loading/error states.
- Frontend interaction states and accessible behavior.
- Mock data and mock API adapters only until real contracts are available.
- Visual QA and screenshot/preview review.

Lovable must not independently invent database schema, authorization rules, financial calculations, booking concurrency, or privileged business logic.

**Codex — backend and engineering authority**
- Repository and architecture inspection.
- Domain boundaries and API contracts.
- PostgreSQL schema, migrations, constraints, indexes, and data integrity.
- Authentication integration and server-side authorization.
- RLS policies and isolation tests.
- Reservation state machine and transactional inventory holds.
- Folio, payment, cashiering, accounting, and money calculations.
- Background jobs, notifications, webhooks, retries, and reconciliation.
- Audit trail, security controls, logging, observability, and CI.
- Unit/integration/security/E2E tests and final merge integration.

Codex must not redesign the visual system independently or replace approved UX without review.

**Shared responsibility**
- Contract-first design.
- Agreed domain language and state names.
- Shared TypeScript types generated or validated from the API contract.
- Joint acceptance criteria for each vertical slice.
- Review of integrated behavior before a feature is called complete.

### 6.2 Contract-first integration

Before parallel feature work, define:
- API style and versioning.
- OpenAPI specification or an equivalent typed contract.
- Request/response schemas and error format.
- Authentication/session expectations.
- Pagination, filtering, sorting, and date/time conventions.
- Money representation (integer minor units + ISO currency).
- Idempotency conventions.
- Permission-denied and validation-error behavior.
- File upload/download contract.
- Realtime/polling expectations where needed.

The backend owns the contract. Lovable builds against mock implementations of that exact contract. Any contract change is reviewed and versioned; no hidden frontend/backend assumptions.

### 6.3 Repository and branch strategy

- Keep one canonical GitHub repository: `3laa2511/hotel-saas-platform`.
- Never allow two agents to modify the same files concurrently.
- Use separate feature branches for frontend and backend work.
- Lovable should work in an isolated project/branch or a clearly isolated frontend area; its generated output is reviewed before integration.
- Codex owns backend integration and the canonical merge into the feature branch.
- Use focused pull requests and never push directly to `main`.
- Shared contract files have one designated owner at a time.
- Merge small, coherent slices frequently rather than accumulating a large unreviewed branch.
- The planning branch `docs/phase-0-blueprint-import` remains a documentation branch; implementation should use a new implementation branch after the roadmap and architecture are approved.

### 6.4 Parallel work sequence

**First, sequential foundation (must not be parallelized):**
1. Reconcile old blueprint assumptions with approved decisions.
2. Inspect actual repository, dependencies, existing code, branch, and Supabase state.
3. Confirm architecture and repo structure.
4. Define design tokens and API/domain contracts.
5. Establish CI and environment boundaries.

**Then, safe parallel work:**
- Lovable: build shared app shell, navigation, design system, responsive primitives, and screen prototypes against fixtures.
- Codex: build backend foundation, identity/access model, migrations, authorization tests, and API contract.
- Both: use the same acceptance criteria and domain glossary.

**Then, vertical integration:**
- Complete one module end-to-end.
- Replace mock adapter with real API.
- Verify permissions, database transactions, Arabic/English, responsive states, and error handling.
- Run tests and inspect the integrated diff.
- Only then move to the next module.

### 6.5 Non-negotiable coordination rules

- No direct Lovable-to-production database access.
- No frontend-only fake success for reservations, payments, approvals, or inventory.
- No business rules duplicated in UI code.
- No hardcoded mock values in production paths.
- No independent schema changes by the UI agent.
- No API shape changes without updating the contract and tests.
- No merging generated code without code review, lint, typecheck, tests, and security review.
- No claim of completion based only on a Lovable preview or a successful scaffold operation.
- No deployment or production migration without explicit approval.

## 7. Proposed implementation sequence

| Stage | Scope | Primary owner | Exit condition |
|---|---|---|---|
| 0. Reconcile | Resolve conflicts among imported plan/design/agent docs and approved decisions | Product + Codex | One canonical product baseline |
| 1. Foundation | Repo structure, environments, CI, design tokens, API contract, logging | Codex + Lovable | Reproducible build and shared contract |
| 2. Identity & access | Super Admin, company, properties, users, roles, permissions, audit | Codex; Lovable UI | Isolation and authorization tests pass |
| 3. Property setup | Property settings, departments, buildings, rooms, room states | Both | Pilot property can be configured |
| 4. Reservations | Availability, holds, bookings, modifications, cancellations | Codex domain + Lovable UI | Concurrency and lifecycle tests pass |
| 5. Front desk | Arrivals, check-in, room assignment/move, check-out | Both | End-to-end stay lifecycle works |
| 6. Folio & cashier | Charges, payments, split tender, third-party payer, drawers, closeout | Codex domain + Lovable UI | Financial invariants and reconciliation pass |
| 7. Housekeeping & maintenance | Readiness, tasks, defects, work orders | Both | Room readiness reliably gates sellable inventory |
| 8. Guest services | Guest portal, QR requests, routing, complaints | Both | Guest and staff access boundaries pass |
| 9. Reporting | Operational dashboard and defined KPIs | Both | Numbers reconcile to source records |
| 10. Expansion | Procurement, inventory, F&B, HR, facilities and enterprise modules | By module | Pilot priorities and owners accepted |
| 11. Production readiness | Security, privacy, legal/tax, backups, DR, performance, support | Codex + specialists | Formal go-live approval |

Stages 2–8 should be delivered as vertical slices. The table is a dependency order, not a promise that each stage takes a fixed number of days.

## 8. What must be reconciled before implementation

The original imported `plan.md`, `design.md`, and `agent.md` contain assumptions that conflict with later approved decisions. Examples include:
- Public marketplace and multi-customer commercial SaaS versus one operating company and its portfolio.
- Public pricing tiers/subscription checkout versus internal provisioning and no billing until agreed.
- Broader initial Saudi-market launch assumptions versus jurisdiction-specific decisions that remain subject to legal review.
- Original Supabase Auth/Storage/Realtime recommendations versus the need to finalize the backend-owned security and identity boundary.
- Original mobile/PWA wording versus the final rule of one responsive browser-based Web Application and no native apps.

Before coding, reconcile these documents into a single canonical source. Do not silently keep conflicting requirements in parallel. The approved decision records and this consolidated roadmap should govern the reconciliation, subject to the user's final approval of this roadmap.

## 9. Immediate execution gates

After the user approves or edits this roadmap, proceed in this order:

1. **Repository reality audit:** branch, working tree, source tree, package manager, existing application, tests, CI, dependencies, and actual latest commit.
2. **Blueprint reconciliation:** update `plan.md`, `design.md`, and `agent.md` so they no longer contradict approved decisions.
3. **Architecture decision record:** finalize application structure, backend runtime, database access, authentication, authorization, RLS, storage, background jobs, API style, hosting candidate, and environments.
4. **MVP PRD:** exact user journeys, screen list, role matrix, state machines, acceptance criteria, and explicit exclusions.
5. **API contract and domain glossary:** shared contract that Lovable and Codex both implement.
6. **Design handoff:** define the first screen set, design tokens, responsive behavior, Arabic/RTL acceptance, and mock-data policy.
7. **Implementation branch and CI:** create a clean implementation branch and quality gates.
8. **First vertical slice:** authentication/authorization and company/property setup, or another dependency-approved slice selected in the MVP PRD.
9. **Integrated pilot loop:** reservations → check-in/stay → folio/payment → check-out → housekeeping readiness.

No production migration, production integration, deployment, or live property operation is implied by approval of this roadmap.

## 10. Definition of done for every vertical slice

A feature is complete only when:
- The user journey and acceptance criteria are met.
- Lovable UI uses the approved design system and real responsive states.
- Backend validation and authorization are enforced server-side.
- Database constraints and transactions preserve invariants.
- RLS/isolation behavior is tested where applicable.
- Audit records exist for sensitive actions.
- Unit, integration, security, and relevant E2E tests pass.
- Arabic/English and RTL/LTR are reviewed.
- Loading, empty, error, pending, success, and permission-denied states are implemented.
- No secrets or sensitive personal data are exposed.
- The integrated preview is reviewed.
- Documentation and known limitations are updated.
- Evidence is recorded; no unrun test is reported as passing.

### 10.1 Responsive and mobile acceptance gate

The product is one browser-based application, not a desktop application squeezed into a phone viewport. Every functional vertical slice must be reviewed at phone, tablet and desktop widths before it can be marked complete.

Minimum acceptance matrix:
- Phone widths: 320, 360, 390 and 414 CSS px; portrait and landscape where the workflow is usable in both.
- Tablet widths: 768 and 1024 CSS px.
- Desktop: 1280 CSS px and above.
- Arabic RTL and English LTR for every breakpoint.
- iOS safe-area insets, fixed/sticky headers and bottom navigation, on-screen keyboard and focused form controls.
- No document-level horizontal scrolling; wide datasets use responsive cards on phones or an explicitly bounded, discoverable horizontal scroller where tabular comparison is essential.
- No content hidden behind fixed navigation, sticky headers, sheets, dialogs or the virtual keyboard.
- Touch targets, readable text, long translations, wrapping, validation messages, loading/empty/error/permission states and screen-reader labels are checked.
- Critical workflows must be completable on a phone without switching to desktop: employee sign-in, assigned work, housekeeping checklist, room inspection, reservation lookup, check-in/out, folio review and payment recording.
- Automated browser viewport checks and visual screenshots are required for representative routes; CI unit tests and production build alone do not establish responsive correctness.
- The release evidence records the device/browser, viewport, locale/direction, tested route, screenshots and any accepted limitation.

Mobile-specific implementation must not hide required data or remove capabilities solely to make a layout fit. Prefer progressive disclosure, stacked cards, responsive form layouts and task-focused navigation while preserving desktop table density where appropriate.

## 11. Main risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope too large delays first usable release | Freeze MVP boundary; phase the long-tail modules |
| Lovable and Codex generate incompatible code | Contract-first development; isolated branches; one integration owner |
| UI preview looks complete but backend is fake | End-to-end acceptance; no fake success in production paths |
| Tenant/property data leakage | Server authorization, database constraints, RLS, adversarial tests |
| Double booking under concurrency | Transactional holds, constraints/locking, concurrency tests |
| Incorrect financial balances | Integer minor units, immutable ledger, transactions, reconciliation |
| Old blueprint conflicts with new decisions | Reconcile source documents before implementation |
| Production data or migrations changed too early | Environment separation and explicit production approval |
| Saudi legal/tax assumptions are wrong | Current official-source and specialist review before production |
| Building-system integration creates safety risk | Read-only by default; specialist approval for every control interface |
| Overly broad first release consumes budget/time | Pilot-focused vertical slices and measurable release gates |
| Agent-generated code accumulates defects | Small PRs, CI, code review, tests, and no unverified completion claims |

## 12. User review checklist — approve, change, or reject in one pass

Review the following consolidated choices. You may approve the whole roadmap, or identify only the sections you want changed. No need to approve each module one by one.

1. **Operating model:** one operating company, multiple properties, central Head Office, one pilot property first.
2. **Product surface:** one responsive browser-based Web Application; no native apps.
3. **Commercial scope:** internal Super Admin, 14-day trial + 7-day grace, audited overrides, no billing/public plans for now.
4. **MVP boundary:** company/property/users/roles, rooms, reservations, front desk, folio/manual payments/cashier, housekeeping/maintenance, guest service requests, basic dashboards.
5. **Deferred scope:** marketplace, public multi-customer SaaS, online gateway, OTA/GDS, loyalty monetization, native apps, advanced AI actions, and unapproved building OT control.
6. **Architecture:** modular monolith first, no microservices without evidence.
7. **Frontend/backend split:** Lovable for UI; Codex for backend/security/data/tests; shared contract and isolated branches.
8. **Database/security:** PostgreSQL as source of truth; finalize Supabase's role and auth/RLS boundary before any schema work.
9. **Delivery process:** repository audit → reconcile docs → architecture/PRD/contracts → implementation branch → vertical slices → pilot validation.
10. **Release governance:** no production migration, deployment, legal certification, or real-property system operation without separate approval.

## 13. Explicit exclusions

This roadmap does not authorize:
- Writing or changing application code.
- Creating a Lovable project or connecting it to production resources.
- Creating or changing database tables, migrations, RLS, Supabase Auth, Storage, or production settings.
- Connecting production credentials or third-party providers.
- Running physical inspections or tests at the hotel.
- Purchasing, installing, switching, or controlling building systems.
- Deploying, launching, or onboarding live guests/employees.
- Declaring legal, tax, safety, or regulatory compliance.

Those activities require approval after the consolidated roadmap, architecture, and MVP scope are accepted.


## Reservation delivery note — group allocation foundation (2026-12-01)

- Group booking must be modeled as a parent booking/group record with explicit room-level reservation allocations; each room allocation retains its own room type, occupancy, guest assignment, rate-plan/quote snapshot, and lifecycle while sharing the group's source, dates, contact, and optional corporate account.
- Guest party membership and payer responsibility are separate relationships. A company or individual payer may cover one room, several rooms, or an agreed group balance; do not infer split-bill or tax-recipient rules.
- Preview allocation now has an all-or-nothing planner: it assigns distinct physical units to every requested room or returns a failure without partial allocation.
- The current UI conversion still supports one room only. Do not represent this helper as completed group booking functionality.
- Before enabling group conversion, complete the group header/room child records, per-room guest assignment, per-room or explicitly shared payer allocation, per-room rate selection and quote snapshots, cancellation/modification semantics, linked folio policy, and cross-screen group visibility.
- Backend implementation must commit group, room allocations, guest relationships, folio relationships, source-request conversion and audit event in one transaction; enforce idempotency and concurrent inventory protection in the database.
- Group/corporate blocks remain phased after core inventory correctness as specified in the release boundaries.


## Group reservation implementation checkpoint (2026-12-01)

- Group reservation draft model is now represented as a parent group plus room-level records, with separate guest assignment, payer reference, and optional rate/quote snapshot per room.
- Validation is intentionally non-financial: it does not calculate prices, apply taxes/discounts, create folios, record payments, or decide whether a group payer covers all rooms.
- The frontend group booking workflow remains incomplete. Next implementation must connect the validated draft to all-or-nothing physical inventory planning, then expose an accessible responsive multi-room editor and review summary.
- Backend contract must preserve tenant/property scoping and commit group header, room allocations, guest links, payer allocations, rate snapshots, linked folios, source conversion, and audit event in one transaction with idempotency and concurrency-safe inventory enforcement.
- No schema/migration/backend work is authorized at this stage.


## Group reservation frontend checkpoint (2026-12-01)

- Reservations workspace now includes a responsive group draft builder with variable room rows, per-room room type and occupancy, group contact, aggregate guest/room counts, and all-or-nothing allocation preview using current property inventory and reservations.
- The review state is preview-only. No persistence, room hold, guest creation, payer identity, folio, charge or payment is created.
- Next: add real guest selection/creation and payer assignment after identity and billing contracts are approved; then group-to-reservation conversion and linked folio policy. Run responsive device/browser E2E and keyboard/screen-reader checks before marking the UI journey complete.
- Backend remains gated behind frontend workflow closure. The future backend must persist group + room child records, guest and payer links, price snapshots, folio relationships and audit event atomically, with idempotency and database-level concurrency-safe inventory constraints.



## Group booking details checkpoint (2026-12-01)

- Group draft UI now captures guest names per requested room and payer responsibility at either group scope or room scope, including external payer name/contact. These values are retained in the validated local draft contract.
- Temporary IDs are not customer/company records and must be replaced by backend-issued IDs when real guest/payer directories are implemented.
- No bill splitting or folio grouping policy is inferred. Group-vs-room payer responsibility is captured, while folio structure, charge allocation, split tender, partial settlement and third-party payment posting remain separate policy/workflow decisions.
- Next frontend dependencies: guest identity document/contact fields and duplicate-profile matching; payer directory selection; rate-plan selection/quote snapshot per room; then preview conversion into linked room reservations and folios after the product decides group folio semantics. Keep backend gated until frontend journeys are reviewed and tested.


## Group guest party contract refinement (2026-12-01)

- The group reservation draft now carries structured room-level guest entries (temporary draft reference, display name and adult/child role) instead of retaining only opaque guest IDs. The names entered in the UI therefore survive pure draft validation.
- Validation requires one named guest entry per occupancy slot and exact adult/child role counts; duplicate temporary references and blank display names are rejected. This does not establish legal identity or create a canonical guest profile.
- Identity-document numbers/images and other sensitive identity attributes remain out of the ordinary guest profile and group draft. Any jurisdiction-required collection must be separately justified and handled through a restricted, audited workflow with an approved retention policy.
- Next: connect guest slots to the canonical guest directory with explicit create/select behavior and safe duplicate-candidate review; keep uncertain matches unmerged. Then address payer directory references and per-room rate-plan/quote snapshots. Group conversion and folio structure remain gated by the unresolved group-versus-room folio policy.


## Group booking review checkpoint (2026-12-01)

- Added a room-by-room local review summary after group draft validation: assigned physical unit, room type, occupancy, guest names/roles and payer responsibility are visible together before any future conversion.
- The review is an immutable local snapshot for operator inspection only; it does not reserve inventory or persist operational/financial records.
- Next dependencies remain canonical guest directory selection/create with safe duplicate review, payer directory references, per-room rate plan/quote snapshots, and an approved group/room folio policy. Do not infer bill-splitting or financial allocation rules.
- Responsive layout is structured as stacked room cards on phones and a two-column review grid at larger widths; automated viewport checks and device/browser screenshots remain outstanding.


## Group guest duplicate review checkpoint (2026-12-01)

- Group booking now surfaces exact normalized-name collisions across rooming-list slots for human review. Case, whitespace, punctuation and Arabic diacritic/tatweel variants are normalized.
- A reviewer must confirm that colliding names belong to distinct people before proceeding. The signal does not establish identity, auto-link or merge profiles, or rewrite the rooming list.
- The current frontend has no canonical guest directory route/model. Next: design and implement a separate scoped Guest Directory preview, with explicit create/select, explainable candidate matches, and no automatic merge. Canonical identity scope, permissions and persistence remain gated by the approved identity governance/security decisions and backend phase.


## Implementation progress note — Guest Directory preview

A first frontend-only Guest Directory slice is now present on `feat/mvp-foundation`: property-scoped in-memory profiles, search, minimal profile creation, and explicit duplicate-name review without merge. This is not yet the company-wide canonical guest identity capability in Decision 0079. Do not begin backend identity persistence until profile, reservation-party linking, privacy/retention, duplicate-review, and authorization journeys have stable contracts and tests. Preview records reset on reload/property change.


## Mobile room-verification correction checkpoint (2026-12-01)

The iPhone screenshot identified a real responsive defect in the room verification workflow: the desktop navigation/table breakpoints were activating at widths that should use the phone/tablet experience. The shell now switches to bottom navigation below the large breakpoint, and the physical inventory checklist switches to stacked cards below that same breakpoint. Re-check the deployed preview at phone and tablet widths before marking the Rooms visual QA gate closed. This does not alter inventory behavior, room data, or backend scope.


## Group reservation guest directory integration checkpoint (2026-12-01)

The group reservation builder now allows each rooming-list slot to select an existing guest profile from the active property's in-memory Guest Directory, or use a manually entered name. Selected profile IDs travel with the room-level guest draft. Manual edits unlink the selected profile; there is no name-based auto-link or cross-property selection. Guest profile linkage remains separate from payer and primary booking contact. Preview records reset on reload/property switch; persistent identity, reservation conversion, backend authorization, and browser E2E remain deferred.

## Frontend closure gate — full route and backend-readiness review (2026-12-01)

The frontend remains the active delivery focus. A green lint/typecheck/unit/build pipeline is necessary but not sufficient to authorize backend implementation.

### Required closure sequence

1. **Responsive shell and route acceptance:** validate every implemented route at phone, tablet and desktop widths; Arabic RTL and English LTR; iOS safe areas; fixed navigation; long content; loading/empty/error/denied states. Keep phone task flows usable without horizontal page scrolling. The room register now has mobile cards and a desktop comparison table, but this source correction still requires browser screenshots and interaction verification.
2. **Canonical property and accommodation source:** unify property master settings and physical accommodation identity. Setup, room register, booking availability, housekeeping and maintenance must refer to the same stable physical-unit IDs while keeping occupancy, inventory restriction, cleanliness/inspection and maintenance as separate state dimensions.
3. **Reservation and stay:** finish request → inquiry → hold → confirmed reservation → stay lifecycle, guest-party/profile assignment, payer references, room allocation, rate/quote snapshots, modification/cancellation and check-in/out/room-move/extension/release journeys. A group draft planner is not group booking conversion.
4. **Folio and cashier:** complete linked stay folios, room-night and approved service charges, adjustments, payment attempts, transfer verification, partial/split tender, third-party payer, refund/reversal, drawer movements and cashier closeout. Preserve financial invariants and unresolved folio/split-bill policy as explicit gates.
5. **Guest service fulfilment:** connect the property service catalogue, enablement, availability/capacity, request queue, assignment, completion evidence, approved pricing and folio charge references.
6. **Company, workforce and access:** stabilize company/property/department/employee/account/role/membership IDs and lifecycles, invitations, approvals, audit actor references and permission scopes. Preview role selectors are not authentication or authorization.
7. **Reports and service adapters:** derive dashboard/report data from shared domain query models; move screen data access behind typed services and fixture adapters. Define API-ready contracts without coupling components to fixture implementation.
8. **Contract and E2E evidence:** publish versioned DTOs and error/validation conventions, pagination/filter/sort, idempotency, concurrency and audit metadata. Add browser E2E and viewport/accessibility evidence for critical pilot journeys.
9. **Final readiness review:** reconcile all 131 decision records and module blueprints against the MVP boundary, identify policy decisions that remain unresolved, and record approved exclusions before backend work begins.

### Backend handoff is blocked until

- The pilot happy paths and important failure/empty/loading/permission states are demonstrable across the relevant screens.
- Each shared entity has one stable identity and property/department ownership contract.
- Lifecycle transitions, invariants and cross-module ownership are documented and tested.
- Fixture and API adapters implement the same typed service boundary.
- Currency, date, timezone, money precision and configuration semantics are consistent.
- No unresolved policy is silently converted into a default business rule.
- Browser E2E, responsive RTL/LTR and accessibility evidence exists for critical journeys.
- The API contract and backend transaction/idempotency/concurrency requirements are reviewed.

### Explicitly deferred or undecided

Do not invent group folio structure, split-bill/tax-recipient allocation, deposit due schedules, tax rates/applicability, service prices, approval thresholds, final role delegation, identity-document requirements/retention, attendance device protocols, statutory payroll calculations or third-party providers. Keep these as configuration-not-set or decision-required states until approved.

**Current status:** `FRONTEND_FOUNDATION_PARTIAL — BACKEND_HANDOFF_NOT_READY`. This checkpoint does not authorize schema work, migrations, backend implementation, production integration or deployment.

### Implemented closure checkpoint — room release readiness reaches booking allocation (2026-12-01)

The reservation workflow now consumes the shared room-release gate used by the room register. A room with incomplete physical verification, open inventory findings, non-passed housekeeping, an active maintenance issue, occupancy, or inventory restriction is excluded from the availability projection. The same derived blocker is rechecked before booking creation/confirmation, check-in and room moves. The physical unit's occupancy, housekeeping, maintenance and inventory fields remain independent; release readiness is a derived policy result, not a replacement status.

Regression coverage confirms a blocked pilot room cannot be allocated while the explicitly baseline-cleared sample unit can still be allocated when its reservation dates permit. GitHub Actions run `46711938016` passed all four frontend checks.

**Remaining limitation:** this is in-memory preview behavior. It does not provide a concurrent reservation lock or atomic backend enforcement. Continue the frontend audit and close remaining cross-module lifecycle gaps before backend handoff.

### Implemented closure checkpoint — single-reservation Guest Directory linking (2026-12-01)

Single-reservation and walk-in creation now allow an explicit optional Guest Directory profile selection, alongside the existing group reservation guest-slot linking. The booking-form draft preview also supports selecting a property-scoped profile. The guest profile reference is stored separately from payer identity, is cleared when staff manually changes the primary guest name, and is reset when the active property changes. Public booking requests are not auto-matched by name.

The change is covered by a model-level test and GitHub Actions runs `46712804573`, `46712913684` and `46713008466` passed the frontend quality checks.

**Remaining limitation:** this is local preview data only. The guest profile and reservation relationship still require backend persistence, property-scoped authorization, audit history and an approved privacy/retention policy.

### Implemented closure checkpoint — operations hub no longer shows disconnected records (2026-12-01)

The `/operations` route has been converted from a static illustrative dashboard with hardcoded rooms, reservations and balances into a responsive navigation hub linking to the live shared-preview workspaces for Rooms, Reservations, Front Desk, Folios, Housekeeping and Maintenance. The duplicate sample KPIs were removed to avoid presenting a second, disconnected source of operational truth. GitHub Actions run `46713811543` passed all four frontend checks.

**Remaining architecture gate:** the services README establishes a strict rule that screens/components do not import fixtures directly. Several current routes/components still violate that boundary. Continue migrating the high-impact workflows behind typed service adapters before backend integration.

### Implemented closure checkpoint — Reports moved behind a typed service

The Reports route now loads its property/date-scoped snapshot through `services/reports.ts` and TanStack Query. It no longer imports reporting fixture builders directly; the service owns the fixture-backed implementation and exposes a typed promise/query contract. The route respects permission state and distinguishes pending, error and no-data outcomes. Tests cover pilot output and non-pilot empty state. GitHub Actions run `46714292563` passed all four frontend checks.

**Remaining service-boundary work:** this is one migrated route only. Continue moving room, reservation, cashier, housekeeping, maintenance, people and reporting consumers behind typed services before API integration.


### Implemented closure checkpoint — reservation rate snapshot (2026-12-01)

A shared typed quote-capture service now creates a versioned, serializable rate snapshot from one published rate plan matching the reservation's property, room category and currency. It stores the date-to-nightly-minor-unit mapping, subtotal, guest mix and capture timestamp. Both public-request conversion entry points (booking conversion and Stay Operations hold creation) attach the snapshot when the selected plan is valid. Tests cover the nightly mapping, subtotal, capture time, unpublished plans and currency mismatch. CI run `46715985670` passed all four frontend checks.

**Remaining limitation:** this remains local preview state. Direct manual reservation creation still lacks explicit rate-plan selection; the booking form remains a draft preview; no backend persistence or transactional re-quote exists. Taxes, fees, discounts, deposits and cancellation terms remain outside the snapshot until their policies are explicitly configured.


### Implemented closure checkpoint — folio service boundary (2026-12-01)

The guest folio/cashiering screen now calls a typed service for property-scoped folio reads, totals, payment draft validation, manual charge construction, and guarded payment transitions. Split-tender rows, third-party payer attribution, pending transfer references, manual discount reasons, duplicate manual source protection, and refund/void reason rules are covered by unit tests. CI run `46717583019` passed all four frontend checks.

This is still a local in-memory preview, not a financial system. Backend persistence and authorization, provider/bank reconciliation, immutable ledger postings and reversal entries, receipt/shift reconciliation, and multi-guest split-bill semantics remain open. No automatic folio close or bank verification has been introduced.


### Implemented closure checkpoint — room-night and fulfilled-service folio posting (2026-12-01)

Folio cashiering now exposes explicit posting actions for room nights and completed guest services. Room-night amounts come only from the reservation's stored historical rate snapshot, with one charge per assigned physical unit and stable reservation/date/unit source references. The selected date must exist in the snapshot and the folio must match the snapshot property and currency. Duplicate source references, missing snapshots, unquoted dates and invalid stay/unit combinations are blocked.

Completed ancillary services are filtered to the exact active property and reservation. The cashier must enter the approved amount and explicitly confirm its approval; complimentary, incomplete, mismatched and already-posted services are rejected. Both posting paths append folio event history and remain local preview actions. GitHub Actions run 46723778128 passed Lint, Typecheck, Unit Tests and Production Build.

**Remaining limitation:** no persistence, backend authorization, database uniqueness/transactional posting, accounting ledger, tax/fee policy, invoice/receipt numbering or automatic night close exists. Reservations created without a valid rate snapshot cannot post room nights; direct manual rate-plan selection remains an open frontend gap.


### Manual reservation rate capture — 2026-12-01

Stay Operations manual booking now requires a valid published rate plan for the active property, room category, property currency and full stay dates. The form previews nightly minor-unit amounts and subtotal, then captures the immutable rate snapshot and selected plan ID on the reservation. Invalid or incomplete quotes block creation. Website requests can use their single requested plan or an operator-selected matching plan.

**Multi-room safety boundary:** a single manual reservation is restricted to one physical room until guest allocation and rate-plan selection can be modeled per room. This prevents a single room's price from being duplicated across several rooms. Create separate reservations per room for now. The rate-plan provider remains in-memory and seeded with an unpriced draft, so a published, fully configured plan is a prerequisite.

CI run 46725890848 passed all four frontend checks.


### Implemented closure checkpoint — group reservation room-level rate capture (2026-12-01)

The group booking builder now allocates guests and payer references per room and requires an independent published rate plan for each room. Every quote is resolved against the room's own type, adult/child mix, property currency and full occupied-night range, then captured as a separate immutable rate snapshot with its own nightly breakdown and minor-unit subtotal. Group review is blocked if any room has no valid quote. Draft validation rejects a snapshot whose property, room type, dates, occupancy, currency, plan reference, subtotal or nightly coverage does not match its room.

The workflow remains a local draft preview only. It does not create multiple reservations, hold inventory, create folios or record payments. Group folio semantics remain undecided and are intentionally not inferred. CI run 46728090926 passed all four frontend checks on commit 52e784ee55c1e9e9a11f3830734480d8ff5f7bdc.
