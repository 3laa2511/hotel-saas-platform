# Phase 11 — HR document authorization hardening

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: strengthen local-preview authorization around HR document access delegation and retention actions. No backend, database, storage or deployment work.

## Delivered

### Document access delegation

- Only the document owner or a principal with an active `manage` grant can issue a new access grant.
- A view-only principal cannot delegate access or elevate permissions.
- Grant chronology is validated: grant time cannot be in the future relative to the action, and an expiry must occur after the grant time.
- Historical grants that have since expired remain representable; access checks still deny them at the current time.
- Duplicate active grants for the same document/principal are rejected.

### Retention actions

- Only the document owner or an active `manage` principal can apply a retention policy.
- Legal hold continues to block retention actions.
- Retention cannot be applied before the configured period elapses or repeatedly to an already archived/disposed record.
- Disposal remains a metadata status change only; no file bytes are deleted.

### Access audit

- Allowed and denied access attempts continue to be recorded in the local access log and HR audit stream.
- Invalid access timestamps are rejected.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — grant authority, expiry chronology, access timestamp validation and retention authorization/state guards.
- `apps/web/src/test/hr-development.test.ts` — unauthorized delegation, least privilege, historical expired grant, manager delegation and retention authorization coverage.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — updated decision 0014 evidence and latest CI status.

## Verification

- GitHub Actions run **47653593364**, commit `224481d7a66e32be3078b91a7bb129d48fdacc02`: **success**.
- Lint, typecheck, unit tests and production build passed.
- **579 tests passed across 53 test files.**
- Playwright Chromium screenshot smoke passed at desktop (1440px) and narrow mobile (390px) viewports for `/` and `/reports`; artifact `hotel-frontend-browser-smoke` uploaded.
- Screenshot smoke is not workflow E2E coverage, and screenshots have not been visually reviewed here.

## Important limitations

This remains a local frontend preview. These client-side checks are not a security boundary. Production authorization must be enforced server-side against authenticated identities and property/company scope. Private object storage, malware scanning, verified file hashes, enforceable legal holds, durable immutable audit, physical disposal and notification delivery remain unimplemented.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
