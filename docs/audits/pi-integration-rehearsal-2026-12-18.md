# Procurement and inventory integration rehearsal

18 December 2026 · Gate 2 · IN DEVELOPMENT

The shared baseline was [0ebc18d](https://github.com/3laa2511/hotel-saas-platform/commit/0ebc18dc6faf010f6201034f69027c83bfd9b302). The snapshots below were read from GitHub into an isolated local copy. No candidate branch was merged, enabled on Preview or applied to hosted PostgreSQL. The results do not confer PI-09 acceptance.

## Candidate inventory

| Task | Snapshot | Observed implementation | Outstanding before acceptance |
| --- | --- | --- | --- |
| PI-01 | [c9232b8](https://github.com/3laa2511/hotel-saas-platform/commit/c9232b8af70053b7501ec8089aa2efdce3c3af3e) | Intake session isolation, retry tests and shared contracts | Retain the already accepted 085 behavior and recheck the additional session protections on integration |
| PI-02 | [5da5950](https://github.com/3laa2511/hotel-saas-platform/commit/5da59504d369d47fc08861bc69607d87a2b7abbf) | Commercial profile, independent review, duplicate linking and eligibility guard | Coordinate client upgrade and recheck eligibility inside quote and order transactions. Verify signed hotel scope and teardown |
| PI-03 | [6d298f5](https://github.com/3laa2511/hotel-saas-platform/commit/6d298f5d88f15f9ff10aeb4abd3e5f0e155a695a) | Persistent requisition drafts, API and bilingual screen | Bind canonical stock references, approvals, effective budgets, exceptions, alerts and one-time commitment conversion |
| PI-04 | [123952d](https://github.com/3laa2511/hotel-saas-platform/commit/123952d79c31395364f2dd6cf26257046318184a) | Comparison UI, exact pricing model and private candidate tables | Signed transaction boundary, order lines, authorization and immutable conversion evidence, change and receipt coordination |
| PI-05 | [21d292f](https://github.com/3laa2511/hotel-saas-platform/commit/21d292ff3da053515fa25bf57069894fed01bcdc) | Stock master, locations, units, policies, API and UI | Test with and without the canonical balance view, then signed warehouse scope and reconciliation |
| PI-06 | [a62cc2b](https://github.com/3laa2511/hotel-saas-platform/commit/a62cc2b592bd160960ba2ea4ba8840f5b5c22d53) | Receipt, inspection and return candidate with scoped handlers | Order-line adapter now tested in isolation. Bind to real signed issuance, pricing and outstanding receipt controls |
| PI-07 | [decefae](https://github.com/3laa2511/hotel-saas-platform/commit/decefae029fff2842cadebae1a89844f3c2b48a1) | Single-line ledger and workflow, balance view and stock adapter | Receipt integration, multi-line workflows, count sessions, transfer discrepancies and signed access |
| PI-08 | [7c2b40e](https://github.com/3laa2511/hotel-saas-platform/commit/7c2b40ea0aeee1117f81cd65ac3ce5b3e78b2761) | Invoice matching policy and tests | Atomic persistence, approval, credit handling, UI/API and idempotent handoff to existing AP |
| PI-09 | Local rehearsal | Combined build and initial dependency checks | Real signed purchase-to-pay scenario, cross-hotel isolation, concurrency and full reconciliation |

## Combined web check

Use a disposable copy at the baseline. Overlay the changed web source paths from the pinned commits in PI order. PI-02 changes handleWorkspace and adds an import. Preserve this implementation. Combine the distinct imports and appended handlers from PI-03, PI-05, PI-06 and PI-07 in identity.server.ts. Three-way combine both message catalogues for PI-02 and PI-06 with the unmodified base as ancestor. Retain all other source changes. Do not replace the shared file with the last branch's version.

With the baseline dependencies, the local production build and TypeScript check passed, lint returned 17 warnings and zero errors, and 1,103 tests passed in 132 files. This ran against the combined sources without enabling the candidate features on a shared system. No integrated browser or hosted session acceptance is claimed.

## Disposable database check

1. Apply the database workflow's 177 SQL inputs through 087 on a fresh local PostgreSQL instance using the CI Auth adapter. Supply a disposable service_role with NOLOGIN for candidate privilege revocations. The baseline CI bootstrap alone does not create that role.
2. Apply the commercial profile, requisition drafts, order candidate and stock master in that order. Run the unmodified PI-05 isolated test now. It correctly expects feature_not_supported for balances before ledger installation.
3. Install the five PI-07 files in order, master-adapter, ledger, workflow, rpc and receipt-adapter. Run the PI-02, PI-03 and PI-04 SQL cases. All three passed. A separate local check based on PI-05's fixture asserted that a new empty ledger returned no balance rows, one reorder policy for the correct item with zero available and low_stock true. It passed. Running the original pre-ledger assertion at this point instead raises fabricated reorder because the balance view now exists. Preserve both test contexts.
4. Attempting the actual PI-06 receipt installer failed with pi06_dependencies_missing. The catalog confirmed that the PI-05 destination validator and PI-07 posting adapter were present. The missing function was hotel_private.pi06_lock_order_line(uuid,uuid,uuid,uuid). No test-only order adapter was substituted for it.

The original installation failure was reproduced before the follow-up below. The operational dependency remains the authorized PI-04 order boundary. Lock the scoped header and immutable order line consistently with amendment and cancellation. Expose the approved quantity, canonical item and unit, receivable state, independent approver and conversion factor snapshot. PI-06 reads itemId, unitId, authorized and receivable. PI-07 also requires approvedBy and factorSnapshot. The present quote line is insufficient evidence of an issued order line. Neither actor nor conversion may be supplied by the receiving browser. Stock writes must be atomic with the receipt, and the invoice must reconcile accepted quantities net of returns.

## Follow-up on 18 December

[bbd67d1](https://github.com/3laa2511/hotel-saas-platform/commit/bbd67d1c5d6ce6f6d9ae57be75116c5a018e604e) adds a [private order-line adapter, staged exercise and race](../../database/integration/pi-09/README.md). The [pinned PostgreSQL 17 rehearsal](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50226216993) and [foundation regression](https://github.com/3laa2511/hotel-saas-platform/actions/runs/50226216818) passed. The actual PI-06 installer now runs locally with the other reviewed candidates. The issuer must still supply matched authorization and issue snapshots and be connected to PI-03. No monetary posting or shared migration took place.

For ten pairs, six accepted, one rejected and two accepted pairs returned yield eight pieces available and six pairs open. A suspended supplier could take a return without another receipt. The replay created no extra posting. Two independent transactions each tried to receive six of ten pairs. One command, one receipt, one movement and twelve base units remained. These results cover a synthetic authorized order, not real-world purchase approval. Remaining work includes immutable issuance and amendment rules, budget impact, payable reconciliation and end-to-end signed verification.

## Exit test

Use two companies and at least two hotels under one of them. Check that an expired or suspended supplier cannot be awarded an order. Submit an approved budgeted request twice and verify one commitment. Race two partial receipts against the final outstanding quantity. Return part of the accepted stock and reconcile order, receipt, warehouse, invoice and AP. Reject a foreign property and an expired session. Collect exact tested SHAs, CI, rollback and scoped sign-out evidence before updating the [acceptance register](procurement-inventory-acceptance.md).
