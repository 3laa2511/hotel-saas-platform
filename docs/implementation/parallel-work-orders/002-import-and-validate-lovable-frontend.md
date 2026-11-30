# Implementation 002 — Import and validate the Lovable frontend

- **Status:** Ready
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

- [ ] Source files are present under `apps/web/` and match the inspected Lovable snapshot, except documented build/deployment adaptations.
- [ ] No secret, service-role key, database credential, or production data is present.
- [ ] Arabic/English translation keys remain identical.
- [ ] Fixture data remains visibly identified as sample data.
- [ ] Responsive shell and all planned module routes compile.
- [ ] Lint, typecheck, unit tests, and production build pass with evidence.
- [ ] Vercel/Nitro build target is verified, not assumed.
- [ ] Changes are isolated on a feature branch and reviewed before integration.
