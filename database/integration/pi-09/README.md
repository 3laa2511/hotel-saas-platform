# PI-09 · Disposable order-to-stock rehearsal

Run from the repository root with `bash database/integration/pi-09/rehearse.sh <fresh-postgres-container-id>` on an empty disposable PostgreSQL 17 container with a hotel_ci database, Docker exec access as postgres Node.js 24 and Git access to the pinned commits. The [dedicated workflow](../../../.github/workflows/pi09-receipt-rehearsal.yml) provisions this database and discards it after use. Never run the fixture on hosted Auth, staging or production.

The script runs foundation 001–095 with isolated Auth and Storage metadata. It imports pinned PI-04, PI-06, PI-07 and PI-08 candidates. The supplier profile and its jurisdiction requirements each require independent review. The requester saves and submits a requisition and a separate reviewer reserves the amount through the PI-03 functions. The financial policy goes through proposal and approval using disposable finance and owner grants. The requester routes the approved items to the property inbox without a second reservation. The RFQ, quotation, purchase order and order authorization events remain synthetic. The exercise exposes no order issuance API.

## Proposed private boundary

The PI-04 issuer owns authorization, supplier eligibility, commitment reuse and issue. Under the order header lock it must store the result of `pi04_receipt_terms` under the receiving key of the authorization and issue event after_snapshot. The test contract uses consecutive versions, with the approving actor distinct from the buyer. The order and selected quote must be stable before either snapshot. Quote and order writers must follow the same lock order. A different approval sequence requires explicit version linkage before enabling. The order must refer to the approved requisition ID as its commitment ID. A single order uses every captured line with its original quantity and unit factor. Its total must match the recomputed line, tax and delivery costs within the existing reservation. No second budget reservation is created. Release of any savings requires a separate, authorized finance operation.

Within the order, a line is identified by the selected quote's requisition_line_id. The read adapter takes the property and company as part of every lookup. It validates the session, locks the header and selected quote, and checks the current ordered quantity, actor, amount, unit and factor against both snapshots. Terms with more than three fractional digits of order quantity are rejected until PI-06 can represent them exactly. The consumer gets a narrow stock contract. Both functions deny direct execution to client roles.

This candidate intentionally covers issued stock orders only. Service/asset lines, cancellation or reissue after partial receipt, disputed invoices and authorization changes still need integrated rules. Treating mutable quote rows as immutable history would be unsafe. Before operational adoption, enforce immutable issued lines and audit events in PI-04, verify all signed actors and recheck the PI-03 budget and PI-08 payable lifecycle. The candidate is outside the migration sequence. No shared service is enabled.

## Checks

- Reject an unrelated reservation, an outdated requisition, a different unit, an order above the reservation, an inconsistent quote total and a reviewer lacking property-level receiving access. The separate foundation workflow runs the stock master tests.
- Reject unsupported precision, missing approval, altered terms or conversion, foreign hotel, changed replay, excessive receipt, excessive return and receipt after supplier suspension.
- For ten ordered pairs, accept six, reject one and return two accepted pairs. The receipt report must show six remaining pairs. Available stock must equal eight base units. A retry cannot add a posting.
- In a separate fixture, two PostgreSQL sessions each attempt to receive six pairs against ten. Exactly one succeeds and twelve base units remain. The losing transaction must leave no command, receipt or posting.

## Invoice reconciliation

The exercise exports one synthetic order and its receipt totals before rollback. The pinned PI-08 matcher checks the remaining four pairs in order units, worth 400 minor units. It accepts a 3 + 1 split and refuses a fifth pair, a duplicate reference or an inconsistent supplier invoice. This assumes no freight or previous invoices. The supplier is suspended before the return, so the calculation conveys no permission to approve or pay. There is no invoice write, real AP handoff, journal or payment in this test.
