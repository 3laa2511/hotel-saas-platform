# Platform operational recovery — 2026-12-22

Status: Phase 0 repository inspection completed on 2026-12-22. The owner clarified that the live Supabase/Vercel environment exists under a separate account from the currently connected tools. Preserve the existing integration; direct dashboard/configuration verification requires access to that owner account.
Owner direction: platform-wide administration for multiple companies and independent hotels, distinct management, staff and guest portals, real operational data only. This supersedes the single-company product assumption for this recovery scope; public self-service tenant signup and commercial billing remain outside scope.

## Verified source findings
- Recovery branch HEAD: f8924aa546dcb9207d46b52ae67f2d9f59a69727; its parent is feat/mvp-foundation HEAD b7a03901b52569dc125f14460de09309e9156055.
- Repository default branch is docs/phase-0-blueprint-import and is older; it is not the implementation baseline.
- apps/web/src/server/identity.server.ts directly calls Supabase Auth and PostgREST over HTTP. This is the repository's existing backend integration, not evidence that Supabase is prohibited. The live project/account is owner-managed separately and was not directly inspected through this session.
- Current hotel_properties schema requires company_id; an independent hotel is not yet a first-class tenant.
- The recovery branch contains 119 numbered SQL foundation files, tests and GitHub Actions workflows. Their presence does not establish production or E2E acceptance.
- Eight open Draft PRs cover finance and procurement/inventory work; preserve their branches and review state.
- Repository push permission is available, but admin/maintain permission is not. The recovery branch was unprotected at audit time. Local build/tests could not be executed in this environment.
- apps/web/src/routes/platform-control.tsx uses hardcoded demo companies, properties, support requests and audit events; explicitly disclaims live provisioning.
- apps/web/src/routes/index.tsx uses staff preview identities and tasks for employee overview.
- agent.md describes a single operating company, conflicting with current owner direction.
- Existing routes include accommodation-setup, rooms, property-portfolio, procurement, inventory, maintenance and reports. Route existence is not proof of working integration.

## Acceptance gates (all pending)
1. Four distinct login entry points: platform owner, company/hotel management, staff, guest. Server-side audience and membership checks; deny cross-portal escalation.
2. Platform owner can create companies and independent hotels, assign management and navigate scoped operational workspaces. All actions persist and survive reload.
3. Property setup: buildings, floors, room types, individual/bulk units, prices and availability; duplicate prevention and property isolation.
4. Real reception, booking, guest, housekeeping, maintenance, procurement, inventory, HR and finance workflows. No preview identity selector or fixture-backed operational values in production.
5. Central incident inbox: guest complaints, reception reports, maintenance, escalation, assignment, priority, status and audit history; authorized platform-wide visibility with sensitive data minimization.
6. Company/property/global reporting from authoritative sources; daily/monthly/yearly filters and currency separation.
7. Arabic/English RTL/LTR navigation, responsive layouts, actionable empty/error states; no dead buttons.
8. E2E pilot journey using authorized test environment, including existing Aura hotel only when explicitly approved for data changes. Cross-company/property authorization tests, lint, typecheck, unit/integration tests and build.

## Execution constraints

- Preserve the existing Supabase Auth/PostgreSQL and Vercel projects. Do not create duplicates, rotate keys or replace integrations because connected tools do not expose the owner's separate account.
- Inspect existing code/config contracts and request dashboard access only when direct settings verification is necessary.
- No production data changes, migrations, deployments, or main-branch writes without explicit approval. Preserve records and use reviewable feature branches.
- Do not claim an acceptance gate passes without evidence.

First implementation slice: inspect authenticated workspace and provisioning contracts, replace platform-control demo data with authorized live data and clear unavailable states, link property setup, then verify portal boundaries.

