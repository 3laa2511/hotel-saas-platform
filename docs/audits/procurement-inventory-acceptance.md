# Procurement and inventory acceptance

17 December 2026 · Gate 2 · In development

Follow [Decision 0016](../decisions/0016-procurement-and-supplier-management.md). Preserve independent approvals and delegated authority. The property intake register records preliminary checks only. Commercial qualification, commitments, receipts, stock and payment each need their own authorization and audit evidence. Do not backfill operational records from preview state.

## Scope and acceptance matrix

| ID | Capability | Required outcome | State |
| --- | --- | --- | --- |
| PI-01 | Supplier intake per hotel | Signed submissions, restricted review, separate submitter, duplicate and replay controls, durable decision history, Arabic and English UI | Passed on dedicated staging within the limits below |
| PI-02 | Company supplier master | Link verified submissions to a controlled master with shared or restricted property scopes, due diligence, document requirements, suspension, reactivation and duplicate handling | In progress. Scope, decisions, search and history implemented. Full policy and signed acceptance pending |
| PI-03 | Requisitions and delegated authority | Department, cost centre, item, unit, quantity, delivery location, required date, justification and budget. Enforce approval rules and retain decision history | Open |
| PI-04 | Quotes and orders | Comparable approved offers, documented exceptions, order authorization and amendments. Preserve currency and integer minor units. Prevent duplicate commitments | Open |
| PI-05 | Stock master | Item, base unit, warehouse, location and account mapping with company and property boundaries. Separate on-hand and reserved quantities | Open |
| PI-06 | Receipt, inspection and return | Link ordered, delivered, accepted, rejected and returned quantities. Post stock once per accepted movement. Protect partial receipt and concurrent retries | Open |
| PI-07 | Issues, transfers and stocktake | Atomic movement ledger, source and destination controls, negative-balance and concurrency checks, audit of adjustments and counts | Open |
| PI-08 | Payable handoff | Match invoice to authorized order and accepted receipt. Verify duplicates, credits, disputes, reversals and authoritative totals. Finance posting remains subject to gate 4 | Open |
| PI-09 | Release decision | Test the complete journey with different hotels and concurrent operators, verify recovery and reconcile balances. Retire the corresponding previews | Open |

The [cross-branch rehearsal](pi-integration-rehearsal-2026-12-18.md) records candidate work outside the shared branch. None of these candidate results replaces the signed acceptance above.

## PI-01 evidence

- [Migration 085](../../database/foundation/085_supplier_intake.sql) on [4cdb94d](https://github.com/3laa2511/hotel-saas-platform/commit/4cdb94d8083d51a0a37e2f47882830f7a6ad2218) passed [database CI](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50159629666) with 181 job steps. The local PostgreSQL runner completed 173 SQL file executions. [Regression cases](../../database/tests/supplier_intake.sql) include access denial, replay, stale review, role revocation and resubmission after return.
- Dedicated staging dwjxcwanpayhqepuxjtw had 85 migrations after deployment. The aggregate preflight found no unprotected application table, direct private table read, direct application table write or anonymous public definer. Row-level security on the intake table deliberately has no direct access policy. The invoker RPC delegates to a narrowly scoped private function. The provider security advisor also flagged disabled leaked-password protection on Auth. Track this during release hardening under the [no paid services constraint](../operations/zero-paid-subscription-policy.md).
- [Web change](https://github.com/3laa2511/hotel-saas-platform/commit/1855a6acbdee865297158975e9df19393a664124) adds a [typed request and response contract](../../apps/web/src/lib/supplier-intake.ts), the POST endpoint `/api/procurement/suppliers`, [server tests](../../apps/web/src/test/supplier-intake.test.ts) and the [bilingual register](../../apps/web/src/components/property/supplier-intake-page.tsx). Local build and TypeScript passed, 1,011 tests passed in 123 files, lint reported zero errors and 17 existing warnings. [Web CI](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50160944031) passed all 22 steps. Its navigation matrix covered 41 routes and 22 roles with 82 screenshots and zero overflow candidates. The signed supplier browser runs below were separate checks.
- [Protected Preview](https://hotel-saas-ke03wogks-mazenmahmoud88887-5885.vercel.app/procurement?register=live) on the web commit returned HTTP 200 with Arabic supplier markup. GET on the POST-only API returned 405 and the anonymous session check returned 401, both with no-store. The authenticated tests ran against the built local web server and the hosted hotel database.
- In two browser runs a property manager submitted a synthetic supplier in English on desktop. A different manager reviewed it in Arabic on mobile. The final run confirmed both logout requests returned 204. Content widths measured 1,152 of 1,152 px at a 1,360 px viewport and 358 of 358 px at 390 px. The final register renders without the preview hotel selector.
- The database contained four synthetic submissions in one hotel after browser and API testing. Two verified and two returned, with zero self-reviews. Two competing decisions on one pending record produced one HTTP 200 and one conflict. A revoked inventory manager received HTTP 403 on the next request in the same session.
- The screen searches the latest 100 submissions. A full searchable company master and long-history pagination belong to PI-02. A returned submission can be corrected and submitted as a new request. The original decision is preserved.

## Recheck with synthetic accounts

1. Use dedicated staging and a local build. Use two independent property managers, an inventory manager, an ordinary employee and another company's property manager. Use synthetic contacts only.
2. Open `/procurement?register=live`. Sign in, choose the hotel and open the register. Confirm a plain employee cannot load it and unassigned hotel IDs fail at the server. Test a sibling hotel and another company.
3. Submit as an inventory manager or property manager. Repeat exactly the same request and compare IDs. Change the payload under that key and confirm conflict. Try an equivalent active name with different spacing or case under a fresh key.
4. Confirm the submitter cannot review. The inventory manager has no review authority. Review with a distinct property manager and a reason. Send two opposing decisions concurrently and confirm the second cannot overwrite the first. Reload in a separate browser and verify the saved result.
5. Revoke an operator's property grant and verify immediate denial. End all QA sessions and retire temporary grants. Keep the synthetic history scoped to staging.

The general procurement and inventory screens still have demo data. No supplier order, stock movement, invoice, payment or external message is generated by PI-01.

## PI-02 implementation and verification

### Access and evidence

- [Portal change](https://github.com/3laa2511/hotel-saas-platform/commit/e99c568cbf20dcc59de882676e933384f0a0d1a4) and [its 22-step web run](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50166544491) introduced authenticated hotel discovery and decisions. The home page, user menu and connected screens link to `/access`. Demo forms require an explicit preview selection. A guest uses a hotel-specific link carrying both company and property IDs.
- [086](../../database/foundation/086_workspace_supplier_master.sql) passed [183 database steps](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50164701586). Active property managers and inventory managers can submit. The property review is independent. A company owner or head-office administrator independent of both actors can qualify a verified submission with evidence reference, reason, expiry and approved hotels. These two roles were chosen for the current staging register. No ordering, payment or accounting rights follow.
- [087](../../database/foundation/087_supplier_search.sql) passed [185 steps](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50167059395). [Search tests](../../database/tests/supplier_search.sql) created 101 registered and 101 pending vendor matches in isolated PostgreSQL. Independent 20-row pages reached both final records. Checks include a literal percent sign, Arabic text, the two oldest events of a 42-event history, hidden sibling results and denied history access. The earlier bounded RPC remains available to existing previews.
- [Concurrent PostgreSQL test](../../database/tests/supplier_concurrency.sh) passed in the [186-step run](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50167819970). Two simultaneous requests using the same qualification key returned one supplier ID. Two different administrators attempted suspension and renewal from version one. One received a stale-version conflict. The final state matched the successful actor, one assignment and two total audit events.
- [Web search and history](https://github.com/3laa2511/hotel-saas-platform/commit/d779f415f5da56c67bc750548b0fc042a698c1bd) passed local production build, typecheck, 1,022 tests in 124 files and lint with 17 warnings and zero errors. All 22 steps passed in [final web checks](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50167534715). The [typed service](../../apps/web/src/services/live-workspace.ts) and [server tests](../../apps/web/src/test/live-workspace.test.ts) cover role injection, invalid payloads, mismatched scopes, revocation, provider errors, result pages and historical versions.
- The [protected Preview](https://hotel-saas-gocmasqek-mazenmahmoud88887-5885.vercel.app/access) on d779f41 returned HTTP 200 and Arabic portal markup. The [intake page](https://hotel-saas-gocmasqek-mazenmahmoud88887-5885.vercel.app/procurement?register=live) returned 200. GET on both POST-only login and workspace routes yielded 405 with Allow POST. Anonymous session lookup yielded 401. All three API responses specified no-store.
- Staging preflight after 087 showed 87 migrations, zero unprotected application tables, zero directly readable private tables or directly writable application tables for client roles, and neither new RPC executable by anon. Both public wrappers use caller permissions. The seven synthetic accounts had zero sessions and zero active memberships. Four PI-01 submissions remained. No hosted master decision was made.

### Reproduce the portal journey

The following passed on a production build with Chromium, real disposable PostgreSQL, the CI Auth schema and a local synthetic provider adapter. The hosted login and decisions for the new portal remain unverified. Never install the CI adapter or run test fixtures on Supabase.

1. Start from the [two-company fixture](../../database/tests/workspace_supplier_master.sql) with an independent administrator, two managers and a sibling inventory operator. Use valid UUID versions in the browser. Deny an invalid sign-in. Sign in as the administrator and verify the two permitted hotel choices.
2. Qualify the verified supplier with both hotels selected. Verify the sibling sees only approved details and no private history. Suspend, sign out, then sign in as the sibling and confirm absence. Renew as the administrator and remove the sibling. Verify absence again.
3. Sign in as the property manager, follow Supplier submissions, open the property record and return without another password prompt. Switch hotels and confirm the previous register closes. Revoke the company role while signed in. Refocus the portal and check that the supplier register and selector disappear. Revoke the session, refocus and verify a 401 and a cleared portal.
4. Populate more than one page of each queue. Advance one queue and check the other page stays selected. Search an Arabic category, find the supplier by name and load previous decisions back to version one. Verify Arabic at 360 px and English at 1,360 px without horizontal page overflow. Check both web storage areas for credential persistence. Reload requires sign-in.

### Still open

- Repeat using confirmed disposable accounts on the dedicated protected environment, including administrator role approval, cross-company denial and teardown. Existing temporary bootstrap remains inactive.
- Implement conditional legal, tax, address, jurisdiction and document rules, controlled duplicate linking or merge, and any delegated supplier administrator role agreed for production. The current evidence reference records a review claim. It does not validate or scan a document.
- Discovery shows at most 200 hotels. The property intake screen retains the latest 100 submissions. The company register and eligible hotel catalog use paged search. Concurrent inserts can change page positions. Refresh before relying on a page for reconciliation.
- Implement [PI-03 and the remaining purchase flow](../planning/hotel-completion-plan.ar.md) with effective dated policies and budget checks. File transfers stay disabled through operational acceptance.
