# Hotel SaaS Platform — Agent & Contributor Instructions

**Status:** Canonical engineering contract  
**Project:** `3laa2511/hotel-saas-platform`  
**Last reconciled:** 2026-11-30

These instructions apply to AI coding agents, human contributors, and automated development workflows.

## 1. Mission and product boundary

Build a secure hospitality operations platform for **one hotel-operating company and its portfolio**, with Head Office governance and property-level operations. Start with one pilot property, then expand across the company's portfolio.

This is not currently a public marketplace SaaS for unrelated hotel owners. Do not introduce public tenant signup, public subscription checkout, or unrelated-owner marketplace assumptions. Keep company/property boundaries explicit and extensible.

The product is one responsive browser-based Web Application, Arabic and English, RTL/LTR, for desktop/tablet/mobile browsers. Do not create separate native mobile apps unless a new decision explicitly authorizes them.

Keep this repository and its data, credentials, and decisions isolated from all other projects.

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
1. Explicit user-confirmed decisions and approved decision records in `docs/decisions/`.
2. The reconciled `plan.md`, `design.md`, `agent.md`, and approved master roadmap.
3. Approved Architecture Decision Records, respecting their status (proposed is not accepted).
4. Existing implementation and tests after verifying current state.
5. Official technical documentation and current jurisdiction-specific legal/regulatory sources.
6. Agent assumptions, clearly labeled and never silently promoted to decisions.

Detailed capability decisions in `docs/decisions/` remain the domain catalogue. The MVP plan determines delivery order, not the deletion of later capabilities.

## 4. Product and domain invariants

- One operating company, central Head Office, multiple properties, one pilot property first.
- Each property has operational boundaries and separate books; consolidated access is explicitly permissioned.
- Accommodation categories include hotels, serviced apartments, chalets/tourist units, and guesthouses.
- A reservation may contain multiple rooms/units and multiple guests.
- Guest profile, reservation holder, lead guest, occupant, payer, invoice recipient, and authorized representative are distinct roles.
- Each reservation has an authoritative folio; no duplicate guest-facing financial ledger.
- Support cash, physical bank card/POS, bank transfer, and configured offline methods as operationally enabled.
- Partial payments and split tender are permitted only through authoritative payment/folio workflows. No online gateway in the initial release.
- Split billing among multiple payers remains optional and requires explicit allocation/tax rules before implementation.
- Money uses integer minor units and explicit ISO currency codes; never floating point.
- Posted financial history is corrected through reversals/adjustments, not silent edits/deletes.
- No hardcoded country, city, currency, tax rate, or time zone in core business logic.
- No unapproved collection of detailed medical data or identity documents in general guest profiles.

## 5. Architecture rules

The architecture is governed by `docs/architecture/decisions/ADR-0001-application-and-backend-foundation.md`. Read it before selecting libraries, providers, or creating application infrastructure.

Confirmed direction:
- PostgreSQL is the source of truth.
- Modular monolith initially.
- Backend owns business rules, validation, authentication integration, authorization, and privileged data access.
- API contract first; frontend uses the same agreed contract and mock adapters until backend integration.
- Versioned SQL migrations, transactions, constraints, idempotency, and automated security/integration tests.
- Server-side authorization is mandatory. RLS is defense in depth only after context propagation and policies are designed and tested.
- Lovable is responsible for UI/design system and mock adapters; Codex/backend engineering is responsible for backend, data, security, migrations, CI, and tests. Avoid concurrent edits to shared files.

Technical providers and frameworks marked TBD in the ADR must remain unselected until the decision is accepted. Do not resurrect old Supabase Auth/Storage/Realtime or Vercel recommendations as approved architecture merely because they appear in imported documents.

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
