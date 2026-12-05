# Leave submission actor attribution — 2026-12-05

## Change
- Leave request ownership remains `employeeId`; the person performing submission is now recorded independently as `actorEmployeeId`.
- The initial `submitted` history event records the actual active employee account performing the action, rather than assuming the leave owner submitted it.
- The leave request preview service rejects a missing actor with `actorRequired`.
- The route verifies that the acting account exists in the staff registry and is active before creating the request. The submit control also requires an active actor identity.
- This supports both employee self-service (owner and actor are normally the same person) and manager-assisted submission (owner and actor may differ).

## Tests
- Existing leave creation, validation, overlap, evidence and history tests now supply an explicit actor.
- Added coverage for a manager submitting on behalf of another employee and for a missing actor.
- Existing transition history tests continue to verify separate reviewer identities.

## Boundaries / remaining backend work
- This is still volatile frontend preview state. It is not a durable or immutable audit log.
- The active employee ID and preview role are client-side demo state, not authenticated identity.
- Backend implementation must derive actor identity from the authenticated session, authorize the actor against the employee/property/company scope, and persist request + audit event atomically.
- No entitlement balance, payroll, paid/unpaid treatment, approval delegation, or statutory policy is inferred or mutated by this change.
