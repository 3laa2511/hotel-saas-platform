# ADR-0002 — Multi-tenant Platform and Existing Infrastructure

- **Status:** Accepted for multi-tenant scope and portal model; existing Supabase/Vercel integration is retained.
- **Date:** 2026-12-22
- **Decision owner:** Product owner
- **Scope:** Tenant model, four portal audiences, isolation and preservation of existing infrastructure.

## 1. Context

Earlier product records described a single hotel-operating company, while the identity record separately mentioned multiple SaaS customer companies. The owner-directed recovery scope resolves the conflict: the platform supports multiple independent customer tenants, including companies with property portfolios and hotels operating independently. Four distinct portal experiences are required: platform owner, management, staff and guest.

The current source tree contains PostgreSQL schema, server handlers and UI foundations. The identity/workspace API boundary already calls the owner's Supabase Auth and PostgREST endpoints. The application is deployed through the owner's Vercel project. Those services are managed in a separate account from the tools currently connected to this session; this is an access boundary, not a reason to replace the working integration.

## 2. Tenant and property model

The tenant is the primary data-isolation boundary.

Supported tenant types:
1. **Company tenant:** a hotel-operating company managing one or more hotels/accommodation properties.
2. **Independent-hotel tenant:** a standalone hotel/property operating directly as a tenant without a fictitious company parent.

Required relationships:
- Platform owner is outside customer-tenant membership and has platform-level administrative authority only.
- A company tenant may own/manage multiple property records.
- An independent-hotel tenant maps to its own property operating boundary.
- Each property has departments, employees, guest/reservation relationships, operational records and property-local financial books.
- Company managers see only their authorized portfolio and delegated functions.
- Property managers/staff are restricted to assigned properties/departments.
- Guests access only verified, explicitly linked guest/reservation/stay records.
- Cross-tenant reads and writes are denied by default.

Do not model an independent hotel by assigning a fake constant company, sharing another tenant company or relaxing a foreign key without integrity review. Design a canonical tenant root and non-destructive mapping plan before changing schema. Keep ownership explicit and constrain child records through database keys, transaction context and server authorization.

## 3. Portal model

Provide four distinct authenticated entry experiences within one responsive web application:

| Portal | Entry route | Audience | Default destination |
|---|---|---|---|
| Platform owner | /platform/login | Verified platform operators | Platform control plane |
| Management | /management/login | Company executives, company admins and hotel/property managers | Authorized company portfolio or assigned hotel |
| Staff | /staff/login | Invited/activated employees and permitted contractors | Assigned department/task workspace |
| Guest | /guest/login | Verified guests | Guest account and explicitly linked stays |

Portal routes are experience/audience boundaries, not proof of a role. A shared identity service may be used only after provider approval. The server validates audience, identity state, tenant membership, effective assignments, record relationship and operation permission. A user cannot gain access by changing a role selector, URL, query parameter, local storage value or client-supplied tenant/property ID.

Staff access remains invitation/provisioning based; no public staff self-signup. Guest account registration/linking follows an approved guest policy and never grants access to another guest's booking. Tenant creation is a controlled platform-owner action; public tenant self-registration is not enabled.

## 4. Platform-owner authority and support

Platform owner may:
- Create a company tenant or independent-hotel tenant.
- Assign an initial verified manager within the new tenant.
- Activate/deactivate a tenant/property and manage platform-level entitlements where separately approved.
- View platform metadata, system health and audit metadata.

Platform-owner status does not imply unrestricted access to guest profiles, identity documents, HR files, employee details, financial transactions or guest messages. Any support access into tenant business data must be separately requested/approved, limited to the minimum resource/action/time, revocable, reasoned and audited. Never create an unlogged impersonation or global bypass.

## 5. Provider and dependency constraints

- Retain the existing Supabase Auth and PostgreSQL integration configured by the owner. Its dashboard, secrets and project ownership are managed in a separate account from the tools currently connected to this session.
- Retain the existing Vercel project/deployment and its current project/environment configuration.
- Do not provision duplicate Supabase or Vercel projects, create a second database, rotate/replace credentials, change project references or migrate providers simply because direct dashboard access is unavailable in this session.
- Continue using current server-side environment configuration and typed API boundaries. Never expose service-role/secret keys or database credentials to browser code.
- Existing direct Supabase Auth and PostgREST calls in identity.server.ts are part of the current implementation. Preserve them unless a separately approved architecture decision requires a change.
- No claim is made that live Supabase project settings, Vercel environment variables, deployed migration ledger or backups were inspected during this audit. Direct verification of those settings requires access to the owner's account.
- Continue using versioned SQL migrations, transactions, constraints, idempotency and security tests. Preserve migration history and verify actual applied migrations before planning schema changes.

## 6. Data, finance and audit invariants

- PostgreSQL is the intended transactional source of truth; browser state, local storage and fixtures are never authoritative.
- Store money as integer minor units with explicit ISO currency codes. Do not use floating-point arithmetic.
- Do not aggregate unlike currencies without an explicit approved conversion rate, rate timestamp, source and reporting policy.
- Posted financial events and journals are immutable. Correct errors through linked reversals/adjustments, never silent updates or deletes.
- Use transactions, database constraints, idempotency keys and audit records for consequential provisioning, reservation, inventory, cashier, payment, refund and finance operations.
- Actor identity and tenant/property scope derive from the verified session and server-side grants, never request payload.
- Keep guest, employee, login identity, tenant membership, scoped role assignment and reservation-party relationships separate.
- Minimize sensitive data and mask it unless a specific permission and business purpose authorize access.

## 7. Migration and environment safety

- Preserve existing migration files and every existing environment's data.
- Determine which migrations are applied in each target database before planning forward migrations. Historical README claims are not a current migration ledger.
- Do not edit an applied migration. Use additive, versioned forward migrations after schema review and isolated integration tests.
- Do not connect to production, change production data, apply hosted migrations, provision provider resources or deploy without explicit owner approval.
- Test with synthetic data in a disposable PostgreSQL environment. Never use real guest or employee identity data in tests.

## 8. Consequences and blockers

Positive consequences:
- One coherent platform can serve chains and independent hotels without sharing tenant records.
- Portals give each audience a clear entry point while retaining one consistent authorization model.
- Provider selection is not silently inferred from imported architecture or legacy code.

Known blockers:
1. Direct inspection of the owner-managed Supabase/Vercel dashboards, environment variables, applied migration ledger and production data was not available through the currently connected account.
2. Existing hotel_properties.company_id is non-null and does not yet represent independent-hotel tenancy.
3. Platform-control and employee workspaces contain preview data in the inspected source; those specific screens still need verification against the deployed app.
4. Existing CI/schema tests and E2E acceptance were not complete at the time of the original Phase 0 inspection.

## 9. Acceptance tests required before live enablement

- A platform operator can provision a company tenant and an independent-hotel tenant without self-granting or granting platform privilege to a tenant user.
- A company manager sees only the company's assigned property portfolio.
- An independent hotel cannot see another hotel or company tenant.
- Property managers/staff cannot cross property/department assignments.
- Guests cannot enumerate or access unlinked guest/reservation records.
- Changing a portal URL, role selector, payload tenant ID or property ID cannot elevate access.
- Revocation, expiry, suspension and session termination affect protected operations.
- Platform support access is explicit, time-limited, least-privilege and audited.
- Money, journals, cashier, reservation and inventory invariants remain transactionally correct.
- Arabic/English RTL/LTR and desktop/tablet/mobile journeys pass E2E tests.

ADR-0002 does not authorize changing production infrastructure, applying migrations, changing the deployed project or enabling public tenant signup. Existing production services should remain intact.
