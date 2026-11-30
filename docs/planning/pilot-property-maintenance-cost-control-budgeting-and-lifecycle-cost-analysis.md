# Pilot Property Maintenance Cost Control, Budgeting & Lifecycle Cost Analysis

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property maintenance budgets, work-order costs, labor, spare parts, external services, asset lifecycle decisions, and management reporting  
**Related decisions:** 0004 (approval workflows and financial thresholds), 0009 (payroll and compensation), 0015 (asset and maintenance), 0016 (procurement and suppliers), 0017 (inventory and warehouses), 0023 (finance and accounting), 0024 (revenue and rate management), 0026 (facilities and energy), 0043 (business intelligence), 0045 (security and privacy), 0119 (refurbishment and renovation), 0120 (FF&E lifecycle), and the pilot preventive-maintenance and maintenance-workforce decisions.  
**Product surface:** One responsive browser-based Web Application; no native mobile application.  
**Scope boundary:** Financial-control and management-design decision only. No live budget, purchase, commitment, invoice, payment, accounting entry, asset valuation, database schema, migration, production Supabase change, implementation, deployment, or launch is authorized.

## 1. Purpose

Establish a controlled and auditable model for planning, estimating, approving, recording, analyzing, and reporting maintenance costs at the pilot property.

The model must help management understand:
- What maintenance is expected to cost.
- What has been requested, estimated, approved, committed, received, invoiced, and paid.
- Which assets and systems consume the most maintenance resources.
- Whether preventive maintenance reduces avoidable corrective cost and downtime.
- When repair is economically reasonable versus replacement or refurbishment.
- How maintenance expenditure affects room availability and property operations.

Cost visibility must not encourage unsafe deferral, premature closure, low-quality substitutions, or avoidance of necessary work.

## 2. Financial source-of-truth principles

1. **Finance owns the books:** Finance & Accounting (0023) is the authoritative source for budgets where configured, commitments, accounts payable, invoices, payments, cost allocation, depreciation, capitalization, and posted accounting entries.
2. **Maintenance owns operational cost context:** Asset & Maintenance (0015) owns maintenance plans, work orders, operational estimates, work scope, asset history, and maintenance-related cost references.
3. **Procurement owns purchasing:** Procurement & Supplier Management (0016) owns supplier selection, quotations, purchase requisitions, purchase orders, and procurement approvals.
4. **Inventory owns stock movement:** Inventory & Warehouse (0017) owns spare-parts stock balances, reservations, issues, returns, transfers, and adjustments.
5. **HR owns employee compensation inputs:** HR (0005–0009) owns employee records, attendance, approved payroll inputs, and compensation policy. Maintenance task time is not automatically payable payroll time.
6. **No duplicate financial ledgers:** Maintenance may display linked cost summaries but must not create parallel stock, supplier invoice, payable, payment, payroll, or general-ledger records.
7. **Lifecycle costs are analytical:** Total cost of ownership (TCO) and repair-versus-replace analysis are decision-support views; they do not replace Finance's asset accounting, depreciation, or capitalization rules.
8. **Immutable posted history:** Corrections to posted financial entries follow Finance's controlled reversal/adjustment process, not silent edits in Maintenance.
9. **Approval is not execution:** Approval, purchasing, receipt, invoice matching, payment, and accounting posting remain distinct lifecycle steps.
10. **No assumed accounting jurisdiction:** Tax, capitalization, depreciation, statutory reporting, and currency treatment require Finance and qualified local advice.

## 3. Cost taxonomy

Maintenance-related cost views may classify costs into the following categories, while retaining Finance's account mapping as authoritative:

### 3.1 Internal labor
- Technician and supervisor labor cost, using approved HR/Finance cost rates or allocations.
- Overtime and call-out costs where approved.
- Training or specialist competency costs where allocated to maintenance.
- Shared-service labor allocations where formally approved.

Maintenance may record operational effort or task time, but the financial valuation and payable treatment come from HR/Finance.

### 3.2 External labor and specialist services
- Contractor labor and service visits.
- Specialist testing, inspection, and certification.
- Emergency call-outs.
- Service contracts and scheduled visits.
- Approved travel or mobilization charges.

Supplier quotations and purchase orders remain in Procurement; invoice and payment status remain in Finance.

### 3.3 Spare parts and consumables
- Parts issued from property or central inventory.
- Consumables used during maintenance.
- Returns to stock and approved write-offs.
- Emergency purchases and approved substitutions.

Inventory transactions are the source for actual quantities and stock valuation. A work order may reference issued parts but cannot alter stock directly.

### 3.4 Equipment, tools, and rentals
- Equipment rental and specialist tools.
- Tool repair and calibration.
- Replacement tools and durable equipment.
- Costs that may qualify for asset treatment under Finance policy.

Do not assume every tool purchase is an expense or every durable item is capitalizable.

### 3.5 Facilities and utility-related maintenance
- Maintenance of building systems and plant.
- Service interruptions and restoration work.
- Approved testing, treatment, and specialist servicing.
- Related energy/water impact where reliably measured.

Facilities (0026) owns facilities and utility context; Finance owns accounting treatment.

### 3.6 Projects, refurbishment, and replacement
- Major refurbishment and renovation.
- Component replacement and system upgrades.
- Contractor projects and approved variations.
- Costs requiring project accounting or capitalization assessment.

Refurbishment and renovation scope remains governed by Decision 0119; FF&E lifecycle by Decision 0120. Finance determines expense versus capitalization.

## 4. Maintenance budget structure

The pilot should define a maintenance budget structure that can be viewed by:
- Operating company / portfolio.
- Property.
- Department or maintenance discipline.
- Cost category.
- Asset class or system.
- Preventive, corrective, emergency, and project work.
- Period and approved budget version.

A budget record should identify:
- Budget owner and responsible approver.
- Period, currency, and effective dates.
- Original approved budget.
- Approved revisions and transfers.
- Forecast amount and assumptions.
- Actual cost sourced from Finance.
- Commitments sourced from approved procurement/Finance records.
- Available balance calculated under Finance policy.
- Restrictions, exclusions, and funding source where applicable.

The platform must not assume a particular annual budget calendar, currency, allocation formula, or budget authority. The pilot owner and Finance must define these before operational use.

## 5. Budget lifecycle and change control

Budget states may include draft, under review, approved, active, frozen, closed, and superseded. Exact states and permissions must align with Finance's budget controls.

Budget governance should distinguish:
1. Budget request and justification.
2. Departmental review.
3. Finance review and consolidation.
4. Authorized approval under Decision 0004.
5. Publication of the approved budget version.
6. Controlled allocation or transfer.
7. Forecast updates.
8. Period close and variance review.

Budget revisions must preserve the original approved version and the history of changes, including reason, author, approver, effective date, and affected allocations.

No threshold or approval amount is invented here. Approval thresholds and delegation must be configured only after formal approval by the company.

## 6. Work-order estimate, approval, and actual cost

A maintenance work order may present an operational estimate containing:
- Labor effort estimate, without treating it as approved payroll.
- Expected spare parts and quantities.
- External service quotation references.
- Tool/equipment rental estimate.
- Expected downtime or room/area impact.
- Estimate assumptions, exclusions, and uncertainty.
- Estimate author, date, and version.

Cost lifecycle stages must remain distinct:
- **Estimated:** a planning figure, not an approved commitment.
- **Requested:** a spend or procurement request has been submitted.
- **Approved:** an authorized approver has approved the defined scope/amount under policy.
- **Committed:** an authoritative procurement/Finance record establishes a commitment.
- **Received/performed:** goods or services have been received or work performed and accepted as applicable.
- **Invoiced:** supplier invoice is recorded in Finance.
- **Paid:** payment is recorded by Finance.
- **Posted:** the accounting entry is posted in the ledger.

An approved estimate is not proof of purchase, receipt, invoice, payment, or accounting posting. Actual costs should be linked back to the work order using authoritative transaction references.

## 7. Approval controls and separation of duties

Use the configurable approval workflow and financial thresholds defined by Decision 0004. The pilot must formally determine:
- Which cost categories require approval.
- Who may request, review, approve, procure, receive, verify, invoice-match, pay, and post.
- Whether approvals depend on amount, risk, budget availability, emergency status, or work type.
- How conflicts of interest and self-approval are prevented.
- How emergency expenditure is documented and retrospectively reviewed where policy permits.

The same person must not bypass required separation of duties merely because they are the only person available in a shift. Emergency authority and subsequent review must be explicitly approved in policy.

No timeout may auto-approve expenditure. No technician, dispatcher, or maintenance manager gains financial approval authority solely by holding a maintenance role.

## 8. Budget availability and commitment control

Where Finance enables budget control, the platform may display:
- Approved budget.
- Approved budget revisions.
- Actual posted expenditure.
- Open commitments.
- Remaining available amount under the approved calculation.
- Pending requests not yet committed.
- Forecast to period end.

The exact available-balance formula belongs to Finance and must specify treatment of commitments, accruals, taxes, transfers, and period adjustments.

A budget warning is advisory unless Finance formally configures an enforcement rule. If a hard stop is approved, only designated authorized roles may grant an exception, with reason, scope, audit, and any required higher approval. Safety-critical work must not be suppressed by a budget warning; emergency spending follows the approved emergency financial-control procedure.

## 9. Cost allocation and shared assets

The pilot may need to allocate maintenance cost across:
- A specific room or asset.
- A building, floor, zone, or shared system.
- A department or operating outlet.
- Common areas and shared facilities.
- Portfolio-level central services.

Allocation methods must be approved by Finance and documented. Possible bases include direct identification, measured usage, service area, documented workload, or another justified method.

Do not arbitrarily distribute a shared-system cost equally across rooms or departments. Retain the original transaction and the allocation method/version so management can trace both the source and allocated view.

## 10. Preventive versus corrective maintenance cost analysis

Management reporting may compare:
- Planned preventive maintenance cost.
- Unplanned corrective maintenance cost.
- Emergency response and call-out cost.
- Repeat repair and rework cost.
- Downtime and operational impact.
- Parts consumption and stock-out delays.
- External specialist cost.

Comparisons must account for asset type, age, criticality, usage, service scope, and data completeness. A low preventive-maintenance spend is not automatically efficient; it may indicate missed tasks or deferred risk. A high corrective cost may reflect asset condition, operating environment, or one-off failures rather than poor technician performance.

No causal claim that PM savings occurred should be made without a suitable comparison method and adequate data.

## 11. Asset lifecycle cost and total cost of ownership

A lifecycle cost view may include, where reliable and relevant:
- Acquisition and installation cost.
- Commissioning and initial setup.
- Preventive maintenance.
- Corrective repairs and emergency call-outs.
- Spare parts and consumables.
- External service contracts and inspections.
- Energy or utility consumption attributable to the asset, if measured.
- Downtime and operational disruption estimates.
- Major refurbishment and component replacement.
- Decommissioning and disposal costs or proceeds.

The analytical view must state its time horizon, included/excluded cost categories, source records, currency, allocation method, and data completeness. It must distinguish actual amounts from estimates and assumptions.

Finance remains authoritative for capitalized asset cost, depreciation, impairment, disposals, and statutory accounting. The analytical TCO view must not rewrite those values.

## 12. Repair-versus-replace decision support

For significant repairs or replacement proposals, the platform may assemble a decision brief containing:
- Asset identity, age, condition, and criticality.
- Failure and maintenance history.
- Recent and forecast repair costs.
- Replacement purchase, installation, commissioning, and disposal estimates.
- Expected reliability, warranty, support, and spare-part availability.
- Energy/operating cost implications where evidenced.
- Downtime and room/facility impact.
- Safety, legal, and compliance constraints.
- Alternatives, assumptions, uncertainty, and source evidence.
- Technical recommendation and Finance review.
- Required approvals and procurement path.

The system may calculate comparable scenarios only when the inputs and assumptions are explicit. It must not recommend replacement solely because accumulated historical spend is high, nor recommend repair solely because the immediate quote is lower.

Final decisions require the authorized technical, operational, procurement, and financial approvals. Asset retirement/disposal and accounting treatment follow their authoritative modules.

## 13. Emergency expenditure and urgent safety work

A safety-critical or emergency maintenance need must be escalated immediately under the property's approved emergency process. Budget availability or routine approval queues must not delay immediate protective action.

The pilot must define:
- Who may authorize emergency call-out or urgent procurement.
- Any approved emergency spending delegation and scope.
- Required contemporaneous evidence and work-order reference.
- How the expenditure is reconciled to Procurement and Finance.
- Who performs retrospective review and by when, under an approved policy.
- How unusual or repeated emergency expenditure is escalated.

No monetary limits, grace periods, or retrospective deadlines are invented here. Emergency work does not remove requirements for competent personnel, safe work, evidence, or accounting integrity.

## 14. Variance, forecast, and management review

A periodic maintenance cost review may examine:
- Budget versus actual expenditure.
- Actual plus committed cost versus approved budget.
- Forecast versus approved budget.
- Variance by property, department, cost category, and asset/system.
- Significant one-off failures and emergency work.
- Repeated failures and lifecycle replacement candidates.
- Deferred work and its documented risk.
- Supplier and contract cost changes.
- Parts consumption and inventory valuation issues.
- Capital project and refurbishment cost boundaries.

Variance explanations should identify cause, operational consequence, corrective action, owner, and decision required. A favorable variance must not conceal unperformed mandatory work or unresolved hazards.

## 15. Reporting and performance measures

Business Intelligence (0043) owns KPI definitions, calculation, access, and freshness. Candidate measures include:
- Maintenance cost per property, occupied room-night, available room, or other approved denominator.
- PM and corrective cost mix.
- Emergency maintenance cost and frequency.
- Cost by asset, asset class, system, room, and department.
- Repair cost and repeat-failure trend.
- Cost of downtime and room restriction, with explicit calculation assumptions.
- Budget utilization, commitment exposure, and forecast variance.
- Supplier spend and service-contract cost.
- Parts consumption, returns, and stock-out impact.
- Repair-versus-replace scenario comparison.
- Asset lifecycle cost and data completeness.

Any room-night or occupancy-based metric must use authoritative Reservations/Finance data and clearly state the period and denominator. No KPI target or benchmark is implied by this decision.

## 16. Data quality, audit, and access

Financial summaries must preserve links to source records and show data freshness and completeness. Users should be able to distinguish:
- Estimate from approved amount.
- Approved amount from commitment.
- Commitment from actual received/performed cost.
- Invoice from payment.
- Operational effort from payroll cost.
- Expense from capital expenditure as classified by Finance.
- Direct cost from allocated cost.
- Actual data from forecast or assumption.

All budget changes, estimate revisions, approvals, commitments, allocation changes, exceptions, and lifecycle recommendations must be attributable and auditable. Access must be scoped by property, role, and financial sensitivity. Maintenance staff should see only the cost information needed for their duties.

## 17. Pilot readiness prerequisites

Before operational adoption, the pilot owner and Finance should confirm:
- Budget calendar, currency, owners, and approval delegation.
- Cost categories and mapping to the chart of accounts.
- Actual and committed cost source records.
- HR labor-cost allocation method, if used.
- Inventory valuation and parts-issue linkage.
- Procurement quotation, purchase-order, receipt, and supplier-invoice linkage.
- Cost allocation methods for shared assets and systems.
- Expense versus capitalization policy and asset accounting boundary.
- Emergency expenditure authority and retrospective review.
- Repair-versus-replace evaluation criteria and required approvers.
- BI definitions, data freshness, and report access.
- Applicable tax, legal, and jurisdictional accounting advice.

These are readiness prerequisites, not evidence that a budget or financial process has been activated.

## 18. Explicit exclusions and authorization boundary

This decision does not authorize:
- Setting or changing a live maintenance budget.
- Creating purchase requests, purchase orders, supplier commitments, invoices, payments, or accounting entries.
- Changing payroll, employee compensation, inventory valuation, asset book value, depreciation, or capitalization.
- Approving any actual repair, replacement, or refurbishment expenditure.
- Defining numeric approval thresholds, budget limits, tax rates, depreciation periods, or KPI targets.
- Database schemas, migrations, application code, automations, integrations, or production Supabase changes.
- Production deployment or pilot launch.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, usable on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
