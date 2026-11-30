# Parallel Work Order 001 — Repository Audit & Frontend Shell

**Project:** Hotel SaaS Platform  
**Canonical repository:** `3laa2511/hotel-saas-platform`  
**Implementation branch:** `feat/mvp-foundation`  
**Planning branch:** `docs/phase-0-blueprint-import` (read-only for implementation)  
**Status:** Started  
**Workstreams:** Lovable frontend shell + Codex repository/backend audit

## 1. Objective

Start implementation with two parallel, bounded workstreams:
- Lovable builds the responsive frontend shell and first property operations dashboard using isolated demo fixtures only.
- Codex audits the canonical repository and prepares the backend foundation implementation plan, identifying the smallest safe first vertical slice.

The canonical GitHub repository remains the integration source of truth. Do not create competing production backends or deploy from Lovable.

## 2. Lovable workstream

**Lovable project:** `3eb3185f-1215-4df5-8671-388c206260d8`  
**Editor:** https://lovable.dev/projects/3eb3185f-1215-4df5-8671-388c206260d8  
**Preview (build availability depends on completion):** https://id-preview--3eb3185f-1215-4df5-8671-388c206260d8.lovable.app

### Deliverables
- Shared responsive app shell.
- Arabic-first RTL and English LTR switch.
- Premium hospitality visual direction from `design.md`, reconciled with approved product scope.
- Property context, search, notifications, language/theme controls, profile menu.
- Property Operations Dashboard with clearly labelled sample data.
- Navigation placeholders for Overview, Reservations, Front Desk, Rooms, Housekeeping, Maintenance, Guest Services, Folios & Cashiering, Reports, Property Settings.
- Developer-only role preview; no real auth or authorization.
- Reusable components and isolated mock/fixtures adapter.
- Responsive desktop/tablet/mobile behavior and accessible UI states.

### Strict exclusions
- No Supabase/Lovable Cloud database, Auth, Storage, Realtime, Edge Functions, server functions, SQL, migrations, RLS, API endpoints, secrets, or provider connections.
- No production data or credentials.
- No fake successful reservation, payment, folio, payroll, or accounting actions.
- No deployment or publishing.
- No marketplace, unrelated hotel-owner tenancy, public subscription plans, or subscription checkout.
- No native mobile applications.

### Integration handoff
When the Lovable shell is ready:
1. Export/read the generated source files and enumerate the complete file tree.
2. Review dependencies and build configuration before copying.
3. Transfer the reviewed frontend source into the canonical repository on `feat/mvp-foundation`, preserving the existing planning documents and avoiding overwrite of backend-owned files.
4. Record source commit, file manifest, dependency changes, and build/test evidence.
5. Do not connect Lovable Git sync to a separate production repository or allow it to overwrite the canonical repository.

## 3. Codex workstream — repository reality audit

**Task:** Audit-only first pass; do not edit or commit code during this audit.

Inspect the canonical repository at branch `feat/mvp-foundation` and report:
1. Current branch, HEAD SHA, working-tree status, and tracked/untracked files.
2. Complete source tree and existing application entry points.
3. Existing frontend/backend framework, package manager, scripts, dependencies, and lockfiles.
4. Existing database access, schema/migrations, Supabase usage, Auth, Storage, Realtime, and environment variables (never print secret values).
5. Existing API routes, server actions, domain logic, data models, authorization, RLS, and audit logging.
6. Existing CI workflows, lint/typecheck/test/build status, test coverage, and known failures.
7. Security risks, hardcoded assumptions, dead code, duplicated business logic, and blueprint conflicts.
8. Whether the imported `plan.md`, `design.md`, and `agent.md` match the latest approved roadmap and decisions.
9. The smallest safe backend foundation and recommended first vertical slice.
10. A proposed target folder structure and API contract boundary for Lovable integration.

### Codex output
Create an audit report at:
`docs/audits/implementation-repository-reality-audit.md`

The report must include:
- Executive summary and verified HEAD SHA.
- Evidence-backed inventory (file paths and line references where possible).
- Current build/test commands and actual results.
- Findings classified as blocker/high/medium/low.
- Existing components to preserve versus replace.
- Architecture recommendation and unresolved decisions.
- Explicit next-step implementation plan.

### Codex safety boundaries
- Do not edit application code in this audit pass.
- Do not change package dependencies or lockfiles.
- Do not create or apply database migrations.
- Do not connect to or modify Supabase production.
- Do not provision infrastructure, create secrets, or change environment settings.
- Do not deploy, publish, or push to `main`.
- Do not overwrite the approved planning documents.
- If a real production credential is found, report its location/type without printing its value; do not rotate or revoke it without approval.

After the audit is reviewed, Codex receives a separate implementation task for the approved backend foundation.

## 4. Integration protocol

- Lovable owns frontend UI and presentation components.
- Codex owns backend, database, domain logic, authorization, security, and automated tests.
- API contracts are reviewed and versioned before UI integration.
- No two agents edit the same files concurrently.
- Use separate feature branches/working directories where practical.
- Merge only reviewed changes into `feat/mvp-foundation`.
- Keep `main` untouched.
- A preview is not proof of production readiness.
- A successful scaffold is not proof that a feature works end-to-end.

## 5. Acceptance gates

### Frontend shell
- Arabic RTL and English LTR both render correctly.
- Desktop/tablet/mobile layouts are reviewed.
- Demo data is visibly labelled and isolated.
- Navigation placeholders do not imply unimplemented workflows are operational.
- No backend resources or production integrations are provisioned.
- Build and lint/typecheck results are recorded.

### Repository audit
- HEAD and branch are verified.
- All relevant source/configuration paths are identified.
- Existing test/build commands are executed and results recorded.
- No code or production resource is modified.
- Recommendations are tied to repository evidence.

### Combined
- A clear integration boundary and first vertical slice are agreed.
- No claim of completion without tests and evidence.
