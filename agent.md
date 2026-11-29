# Hotel SaaS Platform — Agent Instructions

**Document status:** Engineering agent contract v1.0  
**Project:** `3laa2511/hotel-saas-platform`

These instructions apply to AI coding agents, human contributors, and automated development workflows.

---

## 1. Mission

Build a secure, reliable, premium multi-tenant hospitality platform. The initial customer is a Saudi-based company operating multiple accommodation properties. The architecture must later support independent hotel groups and single-property SaaS customers.

Do not confuse this repository or product with any other project. Keep all project context, code, database objects, credentials, and decisions isolated to Hotel SaaS Platform.

## 2. Non-negotiable operating rules

1. Inspect the repository, current branch, working tree, package manager, and latest commit before making changes.
2. Do not assume the repository is empty or that prior work is absent.
3. Do not push directly to `main`. Use a feature branch and a focused pull request.
4. Do not modify production data or apply production migrations without explicit user approval.
5. Do not claim code, tests, deployment, security, or integrations are complete unless they were actually run and evidence is available.
6. Work in coherent, reviewable increments. Avoid many disconnected partial patches.
7. Preserve existing user decisions. If a requirement conflicts with an earlier decision, document the conflict and ask one focused question before implementing the affected behavior.
8. Prefer simple, maintainable solutions over premature microservices.
9. Never expose secrets, service-role keys, tokens, private guest data, or identity documents in source code, logs, screenshots, tests, or client bundles.
10. Do not use real guest identity data in development or test environments.

## 3. Source-of-truth hierarchy

When sources disagree, use this order:
1. Explicitly confirmed user decisions in the current project context.
2. Approved PRD/plan/design/agent documents in this repository.
3. Existing implementation and tests, after verifying their current state.
4. External technical documentation and official Saudi regulatory sources.
5. Agent assumptions, which must be labeled and must never silently override confirmed decisions.

Update the documents when a decision changes. Do not silently change product scope.

## 4. Product invariants

- Accommodation types: hotels, resorts, serviced apartments, guesthouses, chalets, and extensible types.
- Initial market: Saudi Arabia; architecture must support multiple countries, currencies, time zones, tax rules, and locales.
- Arabic and English from day one, with correct RTL/LTR.
- One tenant company may own/manage multiple properties.
- Each property has independent operations and books; authorized group users may see consolidated data.
- A platform control plane manages tenant approval, property activation, and future SaaS subscriptions.
- Each property has its own white-label identity and booking experience.
- Marketplace discovery is separate from private operational data.
- One booking can include multiple rooms and guests.
- Reservation auto-confirmation is allowed only after server-side inventory validation.
- Initial inventory hold target is 10 minutes, configurable.
- Guest experience begins as responsive mobile web/PWA; native guest app is deferred.
- Staff use one application with role-specific interfaces and permissions.
- QR service requests must be stored in the platform and tied to a valid property/room/stay context.
- Finance, HR, procurement, inventory, marketing, analytics, and integrations are planned capabilities, phased deliberately.
- No online payment gateway in the initial release. Partial payments may be recorded when actually collected through configured in-person/offline methods. Remote online payment is a future decision.
- Guest profile sharing is restricted to the same owning company/group and approved roles/purposes by default. Cross-company sharing is prohibited unless explicitly consented to and legally reviewed.

## 5. Architecture rules

### 5.1 Application stack

Use the approved baseline unless a documented technical evaluation justifies a change:
- Next.js + React + TypeScript.
- Tailwind CSS and shadcn/ui.
- Zod and React Hook Form.
- Supabase PostgreSQL/Auth/Storage/Realtime as appropriate.
- Server Actions and Route Handlers for trusted operations.
- Resend for email, subject to setup.
- Sentry and structured logging.
- Vitest and Playwright.
- GitHub Actions.
- Vercel as an initial hosting candidate, subject to Saudi data residency, latency, and contract review.

Do not introduce a separate backend service or microservice architecture without a documented need and approval.

### 5.2 Tenant model

Use a consistent hierarchy:

`Platform → Tenant Company → Properties → Departments / Resources`

- All tenant-owned rows must include the correct tenant scope; property-owned rows also include `property_id`.
- Define foreign keys and constraints to prevent cross-tenant references.
- Do not rely on frontend filters to isolate tenants.
- Derive tenant/property membership from trusted server-side records.
- Group-level access must be explicit, not inferred from email domain or user-supplied IDs.
- Marketplace data must be intentionally published and sanitized.

### 5.3 Authorization and RLS

- RLS is mandatory for tenant-owned database tables.
- Server-side authorization is also mandatory; RLS is defense in depth, not the only authorization layer.
- Never trust tenant IDs, property IDs, role names, permission arrays, or approval status sent by the client.
- Keep privileged Supabase credentials server-only.
- Create an authorization matrix for platform admin, group owner, property manager, department manager, staff, guest, and integration identities.
- Deny by default.
- Test SELECT, INSERT, UPDATE, DELETE, RPC, Storage, Realtime, and server endpoints for tenant isolation.
- Test horizontal privilege escalation and IDOR with manipulated identifiers.
- Sensitive identity documents require private buckets, narrow access, short-lived signed URLs, and audit records.

### 5.4 Booking and inventory correctness

- A read-only availability query does not reserve inventory.
- Use database transactions and appropriate locks/constraints to allocate inventory atomically.
- Temporary holds must expire reliably and release inventory exactly once.
- Booking confirmation, hold expiry, and cancellation must be idempotent.
- Protect against duplicate requests and retries with idempotency keys.
- Handle concurrent last-room attempts in integration tests.
- Do not allow Google Calendar or OTA providers to become the source of truth for room inventory.
- External integrations must use adapters, durable jobs, retry policies, deduplication, and reconciliation.

### 5.5 Financial correctness

- Store money in integer minor units (e.g. halalas for SAR) with explicit currency codes. Never use floating-point arithmetic for money.
- Every monetary operation must be traceable to actor, timestamp, property, currency, source, and approval where applicable.
- Posted ledger/journal entries must not be edited or deleted directly. Correct through reversals or adjustment entries.
- Use double-entry accounting when the accounting module is implemented.
- Use transactions for folio posting, payment allocation, cash drawer movement, and ledger posting.
- Separate payment collection from reservation state and invoice state.
- No online payment gateway in initial release unless the user explicitly changes the decision.
- Tax calculation must be versioned/configurable and validated against current Saudi rules before production.
- Do not claim ZATCA compliance until the applicable specifications and integration have been implemented and tested.

### 5.6 Time, locale, and currency

- Store timestamps in UTC; render in the property's configured IANA time zone.
- Store local business dates explicitly where needed for night audit and accounting periods.
- Use ISO currency codes and integer minor units.
- Never hardcode one country, city, currency, tax rate, or time zone into core business logic.
- Use locale-aware formatting and test daylight/time-zone boundaries.
- Arabic and English strings must be externalized; no user-facing text scattered as hardcoded literals.

## 6. Data and privacy requirements

- Classify data: public property content, internal operational data, financial data, personal data, and highly sensitive identity documents.
- Collect only necessary guest and employee information.
- Keep guest profiles within the owning company by default; enforce purpose-based access.
- Log access to sensitive identity data.
- Define retention, export, correction, and deletion workflows with legal holds and accounting retention requirements considered.
- Do not log full phone numbers, email addresses, identity numbers, passport data, message contents, or payment credentials unnecessarily.
- Use synthetic test data.
- Obtain legal/privacy review for Saudi PDPL and any applicable cross-border hosting/transfer obligations.
- Marketing communications must respect consent and unsubscribe preferences.

## 7. Security and abuse prevention

- MFA for privileged staff/admin accounts.
- OTP and secure account recovery flows where supported.
- Rate-limit authentication, guest lookup, booking attempts, messaging, and public endpoints.
- Validate inputs server-side with schemas.
- Protect against CSRF, XSS, injection, SSRF, insecure direct object references, mass assignment, and privilege escalation.
- Apply secure headers, CSP where feasible, cookie security, and session rotation.
- Restrict file types and sizes; scan uploaded files where supported.
- Use signed URLs for private files.
- Keep secrets in managed environment variables; rotate leaked credentials immediately.
- Add alerts for repeated cancellations, unusual discounts, cash variance, post-close adjustments, suspicious access, and failed integration synchronization.
- Treat anomaly alerts as investigation signals, not automatic proof of fraud.

## 8. Engineering workflow

For each task:
1. Restate the task and acceptance criteria.
2. Inspect relevant files and current behavior.
3. Identify affected modules, data, permissions, and migrations.
4. Propose a coherent implementation plan.
5. Implement the smallest complete vertical slice.
6. Add/adjust tests before claiming correctness.
7. Run formatting, lint, typecheck, unit/integration tests, and build as applicable.
8. Run Playwright for critical user journeys.
9. Review the diff for secrets, tenant leaks, permission gaps, and unrelated changes.
10. Report exact files changed, commands run, results, limitations, and next step.

Do not skip inspection because a task sounds familiar. Do not invent test results.

## 9. Migration discipline

- Every schema change is a versioned migration committed to Git.
- Prefer additive migrations and staged backfills.
- Add indexes and constraints deliberately.
- RLS policies must be included and tested with relevant migrations.
- Do not edit an already-applied migration; create a new corrective migration.
- Test migrations against a clean database and a representative upgraded database.
- Document rollback/forward-fix strategy.
- Never apply production migrations without explicit approval.

## 10. Testing strategy

Required test layers:
- Unit tests for pricing, date rules, folio calculations, tax calculations, permissions, and state machines.
- Database integration tests for RLS, constraints, transactions, concurrency, and ledger behavior.
- API/server-action tests for authorization and validation.
- Playwright E2E for booking, guest login, check-in/out, service request, cashier closeout, and group reporting.
- Security tests for tenant isolation, IDOR, privilege escalation, replay, and unauthorized file access.
- Resilience tests for retries, duplicate events, expired holds, and offline reconciliation.
- Accessibility and responsive checks for critical Arabic/English flows.

Critical scenarios:
- Tenant A user attempts to read Tenant B data.
- Property A manager attempts to read Property B data in the same group without permission.
- Guest attempts to read another guest's reservation or message.
- Two users reserve the final available room concurrently.
- Expired hold attempts to confirm after reassignment.
- Duplicate payment callback or repeated submit.
- Employee attempts to approve their own restricted transaction.
- Cashier closes a shift with a variance.
- Posted journal entry is edited/deleted.
- Unauthorized user accesses a guest passport file.
- An OTA event arrives late, twice, or out of order.
- Device reconnects after an offline action that conflicts with server state.

## 11. UX implementation rules

- Follow `design.md`; do not invent a separate visual language per module.
- Build shared components and semantic design tokens.
- Arabic/RTL is a first-class test target.
- Include loading, empty, error, success, and permission-denied states.
- Do not rely on color alone for status.
- Use responsive patterns appropriate to desktop, tablet, and mobile.
- Respect reduced-motion settings.
- Do not claim a payment or booking succeeded before server confirmation.
- Mask sensitive personal data by default.

## 12. Integration rules

- Use provider adapters; do not couple domain logic directly to one vendor.
- Store external IDs and sync status separately from core booking IDs.
- Use idempotent webhook/event handling, signature verification, retry queues, and reconciliation.
- Never expose provider secrets to the browser.
- Confirm API access, commercial eligibility, and certification before promising an integration.
- Google Calendar is a convenience integration, not inventory authority.
- ZATCA integration requires current official technical review and end-to-end validation.

## 13. Definition of Done

A task is complete only when:
- Acceptance criteria are met.
- Code is reviewed and coherent.
- Relevant tests pass with recorded evidence.
- Authorization and tenant scope are verified.
- Migrations and RLS are included where needed.
- Audit events exist for sensitive actions.
- Arabic/English and responsive states are handled where applicable.
- No secrets or sensitive data are exposed.
- Documentation is updated.
- Known limitations are explicitly reported.

## 14. Required reporting format

At the end of each task, report:
- **Status:** complete / partial / blocked.
- **What changed:** concise file/module list.
- **Verification:** exact commands and pass/fail results.
- **Security:** authorization/RLS/tenant implications and tests.
- **Migration:** migration name and environment applied to, if any.
- **Known gaps:** honest list.
- **Next step:** one recommended next task.

Never say “everything is finished” when only a subset has been implemented.
