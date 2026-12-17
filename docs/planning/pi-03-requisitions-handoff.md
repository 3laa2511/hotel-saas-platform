# PI-03 — requisition draft slice / integration handoff

Status: IN DEVELOPMENT, not acceptance passed. Baseline 0ebc18dc6faf010f6201034f69027c83bfd9b302; roadmap 2026-12-18 and decision 0016 reviewed. Base contains supplier migrations 085–087; budget-preview.ts, cost-center-preview.ts, inventory-preview.ts and procurement-preview.ts are not durable authorization sources. No hosted migrations applied. Candidate SQL deliberately lives under database/proposals/pi-03 until the integration owner allocates a conflict-free migration number and registers its tests in CI.

## Implemented candidate
- Signed session plus active company/property/department membership and compatible live department grant. Own drafts only. No implicit permission from property or company role; delegated authority is not finalized.
- Draft create, edit, cancel, list, scope discovery, latest 100 history versions. Exact JSON schema and integer minor units (safe-integer bound); property currency derived server-side. Item/unit/cost-centre UUIDs are only unverified references; never authoritative. Integer quantity is a conservative draft constraint pending PI-05 UOM precision.
- Per-scope idempotency lock and immutable events; replay returns original receipt only for same actor and command. Row lock plus expected version protects edits and cancellations; stale mutations conflict. Events preserve payload snapshots and cancellation reason.
- Bilingual development screen /procurement?register=requisitions, signed POST /api/procurement/requisitions. No preview fallback. No submission, approval, exceptional overspend, purchasing, stock movement, payment or notifications authorized by this candidate. No external services.

## Required shared contracts (proposed, not verified/approved)
| Owner | Required contract |
| --- | --- |
| PI-01 / integration | Confirm scoped access helper, permission names and version/idempotency conventions. Allocate migration number and reconcile shared identity.server.ts and procurement route changes. |
| PI-02 | Supplier eligibility at selection/PO: same company, approved hotel scope, qualified, not suspended, not expired at transaction time; no supplier choice required to capture draft. Reuse supplier master; do not copy contacts or create another register. |
| PI-05 | Authoritative item/unit pair, active status, property scope, base-unit conversion and decimal precision; reject invalid references at submission and recheck before order. Do not use room inventory or local preview IDs as stock items. |
| Finance / budget | Authoritative approved budget revision by property, currency, period and eligible account/cost centre; actuals and existing commitments/reservations; policy thresholds and exception role. Atomic lock of common budget bucket for every consumer, revision and amount checks; no independent budget table in PI-03. |
| PI-04 | Read approved request/version with immutable lines and approval evidence; at most one logical purchasing handoff per request/version; revalidate supplier and approved monetary authority. PO issuance alone creates supplier commitment. If budget reservation policy requires a reservation, convert/release atomically, never debit twice. |

## Next implementation
1. Resolve the contracts above and explicit delegated thresholds. Keep approval fail-closed if no matching policy, cost centre or approved budget. Recheck references on submit; snapshot validated IDs, UOM, quantity, currency, amount and policy version.
2. Add submitted → department review → budget review → approved (or returned/rejected/cancelled); support resubmit after return with a new version. Every decision must check server-side role/scope, distinct requester/approver and expected version, reason and audit record. Over-budget exception requires explicit independently authorized role and exact reason/amount; urgent is not an exception. Recheck budget on final approval and handoff.
3. Integrate internal recipient-scoped notifications in the same transaction as events; dedupe by event/recipient. No paid delivery.
4. Add true concurrency tests: race two edits of one version, identical retry, two independent approvals against one remaining balance, and two handoffs. Assert a single successful incompatible transition and exact reconciliation. Test cross-company/property/department, revoked same-session grants, self-approval, invalid references, expired supplier and changed budget/quote. Run disposable PostgreSQL and signed UI in both languages. Never run against production.

## Evidence
Code and test sources are committed, not a claim that they pass. The database candidate is not part of the numbered foundation or existing CI registration. No local PostgreSQL or repository checkout available in this session; GitHub runner outcomes must be checked separately. Do not mark PI-03 complete or enable production UI before integration and staging acceptance.

Candidate tests: `requisition_drafts_test.sql` covers permission denial, same-key replay, cross-department/company, other requester, stale version, approval denial and immediate revocation. `requisition_drafts_concurrency.sh` races identical creates then edit versus cancel; execute only on a fresh disposable CI container after all base migrations and candidate SQL. These scripts are authored but not executed in this session. Budget approval and PO concurrency remain blocked on contracts.
