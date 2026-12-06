# Phase 7 — Reporting, integration readiness and governance surfaces

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Changes

1. Reports now default to the latest seven property-local calendar dates instead of fixed historical dates, and reset the range when the active property/timezone changes.
2. The reservation movement report retains strict calendar-date and inclusive-range validation. Changing the start date moves the end date forward when needed so the range does not silently become reversed.
3. Added CSV export for the visible sample report with quoted/escaped cells, UTF-8 BOM, property/date metadata and a clear sample-data source label. Text cells are protected against spreadsheet formula injection.
4. Finance rows are omitted from export when the sample report currency differs from the selected property's currency; the report does not reinterpret values across currencies.
5. Added print support. Export/print are local browser actions only; they do not create a server report artifact.
6. Added an integration-readiness registry for payment, email/SMS, POS, door access, channel manager, accounting, identity and AI providers. Drafts validate HTTPS endpoints, owner and company/property scope, and prevent duplicate providers in the same scope.
7. The integration registry deliberately has no secret fields, connection test or "connected" success state. AI provider registration does not activate AI features.

## Verification status

- GitHub Actions run 47621730079 for commit 99dfdc5bc80c0d24911d07b8c97c6dc31099864f completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 51 test files passed, 562 tests passed. CSV tests cover selected property/date metadata, finance currency mismatch omission, quote escaping and spreadsheet formula injection.
- Integration draft tests cover HTTPS-only endpoints, credential/query/fragment rejection, property scope and duplicate prevention.
- No browser visual/E2E run is claimed.

## Explicit gaps remaining

- Reports still use sample fixture data. Only reservation movement responds to the selected date range; occupancy, finance and cashier metrics are not queried from live property providers or a backend.
- No consolidated immutable audit log across HR, approvals, folios, guest services, F&B, procurement, inventory and security is implemented. Existing module event arrays are local preview histories, not a trusted audit service.
- No real integration credentials, secret vault, OAuth, signed webhooks, retries, health checks, provider callbacks or connection tests are implemented.
- No multi-property analytics, scheduled reports, PDF generation, role-specific export policies, or warehouse/BI integration.
- AI provider is only a registry category. No model calls, RAG, forecasting, automation, evaluation, redaction pipeline or AI audit is active.
- All integration drafts remain in component memory and are lost on reload/property switch.

## Exit criteria

1. Current-head CI passes all checks.
2. Browser acceptance review covers property-local date defaults, invalid ranges, currency mismatch, CSV export, print and integration draft validation in Arabic RTL and English LTR.
3. Report sources are replaced with authorized, property-scoped backend queries before any numbers are presented as live.
4. Audit, integration and AI features remain visibly marked preview/not connected until their server-side controls exist.
