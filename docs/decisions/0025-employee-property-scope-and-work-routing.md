# Decision 0025 — Property-Scoped Employee Workspaces and Task Routing

- Status: Accepted for frontend design
- Date: 2026-12-01
- Scope: Employee identity, property assignment, department work queues and operational task lifecycle

## Employee identity and property scope

1. An employee record is distinct from a login account. The account is linked to the employee record; role assignments define what the account can do.
2. Every employee's active property assignment is explicit. An employee dashboard opens in the property scope assigned to that employee, not a global list of all hotels.
3. A user may have more than one property assignment only through explicit scoped assignments. The active property context must be selected/authorized, not inferred from the email domain.
4. Department membership and job title are distinct from permissions. An employee may have an operational role in a department, while permissions are granted through scoped role assignments.
5. Suspended, revoked, ended, or inactive accounts/employees cannot receive new tasks.

## Task routing

1. Any authorized employee may report a room, guest, facility, service, or general operational issue for the active property.
2. A report is routed to a target department queue (e.g. Front Office → Housekeeping or Maintenance). It may remain unassigned in that department queue until an authorized supervisor assigns it.
3. Assignment is restricted to active employees with active accounts in the same property and target department. Cross-property and cross-department assignment is rejected.
4. Department supervisors may assign/reassign and verify work within their department. Property/operations management may oversee and assign across departments according to their property scope.
5. Employees see their own assigned tasks and reports; department supervisors see their department queue; property/operations managers see the authorized property's task board.
6. Task lifecycle: Assigned → Accepted → In Progress → Blocked/Completed → Verified, with controlled cancellation/rework transitions. Completion and verification are separate actions.
7. Every change records actor, timestamp, action, and optional reason/note. A future backend must persist this as an audit trail and deliver notifications to the assignee.

## Frontend preview boundary

- The current frontend demonstrates an account-scoped "My Work" screen, sample employees linked to the People & Access registry, department queues, assignment checks, and task status history.
- The account selector is a preview-only identity switcher, not authentication. Email/password sign-in, session issuance, server-enforced tenant/property isolation, real-time notifications, durable task history and concurrency controls require the backend.
- Existing housekeeping and maintenance operational records remain their own domain models until explicit adapters connect them to the shared task/work-order service. The new staff inbox is not a claim that every legacy work order is already synchronized.


## Operational source integration boundary (2026-12-01)

- Housekeeping tasks and Maintenance work orders are surfaced in My Work as stable read-through projections, not duplicated records.
- Source domain modules remain authoritative for all source-record lifecycle changes. The unified inbox links to the owning module and does not expose generic status/assignment actions for projected records.
- Do not map legacy free-text assignee names to employee accounts by guesswork. Until source records carry employee IDs, they remain unassigned in the unified inbox.
- Guest Services requests, complaints, housekeeping defects, and cross-module write-through synchronization remain open integration work.
