# ADR-0001 — Application & Backend Foundation

- **Status:** Accepted for non-production implementation; production provisioning/deployment remains separately gated.
- **Date:** 2026-11-30
- **Decision owners:** Product owner + engineering
- **Scope:** Pilot-property application foundation for one hotel-operating company and its property portfolio.

## 1. Context

The repository audit found a documentation-only branch at the audited HEAD. The application foundation must therefore be created deliberately, without assuming an existing backend or production environment.

The approved operating model is one hotel-operating company with multiple properties, a central Head Office, and one pilot property first. The product is one responsive browser-based Web Application with Arabic/English and RTL/LTR. PostgreSQL is the authoritative transactional source of truth. The initial architecture is a modular monolith.

The Lovable UI project already contains a substantial frontend shell and dashboard built with TanStack Start, React, and TypeScript. Preserve and review that implementation rather than replacing it with a different router/framework without evidence.

## 2. Accepted technology decisions

| Area | Accepted decision |
|---|---|
| Frontend framework | TanStack Start + React + TypeScript |
| Routing / data fetching | TanStack Router + TanStack Query |
| Frontend build | Vite through the TanStack Start/Nitro integration |
| UI system | Tailwind CSS v4 + shadcn/ui / Radix primitives |
| Package manager | Bun, retaining and validating the existing bun.lock |
| Frontend hosting | Vercel |
| Backend framework | NestJS + TypeScript on Node.js LTS |
| Backend architecture | Modular monolith with explicit domain modules and a strict trusted-server boundary |
| Backend hosting | Vercel Functions (NestJS deployment), subject to function-size, execution-duration, and runtime verification |
| API | Versioned REST API under /api/v1 with OpenAPI |
| Database platform | Supabase hosted PostgreSQL; this is the single transactional source of truth |
| Database migrations | Supabase CLI migrations, committed to the canonical repository and reviewed like application code |
| Database access | PostgreSQL driver/query layer from the trusted NestJS backend; use Supavisor-compatible pooling for serverless traffic and transaction-safe access patterns |
| Authentication | Supabase Auth for staff and guest identity/session lifecycle |
| Authorization | Application membership and permissions stored in our domain tables; enforced by NestJS on every sensitive operation |
| Database security | PostgreSQL RLS enabled on exposed application tables as defense in depth; policies and trusted context must be tested, not treated as a substitute for backend authorization |
| File storage | Supabase Storage with private buckets and backend-authorized access / short-lived signed URLs |
| Realtime | Supabase Realtime only for selected operational updates; do not make it the source of truth or stream sensitive data indiscriminately |
| Edge Functions | Optional for narrowly scoped edge-side tasks; not the primary business backend |
| Tests | Vitest for unit tests, Playwright for browser flows, and real PostgreSQL/Supabase-local integration tests |
| CI | GitHub Actions for install, lint, typecheck, tests, migration checks, and builds |
| Source control | GitHub repository 3laa2511/hotel-saas-platform; feature branches and reviewed PRs |

## 3. Supabase usage and security boundaries

Supabase is adopted as the managed backend platform, not merely as a database host. The project may use its PostgreSQL database, Auth, Storage, and selectively Realtime and Edge Functions.

- Supabase Auth authenticates identities; it does not decide the application's company/property/department permissions.
- Create application-owned profile, company membership, property membership, role, permission, and audit records. Never treat user-editable metadata as an authorization source.
- NestJS verifies the Supabase-issued identity token and derives company/property scope from trusted server-side membership records. The browser must never be trusted to choose its own effective role or authorization scope.
- Sensitive business operations go through NestJS. The browser must not receive a Supabase service-role/secret key or any database credential.
- Enable RLS on every table exposed through Supabase Data APIs. Policies must be least-privilege, deny-by-default, and tested against cross-company and cross-property access.
- Do not assume new public-schema tables are automatically exposed through the Data API. Explicitly manage schema exposure, SQL grants, and RLS together.
- Avoid broad service-role access as a shortcut around RLS. Any privileged server operation must be narrowly scoped, audited, and covered by authorization tests.
- Supabase Storage buckets are private by default for application documents; access is issued only after backend authorization.
- Realtime subscriptions must be scoped to the user's authorized property and the minimum event payload required by the UI.
- Keep production secrets, service credentials, and database URLs out of source control and browser bundles.

RLS implementation details—including how trusted company/property context is propagated into database transactions and which database role is used—must be proven in a dedicated security implementation task before any sensitive table is exposed. Do not claim RLS protection merely because RLS is toggled on.

## 4. Vercel deployment topology

Use separate Vercel projects/environments for the TanStack Start web application and the NestJS API so they can be built, tested, rolled back, and released independently.

- Web application: deploy TanStack Start through Nitro's Vercel-compatible target. The current Lovable Vite configuration comments indicate a Cloudflare Nitro default; the Vercel preset/configuration must be explicitly reviewed and tested before deployment.
- API: deploy NestJS as a Vercel Function. Vercel documents native NestJS support, but function size and execution limits apply.
- Configure preview, staging, and production environments separately. The initial work is local/development and preview only.
- Keep Supabase and Vercel regions close enough to avoid unnecessary database latency. The exact Supabase region and Vercel regions must be selected based on pilot-user latency, data residency/legal needs, backups, and cost before provisioning.
- Do not introduce long-running in-process workers or depend on persistent WebSocket servers in Vercel Functions. Use Supabase Realtime for supported client subscriptions; select a durable queue/job service only when a concrete workflow requires it.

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

1. **Preserve and validate the Lovable frontend.** Export/copy the reviewed UI source into the canonical repository on a dedicated feature branch; inspect routes, components, localization, responsiveness, dependencies, and license/security concerns. Do not blindly connect Lovable GitHub sync to the canonical repo.
2. **Create the monorepo/repository structure and quality baseline.** Keep web and API independently buildable, pin runtime/tool versions, commit lockfiles, and add lint/typecheck/test/build commands.
3. **Define shared contracts.** Establish API error envelope, pagination, date/time, money, idempotency, and OpenAPI conventions; create typed frontend service adapters that can switch from fixtures to API calls.
4. **Create a non-production Supabase local environment.** Add Supabase CLI config and initial migrations; validate schema with local PostgreSQL/Supabase and CI. Do not create or connect a production Supabase project yet.
5. **Build identity and tenancy foundation.** Supabase Auth integration, application profiles, company/property memberships, roles/permissions, server-side authorization, audit events, and adversarial cross-scope tests.
6. **Prove database security.** RLS/grants/schema exposure, trusted transaction context, and tests for unauthorized reads/writes before exposing business tables.
7. **Build the first vertical slice.** Company + pilot property + room inventory + reservation lifecycle + front desk, using real API/database data and browser tests.
8. **Add operations and finance in deliberate slices.** Housekeeping, maintenance, guest services, folios, cashiering, and accounting only after the foundational flows pass.
9. **Prepare Vercel preview deployment.** Configure non-production environment variables, deploy previews, and verify browser → API → database flows. Production release requires a separate explicit approval.

## 7. Explicitly deferred decisions

The following are not required to begin the local foundation and must not be guessed or provisioned prematurely:

- Exact Supabase region/plan and production project.
- Exact Vercel region/plan, custom domains, and production environment.
- External email/SMS provider and SMTP configuration.
- Durable queue/job provider, selected only when required by an implemented workflow.
- Error monitoring/observability vendor.
- Backup retention and disaster-recovery objectives beyond the selected Supabase plan's documented guarantees.
- Any online payment gateway or production payment integration.

## 8. Alternatives and rationale

- **Standalone PostgreSQL plus separately assembled Auth/Storage services:** rejected for the initial project because Supabase supplies a cohesive managed PostgreSQL-centered platform and reduces integration/operations overhead.
- **Direct browser access to all business tables:** rejected. It risks pushing business authorization and sensitive workflows into the client. Use NestJS as the trusted business boundary, with narrowly designed RLS as defense in depth.
- **TanStack Start replaced with a different React framework:** rejected for now because a meaningful Lovable implementation already exists and should be preserved unless testing identifies a concrete blocker.
- **Microservices:** rejected for the pilot due to distributed transaction and operational complexity without a demonstrated need.
- **A single Vercel deployment for web and API:** not selected; separate Vercel projects provide clearer ownership and independent release/rollback boundaries.

## 9. Acceptance checklist

- [x] Product owner accepts Supabase as the managed backend platform.
- [x] Product owner accepts Vercel as hosting platform.
- [x] Frontend stack selected based on the existing Lovable implementation.
- [x] Backend framework and modular-monolith direction selected.
- [x] Supabase Auth, Storage, selective Realtime, and RLS direction selected.
- [x] Versioned REST/OpenAPI direction selected.
- [ ] Local repository scaffold and lockfiles created and verified.
- [ ] Supabase local configuration and first migrations tested.
- [ ] Identity, tenancy, authorization, and RLS adversarial tests pass.
- [ ] Web and API builds pass in CI.
- [ ] Vercel preview deployment verified end-to-end.
- [ ] Production provisioning, secrets, migrations, and deployment separately approved.

Acceptance of this ADR authorizes non-production implementation only. It does not authorize creating or modifying production Supabase resources, using production credentials/data, merging to main, or deploying a production release.
