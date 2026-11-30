# Hotel SaaS Platform — Canonical Product & Delivery Plan

**Status:** Canonical working baseline aligned to approved product decisions and the master roadmap  
**Last reconciled:** 2026-11-30  
**Repository:** `3laa2511/hotel-saas-platform`

> This document supersedes conflicting assumptions in the imported blueprint. Approved decision records and the master roadmap remain authoritative for detailed domain requirements. Architecture choices marked **TBD** are not silently approved by this document.

## 1. Product purpose and operating model

Build one integrated hospitality operations platform for **one hotel-operating company** managing its own portfolio of hotels and accommodation properties. Head Office governs the portfolio; property teams operate within explicitly assigned scopes. The first rollout activates one pilot property, then expands to the company's other properties.

This is not currently a public marketplace SaaS for unrelated hotel owners. Do not design onboarding, pricing, subscription checkout, tenant self-service, or operational workflows around unrelated customer companies. Preserve a clean company/property data boundary and extensibility without allowing future multi-customer assumptions to complicate the pilot.

Supported property categories include hotels, serviced/hotel apartments, tourist accommodation units such as chalets, and guesthouses. Category-specific workflows may vary.

## 2. Product surface and experience

- One responsive browser-based Web Application for Head Office, property management, staff, and guest-facing journeys.
- Desktop, tablet, and mobile browser support; no separate native Android/iOS application.
- Arabic and English from day one, including correct RTL/LTR behavior.
- Role-, company-, property-, and department-aware workspaces. UI visibility is not authorization.
- Guest self-service is delivered through responsive web/portal/QR flows.
- Premium, calm guest experience; efficient, clear operational workspaces.

## 3. Commercial and platform administration

- Internal Platform Super Admin controls provisioning, company/property activation, modules, entitlements, and audited exceptions.
- The previously agreed 14-day trial (starting at first property activation) plus 7-day grace remain default evaluation settings.
- This is a single-client rollout; commercial pricing, billing schedule, and monetization are not decided.
- No automated billing, paid conversion, lockout, suspension, or service restriction until a separate commercial/enforcement decision is approved.
- Super Admin must be able to provision required properties, rooms/units, users, and modules during implementation and rollout without provisional commercial limits blocking operations.
- Temporary/permanent entitlement overrides require authorization, scope, reason, effective dates, and audit history.

## 4. MVP boundary

Deliver a complete, tested vertical slice for the pilot property, including:

1. Company, pilot property, departments, users, memberships, roles, permissions, and audit foundations.
2. Property setup, buildings/floors/room types/rooms or accommodation units, and room/unit states.
3. Reservations, availability, walk-ins, room assignment, and core reservation lifecycle.
4. Front desk: arrivals, check-in, in-stay operations, room moves, and check-out.
5. Guest folio and cashiering: itemized charges, cash/physical POS/bank transfer and configured offline methods, split tender, partial payments when actually collected, third-party payer records, cashier shifts and reconciliation.
6. Housekeeping, maintenance, and room-readiness workflows.
7. Guest service requests and basic guest web/QR access.
8. Basic operational dashboards and auditable reporting.

The MVP is a complete vertical slice, not a collection of attractive screens. A booking or payment is not complete until the trusted backend and database confirm it.

## 5. Explicitly deferred or excluded unless separately approved

- Public marketplace for unrelated properties/owners and public multi-customer SaaS onboarding.
- Public pricing tiers, subscription checkout, automatic billing, and automated service lockout.
- Online payment gateway and remote online settlement. Record partial payments only when actually collected through configured in-person/offline methods.
- OTA/channel manager/GDS integrations.
- Native mobile applications.
- AI approval or autonomous consequential actions for payments, payroll, legal, HR, or safety.
- Collection of unnecessary guest medical data.
- Live CCTV viewing, facial recognition, continuous guest/staff tracking, or default call recording.
- Remote control of building OT, electrical, generator, fire, lift, or other safety systems.
- Legal, tax, security, or regulatory compliance claims without current specialist validation.

The full approved capability catalogue remains in `docs/decisions/` and the master roadmap; MVP exclusion does not delete the long-term product vision.

## 6. Core domain and financial invariants

- Company is the operating customer; properties are operational boundaries; group-wide access is explicit.
- Property books and operations remain separately scoped; authorized Head Office users may receive consolidated views.
- A reservation may contain multiple rooms/units and multiple guests.
- Guest profile, reservation holder, lead guest, occupant, payer, invoice recipient, and authorized representative are distinct contextual roles.
- Each reservation has an authoritative folio for accommodation, services, F&B, fees, taxes, discounts, adjustments, payments, and balance.
- Multiple tenders and partial settlement are supported where permitted. Split billing among multiple payers is optional and must follow separately defined allocation/tax rules.
- The guest, payer, invoice recipient, and person submitting payment may differ; access is scoped and audited.
- Store money as integer minor units with explicit ISO currency; never use floating-point arithmetic for monetary values.
- Posted financial records are not silently edited/deleted; corrections use reversals/adjustments.
- Reservation, inventory, payment, and ledger states remain distinct.
- Use transactions and idempotency for consequential operations. No optimistic UI may represent an unconfirmed booking/payment as final.

## 7. Architecture direction

- Modular monolith first; no microservices without measured evidence and an approved decision.
- PostgreSQL is the authoritative transactional source of truth.
- Trusted backend owns authentication integration, authorization, business rules, validation, and database access.
- API contract first; frontend builds against the agreed versioned contract and mock adapters until integration.
- SQL migrations, constraints, transactions, and automated database/security tests are version-controlled.
- Defense in depth: server-side authorization is mandatory; RLS may be used as an additional database boundary after its context and threat model are finalized.
- Lovable owns UI/design-system implementation and mock adapters; Codex/backend engineering owns backend, data, authorization, migrations, CI, and tests. No overlapping file ownership.
- No production schema changes, credentials, integration activation, deployment, or live property operation without separate explicit approval.

The exact frontend framework/runtime, backend runtime, database library, authentication provider, RLS implementation, object storage, background-job provider, hosting, and deployment topology are governed by the Architecture Decision Record. Do not infer those choices from old imported recommendations.

## 8. Delivery sequence

1. Reconcile source documents and architecture decisions.
2. Confirm repository structure, stack, API contract, environments, CI, and local reproducibility.
3. Build the application foundation and design-system shell.
4. Implement company/property/users/roles/permissions as the first vertical slice.
5. Configure pilot property and accommodation inventory.
6. Implement reservations and front desk lifecycle.
7. Implement folio, offline/manual payments, cashiering, and reconciliation.
8. Integrate housekeeping, maintenance, guest services, and operational reporting.
9. Expand by approved module priority from the decision catalogue.
10. Complete security, privacy, legal/tax, backup/restore, performance, support, and pilot acceptance gates before production approval.

Each stage has acceptance criteria and evidence. This is a dependency sequence, not a schedule promise.

## 9. Definition of Done

A vertical slice is complete only when:
- Acceptance criteria and user journey are met.
- UI is responsive and Arabic/English RTL/LTR reviewed.
- Backend validation and authorization are enforced server-side.
- Database constraints and transactions preserve invariants.
- Cross-company/property/role isolation is tested where applicable.
- Sensitive actions have audit records.
- Unit, integration, security, and relevant E2E tests pass with evidence.
- Loading, empty, error, pending, success, and permission-denied states are implemented.
- No secrets or sensitive personal data are exposed.
- Integrated behavior is reviewed; documentation and known gaps are updated.
- No unrun test or unverified feature is reported as passing/complete.

## 10. Repository reality at the last audit

The remote `feat/mvp-foundation` branch audit found a documentation-only repository at the audited commit: Markdown files, with no application source, package manifests, migrations/schema, backend/API, auth implementation, tests, CI workflow, or build configuration. No application build/test could therefore be run. The audit did not inspect a local working tree or local environment.

See `docs/audits/implementation-repository-reality-audit.md`. Re-run the repository audit before scaffolding in case the branch has changed.

## 11. Source-of-truth hierarchy

1. Explicitly confirmed user decisions and approved decision records.
2. This reconciled plan and the approved master roadmap.
3. Architecture Decision Records for technical choices within their stated status.
4. Existing implementation and tests after current inspection.
5. External official technical/legal sources.
6. Agent assumptions, always labeled and never silently promoted to decisions.

Detailed capability requirements remain in `docs/decisions/`; this plan sets product scope and delivery order.
