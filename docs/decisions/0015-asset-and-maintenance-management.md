# Decision 0015 — Asset and Maintenance Management

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0004 (approval workflows), 0014 (central document management).

## Context

Each managed property contains physical assets and equipment that require identification, ownership and location tracking, maintenance planning, repair history, and cost oversight. Property teams need to handle day-to-day operations, while head office needs a consolidated view across the portfolio.

## Decision

Adopt a centralized asset and maintenance capability with property-level execution and central oversight.

### 1. Asset register and identity

- Maintain an asset register for company-owned or company-managed assets.
- Each asset should have a unique, stable identifier within the company.
- Support asset categories such as HVAC, elevators, kitchen equipment, laundry equipment, furniture, IT equipment, vehicles, safety systems, and other configurable types.
- Record relevant details such as description, manufacturer, model, serial number, acquisition date, purchase cost, supplier, warranty, expected useful life, status, and responsible department where available.
- Support QR codes or barcodes to identify an asset and open its authorized record.
- Do not require every metadata field for every asset category.

### 2. Location, custody, and assignment

- Track the property, building, floor, room, department, or storage location where an asset is assigned, to the level of detail configured by the company.
- Record the responsible custodian or team where applicable.
- Support transfers between departments, locations, and properties through an authorized transfer workflow.
- Keep a history of assignments, custody changes, and transfers.
- A transfer must not silently change accounting ownership or fixed-asset book values.

### 3. Asset lifecycle and status

- Support configurable lifecycle states such as planned, in service, under maintenance, temporarily unavailable, retired, disposed, lost, or written off.
- Record commissioning, inspections, maintenance, incidents, and decommissioning events.
- Require authorized users and documented reasons for retirement, disposal, loss, or write-off.
- Preserve historical records after an asset is retired or disposed.
- Asset operational status is distinct from its financial/accounting status.

### 4. Warranty, supplier, and documents

- Link assets to suppliers, purchase records, warranties, manuals, invoices, inspection reports, and related documents.
- Track warranty coverage and expiry dates.
- Use the central Document Management capability for files rather than creating an isolated document repository.
- Provide configurable reminders for warranty expiry and required inspections.

### 5. Maintenance requests and work orders

- Authorized staff may submit maintenance requests for an asset or a property location.
- Requests should capture the issue, priority, description, reporter, time reported, affected location, and supporting photos or documents where permitted.
- Support triage, assignment, approval where required, scheduling, execution, review, and closure.
- Convert approved requests into work orders.
- Work orders may be assigned to internal technicians, teams, or approved external contractors.
- Record diagnosis, work performed, parts and materials used, labor time, downtime, costs, and completion evidence where applicable.
- Keep request, work-order, and asset histories linked.

### 6. Preventive and recurring maintenance

- Support maintenance plans based on calendar intervals, usage or meter readings, and inspection schedules where the asset supports them.
- Allow templates by asset category and property.
- Generate upcoming tasks and work orders according to configured rules.
- Support configurable checklists and inspection results.
- Record missed, delayed, completed, and deferred maintenance with reasons.
- Do not hard-code maintenance intervals or service thresholds.

### 7. Spare parts and materials

- Support recording spare parts and consumables used in maintenance.
- Where inventory integration exists, reserve and issue parts through the relevant inventory workflow rather than maintaining conflicting stock balances.
- Record quantities, units, source, and costs used by each work order.
- Initial delivery may record parts usage without requiring a complete spare-parts warehouse module.

### 8. External contractors and service providers

- Support assigning work to approved external maintenance providers.
- Record provider details, service scope, quotations, approvals, service reports, invoices, and performance history.
- External provider access, if introduced, must be limited to explicitly assigned work and information.
- Contractor invoices and payments follow procurement and finance approval workflows; closing a work order does not itself authorize payment.

### 9. Roles and central oversight

- Property teams manage local asset records and routine maintenance within their delegated scope.
- Property engineering or maintenance managers coordinate local requests, schedules, technicians, and work orders.
- Head-office teams may define standards, templates, and policies and review portfolio-wide performance within their authority.
- Central oversight does not automatically grant unrestricted access to every property action or sensitive record.
- Approval limits and separation of duties follow the company's configured approval matrix.

### 10. Cost tracking and reporting

- Track acquisition cost where available, maintenance labor, parts, contractor costs, downtime, and other relevant operational costs.
- Provide reports by company, property, asset category, asset, department, contractor, and time period.
- Support measures such as maintenance spend, overdue preventive maintenance, open work orders, repeat failures, downtime, and asset availability.
- Operational cost records must not be confused with depreciation, capitalization, impairment, or fixed-asset accounting entries.
- Accounting treatment remains governed by the finance and fixed-asset accounting policies.

### 11. Audit and controls

- Audit asset creation, edits to key attributes, transfers, status changes, maintenance-plan changes, work-order assignments, approvals, parts usage, and closure.
- Record actor, timestamp, affected record, and reason where required.
- Restrict deletion of assets and work history; prefer retirement or archival while preserving audit history.
- Sensitive locations and safety-related equipment may require additional access and approval controls.

### 12. Initial delivery boundary

The initial implementation should prioritize:
- Asset register, categories, identifiers, QR/barcode lookup, and location assignment.
- Asset documents, supplier and warranty links.
- Maintenance requests and work orders.
- Basic preventive maintenance schedules and reminders.
- Parts and labor usage recording.
- Property-level workflows and central reporting.

Advanced IoT telemetry, automated meter integrations, predictive maintenance, vendor-specific equipment integrations, and a full spare-parts warehouse are future capabilities, not prerequisites for the initial release.

## Consequences

- Each property can manage its equipment and day-to-day maintenance while head office gains a consolidated portfolio view.
- Asset movements, work history, warranties, and maintenance costs become traceable.
- The system can later connect maintenance consumption to inventory and maintenance expenditure to accounting without duplicating source-of-truth records.

## Open questions for later decisions

- Which asset categories and required fields are mandatory for the company's properties?
- Which assets are owned, leased, or managed on behalf of another party, and how should each be represented?
- What are the approval thresholds for purchases, transfers, repairs, disposal, and contractor work?
- Which preventive maintenance schedules and safety inspections are legally or operationally required?
- Which inventory module will supply spare-parts balances and costing?
- What accounting policies apply to capitalization, depreciation, impairment, and disposal?
- Which QR/barcode format and mobile scanning workflow should be used?
- Are meter readings, IoT sensors, or vendor integrations required for any equipment?
