# PI-04 integration contract proposal — not an approved cross-team contract

Baseline 0ebc18dc6faf010f6201034f69027c83bfd9b302, Decision 0016, gate 2. Existing procurement preview is not a source of operational records. The present branch adds an exact arithmetic/domain core, tests, and a presentational quote comparison. No live procurement mutation is exposed.

## Required authoritative inputs and atomic boundaries

| Owner | Contract required before operational enablement |
| --- | --- |
| PI-01 | Confirm shared naming, migration allocation, session/RLS and idempotency conventions. |
| PI-02 | Re-read and lock the company supplier and property eligibility, active qualification and expiry, for every quotation capture, award and issuance. Do not accept intake verification as qualification. The baseline 086/087 supplier catalog is not a transaction-safe award adapter by itself. |
| PI-03 | Lock an approved requisition at a known version; obtain company/property, department, cost centre, authorized amount and currency, delivery location, approved lines, budget reference and independent approvals. Reserve/convert commitment exactly once in the same transaction; never trust client-supplied approval. |
| PI-05 | Resolve each item and unit in company scope; validate exact quantity and permitted fractional precision; retain immutable snapshots. |
| PI-06 | Own accepted/rejected/returned receipt quantities and the stock ledger. Provide accepted quantity by PO line and transaction lock protocol. No PO-side inventory movements or duplicate receipt tables. |
| PI-08 / finance | Consume the authorized order and accepted receipt for matching. Never post AP/GL at RFQ, quote or PO issuance. |

## Wire format and pricing

- Nonnegative signed-bigint-bound decimal strings for currency minor units; quantity micros use six decimal places (subject to PI-05 confirmation). Basis points are canonical strings 0–10000. No Number-based monetary calculation.
- Compare only identical requisition line IDs, item IDs, units, exact quantities and currency. Compare gross, discount, net, tax, freight, payment terms, quality evidence and delivery terms. Sort by total only as a comparison aid, never auto-award.
- **Proposed, not yet approved:** tax-exclusive unit price, half-up rounding per line, discount before tax, independently taxed freight. Finance must approve policy, currency minor-unit scale, rounding and applicable tax rates; the sample 1500 bps is a test fixture, not a default statutory rate. No automatic FX conversion. Cross-currency awards remain blocked pending approved FX/budget policy.
- Business date, eligible suppliers, policy version, minimum offer count, approval actor and approvals must come from the database under a live session. Pure functions do not authorize a caller. Every considered supplier (not only selected supplier) must be eligible at capture/comparison time. The exception is bound to the exact award and policy snapshot, with an independent authorized reviewer. A higher-priced award or too few eligible offers requires approval under the proposed conservative guard.
- Independent PO authorization is distinct from selection. Bind approval to the immutable selected quote, exact terms, requisition version, total, currency and budget commitment. Lock and revalidate before issuance. A cancelled or amended order never generates a second commitment; update the same commitment through the authoritative budget transaction.
- The isolated core conservatively disallows amendments/cancellation after any accepted quantity. PI-06/PI-03 must agree on cancellation of remaining balance, rejected or in-flight receipts, and returns before enabling more flexible amendments.

## Persistence candidate

The SQL under `database/proposals` is a private, non-numbered candidate for review, not a migration to apply. Requisition/item FKs and transactional RPCs must be written only after the other branches agree their authoritative schema. No direct grants, public RPC or production configuration should be added before that.

## Remaining integration and acceptance gates

1. Implement the finalized schema and scoped transactional commands, independent approval and immutable history, versioned edits, durable idempotency, supplier recheck and budget transfer, with no public direct writes.
2. Add typed authenticated API handlers using the existing bearer/session boundary; never use service-role access for hotel commands.
3. Mount the bilingual comparison in the live register and add RFQ, quote, approval, order, change and receiving screens. Do not route the existing preview into live commands.
4. Add SQL tenant, role-revocation, self-approval, stale revision, replay (including changed payload), concurrent issue/receive and reconciliation tests. Run on disposable PostgreSQL and verify signed sessions in a dedicated staging environment with explicit authorization.
5. Verify full web CI, RTL/LTR mobile/desktop and no duplicate stock, commitment or accounting posting. Resolve shared dependencies, then mark PI-04 development and acceptance separately.

No paid service, shared database changes, main changes or finance postings are authorized by this branch.
