# Decision Record 0009 — Flexible Payroll Basis and Compensation Components

**Project:** Hotel SaaS Platform  
**Status:** Flexible compensation basis confirmed; payroll formulas, statutory treatment, earning/deduction rules, and approval matrix remain to be configured and validated with the client and qualified local advisers.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The HR/payroll domain will support different compensation bases per employee and employment assignment, including:
- Monthly salary.
- Daily wage.
- Hourly wage.

The compensation basis is effective-dated and associated with the employee's applicable contract or assignment. The system must not assume one payroll method for all employees or all properties.

## 2. Compensation components

The payroll model should support configurable earning and deduction components, as applicable to the client's policies:
- Basic salary or wage.
- Fixed and variable allowances.
- Incentives and performance bonuses.
- Overtime and shift-related payments.
- Commissions or service-related payments where applicable.
- Approved deductions and penalties.
- Absence and lateness adjustments where legally and contractually permitted.
- Advances, loans, and installment recovery.
- Reimbursements and other approved adjustments.
- End-of-service and final-settlement components where applicable.

This is a capability catalogue, not an instruction to apply every component to every employee. Each component requires a defined calculation basis, eligibility, effective dates, and authorization.

## 3. Attendance and payroll relationship

- Validated attendance results may feed payroll calculations according to the employee's contract and applicable policy.
- Raw fingerprint, mobile, or manual punch events are not themselves final payroll inputs.
- Overtime, lateness, absence, and shift premiums must use approved rules and reviewed attendance results.
- Attendance corrections after payroll approval must follow a controlled adjustment or subsequent-period correction process; they must not silently rewrite a closed payroll period.
- Leave, holidays, rest days, and overnight shifts must be handled under explicit policy.

## 4. Payroll periods and processing lifecycle

The system should support configurable payroll periods and a controlled processing lifecycle, such as:
- Draft / preparation.
- Calculated.
- Under review.
- Approved.
- Posted / finalized.
- Paid / disbursed.
- Reopened or adjusted only through an authorized, auditable process.

The exact period frequency, cutoff, payment date, and close/reopen policy remain to be decided.

## 5. Calculation and configuration requirements

- Compensation components, formulas, eligibility, rounding, thresholds, and effective dates must be data-driven rather than hard-coded.
- Support employee-specific terms within approved company policy.
- Support property-specific payroll cost allocation and company-wide reporting.
- Preserve historical contract and compensation terms; a new salary must not retroactively change prior payroll.
- Support maker-checker separation where required: preparation, review, approval, posting, and disbursement may be assigned to different authorized users.
- Payroll calculations must be reproducible, with a record of the policy/formula version and input data used.

## 6. Privacy, security, and audit

- Restrict payroll visibility to explicitly authorized HR/finance users and scopes.
- Employees may see only their own permitted payslips and payroll details.
- Log access to and changes in sensitive payroll data according to the approved audit policy.
- Protect payroll exports and disbursement files.
- Preserve payslip, calculation, approval, and payment evidence according to approved retention policy.

## 7. Still to be decided

- Payroll frequency, cutoff, and payment dates.
- Contract types and compensation terms supported.
- Formula for monthly salary proration, daily wage, hourly wage, and overtime.
- Treatment of leave, holidays, rest days, lateness, and absence.
- Allowance, bonus, commission, deduction, penalty, and loan policies.
- Tax, social insurance, statutory contributions, and end-of-service requirements applicable to the actual employing entity and jurisdictions.
- Payment methods, bank files, cash disbursement, and reconciliation.
- Payslip format, employee self-service access, and payroll dispute workflow.
- Approval, close, reopen, and retroactive adjustment rules.

## 8. Implementation guardrails

- Do not hard-code salary rates, deduction amounts, tax rates, contribution rates, or overtime multipliers.
- Do not apply penalties or deductions automatically without approved policy and required review.
- Do not finalize payroll from unreviewed attendance data.
- Do not silently modify closed payroll periods; use controlled adjustments with an audit trail.
- Do not expose one employee's compensation details to another employee or unauthorized manager.
- Validate statutory calculations with qualified advisers for the employing entity and applicable jurisdiction before production use.
- Do not create database migrations or production changes until payroll policies, contracts, and statutory requirements are sufficiently specified and approved.
