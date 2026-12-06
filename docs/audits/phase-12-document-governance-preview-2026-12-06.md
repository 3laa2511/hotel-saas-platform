# Phase 12 — Document governance preview controls

- Date: 2026-12-06
- Repository: `3laa2511/hotel-saas-platform`
- Branch: `feat/mvp-foundation`
- Scope: expose document access grants, access history and retention controls in the HR documents preview. No backend, database, file storage or deployment work.

## Delivered

- Added UI for assigning a local document principal a `view` or `manage` grant.
- Added visible grant summaries and selected-document access logging.
- Exposed retention action selection: archive or mark as disposed (`void` metadata status).
- Exposed legal-hold policy flag; a policy under legal hold blocks its retention action.
- Access log displays document, actor, decision, timestamp and reason.
- Explicitly labels grants and policy behavior as local preview only. Disposal does not delete file bytes.

## Verification

- GitHub Actions run **47651443862**, commit `dc9f7be49a6b5338ca4da9ae358d52a7997371a3`: lint, typecheck, unit tests, production build, Chromium desktop/mobile screenshot smoke and artifact upload all passed.
- Unit tests: **574 passed across 52 test files**.
- Added least-privilege regression coverage: a view-only grant cannot manage a document, and an expired manage grant is denied; both decisions are recorded in the local access log.
- Browser smoke captured the home and reports routes at 1440px and 390px. This is screenshot/rendering smoke, not HR workflow E2E coverage. Screenshots have not been visually reviewed.

## Security and production limitations

- The access grant evaluator is client-side preview logic, not an authorization boundary. A user can bypass it in browser state.
- No private object storage, real upload/download, malware scan, verified content hash, authenticated server actor, durable audit, enforceable legal hold or physical disposal exists.
- Retention rules are local metadata policy previews; no scheduler or notification delivery is connected.
- HR records remain in-memory and may be lost on reload.

## Decision status

Decision **0014 remains Partial preview**. This phase makes the local governance controls visible and testable; it does not make document management secure or production-ready.
