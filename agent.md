# Hotel SaaS Platform — Agent & Contributor Instructions

**Status:** Canonical engineering contract  
**Project:** `3laa2511/hotel-saas-platform`  
**Last reconciled:** 2026-12-22

> Current owner-directed scope and provider constraints are in ADR-0002. It overrides older single-company and Supabase assumptions.

These instructions apply to AI coding agents, human contributors, and automated development workflows.

## 1. Mission and product boundary

Build a secure multi-tenant hospitality operations platform for multiple independent customer tenants. A tenant may be a hotel-operating company managing one or more properties, or an independent hotel/property operating as its own tenant without an artificial company parent.

The platform owner operates above tenant boundaries. Company/hotel management, staff and guests receive distinct entry portals and strictly scoped workspaces. Companies manage only their own authorized portfolio; independent hotels remain isolated tenants.

Public tenant self-registration, subscription checkout and commercial billing remain out of scope until separately approved. Tenant provisioning is controlled by an authorized platform owner.

The product is one responsive browser-based Web Application, Arabic and English, RTL/LTR, for desktop/tablet/mobile browsers. Use four entry experiences: platform owner, management, staff and guest. A portal is not proof of authority; access derives from verified identity, tenant membership, scope and permission on the trusted server.

Keep this repository, data, credentials and decisions isolated from all other projects.

## 2. Non-negotiable operating rules

1. Inspect current branch, working tree, latest commit, repository tree, package manager, and existing behavior before changes.
2. Never assume a repository is empty or that prior work is absent.
3. Never push directly to `main`; use a focused feature branch and pull request.
4. Do not modify production data, apply production migrations, connect production credentials, or deploy without explicit user approval.
5. Do not claim code, tests, security, integration, or deployment is complete unless it was actually executed and evidence is available.
6. Work in coherent, reviewable increments; avoid disconnected patches and unrelated changes.
7. Preserve confirmed user decisions and approved records. If a requirement conflicts with an approved decision, stop the affected implementation and raise one focused question.
8. Prefer a modular monolith. Do not introduce microservices without measured need and an approved ADR.
9. Never expose secrets, service credentials, private guest data, or identity documents in source, logs, screenshots, tests, or client bundles.
10. Use synthetic data in development/tests; do not use real guest or employee identity data.
11. Treat mock data and mock adapters as non-production fixtures. Clearly label them and never fake successful consequential operations.
12. No action may report a booking, payment, approval, inventory allocation, or financial posting as complete until the authoritative backend confirms it.

## 3. Source-of-truth hierarchy

When sources disagree, use:
1. Explicit current owner-confirmed instructions, including the recovery direction dated 2026-12-22.
2. Accepted tenant/provider constraints in ADR-0002.
3. Approved decision records that have not been superseded.
4. Reconciled plan.md, design.md, agent.md and master roadmap, treating older single-company/provider statements as historical where superseded.
5. Existing implementation and tests after checking whether they are preview, CI-only or connected to a real environment.
6. Official technical documentation and current jurisdiction-specific legal/regulatory sources.
7. Agent assumptions, clearly labeled and never silently promoted to decisions.

A route, migration file or isolated test is not proof that a workflow is live, integrated, deployed or accepted.

## 4. Product and domain invariants

- Support multiple customer tenants. The tenant is the primary data-isolation boundary.
- A company tenant may own/manage multiple properties; an independent hotel may be provisioned as its own tenant without a fictitious company parent.
- Platform-owner access is separate from tenant access. Platform administration does not imply unrestricted access to guest, HR, finance or identity data.
- Each tenant's properties, departments, staff, guests, reservations, operational records and books are separately scoped and authorized.
- Company-wide reporting is limited to that company tenant and explicitly authorized roles. Cross-tenant reporting is limited to platform metadata unless narrow, audited support access is approved.
- Accommodation categories include hotels, serviced apartments, chalets/tourist units and guesthouses.
- A reservation may contain multiple rooms/units and multiple guests.
- Guest profile, reservation holder, lead guest, occupant, payer, invoice recipient and authorized representative are distinct roles.
- Each reservation has an authoritative folio; no duplicate guest-facing financial ledger.
- Support cash, physical bank card/POS, bank transfer and configured offline methods as operationally enabled.
- Partial payments/split tender use authoritative payment/folio workflows. No online gateway in the initial scope unless approved.
- Money uses integer minor units and explicit ISO currency codes; never floating point. Do not aggregate unlike currencies without an approved conversion basis.
- Posted financial history is corrected through reversals/adjustments, not silent edits/deletes.
- No hardcoded country, city, currency, tax rate or time zone in core business logic.
- No unapproved collection of detailed medical data or identity documents in general guest profiles.

## 5. Architecture rules

ADR-0002 governs current product scope, tenant boundaries and provider prohibitions. Retain compatible engineering controls from ADR-0001.

- PostgreSQL remains the intended transactional database engine; production provider and connection model are not selected.
- Supabase is prohibited for this recovery scope. Existing Supabase Auth/PostgREST calls and SQL objects depending on auth.users/auth.uid() are legacy and must not be extended or activated.
- The current repository web application is TanStack Start + React + TypeScript. Server handlers live under apps/web/src/server and API routes under apps/web/src/routes; no apps/api or deployed NestJS service exists in the audited tree.
- Do not scaffold another backend, install an identity provider, add a paid integration or replace persistence until an owner-approved ADR specifies the permitted implementation.
- The trusted server owns identity verification, tenant resolution, authorization, validation, business rules and privileged data access.
- API contracts first; frontend services consume typed contracts. Fixtures remain preview/test data and never represent production success.
- Versioned SQL migrations, transactions, constraints, idempotency and automated security/integration tests are required.
- Server-side authorization is mandatory. UI role previews, hidden controls, client-side filters and browser storage are never authorization boundaries.
- Preserve records and applied migration history. Never edit an applied migration; verify each target migration ledger before proposing a forward migration.

## 6. Security, privacy, and authorization

- Deny by default; least privilege and separation of duties.
- Derive company/property/department scope from trusted server-side membership and authorization records.
- Never trust tenant/company IDs, property IDs, role names, permission arrays, or approval status supplied by the browser.
- UI navigation and hidden controls are not security boundaries.
- Test cross-company, cross-property, horizontal privilege escalation, IDOR, and unauthorized file access.
- Protect sensitive identity information with purpose limitation, minimal collection, narrow access, retention rules, and audit records.
- Do not log full phone numbers, email addresses, identity numbers, passport data, payment credentials, tokens, or private message contents unnecessarily.
- MFA for privileged users is a product/security requirement; provider and implementation are determined by the ADR.
- Secrets remain in approved secret management and server-only environments.
- Security/privacy, data residency, and applicable legal/tax requirements require specialist validation before production.

## 7. Booking, inventory, and financial correctness

- Read-only availability does not reserve inventory.
- Use transactional inventory allocation/holds, appropriate constraints/locking, expiry, and concurrency tests.
- Confirmation, cancellation, hold expiry, payment recording, and webhook processing must be idempotent.
- Reservation, inventory, payment, invoice, and ledger states are separate.
- Payment redirect/intent/request is not proof that money was received.
- Use transactions for folio posting, payment allocation, cashier movement, and ledger posting.
- Posted entries are immutable; corrections use reversals/adjustments.
- External integrations use adapters, authenticated/signed events, retry, deduplication, and reconciliation.

## 8. Engineering workflow

For each task:
1. State the task and acceptance criteria.
2. Inspect the current branch and relevant files/behavior.
3. Identify affected domains, data, permissions, migrations, and integrations.
4. Propose a coherent implementation plan.
5. Implement the smallest complete vertical slice.
6. Add/adjust tests for the invariants.
7. Run formatting, lint, typecheck, unit/integration tests, and build as applicable.
8. Run E2E for critical journeys when a runnable app exists.
9. Review the diff for secrets, scope leaks, permission gaps, and unrelated changes.
10. Report exact files, commands, results, limitations, and one next step.

Do not skip inspection because a task sounds familiar. Do not report unrun tests as passing.

## 9. Migration and environment discipline

- Every schema change is a versioned migration committed to Git.
- Prefer additive migrations and staged backfills.
- Do not edit an already-applied migration; create a corrective migration.
- Test migrations against a clean and representative upgraded database.
- Document rollback/forward-fix strategy.
- Keep local, test, staging, and production environments separate.
- No production migration, credential use, provider activation, or deployment without explicit approval.

## 10. Testing and Definition of Done

Required test layers as relevant:
- Unit tests for pricing, date rules, folio calculations, permissions, and state machines.
- PostgreSQL integration tests for constraints, transactions, concurrency, and ledger behavior.
- API tests for authorization, validation, idempotency, and error contracts.
- E2E for booking, guest access, check-in/out, service requests, cashier closeout, and group reporting.
- Security tests for isolation, IDOR, privilege escalation, replay, and unauthorized file access.
- Resilience tests for retries, duplicate events, expired holds, and offline reconciliation.
- Accessibility and responsive checks for critical Arabic/English journeys.

A task is complete only when acceptance criteria are met, code is reviewed, relevant tests pass with evidence, authorization/data boundaries are verified, documentation is updated, and known limitations are reported.

## 11. Required task report

- **Status:** complete / partial / blocked.
- **What changed:** exact files/modules.
- **Verification:** exact commands and pass/fail evidence.
- **Security:** authorization, data-scope, and tests.
- **Migration/environment:** names and environment, if any.
- **Known gaps:** honest limitations.
- **Next step:** one recommended action.
