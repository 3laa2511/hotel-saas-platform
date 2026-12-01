# Decision Record 0008 — Flexible Shifts and Scheduling

**Project:** Hotel SaaS Platform  
**Status:** Flexible shift and property-level scheduling direction confirmed; detailed attendance rules, shift templates, and approval policies remain to be configured.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The platform will provide a flexible, configurable shift and scheduling system. Each property may create and manage schedules appropriate to its operating needs, within company-wide policies and delegated permissions.

The initial model supports:
- Morning, evening, and night shifts.
- Variable start and end times.
- Employee-specific and department-specific schedules.
- Weekly and monthly rotation patterns.
- Shifts crossing midnight.
- Different schedules by property, department, role, and employee.
- Temporary schedule changes and substitutions.

These are capabilities, not fixed shift hours. No default start/end times or grace periods are established by this decision.

## 2. Company and property governance

- Head Office may define reusable shift templates and company-wide attendance policies.
- Each property may create local shift templates and schedules within its delegated authority.
- A property manager or authorized scheduler may assign employees only within their permitted property/department scope.
- Central HR may oversee schedules across all or assigned properties according to explicit permissions.
- Local schedules must not silently alter another property's schedules.
- Template updates should not retroactively change published schedules unless an authorized user explicitly applies a reviewed change.

## 3. Scheduling capabilities

The system should support:
- Shift templates with local start/end times and timezone.
- Effective-dated employee and department assignments.
- Weekly/monthly repeating patterns and rotation cycles.
- Rest days and non-working days.
- Break periods, including paid/unpaid classification where policy requires.
- Overnight shifts with correct attribution to the intended work date/payroll period.
- Split shifts or multiple shifts in a day if the company requires them.
- Temporary substitutions, shift swaps, and schedule exceptions.
- Published schedules, drafts, and change history.
- Conflict checks for overlapping assignments, unavailable employees, and rest-period rules where configured.

## 4. Attendance calculation relationship

- Attendance punches from devices, mobile, and authorized manual entry are evaluated against the employee's effective scheduled shift.
- Calculate lateness, early departure, absence, overtime, worked duration, and missing punches according to approved policies.
- Define handling for punches before/after scheduled time, overnight shifts, breaks, grace periods, and cross-midnight attribution through explicit policy.
- A missing punch must be flagged for review; the system must not invent a punch.
- Schedule changes after a shift has occurred must be auditable and must not silently rewrite previously approved attendance or payroll results.
- Payroll must use validated attendance results and approved payroll rules, not raw schedule data alone.

## 5. Publishing, changes, and notifications

- Schedules should have draft, published, and superseded/cancelled states as appropriate.
- Employees should be able to view their own published schedules if they have platform access.
- Changes to a published schedule must record the actor, timestamp, affected employees, reason, and before/after values.
- The platform should support notifying affected employees when schedules are published or changed, subject to notification preferences and available channels.
- Shift swaps and substitutions must follow configurable approval rules where required.

## 6. Still to be decided

- Standard shift templates, if any, and whether company-wide defaults are required.
- Maximum/minimum shift duration and required rest periods.
- Break policy and paid/unpaid treatment.
- Grace periods, rounding, overtime eligibility, and night-shift premiums.
- Weekly rest days, public holidays, and holiday/overtime treatment.
- Shift swap and substitution approval rules.
- Schedule publication lead time and employee acknowledgement requirements.
- Rules for split shifts, on-call work, and temporary assignments.
- Applicable labor-law requirements and validation by the client's HR/legal advisers.

## 7. Implementation guardrails

- Do not hard-code shift hours, grace periods, overtime rates, or legal limits.
- Store timestamps consistently and interpret shifts in the property's configured timezone.
- Handle overnight shifts and daylight/timezone edge cases explicitly.
- Do not let a template update silently rewrite existing published schedules.
- Preserve schedule and attendance history for audit.
- Enforce schedule management by role, property, and department scope on the server.
- Do not calculate final payroll from unreviewed schedules or raw punches.
- Do not create database migrations or production changes until the detailed attendance, scheduling, and payroll policies are sufficiently specified and approved.
