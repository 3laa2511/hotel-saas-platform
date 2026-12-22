# Platform operational recovery — Phase 0 repository audit

- **Audit date:** 2026-12-22
- **Repository:** 3laa2511/hotel-saas-platform
- **Audited branch:** fix/platform-operational-recovery
- **Audited HEAD:** f8924aa546dcb9207d46b52ae67f2d9f59a69727
- **Parent/base snapshot:** b7a03901b52569dc125f14460de09309e9156055 on feat/mvp-foundation
- **Purpose:** Establish repository reality before operational recovery. This is not production or security certification.

## 1. Executive result

Phase 0 repository inspection is complete. The repository contains a substantial web application, server-side handlers, 119 numbered SQL foundation files, database test scripts and GitHub Actions workflows. It is not documentation-only.

The repository uses Supabase Auth/PostgREST as its existing identity and database integration and has an existing Vercel deployment. The owner clarified that the working projects are managed under a separate account from the tools currently connected to this session. Preserve the integration; direct inspection of service dashboards, secrets and live migration ledger was not available here.

A separate data-model gap remains: the current schema requires every property to reference a company, so an independent hotel is not represented as a first-class tenant. No production database was accessed and no migration was applied during this audit.

## 2. Branch and repository state

| Check | Verified observation |
|---|---|
| Repository visibility | Public repository |
| Default branch | docs/phase-0-blueprint-import |
| Default branch head | 0a80d1ce6c62ac9c1eb8dad6ed999a1f4dc05fef, dated 2026-12-06 |
| Recovery branch | fix/platform-operational-recovery exists |
| Recovery HEAD | f8924aa546dcb9207d46b52ae67f2d9f59a69727, dated 2026-12-22 |
| Base branch | feat/mvp-foundation at parent b7a03901b52569dc125f14460de09309e9156055 |
| Recovery branch protection | Not enabled at audit time |
| Connected GitHub permissions | pull=true, push=true, admin=false, maintain=false |
| Local checkout | A local clone/build was not available in this execution environment |

Do not use the default branch as the implementation baseline. Do not force-push or update main.

## 3. Existing application and stack

- Web app: apps/web, TanStack Start, React and TypeScript.
- Routing/data: TanStack Router and TanStack Query.
- UI: Tailwind CSS v4, existing shadcn/ui and Radix components.
- Package manager: Bun; apps/web/bun.lock is present.
- App scripts include lint, typecheck, test, build and check.
- API handlers are TanStack Start route handlers under apps/web/src/routes; server modules live under apps/web/src/server.
- No separate apps/api or NestJS service was found in the audited tree.
- GitHub workflows include database-foundation and web-quality workflows.

Route/module presence does not prove an integrated or production-ready workflow. Trace each feature from UI to server handler to database function/table and verify its permission scope.

## 4. Authentication, portals and tenancy

### 4.1 Existing Supabase integration — external account not directly inspected

apps/web/src/server/identity.server.ts:
- Reads HOTEL_SUPABASE_URL and HOTEL_SUPABASE_PUBLISHABLE_KEY.
- Validates that the origin is a .supabase.co host.
- Calls Supabase Auth endpoints such as /auth/v1/user.
- Calls Supabase PostgREST RPC endpoints under /rest/v1/rpc.

Route files api.auth.login.ts, api.auth.session.ts, api.auth.refresh.ts, api.auth.logout.ts and api.workspace.ts rely on that server boundary. This is a direct provider dependency even though no Supabase SDK is required in the web package manifest.

The owner clarified that this is the existing backend integration, with Supabase/Vercel managed under a separate account. These endpoints should not be removed or replaced just because dashboard access is unavailable here. The repository code shows the intended integration contract; it does not expose secret values or establish the current production migration state.

### 4.2 Preview identity is not authentication

- apps/web/src/services/session.ts exports previewUser = demoUser and says there is no sign-in in that build.
- workspace-provider.tsx describes previewRole as UI preview only.
- staff-work-preview-provider.tsx creates fixture tasks and maintains local activeEmployeeId.
- apps/web/src/routes/index.tsx exposes a Preview employee account selector and derives employee tasks from preview providers.
- Client-side role previews do not authorize API or database access.

### 4.3 Portal target

The recovery requirements call for four distinct entry portals:
- Platform owner: /platform/login
- Management: /management/login
- Staff: /staff/login
- Guest: /guest/login

These routes are product requirements, not verified existing login pages. A shared identity service may be selected later, but portal audience and tenant scope must be enforced server-side.

## 5. Platform administration and tenant model

- apps/web/src/routes/platform-control.tsx contained hardcoded demonstration company/property records, support requests, audit events and static metrics. The UI explicitly said it did not provision live entities.
- apps/web/src/lib/platform-directory.ts contains command schemas for platform list, company/hotel provisioning, manager grants/revocation, tenant status and platform experience.
- database/foundation/097_platform_directory.sql contains a server-side directory function, but the current call path from handleWorkspace uses the prohibited Supabase REST interface. Existing SQL is not a usable live integration under the current constraint.
- database/tests/platform_directory.sql tests unauthorized reads, self-assignment, duplicate provisioning, company/hotel creation, status and audit. This file was inspected but not run.
- database/foundation/001_tenant_identity.sql defines hotel_properties.company_id as NOT NULL. The current schema supports a company with child properties, not an independent-hotel tenant without a company parent.
- Preserve existing company/property schema and data; design a canonical tenant root and non-destructive mapping plan before migration.

## 6. Data, modules and integration maturity

The audited tree includes routes/domain files for reservations, front desk, room inventory/operations, housekeeping, maintenance, guest services, workforce/HR, procurement, inventory/stock, supplier management and financial workflows.

Database foundation files are numbered 001 through 119. The tree also contains SQL tests for tenant isolation, branch login, platform directory, reservations, operations, workforce, procurement and inventory.

Finance:
- database/foundation/118_operational_finance.sql and 119_finance_reports_treasury.sql are present in the inspected branch.
- Draft PR #11 is titled Implement live financial reporting foundation. Its description says migration 119 had not been applied to staging/production and no test/CI run was executed in that PR context.
- Do not interpret migration presence or a draft PR as financial acceptance.

Procurement/inventory:
- Draft PRs #4–#10 cover supplier, purchase-order, stock-master, goods-receipt and stock-movement/invoice-matching work.
- These PRs target feat/mvp-foundation; preserve their branches and do not merge/rebase them as part of this recovery documentation batch.

## 7. Open pull requests at audit time

Eight open Draft PRs were listed:
- #11 — financial reporting foundation.
- #10 — PI-07 stock movements and stocktaking.
- #9 — PI-05 inventory master.
- #8 — PI-06 goods receipt and supplier returns.
- #7 — PI-02 supplier master.
- #6 — PI-01 supplier intake isolation and audit.
- #5 — PI-04 quotations and purchase orders.
- #4 — PI-08 invoice matching.

All were Draft at inspection time. Refresh current status before integration decisions.

## 8. Quality and environment verification

- Local clone/build/test execution was not possible in this environment. No lint, typecheck, unit test, SQL test, build or browser E2E result is claimed.
- GitHub Actions workflow files exist, but a workflow file is not a successful run. No recovery-commit CI result was available while this audit was prepared.
- No production database was connected or queried. No production rows, migration ledgers or secrets were accessed.
- database/README.md contains historical Supabase project/migration claims, including a historical note that migrations 001–078 had been applied to a dedicated project. This was not revalidated and is not permission to reconnect. Treat as historical evidence only.
- No live URL, hosting deployment, domain, backup, restore or monitoring check was verified.

## 9. Priority blockers and next actions

| Priority | Blocker | Required evidence before closure |
|---|---|---|
| P1 | Owner-managed Supabase/Vercel dashboard settings are not directly visible in the connected account | Read-only owner-account access when live environment, secrets, migration ledger or deployment settings need inspection |
| P0 | No independent-hotel tenant root in current schema | Reviewed tenant ERD, non-destructive mapping, SQL integration and cross-tenant tests |
| P1 | Platform and employee pages contain preview behavior | Live typed service contracts; remove preview identities from live mode; show honest unavailable state until connected |
| P1 | Four distinct portals not verified as implemented | Route inventory, audience denial tests and portal E2E |
| P1 | Operational modules not verified end-to-end | UI/API/database traceability and role-scoped integration tests |
| P1 | Incident/central escalation inbox not found in verified implementation | Domain/API/UI acceptance and audit trail |
| P1 | Company portfolio reporting and mixed-currency policy | Tenant-authorized report contracts and explicit currency handling |
| P2 | Build/test/release evidence absent from this execution | Run web and database workflows on recovery branch and retain logs |

## 10. Phase 0 exit status

- Repository and branch reality: **inspected**.
- Existing product/technical contradictions: **documented**.
- Tenant and portal target: **recorded in ADR-0002**.
- Existing provider integration: **present in source; owner dashboard not directly inspected from this session**.
- Production database/deployment: **not verified and not accessed**.
- Operational acceptance: **not started**.

Phase 0 establishes the baseline only. It does not declare any end-user workflow production-ready.
