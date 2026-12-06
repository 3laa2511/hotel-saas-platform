# Phase 5 — Procurement, suppliers and inventory

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Scope reviewed

- Supplier registration, qualification, suspension and property-scoped supplier preview.
- Requisitions, independent approval, RFQs, quote comparison, supplier selection and purchase-order issuance.
- Partial/full receiving and supplier invoice matching.
- Stock catalogue, units of measure and base-unit conversion.
- Warehouse/sub-store balances, department issues, inter-location and inter-property transfers, discrepancy handling and linked returns.
- Physical inventory rounds, condition observations, approval and room inventory release gates.

## Procurement changes in this phase

1. Quote expiry is now a separate explicit field. It no longer reuses the requisition's `requiredBy` delivery date.
2. Quote dates are validated as real calendar dates, compared against the active property's business date, and rechecked at selection and purchase-order issue. A quote cannot be selected or ordered after expiry.
3. Supplier approval is revalidated at selection and PO issuance; a supplier suspended after quote entry cannot be used to issue a new order.
4. Duplicate suppliers within an RFQ are rejected. Supplier suspension requires an actor identity and a reason; requisition approval also requires an actor and continues to block self-approval.
5. Safe-integer guards cover requisition line extended cost, PO quantity × quoted unit cost, receipt quantity accumulation and supplier invoice extended total.
6. Duplicate supplier invoice references are checked case-insensitively per supplier.
7. The current preview model supports one requisition line per RFQ/PO. Multi-line requests are rejected explicitly rather than applying one supplier unit price to several unrelated items. Per-line quote pricing is required before enabling multi-line purchase orders.
8. Procurement draft form state resets when the active property changes, preventing an unfinished quote, supplier or requisition draft from being carried into another property's workspace.

## Existing inventory and physical-count safeguards reviewed

- Stock movements preserve base-unit conversions and require reason/actor information.
- Department issues and transfers have approval gates and property/location scope checks.
- Transfers distinguish dispatch, in-transit quantities, partial receipts, damaged/missing discrepancies and separately approved return-to-origin movements.
- Replayed/stale transfer receipts and duplicate reversals fail closed.
- Physical room inventory rounds require observations, factual notes for discrepancies, separate verifier/reviewer/approver identities and block room clearance while required checks or critical findings remain unresolved.
- Procurement receiving remains a preview record and does not silently mutate inventory balances or post accounting entries.

## Verification status

- GitHub Actions run `47619258601` for commit `8efef2dcb1730956b800d9009fa2c5223d420267` completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 46 test files passed, 543 tests passed. New tests cover expired quotes, supplier revalidation, multi-line fail-closed behavior and safe order totals.
- No browser visual/E2E run is claimed here.

## Remaining explicit dependencies

- Procurement, inventory, supplier, receiving and physical-count state remains in-memory preview data.
- Purchase orders do not create supplier commitments, stock receipts or accounting liabilities.
- Receiving does not yet create an inventory receipt movement; a server transaction must link PO, receipt, inventory ledger and invoice match.
- No supplier portal, email/RFQ delivery, contract management, budget enforcement, three-way match policy, tax calculation, payment execution or vendor bank validation is connected.
- Multi-line PO pricing requires line-level supplier quotes and per-line receipt/invoice matching.
- Stock transfers, issue requests and inventory adjustments require authenticated actors, server-side idempotency and database locking to prevent concurrent negative stock.

## Exit criteria

1. Current-head CI passes all checks.
2. Browser acceptance review covers supplier qualification/suspension, requisition approval, quote expiry/selection, PO issue, partial receipt, discrepancy, invoice match and inventory movement in Arabic RTL and English LTR.
3. Inventory balances reconcile against the movement ledger after receipts, issues, transfers, discrepancies and reversals.
4. The 132-decision audit maps procurement/inventory decisions to screens, evidence, tests and backend dependencies.
