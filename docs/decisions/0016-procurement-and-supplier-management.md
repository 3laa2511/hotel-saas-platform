# Decision 0016 — Procurement and Supplier Management

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0004 (approval workflows), 0014 (central document management), 0015 (asset and maintenance management).

## Context

The company needs a controlled procurement process that combines portfolio-wide purchasing leverage and supplier governance with the ability of each property to meet day-to-day operational needs. Procurement must connect to inventory, receiving, finance, and asset management without creating duplicate or conflicting records.

## Decision

Adopt a hybrid centralized and property-level procurement model. Head office governs supplier relationships, strategic sourcing, shared contracts, and high-value purchasing within delegated authority. Properties may initiate requests and make permitted local purchases under configured controls.

### 1. Purchase requisitions

- Authorized employees may create purchase requisitions for their property, department, or head-office function.
- A requisition should capture requested items or services, specifications, quantity, unit of measure, required-by date, business justification, delivery location, estimated cost, and budget reference where available.
- Requisitions may be linked to stock replenishment, maintenance work orders, operating needs, approved projects, or asset acquisition.
- Requisitions follow configurable review and approval workflows based on scope, category, budget, value, and delegated authority.
- Approval of a requisition authorizes the next procurement step; it does not itself create a supplier commitment or authorize payment.

### 2. Procurement operating model

- Central Procurement may coordinate sourcing, supplier negotiations, framework agreements, preferred supplier lists, and purchases intended for multiple properties.
- Property teams may request and execute local purchases within explicitly delegated limits and approved supplier/category policies.
- The company may designate categories that must be sourced centrally, categories eligible for local purchasing, and categories requiring specialist review.
- Central coordination does not automatically mean every purchase must be physically delivered to or paid for by head office.
- Local purchasing authority, approval limits, and exceptions must be configurable and auditable.

### 3. Supplier master and qualification

- Maintain a shared supplier register with legal/business name, contact details, addresses, supplied categories, tax or registration references where applicable, payment terms, currency where applicable, and status.
- Support supplier onboarding, due diligence, approval, suspension, and reactivation workflows.
- Record supplier documents, licences, insurance, contracts, certificates, and expiry dates through the central Document Management capability.
- Allow supplier relationships to be shared across properties or restricted to approved scopes.
- Avoid duplicate supplier records where possible; support controlled merging or linking while preserving transaction history.
- Supplier qualification criteria and required documents must be configurable and jurisdiction-aware.

### 4. Requests for quotation and bid comparison

- Support requests for quotations (RFQs) sent to one or more suppliers.
- Record quoted items, specifications, quantities, prices, taxes where applicable, delivery charges, lead times, validity, payment terms, and supplier conditions.
- Provide side-by-side comparisons based on price, quality, delivery, warranty, service, and other configurable criteria.
- Allow documented single-source or emergency procurement exceptions with reasons and required approvals.
- A quotation or comparison recommendation does not automatically award the purchase.

### 5. Purchase orders and contracts

- Generate purchase orders (POs) from approved requisitions and supplier selections.
- Record supplier, delivery location, line items, quantities, agreed prices, currency, taxes/charges where applicable, delivery schedule, terms, and authorized approvers.
- Support partial deliveries, amendments, cancellations, and closure with full history.
- Contracted or recurring purchasing may use approved framework agreements or contracts.
- Changes to quantities, prices, supplier, or material terms after approval must follow configured change approval rules.
- A PO is a procurement commitment and must remain distinct from invoice approval and payment execution.

### 6. Receiving and inspection

- Record goods receipts and service confirmations against the relevant PO or approved direct-purchase process.
- Support full and partial receipts, over/short deliveries, damaged goods, rejected items, and quality inspection.
- Capture received quantities, dates, receiving location, receiver, batch/serial/expiry information where relevant, and supporting evidence.
- Accepted goods may be posted to the relevant inventory location through the inventory workflow.
- Capital equipment may be linked to or create an asset record through the asset-management workflow.
- Receiving goods does not itself approve the supplier invoice or trigger payment.

### 7. Invoice matching and finance handoff

- Link supplier invoices to purchase orders, receipts, service confirmations, and supplier records.
- Support configurable two-way or three-way matching, tolerance rules, discrepancy handling, and exception approvals.
- Distinguish invoice receipt, validation, approval, accounting posting, and payment.
- Duplicate invoice checks and supplier statement reconciliation should be supported.
- Finance owns accounting treatment and payment authorization under its own controls.
- Do not assume a tax regime, invoice format, withholding rule, or payment rail until the applicable jurisdiction and finance policy are confirmed.

### 8. Inventory and inter-property supply

- Purchases intended for stock must be received into the appropriate warehouse or property inventory location.
- Transfers between central warehouse and properties must use the inventory transfer workflow with dispatch and receipt confirmation.
- Direct-to-property purchases may be received locally where policy allows.
- Procurement must not maintain a separate stock balance that conflicts with the inventory module.
- Reorder suggestions may be informed by stock levels, consumption, forecasts, and approved par levels, but do not create purchase commitments without authorization.

### 9. Emergency and local purchasing

- Support emergency procurement paths with configurable limits, reasons, and post-event review where policy permits.
- Record who requested, approved, selected the supplier, received the goods/services, and confirmed the invoice.
- Emergency handling must not bypass required legal, safety, or financial controls.
- Local purchases must be visible to central procurement and finance according to their permissions.

### 10. Supplier performance and risk

- Record delivery timeliness, fulfilment accuracy, quality issues, returns, warranty performance, service response, and documented feedback.
- Provide supplier scorecards and reports across properties.
- Supplier ratings should be evidence-based and traceable to transactions or reviewed assessments.
- Supplier suspension or removal follows an authorized workflow and must not silently erase open orders, invoices, or historical transactions.

### 11. Roles, segregation of duties, and audit

- Separate requisition creation, approval, supplier selection, PO issuance, receiving, invoice approval, and payment execution according to configured company policy.
- Self-approval is prohibited by default unless an explicitly approved policy exception applies.
- Central and property users see and act only within their assigned scopes.
- Audit requisition changes, approvals, RFQs, supplier selection, PO changes, receipts, returns, invoice matching, exceptions, and supplier status changes.
- Record actor, timestamp, reason, and relevant before/after values for material changes.

### 12. Reporting

- Provide reports by company, property, department, category, supplier, contract, requisition, PO, receipt, and period.
- Include spend by category and property, committed versus actual spend, purchase cycle time, supplier performance, outstanding deliveries, invoice discrepancies, and local-versus-central purchasing.
- Consolidated reporting must respect access permissions and approved financial definitions.

### 13. Initial delivery boundary

The initial implementation should prioritize:
- Purchase requisitions and approval routing.
- Shared supplier register and supplier documents.
- RFQs and quote comparison.
- Purchase orders and change history.
- Goods receipt and service confirmation.
- Finance invoice handoff and basic matching.
- Property and central procurement reports.

Supplier portals, automated e-sourcing, advanced demand forecasting, electronic signatures, and external ERP/provider integrations are future capabilities, not prerequisites for the initial release.

## Consequences

- Properties retain operational responsiveness while the company benefits from central sourcing and supplier governance.
- Procurement, inventory, asset management, and finance remain connected but retain clear ownership of their respective records and controls.
- The company gains traceability from request through supplier selection, order, receipt, invoice, and payment.

## Open questions for later decisions

- What are the monetary approval thresholds and delegated local purchasing limits?
- Which categories must be purchased centrally and which may be purchased locally?
- Which supplier qualification documents and compliance checks are mandatory?
- What are the budget-control rules, including budget reservation and overspend exceptions?
- Which currencies, tax rules, invoice requirements, and payment terms apply?
- What are the inventory valuation, receiving, returns, and inter-property transfer policies?
- Which emergency procurement exceptions are permitted and who reviews them?
- Are supplier self-service portals, e-invoicing, or external procurement integrations required?
