# Hotel SaaS Platform — Implementation Plan

**Document status:** Product/engineering baseline v1.0  
**Initial market:** Saudi Arabia  
**Initial operating customer:** A hotel-owning company with multiple properties  
**Future model:** Multi-tenant SaaS for independent owners, groups, and hospitality operators

---

## 1. Product vision

Build a premium, Arabic-first hospitality operations platform that combines:

- A multi-property Property Management System (PMS).
- Direct booking websites and a central property-discovery marketplace.
- Guest profiles, stay history, messaging, service requests, and complaints.
- Front-desk operations and housekeeping/maintenance workflows.
- Finance, cashiering, procurement, inventory, HR, and management reporting.
- A platform-level control plane for onboarding customers, subscriptions, and SaaS operations.

The first customer is a company that owns or operates several accommodation properties. The product must support this operating model immediately while preserving a clean path to commercial SaaS.

## 2. Confirmed product decisions

### 2.1 Property and organization model

- Support hotels, resorts, serviced apartments, guesthouses, chalets, and other accommodation types.
- Support one property through large multi-property groups.
- A company/group has a central account and consolidated view.
- Each property has its own management boundary, staff, operational settings, financial books, branding, and reports.
- A property manager cannot access another property unless explicitly granted group-level permissions.
- Launch in Saudi Arabia; design for additional countries, currencies, time zones, tax regimes, and languages.
- Each property is white-label: its own identity, logo, colors, photos, booking presentation, policies, and messaging templates.
- Provide property-specific pages, platform subdomains, and a staged custom-domain capability.
- Provide a central marketplace for discovering and comparing participating properties.

### 2.2 Booking and inventory

- One reservation may contain multiple rooms and multiple guests.
- Room types, room numbers, buildings, floors, wings, and suites are configurable.
- Bed configurations include double, twin, extra bed, and guest-requested preferences.
- Room states include available, reserved, occupied, cleaning, maintenance, and out of service.
- Record room-state changes and the responsible staff member.
- Hold inventory temporarily during checkout; initial proposed hold duration is 10 minutes and must be configurable.
- Prevent overbooking under concurrent booking attempts using database-level transactional inventory allocation.
- Show alternative dates, room types, and nearby participating properties when the selected property has no availability.
- Allow authorized staff to close inventory for selected dates even when a room is physically vacant.
- Provide a visual reservation calendar.
- Support walk-in reservations.
- Reservation confirmation is automatic when inventory and configured booking rules permit it.
- Early check-in and late check-out are policy-controlled and may have configurable fees.
- Support room moves while preserving the full room/stay history.
- Check-out includes folio review, open service-task handling, extra charges, payment review, and room-state transition. Authorized managers may override selected steps with a recorded reason.

### 2.3 Rates and offers

- Guest-count-based pricing.
- Seasonal, weekend, holiday, and date-specific pricing.
- Meal/board plans.
- Promotions, discounts, coupons, advance-booking offers, long-stay offers, and configurable packages.
- Rate plans and restrictions are property-configurable.
- Corporate and travel-agency rates/contracts are supported as optional capabilities.

### 2.4 Guest experience

- Guests can register/sign in using email or phone.
- Maintain a guest profile and stay history within the owning company/group, subject to privacy and access rules.
- Store configurable guest details: Arabic/English names, contact details, date of birth, nationality, identity/passport data, emergency contact, preferences, and notes.
- Store all stay history, room history, dates, charges, and service usage as permitted.
- Guest classifications such as VIP, repeat, new, or attention-required.
- Optional loyalty points, rewards, and offers.
- Guests can request services from a mobile web page or room QR code without installing an app.
- QR requests are stored against the property, room, stay/reservation, and service workflow.
- Services can be free or paid; property managers configure prices and expected completion times.
- Service routing supports automatic assignment by department/availability, manual assignment, and front-desk/manager intervention.
- Service statuses include new, accepted, in progress, completed, rejected, and cancelled, with reasons and timestamps.
- Guest messaging supports hotel team or manager conversations, text, images, files, and voice messages.
- Complaints are separate trackable cases with a reference number, priority, owner, status, history, and resolution.
- Post-stay reviews and ratings are supported. Public display is configurable and moderated.

### 2.5 Finance and controls

- Each reservation has a guest folio containing room charges, services, food/beverage, early/late fees, taxes, discounts, and adjustments.
- Support cash, bank cards/POS, bank transfers, and configured local payment methods.
- Support multiple tenders on one folio, partial settlement, and third-party/company payer records.
- Split billing among multiple payers is an optional property feature.
- Security deposits are configurable by property.
- **No online payment gateway is included in the initial release.** Partial payments may be recorded when actually collected through enabled in-person/offline methods. Guest self-service online payment requires a separate future decision.
- Property books remain separate; group owners receive consolidated reporting.
- Multiple cash drawers and bank accounts: reception, restaurant, management, and other configured outlets.
- Shift closeout/cash reconciliation with handover, review, and approval.
- Daily, monthly, and annual financial reports.
- Expenses, suppliers, supplier invoices, purchasing, inventory, and cost centers.
- Trace booking source and revenue attribution.
- Detect/flag cash discrepancies, unusual discounts, repeated cancellations, post-close edits, suspicious adjustments, and unusual staff activity.
- Maintain an append-only audit trail for sensitive actions; corrections use reversals/adjustments rather than silently rewriting posted financial history.
- Saudi tax invoicing and ZATCA-related requirements must be validated against current official requirements before production release.

### 2.6 Staff, permissions, and HR

- Central group owner/admin and independent property managers.
- Configurable departments: management, front desk, reservations, finance, HR, housekeeping, maintenance, restaurant/kitchen, security, guest services, procurement, stores, and others.
- Each employee has an individual account.
- Role- and permission-based access, scoped to group/property/department as appropriate.
- Sensitive actions require configurable approval thresholds and separation of duties.
- Full staff activity log and unusual-activity alerts.
- Employee records, contracts, documents, compensation, attendance, shifts, leave, payroll, allowances, incentives, deductions, advances, and performance indicators.
- One application shell with role-specific navigation and screens; no separate staff apps in the initial product.

### 2.7 Distribution, communications, and analytics

- Track booking source: direct site, marketplace, front desk, phone, WhatsApp, travel agency, corporate, external OTA, and configurable sources.
- Corporate accounts and group bookings.
- Optional channel-manager integrations for Booking.com, Agoda, Expedia, and other providers, subject to partner/API access.
- Google Calendar synchronization is a planned integration; it must not become the source of truth for room inventory.
- Email, SMS, WhatsApp, in-app, staff notifications, and later push notifications; each channel configurable.
- Automated guest lifecycle messages: booking confirmation, pre-arrival, arrival instructions, in-stay, checkout reminder, post-stay review, and opt-in win-back campaigns.
- Marketing campaigns respect consent, preferences, and unsubscribe requirements.
- Hotel metrics: occupancy, ADR, RevPAR, average length of stay, cancellation rate, no-show rate, and source performance.
- Group-level comparison across properties, locations, property types, revenue, occupancy, costs, and profitability.
- Custom report builder, saved reports, exports to Excel/PDF, and printing with permission checks.

### 2.8 Experience, localization, and resilience

- Responsive web application for desktop, tablet, and mobile.
- Guest experience begins as fast mobile web/PWA; native guest app is deferred.
- Arabic and English from day one, with RTL/LTR and future locale expansion.
- Luxury guest-facing experience with a practical, modern enterprise operations interface.
- Property-specific branding and content.
- Limited offline/poor-connectivity resilience is required. Offline behavior must be explicitly scoped; financial posting, inventory allocation, and other conflict-sensitive operations must not be treated as safely completed offline.
- Secure authentication, OTP options, MFA for staff/admins, session/device management.
- Automated backups, point-in-time recovery where supported, and recurring restore drills.
- Data export/retention/deletion controls and access restrictions for identity documents.
- Saudi PDPL, relevant data residency/transfer requirements, and applicable security obligations require specialist validation before launch.
- Disaster recovery, observability, alerting, and incident procedures are required.

## 3. Scope boundaries and decisions still requiring confirmation

These are not reasons to stop architecture work; they are explicit product decisions to resolve before the relevant implementation phase.

1. **Partial payment wording:** The initial product decision remains no online payment gateway. A partial payment is supported when a payment is collected at the property or through an approved offline method and recorded in the folio. Whether guests may pay remotely online is deferred.
2. **Guest identity sharing:** Guest identity/stay history is available within the same owning company only under approved role and purpose rules. Cross-company sharing is prohibited by default. Any future cross-company profile or marketplace identity feature requires explicit consent and privacy review.
3. **Split folios:** Split billing is optional. Define allocation rules, tax invoice recipient rules, and payer liability before implementation.
4. **Offline mode:** Define exact screens/actions that can operate offline, conflict resolution, expiry, and device security. No offline action may claim a confirmed reservation or settled financial transaction until server reconciliation succeeds.
5. **ZATCA:** Confirm the applicable e-invoicing phase, integration model, technical specifications, and certification obligations with current official sources and qualified Saudi tax advisers.
6. **OTA integrations:** Each channel depends on partner approval, commercial agreement, API scope, and certification. Build adapters and synchronization monitoring; do not promise universal availability.
7. **Subscription pricing:** Future pricing should be configurable by property/room count/feature tier, with optional add-ons. Booking fees should remain optional pending commercial validation.
8. **Public reviews:** Define moderation, response rights, dispute handling, and whether reviews are public or internal per property.
9. **Legal guest registration:** Define required guest identity fields and retention periods for each jurisdiction before launch.
10. **Native apps:** Defer until the responsive web/PWA product and core workflows are proven.

## 4. Product architecture

### 4.1 Recommended baseline

- Frontend/application: Next.js, React, TypeScript.
- UI: Tailwind CSS and shadcn/ui, with a documented design-token system.
- Validation/forms: Zod and React Hook Form.
- Data platform: Supabase-managed PostgreSQL, Auth, Storage, and Realtime where appropriate.
- Database access: typed server-side data access; database migrations committed to Git.
- Server operations: Next.js Server Actions/Route Handlers for trusted operations.
- Background work: durable job/queue mechanism for notifications, integrations, scheduled reports, and reconciliation. Select the concrete provider after deployment and workload design.
- Email: Resend (subject to domain verification and delivery setup).
- Monitoring: Sentry plus structured application logs and operational metrics.
- Tests: Vitest/unit/integration tests and Playwright end-to-end tests.
- CI/CD: GitHub Actions with lint, typecheck, tests, migration validation, and build gates.
- Hosting: Vercel is the initial candidate; evaluate regional, data residency, latency, and contractual requirements for Saudi operations before production selection.
- Edge/security: Cloudflare may be used for DNS, WAF, and domain protection, subject to architecture and hosting fit.

### 4.2 Tenant hierarchy

Recommended logical hierarchy:

`Platform → Tenant Company/Organization → Properties/Hotels → Departments → Users/Resources`

- Platform admins operate the SaaS control plane.
- A tenant company owns or manages one or more properties.
- Every property-owned operational record carries a `tenant_id` and, where relevant, a `property_id`.
- Group-level access is explicit and permission-based.
- A single-property customer is represented as a tenant with one property; do not create a separate architecture for it.
- Marketplace discovery exposes only explicitly published property/catalog data, never private operational records.

### 4.3 Security model

- PostgreSQL Row Level Security (RLS) is mandatory defense in depth for tenant-owned data.
- Never trust `tenant_id`, `property_id`, role, or permission values supplied by the browser.
- Derive access scope from verified server-side identity and membership records.
- Server-side authorization is required in addition to RLS.
- Privileged service credentials must never be exposed to browser code.
- Sensitive guest identity documents use private storage buckets, signed access, and audited access.
- Use least privilege, MFA for privileged users, rate limiting, session controls, secure secrets, and audit events.
- Financial ledger entries are immutable after posting; corrections are reversals/adjustments.
- Use database transactions and idempotency keys for payment recording, booking confirmation, inventory allocation, and integration callbacks.
- Test cross-tenant and cross-property access with adversarial tests.

### 4.4 Booking concurrency and reliability

- Availability checks alone are not sufficient to prevent overbooking.
- Use transactional inventory holds with expiry and database constraints/locking appropriate to the inventory model.
- Confirmation and hold expiry must be atomic and idempotent.
- External channel updates use durable jobs, retries, deduplication, and reconciliation.
- Keep an integration event log and alert on sync drift.
- The database is the source of truth for reservations and inventory; Google Calendar and OTA systems are connected channels, not the canonical ledger.

## 5. Delivery strategy and phases

### Phase 0 — Product and architecture baseline
**Outputs**
- Approved PRD and glossary.
- Tenant/security model and threat model.
- Domain model and ERD.
- Design system foundations.
- Definition of Done and release process.
- Data classification and privacy inventory.

**Exit criteria**
- All unresolved scope decisions for the first release are recorded.
- Tenant boundaries and privileged operations are reviewed.
- No production data or real guest identity data is used in development.

### Phase 1 — Engineering foundation
**Outputs**
- Next.js TypeScript application.
- Arabic/English routing and RTL/LTR foundations.
- Design tokens, responsive shell, accessible components.
- Supabase environments (development/staging/production) and secrets discipline.
- Migration framework, CI, lint, typecheck, tests, preview deployment.
- Sentry and structured logging.

**Exit criteria**
- Reproducible local setup.
- CI blocks unsafe changes.
- Environment separation and migration rollback/recovery strategy documented.

### Phase 2 — Identity, tenancy, and authorization
**Outputs**
- Platform admin, tenant company, property, user, membership, department, role, permission models.
- Authentication and MFA/OTP flows.
- RLS policies and server authorization.
- Invitation, activation approval, suspension, and onboarding.
- Audit events for authentication and access changes.

**Exit criteria**
- Automated cross-tenant and cross-property denial tests pass.
- Privilege escalation and IDOR tests pass.
- No client-controlled tenant scope is trusted.

### Phase 3 — Property setup and room inventory
**Outputs**
- Property profile, branding, locale/currency/time zone/tax settings.
- Buildings, floors, room types, rooms, beds, amenities, rate plans.
- Room state and housekeeping/maintenance blocks.
- Inventory calendar and closure controls.

**Exit criteria**
- Room state transitions are audited.
- Inventory changes are permission-checked.
- Time-zone and date-boundary tests pass.

### Phase 4 — Booking engine and guest portal
**Outputs**
- Availability search and transactional temporary holds.
- Multi-room/multi-guest reservations.
- Rate calculation, seasonal pricing, offers, coupons, meal plans.
- Auto-confirmation, cancellation/modification policies.
- Walk-in and group booking foundations.
- Guest account/profile and stay history.
- Property booking pages and marketplace discovery.

**Exit criteria**
- Concurrency tests prove no overbooking for the supported inventory model.
- Hold expiry and retries are idempotent.
- Booking totals are reproducible and auditable.
- Guest access cannot reveal another tenant's reservations.

### Phase 5 — Front desk and stay operations
**Outputs**
- Arrival/departure board.
- Check-in/out, early/late controls, guest registration.
- Room moves and stay history.
- Folio, deposits, additional charges, payer records.
- Reception shift and cashier closeout.

**Exit criteria**
- All folio mutations are permissioned and audited.
- Check-out cannot silently discard open charges or service tasks.
- Manager overrides require reason and audit event.

### Phase 6 — Guest services and communications
**Outputs**
- QR/mobile web service request page.
- Department routing and staff task queues.
- Real-time request status.
- Guest messaging and attachments/voice.
- Complaint case management.
- Review collection and moderation.
- Email/SMS/WhatsApp provider adapters and templates.

**Exit criteria**
- Guests can only access their authorized stay/property context.
- Staff only see assigned/permitted tasks.
- Message and attachment access is scoped and audited.

### Phase 7 — Finance, procurement, inventory, and HR
**Outputs**
- Double-entry accounting foundation and chart of accounts.
- Cash drawers, bank accounts, payment methods, folio settlement.
- Expenses, suppliers, purchase orders, supplier invoices.
- Stock locations, stock movements, consumption, counts.
- Cost centers and property-level reporting.
- HR files, shifts, attendance, leave, payroll calculations.
- Approval workflows and fraud/anomaly signals.

**Exit criteria**
- Ledger balancing and reconciliation tests pass.
- Posted entries cannot be edited/deleted directly.
- Cash closeout variance is explainable.
- Payroll and HR permissions are isolated.

### Phase 8 — Group dashboards, analytics, and SaaS control plane
**Outputs**
- Consolidated group dashboard and property comparison.
- Occupancy, ADR, RevPAR, LOS, cancellations, no-shows, source analytics.
- Custom reports and exports.
- Platform admin tenant onboarding/approval.
- Subscription plans, four-month trial configuration, renewal/overdue states, revenue reporting.
- Feature entitlements and billing records; external billing provider selected later.

**Exit criteria**
- Group reporting respects property and user permissions.
- SaaS billing state transitions are tested.
- Subscription feature gates cannot be bypassed by client code.

### Phase 9 — Integrations and production readiness
**Outputs**
- OTA/channel-manager adapters as partner access allows.
- Google Calendar sync.
- Saudi tax/e-invoicing integration as validated.
- PDPL/privacy controls and legal review.
- Backup/PITR configuration and restore drills.
- Disaster recovery runbook, monitoring, alerting, incident response.
- Load, security, accessibility, and E2E testing.
- Production deployment and controlled pilot.

**Exit criteria**
- Restore drill completed and documented.
- Security test suite passes, including tenant isolation.
- Operational runbooks and support ownership are assigned.
- Pilot sign-off from the operating company.

## 6. MVP recommendation

The first usable pilot should prioritize:

1. Company/property hierarchy and secure staff access.
2. Property setup, rooms, room types, and inventory calendar.
3. Booking engine with temporary holds and overbooking protection.
4. Guest accounts, profiles, and reservation history.
5. Front desk, check-in/out, room moves, and folios.
6. Cash/card/transfer recording at the property, partial payments, and cashier closeout.
7. Basic housekeeping and service requests.
8. Core group/property dashboards and audit trail.

Finance, HR, procurement, OTA integrations, loyalty, advanced campaigns, and subscription monetization should be implemented in planned increments, not faked as complete in the MVP.

## 7. Quality and security gates

Every feature must include:
- Unit tests for business rules.
- Integration tests for database and authorization behavior.
- Playwright E2E tests for critical user journeys.
- Tenant-isolation tests.
- Permission/role matrix tests.
- Audit-log assertions for sensitive operations.
- Accessibility and responsive checks for key screens.
- Failure/retry/idempotency tests for asynchronous operations.

Critical adversarial cases:
- User changes tenant/property IDs in requests.
- Staff attempts to read another property's guest or folio.
- Guest guesses another reservation or attachment ID.
- Concurrent guests attempt to reserve the last room.
- A request is replayed or duplicated.
- A posted payment or journal entry is edited/deleted.
- Unauthorized employee approves their own sensitive action.
- Expired hold is confirmed after inventory has been reallocated.
- External channel sends duplicate or out-of-order events.

## 8. Delivery rules

- Work on a feature branch; do not push directly to `main`.
- One coherent task/PR at a time.
- Inspect repository state before changing files.
- Never claim a phase is complete without test/build evidence.
- Do not run production migrations without explicit approval and a reviewed migration plan.
- Use staging data and synthetic guest identities.
- Keep decisions and architecture changes documented.
- Prefer complete, reviewable patches over scattered partial edits.
- Update this plan when scope or technical decisions change.
