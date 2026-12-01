# 0043 — Business Intelligence & Executive Reporting

**Status:** Approved  
**Decision:** Establish a governed business-intelligence and reporting capability for company leadership, properties, and authorized departments.  
**Product boundary:** All user-facing reporting is delivered through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and reporting principles

Provide trusted, consistent, timely visibility into company-wide and property-level financial and operational performance.

The BI capability owns analytical models, KPI definitions, report composition, dashboards, scheduling, and governed exports. Source modules remain authoritative for operational transactions and financial records.

Principles:
- One approved definition for each official KPI, with documented owner, formula, scope, exclusions, and effective date.
- Traceability from summarized figures to authorized source records.
- Clear distinction between actual, posted, accrued, estimated, budgeted, forecast, and target values.
- Consistent reporting periods, time zones, currencies, and property/department dimensions.
- Permission-aware aggregation and drill-down; aggregated views must not leak restricted underlying information.
- Reproducible reports with visible data freshness and calculation/version metadata.

## 2. Executive and portfolio dashboards

Provide role-appropriate dashboards for:
- Company owners and executive leadership: portfolio overview, consolidated performance, risks, and material exceptions.
- Central department heads: cross-property performance within their authorized functional scope.
- Property general managers: property scorecards and operational performance.
- Department managers: departmental KPIs and action-oriented reports.
- Finance and other specialists: detailed domain reports under their permissions.

Portfolio views may compare properties, property types, periods, departments, and cost centers where the underlying definitions are comparable. Differences in property size, operating model, or data completeness must be visible rather than hidden.

## 3. Financial reporting

Support governed reporting for:
- Revenue by property, department, outlet, source, and category.
- Operating expenses, cost centers, and budget variance.
- Gross operating results and other approved management measures.
- Accounts receivable/payable, guest folios, deposits, refunds, and outstanding balances.
- Cash, bank, POS settlement, and reconciliation status.
- Payroll and labor-cost summaries with restricted detail.
- Procurement, inventory valuation, food cost, and cost-of-sales measures.
- Capital expenditure and asset-related costs.

Statutory financial statements, accounting balances, and posted results must derive from Finance's approved accounting records and policies. BI must not independently post, alter, or reinterpret accounting entries. Management measures must be labeled and must not be presented as audited or statutory results unless formally approved as such.

## 4. Reservations, revenue, and guest operations

Provide reports for:
- Occupancy, available room/unit nights, ADR, RevPAR, room nights, and booking pace.
- Reservations by status, channel, source, segment, and property.
- Arrivals, departures, in-house guests, extensions, cancellations, and no-shows.
- Rate-plan performance, restrictions, promotions, and negotiated accounts.
- Revenue by accommodation category and approved ancillary revenue categories.
- Guest folio balances and collection status, respecting Finance definitions.
- Forecast versus actual occupancy and revenue, clearly distinguishing forecast values.

KPI formulas must account for property operating calendars, out-of-order inventory, complimentary stays, day-use, and other relevant rules as defined in the approved KPI catalogue.

## 5. Department and workforce reporting

Support authorized reporting for:
- Housekeeping productivity, room readiness, inspection outcomes, and turnaround.
- Maintenance requests, response times, downtime, preventive maintenance, and costs.
- F&B sales, outlet performance, food cost, waste, voids, and service times.
- Inventory levels, stock movements, shortages, expiry, counts, and adjustments.
- Procurement cycle times, supplier performance, and purchasing variance.
- Attendance, staffing, overtime, leave, training, and payroll summaries.
- Quality findings, corrective actions, incidents, safety, and guest feedback.
- Utilities consumption, energy intensity, water, waste, and sustainability measures.

Employee-level and sensitive HR information must be restricted to authorized users. Departmental or company dashboards should use aggregation or de-identification where individual detail is not necessary.

## 6. Report builder and filtering

Authorized users may create or configure reports using approved datasets and dimensions, including:
- Date range, comparison period, property, property type, department, outlet, cost center, and business unit.
- Approved operational categories, statuses, channels, and source dimensions.
- Grouping, sorting, filtering, totals, subtotals, and supported calculations.
- Saved views and reusable report templates.
- Drill-down to underlying records only when the user has permission.

The report builder must not expose arbitrary database access or bypass module authorization. New metrics and calculations intended for official use require governance and validation before publication.

## 7. Exports, print, and distribution

Support authorized:
- PDF and spreadsheet exports, including Excel-compatible formats.
- Print-friendly report layouts.
- Scheduled report generation and delivery to approved recipients.
- Saved report subscriptions and notification when a report is ready.
- Export history, owner, timestamp, filter parameters, and report definition version.

Exports must preserve applicable access controls and sensitivity labels. Sensitive reports should not be sent to broad mailing lists or exposed through public or guessable links. External email or messaging providers are not selected by this decision.

## 8. Data freshness, quality, and reconciliation

Every dashboard or report should communicate its data status, such as:
- Last successful refresh and reporting period.
- Source modules and datasets used.
- Missing, delayed, incomplete, or rejected source data.
- Known reconciliation differences and unresolved exceptions.
- Whether figures are preliminary or finalized.

Define refresh frequency by business need and source capability; do not promise real-time reporting where the source data is only updated periodically. Finance reports must identify the relevant close/approval status. Conflicting data must be surfaced for reconciliation rather than silently resolved by BI.

## 9. KPI governance and change control

Maintain a central KPI catalogue containing:
- KPI name, business meaning, formula, unit, and owner.
- Numerator, denominator, inclusions, exclusions, and edge-case treatment.
- Applicable properties and operating models.
- Data sources, refresh cadence, and quality checks.
- Effective date, version history, and approval status.

Changes to official KPI definitions require review, approval, versioning, and communication. Historical reports should retain enough metadata to explain which definition and source snapshot were used.

## 10. Forecasts, targets, and budgets

Reports may compare actual performance with approved budgets, targets, plans, and forecasts. These categories must remain distinct:
- Budgets are owned and approved through Finance and company governance.
- Operational targets are owned by the responsible business function.
- Forecasts are estimates with assumptions and a preparation timestamp.
- AI-generated projections remain advisory until reviewed and adopted through the appropriate process.

BI must not silently change approved budgets, targets, rates, or operational plans.

## 11. Access, privacy, and audit

Apply role, company, property, department, and record-classification permissions to dashboards, reports, exports, subscriptions, and drill-downs.

Audit report creation, definition changes, access to sensitive reports where required, exports, subscriptions, and distribution. Prevent unauthorized inference of individual salaries, guest details, legal matters, security incidents, or other restricted information from aggregated filters or repeated queries.

## 12. Integrations and module boundaries

BI consumes approved data from:
- Finance and Accounting.
- Reservations and Front Office, Revenue Management, and Sales.
- F&B, Inventory, Procurement, and Supplier Management.
- HR, Attendance, Payroll, and Employee Self-Service.
- Housekeeping, Maintenance, Assets, Facilities, and Energy.
- CRM, Guest Relations, Quality, Security, and Safety.
- Events, Transportation, Laundry, Sustainability, and other approved modules.

AI & Business Automation may interpret BI outputs and provide explanations or forecasts, but BI remains responsible for governed KPI definitions and official reporting. Integrations & API Management governs external data exchange. Source modules remain authoritative.

## 13. User experience

Dashboards and reports must follow the platform's Arabic/English, RTL/LTR, accessibility, and responsive UX standards. Provide clear visual hierarchy, readable tables, filters, date controls, and drill-down navigation on desktop, tablet, and mobile browsers. No separate mobile app is introduced.

## 14. Explicit exclusions

This decision does not:
- Define final KPI formulas, accounting framework, fiscal year, currency, tax treatment, or legal reporting obligations.
- Select a data warehouse, BI vendor, charting product, email provider, or external analytics service.
- Authorize unrestricted data exports or external disclosure.
- Replace Finance, operational source modules, or statutory accounting systems.
- Authorize implementation, schema changes, migrations, production data access, or changes to the existing Supabase project.

Each official KPI, dataset, sensitive report, and external distribution path requires a named owner, validated source, access policy, and approval before production use.

## 15. Open questions for later design

- Which executive and property reports are essential for the first pilot?
- What are the approved KPI formulas and edge-case rules?
- What reporting currency, fiscal calendar, property time zones, and exchange-rate policy apply?
- Which reports require daily, intraday, monthly, or period-close refresh?
- What are the official data-finalization and reconciliation rules?
- Which roles may access payroll, guest, legal, security, and investor reports?
- Which export formats, templates, and scheduled distribution channels are required?
- What data warehouse or analytical architecture is appropriate at the expected scale?
- What are the retention, audit, and data residency requirements for analytical datasets and exports?
- Who owns KPI approval, report certification, and periodic quality review?

## 16. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, data warehouse provisioning, external report distribution, production data access, or changes to the existing Supabase project. Those require subsequent design decisions and explicit approval.
