# Decision 0009 — Flexible Payroll and Compensation Model

- Status: Approved direction; detailed legal and calculation policies remain open
- Date: 2026-11-29
- Branch: `docs/phase-0-blueprint-import`

## Context

The platform serves one operating company managing a portfolio of hotels and other accommodation properties. Payroll must support central oversight and property-level execution without assuming that every employee has the same contract or compensation arrangement.

The payroll model must consume approved employment, scheduling, and attendance information while keeping calculation, review, approval, payment, and period close distinct.

## Decision

### 1. Compensation basis

The system will support compensation arrangements defined per employee and effective-dated contract or assignment, including:

- Monthly salary
- Daily rate
- Hourly rate

The compensation basis and its effective dates must be explicit. A change to an employee's contract or rate must not silently rewrite historical payroll calculations.

Additional models such as per-shift or piece-rate compensation are not included in this decision and require a later business decision.

### 2. Separate pay components

Payroll will represent components independently rather than storing only one net amount. The model must be able to distinguish:

- Base salary or wages
- Allowances
- Incentives and commissions
- Approved overtime
- Bonuses and rewards
- Absence and lateness adjustments
- Other deductions and penalties
- Salary advances and loan repayments
- End-of-period adjustments

Each component must retain its type, amount, applicable period, source, and approval/audit information as appropriate. The system must distinguish additions, deductions, gross pay, and net pay.

### 3. Attendance and payroll relationship

Attendance and scheduling data may inform payroll calculations, but attendance events and calculated attendance outcomes are not automatically final payroll entries.

Only validated and approved attendance results, according to the company's configured workflow, may be included in a payroll calculation. Authorized reviewers must be able to inspect the source and calculation behind lateness, absence, overtime, and other attendance-related adjustments before approval.

A correction to attendance after payroll calculation must be traceable and handled through recalculation or an explicit adjustment workflow; it must not silently alter an approved or closed payroll run.

### 4. Payroll periods and run lifecycle

The system will support configurable payroll periods. A payroll run should have explicit lifecycle states, including:

1. Draft
2. Calculated
3. Under review
4. Approved
5. Paid
6. Closed

Allowed transitions, responsible roles, and required approvals will be configurable and audited. The exact period schedule and transition policy remain to be specified.

Calculation, approval, payment recording, and closing are separate actions. The platform must not mark a payroll run as paid merely because it was approved.

### 5. Calculation rules

Calculation rules must be configurable and effective-dated where relevant. Do not hard-code overtime multipliers, lateness grace periods, absence formulas, leave-pay rules, deductions, tax rates, or other statutory and contractual rules before the company confirms the applicable policies and jurisdiction.

The payroll calculation must be explainable: each employee's result should show the source inputs and the individual additions and deductions that produce gross and net pay.

### 6. Payslips and access

The system should generate a detailed payslip for each employee in a payroll run, subject to the company's approved format and disclosure policy.

Employees may access only their own payslips when the company enables that capability and the employee has an authenticated account with the appropriate permission. Payroll staff and managers must see payroll information only within their assigned authorization scope.

### 7. Corrections, audit, and separation of duties

Payroll calculations, component changes, reviews, approvals, payment records, and period closing must be auditable.

Closed payroll must not be silently overwritten. Corrections after approval or close must use a traceable adjustment or reversal process linked to the original payroll record and the reason for the change.

Self-approval is prohibited by default, consistent with the platform's approval-workflow decision, unless a later explicitly approved policy defines a controlled exception.

### 8. Currency and payment execution

The system must not assume a payroll currency, tax jurisdiction, statutory deduction regime, bank integration, or payment rail until the operating company confirms them.

The first implementation may record payment status and payment references without initiating bank transfers. Any automated payment integration requires a separate decision covering provider, authorization, reconciliation, failure handling, and audit.

## Consequences

- Employees may have different compensation bases and terms.
- Historical payroll remains reproducible against the contract and rules effective at the time.
- Attendance is an input to payroll, not an automatic final financial instruction.
- Payroll results are reviewable and explainable before approval.
- Payment and closeout remain separate from calculation and approval.
- Legal, tax, and jurisdiction-specific rules remain explicit configuration and policy decisions rather than assumptions.

## Open questions

The following must be decided before detailed payroll implementation:

- Applicable employment and payroll jurisdiction(s), including whether Egypt, Saudi Arabia, or another jurisdiction applies to each employing entity/property.
- Payroll frequency and period boundaries.
- Currency, rounding precision, and exchange-rate policy if multiple currencies are needed.
- Overtime eligibility, multipliers, approval, and calculation basis.
- Treatment of paid/unpaid leave, public holidays, rest days, split shifts, and partial periods.
- Rules for lateness, absence, penalties, and statutory or contractual deductions.
- Advances, loans, repayment schedules, and limits.
- Required payslip fields, employee visibility, and delivery method.
- Payroll funding, payment methods, and whether/when provider integrations are required.
- Payroll approval matrix, deadlines, and period reopening policy.

## Scope boundary

This decision records the flexible compensation model and its control principles. It does not authorize database migrations, production changes, payment integrations, or the implementation of jurisdiction-specific payroll calculations.
