# Attendance actor and property-boundary safeguards — 2026-12-05

## Change
- Manual attendance entry and approved-leave exception review now require an active employee account in the current property when operating in the property workspace. Company-workspace HR actors may act across the currently selected property, subject to the preview role gate.
- Correction requests use the verified active actor record rather than a nonempty arbitrary ID.
- Correction review controls require the same verified actor scope and continue to prevent the requester from approving their own correction.
- Correction proposal history is filtered to the currently selected property, preventing local page state from showing a prior property's proposals after a workspace/property switch.
- Existing personal attendance views remain filtered by the active employee and property; manager summaries remain property-filtered.

## Verification
- GitHub Actions for the preceding leave actor-attribution change passed lint, typecheck, unit tests and production build.
- This attendance follow-up has its own CI run pending; do not treat it as verified until that run completes.

## Boundaries
- These are client-side preview guards. Preview role, active employee selection and in-memory correction proposals are not authenticated or durable.
- Backend must derive actor identity from the authenticated session, enforce role + company/property/department membership, and persist audit events atomically.
- No payroll or entitlement calculations are introduced.
