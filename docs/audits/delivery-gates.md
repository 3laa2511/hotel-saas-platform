# Delivery gates — hotel SaaS
Scope: feature branch feat/mvp-foundation; dedicated hotel staging only. No production release or main changes. This is a sequential acceptance ledger, not a percentage estimate. Existing preview work in later phases is not equivalent to acceptance.

## Sequence
| Gate | Scope | State |
| --- | --- | --- |
| 1 | HR and workforce closure | OPEN — current |
| 2 | Procurement, suppliers and inventory | Await gate 1 |
| 3 | POS, food and beverage, guest services | Await gate 2 |
| 4 | Accounting and finance integration | Await gate 3 |
| 5 | Central/group administration | Await gate 4 |
| 6 | Cross-module integration and preview retirement | Await gate 5 |
| 7 | Security, performance, backup and recovery | Await gate 6 |
| 8 | Production launch and pilot sign-off | Await gate 7 |

## Gate 1 — HR
Acceptance requires functioning real authentication, scoped records, correct role boundaries, verified business workflows, and actual storage/scanner checks before enabling document transfers. Record each check against its commit, environment and evidence. Do not skip a failed or unavailable check to open the next gate.

| ID | Check | Evidence/state |
| --- | --- | --- |
| HR-01 | Dedicated staging migrations | PASS: 78/78 migration entries; PostgreSQL 17; project dwjxcwanpayhqepuxjtw |
| HR-02 | Baseline access grants and bucket configuration | PASS: zero tables without RLS, zero direct private reads for anon/authenticated, zero direct table writes for those roles; private PDF-only 4 MiB bucket. Catalog checks do not prove end-to-end tenant isolation. |
| HR-03 | SQL regression suite | PASS: [49923385005](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49923385005), commit f249d98 |
| HR-04 | Preview build and unauthenticated HTTP boundary | PASS: [preview](https://hotel-saas-6eaxnb4ta-mazenmahmoud88887-5885.vercel.app/people-access) returned HTTP 200 and live workforce markup; GET /api/auth/session without token returned 401 authentication_required and no-store. This does not prove positive login. Deployment dpl_4cheA4wBRcd12Z5VEqbH7Pnp9N9J, f249d98. |
| HR-05 | Full browser/quality suite | PASS: [49923385024](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49923385024). Verify final result before closure. |
| HR-06 | Real Auth and two-tenant fixtures | OPEN: staging has zero companies and zero Auth accounts. Create synthetic tenants and confirmed accounts through supported Auth flow, scope grants, then test positive/negative login, refresh/logout, revoked sessions, cross-tenant and worker access. Do not insert into managed Auth tables or apply CI bootstrap. |
| HR-07 | Employment lifecycle, transfers/promotions | OPEN: ordinary role invitation, revocation and departure implemented; full job/placement history and safe transfer/promotion workflows require completion/review. Never automatically grant elevated roles based on a job title. |
| HR-08 | Attendance, shifts, leave, corrections, recruitment, development and housekeeping linkage | OPEN: implemented SQL/HTTP contracts and isolated tests; exercise with real sessions on staging, including actor separation and active assignment guards. |
| HR-09 | Private document and scanner | OPEN: storage configuration checked; actual upload/quarantine/scan/download, revocation, malicious test samples, controlled cleanup and worker deployment not verified. See [HR file acceptance](hr-file-staging-acceptance.md). |
| HR-10 | Invitation and notification security | OPEN: one intentional anonymous boolean SECURITY DEFINER proof in public schema; invalid proof returned false. Review advisor and rate limits; invited signup and external push remain disabled until separately verified. |
| HR-11 | Closure decision | OPEN: require all above and document scope/remaining exclusions. Payroll belongs to finance gate. |

## Reproducible checks
Run database/audits/hosted_hr_preflight.sql only against the dedicated hotel staging database with an authorized owner connection. It is read-only and returns aggregate counts and bucket metadata, not employee information. Review any increase in privileges or public definers; counts are not an authorization test. Re-run on each release. Do not use real employee documents or secrets in test artifacts.

For the next gate, define the inventory and procurement acceptance matrix only after gate 1 closes; retain all existing work but do not label previews as live. Each gate must link to test evidence and an explicit closure decision. No deployment protection changes or production migration implied.

HR-07 update: same-property ordinary role transfer implemented in migration 079; pending isolated CI and hosted acceptance. Job titles, elevated promotions and cross-property employment placement remain outside this slice.
