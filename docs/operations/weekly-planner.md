# Weekly schedules and task handover

Migration 162 adds the platform planner at `/team-planner`. Select a hotel, a staff member, a week, then a time and the workdays. Select another time to add different days. Repeating approves one to four weeks, subject to the eleven-week forward limit. Use immediate release to show all those weeks now or Thursday release to make each week visible separately. Withdraw a pending or blocked week to edit it. Use existing shift management for corrections after publication.

The planner uses Saturday through Friday in the property's time zone. No hotel opening hours or operating-day cutoff are used. An end earlier than the start means the following day. Equal times are rejected. An overnight shift is one record spanning two calendar cards. Coverage shows the union of published shifts across the team. A covered interval means at least one scheduled person, with no department or staffing-level guarantee. Verify actual attendance separately.

Staff and managers use `/my-week` to acknowledge their own shifts. Acknowledgement does not check anyone in or bypass the individual code. The first release has a receipt and subsequent versions use the existing shift change acknowledgement. Use `/my-tasks` to record personal work, start room jobs, and complete tasks with an optional internal note. The owner sees completion times and notes in the task tab. Foreground views refresh every 30 seconds. Current-week results include older unfinished tasks. Completed tasks are filed under the assigned date.

## Release and recovery

The existing authenticated workforce endpoint calls `hotel_weekly`. The database validates the portal and branch, keeps unreleased schedules private and checks grants again at release. The private cron job `hotel-publish-weeks` polls every five minutes for up to 100 due batches. Each batch is due at midnight on the Thursday preceding its Saturday. Late approvals publish due weeks immediately. Each employee-week inserts into the existing shift register atomically. Conflicts, revoked privileges or approved leave block publication. Inspect the employee and week to withdraw a blocked batch, review the conflict and reapprove.

Apply 162 after 161 and verify the cron job is active. For operational rollback, pause the named job and restore the previous application with deployment authorization. Preserve shifts, notes and batches. Review pending dates before resuming the job. Use a forward migration for corrections. Never delete issued shifts to roll back a release.

## Verification

Run TypeScript, ESLint, Vitest and the production build in apps/web. Run database/postgres/check.sh with local PostgreSQL 17 and Chromium. The isolated suite advances one batch deadline, calls the scheduler, checks confidentiality, repeat, concurrent retries, overlap and withdrawal, and exercises the owner and staff pages. It does not send production notifications or create live schedules.
