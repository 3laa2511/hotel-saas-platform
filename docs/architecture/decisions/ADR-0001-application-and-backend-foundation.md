# ADR-0001 — Application & Backend Foundation

- **Status:** Partially superseded by ADR-0002 (2026-12-22). Retain compatible frontend/modular-monolith/database-engine principles; Supabase, single-company scope and NestJS deployment assumptions are not current approvals.

> **Supersession notice:** ADR-0002 is authoritative for current multi-tenant scope and provider prohibitions. Supabase is not permitted. Supabase setup, Auth, Storage, Realtime, PostgREST and CLI instructions retained below are historical only and must not be executed.
- **Date:** 2026-11-30
- **Decision owners:** Product owner + engineering
- **Scope:** Multi-tenant hospitality platform for company tenants and independent-hotel tenants; provider implementation remains blocked.

## 1. Context

The repository now contains a substantial TanStack Start / React / TypeScript frontend, server-side route handlers within apps/web and versioned PostgreSQL foundation SQL. The older documentation-only audit in this ADR is stale; see the 2026-12-22 Phase 0 recovery audit.

The current product supports multiple customer tenants. A tenant may represent a company with multiple properties or an independent hotel/property. Four distinct portal entry experiences are required: platform owner, management, staff and guest.

PostgreSQL remains the intended relational database engine and the modular-monolith direction remains. Provider-specific choices in this ADR are superseded by ADR-0002. Supabase is prohibited. No alternative identity provider, production database hosting provider or separate backend service is currently approved.

## 2. Accepted technology decisions

| Area | Current direction |
|---|---|
| Frontend framework | Retain existing TanStack Start + React + TypeScript. |
| Routing / data fetching | Retain existing TanStack Router + TanStack Query. |
| Frontend build | Retain existing Vite/TanStack Start build until verified on the recovery branch. |
| UI system | Retain Tailwind CSS v4 and existing shadcn/ui / Radix components. |
| Package manager | Retain Bun and apps/web/bun.lock. |
| Backend location | Current server handlers are inside apps/web/src/server and API route files inside apps/web/src/routes; no separate apps/api/NestJS service exists in the audited tree. |
| Backend framework | Do not scaffold or migrate to NestJS as a presumed approved choice. Review and decouple the current server boundary first. |
| API | Preserve existing route contracts where compatible; define/version shared contracts before new cross-module work. |
| Database engine | PostgreSQL is the intended transactional engine. Production provider, hosting and connection model are TBD. |
| Authentication | TBD and blocked. Supabase Auth is prohibited. Do not add an identity SDK/service until an owner-approved ADR selects the permitted approach. |
| Authorization | Server-side RBAC, scoped assignments and policy conditions. Browser-selected roles and client IDs are not proof of authority. |
| Database security | Tenant isolation, constraints and least-privilege data access are mandatory. Select exact database policies/context propagation only after provider/server architecture is approved. |
| File storage | TBD. Supabase Storage is prohibited; do not add another provider or paid dependency without approval. |
| Realtime | TBD. No realtime provider is selected; persisted database state remains authoritative. |
| Tests | Retain Vitest and PostgreSQL CI tests. CI adapters/fixtures do not prove a real provider session or production behavior. |
| CI | Retain GitHub Actions workflows and verify actual runs for each recovery commit. |
| Source control | Use recovery/feature branches and reviewed pull requests. Never push directly to main. |

## 3. Supabase usage and security boundaries

## 3. Provider prohibitions and legacy compatibility

Supabase is explicitly prohibited by the current owner direction. This includes Supabase Auth, hosted Supabase PostgreSQL, PostgREST, Supabase Storage, Supabase Realtime, Supabase Edge Functions, Supabase CLI as an environment/deployment path and direct HTTP calls to Supabase endpoints.

The current code is not decoupled merely because it does not import a Supabase SDK. apps/web/src/server/identity.server.ts reads HOTEL_SUPABASE_URL and HOTEL_SUPABASE_PUBLISHABLE_KEY, validates a .supabase.co host and calls Supabase Auth and /rest/v1/rpc endpoints using fetch. SQL foundation files reference auth.users and auth.uid(). Treat these contracts as legacy and non-compliant for new work.

No replacement identity provider or production database provider is approved yet. Do not create a fake login, localStorage-based authorization, direct browser database access or replacement service/package without an accepted ADR. Until then, real authentication, tenant provisioning writes and sensitive operational API integration remain blocked; the UI must show an honest unavailable state.

Historical migrations and databases must be preserved. Determine which migrations were applied to each environment before designing forward migrations. Never rewrite an applied migration or run a production migration as part of this recovery batch.

## 4. Vercel deployment topology

## 4. Runtime and deployment status

The repository contains a TanStack Start application and its server handlers, but this audit did not verify a live hosting deployment or separate backend service. Treat deployment topology, regions, domains, environment variables, database access and background workers as unverified until evidenced.

Do not create a new hosting project, provision a provider, configure production secrets, connect a production database or deploy without explicit owner approval. Avoid introducing paid services. A locally passing build or GitHub workflow does not constitute production readiness.

## 5. Domain and engineering constraints

- Start with a modular monolith; do not introduce microservices without measured operational or team-ownership need.
- Company and property scope must be explicit in the domain model. Group-wide access is permissioned and audited.
- Business modules own their authoritative records. UI aggregation does not create duplicate sources of truth.
- Keep reservation, room, housekeeping, guest-service, payment, invoice, and ledger states distinct.
- Use database transactions, constraints, idempotency, and audit events for consequential workflows.
- Money is stored as integer minor units with an explicit ISO currency code; never use floating point.
- Posted financial records are corrected through reversals/adjustments, not silent mutation.
- API contracts and shared schemas are defined before frontend/backend parallel work. Lovable fixtures must implement the same contracts and remain visibly marked as sample data.
- Lovable owns UI, design system, responsive screens, accessibility, localization, and mock adapters. Backend engineering owns API/domain logic, database, migrations, authorization, RLS, tests, CI, and integration.
- No two contributors modify the same files concurrently.

## 6. First implementation sequence

## 6. Recovery implementation sequence

1. Reconcile scope and architecture using ADR-0002; preserve existing application code and approved data.
2. Complete the Phase 0 audit and maintain docs/planning/platform-recovery-tracker.md.
3. Design an owner-approved non-Supabase identity and PostgreSQL connection architecture. Until selected, do not activate real login/session/provisioning flows.
4. Design a canonical tenant root supporting company tenants and independent-hotel tenants. Map existing companies/properties without destructive conversion.
5. Implement four portal entry flows backed by verified audience, membership and scope checks.
6. Replace preview/demo data in platform management and staff workspaces with authorized repositories only after the identity/persistence boundary is approved.
7. Connect property setup, reservations, front desk, housekeeping, maintenance, guest services, workforce, procurement, inventory and finance incrementally, preserving each module source of truth.
8. Add cross-tenant/property permission tests, transaction/idempotency tests, RTL/LTR and responsive E2E coverage.
9. Verify migrations in a dedicated non-production environment and reconcile migration history before any hosted database change.
10. Complete operational acceptance, backup/restore, security and release gates before separate production approval.

## 7. Explicitly deferred decisions

## 7. Explicitly deferred / blocked decisions

- Identity provider, authentication protocol, session storage, token/cookie policy, MFA and recovery.
- PostgreSQL provider/hosting, secure connection path, pooling, migration runner and operational backups.
- Independent-hotel tenant schema and non-destructive mapping from the current company/property model.
- Email/SMS delivery provider and any paid service.
- File storage, realtime, queues and background-job providers.
- Hosting/deployment target, domains, production secrets and environment topology.
- Final permission catalogue, separation-of-duties policy and platform support-access workflow.

## 8. Alternatives and rationale

## 8. Alternatives and rationale

The previous Supabase-centered and NestJS/Vercel topology in this ADR is superseded and must not be implemented. The recovery constraint is to retain the existing web application, avoid Supabase and paid dependencies, and select no replacement vendor by assumption. PostgreSQL remains the database-engine target, but deployment and identity integration require a separate owner-approved decision.

The absence of an approved provider is not permission to simulate consequential operations in the browser.

## 9. Acceptance checklist

## 9. Acceptance checklist

- [x] Current owner direction supports company tenants and independent-hotel tenants.
- [x] Four portal audiences are defined at product level.
- [x] Supabase is prohibited for this recovery scope.
- [x] Existing frontend/framework baseline is retained pending verification.
- [ ] Non-Supabase identity and session architecture accepted by owner.
- [ ] PostgreSQL provider/hosting and secure server connection architecture accepted.
- [ ] Tenant root and independent-hotel migration plan reviewed against existing records.
- [ ] API authorization and cross-tenant isolation verified with authenticated integration tests.
- [ ] Build, lint, typecheck, unit, SQL integration and portal E2E checks pass.
- [ ] Staging acceptance, backup/restore and release approval completed.

This ADR does not authorize production resources, production data changes, main-branch writes or deployment.

