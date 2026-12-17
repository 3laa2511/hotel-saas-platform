# Signed HR acceptance on 17 December 2026

Dedicated hotel staging only. The built web app ran on loopback against hosted Supabase Auth and PostgreSQL. The second run used the preview launcher on a987827 (web code 077c857, migrations through 084). The original operational writes used 58f7176 with migrations through 080. No production access or real employee records were involved.

## HR-06 · Identity and tenant boundaries

- A one-time, protected Auth setup created seven confirmed synthetic users without sending email. The administrative code was replaced with an inert HTTP 410 response after the batch. Synthetic data covers two companies, three hotels and two pairs of property manager and employee logins. The remaining identities support review, team work and future scanner testing.
- Run the [staging launcher](../../apps/web/scripts/hr-staging-acceptance.sh) with the staging URL and publishable key in the environment. Supply protected JSON on stdin matching the [fixture schema](../../apps/web/scripts/hr-session-acceptance.mjs). Each of the four actors needs an independent account and a single active hotel assignment. The sibling hotel belongs to the primary company and must remain inaccessible to all four actors. Refresh expired QA grants only within the test window.
- The launcher exited successfully for all four accounts. Anonymous and invalid logins were denied. Only the assigned hotel appeared. Profile privacy, employee restrictions, scoped lists, unrelated company and sibling hotel denials, refresh, local sign-out and rejection of both original and rotated access tokens passed.
- Chromium exercised four consecutive sign-ins and sign-outs in the same browser at 390 × 844. Each selector showed exactly the expected hotel. Each manager saw their worker and no foreign worker in the access register. Employees had no management mode. Arabic content measured 366 px within 366 px available. An earlier check assumed the second hotel offered department transfer even with only one department. The corrected check inspected the worker identity directly.
- In a separate desktop-to-mobile run the primary manager viewed Arabic transfer history. The protected [preview](https://hotel-saas-ml46un21o-mazenmahmoud88887-5885.vercel.app/people-access) on 58f7176 returned 200 on both HR pages, 401 on anonymous session and 405 on GET workforce. Positive credentials were exercised only through the local app connected to staging.

## HR-07 · Employment and access changes

| Exercise | Observed outcome |
| --- | --- |
| Transfer between departments and back | Active shifts and cleaning assignments blocked moves. After resolution, only the new role was effective in the same session. Expiry stayed fixed. A changed replay and stale start were denied. Two requests left two audit entries. Both pre-transfer invites failed. |
| Departure, new invitation, access removal | Departure removed all hotel scopes. Old, withdrawn, wrong-recipient and reused codes were denied. A newly issued invitation restored access once. Revoking its grant removed access again in the existing session. |
| Job title and promotion on 084 | Initial title and independently approved promotion created two history entries. Self-approval returned 403. Employee view omitted actors and reasons. Management retained both. No elevated role followed the title. |
| Supervisor on 084 | Requester approval denied. A distinct time-limited company HR reviewer granted and later revoked the mapped supervisor role. Each change appeared on the next session read. The ordinary grant survived. Two approved records remained after replay. |
| Property transfer on 084 | Single-property manager denied. Dual-property reviewer moved a second worker between hotels of one company and back. Old hotel returned 403 on each move. Destination access and original expiry were verified. Two audit entries survived retries. Single-property manager could not read dual-property history. |

These checks cover the frozen scope. They do not authorize arbitrary elevated roles or define new company personnel policies.

## HR-08 · Operational workflows

| Exercise | Observed outcome |
| --- | --- |
| Shift, swap and dispatch | Publish replay returned the same ID. First-version acknowledgment was invalid by contract. A changed shift rejected stale acknowledgment and accepted the current version twice. Replayed check-in, check-out and the dispatch availability flag agreed. Swap required a different peer and a manager. Shift times exchanged and both future shifts could be cancelled. |
| Correction, attendance and notifications | Self-approval denied. Independent approval of a missed shift left two completed shifts, zero missing and eight worked minutes for the local day. Reading an in-app notification reduced the unread count by one. |
| Leave, absence and permission | Stale budget and insufficient balance rejected. A 120-minute leave against 180 minutes left 60. Cancellation restored 180. Approved absence left the balance unchanged. Permission supported approval and cancellation. |
| Recruitment | Requisition self-approval, missing consent, premature interview completion and offer self-approval were blocked. Separate paths exercised candidate withdrawal and a completed interview followed by independent offer approval and recorded acceptance. |
| Development | Worker submitted training and performance evidence. Training completed. Assessor could not publish their own assessment. Another manager published and the worker acknowledged. |
| Cleaning | Manager dispatched two workers. Lead acknowledged and started the task. Unassigned foreign participant was rejected. Replayed completion produced one history entry with actual team, times, elapsed minutes and independent inspector. |

## Release controls still open

- HR-09. Private metadata sharing, separation from another worker, hold blocking archive, release, unshare and archive passed. File reservation, upload and download returned 503 while disabled. No hosted clean or rejected object was tested. Storage listing returned HTTP 200 and zero entries for anonymous, manager and two employee clients on an empty bucket. This cannot demonstrate isolation of populated objects. Keep the full [file gate](hr-file-staging-acceptance.md) open.
- HR-10. The verified-account invitation tests and in-app read receipt do not establish email delivery, abuse controls or browser push delivery and revocation. These features remain disabled.
- HR-11. Operational sign-off depends on both open gates. Preserve the development freeze and zero-paid-service constraint.

## Regression evidence

[Web checks on 58f7176](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49931081305) passed. The original local run passed 1,001 tests across 122 files, type checking and build. Lint reported 17 existing warnings and no errors. [Web checks on 077c857](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49937905549) and the [offline scanner suite](https://github.com/3laa2511/hotel-saas-platform/actions/runs/49937905284) also passed. The adapter, direct HTTP journeys and browser assertions have different coverage. No test secrets or bearer tokens are stored in this report.

## End of the QA window

After the procurement checks, the setup function remained inert on version 2. All seven synthetic accounts returned HTTP 204 on provider sign-out. The final aggregate check found zero remaining QA sessions, active memberships, unrevoked company, property or department grants, and enabled QA scanner identities. Synthetic history remains in the isolated hotels. The local password fixture was removed. A future acceptance run needs a newly authorized QA window and confirmed synthetic credentials.
