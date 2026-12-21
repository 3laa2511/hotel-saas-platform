# Live purchase receipts and café stock allocation

## Purchase-to-stock
- The existing requisition approval, funding reservation and sourcing handoff remain authoritative. The new live order requires a sourcing requisition, an eligible supplier for the same hotel, a supplier quotation reference, and prices for exactly the committed lines. Order total is bounded by the reserved amount; no second financial commitment is created.
- A separate authorized manager approves/rejects an order. One non-rejected order per requisition prevents duplicate issuance.
- Record each delivery line with remaining order quantity, received and accepted quantities, the delivery-note reference, inspection reason, location and lot/expiry where tracked. A separate manager approves/rejects the receipt. Only accepted units are converted using the requisition's approved conversion snapshot and posted in the single physical ledger. Partial receipts are supported. Pending receipts reserve remaining receipt capacity. Items rejected at inspection do not enter stock; café items accepted into stock cannot be returned to suppliers.
- The company stock lock serializes receipt approvals and movement posting. Immutable action keys make retransmission idempotent.
- This is a funded-order and physical-receipt slice. It does not provide full RFQ/quotation comparison, approved order amendment/cancellation, supplier credit, invoice matching, AP posting or disposal accounting; the existing funded amount stays reserved. Receipt correction and any potential credit must follow a separate approved financial workflow.

## Café
- Create catalogue items in the existing guest-service menu; in Inventory, a hotel or company manager saves a versioned recipe with 1–20 unique café consumable SKUs, real stock locations for that hotel and positive quantities in base units.
- Customer menu shows units currently possible from stock, independently from the guest's administrative order limit. No recipe or insufficient ingredients means unavailable. An open order reserves the exact quantities by earliest expiry (FEFO); an order requiring a manager exception reserves stock only once approved.
- A hold reduces net available quantity, but not physical custody. Every other ledger movement checks active café holds. Orders cannot overbook available stock; no separate stock ledger exists.
- Customer cancellation or staff rejection before preparation releases the order's own allocation automatically; no physical debit occurred. Staff must press **Start preparation and dispatch** before preparing the order. That transition finalizes the exact ingredient debit atomically; failure to deliver afterwards is consumed stock, not a restock of potentially used food.
- The recipe version and lot allocation are retained permanently. A dispatched recipe order must never also be manually reconciled to stock. Existing delivered legacy orders retain manual reconciliation; no historical deductions are invented.
- Existing physical stock starts at zero in staging; configure items/locations, receipt and recipes before using ordering. Existing guest payments remain handled by reception.
- Staging migrations 115–117 install the workflow without creating purchase, recipe, receipt or ledger data. Deployment to production is separate.
