# HR development closure — 17 December 2026

Decision: close the current development workstream and freeze HR feature scope at migration 084, in response to the owner's direction to finish this phase without paid services. Advance procurement/inventory development; do not reopen HR feature development unless a regression or mandatory release blocker requires a fix. This is NOT full operational acceptance and does not waive HR-06–11.

## Delivered baseline
- Migrations 001–084 applied to the dedicated hotel staging project.
- HR attendance, shifts, leave, corrections, swaps, recruitment, development, ordinary staff access lifecycle, job-title history, independent promotion approval, same-company transfers and department-supervisor approvals implemented.
- Hosted SQL regression evidence includes access boundaries, supervisor grant/revocation, shift swaps, leave conflicts and document metadata sharing/hold/archive. The isolated hosted SQL tests rolled back their temporary mutations. The separate signed-session acceptance retained synthetic audit history. Existing positive-session scripts require protected synthetic credentials.
- Database CI 49935111556 and web CI 49936630229 passed; scanner CLI integration 49937905284 passed with synthetic signatures. The most recent launcher-only web run 49937905549 was still in progress when checked. Preview dpl_8etixKaqhTFRJAKPMHAZFZWJNLBt was READY on d684bc2 and returned unauthenticated 401 on the session API.

## Release backlog at the freeze

Later [signed-session evidence](hr-signed-session-results-2026-12-17.md) closes HR-06 through HR-08. HR-09 through HR-11 remain open. The table records the original backlog.
| Item | Required evidence |
| --- | --- |
| HR-06 | Signed Auth sessions, login/refresh/logout, revocation and two-tenant browser/API isolation |
| HR-07 | Real signed-session employment lifecycle, transfer and independent approvals |
| HR-08 | Signed-session operational HR workflows and housekeeping linkage |
| HR-09 | Isolated local scanner, actual Storage HTTP quarantine/clean/rejected/download, controlled cleanup and recovery |
| HR-10 | Invitation confirmation, abuse controls, and actual push delivery/revocation |
| HR-11 | Final operational acceptance decision, including HR-06–10 |

Keep document uploads, invited signup and external push disabled in shared preview and production until their individual checks pass. Resolve any core signed-session issues before pilot. No real employee data, production release, or new paid service. The owner has not waived security or full acceptance. An unavailable test remains OPEN, never PASS.

Next development workstream: procurement, suppliers and inventory. Existing preview records must not become authoritative automatically; deliver a scoped persisted vertical slice with SQL and API tests, then integrate UI and check real sessions during consolidated acceptance. Keep scope and progress denominators stable.
