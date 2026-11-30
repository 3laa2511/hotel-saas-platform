# 0059 — Guest Arrival, Departure & Transfer Experience

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a coordinated guest journey for arrival, check-in readiness, in-stay arrival-related assistance, departure, and approved transfer services.

This module orchestrates tasks and guest-facing information across existing operational systems. It does not replace Reservations & Front Office, Transportation & Fleet, Housekeeping, Guest Relations & CRM, or Finance & Accounting.

## 2. Guest journey coordination

- Provide a unified operational view of expected arrivals, in-house guest requests related to arrival, and expected departures.
- Support pre-arrival preparation, arrival coordination, check-in handoff, departure preparation, and post-departure follow-up.
- Display the source reservation reference, property, dates, assigned room when authorized, guest count, and relevant service requests.
- Distinguish confirmed reservation data from guest-provided estimates and unverified travel information.
- Track journey milestones with timestamps, responsible team, status, and exception reason.
- Support property-specific workflows and central portfolio oversight.
- Avoid creating duplicate reservation or guest profile records.

## 3. Arrival planning and expected arrival times

- Capture or reference expected arrival date/time and arrival window.
- Record arrival mode such as airport, railway station, bus station, private vehicle, or other configured source.
- Allow authorized staff to update arrival estimates with source and timestamp.
- Support multiple guests arriving separately under one reservation or group.
- Track late arrival, early arrival, changed travel plans, and no-contact cases.
- Do not infer a flight or train status without a verified source or authorized manual update.
- Arrival estimates must not alter reservation dates, room availability, or confirmed booking terms.

## 4. Airport and station transfer coordination

- Allow authorized staff or guests through an approved browser journey to request a pickup or drop-off.
- Capture pickup/drop-off location, date/time, passenger count, luggage needs, contact method, accessibility needs where voluntarily supplied, and linked reservation.
- Coordinate vehicle and driver assignment through Transportation & Fleet.
- Display only confirmed assignment and service status returned by the authoritative transport workflow.
- Support pending request, quoted, awaiting confirmation, assigned, driver en route, arrived, passenger picked up, completed, cancelled, and exception states as configured.
- Distinguish a transfer request from a confirmed transport booking.
- Record quoted and confirmed charges through approved Revenue/Finance workflows.
- Do not dispatch vehicles, promise availability, or guarantee a pickup until the transport owner confirms the assignment.

## 5. Flight and journey information

- Support manual entry of flight/train number and estimated arrival/departure where needed.
- A future live flight or transport status integration may be considered separately.
- No flight tracking provider, airline integration, or data subscription is selected by this decision.
- Show the source and last-updated time of any imported status.
- Provide a manual fallback when an external information source is unavailable.
- Do not treat an estimated arrival time as a guarantee or automatically change a transfer assignment without authorized confirmation.

## 6. Driver, vehicle, and dispatch handoff

- Use Transportation & Fleet as the source of truth for drivers, vehicles, dispatch, trip assignments, vehicle readiness, permits, and trip status.
- Pass a transfer request with the required operational details and reservation reference to the transport workflow.
- Reflect assignment, driver contact details, vehicle details, and progress only according to the user's authorization and source-system status.
- Support coordination notes and exceptions such as delay, vehicle substitution, no-show, and guest cancellation.
- Avoid duplicate driver or vehicle records.
- Do not store vehicle telematics or continuous location history in this module.
- Real-time vehicle tracking, if ever required, needs a separate privacy, safety, and integration decision.

## 7. Pre-arrival preparation and room readiness

- Provide a pre-arrival checklist with configurable tasks and owners.
- Coordinate room readiness with Reservations & Front Office and Housekeeping.
- Track special room setup, approved amenities, accessibility arrangements, baby cot or extra bed requests, and other property-supported preparations.
- Validate room assignment and availability with Reservations; do not independently allocate inventory.
- Reflect housekeeping status from its authoritative workflow.
- Support readiness exceptions, escalation, and manager acknowledgement.
- Do not mark a room ready solely because all checklist items were ticked if the authoritative room status says otherwise.

## 8. Early check-in and late checkout coordination

- Capture early check-in and late checkout requests with requested times and reason where appropriate.
- Check availability and operational impact through Reservations, Housekeeping, and Revenue rules.
- Distinguish request received, under review, approved, declined, and fulfilled.
- Apply any fee only through the approved rate/folio workflow.
- Do not promise early access or extended occupancy before authorization.
- Preserve existing reservation terms and prevent conflicting room assignments.

## 9. Arrival reception and guest assistance

- Provide front-office teams with a journey checklist and relevant approved guest context.
- Track arrival confirmation, reception handoff, luggage assistance request, accessibility assistance, welcome amenities, and unresolved service needs.
- Allow staff to record operational milestones without duplicating check-in or guest registration records.
- Route complaints or special requests to Guest Relations & CRM and the appropriate operating department.
- Restrict room number, contact details, and sensitive guest preferences according to role and purpose.
- Do not expose guest presence or room information to unauthorized callers or external parties.

## 10. Luggage and special assistance coordination

- Support optional luggage assistance requests, assignment, collection, delivery, and completion confirmation.
- Record item counts or operational identifiers only where necessary.
- Avoid recording detailed descriptions of valuables or sensitive belongings in broadly visible notes.
- Lost or missing luggage incidents must be referred to the appropriate Guest Relations or Security & Safety workflow.
- Support accessibility assistance and mobility-related requests with guest consent and minimum necessary information.
- Do not infer disability or medical status from a service request.
- Medical assistance requests must follow the Guest Medical & Wellness Services and property emergency procedures.

## 11. Departure planning and checkout handoff

- Provide a departure schedule and configurable pre-departure checklist.
- Coordinate expected checkout time, luggage assistance, transport request, and guest feedback.
- Refer folio review, bill settlement, deposits, refunds, and checkout financial status to Reservations/Folio and Finance workflows.
- Display financial readiness only from authoritative source statuses.
- Do not mark a folio paid or a reservation checked out through this coordination module.
- Track checkout handoff, room-vacated confirmation, key/card return if applicable, and housekeeping notification through the source workflows.
- Support late departure exceptions and authorized extensions without bypassing Reservations controls.

## 12. Guest communications and journey notifications

- Support approved templates for pre-arrival instructions, pickup confirmation, meeting-point details, check-in guidance, checkout reminders, and post-transfer follow-up.
- Provide in-app communication and approved browser-visible messages initially.
- Respect guest communication preferences, consent, language, and contact restrictions.
- External email, SMS, messaging, or automated voice channels require separately approved providers and integrations.
- Record message status only when the sending channel can verify it.
- Do not claim that a message was delivered or read without provider evidence.
- Avoid including room numbers, sensitive personal details, or unnecessary travel information in insecure notifications.

## 13. Exceptions, service recovery, and escalation

- Support exception categories such as delayed arrival, missed pickup, driver no-show, vehicle issue, changed flight, room not ready, luggage delay, guest unreachable, and transport cancellation.
- Assign an owner, urgency, next action, due time, and resolution note.
- Escalate transport incidents to Transportation & Fleet and relevant safety issues to Security & Safety.
- Route guest complaints and recovery actions to Guest Relations & CRM.
- Route room readiness issues to Housekeeping and Front Office.
- Record impact on the guest journey and link source cases rather than creating duplicate incident or complaint records.
- Emergency situations must follow property emergency procedures and local emergency services; this module is not an emergency dispatch replacement.

## 14. Guest-facing browser experience

- Where enabled, allow a guest to review approved arrival/departure information and submit transfer or assistance requests through the existing Guest Portal.
- Require secure, verified access to reservation-specific details.
- Display request status and confirmed service details without exposing internal staff notes or other guests' information.
- Support Arabic and English, RTL/LTR, and responsive mobile-browser layouts.
- No separate native iOS or Android application is included.
- Any external guest access must follow the Guest Portal's identity, privacy, and authorization rules.

## 15. Reporting and operational dashboards

Provide permission-aware views and reports such as:
- Expected arrivals and departures by property and time window.
- Arrival estimate versus actual arrival where recorded.
- Transfer requests, confirmations, completion, cancellation, and exceptions.
- Pickup punctuality where reliable timestamps exist.
- Room readiness status for upcoming arrivals.
- Early check-in and late checkout requests and outcomes.
- Luggage and assistance workload.
- Unresolved journey exceptions and overdue tasks.
- Guest satisfaction and journey feedback references.
- Transfer revenue and cost only from authoritative Finance and transport records.

BI & Executive Reporting owns official KPI definitions. Metrics must disclose missing data and distinguish requested, assigned, started, and completed services.

## 16. Privacy, security, and audit

- Enforce server-side access by company, property, department, role, assignment, and data sensitivity.
- Apply least privilege to guest contact information, travel details, room assignment, and special assistance requests.
- Collect only information necessary to coordinate the journey.
- Avoid storing passport/identity document images, payment-card data, medical histories, or detailed travel itineraries unless separately approved and necessary.
- Restrict external provider disclosures to the minimum required to fulfil an authorized transfer or assistance request.
- Record who accessed or changed journey data, assignments, guest instructions, and communications.
- Apply retention, deletion, legal hold, and guest privacy policies.
- Do not expose guest movement or room presence through broad dashboards or unauthorized exports.

## 17. Integrations and ownership boundaries

- Reservations & Front Office: reservation dates, room assignment, availability, check-in/out, early/late stay approvals, and folios.
- Transportation & Fleet: transfer requests, drivers, vehicles, dispatch, trip status, and transport cost records.
- Housekeeping & Room Readiness: room preparation, room status, and readiness exceptions.
- Guest Relations & CRM: guest profile, communication preferences, complaints, and feedback.
- Guest Portal: secure guest-facing arrival/departure information and service requests.
- Revenue & Rate Management: approved transfer/service pricing and early/late conditions.
- Finance & Accounting: charges, invoices, payments, refunds, and financial reconciliation.
- Security & Safety: incidents, access/safety concerns, and emergency procedures.
- Guest Medical & Wellness Services: medical assistance coordination where requested.
- Events & Conference Management: event arrival waves, group arrivals, and venue-related transport coordination.
- Integrations & API Management: any future airline, flight-status, messaging, or transport provider connection after separate approval.
- BI & Executive Reporting: governed journey and service metrics.

This module owns journey coordination and task status, not reservations, vehicle/driver master data, trip dispatch, room status, guest master data, or financial transactions.

## 18. Application experience

- Provide all internal workflows in the same responsive Web Application.
- Support Arabic and English, RTL/LTR, clear operational timelines, accessible task lists, and property-aware dashboards.
- Optimize dispatch/arrival boards for desktop and tablet while retaining secure mobile-browser access for staff.
- Guest interactions remain browser-based through the approved Guest Portal.
- No separate native mobile application or app-store distribution is included.

## 19. Explicit exclusions

- No replacement reservation, front-office, housekeeping, fleet, or dispatch system.
- No unapproved airline, flight tracking, messaging, or transport provider integration.
- No guaranteed live flight or vehicle tracking.
- No automatic vehicle dispatch or unconfirmed booking promises.
- No independent folio settlement, payment processing, or accounting ledger.
- No separate native mobile application.
- No continuous guest or employee location tracking.
- No emergency dispatch replacement.
- No implementation, schema changes, migrations, production data access, or external data sharing authorized by this decision.

## 20. Open questions for later design

1. Which properties offer airport/station transfers and what are their service areas?
2. Which transfer types, vehicle categories, passenger limits, and luggage capacities are required?
3. Which roles may quote, approve, assign, change, and cancel transfers?
4. Are transfers provided by owned fleet, contracted providers, or both?
5. What information must be collected for flight/train arrivals and what is optional?
6. Are live flight status integrations required, and which data providers are acceptable?
7. What are the pickup confirmation, waiting-time, no-show, and cancellation policies?
8. Which arrival preparation tasks and property-specific checklists are required?
9. What are the approval rules and charges for early check-in and late checkout?
10. Which luggage and accessibility assistance workflows are needed?
11. What guest communication channels and consent rules apply?
12. Which journey statuses and timestamps are required for operational reporting?
13. What privacy/retention rules apply to travel details and guest movement information?
14. What manual fallback process applies during network, platform, or provider outages?
15. Which guest-facing features should be enabled in the pilot?

## 21. Approval boundary

This decision approves the Guest Arrival, Departure & Transfer Experience capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, fleet procurement, external transport or flight-status integrations, live tracking, external messaging, or financial transaction processing. Those require separate technical, legal, privacy, security, commercial, and operational review and explicit approval.
