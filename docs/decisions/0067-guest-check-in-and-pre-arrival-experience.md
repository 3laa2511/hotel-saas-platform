# 0067 — Guest Check-in & Pre-Arrival Experience

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application. Guest and staff experiences are browser-based on desktop, tablet, and mobile. No separate native mobile application.

## 1. Purpose and scope

Coordinate the guest journey from pre-arrival preparation through arrival readiness and the front-desk check-in process.

The module provides guests with approved pre-arrival information and request flows, while helping property teams prepare reservations, room readiness, arrival requirements, and service arrangements. It does not replace Reservations & Front Office as the authoritative reservation and check-in transaction owner.

## 2. Operating model

- Head Office defines common pre-arrival and check-in experience standards, mandatory controls, and portfolio reporting.
- Each property configures its arrival instructions, check-in operating procedures, required information, and local service options within company policy.
- Property front-office teams own day-to-day arrival preparation and check-in execution.
- Central teams may oversee arrival performance, policy compliance, and exceptions within their authorized scope.
- The process must support different accommodation types, including hotels, serviced apartments, chalets/tourist units, and guesthouses.
- Property-specific legal, identity-verification, and registration requirements must be configurable and validated for the applicable jurisdiction.

## 3. Pre-arrival communication and information

- Provide approved pre-arrival information such as property location, directions, arrival windows, parking/transfer instructions, check-in policy, available facilities, and contact details.
- Allow content to vary by property, accommodation type, reservation status, language, and relevant stay context.
- Support configurable timing for pre-arrival messages and reminders.
- Use only approved communication channels and guest preferences.
- Do not assume an email, SMS, WhatsApp, or other communications provider.
- Distinguish a message drafted, queued, sent, delivered, and acknowledged only where reliable channel evidence exists.
- Do not expose sensitive reservation or identity details in insecure links or notifications.

## 4. Expected arrival information

- Allow guests or authorized staff to provide expected arrival time or an arrival window.
- Support optional travel context such as flight, train, or transfer reference only where it is operationally necessary and approved.
- Record the source and time of the expected-arrival update.
- Allow changes to expected arrival time with an audit trail.
- Distinguish guest-provided estimates from verified transport information.
- Do not assume live flight tracking, transport tracking, or automatic delay detection.
- Share relevant arrival information with Transportation & Fleet only when a transfer is linked and authorized.

## 5. Pre-check-in information and guest-submitted details

- Support a configurable pre-check-in flow to collect information that is necessary and permitted before arrival.
- Explain why each requested field is needed and whether it is mandatory or optional.
- Support review and correction requests without silently changing authoritative guest or reservation records.
- Keep submitted information pending review until accepted by an authorized employee or validated through an approved process.
- Do not treat completion of a pre-check-in form as completion of legal registration or front-desk check-in.
- Do not collect identity-document images, biometric data, payment-card data, or other sensitive information by default.
- Any identity-document capture, verification service, biometric check, or statutory guest-registration integration requires a separate legal, privacy, security, and provider approval.
- CRM remains authoritative for guest identity and relationship history; Reservations remains authoritative for reservation and occupancy records.

## 6. Identity and legal verification boundary

- Present configurable property check-in requirements and verification checklists to authorized staff.
- Record that an authorized employee completed a required verification step, along with the method/reference and timestamp permitted by policy.
- Distinguish a guest-submitted declaration from a staff-verified fact and from an external verification result.
- Do not claim that a guest is legally verified solely because a form was completed or a document was uploaded.
- Final verification and acceptance must follow applicable law, property policy, and authorized staff procedures.
- The platform must not invent legal requirements or retain unnecessary identity evidence.
- Any external identity-verification provider or government interface requires a separate approved integration decision.

## 7. Reservation and arrival readiness review

- Present a consolidated pre-arrival view of relevant reservation facts and outstanding preparation tasks.
- Highlight arrival date/time, accommodation allocation status, guest count, special requests, package inclusions, payment/deposit status references, and unresolved exceptions as permitted.
- Read authoritative reservation, room allocation, rate, and folio information from their owning modules.
- Identify missing information or conflicts for staff review without silently changing reservation terms.
- Support group arrivals and linked reservations through references to the relevant group/rooming-list workflows.
- Do not treat a pre-arrival checklist as a reservation confirmation or an authorization to alter rates, dates, guests, or room inventory.

## 8. Room readiness and housekeeping coordination

- Coordinate expected arrivals with Housekeeping & Room Readiness.
- Display room-cleaning and inspection status from the housekeeping source of truth.
- Allow authorized front-office staff to request priority preparation where policy permits.
- Record readiness blockers such as maintenance defects, missing amenities, or unresolved room inspections by linking to the owning module.
- Distinguish requested, assigned, cleaning, inspected, and ready statuses as supplied by the authoritative workflow.
- Do not mark a room ready merely because a pre-arrival checklist is complete.
- Room assignment, room moves, and sellable inventory remain governed by Reservations & Front Office.

## 9. Arrival requests and special arrangements

- Capture guest requests such as accessibility assistance, luggage assistance, transport coordination, parking/valet, baby equipment, amenities, or other approved arrangements.
- Route each request to its authoritative operational module and accountable property team.
- Display the request status and confirmed arrangements without creating a duplicate operational task lifecycle.
- Link accessibility requirements to Guest Accessibility & Special Assistance Management.
- Link transfer arrangements to Transportation & Fleet and parking requests to Parking & Valet.
- Link guest service requests to the appropriate operational module.
- Do not promise availability or fulfilment until the owning module or authorized property team confirms it.

## 10. Arrival queue and front-desk workflow

- Provide a property arrival dashboard for expected arrivals, early arrivals, walk-ins where supported, pending preparation, and exceptions.
- Support filtering by arrival time, accommodation type, reservation status, room readiness, and required follow-up.
- Show the current preparation stage and outstanding actions.
- Allow front-desk staff to review guest-submitted details, confirm required checks, and continue the authoritative check-in workflow.
- Final check-in, occupancy changes, room allocation, and reservation state transitions remain in Reservations & Front Office.
- The module must not create a parallel check-in transaction or allow a guest to bypass required staff or legal checks.
- Support handover between shifts with a traceable list of pending arrivals and unresolved cases.

## 11. Early arrival and check-in exceptions

- Support recording early-arrival requests and their review status.
- Availability, early check-in eligibility, fees, complimentary exceptions, and room allocation are governed by Reservations, Housekeeping, Revenue & Rate Management, and configured approval policies.
- Distinguish requested, approved, available, and actually checked-in states.
- Support late expected arrivals, missing information, room-not-ready situations, reservation discrepancies, and special assistance needs.
- Provide escalation to authorized supervisors where an exception exceeds the employee's authority.
- Do not automatically charge, waive fees, change rates, or promise an early room based solely on the expected arrival time.

## 12. Guest-facing pre-arrival portal experience

- Provide a secure browser-based journey through the existing Guest Portal & Digital Concierge.
- Allow guests to review relevant stay information, provide expected arrival details, submit approved pre-check-in information, and view the status of requests.
- Support Arabic and English, RTL/LTR, accessible controls, and responsive layouts.
- Use approved authentication or reservation verification; do not expose guest information through guessable booking references alone.
- Allow essential information to be accessed without requiring installation of a mobile application.
- Do not treat guest portal access as proof of identity unless the approved authentication process establishes that fact.

## 13. Notifications and task management

- Generate internal tasks and reminders for missing pre-arrival information, unreviewed submissions, room readiness blockers, pending special requests, and expected arrivals.
- Support configurable deadlines, ownership, escalation, and business-hour calendars.
- Send guest reminders only through approved channels and in accordance with communication preferences and applicable rules.
- Prevent duplicate tasks and notifications where the same source event is retried.
- Record notification outcomes only to the extent supported by the channel.
- Do not assume a messaging provider or fixed response SLA.

## 14. Reporting and dashboards

Provide permission-aware reports for:
- Expected arrivals by property, date, and accommodation type.
- Pre-arrival completion and outstanding information.
- Arrival time changes and late-arrival notices.
- Room readiness at expected arrival time.
- Pre-arrival requests and fulfilment status.
- Early-arrival requests, approvals, and outcomes.
- Front-desk preparation workload and unresolved exceptions.
- Arrival processing times where reliably captured by the source workflow.
- Guest portal engagement and pre-arrival form completion.
- Check-in exceptions and reasons.

Business Intelligence & Executive Reporting owns official KPI definitions and portfolio reporting. Reports must distinguish expected arrivals, prepared arrivals, guests physically arrived, and completed check-ins; these are not interchangeable.

## 15. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest portal shell, authentication, and stay access | Guest Portal & Digital Concierge |
| Guest identity and relationship history | Guest Relations & CRM |
| Reservation, room allocation, check-in/out, and occupancy | Reservations & Front Office |
| Rates, early-arrival pricing, and commercial conditions | Revenue & Rate Management |
| Guest folio, deposits, payments, and accounting | Finance & Accounting and Reservations & Front Office |
| Room cleaning, inspection, and readiness | Housekeeping & Room Readiness |
| Room defects and maintenance blockers | Asset & Maintenance Management |
| Accessibility features and assistance | Guest Accessibility & Special Assistance Management |
| Transfers, drivers, and vehicles | Transportation & Fleet Management |
| Parking and valet | Parking & Valet Management |
| Guest service catalogue and in-stay discovery | Guest Property Experience & In-Stay Services |
| Guest communication preferences and history | Guest Relations & CRM |
| Approved messaging and identity-provider connections | Integrations & API Management |
| Official KPI definitions and reporting | Business Intelligence & Executive Reporting |

This module owns pre-arrival orchestration, expected-arrival information, pre-check-in submissions, preparation tasks, and arrival-readiness presentation. It must not duplicate or mutate authoritative reservation, identity, room, payment, or operational service records.

## 16. Permissions, privacy, and audit

- Enforce authorization server-side for every guest and staff action, view, export, and integration.
- Apply least privilege and property-scoped access.
- Collect only information needed for pre-arrival preparation and lawful check-in.
- Restrict access to identity-related submissions and sensitive guest requirements.
- Use private storage and approved access controls for any separately authorized documents.
- Do not store passwords, payment credentials, biometric templates, or unnecessary identity-document copies.
- Record who reviewed or changed pre-arrival submissions, verified a checklist item, approved an exception, or advanced a workflow.
- Apply approved retention, deletion, legal-hold, and data-subject request procedures.
- Ensure guest-submitted text and files are treated as untrusted input.

## 17. User experience and delivery

- All guest pre-arrival and staff arrival-preparation experiences are part of the same responsive Web Application.
- Guests use the existing Guest Portal & Digital Concierge through desktop, tablet, or mobile browsers.
- Staff use the same application through authorized role-based interfaces.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide Arabic/English, RTL/LTR, accessible forms, clear progress indicators, and mobile-friendly interactions.

## 18. Explicit exclusions

- A replacement for Reservations & Front Office or its authoritative check-in transaction.
- Automatic confirmation of reservations, room allocation, occupancy, or payment.
- Legal identity verification, biometric verification, or government registration without separate approval.
- Default collection of identity-document images, biometrics, or payment-card data.
- Live flight or vehicle tracking without an approved integration.
- Automatic early check-in approval, fee changes, or complimentary decisions.
- A separate guest mobile application.
- Unapproved communication, identity-verification, or payment provider integrations.

## 19. Open decisions for later validation

- Which pre-arrival fields are genuinely necessary for each property type?
- What guest authentication and reservation-verification method will be used?
- Which legal check-in and guest-registration requirements apply in each operating jurisdiction?
- Are identity-document capture or external verification integrations legally and operationally necessary?
- What pre-arrival message timing and reminder rules should apply?
- Which room-readiness milestones must be visible to the front desk?
- What early-arrival policies and approval matrix should be configured?
- Which arrival requests should be supported in the first pilot?
- What group-arrival and high-volume check-in workflows are required?
- Which communication channels and providers, if any, will be approved?
- What operational SLAs and arrival KPIs should be adopted?

These remain open; this decision does not invent legal requirements, data fields, response targets, provider choices, or commercial thresholds.

## 20. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production guest-data access, identity-document processing, external verification or communication integrations, or deployment. Those require separate planning, legal/privacy/security review, and explicit approval.
