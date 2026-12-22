# Hotel SaaS Platform — Canonical Product & Delivery Plan

**Status:** Canonical working baseline aligned to approved product decisions and the master roadmap  
**Last reconciled:** 2026-12-22

> Recovery override: multi-tenant company/independent-hotel operation, four portals and the no-Supabase constraint are governed by ADR-0002. Older single-company assumptions are superseded where they conflict.  
**Repository:** `3laa2511/hotel-saas-platform`

> This document supersedes conflicting assumptions in the imported blueprint. Approved decision records and the master roadmap remain authoritative for detailed domain requirements. Architecture choices marked **TBD** are not silently approved by this document.

## 1. Product purpose and operating model

Build one hospitality operations platform for multiple independent customer tenants. A tenant is either:
- A hotel-operating company managing one or more hotels/accommodation properties; or
- An independent hotel/property operating as its own tenant.

The platform owner provisions and governs tenants. Each company manages its authorized portfolio and central departments. An independent hotel receives property-level operational capability without a fictitious company parent. Platform metadata, company data and property operations remain separated through explicit server-side scope.

Public self-service tenant signup, subscription checkout, pricing tiers and commercial billing are not part of this recovery scope. Tenant creation is an authorized platform-owner action. Supported accommodation categories include hotels, serviced/hotel apartments, tourist units such as chalets and guesthouses.

## 2. Product surface and experience

- One responsive browser-based Web Application for platform owner, company/hotel management, staff and guest journeys.
- Four distinct entry points: /platform/login, /management/login, /staff/login and /guest/login. Shared identity infrastructure may be used only after approval; audience checks and post-login routing are server-controlled.
- Desktop, tablet and mobile browser support; no separate native Android/iOS application.
- Arabic and English from day one, including correct RTL/LTR behavior.
- Role-, tenant-, company-, property- and department-aware workspaces. UI visibility is not authorization.
- Guest self-service is delivered through responsive web/portal/QR flows.
- Premium, calm guest experience; efficient, clear operational workspaces.

## 3. Commercial and platform administration

- Internal Platform Super Admin controls tenant provisioning, tenant/property activation, modules and audited exceptions.
- Platform owner can provision company tenants and independent-hotel tenants, assign their initial verified managers, and inspect platform-level metadata.
- No public tenant self-registration, subscription checkout, paid plan selection or automated billing in this scope.
- No automatic lockout, suspension or service restriction based on invented pricing or quotas.
- Platform provisioning does not imply a support path into guest, HR, finance or identity records. Exceptional tenant-data access needs a separate narrow, temporary, approved and audited workflow.
- Temporary/permanent entitlement overrides require authorization, scope, reason, effective dates and audit history.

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

- Public self-service tenant onboarding, public marketplace discovery, subscription checkout, automated billing and commercial service lockout.
- Paid integrations, paid gateways or new hosted dependencies not explicitly approved by the owner.
- Online payment gateway and remote online settlement. Record partial payments only when actually collected through configured in-person/offline methods.
- OTA/channel manager/GDS integrations.
- Native mobile applications.
- AI approval or autonomous consequential actions for payments, payroll, legal, HR or safety.
- Collection of unnecessary guest medical data.
- Live CCTV viewing, facial recognition, continuous guest/staff tracking or default call recording.
- Remote control of building OT, electrical, generator, fire, lift or other safety systems.
- Legal, tax, security or regulatory compliance claims without current specialist validation.

The tenant model is not deferred: multiple company and independent-hotel tenants are in scope. Only public self-service tenant signup and monetization are deferred.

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

- Modular monolith first; do not introduce microservices without measured evidence and an approved decision.
- PostgreSQL remains the intended authoritative relational database engine. Production provider, hosting and connection model are unselected.
- Supabase is prohibited for this recovery scope. Existing Supabase Auth, PostgREST and auth.users/auth.uid() dependencies are legacy and must not be extended or activated.
- Current repository implementation is TanStack Start + React + TypeScript; trusted server handlers are inside apps/web. No separate NestJS apps/api service exists in the audited tree.
- No alternative identity provider, paid database service or new backend package is approved yet. Resolve this through ADR-0002 before implementing real login, sessions or tenant writes.
- Trusted backend owns identity verification, tenant resolution, authorization, business rules, validation and database access.
- API contract first; frontend uses typed services and clearly marked mock adapters only until real integration is approved.
- SQL migrations, constraints, transactions, idempotency and automated database/security tests are version-controlled.
- Server-side authorization is mandatory; browser role previews and hidden controls are UX only.
- Preserve records and migration history. Do not edit applied migrations or run production migrations without explicit approval.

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

## 10. Repository reality — recovery audit 2026-12-22

The inspected recovery branch fix/platform-operational-recovery points to f8924aa546dcb9207d46b52ae67f2d9f59a69727, whose parent is the inspected feat/mvp-foundation head b7a03901b52569dc125f14460de09309e9156055. The repository default branch docs/phase-0-blueprint-import is older and must not be treated as the current implementation baseline.

The repository is not documentation-only. The recovery branch contains:
- A TanStack Start / React / TypeScript web application in apps/web.
- Server-side route handlers and server modules under apps/web/src/routes and apps/web/src/server.
- 119 numbered SQL foundation files under database/foundation, plus database tests and GitHub Actions workflows.
- Existing reservation, front-desk, rooms, housekeeping, maintenance, guest services, workforce, procurement, inventory and financial modules/routes at different maturity levels.

Repository presence is not production acceptance. Platform-control and employee overview still use preview data. Identity/workspace handlers directly call Supabase Auth/PostgREST over HTTP, although Supabase is prohibited. The schema requires a company parent for hotel_properties, so first-class independent-hotel tenancy is not established. Live database state, migration application, deployments, CI execution and full E2E behavior were not verified.

See docs/audits/platform-operational-recovery-phase-0.md and docs/planning/platform-recovery-tracker.md for evidence and blockers.

## 11. Source-of-truth hierarchy

1. Explicitly confirmed user decisions and approved decision records.
2. This reconciled plan and the approved master roadmap.
3. Architecture Decision Records for technical choices within their stated status.
4. Existing implementation and tests after current inspection.
5. External official technical/legal sources.
6. Agent assumptions, always labeled and never silently promoted to decisions.

Detailed capability requirements remain in `docs/decisions/`; this plan sets product scope and delivery order.
