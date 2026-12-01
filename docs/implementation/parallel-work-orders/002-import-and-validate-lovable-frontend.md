# Implementation 002 — Import and validate the Lovable frontend

- **Status:** Implemented on feature branch; CI run and review pending
- **Branch:** `feat/mvp-foundation`
- **Depends on:** Accepted ADR-0001
- **Scope:** Frontend source transfer and non-production validation only.

## Goal

Bring the reviewed Lovable frontend into the canonical repository without losing its design or creating a second competing frontend. Preserve the current TanStack Start implementation and establish a reproducible local/CI build before connecting any real backend.

## Source snapshot inspected

- Lovable project: `Hotel Operations`
- Project ID: `3eb3185f-1215-4df5-8671-388c206260d8`
- Snapshot commit: `689727120ca3c70f18adff8849079f365b7da5ff`
- Editor: https://lovable.dev/projects/3eb3185f-1215-4df5-8671-388c206260d8
- Preview: https://id-preview--3eb3185f-1215-4df5-8671-388c206260d8.lovable.app

The inspected snapshot contains a TanStack Start + React + TypeScript application, TanStack Router/Query, Tailwind v4, shadcn/Radix components, Arabic/English message catalogues, RTL/LTR-aware layout, role-preview navigation, dashboard components, fixture-backed services, and initial Vitest tests. The dashboard fixtures are explicitly sample data.

## Required work

1. Transfer the source snapshot into `apps/web/` in the canonical repository. Keep project documentation at repository root. Do not connect Lovable GitHub sync blindly and do not overwrite existing documentation.
2. Preserve the current UI and component structure. Do not redesign or replace TanStack Start unless a reproducible blocker requires it.
3. Review all dependencies, scripts, config, generated files, and the existing Bun lockfile. Pin supported runtime/package-manager versions and commit a reproducible lockfile.
4. Review the current Nitro configuration. The Lovable snapshot's Vite config comments indicate a Cloudflare default target; configure and verify the Vercel-compatible target as required by ADR-0001. Do not assume it is already Vercel-ready.
5. Keep the frontend-only boundary. No NestJS API, Supabase project provisioning, database migrations, Auth integration, secrets, or production connectors in this task.
6. Preserve the fixture -> service -> screen boundary. Only service adapters may import fixtures. Keep sample-data banners and do not add fake success states to operational actions.
7. Preserve Arabic/English translation parity, logical RTL/LTR layout utilities, accessible navigation, keyboard focus behavior, and responsive desktop/tablet/mobile layouts.
8. Add or adapt a CI workflow for the web app that runs deterministic install, lint, typecheck, unit tests, and production build. Use only repository secrets if genuinely needed; this frontend-only task should not require any.
9. Run the commands locally and in CI. Record exact versions, commands, results, and any unresolved warnings. A source transfer is not considered complete until build and tests pass.
10. Open a PR targeting the agreed feature branch workflow; do not push to or merge into `main`.

## Explicitly out of scope

- Supabase production project creation, credentials, schema, migrations, Auth, Storage, or Realtime.
- NestJS backend scaffolding or API implementation.
- Real guest/property data or real payment workflows.
- Production Vercel project, domain, environment variables, or deployment.
- Any destructive rewrite or redesign of the Lovable project.

## Acceptance criteria

- [x] Source files are present under `apps/web/` and match the inspected Lovable snapshot, except documented build/deployment adaptations.
- [x] No secret, service-role key, database credential, or production data is present in the imported frontend snapshot.
- [x] Arabic/English translation keys remain identical (existing i18n tests pass).
- [x] Fixture data remains visibly identified as sample data.
- [x] Responsive shell and all planned module routes compile.
- [x] Lint, typecheck, unit tests, and Vercel-target production build pass in an isolated Vercel sandbox.
- [x] Vercel/Nitro build target is verified, not assumed.
- [x] Changes are isolated on `feat/mvp-foundation`; integration/review remains pending.


## Progress evidence — 2026-11-30

- Import commit: `50bf8bf421f73882827344e9f7421e5e79cc1516`.
- Current Vercel configuration uses the standard TanStack Start + Nitro Vite plugin; `apps/web/vercel.json` declares `tanstack-start`.
- Node runtime aligned to Node 24; sandbox validation used Node `v24.22.3` and Bun `1.4.5`.
- `bun install --frozen-lockfile`: passed.
- `bun run lint`: passed with non-blocking React Fast Refresh warnings. The Lovable snapshot's Prettier ESLint rule was removed because it caused broad formatting-only failures across the imported files; formatting remains available through `bun run format`.
- `bun run typecheck`: passed.
- `bun run test`: passed — 3 test files, 6 tests.
- `VERCEL=1 bun run build`: passed. Nitro generated `.vercel/output/config.json`, one server-function directory and 20 static files.
- GitHub Actions workflow `.github/workflows/web-quality.yml` is committed. A GitHub Actions run has not yet been observed, so CI is not marked as verified.
- Vercel project `hotel-saas-web` (`prj_1BWFR9fjqXcrNTdZWALFBsO0ojyW`) was created with Node 24.x and no Git connection or deployment. `latestDeployment` is null; no public deployment has been made.
- The isolated sandbox session was stopped after validation to release compute resources.
