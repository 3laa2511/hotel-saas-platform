# 0096 — Guest Wake-Up Calls & Scheduled Reminders Management

- **Status:** Approved product decision
- **Decision area:** Guest-requested wake-up calls and scheduled time-based reminders
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application and Guest Portal where appropriate; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Provide a reliable, auditable workflow for guests to request wake-up calls and other agreed scheduled reminders during a stay. The system records the request, confirms its details, schedules execution, captures the attempt and outcome, and supports controlled retry or escalation when the guest is not reached.

The service is operationally important but is not an emergency alert, medical reminder, public alarm, or guaranteed delivery service. The property must define its actual supported delivery channels and fallback procedures.

## 2. Relationship to Existing Modules

- Guest Communication & Messaging (0078) owns the unified communication channel policies, preferences, and message history.
- Call Center & Contact Center Management (0054) owns call queues, telephony operations, agent workflows, and PBX/provider abstraction.
- Guest Portal (0053) may let an authenticated guest request, review, change, or cancel a wake-up call.
- Guest Identity & Party Management (0079) owns canonical guest identity and party relationships.
- Reservations & Front Office (0022) owns reservation, room assignment, and stay lifecycle.
- Guest Preferences, Privacy & Consent (0081) governs applicable communication preferences and consent.
- Information Security & Privacy (0045) governs access, audit, data minimization, and retention.
- Security & Safety (0021) owns emergency and safety incident procedures; this module is not a substitute.
- IT & Communications Management (0029) owns telephony/network asset records and technical support boundaries.
- BI & Executive Reporting (0043) owns official KPI definitions.

This module coordinates scheduled guest requests and their operational fulfilment. It must not create a parallel contact-centre, telephony, guest identity, or messaging system.

## 3. Scope

The module supports:
- Guest-requested wake-up calls at a specified local date and time.
- Repeat or recurring wake-up requests only where the property explicitly enables them and the guest confirms the recurrence.
- Other simple, guest-requested scheduled reminders that the property has approved for this service.
- Requests entered by authorized front-desk or contact-centre staff on the guest's behalf.
- Confirmation, modification, cancellation, execution attempts, outcomes, retries, and escalation.
- Operational queues and reports for pending, due, failed, and completed requests.

The module does not infer or create reminders from guest behaviour, medical information, calendar data, or AI predictions.

## 4. Request Creation and Required Details

Each request should capture:
- Unique request reference.
- Property and relevant reservation/stay.
- Guest profile and intended recipient.
- Room or contact destination, resolved from authoritative current stay data.
- Request type: wake-up call or an approved reminder category.
- Requested local date and time.
- Property time zone and explicit time interpretation.
- Preferred delivery channel, if supported and permitted.
- Language preference, where supported.
- Whether the guest requests a retry or escalation, selected from property-approved options.
- Request source: guest portal, front desk, contact centre, or another authorized staff workflow.
- Created-by actor, timestamp, and any staff member who entered it for the guest.
- Confirmation status and terms or notice version where applicable.

The system must distinguish the guest's requested time from the time the request was entered, confirmed, scheduled, attempted, or completed.

## 5. Time Zone, Daylight Saving, and Scheduling

- Use the property's configured time zone for guest-facing local times.
- Persist an unambiguous timestamp and the applicable time-zone identifier; do not rely only on a bare local clock string.
- Handle daylight-saving transitions and ambiguous or nonexistent local times explicitly according to a documented scheduling policy.
- Display the full date and local time in confirmations to avoid ambiguity.
- Do not silently shift a request when property time-zone configuration changes; preserve the originally confirmed instant and flag any material display or scheduling impact for review.
- Reconcile scheduled requests after service restart or scheduler interruption so eligible requests are not silently lost or duplicated.
- Use idempotent execution references to prevent duplicate attempts caused by retries, worker restarts, or webhook redelivery.

## 6. Guest Confirmation

A request is not considered confirmed until the guest or authorized staff member has reviewed the date, local time, destination, and delivery method and the system has acknowledged successful scheduling.

Confirmation should include:
- Request reference.
- Property-local date and time.
- Recipient/room context in an appropriately private format.
- Selected delivery method.
- Retry/escalation expectation, if any.
- Instructions for modifying or cancelling the request.

If the property cannot schedule the requested time or channel, it must clearly report that the request was not confirmed. Do not display a success state based only on a client-side submission.

## 7. Request Lifecycle

Support explicit states such as:
1. Draft.
2. Submitted.
3. Validation pending.
4. Awaiting guest/staff confirmation.
5. Confirmed and scheduled.
6. Due for execution.
7. Attempt in progress.
8. Attempt completed — guest answered / acknowledgement received.
9. Attempt completed — no answer.
10. Attempt failed — technical or operational error.
11. Retry scheduled.
12. Escalation required.
13. Completed under configured policy.
14. Cancelled by guest.
15. Cancelled by authorized staff with reason.
16. Expired because the stay or request window ended.
17. Exception requiring manual review.

Keep request status separate from telephony delivery status, guest answer/acknowledgement, reservation status, and any contact-centre incident.

## 8. Delivery Channels and Provider Boundaries

The property may enable one or more supported delivery methods after operational and technical validation, such as:
- A room telephone through an approved PBX/telephony integration.
- A staff-operated call using the property's authorized telephone workflow.
- Another explicitly approved channel supported by Guest Communication (0078).

No telephony vendor, PBX, carrier, SMS provider, or voice service is selected by this decision.

A channel must not be presented as available until the property has verified its configuration and operational ownership. A successful API submission or provider acceptance does not by itself prove that the guest received or heard the call.

## 9. Execution and Attempt Recording

For every attempt, record:
- Request reference and attempt sequence.
- Scheduled time and actual start/end time.
- Delivery channel and originating system/queue.
- Provider or PBX correlation reference, where available.
- Responsible employee or service identity.
- Outcome: answered, no answer, busy, unreachable, failed, cancelled, or unknown.
- Acknowledgement evidence where the channel supports it.
- Error code/category and concise operational reason where applicable.
- Next action and retry/escalation decision.

Do not record call audio or conversation content by default. Call recording remains governed by the separate contact-centre policy and applicable law; this module does not authorize it.

## 10. Retry and Escalation

Each property must configure:
- Whether retries are allowed.
- Maximum retry count and spacing.
- Whether retry is automatic or requires staff approval.
- Whether an unanswered request must be escalated to reception or the contact centre.
- Which roles receive the escalation.
- What constitutes final completion or failure.
- How to handle a request whose due time has passed.

Do not invent a universal retry count, wait interval, or escalation deadline. The guest must be told the applicable retry expectation when the request is confirmed.

Retries must not continue indefinitely or after cancellation, stay termination, or expiry. Each retry is a separately recorded attempt linked to the original request.

## 11. Guest Answer and Acknowledgement

Distinguish:
- Call initiated.
- Destination reached by the provider.
- Call answered.
- Guest identity or presence confirmed, if the channel supports a safe method.
- Guest acknowledgement received.
- Guest did not answer or acknowledgement is unknown.

Do not treat an answered room telephone as conclusive proof that the intended guest personally answered. Do not ask for or store sensitive authentication secrets as a wake-up confirmation.

Where the guest does not answer, follow the configured retry/escalation policy and record the actual outcome. Do not mark the request successful merely because a call attempt was initiated.

## 12. Changes and Cancellation

Guests may modify or cancel their own active requests through an authenticated Guest Portal session, subject to property policy and a clearly communicated cutoff.

Authorized staff may modify or cancel a request on the guest's behalf, recording:
- Actor and authority.
- Previous and new values.
- Date/time of change.
- Reason.
- Guest confirmation or notification outcome where applicable.

Preserve the complete change history. A cancelled request must not be executed by a delayed worker or stale queue message. Use state checks and idempotency controls at execution time.

If the guest checks out, changes room, or the reservation is cancelled, reconcile pending requests against authoritative stay data and apply the configured policy. Do not silently redirect a wake-up call to a new room or destination without validation.

## 13. Room Moves, Early Departure, and Stay Changes

- Resolve room and contact destinations from Reservations & Front Office (0022), not from stale copied room data.
- On room move, revalidate pending requests and notify staff if destination changes require guest confirmation.
- On early check-out, reservation cancellation, or stay extension, evaluate pending requests against the new authoritative stay lifecycle.
- Never execute a request for a room that has been reassigned to another guest without revalidation.
- Record any cancellation or rescheduling caused by stay changes and the responsible system or employee.

## 14. Guest Portal and Staff Workflows

The responsive Guest Portal (0053) may support:
- Create a wake-up request.
- View confirmed upcoming requests.
- Review delivery method and retry expectation.
- Modify or cancel an eligible request.
- View a limited completion/failure status.

Staff workflows may support:
- Create a request on the guest's behalf.
- View due and overdue queues for their property.
- Execute or supervise staff-operated attempts.
- Record an outcome and reason.
- Approve configured retries or escalations.
- Resolve exceptions.

Guest-facing views must not expose internal staff notes, provider diagnostics, private contact-centre details, or another guest's request.

## 15. Notifications and Communication Preferences

Use Guest Communication (0078) for confirmations, changes, cancellations, and appropriate failure notices. Apply guest preferences and consent rules from 0081.

- Send only the minimum information needed.
- Avoid exposing room number or sensitive stay details through insecure notification previews.
- Do not send marketing content as part of an operational wake-up request.
- Distinguish a request confirmation from a reminder notification and from the actual wake-up attempt.
- Record notification delivery status separately from wake-up execution status.

## 16. Operational Reliability and Exception Handling

The scheduling service must account for:
- Service restart and scheduler recovery.
- Duplicate queue delivery.
- Provider timeout or unavailable telephony service.
- Invalid or stale room/contact destination.
- Requests due during a property system outage.
- Cancellation racing with execution.
- Staff shift handover and unresolved due requests.
- Provider reports that are delayed, missing, or contradictory.

Use durable scheduling, idempotent attempt creation, retry limits, monitoring, and a reconciliation queue. If the system cannot establish whether a call occurred, mark the outcome unknown and route it for review rather than claiming success.

Each property must maintain a manual fallback procedure for critical wake-up requests during outages. The fallback is a staff operating procedure, not an assumption that the platform can deliver calls offline.

## 17. Security, Privacy, and Audit

- Apply least-privilege permissions scoped by company, property, role, and operational assignment.
- Guests may access only their own authorized requests.
- Staff access to guest schedules and destinations must be limited to operational need.
- Audit creation, viewing of sensitive details, modification, cancellation, execution, retries, and escalation.
- Preserve who requested a call, who entered it, who changed it, and who executed or supervised it.
- Minimize personal data; do not collect unrelated phone numbers or sensitive health information.
- Define retention with Legal and Privacy before implementation.
- Do not use wake-up requests for employee monitoring or guest profiling.
- No call recording or transcription is enabled by this decision.

## 18. Reporting and Service Metrics

Authorized reports may include:
- Requests scheduled by property and request type.
- Requests due, completed, cancelled, or expired.
- Attempts answered, unanswered, failed, or unknown.
- Retry and escalation volumes.
- Requests missed or executed after their due window.
- Provider/PBX failure categories and reconciliation backlog.
- Staff-entered versus guest-entered request volumes.

BI & Executive Reporting (0043) owns metric definitions. Reports must distinguish attempted calls from answered calls and acknowledged wake-ups. No service-level target or performance threshold is assumed here.

## 19. Integrations and Source-of-Truth Boundaries

- 0022 Reservations & Front Office: stay status, room assignment, room moves, check-out.
- 0029 IT & Communications: telephony assets and technical support references.
- 0041 Integrations & API Management: approved provider contracts, credentials, retries, and webhooks.
- 0043 BI & Executive Reporting: official KPI definitions and reporting.
- 0053 Guest Portal: authenticated guest request and status interface.
- 0054 Call Center & Contact Center: agent and telephony operations.
- 0078 Guest Communication & Messaging: channel orchestration and notification history.
- 0079 Guest Identity & Party Management: canonical recipient identity and party roles.
- 0081 Guest Preferences, Privacy & Consent: permitted communications.
- 0045 Information Security & Privacy: access control, audit, and retention.
- 0021 Security & Safety: emergency and safety procedures, not wake-up delivery.

Do not duplicate guest profiles, reservations, telephony provider configuration, or unified message history.

## 20. Explicit Exclusions

This decision does not authorize:
- Emergency alerts, evacuation alarms, medical reminders, medication reminders, or life-safety notifications.
- A guarantee that a guest will wake up or receive a call.
- Automated outbound marketing or unsolicited calls.
- Call recording, transcription, or voice biometrics.
- AI-generated calls or conversational agents.
- Calendar access or automatic inference of guest schedules.
- A new PBX, telephony, SMS, or voice provider selection.
- Offline call scheduling or guaranteed delivery during outages.
- A separate native iOS/Android application.
- Direct implementation, schema changes, migrations, production integrations, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling the workflow at the pilot property, management and operations must decide:
1. Which request categories are supported beyond standard wake-up calls.
2. Whether guests can create requests through the Guest Portal or only via staff initially.
3. Which delivery channels are actually available and tested at the property.
4. Whether room telephone, staff-operated call, or another channel is the default.
5. What retry counts, spacing, cutoffs, and escalation rules are approved.
6. What acknowledgement counts as completion for each channel.
7. What happens when the guest moves rooms, checks out early, or extends the stay.
8. Which staff roles own due queues and after-hours escalation.
9. What manual fallback process applies during outages.
10. What local-time and daylight-saving policy applies to the property's time zone.
11. Which confirmation and notification channels are permitted.
12. What retention period applies to requests, attempts, and provider references.
13. Whether any telephony integration is needed and which vendor/API is supported.
14. What operational targets, if any, should be adopted after pilot measurement.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize telephony procurement, provider onboarding, call recording, legal notices, new data sharing, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate technical, operational, privacy, security, legal, and financial review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Every request has a unique reference and explicit property-local date/time.
2. The system stores unambiguous scheduling information and handles time-zone transitions.
3. A request is not confirmed until durable scheduling is acknowledged.
4. Request state is distinct from call attempt, answer, acknowledgement, and notification state.
5. Every attempt and retry is recorded with an outcome and actor/system reference.
6. Retries and escalations follow property-approved limits and stop after cancellation or expiry.
7. Room and destination data are revalidated against the current stay.
8. An answered call is not automatically treated as proof that the intended guest answered.
9. Provider failure or uncertain outcome is visible and never represented as successful completion.
10. Guests and staff can change or cancel requests only within their authorized scope.
11. Communication preferences, privacy, and retention rules are enforced.
12. The contact-centre and communications modules remain the source of truth for their respective capabilities.
13. All user-facing workflows remain in the single responsive Web Application.
14. No implementation or production activity occurs without separate approval.
