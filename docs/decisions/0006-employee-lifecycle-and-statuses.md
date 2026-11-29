# Decision Record 0006 — Employee Lifecycle and Employment Statuses

**Project:** Hotel SaaS Platform  
**Status:** Lifecycle direction confirmed; detailed transition rules, required documents, and HR procedures remain configurable and subject to client policy.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The employee domain will support a configurable employment lifecycle. The initial suggested statuses are:

- Applicant — a candidate being considered for employment.
- Onboarding / Pending Hire — a person in the hiring and onboarding process who is not yet an active employee.
- Active — currently employed and active in their assigned position.
- On Leave — an active employment relationship with an approved leave period.
- Temporarily Suspended — employment or work duties are temporarily suspended under an authorized HR process.
- Employment Ended — the employment relationship has ended.

Authorized central HR administrators may configure additional statuses and labels without code changes, subject to controlled governance.

## 2. Status is not the same as account access

- Employment status and platform account status are separate.
- Applicant or onboarding status does not automatically grant platform access.
- Leave, suspension, or employment end triggers an access review/restriction workflow according to company policy; the status label alone must not be treated as the complete authorization rule.
- Some employees may retain narrowly scoped access during leave or transition when explicitly approved for a defined business reason.
- Ending employment must not delete the person's historical HR, payroll, attendance, approval, or audit records.

## 3. Employment history and assignments

The system must preserve effective-dated history for relevant events, including:
- Hiring and onboarding milestones.
- Employment status changes and reasons.
- Position, job title, grade, and contract changes.
- Property and department transfers.
- Manager and reporting-line changes.
- Promotions, temporary assignments, and acting roles.
- Leave periods, return-to-work events, suspensions, and end-of-employment events.

Historical assignments must remain available for audit and historical reporting. A current assignment must not overwrite the record of a prior assignment.

## 4. Transition governance

- Define permitted transitions and required authorization by status and event.
- Record who initiated, reviewed, and approved a material employment change, with timestamps and reasons.
- Support effective dates and, where applicable, scheduled future changes.
- Prevent invalid or contradictory status periods.
- Support rehire as a new employment episode or assignment linked to the same person's history, according to a policy still to be finalized.
- Preserve supporting evidence and references according to approved HR retention policy; do not assume every document must be stored in the platform.

## 5. Configuration requirements

- Status definitions, labels, active/inactive availability, and permitted transitions should be data-driven.
- Additional statuses must not bypass required HR approvals, access reviews, or audit controls.
- Retiring a status must not rewrite historical records that used it.
- Company HR governance determines which statuses are available and who may use them.
- Property-level HR users may operate only within their assigned scope and delegated permissions.

## 6. Still to be decided

- Exact transition graph and approval requirements.
- Whether Applicant and Onboarding records live in the employee domain or a separate recruitment domain.
- Leave categories, accrual, balances, eligibility, and approval rules.
- Suspension types and due-process requirements.
- Rehire and multiple-contract handling.
- Notice periods, termination reasons, final settlement, and exit checklist.
- Employee document types, access, retention, and legal requirements.
- How each employment event affects schedules, payroll, attendance, and user-account access.

## 7. Implementation guardrails

- Do not treat a status change as permission to erase history.
- Do not conflate employment status with login/account status.
- Do not hard-code status labels or allow arbitrary transitions without policy validation.
- Preserve effective-dated employment and assignment history.
- Enforce HR access by role and scope on the server.
- Do not create database migrations or production changes until detailed HR lifecycle and access rules are sufficiently specified and approved.
