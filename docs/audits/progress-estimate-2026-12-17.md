# Progress estimate — 17 December 2026
Baseline: 691ff8d3f3216fb94541dd78a82b41db6a980657. This is an engineering judgment, not measured effort, budget, requirement coverage or production readiness. The original B0–B10 plan is the denominator, with equal phase weights because no approved effort weights exist. Scoring: 0 = no evidenced work; 0.25 = early/preview; 0.50 = substantial partial implementation; 0.75 = substantial implementation plus regression evidence but acceptance open; 1 = all phase acceptance criteria verified. Do not award 1 merely for a successful migration or green CI.

| Phase | Score | Rationale |
| --- | ---: | --- |
| B0 frontend and contracts | 0.50 | broad preview/navigation evidence; original decision reconciliation and contract coverage incomplete |
| B1 engineering foundation | 0.50 | web/SQL CI, staging and Preview exist; separate planned NestJS/versioned OpenAPI architecture not verified as delivered |
| B2 identity and tenancy | 0.75 | scoped grants, session boundaries, hosted SQL checks; signed-session acceptance and Auth hardening open |
| B3 master data/commercial | 0.75 | scoped company/property/department and rates implemented; full live master-data workflow acceptance open |
| B4 reservations/front office | 0.75 | reservation, group, stays, inventory readiness and room moves with regression evidence; full real integrated journeys open |
| B5 folios and financial controls | 0.50 | settlements/subledger/group billing implemented; general ledger, AP/AR and payroll integration not fully verified |
| B6 property operations | 0.50 | housekeeping/maintenance implemented; procurement, suppliers and inventory still have preview dependencies |
| B7 workforce | 0.75 | 084 migrations hosted, HR workflows and isolated CI; hosted SQL grant/revocation verified; real login, scanner and closure open |
| B8 guest/commercial extensions | 0.25 | existing preview and selected booking functionality; F&B/services live folio integration open |
| B9 governance/reporting/integrations | 0.25 | partial audit and reporting, document quarantine design; comprehensive exports, integrations and operational acceptance open |
| B10 production acceptance | 0.25 | staging preview and regression evidence; load/recovery/pilot sign-off and production not complete |
| Total | 5.75 / 11 | 52.3% indicative implementation maturity |

Strict acceptance counts: 0/8 sequential remaining delivery gates closed (HR is current), 5/11 HR gate rows fully passed, 84/84 current foundation migrations applied. These denominators measure different things. The 52% estimate is rounded and may change after full requirements traceability or effort weighting. No production release implied.

Latest evidence:
- Offline scanner integration [49936630159](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49936630159) passed on 691ff8d; real ClamAV and qpdf CLI with synthetic local signature database, not official-feed or hosted transfer evidence. Latest web CI 49936630229 was in progress when checked.
- Hosted SQL on dedicated project dwjxcwanpayhqepuxjtw, schema 084: selected existing synthetic QA-A1 property manager and two ordinary housekeeping identities with confirmed email and existing session rows. Within an explicit rollback-only transaction, temporarily assigned one synthetic worker the HR reviewer role, simulated claims under authenticated DB role, submitted a supervisor grant, verified idempotency, denied self approval, confirmed pending grant had no effect, independently approved and verified effective housekeepingManager role, independently approved revocation, confirmed ordinary housekeeping role remained. PASS. Separate post-rollback query confirmed zero residual QA supervisor requests and zero active synthetic HR reviewer grants. No Auth credentials accessed, signed JWT generated, persistent reviewer provisioned or production changes. This is hosted SQL simulation, not browser or real signed-session approval.
- Remaining blocker: dedicated scanner host and supported synthetic Auth credential provisioning, plus end-to-end integration and release tests. Keep HR gate open and document uploads disabled.

## Follow-up after signed staging acceptance

[HR-06 through HR-08 passed](hr-signed-session-results-2026-12-17.md), taking HR checks from 5 to 8 of 11. The original score above remains a dated estimate. The remaining three HR release checks prevent full credit for B7. The number of passed HR checks cannot be used as an overall project percentage.
