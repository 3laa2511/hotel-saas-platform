# Phase 1 — HR, people, access and approvals

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Included frontend domains

- Employee directory and employment status preview.
- Separate employee records and login identities.
- Login account lifecycle transitions and invitation preview.
- Scoped role assignment eligibility and effective-date lifecycle.
- Organization department/property placement safeguards.
- Leave requests, manager review, shift coverage acknowledgement, leave history and attendance conflict review.
- Shift templates, employee scheduling, publication, cancellation, shift swaps and review trail.
- Attendance manual punches, CSV import preview, sequence anomaly review and correction proposals.
- Approval policy validation, ordered stages, separation of duties, revision and execution preview.

## Changes in this closure batch

- Shift overlap detection now converts each shift's local start and end through the configured property timezone. It no longer interprets the shift in the browser/server machine timezone.
- Overnight shifts calculate the next local calendar date before conversion.
- Invalid or ambiguous local shift times are rejected as `invalid_time`, including daylight-saving gaps/folds.
- Employment status changes now require a reason, validate allowed lifecycle transitions, and append a history event.
- Ended employment is terminal in this employment record; rehire must create a new employment relationship rather than reopening the ended record.
- Ending or suspending employment raises an explicit separate access-review requirement. It deliberately does not silently mutate the login account or revoke role assignments.
- Added service tests for employment transition validity, required reason, timestamp/actor validation, and access-review signaling.

## Validation

- Lint and TypeScript checks passed on the HR service/UI changes in the relevant runs.
- The first DST test run exposed a fixture whose shift template was not effective on the test date; the test fixture was corrected to start before the DST transition.
- The corrected full CI run for commit `b8b322954203cb72951ef206cee3690a6c741981` is the required final gate. Do not mark this phase closed until that run reports success for lint, typecheck, unit tests and production build.
- Empty `catch { }` blocks were not found in the reviewed HR, attendance and shift scheduling files.

## Explicit limitations (not frontend-complete)

- All data mutations remain browser preview state; no durable persistence or cross-user synchronization.
- Login invitation does not send email; authentication, MFA, password reset, session lifecycle and server authorization remain backend work.
- Permission editor is a preview template editor; no server-enforced policy evaluation exists.
- HR actor attribution in this preview is not a trusted identity. Backend must derive actor identity from the authenticated session.
- Employment end/suspension requires a separate access review; no automatic account revocation is performed.
- Attendance device import is a validated CSV preview, not a live biometric/device connector.
- Attendance corrections and leave/shift audit trails are in-memory and are not immutable server audit records.
- Leave balance accrual, payroll effects, labor-law rules, overtime calculations, staffing adequacy and policy thresholds must be configured and enforced server-side; no jurisdiction-specific values are invented here.
- Approval policy thresholds and actual execution integrations remain backend/configuration dependencies.

## Exit criteria

Phase 1 may be called frontend-closed only after:
1. The corrected GitHub Actions run succeeds end-to-end.
2. The browser preview is exercised for employee/account/role, leave, attendance, shifts and approval flows in Arabic RTL and English LTR.
3. The 132-decision audit maps each HR-related decision to its screen, implemented workflow, test evidence and backend dependency.
4. No placeholder workflow is represented as a successful real-world action.

This document records frontend preview progress, not production readiness or backend completion.
