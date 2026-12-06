# Phase 3 — Rooms, housekeeping and maintenance

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Scope reviewed

- Physical accommodation inventory and room readiness/release gate.
- Housekeeping task lifecycle, room checklists, inspection, re-clean, deferral and service refusal.
- Housekeeping defects and referral to linked maintenance work orders.
- Maintenance assets, work-order lifecycle, technician assignment, repair evidence and closure review.
- Preventive maintenance plans and room maintenance restrictions.
- Employee task visibility and property/department-scoped assignment candidates.

## Changes in this phase

1. Housekeeping and maintenance technician identity is now taken only from the explicitly selected active employee account (`activeEmployeeId`). The previous fallback that guessed the first employee matching the user's preview role has been removed; a role name is not proof of which staff member is acting.
2. When an employee workspace has no active staff identity selected, both screens show a clear bilingual explanation rather than silently attributing work to another employee.
3. The shared staff registry now evaluates role-grant effective dates using the active property's local business date, avoiding UTC date-boundary errors when a property timezone differs from the browser/server timezone.
4. Existing assignment filters continue to require active employment, active login account, matching property and department. Housekeeping and maintenance remain preview workflows; no real employee notification or server-side authorization is claimed.

## Existing workflow protections verified in the reviewed source

- Housekeeping tasks require all required checklist items before completion; inspection is a separate step.
- A room is not clean while any task is queued, assigned, in progress, deferred, refused, awaiting inspection or marked for re-clean.
- A maintenance referral remains unresolved until its linked work order is closed; cancelling a work order does not prove repair.
- Work orders cannot be assigned to a free-text technician name; a linked employee ID is required.
- Technicians must record meaningful work evidence before submitting a repair for review; closure requires review state and recorded work.
- Cancelling a work order does not clear a room's prior maintenance restriction; an out-of-order restriction is not silently downgraded by opening or progressing another order.
- Room release continues to require independent occupancy, housekeeping, inspection, maintenance, inventory and DND gates.

## Verification status

- Earlier runs for the housekeeping/maintenance identity UI changes passed lint, typecheck, unit tests and production build.
- GitHub Actions run `47617608466` for commit `ba1cbb415105add3ddaa482bf8b931bd274e7d17` completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 45 test files passed, 528 tests passed. Existing unit coverage includes employee assignment eligibility, role effective dates, task identity filtering, housekeeping transitions, defect-to-work-order linkage and room release gates.
- No browser visual/E2E run is claimed here.

## Remaining explicit dependencies

- Task state, assignments, work orders, assets, inspection outcomes and audit events remain in-memory preview data.
- Backend must derive actor identity from authenticated sessions, verify current property membership and role grants, and persist task/inspection/repair transitions transactionally.
- Photo evidence, device telemetry, spare-parts inventory, purchasing, contractor access, maintenance costs to accounting, and notifications are not connected.
- Preventive maintenance scheduling is a preview plan list; no scheduler or automated work-order generation is active.

## Exit criteria

1. Current-head CI passes lint, typecheck, unit tests and production build.
2. Browser acceptance review exercises housekeeping assignment/checklist/inspection/re-clean/defect referral and maintenance assignment/repair/review/closure in Arabic RTL and English LTR.
3. Room readiness is checked after checkout cleaning, defect referral, work-order cancellation and repair closure.
4. The 132-decision audit maps the room/housekeeping/maintenance decisions to screens, code evidence, tests and backend dependencies.
