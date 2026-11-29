# Decision 0010 — Configurable Leave and Absence Management

- Status: Approved direction; detailed entitlement and jurisdiction rules remain open
- Date: 2026-11-29
- Branch: `docs/phase-0-blueprint-import`

## Context

The platform manages employees across a portfolio of properties with central HR oversight and property-level execution. Leave management must work with employee lifecycle, scheduling, attendance, and payroll while preserving each property's operational needs and the company's central policies.

## Decision

### 1. Configurable leave types

The system will support configurable leave types rather than a fixed, hard-coded list. Initial examples may include:

- Annual leave
- Sick leave
- Emergency or personal leave
- Unpaid leave
- Public holidays and company-declared holidays
- Other company-defined leave categories

These examples are not a declaration of statutory entitlement. The company must confirm which leave types apply and their legal treatment in each relevant jurisdiction.

Each leave type may define, subject to policy and applicable law:
- Whether it is paid, unpaid, or conditionally paid.
- Whether it consumes an employee leave balance.
- Eligibility and accrual rules.
- Minimum/maximum request duration and permitted increments.
- Required evidence or supporting documents.
- Notice requirements and restrictions.
- Whether it can be carried forward, expires, or is paid out.
- Which approval workflow applies.

Rules must be configurable and effective-dated. Changing a policy must not silently rewrite historical requests, balances, or payroll results.

### 2. Leave balances and entitlements

The system will maintain leave entitlements and balances per employee and leave type, with a traceable ledger of credits, debits, reservations, adjustments, carry-forward, expiry, and approved leave usage as applicable.

Balances must be explainable from their underlying transactions. Authorized HR users may correct balances only through documented adjustment entries with a reason and audit history; direct silent overwrites are not allowed.

Accrual frequency, opening balances, carry-forward caps, expiry, negative balances, and payout rules remain configurable policy decisions and must not be assumed.

### 3. Requests and approvals

Employees with enabled accounts may submit leave requests for themselves. Authorized managers and HR staff may create or manage requests on behalf of employees within their assigned scope.

A request should capture:
- Employee and leave type.
- Start and end dates/times, including partial-day requests where enabled.
- Requested duration and calculated working days/hours.
- Reason or notes where required by policy.
- Supporting attachments only when required and appropriately protected.
- Current status, submission time, decision history, and approver comments.

Requests will support configurable workflows such as draft, submitted, under review, approved, rejected, cancelled, and withdrawn. The allowed transitions and approvers must follow the company's approval matrix. No request is approved automatically merely because an approver is unavailable or a deadline expires.

The system should detect overlapping requests and scheduling conflicts and present them to the authorized reviewer. A conflict is not automatically a rejection unless a configured policy says so.

### 4. Leave calendar and staffing coordination

The system will provide employee, department, and property leave calendars for authorized users. It should help managers identify staffing gaps and overlapping absences before approving requests.

Central HR may oversee leave across assigned properties, while local managers act only within their delegated scope. Visibility into leave details must respect privacy and authorization; operational calendars may show availability without exposing sensitive reasons or medical details.

### 5. Relationship with attendance and scheduling

Approved leave must be considered when evaluating scheduled shifts and attendance. The system should distinguish approved leave from absence, rest days, public holidays, and unscheduled non-attendance.

Leave approval must not create or fabricate biometric/mobile attendance punches. Attendance records remain their own source events, and leave records remain separately traceable.

If an approved leave request is changed or cancelled after schedules or attendance have been processed, the system must flag affected records for authorized review rather than silently rewriting them.

### 6. Relationship with payroll

Leave records may affect payroll only according to the configured leave policy and applicable legal/contractual rules.

Only approved and payroll-eligible leave outcomes may be included in payroll calculations. The payroll calculation must show how paid leave, unpaid leave, partial periods, and any related adjustments were derived.

A leave request or balance change must not directly post a final payroll deduction or payment. Payroll review and approval controls continue to apply.

### 7. Privacy and supporting documents

Collect only information necessary to administer the leave request. Sensitive medical details and supporting documents must be restricted to specifically authorized HR personnel; line managers should receive only the information needed to decide or plan coverage.

Retention, access, and deletion rules for supporting documents must be defined according to the applicable law and company policy. The platform must not require medical diagnosis details by default.

### 8. Audit and historical integrity

The system must preserve:
- Original request and subsequent changes.
- Approval/rejection decisions and comments.
- Balance ledger entries and adjustments.
- Policy version applied to each calculation.
- Changes to leave type definitions and entitlements.
- Links to affected schedules, attendance reviews, and payroll runs where relevant.

Historical leave and payroll results must remain reproducible under the policy version that applied at the time. Corrections must be traceable and must not silently overwrite closed payroll.

## Consequences

- Leave types, entitlements, and workflows can differ by policy, employee group, and property where authorized.
- Central HR gains portfolio-level oversight without automatically granting every manager access to every employee's private information.
- Approved leave coordinates with scheduling, attendance, and payroll without conflating their records or approval steps.
- Leave balances can be audited and explained through a transaction history.
- Statutory and jurisdiction-specific rules remain open until confirmed.

## Open questions

The following must be decided before detailed leave calculations are implemented:

- Applicable employment jurisdiction(s) and employing legal entity for each employee.
- Which leave types are required for each employee group.
- Entitlement amounts and eligibility by contract, tenure, role, or employee group.
- Accrual frequency and treatment of new hires and employees leaving mid-period.
- Carry-forward, expiry, encashment, and negative-balance rules.
- Working-day calendar, weekly rest days, public holidays, and property-specific calendars.
- Half-day, hourly, overnight, and cross-period leave handling.
- Evidence requirements and who may access sensitive attachments.
- Leave cancellation, recall, and emergency retroactive request rules.
- Approval matrix, delegation, and escalation rules.
- Payroll treatment for each leave type.

## Scope boundary

This decision records the configurable leave-management model and its control principles. It does not authorize database migrations, production changes, or implementation of jurisdiction-specific statutory entitlements and payroll formulas.
