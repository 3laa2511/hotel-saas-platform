# 0072 — Guest Room Service & In-Room Dining Experience

- **Status:** Approved product decision
- **Decision area:** Guest in-room service requests and dining coordination
- **Scope:** Company-wide governance with property-level execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a unified operational workflow for guests to request services from their room and for property teams to receive, route, execute, and close those requests. The module coordinates in-room dining and non-dining requests while preserving each specialist department's ownership of its service execution, inventory, charges, and source records.

## 2. Operating model

- Head Office may define service catalogue standards, templates, reporting, and service-level measurement.
- Each property configures the services it actually offers, operating hours, availability, fulfilment teams, and local procedures.
- The module supports hotels, serviced apartments, chalets, guesthouses, and other supported property types.
- A property may offer digital guest requests through the existing Guest Portal and authorized in-room browser interfaces.
- All staff-facing management and guest-facing digital surfaces remain part of the same responsive Web Application.

## 3. Service catalogue

Maintain a configurable catalogue of in-room and room-delivered services, such as:

- Food and beverage room service.
- Drinking water, tea/coffee supplies, and approved amenities.
- Towels, linens, pillows, blankets, and toiletries.
- Housekeeping, room refresh, turndown, and cleaning requests.
- Maintenance and technical assistance.
- Luggage assistance and guest arrival/departure support.
- Laundry and pressing requests.
- Guest facilities, recreation, wellness, and appointment requests where offered.
- Accessibility assistance and other approved guest support.
- General concierge or information requests.

Each service may define description, property availability, eligible room/property scope, operating hours, expected response window, responsible department, fulfilment workflow, charge status, guest-facing instructions, and required approvals. Availability must reflect the property configuration, not an assumed universal catalogue.

## 4. Guest request creation

- Allow an eligible guest to submit a request through the existing Guest Portal or an approved in-room browser surface.
- Associate the request with the authenticated or verified guest context, property, room, and active stay reference.
- Support request category, description, quantity where relevant, preferred delivery window, notes, and permitted attachments.
- Validate that the guest is authorized for the room and that the service is currently offered.
- Show the guest a clear confirmation that the request was received, not that it has already been fulfilled.
- Prevent duplicate submissions through idempotency and clear retry behavior.
- Provide a staff-assisted request entry path for telephone, reception, or walk-in requests, clearly recording the source and operator.
- Do not expose one guest's requests or stay details to another guest.

## 5. Request lifecycle and status

Support a configurable lifecycle with states such as:

- Draft or submitted.
- Received.
- Awaiting clarification or approval.
- Accepted.
- Assigned.
- In progress.
- Ready for delivery or service.
- Delivered or completed.
- Cancelled.
- Rejected or unavailable.
- Failed or requires follow-up.

Status transitions must be validated, attributed, timestamped, and auditable. A request may require multiple fulfilment tasks, and completion of one task must not falsely close the overall request. Cancellation, rejection, partial fulfilment, and guest-not-present outcomes must be represented distinctly.

## 6. Routing, assignment, and coordination

- Route each request to the responsible department or service queue based on property configuration, service type, time, and availability.
- Support manual reassignment, escalation, priority, due windows, and supervisor oversight.
- Allow a single guest request to create linked tasks for multiple departments where necessary.
- Record task owner, acceptance, start, completion, exceptions, and handover notes.
- Prevent departments from viewing unrelated guest or financial information.
- Use the existing approval framework for exceptional or chargeable actions requiring authorization.
- Do not imply that an automated assignment means a staff member has accepted the task.

## 7. In-room dining workflow

- Present only menus and items currently enabled by Food & Beverage Management for the property, outlet, room-service channel, and service window.
- Support item variants, modifiers, quantities, special instructions, and permitted dietary/allergen information as supplied by the authoritative F&B catalogue.
- Show item availability and estimated fulfilment time only when the source system provides sufficiently current information.
- Submit the order to the authoritative F&B/POS workflow and kitchen routing.
- Track order acceptance, preparation, ready-for-delivery, delivery, cancellation, and exception states through confirmed source events.
- Support order amendments and cancellations only within the configured F&B policy and current kitchen/order state.
- Do not create a duplicate menu, recipe, POS sale, kitchen ticket, or inventory ledger in this module.
- Do not treat a room-service request as fulfilled merely because it was accepted by the POS.

## 8. Non-dining service fulfilment

- Housekeeping requests route to Housekeeping task management.
- Linen and laundry requests route to Laundry & Linen Management and/or Housekeeping according to property policy.
- Maintenance requests create or link Asset & Maintenance work orders.
- Guest facility and recreation requests route to Guest Facilities & Recreation Management.
- Guest arrival, luggage, and transfer assistance route to Guest Arrival, Departure & Transfer Experience and Transportation & Fleet where appropriate.
- Accessibility and special assistance requests route to the responsible property team with restricted handling.
- Medical assistance requests route to Guest Medical & Wellness Services and the property's emergency procedures where applicable.
- The source module remains authoritative for specialist execution, safety checks, capacity, and completion evidence.

## 9. Charges, guest folio, and payment boundaries

- Each catalogue item or service must clearly indicate whether it is complimentary, included in a package, chargeable, or subject to confirmation.
- Display an estimated charge only when supplied by the authoritative pricing source and label it appropriately.
- Chargeable dining orders and services must be submitted to the owning POS, Reservations/Folio, or approved commercial workflow.
- Folio posting requires the authorized source workflow, room/stay validation, duplicate prevention, and appropriate audit references.
- A guest request, staff assignment, delivery confirmation, or POS acceptance does not itself constitute payment or financial settlement.
- Split payments, third-party payers, deposits, refunds, taxes, service charges, and accounting treatment remain with Reservations & Front Office and Finance.
- Complimentary items, discounts, waivers, and compensation require the relevant approval policies.
- This module must not create or modify ledger entries directly.

## 10. Delivery and guest confirmation

- Support delivery assignment and handover status for room-delivered items.
- Record relevant timestamps, responsible employee/team, and completion evidence appropriate to the service.
- Where guest confirmation is available, record it separately from staff completion.
- Support partial delivery, guest unavailable, refused delivery, and failed delivery outcomes.
- Avoid requiring a guest signature or identity-document capture unless a separately approved policy establishes necessity and lawful handling.
- Do not claim exact live delivery tracking unless a supported system provides it.
- Guest notifications must use approved channels and respect communication preferences and consent.

## 11. Service availability and operating rules

- Configure service hours, blackout periods, property-specific capacity, and temporary unavailability.
- Support estimated preparation/response windows, but label them as estimates unless confirmed.
- Allow authorized supervisors to pause a service or mark it unavailable with a reason and effective period.
- Changes to catalogue availability must be versioned and auditable.
- For requests accepted before a service is paused, provide a clear policy for fulfilment, cancellation, or guest contact.
- Do not accept requests for services the property cannot fulfil.

## 12. Guest communication and experience

- Provide a consolidated view of active requests and their latest confirmed status in the existing Guest Portal.
- Use clear language for received, accepted, in progress, delayed, completed, cancelled, or unavailable states.
- Provide a way for guests to add clarification or contact the responsible team where enabled.
- Escalate unresolved or dissatisfied guest feedback through CRM and Guest Complaint & Service Recovery Management.
- Do not expose internal staff notes, routing rules, security-sensitive details, or other guests' information.
- Do not assume email, SMS, WhatsApp, telephony, or push-notification providers.

## 13. Service quality and reporting

Provide operational reports such as:

- Request volume by property, department, service category, room, and time period.
- Time from submission to acknowledgement, assignment, start, and completion.
- Requests completed within configured service windows.
- Pending, overdue, cancelled, rejected, and failed requests.
- Dining order acceptance, preparation, delivery, and exception performance using F&B source data.
- Repeat requests, guest complaints, and satisfaction trends linked to CRM and Guest Feedback Surveys.
- Chargeable versus complimentary requests using authoritative source references.
- Workload by department and service period.

Distinguish platform timestamps from manually entered times, and estimates from confirmed events. Official KPI formulas and executive reporting remain governed by Business Intelligence & Executive Reporting.

## 14. Privacy, security, and audit

- Enforce server-side authorization by company, property, active stay, room, department, request, and operation.
- Apply least privilege to guest details, special instructions, attachments, and service notes.
- Minimize sensitive information; do not request medical details or identity documents for routine service requests.
- Restrict dietary, accessibility, and health-related information to staff who need it to fulfil the request safely.
- Protect attachments in private storage with access checks, malware scanning, retention controls, and audit.
- Record request creation, changes, assignments, approvals, status transitions, charge handoffs, and completion events.
- Prevent sensitive data and credentials from appearing in logs, notifications, or exports.
- Apply retention and data-subject rules through Information Security & Privacy Management and Legal Affairs.

## 15. Integrations and source-of-truth boundaries

- **Guest Portal & Digital Concierge:** guest-facing catalogue, request submission, and status display.
- **CRM:** guest identity, communication preferences, guest history, complaints, and service recovery.
- **Reservations & Front Office:** active stay, room assignment, folio, and authorized guest-charge handoff.
- **Food & Beverage:** menus, item availability, pricing, POS orders, kitchen routing, preparation, and dining fulfilment.
- **Housekeeping:** cleaning, room refresh, amenities, and housekeeping tasks.
- **Laundry & Linen:** linen, laundry, and garment service workflows.
- **Asset & Maintenance:** equipment faults, maintenance requests, and work orders.
- **Guest Facilities & Recreation:** facilities, appointments, activities, and capacity.
- **Guest Arrival, Departure & Transfer:** luggage, arrival/departure, and transfer coordination.
- **Transportation & Fleet:** actual vehicles, drivers, and trip execution.
- **Guest Accessibility & Special Assistance:** approved assistance requirements and fulfilment coordination.
- **Guest Medical & Wellness:** medical-assistance requests and wellness services under its privacy/safety boundary.
- **Finance:** authoritative payments, accounting, refunds, taxes, and settlement.
- **Integrations & API Management:** approved APIs, event delivery, idempotency, retries, and reconciliation.
- **Business Intelligence:** official KPI definitions and reporting.

## 16. Explicit exclusions

This module does not:

- Replace F&B/POS, kitchen operations, menus, recipes, inventory, or food-safety controls.
- Replace Housekeeping, Laundry, Maintenance, Recreation, Transportation, or specialist department workflows.
- Independently determine guest identity, active stay, room assignment, or folio balance.
- Directly post charges, accept payments, issue refunds, or write accounting entries.
- Promise service availability or delivery times without confirmation from the owning department.
- Provide a separate native iOS/Android application.
- Assume a messaging, payment, POS, kitchen display, or service dispatch vendor.
- Authorize external data sharing, production integration, implementation, schema design, migrations, or production data access.

## 17. Open decisions for later discovery

- Which in-room services will the pilot property offer digitally?
- Which services are complimentary, package-included, chargeable, or subject to approval?
- Which existing POS and kitchen systems support room-service orders and status updates?
- How should service hours, capacity, estimated fulfilment times, and temporary unavailability be configured?
- Which departments accept tasks directly and which require supervisor triage?
- What is the required guest verification method for requests from an in-room browser?
- Which delivery confirmation methods are practical and proportionate?
- How should partial fulfilment, guest cancellation, failed delivery, and guest-not-present cases be handled?
- Which guest notification channels are approved and consented?
- What operational SLA targets should BI define after observing the pilot?
- What retention rules apply to request notes, attachments, and sensitive service instructions?

## 18. Approval boundary

This decision approves the product scope and intended behavior of Guest Room Service & In-Room Dining Experience only. It does not approve implementation, schema design, migrations, production integrations, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
