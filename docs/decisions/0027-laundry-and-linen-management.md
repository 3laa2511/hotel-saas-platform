# Decision 0027 — Laundry and Linen Management

- Status: Approved for product blueprint
- Scope: Central linen governance with property-level laundry operations
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, hardware procurement, external integrations, or production changes authorized

## Decision

The platform will include a Laundry and Linen Management module to manage linen, towels, uniforms, laundry workflows, quality, losses, and related costs across the company's properties. Head Office will oversee standards, shared catalogues, portfolio reporting, and supplier relationships. Each property will manage its own linen stock, issue/return activity, laundry batches, internal laundry operations, and outsourced laundry handoffs within assigned permissions.

The module will support both an in-house laundry and an external laundry provider, including a mixed model where different categories or properties use different arrangements. No particular laundry equipment, barcode/RFID technology, or external provider is assumed.

## Functional scope

### 1. Linen and textile catalogue
- Maintain a shared catalogue of linen and textile items, including bed sheets, pillowcases, duvet covers, towels, bathrobes, pool/beach towels, table linen, staff uniforms, and other configurable categories.
- Define item specifications such as size, material, color, quality/grade, unit of measure, standard par level, expected useful life, and replacement criteria.
- Support property-specific variants while preserving shared item identifiers for portfolio reporting.
- Distinguish reusable linen assets from consumables and disposable supplies.
- Link purchasing specifications and supplier references to Procurement and Inventory rather than duplicating their master records.

### 2. Linen stock by property and location
- Track quantities by property, warehouse, linen room, floor, department, outlet, laundry area, and other configured locations.
- Support statuses such as clean/available, issued/in-use, soiled awaiting collection, in wash, drying, ironing/finishing, quality inspection, ready for dispatch, in transit, quarantined, damaged, condemned, and missing.
- Maintain a stock movement ledger with source, destination, quantity, actor, timestamp, batch/reference, and reason.
- Support minimum/maximum stock and par-level targets by property, room type, occupancy pattern, department, or service standard.
- Show available, issued, in-process, in-transit, quarantined, and written-off quantities separately.
- Avoid counting the same items as available at two locations or process stages.

### 3. Issue, return, and exchange workflows
- Record linen issue to Housekeeping, guest rooms, F&B outlets, spa, pool, events, and other approved departments.
- Support clean-for-soiled exchanges, department returns, top-ups, emergency issues, and controlled transfers between linen rooms.
- Record quantities by item, location, department, shift, and responsible staff member.
- Allow authorized browser-based scanning or manual item/quantity selection; barcode/RFID support remains optional future capability.
- Reconcile expected returns against actual returns and create discrepancy tasks for missing or damaged items.
- Link room-turnover and housekeeping demand to occupancy and room status without automatically issuing unverified quantities.

### 4. Laundry batch processing
- Create laundry batches with batch reference, property, source department/location, item categories, quantities, collection time, expected completion, and responsible party.
- Track processing stages such as collected, received, sorted, washing, drying, ironing/finishing, inspection, ready, dispatched, and received back.
- Record wash programme or handling instructions by textile category where configured.
- Support partial batch completion and partial returns.
- Record rejected loads, rewash, quality failures, contamination concerns, and processing delays.
- Maintain traceability from the source issue/collection to returned quantities and final disposition.
- Do not assume automated machine telemetry or chemical dosing integrations.

### 5. In-house laundry operations
- Track internal laundry workload, capacity, shifts, equipment availability, processing queues, and turnaround times.
- Link washers, dryers, ironing equipment, and other machinery to Asset & Maintenance.
- Record machine downtime and maintenance impact on laundry capacity.
- Track authorized operating procedures, cycle completion, quality checks, and rewash reasons.
- Support operational metrics such as throughput, cycle time, backlog, and output by shift.
- Do not treat machine-reported data as authoritative until any future integration is validated.

### 6. Outsourced laundry providers
- Maintain provider details, service scope, contact persons, contract references, pricing terms, service-level expectations, and approved item handling instructions.
- Record dispatch manifests and provider acknowledgements by batch and item/quantity.
- Record returns, shortages, damage, rejected items, rewash, disputes, and supporting evidence.
- Support reconciliation of sent, acknowledged, returned, accepted, damaged, and missing quantities.
- Link supplier invoices and approved charges to Procurement and Finance.
- Support provider performance reports such as turnaround time, shortage rate, damage rate, quality failures, and cost.
- Do not assume provider portal access or direct system integration.

### 7. Quality, hygiene, and handling
- Configure quality inspection checklists for cleanliness, stains, odor, damage, finishing, folding, and other approved criteria.
- Support pass, rewash, quarantine, repair, and condemn decisions with reason, reviewer, timestamp, and evidence.
- Track special handling categories and approved hygiene/contamination procedures.
- Preserve batch and item-category traceability where a hygiene or contamination incident requires investigation.
- Keep procedures and inspection standards configurable and subject to qualified operational and applicable legal review.
- The system does not certify hygiene, infection control, or regulatory compliance by itself.

### 8. Damage, loss, retirement, and replacement
- Record damaged, stained, torn, missing, contaminated, and end-of-life items with reason, quantity, location, responsible process, and evidence where appropriate.
- Distinguish normal wear, accidental damage, provider-caused damage, guest-related loss, unexplained shortage, and other configured reasons.
- Support inspection and approval before write-off or replacement.
- Track condemned items separately so they cannot return to available stock.
- Link replacement demand to Inventory and Procurement.
- Support periodic physical counts and reconciliation against ledger balances.
- Preserve original movement history; corrections use auditable adjustments rather than silently changing quantities.

### 9. Linen par levels and demand planning
- Define target par levels by property, room type, occupancy, service frequency, outlet, and operating model.
- Calculate suggested requirements using room inventory, occupied rooms, expected turnover, event demand, laundry turnaround, and safety stock where reliable data exists.
- Show shortages and excess stock and recommend transfers or replenishment.
- Suggestions do not automatically create purchase orders or stock transfers.
- Allow managers to review and approve adjustments to par levels with effective dates and reasons.

### 10. Cost and financial tracking
- Track laundry processing cost by item, kilogram/load, batch, provider, property, and department where source data supports it.
- Track internal operating cost inputs such as labor, utilities, chemicals, and equipment allocation only where approved data is available.
- Compare internal laundry cost with outsourced service cost without assuming one is always cheaper.
- Link provider invoices, purchase orders, and approved expenses to Procurement and Finance.
- Provide cost-per-occupied-room, cost-per-guest, cost-per-item, and other approved metrics with documented calculation methods.
- Do not create a separate accounting ledger or duplicate Finance postings.

### 11. Central and property dashboards
- Head Office dashboards: linen quantities and par coverage across properties, provider performance, loss/damage rates, laundry cost, turnaround, quality failures, and replenishment needs.
- Property dashboards: clean available stock, issued/soiled quantities, active batches, expected returns, shortages, quality inspection queue, and overdue provider returns.
- Department dashboards: issue/return history and authorized consumption or usage summaries.
- Provide drill-down to movements, batches, provider manifests, inspection outcomes, and adjustments for authorized users.

### 12. Web-only delivery
All laundry and linen functions will be delivered in the same responsive web application. Staff may use desktop, tablet, or mobile browsers to record issues, returns, batch handoffs, inspections, and counts. No native iOS/Android application is part of the product scope.

## Core data and workflow rules

- Linen catalogue and stock balances must integrate with the central Inventory and Warehouse module; no duplicate stock source of truth.
- Asset records for laundry machinery remain owned by Asset Management; maintenance work orders remain owned by Asset & Maintenance.
- Every stock change must be represented by a traceable movement, receipt, issue, return, transfer, count adjustment, or approved write-off.
- Laundry processing is a custody/status workflow and must not silently create or destroy stock.
- Quantities sent to external providers, acknowledged by them, returned, accepted, damaged, and missing must reconcile explicitly.
- Items in process, in transit, quarantined, or condemned must not be counted as clean available stock.
- Corrections, write-offs, and provider disputes require reasons and audit history.
- Finance remains authoritative for invoices, expenses, payments, and accounting entries.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Separate linen issue/return, batch verification, quality approval, provider dispatch/receipt reconciliation, stock adjustment, and write-off permissions as appropriate.
- Require approval for material stock adjustments, condemnations, disputed provider shortages, and changes to par levels where configured.
- Record actor, timestamp, location, item, quantity, batch, reason, evidence, and approval history.
- Restrict provider contracts, cost data, employee accountability records, and sensitive incident evidence to authorized users.

## Integrations and boundaries

- Integrate with Inventory and Warehouse for item catalogue references, stock locations, transfers, counts, and replenishment.
- Integrate with Housekeeping for room turnover, room readiness, linen demand, and department issue/return workflows.
- Integrate with F&B and Events for outlet, banquet, and table-linen demand where applicable.
- Integrate with Procurement and Finance for provider contracts, purchase orders, invoices, costs, and approved payments.
- Integrate with Asset & Maintenance for laundry equipment, downtime, inspections, and repair work orders.
- Future barcode/RFID, weighing scales, laundry machine telemetry, chemical dosing, and provider system connections require separate technical, privacy, security, and commercial decisions.
- This module does not replace inventory accounting, provider billing systems, equipment controls, or qualified hygiene procedures.

## Open decisions before implementation

1. Which textile categories and item specifications are needed at each property.
2. Whether linen is company-owned, leased, provider-owned, or mixed by category.
3. In-house versus outsourced laundry model per property and category.
4. Stock locations, custody boundaries, exchange rules, and responsible roles.
5. Par-level formulas, safety stock, replenishment approvals, and demand inputs.
6. Laundry batch sizes, collection schedules, turnaround targets, and partial-return handling.
7. Provider contracts, pricing units, manifests, acknowledgements, disputes, and service levels.
8. Quality and hygiene checklists, quarantine rules, and qualified approval requirements.
9. Damage/loss categories, write-off thresholds, evidence, and accountability policy.
10. Internal cost allocation and comparison methodology.
11. Barcode/RFID or machine integrations, hardware, and network requirements if needed.
12. Physical counting frequency, reconciliation, and audit reporting.
13. Data retention, access boundaries, and any staff/guest personal-data implications.

## Consequences

This decision establishes Laundry and Linen product scope only. It does not authorize implementation, schema changes, database migrations, equipment or RFID procurement, provider connections, external integrations, production changes, or hygiene/regulatory compliance claims. Those require subsequent detailed decisions and explicit approval.
