# Financial Control Center — reporting, funds, payroll and transfers

**Status:** Product/engineering specification on `feat/financial-control-center`. This document does not claim that the workflows below are implemented or production-ready.

## 1. Goal

Provide one authoritative financial control center for the company and its hotels. An authorized user must be able to answer:

- How much revenue was earned, by which source and payment channel?
- How much was spent, on which category, department, hotel and payee?
- How much is held in each cash drawer, petty-cash fund, bank account or payment-clearing account?
- What is the company's consolidated position, and what is the position of one selected property?
- Which expenses are salaries, and what is the payroll liability versus the amount actually paid?

The existing migration 118 operational cashbook remains the source for its currently supported daily receipts, refunds, paid operating expenses and cashier shifts. This specification extends that foundation; it must not silently replace or duplicate it.

## 2. Navigation and module structure

Add a **Finance** area with these sections:

1. **Financial overview** — revenue, expenses, net operating result, cash/bank balances, receivables/payables and comparison with prior period.
2. **Reports** — daily, monthly, yearly and custom date range; company-wide or one property; export PDF/CSV/XLSX when each export is validated.
3. **Revenue** — revenue by source, property, department, date and payment channel.
4. **Expenses** — expense register, categories, suppliers/payees, department and property allocations, attachments and approval status.
5. **Payroll** — payroll runs, employee-level detail under restricted permissions, salary totals by property/company, allowances, deductions, advances, employer costs, net payable and payment status.
6. **Funds & accounts** — cash drawers, petty-cash funds, bank accounts, POS/card clearing and wallet/Instapay clearing accounts.
7. **Transfers** — controlled transfers between eligible funds/accounts, with source, destination, fee, reference, date, approver and immutable audit history.
8. **Reconciliation** — cashier close, bank statement matching, petty-cash count and unresolved differences.

Do not create a second copy of existing cashier or folio functionality. Link to or reuse their canonical records.

## 3. Reporting scope and filters

Every financial report must support:

- Scope: whole company or exactly one authorized property. Company totals must aggregate each eligible property once and must not double-count parent/child or group records.
- Period: one day, calendar month, calendar year, and custom from/to dates.
- Optional filters: property, department, expense/revenue category, employee (restricted), payee/vendor, payment method, account/fund, transaction status and currency.
- Display: opening balance, totals in, totals out, net movement, closing balance, transaction count and drill-down rows.
- Comparisons: previous equivalent period and budget where a valid budget exists.
- Export: same filters, scope, timezone, currency and row-level permissions as the on-screen report. Exports must be generated from the same authoritative query and identify the generation time and applied filters.

Date boundaries must use the selected property's configured timezone for property reports. Company reports must use a documented company reporting timezone or show the timezone used. Never silently mix currencies. Show separate currency totals unless an approved FX rate and conversion policy is applied.

### Required report catalogue

| Report | Minimum breakdown |
|---|---|
| Daily cash movement | Opening, receipts, refunds, cash expenses, deposits, withdrawals, closing and variance |
| Monthly income statement | Revenue, direct costs, payroll, operating expenses and operating result |
| Annual financial summary | Monthly trend, yearly totals, category/property comparison |
| Expense analysis | Category, department, payee, property, method and date |
| Payroll summary | Gross, allowances, deductions, employer costs, net payable and paid/unpaid |
| Revenue analysis | Room, food & beverage, services, other revenue and collection method |
| Fund/account statement | Opening balance, each movement, transfer, fees and closing balance |
| Company portfolio | Per-property comparison and consolidated totals, currency-separated |

## 4. Expense funds and petty cash

Support named, property-scoped or company-scoped funds (for example: Reception Cash, Maintenance Petty Cash, Housekeeping Petty Cash and Head Office Expenses).

Each fund needs an owner/custodian, currency, opening balance, permitted categories, spending limit, active/closed status and approval policy.

Expense voucher lifecycle:

1. Draft with date, property, department, category, description, payee, amount, currency, payment source, reference and optional receipt attachment.
2. Submit for approval when required by role or threshold.
3. Approve/reject with actor and reason.
4. Mark paid only when payment actually occurs; select the exact fund/account used.
5. Reconcile the fund and preserve the voucher and its audit history.

A cash expense paid from a petty-cash fund decreases that fund's balance and is an expense once only. A supplier invoice or goods receipt is not automatically a paid expense; procurement/AP recognition remains separate and must be linked without duplication.

## 5. Cash, bank and payment channels

Maintain separate, auditable accounts for:

- Physical cash drawers and safes.
- Petty-cash funds.
- Bank accounts.
- POS/card settlement clearing.
- Instapay and wallet clearing accounts.

A payment method is not itself an account balance. Each collected receipt must be attributed to the actual destination account. For example, a bank transfer is recorded in the selected bank account; a card payment may remain in POS clearing until settlement into the bank.

For every account show currency, opening balance, current book balance, available/reconciled balance where applicable, statement date and reconciliation difference. Bank account identifiers must be masked in the UI and protected by permissions.

## 6. Transfers between funds and accounts

Allow an authorized user to transfer money, for example, from a cash drawer to a bank account.

Required fields: source account, destination account, amount, currency, transfer date/time, reference, bank deposit slip/attachment, transfer fee (if any), description and initiating/approving users.

Controls:

- Source and destination must be active, authorized, compatible accounts in the same company and currency. Cross-property transfers require explicit central authorization and both property scopes.
- Prevent overdrawing the source unless a separately approved overdraft policy exists.
- Use one atomic transaction and an idempotency key. Retrying a request must not create a second transfer.
- Record paired immutable ledger movements: debit destination, credit source. A transfer is **not revenue or expense**; it changes asset location only.
- Record bank fees separately as an expense, not as part of the transferred principal.
- Support pending deposit / in-transit status when cash is handed to a courier or bank but not yet confirmed. Do not count it as bank cash before confirmation.
- Corrections use reversal entries linked to the original transfer; never edit or delete a posted transfer.
- Reconcile the cash withdrawal against the bank deposit and expose differences.

## 7. Payroll

Payroll must be a first-class, restricted module, not just a generic expense category.

Each payroll run is tied to a period, company and property allocation. It includes employee, base salary, allowances, overtime, incentives, deductions, advances/loan recovery, employer contributions where applicable, gross amount, net payable, currency, approval and payment status.

Support:
- Monthly payroll run and controlled off-cycle adjustments.
- Employee-level payslip with restricted access.
- Payroll summary by property, department and company.
- Split allocation when an employee works across multiple properties, with allocation percentages/amounts summing exactly to 100%/the payroll total.
- Accrue approved payroll as a liability once; record payment separately when actually paid.
- Partial payments, payment channel, account/fund, payment reference and unpaid balance.
- Reversal/correction through approved adjustment entries, preserving prior payslips and audit history.

Do not calculate statutory tax, social insurance or end-of-service obligations until the applicable country rules, effective dates and legal review are explicitly configured. Never expose salary details to ordinary property staff or users who only have attendance access.

## 8. Accounting invariants

- Store money as integer minor units (or currency-specific integer precision); never use floating-point arithmetic for posted values.
- Every posted financial event has a unique source identity and idempotency key.
- Posted entries are immutable; corrections are reversals/adjustments.
- Transfers do not affect profit and loss.
- Funding a petty-cash fund from a bank account is a transfer, not an expense. Spending from that fund is the expense.
- Payroll accrual and payroll payment are distinct events; paying a previously accrued salary must not record the salary expense a second time.
- Revenue is recognized once according to the approved revenue-recognition policy; receipts and refunds affect cash/receivables, not duplicate revenue.
- Reconcile subledgers, account balances, fund balances and reports to the same source transactions.
- Enforce tenant/property scope and authorization on the server/database, not from client-selected filters.
- Keep a complete actor, timestamp, reason, approval and source audit trail.

## 9. Delivery slices and acceptance gates

### Slice A — Reports backed by canonical data
- Replace fixture-backed finance report data with authorized server/database queries.
- Add day/month/year/custom periods and company/property scope.
- Implement category, payment method and department breakdowns.
- Prove report totals reconcile to settlement, refund, expense and shift records.
- Exports must match the on-screen report exactly.

### Slice B — Account and fund registry
- Create cash, petty-cash, bank and clearing accounts with opening balances and scoped access.
- Migrate/associate existing operational receipts and expenses without re-posting them.
- Add account statements and controlled reconciliation.

### Slice C — Transfers
- Atomic paired entries, approval, idempotency, in-transit handling, fee handling and reversals.
- Test cash-to-bank deposit and bank-to-cash withdrawal, including retries and concurrent transfers.

### Slice D — Payroll
- Payroll periods, employee allocations, approval, accrual, partial/full payment, payslips and restricted reports.
- Verify payroll expense and liability reconciliation.

### Slice E — Company consolidation and production acceptance
- Consolidate multiple properties without duplicates and without currency mixing.
- Test property-level and company-level permissions, concurrent posting, exports, backup/restore and audit trails.

A slice is not complete because its UI exists. It must pass database constraints, authorization tests, API tests, UI tests, reconciliation tests and an end-to-end acceptance scenario.

## 10. Minimum acceptance scenarios

1. Record 1,000 in cash revenue for Hotel A and 500 by bank transfer for Hotel B. Hotel A and Hotel B reports show their own amounts; company report shows 1,500 split by method.
2. Record a 200 cash expense from Hotel A's Maintenance Petty Cash. Cash/fund balance decreases by 200 and expense report increases by 200 exactly once.
3. Transfer 700 from Hotel A's cash safe to its bank. Cash decreases by 700, bank increases by 700, total company assets and profit do not change (excluding a separately recorded fee).
4. Deposit cash into a bank as pending. It remains in transit until bank confirmation; it must not appear as bank balance prematurely.
5. Approve a 10,000 payroll run, accrue it, then pay 6,000 cash and 4,000 by bank. Payroll expense is 10,000 once, liability becomes zero, and both account balances reconcile.
6. Run daily, monthly and annual reports for one property and the company. Totals reconcile to the same immutable transactions and respect each scope.
7. Retry each financial command and simulate concurrent submissions. No duplicate voucher, receipt, transfer or payroll payment is created.
8. Attempt cross-company/property access and unauthorized salary access. Requests are denied server-side and produce auditable security events.

## 11. Existing implementation boundary found during review

- `/reports` currently uses `buildSampleFinanceReport` and `buildSampleOperationsReport` from `fixtures/reporting-simulation`; its CSV labels the source as preview fixtures. It is not yet a live financial reporting center.
- Migration `118_operational_finance.sql` introduces a useful live operational cashbook: cashier shifts, paid operating expenses, receipts/refunds and reservation subledger updates. Its comment explicitly says it is not a statutory general ledger or payroll automation.
- `operational-finance.tsx` exposes a daily property workflow and includes salary as an expense category, but it does not implement payroll runs, fund/account balances, bank reconciliation or cash-to-bank transfers.
- `LocalFinanceLedgerProvider` keeps its ledger state in React state; it must not be treated as a durable, company-wide financial source.
- Existing folio/accounting panels and bank reconciliation UI must be reviewed and reused where their data model is canonical. Do not add parallel tables or screens before mapping their existing contracts.

## 12. Out of scope until separately approved

- Automated bank connectivity/open banking.
- Automatic payment initiation to employees or suppliers.
- Statutory tax/social insurance calculations without jurisdiction-specific approved rules.
- Multi-currency FX conversion without an approved rate source, accounting policy and audit trail.
- Production migration or posting to a live financial database without a reviewed migration, backup and explicit release approval.
