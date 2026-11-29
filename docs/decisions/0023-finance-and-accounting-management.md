# Decision 0023 — Finance and Accounting Management

- Status: Approved for product blueprint
- Scope: Central company finance with property, department, and cost-center reporting
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, payment integrations, or production changes authorized

## Decision

The platform will include a centralized Finance and Accounting module serving the operating company and all managed properties. The company will maintain governed financial policies and consolidated oversight, while each property can have its own operational financial views, ledgers/dimensions, cash and bank accounts, budgets, and cost centers as authorized.

The accounting model must support both property-level reporting and consolidated company financial statements. The final legal-entity, statutory accounting, tax, and consolidation treatment must be confirmed before implementation; this decision does not assume that every property is a separate legal entity.

## Functional scope

### 1. Chart of accounts and accounting dimensions
- Maintain a centrally governed chart of accounts with controlled property-level extensions where permitted.
- Support account codes, names, account types, parent-child hierarchy, active dates, and posting restrictions.
- Support dimensions such as company, property, department, cost center, business unit, outlet, project, and other approved analytical dimensions.
- Keep account identity and reporting dimensions stable for cross-property comparison.
- Prevent posting to inactive, non-posting, or incompatible accounts.
- Changes to account structures and mappings must be versioned and audited.

### 2. General ledger and journal entries
- Provide a double-entry general ledger with balanced journal entries.
- Support manual journals and controlled system-generated journals from approved operational modules.
- Journal lifecycle may include draft, submitted, reviewed, approved, posted, reversed, and closed, subject to configured controls.
- Posted entries must be immutable; corrections use linked reversing and replacement entries rather than overwriting history.
- Require supporting references and explanations for manual journals and adjustments.
- Enforce period status, posting permissions, segregation of duties, and audit history.
- Support recurring and reversing journals only under explicit configuration and approval.

### 3. Accounts receivable and guest balances
- Track receivables from corporate customers, agents, partners, and other approved debtor accounts.
- Link reservation folios, invoices, deposits, payments, credit notes, refunds, and adjustments to source records.
- Support payer distinct from guest/staying occupant, with authorized payer allocation.
- Support aging, statements, credit limits/holds if later approved, and collection follow-up.
- Avoid duplicate accounting entries when operational events are retried or replayed.
- Guest folio balances, invoice balances, and general-ledger receivables must remain clearly distinguished and reconcilable.

### 4. Accounts payable and supplier balances
- Track supplier invoices, credit notes, payments, advances, and outstanding balances.
- Link procurement requests, purchase orders, goods/service receipts, supplier invoices, and approvals.
- Support invoice matching and discrepancy workflows according to procurement policy.
- Preserve invoice and payment evidence in the central Document Management module.
- Supplier payment execution and bank integration are separate from invoice approval and accounting posting.

### 5. Cash, banks, and payment methods
- Support multiple property and company cash drawers, petty cash funds, bank accounts, POS/card settlement accounts, and approved local payment channels.
- Record receipts, disbursements, transfers, deposits, withdrawals, and cash handovers with source, actor, timestamps, and approvals.
- Support partial payments and split tender across approved payment methods.
- Support a payer different from the guest or customer when authorized.
- Distinguish payment initiation, provider/bank confirmation, receipt recording, settlement, reconciliation, refund, and chargeback.
- Do not assume a payment gateway, bank API, or automatic bank-feed integration.
- Cash drawer opening/closing, float, counted balance, variance, and supervisor sign-off must be configurable and auditable.
- Bank and POS reconciliation must retain source statements/settlement references and unresolved differences.

### 6. Revenue, charges, and departmental posting
- Receive controlled accounting events from Reservations/Folios, F&B/POS, Room Service, Minibar, services, and other approved modules.
- Maintain traceability from journal lines back to the originating business event.
- Support revenue classification by property, outlet, department, service, and other approved dimensions.
- Distinguish revenue recognition, invoice issuance, cash receipt, deposit, and deferred/unearned revenue where applicable.
- Prevent duplicate postings and provide exception queues for failed or unmatched accounting events.
- Revenue recognition policies must be confirmed by the company's accounting adviser and applicable standards.

### 7. Expenses, purchasing, and inventory accounting
- Record operating expenses and allocate them to properties, departments, cost centers, and projects.
- Link expenses to approved procurement and supplier documents.
- Receive inventory valuation and consumption postings from the Inventory module using the approved costing policy.
- Distinguish stock purchases, inventory movements, consumption, waste, write-offs, and fixed-asset capitalization.
- Avoid treating a purchase order or goods receipt alone as proof that a supplier invoice has been paid.
- Allocation and capitalization rules require finance policy approval.

### 8. Fixed assets and depreciation handoff
- Integrate with the Asset & Maintenance module's asset register.
- Support accounting classification, capitalization approval, acquisition cost, in-service date, useful life, depreciation method, accumulated depreciation, impairment/disposal, and asset-register reconciliation where required.
- Operational asset status and accounting book value remain separate.
- Depreciation methods, useful lives, capitalization thresholds, and impairment policy must be approved under the applicable accounting framework.

### 9. Budgets and cost control
- Support annual, periodic, and project budgets by company, property, department, cost center, and account.
- Provide budget versions, submissions, reviews, approvals, revisions, and actual-versus-budget reporting.
- Optional commitment tracking may include approved purchase requests and purchase orders without treating them as posted expenses.
- Configurable alerts and approval controls for budget overruns.
- No budget amounts or approval thresholds are assumed.

### 10. Tax, invoicing, and fiscal documents
- Support configurable tax codes, tax-inclusive/exclusive pricing, tax components, exemptions, and effective dates once validated.
- Generate controlled invoice, receipt, credit-note, and debit-note records and templates.
- Preserve invoice numbering, source references, tax calculations, and audit history.
- Tax rates, VAT applicability, e-invoicing/fiscalization, statutory invoice fields, retention, and reporting must be confirmed for the actual jurisdiction(s) and legal entities.
- No specific tax regime, ZATCA, Egyptian e-invoicing, or other fiscal compliance is assumed by this decision.

### 11. Period close and financial controls
- Support accounting periods, close checklists, reconciliations, accruals, prepayments, depreciation, inventory valuation, and review sign-offs.
- Prevent unauthorized backdated posting into closed periods.
- Reopening a period requires explicit authority, reason, and audit record.
- Support trial balance, general ledger, balance sheet, income statement, cash flow, and other reports subject to the selected accounting framework and validated mappings.
- Financial statements must be reproducible for a specified period and accounting configuration.

### 12. Consolidation and reporting
- Provide company-wide consolidated dashboards and financial statements with drill-down to property, department, cost center, account, and source transaction for authorized users.
- Support property-level profit and loss, balance sheet views where meaningful, cash position, receivables/payables aging, revenue mix, expense analysis, budget variance, and cash-flow reporting.
- Consolidation rules, inter-property/intercompany eliminations, currency translation, and legal-entity boundaries must be defined before implementation.
- Portfolio reporting access does not automatically grant access to all personal guest or employee data.

### 13. Payroll and employee finance handoff
- Integrate approved payroll runs, employee advances/loans, reimbursements, and related deductions with Finance.
- Payroll calculations and HR records remain owned by HR/Payroll; Finance receives approved accounting/payment instructions.
- Do not post unapproved or draft payroll runs to the general ledger.

### 14. Web-only delivery
All finance and accounting functions will be delivered in the same responsive web application, with role-specific workspaces for Head Office Finance, property accountants, cashiers, department managers, and authorized executives. Staff may use desktop, tablet, or mobile browsers. No native iOS/Android application is part of the product scope.

## Core accounting invariants

- Every posted journal is balanced under the configured base-currency and accounting rules.
- Posted entries are immutable; corrections are made through traceable reversals and replacement entries.
- Operational transactions and accounting postings are separate but linked by stable source identifiers and idempotency controls.
- Approval, execution/payment, and accounting posting are distinct steps where policy requires.
- No payment is considered settled solely because a user marked an invoice or folio as paid; confirmation and reconciliation evidence must be retained according to the payment method.
- Closed-period integrity and historical reproducibility must be preserved.
- Financial records require least-privilege access and auditable changes.

## Roles, approvals, and audit

- Reuse the company/property/department role and permission model.
- Separate transaction creation, approval, payment execution, journal posting, reconciliation, and period close where appropriate.
- Configure approval matrices by operation, scope, value, account, and risk; do not invent monetary thresholds.
- Self-approval is prohibited by default for sensitive financial operations unless a specifically approved policy permits an exception.
- Record actor, timestamp, reason, approval chain, source reference, and before/after values for financially significant actions.
- Restrict bank details, payroll accounting, supplier data, and guest financial information to authorized roles.

## Integrations and boundaries

- Integrate with Reservations/Folios, F&B/POS, Inventory, Procurement, Asset Management, HR/Payroll, and Document Management through controlled accounting events and references.
- External banks, payment gateways, POS terminals, tax/e-invoicing authorities, and accounting packages are optional integrations requiring separate assessment and approval.
- This decision does not authorize payment execution, bank connectivity, tax submissions, or production integrations.

## Open decisions before implementation

1. Legal entity structure and whether properties are branches, divisions, or separate entities.
2. Applicable accounting framework, statutory books, fiscal year, and base/reporting currencies.
3. Chart of accounts, dimensions, property ledgers, and consolidation approach.
4. Revenue recognition, deposits, deferred revenue, commissions, and package allocation.
5. Tax regime, e-invoicing/fiscalization, invoice numbering, and rounding rules.
6. Cash drawer, petty cash, bank account, POS settlement, and reconciliation procedures.
7. Payment methods, gateways, bank connectivity, refunds, chargebacks, and settlement timing.
8. Receivable credit policies, corporate billing, payer allocation, and collection workflows.
9. Supplier invoice matching, advances, payment approval, and local purchasing rules.
10. Inventory costing/valuation, waste accounting, capitalization, and fixed-asset policies.
11. Budget ownership, commitment controls, approval thresholds, and cost allocation rules.
12. Period close calendar, audit requirements, retention, and financial statement formats.
13. Currency conversion and intercompany/inter-property transactions, if applicable.
14. Required reports and KPI definitions for Head Office and property finance teams.

## Consequences

This decision establishes the finance and accounting product scope only. It does not authorize implementation, schema changes, database migrations, payment processing, bank connections, tax submissions, external integrations, production changes, or statutory compliance claims. These require subsequent detailed decisions, professional accounting/tax validation, and explicit approval.
