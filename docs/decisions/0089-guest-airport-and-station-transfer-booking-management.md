# 0089 — Guest Airport & Station Transfer Booking Management

- **Status:** Approved product decision
- **Decision area:** Guest airport, railway station, seaport, and other terminal transfer requests and bookings
- **Scope:** Company-wide governance with property-level coordination and approved transport operators
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define how guests request, arrange, confirm, amend, and track transfers between a hotel/property and an airport, railway station, seaport, bus terminal, or another agreed pickup/drop-off point.

The module coordinates the guest-facing transfer booking journey and the operational handoff to the authoritative transportation team or approved external operator. It covers pre-arrival, arrival, in-stay, departure, and inter-property transfer requests.

It does not replace Transportation & Fleet Management (0030), which remains authoritative for vehicles, drivers, dispatch, trip execution, fleet records, and transport operations.

## 2. Product and Operating Model

- Head Office governs transfer service standards, approved service categories, partner policies, and portfolio reporting.
- Each property configures supported terminals, service areas, pickup/drop-off instructions, operating windows, and available service options.
- Transfers may be fulfilled by company-owned/leased vehicles, contracted fleet, or approved external transport partners.
- The company may coordinate a transfer without owning the vehicle or employing the driver.
- Transfers may be linked to a guest reservation or recorded as a separately authorized request where policy permits.
- Support all property types where transfer service is available.
- This is an internal company capability, not a public ride-hailing marketplace or general transport booking platform.
- All guest and staff interfaces remain within the single responsive Web Application and Guest Portal.

## 3. Transfer Catalogue and Service Areas

Support configurable transfer service definitions, including:
- Airport pickup and drop-off.
- Railway station pickup and drop-off.
- Seaport and cruise terminal transfer.
- Bus terminal transfer.
- Inter-property transfer.
- Other approved point-to-point guest transfer.

Each service definition may include:
- Stable identifier, bilingual name, and description.
- Eligible properties and service areas.
- Supported terminals and pickup/drop-off zones.
- Operating days and service hours.
- Booking lead time and cut-off.
- Vehicle/service categories exposed to guests.
- Passenger and luggage limits supplied by the transport operator.
- Accessibility options and limitations.
- Child-seat or special equipment availability, where legally and operationally supported.
- Pricing/quotation method reference.
- Cancellation and waiting terms.
- Responsible fulfilment owner and escalation route.

Do not publish service categories or capabilities that the property/operator cannot reliably deliver.

## 4. Guest Request and Reservation Context

A guest may request a transfer through the Guest Portal or an authorized staff workflow.

A transfer request may link to:
- Canonical guest profile from Guest Identity & Profiles (0079).
- Reservation and stay from Reservations & Front Office (0022).
- Arrival/departure journey coordination (0059).
- Guest check-in/pre-arrival and check-out workflows (0067 and 0068).
- Group booking and guest-party references where applicable.
- An authorized payer or corporate account reference where relevant.

Distinguish:
- Guest/participant.
- Person submitting the request.
- Reservation holder/booker.
- Payer or invoice recipient.
- Authorized representative or group coordinator.
- Pickup contact, if different and authorized.

A person who pays for a transfer is not automatically authorized to access the guest's reservation or travel details.

## 5. Transfer Request Details

Capture only information necessary to arrange the service, such as:
- Pickup date and local time.
- Pickup and drop-off locations.
- Terminal name and terminal-specific pickup instructions.
- Flight, train, ferry, or other service number where relevant and voluntarily provided.
- Scheduled arrival/departure time and time zone.
- Number of passengers and relevant child/guardian arrangements.
- Luggage count and unusual luggage/equipment requirements.
- Requested vehicle/service category.
- Accessibility or mobility assistance requirements where necessary.
- Guest contact method permitted by preferences/consent.
- Special instructions needed by the driver/operator.

Do not require a flight number for every transfer. Do not collect passport, identity-document images, or unnecessary travel documents by default.

## 6. Flight, Train, and Vessel Information

- Support manual entry of travel service details.
- Display the guest-provided scheduled time and distinguish it from verified live status.
- Staff may update details after confirmation with an audit record.
- Live flight/train/vessel status is not assumed.
- No external flight-status, airport, railway, port, or tracking provider is selected.
- If a future approved integration supplies status updates, identify the source, timestamp, freshness, and confidence.
- Never present an unverified status as real-time truth.
- A schedule change must trigger review of pickup timing and operator feasibility; it must not silently reschedule a confirmed vehicle.

## 7. Booking and Confirmation Lifecycle

A configurable workflow may include:
1. Draft.
2. Request submitted.
3. Awaiting missing details.
4. Availability/quotation requested.
5. Awaiting transport operator or dispatcher confirmation.
6. Offer/quote presented to guest.
7. Awaiting guest acceptance and required payment/guarantee.
8. Confirmed.
9. Driver/vehicle assignment pending.
10. Driver/vehicle assigned by Transportation.
11. Pickup approaching.
12. Guest picked up.
13. In transit.
14. Completed.
15. Guest no-show or pickup missed.
16. Delayed, disrupted, or cancelled.
17. Refund/service-recovery follow-up pending, where applicable.
18. Closed.

Keep transfer request status, dispatch/trip status, guest attendance, payment status, and refund status as separate dimensions.

A request is not a confirmed transfer until the authoritative transportation workflow has confirmed capacity and acceptance requirements have been met. A guest click, message, or submitted form is not proof of confirmation.

## 8. Vehicle and Passenger Suitability

The guest-facing catalogue may show service categories such as standard, larger-capacity, premium, accessible, or other categories only where configured and actually available.

- Transportation & Fleet owns the authoritative vehicle catalogue, vehicle capacity, driver qualification, assignment, and dispatch.
- The transfer module may capture requested suitability and passenger/luggage needs but must not promise a specific vehicle until Transportation confirms it.
- Child seats, wheelchair accommodation, and accessibility equipment must be confirmed by the operator; do not imply availability without evidence.
- If the requested vehicle category is unavailable, offer an approved alternative and obtain guest acceptance where materially different.
- Do not store driver licence details or vehicle maintenance records in this module.

## 9. Pickup and Drop-off Coordination

Provide clear guest instructions for:
- Terminal, gate, meeting point, and pickup zone where known.
- Hotel lobby, property entrance, or other pickup location.
- Expected meeting time and waiting policy.
- How to identify the authorized driver/operator, using approved safe methods.
- What to do if the guest cannot locate the driver.
- What to do if a flight/train is delayed, cancelled, or arrives at a different terminal.
- Contact/escalation route through approved company channels.

Do not expose personal driver contact details unless authorized by company policy and necessary for the service. Do not publish vehicle or driver assignment to unrelated guests.

## 10. Transportation and Dispatch Boundary

Transportation & Fleet Management (0030) remains the source of truth for:
- Vehicle and fleet records.
- Driver identity, qualification, and availability.
- Dispatch, trip assignment, and route execution.
- Vehicle inspection, insurance, permits, and maintenance.
- Trip start/end, mileage, fuel, and operational cost records.
- Accidents, incidents, and fleet compliance.

This module owns:
- Guest transfer request and accepted terms.
- Reservation/guest context and passenger requirements.
- Pickup/drop-off instructions.
- Guest-facing confirmation and journey status presentation.
- Coordination, change requests, and service communication.
- Transfer-specific reporting and handoff references.

The handoff must use an approved interface and stable identifiers. Do not create duplicate driver, vehicle, or trip records.

## 11. External Transport Operators

Where a third party fulfils the transfer:
- The operator must be an approved Partner/Vendor (0051).
- Procurement (0016) and Legal (0035) govern sourcing and contractual terms.
- Risk & Insurance (0034), Security & Safety (0021), and Regulatory Compliance (0038) govern relevant due diligence and evidence.
- The service request must reference the approved supplier and scope.
- Confirm what guest data is shared, for what purpose, and under which contract/legal basis.
- Track operator acceptance, service confirmation, completion, failure, and dispute.
- Do not allow an unapproved supplier to receive guest details or perform a confirmed company service.

## 12. Pricing, Payment, and Financial Boundaries

- Revenue & Rate Management (0024) governs applicable commercial pricing and rate rules where used.
- Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), Packages (0084), and Gift Cards/Vouchers (0083) remain authoritative for their respective entitlements.
- A transfer included in a package or corporate agreement must reference that entitlement; it must not be charged twice.
- Reservations/Folio owns authorized posting of guest charges to the reservation folio.
- Finance (0023) owns invoices, payment lifecycle, refunds, accounting, supplier payables, reconciliation, and financial reporting.
- Procurement owns supplier purchase commitments and invoice matching.

Clearly distinguish:
- Included transfer entitlement.
- Complimentary transfer approved by an authorized role.
- Paid transfer charged to guest folio.
- Separately paid transfer where an approved arrangement explicitly allows it.
- Quote awaiting guest acceptance.
- Transfer awaiting operator confirmation.

Do not directly mutate payment state, issue refunds, post ledger entries, or promise unauthorized complimentary transfers. A completed trip and a settled payment are separate facts.

## 13. Changes, Delays, Cancellations, and No-Show

Support:
- Guest-requested time/location/passenger changes.
- Travel schedule changes.
- Terminal changes.
- Operator or vehicle unavailability.
- Delayed pickup.
- Guest no-show or inability to locate guest.
- Guest cancellation and operator cancellation.
- Missed connection or other disruption.
- Partial service or alternate transport arrangement.

Controls:
- Recheck availability and obtain Transportation/operator acceptance after material changes.
- Preserve original and revised booking details.
- Record who requested, approved, and confirmed each change.
- Apply waiting, cancellation, and refund terms as accepted and approved.
- Route financial corrections to Finance and the owning folio/payment workflow.
- Route complaints and service failures to CRM/Guest Complaint (0063); do not duplicate complaint records.
- Do not automatically cancel or refund solely based on an unverified travel-status feed.

## 14. Arrival and Departure Journey Integration

Integrate with Guest Arrival, Departure & Transfer Experience (0059), while maintaining clear ownership:
- Decision 0059 coordinates the overall arrival/departure guest journey.
- This decision manages the specific transfer request and booking.
- Transportation & Fleet (0030) manages actual dispatch and trip execution.
- Reservations (0022) owns reservation and stay details.
- Housekeeping (0019) owns room readiness.
- Guest Check-in (0067) and Check-out (0068) own their respective guest workflows.

An arrival transfer delay may inform Front Office and the guest journey coordinator, but it must not automatically change check-in eligibility, reservation dates, room assignment, or folio.

## 15. Guest Communication and Portal Experience

Within the existing Guest Portal, authorized guests may:
- Request a transfer.
- Review a quote and terms.
- Accept or decline an offer.
- View confirmation and pickup instructions.
- See approved driver/vehicle assignment information when available.
- Request changes or cancellation.
- Receive disruption updates through approved channels.
- Review completed transfer details and submit feedback.

Use Guest Communication (0078) and Guest Preferences/Consent (0081) for messaging and channel permissions. No WhatsApp, SMS, email, telephony, or live tracking provider is assumed.

The interface must be responsive on desktop, tablet, and mobile browsers. No separate native mobile application is included.

## 16. Privacy, Safety, and Security

- CRM (0020) and Guest Identity & Profiles (0079) remain authoritative for guest identity.
- Collect only travel and contact details needed to fulfil the transfer.
- Restrict participant manifests, child details, accessibility needs, and travel information to authorized staff and the assigned operator.
- Share only minimum necessary data with external suppliers under approved agreements.
- Do not collect passport images, biometric data, or continuous location data by default.
- Apply guest consent, communication preferences, retention, and data-subject rights from Decision 0081.
- Protect driver and guest contact details; avoid exposing them in broad dashboards or notifications.
- Apply Security & Safety (0021), Risk (0034), Legal (0035), and Information Security & Privacy (0045).
- Record access, data sharing, booking changes, approvals, dispatch handoff, and cancellation audit events.
- The service does not replace emergency services or guarantee travel/terminal operating conditions.

## 17. Reporting and Performance

Potential reports include:
- Transfer requests and confirmed bookings by property, terminal, and service type.
- Request-to-confirmation time.
- On-time pickup and drop-off based on reliable recorded timestamps.
- Passenger volume and vehicle category demand.
- Delays, cancellations, no-shows, and operator failures.
- Guest feedback and complaint references.
- Revenue, cost, and supplier performance only from Finance- and Transportation-approved source data.

BI (0043) owns official KPI definitions. Distinguish requested, quoted, confirmed, dispatched, completed, invoiced, and collected states. Do not label a transfer on-time without a defined scheduled-time baseline and trustworthy actual timestamp.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Portal (0053), Guest Accounts (0080), and Preferences/Consent (0081).
- Reservations & Front Office (0022), Arrival/Departure Journey (0059), Guest Check-in (0067), Guest Check-out (0068), and Guest Communication (0078).
- Transportation & Fleet (0030), Partner & Vendor (0051), Procurement (0016), Legal (0035), Risk (0034), Security & Safety (0021), and Regulatory Compliance (0038).
- Packages (0084), Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), Gift Cards/Vouchers (0083), and Upselling (0075).
- Revenue & Rate (0024), Finance (0023), CRM (0020), Guest Complaint (0063), BI (0043), and Integrations/API Management (0041).

Use approved APIs and stable references. Do not duplicate guest, reservation, driver, vehicle, trip, supplier, payment, folio, or accounting records.

## 19. Explicit Exclusions

This decision does not:
- Replace Transportation & Fleet dispatch, fleet management, or trip execution.
- Create a public ride-hailing, taxi aggregation, or passenger transport marketplace.
- Guarantee a vehicle, driver, pickup time, or live travel status before authoritative confirmation.
- Assume live flight/train/vessel status, traffic, maps, or location-tracking integrations.
- Authorize collection of passport images, biometric data, or continuous guest/driver tracking.
- Authorize unapproved external transport providers or uncontrolled guest-data sharing.
- Authorize direct payment, refund, folio, or general-ledger mutations.
- Authorize automatic reservation/check-in changes when a transfer is delayed.
- Introduce a separate native iOS or Android application.
- Authorize provider selection, schema, migrations, implementation, production data access, deployment, or launch.

## 20. Open Decisions for Later Discovery

1. Pilot properties and supported airports, stations, ports, and service areas.
2. Company fleet versus approved external operator coverage.
3. Transfer service categories, vehicle classes, passenger and luggage limits.
4. Booking lead times, cut-offs, operating hours, and waiting policies.
5. Travel service data required for different transfer types.
6. Whether and which live travel-status integrations may be evaluated.
7. Guest communication and driver contact policy.
8. Accessibility, child-seat, and special-equipment capabilities.
9. Pricing, currency, taxes, complimentary rules, and payment timing.
10. Cancellation, delay, missed connection, no-show, and refund policy.
11. Supplier data-sharing and contract requirements.
12. Operational SLAs, escalation, and pilot reporting.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize launch, supplier contracts, commercial commitments, provider selection, external integrations, live tracking, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Transfer requests link to canonical guest and reservation records without duplicating them.
2. Guest, requester, passenger, payer, and authorized representative are distinct where needed.
3. A transfer is confirmed only after authoritative transport capacity and acceptance are established.
4. Transportation & Fleet remains authoritative for drivers, vehicles, dispatch, and trip execution.
5. Travel schedule information is clearly identified as guest-provided, manually verified, or integration-sourced.
6. Pricing, entitlements, folio posting, payment, refund, and accounting remain with their owning modules.
7. Changes, delays, cancellations, and no-shows are auditable and communicated accurately.
8. Guest and travel data are minimized and securely shared.
9. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
10. No implementation or production activity occurs without separate approval.
