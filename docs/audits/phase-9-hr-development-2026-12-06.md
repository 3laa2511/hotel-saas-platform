# Phase 9 — HR development workflows (Decisions 0011–0014)

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: frontend preview implementation only; no backend, storage provider, production database, or deployment changes.

## Executive result

Four previously unimplemented HR decisions now have a bilingual entry point under **People & Access → Recruitment, performance, learning & documents**. Their status in the 132-decision matrix is **Partial preview**, not complete or production-ready.

The 132-decision matrix now records:
- 49 decisions with partial frontend preview (37.1% of decision IDs).
- 80 decisions with no decision-specific frontend workflow identified (60.6%).
- 2 architecture-only decisions (0131–0132; 1.5%).
- The AI provider registry remains preview-only within decision 0042 and is included in the partial-preview count.

These percentages describe the presence of a partial frontend preview only. They are not a percentage of completed requirements.

## Delivered capabilities

### 0011 — Performance management and reviews

- Configurable, versioned review templates with role-family applicability and qualitative or KPI criterion metadata.
- Review records snapshot the template version used.
- Explicit review progression: planned → self-assessment → manager assessment → optional calibration → discussion → approval → publication → closure.
- Required self/manager/final-summary inputs at the relevant gates.
- Employee acknowledgement records receipt and an optional response without implying agreement.
- No universal numeric score, compensation change, promotion, disciplinary action, or employment-status mutation is inferred.

**Remaining frontend gaps:** configurable participant/reviewer matrix, calibration policy, evidence attachments, PIP milestones, formal appeal/reopen/amendment workflow, reporting, and role-specific visibility.

### 0012 — Learning, training and development

- Programme catalogue with configurable delivery format: in-person, online, self-paced, on-the-job, workshop.
- Mandatory flag and configurable completion rule: attendance, assessment, or practical sign-off.
- Session scheduling with trainer, dates, optional capacity and enrolment.
- Attendance recorded separately from enrolment.
- Completion requires the configured evidence; practical sign-off requires an actor other than the employee.
- Training status is not automatically used to change employment, pay, or permissions.

**Remaining frontend gaps:** course content/materials, waitlists and substitutions, manager approval policies, certificates, employee development plans, training budgets/expenses, feedback/effectiveness reporting, expiry/refresher reminders and external provider integrations.

### 0013 — Recruitment and hiring

- Workforce requisitions with role, department/property scope, position count, reason, employment type and desired start date.
- Explicit submission and independent approval; requester cannot approve their own requisition.
- Vacancy creation only from an approved requisition and bounded by approved headcount.
- Candidate intake requires a recorded consent timestamp and starts at the received stage.
- Candidate stage changes are validated and append history with actor/time/reason.
- Draft employment offers require a candidate at the offer stage; offer submission, independent approval, candidate acceptance/rejection are separate steps.
- Candidate cannot move to hired without an accepted offer.
- Candidate remains distinct from employee record, login account and role assignment.

**Remaining frontend gaps:** interview scheduling/panels/scorecards, candidate communication, job profile templates, external publication, budget/headcount integration, preboarding checklist, candidate retention/deletion, and explicit conversion into the employee lifecycle.

### 0014 — Central document management

- Document metadata with category, scope reference, confidentiality classification, owner, issue/expiry dates and lifecycle status.
- Version metadata is append-only; a new version must be the next sequential version and retains uploader, timestamp, integrity reference and change description.
- Archive/void requires a reason.
- Expiry-window query supports upcoming-expiry listing.
- UI explicitly identifies records as metadata-only; no fake file upload or public file URL is created.

**Remaining frontend gaps:** private object storage, actual upload/preview/download, malware scanning, real file hash verification, entity-link management, granular permission matrix, download/access audit, legal holds, configurable retention/disposal and notification delivery.

## Files changed

- `apps/web/src/fixtures/hr-development.ts` — domain types, state fixture, validation and transition services.
- `apps/web/src/services/hr-development.ts` — service boundary.
- `apps/web/src/components/property/hr-development-preview.tsx` — bilingual HR preview workspace.
- `apps/web/src/routes/people-access.tsx` — integrated HR development tab.
- `apps/web/src/test/hr-development.test.ts` — focused domain tests.
- `docs/audits/132-decision-frontend-matrix-2026-12-06.md` — decision rows and count updated.

## Test and CI evidence

- Added four focused test scenarios covering recruitment approvals and accepted-offer gating, performance review versioning/acknowledgement, evidence-based training completion, and document version/expiry/archive controls.
- Verified successful GitHub Actions run: **47629669546**, commit `90920eed8d236e5e7f86cf7e58a2974d798c02f9`.
- That run passed the frontend quality job: lint, typecheck, unit tests and production build; **566 tests across 52 test files** passed.
- Subsequent small changes after that verified commit include stricter test assertion syntax and configurable hiring/training form controls. Their newest CI run must pass before this phase is treated as fully verified.
- Browser coverage remains screenshot smoke for desktop and narrow mobile viewport; no end-to-end assertions exist for the new HR journeys and no visual screenshot review is claimed.

## Data, security and production boundaries

- All HR records in this phase are browser-local preview state and may be lost on reload.
- No candidate, employee, performance, learning or document data is persisted to a server.
- No real identity, server-side permission checks, property isolation, durable audit log, private storage, reminders, email/SMS or external integrations exist.
- The current preview actor IDs are demonstrative only and must be replaced by authenticated server identities.
- No salary values, numeric rating scale, mandatory course policy, retention duration, legal requirements or document storage region were invented.
- No production deployment, Vercel Preview deployment, Supabase migration or backend work was performed.

## Closure assessment

**Decisions 0011–0014 moved from Not implemented to Partial preview. The four decisions are not closed.** The next HR work should complete the missing review/PIP/appeal workflows, employee learning history and certificates, recruitment interview and onboarding conversion, and secure document lifecycle/access controls. After that, continue through the remaining 80 not-implemented decisions and the outstanding gaps in existing partial previews.

Do not declare the frontend complete or trigger Vercel Preview deployment based on this phase alone.
