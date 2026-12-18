# Delivery gates — hotel SaaS
Scope: feature branch feat/mvp-foundation; dedicated hotel staging only. No production release or main changes. This is an acceptance ledger, not a percentage estimate. Development sequencing and operational acceptance are tracked separately; deferred release checks remain mandatory. Existing preview work in later phases is not equivalent to acceptance.

## Current work

[خطة التنفيذ ومعايير الإغلاق بالعربية](../planning/hotel-completion-plan.ar.md) · [Portal, supplier register and outstanding acceptance](procurement-inventory-acceptance.md#pi-02-implementation-and-verification)

Dedicated hotel staging has migrations 001–087. Workforce development remains frozen at 8 of 11 operational checks. Scanner deployment, document transfer, invitation and notification acceptance move to gate 7. Keep the respective unavailable paths disabled until verified. Continue gate 2 development. The portal requires a provisioned account and an active membership.

## Sequence
| Gate | Scope | State |
| --- | --- | --- |
| 1 | HR and workforce closure | DEVELOPMENT CLOSED / operational acceptance OPEN |
| 2 | Procurement, suppliers and inventory | IN DEVELOPMENT · [PI-01 passed, PI-02 in progress, PI-03–09 open](procurement-inventory-acceptance.md) |
| 3 | POS, food and beverage, guest services | Await gate 2 |
| 4 | Accounting and finance integration | Await gate 3 |
| 5 | Central/group administration | Await gate 4 |
| 6 | Cross-module integration and preview retirement | Await gate 5 |
| 7 | Security, performance, backup and recovery | Await gate 6 |
| 8 | Production launch and pilot sign-off | Await gate 7 |

## Gate 1 — HR
Acceptance requires functioning real authentication, scoped records, correct role boundaries, verified business workflows, and actual storage/scanner checks before enabling document transfers. Record each check against its commit, environment and evidence. Do not skip a failed or unavailable check to grant operational acceptance. Development may proceed after a documented scope freeze; release remains gated.

| ID | Check | Evidence/state |
| --- | --- | --- |
| HR-01 | Dedicated staging migrations | PASS: HR baseline 084 on dedicated hotel staging dwjxcwanpayhqepuxjtw. The next workstream added 085, bringing the hosted total to 85/85. |
| HR-02 | Baseline access grants and bucket configuration | PASS: zero tables without RLS, zero direct private reads for anon/authenticated, zero direct table writes for those roles; private PDF-only 4 MiB bucket. Catalog checks do not prove end-to-end tenant isolation. |
| HR-03 | SQL regression suite | PASS: [49927413993](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49927413993) on 074cf19. All 171 job steps passed, including both concurrency checks and the invitation upgrade replay. |
| HR-04 | Preview build and unauthenticated HTTP boundary | PASS: [preview](https://hotel-saas-4gdbr0eit-mazenmahmoud88887-5885.vercel.app/people-access) returned HTTP 200 and live workforce markup; GET /api/auth/session without token returned 401 authentication_required and no-store. This does not prove positive login. Protected preview dpl_3gsohNPhRFs7UDsn4ge4f2hDjxhS on 5cfefe6. See HTTP evidence below. |
| HR-05 | Full browser/quality suite | PASS: [49928512644](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49928512644) on 5cfefe6. All 22 job steps passed. The layout matrix covered 41 routes, 22 preview roles and 82 screenshots with zero overflow candidates. The staff transfer browser fixture also passed. |
| HR-06 | Real Auth and two-tenant fixtures | PASS. Four signed accounts across two companies and three hotels. Refresh, logout, revocation, browser and API isolation passed on 084. [Evidence](hr-signed-session-results-2026-12-17.md) |
| HR-07 | Employment lifecycle, transfers/promotions | PASS for the 084 scope. Signed department and hotel transfers, departure, fresh invitation, title history, independent promotion and supervisor grant/revocation verified. [Evidence](hr-signed-session-results-2026-12-17.md) |
| HR-08 | Attendance, shifts, leave, corrections, recruitment, development and housekeeping linkage | PASS. Live attendance, leave balance, correction, swap, recruitment, performance, training, in-app notification and team cleaning exercises passed. [Evidence](hr-signed-session-results-2026-12-17.md) |
| HR-09 | Private document and scanner | OPEN: storage configuration checked; actual upload/quarantine/scan/download, revocation, malicious test samples, controlled cleanup and worker deployment not verified. See [HR file acceptance](hr-file-staging-acceptance.md). |
| HR-10 | Invitation and notification security | OPEN: migration 080 isolated the privileged proof. The public function runs with caller permissions. Invalid proof returned false. Email confirmation, abuse/rate-limit controls and external push delivery with revocation still need acceptance. |
| HR-11 | Closure decision | OPEN: require all above and document scope/remaining exclusions. Payroll belongs to finance gate. |

## Gate 2 — Procurement and inventory

[PI-01 evidence and remaining work](procurement-inventory-acceptance.md). Supplier submissions and independent review were tested on staging, with four synthetic submissions and no self-review. [Database CI](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50159629666) passed 181 steps on 4cdb94d. [Web CI](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50160944031) passed 22 on 1855a6a. The company register, property assignments, scoped search and history now have an implementation. Hosted signed acceptance of this expansion remains open. Do not turn an intake verification into authority to order or pay.

## Reproducible checks
Run database/audits/hosted_hr_preflight.sql only against the dedicated hotel staging database with an authorized owner connection. It is read-only and returns aggregate counts and bucket metadata, not employee information. Review any increase in privileges or public definers; counts are not an authorization test. Re-run on each release. Do not use real employee documents or secrets in test artifacts.

Use the [procurement and inventory matrix](procurement-inventory-acceptance.md) after the HR development freeze. Keep preview data separate from operational records. Each gate must link to test evidence and an explicit closure decision. No deployment protection changes or production migration implied.

## Verification on 17 December 2026, Cairo

### Staff transfer and access

- [22a6c1e](https://github.com/3laa2511/hotel-saas-platform/commit/22a6c1e24df4aa9394d041f1f9e7614daff74650) corrected the transaction-time mismatch reproduced in [the previous failing test](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49924742528). The new grant is visible to the same transaction. The actual event time and the expiry guard still use wall time. [Transfer CI](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49925869890) passed before staging migration 079.
- The [SQL regression](../../database/tests/workforce_staff_transfers.sql) checks unchanged grants and invitations after a blocked move, invalid destination and stale assignment, self-service scope, housekeeping eligibility, removal of the old role, preserved expiry, retirement of invitations, audit visibility, and replay. A local integration run used the TypeScript workforce handler and PostgreSQL 17.12 with synthetic Auth claims and a local RPC adapter. It exercised transfer, replay, changed payload, foreign tenant denial, manager-only read denial and session removal.
- [af415bb](https://github.com/3laa2511/hotel-saas-platform/commit/af415bb5c33f35a3ee21213b24d12765f3c4b4f4) added searchable Arabic and English access lists and a hotel-local transfer log. The page displays up to 200 grants, 100 recent invitations and 100 recent moves. Names are current operational labels. The record retains identifiers, roles, reason, expiry and event time. The complete personnel file still needs employment and placement history.
- [5cfefe6](https://github.com/3laa2511/hotel-saas-platform/commit/5cfefe68dd5fb310873851701988b313a88f6e21) handles unsupported methods on the four authentication routes and the workforce route. The [browser check](../../apps/web/scripts/staff-access-browser.mjs) tests real HTTP method handling against a local build, then uses a synthetic session and simulated records for the manager workflow in desktop English and mobile Arabic. It checks explicit confirmation, request scope, visible destination, history and horizontal overflow.
- From `apps/web`, `bun install --frozen-lockfile`, `bun run lint`, `bun run typecheck` (including the build) and `bun run test --maxWorkers=4` passed. Local tests covered 1,000 cases in 122 files. Lint reported 17 warnings in unchanged files. The local browser check used Chromium and a built preview on port 4173.

### Staging evidence

The [aggregate preflight](../../database/audits/hosted_hr_preflight.sql) found zero direct writes for anonymous or signed-in users, zero directly readable private tables and zero unprotected application tables. After 080 the security advisor returned no warning or critical issues. A separate performance warning remains on `public.hotel_properties` for multiple permissive SELECT policies for the authenticated role. Profile the company, group, department and limited-access queries before consolidating policies. Preserve all four access paths and cross-tenant denials. A single isolated invitation helper is executable by the anonymous role. The operational schema remains inaccessible to that role. The invitation RPC still needs separate abuse controls before invited signup can be enabled.

| Check | Observed result |
| --- | --- |
| Hosted invalid invitation proof with the publishable key | HTTP 200, boolean false |
| Private helper schema requested through the Data API | HTTP 406, PGRST106 |
| Workforce catalog and transfer as the authenticated database role without a session | Both denied with scope_forbidden. Transaction rolled back. |
| Protected Vercel preview GET /people-access and /attendance | HTTP 200, live workforce login markup |
| Preview GET /api/auth/session without a token | HTTP 401, authentication_required, no-store |
| Preview GET on /api/auth/login, /api/auth/logout, /api/auth/refresh, /api/reservation/workforce and its file download path | HTTP 405, method_not_allowed, Allow POST, no-store |

### Signed-session follow-up

The [real Auth and workflow run](hr-signed-session-results-2026-12-17.md) supersedes earlier fixture-readiness notes below. Eight of eleven HR checks passed for the frozen scope. Complete the hosted file lifecycle and invitation/email/push controls before operational sign-off.

## Dependencies still using preview data

These are code observations for planning. No later gate has been accepted.

| Area | Current evidence | Remaining work |
| --- | --- | --- |
| Procurement and inventory | [Supplier intake](procurement-inventory-acceptance.md) now persists at `/procurement?register=live`. The remaining [procurement](../../apps/web/src/components/property/procurement-page.tsx) and [inventory](../../apps/web/src/components/property/inventory-page.tsx) use preview state. | Persist supplier orders, receipts, transfers and stock movements together. Verify concurrent updates and property boundaries. |
| POS, F&B and guest services | [F&B](../../apps/web/src/components/modules/food-beverage-workspace.tsx) and [guest services](../../apps/web/src/routes/guest-services.tsx) use preview folios. | Join orders to authorized stays and post each charge once to the authoritative folio. |
| Finance | [Reservation subledger](../../database/foundation/019_reservation_subledger.sql) exists. [General ledger](../../apps/web/src/services/accounting-ledger.ts) and [supplier mapping](../../apps/web/src/services/payable-gl-mapping.ts) still reference preview data. | Verify ledger posting, approvals, reversals, settlement reconciliation, AP, AR and payroll with persistent records. |
| Central administration | [Administration](../../apps/web/src/routes/administration.tsx) uses sample records. [Portfolio](../../apps/web/src/routes/property-portfolio.tsx) edits local state. | Persist portfolio, company and delegation workflows under authenticated permissions. |
| Integration and release | See the [delivery plan](../planning/backend-database-delivery-and-quality-gates-2026-12-11.md). | Retire preview fallbacks, verify cross-module journeys, load and recovery, then obtain pilot and release approval. |

HR-07 checkpoint: migration 081 adds descriptive job title and approved promotion recording, independent from access grants. Tests pending. Elevated access approval, cross-property placement, and hosted acceptance remain open. Staging catalog on 17 December: 80 migrations, 7 Auth accounts, 2 companies, 3 properties, 0 unprotected application tables. The earlier zero-account entry is superseded by this count. Latest pre-change web CI 49931081305 passed on 58f7176. Real-session acceptance script exists; no new positive-session execution claimed in this checkpoint.

HR-07 follow-up: 082 implements independent personnel title promotion approval/rejection and immutable decision evidence; pending CI and hosted acceptance. Elevated role provisioning and cross-property transfer are still separate open work. Do not enable this build against staging until 081 and 082 are applied after successful CI.

HR-07: 081 DB and web CI passed; 082 corrected DB CI 49932754238 passed, web status not yet confirmed at this checkpoint. 083 implements same-company ordinary grant relocation with dual property authority and pending-work guards. It does not migrate sensitive employment records or give elevated access. CI and hosted acceptance pending; retain gate 1 open.

### Hosted promotion checkpoint
081 and corrected 082 applied to dedicated hotel staging after isolated DB and web checks passed (081 DB 49932187977 / web 49932188228; 082 corrected DB 49932754238 / unchanged web code 49932704426). Hosted catalog now reports 82 migration entries, 0 application tables without RLS, both new private tables protected from direct anon/authenticated CRUD, and no anonymous execute privilege on submit/decide. The 082 foreign-key correction did not change web code. Real independent manager approval remains unverified on hosted sessions. Security advisor reports a password breach protection warning; review Auth password security and plan availability before launch, plus existing policy-free private-table informational findings. No production changes. 083 remains gated by its own tests.

HR-07 checkpoint: 084 implements independently approved grant/revocation for three department supervisor roles with company HR reviewer, fixed role mapping, scope and expiry revalidation, explicit decision audit. Company/property/platform administration and emergency privileged-access procedures remain separate; ordinary grant and supervisory grant have independent lifecycle. CI and real-session tests pending. 083 SQL CI 49933523273 passed; web not confirmed when this checkpoint began.

### Hosted property-transfer checkpoint
083 applied to dedicated hotel staging after DB CI 49933523273 and web CI 49933523212 passed on 810f866. Catalog verification: 83 migrations, zero application tables without RLS, private transfer table denies direct anon/authenticated CRUD, anonymous transfer RPC execution denied. Security advisor still lists the password breach protection warning and private-table informational findings. Real-session transfer acceptance is not yet recorded. 084 remains gated by its own CI and hosted privilege tests. No production changes.

### Hosted supervisor and document-readiness checkpoint
- 084 applied to dedicated staging after database CI [49934343771](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49934343771) and web CI [49934343844](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49934343844) passed on 7279e97. Hosted catalog: 84 migrations, 0 application tables without RLS, supervisor request table protected from direct ordinary-role CRUD, anonymous submit/decide denied. Real session authorization and revocation still require acceptance.
- Executed [hosted file preflight](../../database/audits/hosted_hr_file_preflight.sql) on dedicated staging: one correctly configured private PDF bucket, 5 restrictive object guards, 3 restrictive bucket guards, 2 scoped permissive object policies, all 3 private file tables protected, zero anonymous file RPC grants. Zero enabled/eligible scanners, zero stored objects and file records. HR-09 is OPEN: do not enable storage uploads yet. Catalog verification alone does not exercise Storage HTTP operations or antivirus.
- Extended opt-in [real-session acceptance](../../apps/web/scripts/hr-session-acceptance.mjs) for 081–084 profile privacy, manager catalogs, foreign/sibling denials, and read-only HR workflow boundaries. This is a test implementation, not an executed positive-session result; requires synthetic account credentials supplied via stdin and a loopback build against dedicated staging. No credential reset, real employee data, secret keys, or production changes. Security advisor still reports password breach protection warning; 95 policy-free private-table informational findings.

### Hosted SQL operational boundary evidence — 17 December 2026
Executed [rollback-only hosted role checks](../../database/audits/hosted_hr_role_checks.sql) as the database owner on dedicated staging dwjxcwanpayhqepuxjtw, schema version 084. Selected only existing confirmed @example.test QA identities and their existing session rows, switched to the authenticated role with transaction-local simulated claims, and rolled back all writes. Result PASS: manager profile and supervisor/transfer/promotion catalog calls; employee own profile and privacy, denial of employee manager-only reads and foreign-company profile/catalog reads; scanner role denied to both actors; temporary document and reservation created, missing Storage object cannot queue, reserved file cannot be downloaded by manager or employee. Separate post-rollback query confirmed zero residual test documents, zero file records, zero private objects, 84 migrations. This is a real hosted SQL authorization check, NOT signed JWT, HTTP login/logout, browser, real file transfer or antivirus evidence.

Fixture readiness: seven confirmed synthetic Auth identities and seven session rows, two QA companies/three properties, one primary property manager and two active ordinary department workers, no active synthetic company HR reviewer in either company, and zero enabled scanners. Do not reuse another project's credentials. Positive independent approval and scanner acceptance remain blocked on isolated fixture credentials, an independently authorized HR reviewer and a hardened scanner runtime. Current execution environment cannot resolve the hosted Auth URL and has no clamscan/qpdf; no managed Auth rows were created or changed and no file feature flag was enabled. Keep gate 1 OPEN until actual signed-session, storage and scanner evidence is recorded. DB CI 49935111556 passed for 2efb377; web CI was still running when checked.

### Runtime packaging and preview checkpoint
2efb377 database CI 49935111556 and web CI 49935111478 passed. Started dedicated hotel Preview deployment dpl_8etixKaqhTFRJAKPMHAZFZWJNLBt from d684bc2, with storage feature flag absent from Preview variables. Added worker systemd service/timer and disabled secret template under ops/hr-scanner, explicit project pin, per-claim signature freshness recheck, local signed-session acceptance launcher, and offline CI guard checks. No actual scanner host provisioned, no Auth credentials accessed or reset, no scanner enabled, no production changes. Runtime packaging still requires target host security review, parser isolation, official signature updates, machine Auth and approved staging fixtures; gate 1 stays open.

### Hosted supervisor lifecycle and progress review
Hosted rollback-only supervisor grant/revocation test passed on 084, with independent synthetic reviewer, replay and self-approval denial; effective role observed then removed while ordinary role retained. Post-rollback check: zero residual requests and zero active synthetic HR reviewer grants. Offline scanner integration 49936630159 passed using actual engines and synthetic signatures. See [progress estimate](progress-estimate-2026-12-17.md) for the transparent equal-weight B0–B10 maturity estimate and evidence limitations. 5/11 HR acceptance checks fully passed; no remaining delivery gate formally closed. No production changes.

### HR scope freeze and operational regression checkpoint — 17 December 2026
Do not expand HR functionality while acceptance is open. 691ff8d web quality 49936630229 and real-engine offline scanner 49936630159 both passed. Executed three additional hosted rollback-only regression transactions against schema 084, using existing QA-A1 manager and two confirmed synthetic housekeeping workers and existing session rows (transaction-local simulated claims, not signed JWTs). Reused the existing SQL tests for workforce_swaps, workforce_time_off, and hr_documents, substituting only synthetic fixture IDs/session claims, future non-conflicting dates and record-specific assertions instead of empty-table assumptions. PASS: swap request, self-consent denial, peer consent, independent manager approval, idempotency, updated shift times/history; leave request/approval, blocked overlapping shift, approval replay, other-worker isolation; document private/share visibility, legal-hold archive denial, hold release and archive. Post-rollback counts unchanged: 4 shifts, 3 leave requests, 1 swap, 1 document, 2 attendance records; zero new QA lifecycle documents. Corrected the acceptance launcher to disable the actual HOTEL_AUTH_STAFF_SIGNUP_ENABLED flag and web push explicitly. This is a safety correction to the local launcher, not a new feature. Gate remains open: genuine signed-session tests, hosted scanner/Storage byte transfer, invited signup and push, and release/security acceptance. No suitable existing scanner sandbox session was available; no paid infrastructure, credential changes, production deployment or scope deferral authorized. The previous percentage estimate is a maturity rubric, not comparable to earlier implementation percentages; freeze the scope and use evidence-based pass/open statuses instead of changing denominators.

### Development closure decision and no-paid-services constraint
See [HR development closure](hr-development-closure-2026-12-17.md) and [mandatory zero-paid-subscription policy](../operations/zero-paid-subscription-policy.md). Owner requested completion without paid services. Freeze HR development at 084 and move development to procurement/inventory. HR operational acceptance remains OPEN; HR-06–11 remain mandatory before applicable release. No acceptance rows promoted to PASS, no feature flags enabled, no credentials changed and no production or paid deployment. Earlier sequential notes describe the previous development policy; this checkpoint supersedes only the sequencing of development, not the acceptance criteria.
