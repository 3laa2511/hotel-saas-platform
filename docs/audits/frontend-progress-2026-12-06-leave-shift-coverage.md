# Leave and shift coverage review — 2026-12-06

## Change
- Leave requests continue to surface same-employee, same-property shift overlaps for active request states (submitted, under review, approved).
- The leave approval UI now requires a manager to explicitly acknowledge review of related draft and published shifts before approving a request with a shift conflict.
- The acknowledgement is recorded as `shiftCoverageReviewed: true` on the approval audit event and shown in the request history timeline.
- The decision comment remains required for approval/rejection. The UI does not automatically reject a leave request, cancel or reassign a shift, or change attendance/payroll.
- Requests without a related shift conflict do not require or receive a coverage-review acknowledgement.

## Tests
- Added service-level tests for an approval event with an explicit coverage-review acknowledgement and for an approval without that acknowledgement.
- Existing conflict tests continue to verify employee/property/date matching and distinguish pending vs approved leave and draft vs published shifts.

## Boundaries / next work
- The acknowledgement is a frontend preview state only; it is not a durable audit record or server-enforced approval gate.
- The current overlap detector is date-based and relies on each assignment's workDate; it does not yet calculate cross-midnight overlap intervals or staffing coverage sufficiency.
- A future scheduling/leave backend must atomically re-check conflicts at approval time, derive the reviewer from the authenticated session, enforce company/property/department membership, persist the review event, and expose a policy-configured coverage workflow.
- No legal leave policy, balance deduction, payroll effect, or automatic schedule mutation is inferred.
