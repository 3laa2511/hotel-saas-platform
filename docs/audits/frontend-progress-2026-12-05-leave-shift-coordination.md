# Leave and published-shift coordination preview — 2026-12-05

## Delivered
- Added `getLeaveShiftConflicts` to the leave preview domain.
- Detects leave requests overlapping draft or published shifts for the same employee and property when the shift work date falls inside the inclusive leave date range.
- Includes submitted and under-review requests as pending warnings and approved requests as higher-priority approved-leave conflicts.
- Excludes rejected, cancelled and withdrawn requests; excludes draft/cancelled shifts, other employees, other properties, and assignments whose template cannot be resolved in the same property/department.
- Added bilingual responsive conflict panels to leave management and shift scheduling, using the shared leave and schedule preview providers.
- Added an attendance exception panel that flags manual/device punches occurring during approved leave, converting each punch instant using its recorded property timezone.
- Added a manager-only, in-page HR review action for each attendance/approved-leave exception. A required note, preview reviewer identifier and review timestamp are retained in component memory for the current page session; the row visibly changes to reviewed.
- Schedule publication now blocks draft assignments that conflict with approved leave; pending leave remains a visible warning and does not hard-block publication.
- Added tests for pending/approved shift conflict detection, draft publication safeguards, employee/property isolation, inactive leave statuses, and attendance-during-approved-leave exceptions with property-local date handling. Manual punch creation now blocks malformed or internally conflicting existing shift history, duplicate event types, orphan check-outs and reversed timestamps; a manager-facing explanation and targeted tests cover these cases. Weekly attendance summaries now explicitly flag orphan check-outs, check-outs timestamped before check-in, and duplicate check-in/check-out events as sequence anomalies. A bilingual HR-facing panel displays all original events for each anomalous shift (IDs, event types, sources and property-local timestamps), including duplicate check-ins, without silently discarding or rewriting source events. Attendance summaries now ignore malformed event timestamps and have coverage for ordered duration calculation, malformed-event exclusion and employee/property isolation. Attendance timestamp conversion now also rejects repeated/nonexistent local times across non-hour daylight-saving transitions, with coverage for the 30-minute Australia/Lord_Howe transition and a fixed Riyadh conversion. The local-date validator also rejects malformed derived date strings without suppressing valid timezone-converted dates.

## Explicit non-behavior
- This is a local preview alert only. It does not cancel, edit, suppress, reassign or swap any shift.
- It does not block leave approval or publishing a schedule.
- No attendance punch, payroll, leave balance or legal entitlement is calculated or changed.
- Attendance exception review state is also volatile component state: it is lost on refresh/navigation and is not an authoritative or immutable HR audit event. Server persistence, authenticated reviewer identity/authorization, concurrency-safe approvals, durable audit events and policy rules remain backend work.
- Conflict dates use the assignment's `workDate`; overnight shifts are represented by their starting work date, not expanded into a second calendar date.

## Validation
- Added unit coverage in `apps/web/src/test/leave-management.test.ts`.
- Earlier attendance/timezone CI passed. The first manual-punch sequence test run exposed an orphan-checkout guard gap; that guard was corrected, and the expanded summary/UI change is awaiting branch-head CI.
