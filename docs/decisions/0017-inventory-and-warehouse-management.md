# Decision 0017 — Inventory and Warehouse Management

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0014 (central document management), 0015 (asset and maintenance management), 0016 (procurement and supplier management).

## Context

The company needs reliable stock visibility across its central warehouse, individual properties, and operational departments. Inventory movements must be traceable from procurement and receiving through storage, issue, transfer, consumption, return, count, and adjustment. The system must provide accurate quantities and cost information without confusing consumable stock with fixed assets.

## Decision

Adopt a multi-location inventory and warehouse capability consisting of a company central warehouse, property-level warehouses, and configurable sub-stores or stock locations within properties. Support controlled transfers and consolidated portfolio visibility.

### 1. Warehouse and location structure

- Support a central company warehouse and multiple property warehouses.
- Each property may configure one or more sub-stores or stock locations for departments such as kitchen, housekeeping, engineering/maintenance, laundry, and other operational areas.
- Support additional storage locations, rooms, shelves, or bins where useful.
- Each stock balance must be associated with a specific item and stock location.
- Warehouse and location creation, activation, closure, and access must follow delegated permissions.
- The system should support properties that do not use every possible department or sub-store.

### 2. Item and catalogue master

- Maintain a shared item catalogue with configurable categories and subcategories.
- Record item name, description, SKU or internal code, barcode where applicable, base unit of measure, alternative units and conversion factors, and relevant tracking attributes.
- Support consumables, food and beverage, cleaning supplies, linen, guest amenities, maintenance materials, spare parts, and other configurable stock categories.
- Distinguish stock items from fixed assets and non-stock services.
- Support property-specific item availability and approved substitutions without creating unnecessary duplicate catalogue records.
- Do not assume every item requires batch, serial, or expiry tracking.

### 3. Units, packaging, and conversions

- Support units such as piece, pack, box, kilogram, gram, litre, and other configurable units.
- Allow controlled conversion between purchasing, storage, and issuing units.
- Preserve the entered transaction unit and its conversion to the item's base stock unit.
- Prevent incompatible or ambiguous unit conversions.
- Changes to conversion rules must not silently rewrite historical transactions or stock balances.

### 4. Stock balances and movement ledger

- Maintain stock balances by item, warehouse, and location.
- Record every stock movement as a traceable transaction, including receipt, issue, transfer, return, count adjustment, write-off, and other approved movement types.
- Do not allow users to directly overwrite on-hand quantities; corrections must be represented by authorized movements.
- Keep a movement ledger with actor, timestamp, source, destination, quantity, unit, cost reference, reason, and related document or business transaction.
- Support available, reserved, quarantined, damaged, and other configurable stock states where needed.
- Prevent negative stock by default; any permitted exception must be explicitly configured, authorized, and audited.
- Stock balances should be derived from or reconciled against the authoritative movement records.

### 5. Receiving and procurement integration

- Receive purchased stock against approved purchase orders and receiving records from Decision 0016.
- Support full and partial receipts, accepted and rejected quantities, damaged goods, and discrepancies.
- Capture supplier, delivery date, batch/lot, serial number, expiry date, and other attributes where relevant.
- Accepted quantities update the designated stock location through the receiving workflow.
- Direct purchases may be received locally when procurement policy allows.
- A receipt must not create a duplicate inventory movement if the same receipt is retried or imported again.

### 6. Issues, consumption, and returns

- Departments may submit stock requests for operational needs.
- Support review, approval, reservation, picking, issue, and confirmation according to configurable workflow.
- Record the requesting department, receiving person, issuing location, quantity, purpose, and related cost centre or operation where applicable.
- Support returns of unused or unsuitable items, with inspection and stock-state handling.
- Distinguish stock issued to a department from stock actually consumed where the workflow needs that distinction.
- Department consumption reports should use recorded issues/consumption rules and must not assume every issue equals immediate consumption.

### 7. Inter-warehouse and inter-property transfers

- Support transfer requests between central warehouse, property warehouses, and sub-stores.
- A transfer should have distinct request, approval, dispatch, in-transit, receipt, discrepancy, and completion states as applicable.
- Reduce available stock at dispatch and recognize destination stock only according to the configured in-transit/receipt policy; do not count the same units as available at both locations.
- Support partial receipt, damaged or missing quantities, rejection, and return-to-origin workflows.
- Record sender, carrier or responsible person where relevant, dispatch and receipt timestamps, and supporting evidence.
- Transfers must preserve source and destination history and must not be treated as procurement purchases by default.

### 8. Batch, expiry, and rotation controls

- Support batch or lot tracking for configured item categories.
- Support expiry or best-before dates where applicable.
- Support FIFO (first-in, first-out) and FEFO (first-expiry, first-out) issuing suggestions according to item policy.
- Provide alerts for approaching expiry, expired stock, and items requiring quarantine.
- Prevent expired or quarantined stock from normal issue unless an explicitly authorized exception applies.
- Do not force batch or expiry tracking on items that do not need it.

### 9. Replenishment and stock planning

- Configure minimum stock, maximum stock, reorder point, safety stock, and preferred replenishment quantity by item and location where needed.
- Generate low-stock and replenishment suggestions based on balances, reservations, consumption, lead time, and configured rules.
- Suggestions may generate draft purchase requisitions or transfer requests but must not create supplier commitments automatically.
- Support periodic stock planning and property-specific par levels.
- Avoid hard-coded replenishment thresholds or consumption assumptions.

### 10. Stock counts and adjustments

- Support full, cycle, spot, and surprise stock counts.
- Allow counts by warehouse, location, category, or selected items.
- Support blind counts where counters do not see expected quantities.
- Record counted quantities, variance, reason, counter, reviewer, and approval.
- Material adjustments require approval according to configurable thresholds and separation-of-duties rules.
- Preserve the count snapshot and adjustment history; never silently overwrite prior ledger movements.
- Support recounts and investigation of unexplained variances.

### 11. Costing and finance integration

- Record stock acquisition and movement cost references.
- Support a configurable inventory valuation method, to be selected and validated with finance before production accounting is enabled.
- Preserve landed-cost components such as freight or handling where the approved costing policy requires them.
- Distinguish physical quantity movements from accounting postings.
- Inventory issues, consumption, waste, transfers, and valuation changes may feed finance through controlled posting workflows.
- Do not hard-code FIFO, weighted average, or another accounting valuation method as the company's final policy in this decision.
- Inter-property transfers must follow the approved accounting treatment and must not duplicate company-wide inventory value.

### 12. Waste, damage, and write-offs

- Support recording expired, spoiled, damaged, contaminated, missing, or otherwise unusable stock.
- Capture quantity, reason, location, responsible reviewer, evidence, and approval.
- Support quarantine pending inspection and authorized disposal or write-off.
- Write-offs and material losses follow configured approval and finance controls.
- Maintain waste and variance reporting by property, department, item, and period.

### 13. Roles, controls, and audit

- Separate catalogue administration, requisition, approval, receiving, issuing, counting, adjustment, and stock administration permissions.
- Apply company, property, warehouse, and department scopes.
- Users must not approve their own material adjustments by default.
- Audit stock movement creation, reversals, approvals, transfers, counts, cost changes, item master changes, and permission changes.
- Preserve historical movement records; corrections should use linked reversals or compensating movements rather than deletion.
- Central teams may view consolidated inventory within their assigned authority; property users remain scoped to their authorized locations.

### 14. Reporting

- Provide stock-on-hand, available, reserved, quarantined, and in-transit views.
- Report inventory value using the approved valuation policy.
- Provide movement history, consumption, replenishment, transfer, expiry, waste, stockout, and variance reports.
- Compare usage and costs by property, department, item, and period.
- Provide consolidated portfolio reporting while preserving location and authorization boundaries.

### 15. Initial delivery boundary

The initial implementation should prioritize:
- Shared item catalogue, units, and conversion controls.
- Central, property, and sub-store location hierarchy.
- Stock ledger and balance tracking.
- Purchase receiving, departmental issue, returns, and inter-location transfers.
- Basic batch/expiry support for selected categories.
- Stock counts, approvals, and adjustments.
- Reorder alerts and procurement handoff.
- Basic consumption, movement, and variance reporting.

Advanced demand forecasting, automated vendor replenishment, IoT scales, kitchen recipe costing, and external warehouse integrations are future capabilities and are not prerequisites for the initial release.

## Consequences

- The company gains a unified view of stock across the portfolio while allowing each property to manage its own operational stores.
- Procurement, inventory, maintenance, and finance share consistent references without maintaining conflicting quantities or duplicate transaction records.
- Every material stock change is traceable to an authorized business event.
- Costing and accounting policies remain configurable until confirmed by the company's finance and applicable legal advisers.

## Open questions for later decisions

- Which item categories require batch, serial, expiry, temperature, or other traceability?
- Which inventory valuation method and landed-cost rules will finance approve?
- What are the approval thresholds for stock issues, transfers, write-offs, and count variances?
- Which units and conversion standards will be used for each catalogue category?
- What is the exact in-transit and partial-transfer accounting/availability policy?
- Which departments require dedicated sub-stores and which may issue directly from a property warehouse?
- Are recipe/BOM consumption and food-cost controls required in the initial hotel operations scope?
- What are the required stock-count frequencies and blind-count policies?
