# Phase 11 — HR preboarding, document governance and learning controls

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: local frontend preview expansion for decisions 0012–0014. No backend, database, file storage or deployment work.

## Executive result

This phase closes several workflow gaps identified in Phase 10. All three decisions remain **Partial preview**. The new local state and UI are demonstrations, not production authorization, retention enforcement, employee provisioning or LMS infrastructure.

## Delivered

### 0013 — Preboarding and employee lifecycle handoff

- A preboarding record can only be opened for a candidate with an accepted offer.
- Checklist items have required/optional flags and per-item completion actor/time.
- The record becomes ready for conversion only when every required item is complete.
- Employee lifecycle conversion is an explicit action; it requires a ready record and unique employee ID.
- Conversion advances the candidate to hired and records the employee ID on the preboarding record. It does not provision a login, payroll account or persistent employee master record.

### 0014 — Document governance preview

- Retention policies are category-scoped, require a positive whole-number retention period and specify archive/dispose intent.
- Legal-hold policies block retention action.
- Retention is calculated from the document issue date; premature action is rejected.
- Document access grants support view/manage, principal and optional expiry.
- Local access checks distinguish owner/granted access from denied access and append an access event/audit record.
- UI exposes policy creation, access-event count and a retention action per matching category.

**Security limitation:** these checks run in client-side preview state and are not a security boundary. No real file bytes are stored or deleted. Server-side authorization, storage ACLs, legal hold and tamper-resistant audit are still required.

### 0012 — Learning assessment and certificate lifecycle

- Assessments use explicitly configured criteria and free-text responses; no grading scale or pass threshold is invented.
- Submission requires all criteria to have responses and records submitter/time and pass/not-passed outcome.
- Certificates can be revoked with a reason.
- Certificates expiring within a caller-selected window can be listed; the UI shows a 90-day renewal queue.
- Reminder delivery and automatic expiry processing are not implemented.

## Files changed

- `apps/web/src/fixtures/hr-development.ts`
- `apps/web/src/test/hr-development.test.ts`
- `apps/web/src/components/property/hr-development-preview.tsx`
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md`

## Verification

- GitHub Actions run **47633491055**, code commit `bb3128e6c5126aab44b6b8a5bfd47dda214d4a37`: lint, TypeScript, unit tests, production build, desktop/mobile browser screenshot smoke and artifact upload all passed.
- Unit test result: **572 passed across 52 test files** (3 new tests for preboarding conversion, retention/access governance and assessment/certificate lifecycle).
- Browser smoke captured desktop (1440px) and narrow mobile viewport (390px) screenshots for `/` and `/reports`; artifact upload succeeded. Screenshots were not visually reviewed here. No full workflow browser E2E suite is claimed.

## Remaining gaps

- Recruitment: full employee record provisioning, contract signing, communications, background/reference checks, offer expiry and payroll/account handoff.
- Documents: private file storage, real upload/download/preview, malware scan, verified cryptographic hashes, server-side role/property authorization, enforceable legal hold, disposal approvals and reminder delivery.
- Learning: course content/LMS, approval, configurable assessment thresholds, instructor moderation, attendance workflows, automated renewal reminders, external provider integrations, budgets and learning analytics.
- All data remains in-memory preview state; no server identity, durable persistence, durable audit or property-level authorization exists.

## Decision matrix

The matrix remains at 49 partial frontend previews, 80 not implemented and 2 architecture-only decisions. Phase 11 deepens three existing partial decisions and does not change the decision-status counts.

No Vercel Preview or Production deployment, Supabase migration or backend change was performed.
