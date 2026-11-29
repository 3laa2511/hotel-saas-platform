# Decision 0028 — Guest Facilities and Recreation Management

- Status: Approved for product blueprint
- Scope: Central governance with property-level facilities and service operations
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, payment integrations, hardware procurement, or production changes authorized

## Decision

The platform will include a Guest Facilities and Recreation Management module to configure, operate, schedule, and report on recreational facilities and guest services across the company's properties. Head Office will define shared operating standards, service categories, safety requirements, and portfolio reporting. Each property will configure its available facilities, schedules, capacities, services, staff, reservations, and daily operations within assigned permissions.

The module may cover swimming pools, beaches, gyms, spas, saunas, sports courts, kids' clubs, recreation activities, wellness services, and other property-specific facilities. Availability is configurable by property; no facility type is assumed to exist at every property.

## Functional scope

### 1. Facility and service catalogue
- Maintain a shared catalogue of facility and recreation service types with property-specific activation and configuration.
- Register each facility, area, zone, equipment group, and service point with its property, location, description, operating status, capacity, accessibility information, and related documents.
- Support indoor/outdoor facilities, seasonal facilities, shared spaces, and temporary closures.
- Distinguish facility access from separately bookable services such as spa treatments, personal training, lessons, rentals, and guided activities.
- Link physical equipment to the central Asset & Maintenance module rather than creating duplicate asset records.

### 2. Operating schedules and availability
- Configure opening hours, service sessions, seasonal calendars, blackout dates, maintenance closures, and special-event schedules.
- Support different schedules by weekday, season, property, facility, service, and authorized staff availability.
- Define capacity by time slot, area, activity, resource, or service provider as applicable.
- Support walk-in access and advance reservations where configured.
- Prevent conflicting bookings and capacity over-allocation through concurrency-safe availability checks.
- Clearly distinguish planned availability, temporary closure, maintenance downtime, and fully unavailable facilities.
- Do not assume all facilities require reservations.

### 3. Guest reservations and access
- Allow authorized staff to create, modify, cancel, and check in facility reservations for guests.
- Support reservations linked to an in-house stay, guest profile, room, group, or external visitor where the property permits.
- Configure booking windows, duration, participant limits, eligibility, age restrictions, accompanying-guest rules, and cancellation/no-show policies.
- Support waitlists or standby requests where configured.
- Record attendance, no-shows, walk-ins, late arrivals, and actual usage without treating a reservation as proof of attendance.
- Avoid exposing guest or room information to facility staff beyond what is needed to validate eligibility and deliver the service.

### 4. Capacity, resources, and time slots
- Configure capacity limits for pools, beach zones, gym sessions, classes, courts, spa rooms, equipment, and other resources.
- Reserve both the facility slot and any required scarce resource, such as a treatment room, court, instructor, or rental item.
- Support group bookings and multiple participants under one reservation.
- Allow authorized managers to adjust capacity temporarily with a reason and audit record.
- Prevent double-booking of the same resource and ensure cancellations release capacity correctly.
- Keep safety-based capacity limits separate from commercial availability; staff cannot override mandatory safety restrictions through ordinary booking controls.

### 5. Paid, complimentary, and package-included services
- Configure whether access or a service is complimentary, included in a package/meal plan, charged per guest, charged per session, or priced by another approved method.
- Support eligibility checks for included services and authorized charge posting to a guest folio.
- Support walk-in sales and approved payment flows where applicable.
- Keep service prices, discounts, taxes, and package entitlements owned by Revenue & Rate Management and Finance according to their respective responsibilities.
- Distinguish reservation, attendance, service delivery, charge posting, payment capture, and folio settlement as separate events.
- Prevent duplicate charges when a service is checked in, completed, amended, or retried.
- Do not assume direct online payment or a specific payment provider.

### 6. Spa, wellness, classes, and appointments
- Support bookable appointments such as massage, beauty treatments, personal training, fitness classes, swimming lessons, and other approved services.
- Configure service duration, setup/cleanup buffers, required room/equipment, provider skills, staff availability, and participant capacity.
- Maintain service descriptions, prerequisites, contraindication notices where appropriate, and guest acknowledgements subject to professional and legal review.
- Support appointment changes, cancellations, waitlists, staff substitutions, and service completion.
- Restrict sensitive guest notes and health-related information; collect only what is necessary and approved.
- The platform does not provide medical diagnosis or replace qualified practitioners.

### 7. Staff, instructors, and service providers
- Assign employees and approved external providers to facilities, sessions, appointments, and activities.
- Reuse employee, account, department, and role records from HR; do not create duplicate staff identities.
- Track skills, qualifications, training evidence, certifications, and expiry dates where relevant.
- Configure provider availability, assigned services, and property scope.
- Restrict access to guest details and service records by operational need.
- Do not treat a recorded qualification as proof of legal authorization unless verified by the responsible organization.

### 8. Safety, inspections, and incidents
- Provide facility-specific opening/closing checklists and recurring inspections.
- Track water-quality readings or other facility-specific operational checks where applicable, with units, timestamps, responsible staff, limits, and review outcomes.
- Record equipment checks, defects, hazards, closures, corrective actions, and incident references.
- Link defects and repairs to Asset & Maintenance; link safety incidents to Security & Safety Management.
- Support configurable emergency procedures, capacity controls, restricted access, and escalation contacts.
- Keep required standards and inspection thresholds subject to qualified professional and applicable legal review.
- The platform does not replace lifeguards, emergency services, certified safety systems, or legally required inspections.

### 9. Equipment, rentals, and consumables
- Track rentable items and shared equipment such as sports equipment, towels, lockers, umbrellas, loungers, and activity accessories where needed.
- Record issue, return, condition, deposits or charges where approved, damage, loss, and availability.
- Link consumables and supplies to Inventory and Warehouse.
- Link fixed equipment and maintenance history to Asset & Maintenance.
- Avoid duplicate stock or asset ledgers across modules.

### 10. Guest feedback and service recovery
- Capture feedback, complaints, service ratings, and follow-up tasks related to facilities and activities.
- Link guest feedback to Guest Relations/CRM while preserving the source facility, reservation, session, and responsible team.
- Support escalation and service recovery workflows with appropriate access controls.
- Do not expose private complaint details to unrelated facility staff.

### 11. Central and property dashboards
- Head Office dashboards: facility availability, usage, utilization, reservation demand, service revenue, safety/inspection completion, guest feedback, and property comparisons.
- Property dashboards: today's schedules, reservations, attendance, capacity, closures, staff assignments, appointments, and unresolved issues.
- Facility dashboards: slot utilization, cancellations, no-shows, waitlists, service delivery, and operational checklists.
- Distinguish booked capacity, actual attendance, complimentary use, paid services, posted charges, and collected payments.
- Provide drill-down to source reservations, attendance, inspections, incidents, and financial references for authorized users.

### 12. Web-only delivery
All guest facilities and recreation functions will be delivered in the same responsive web application. Authorized staff may use desktop, tablet, or mobile browsers for schedules, check-in, inspections, and service operations. Guests may interact through approved responsive web pages or staff-assisted workflows; no native iOS/Android application is part of the product scope.

## Core data and workflow rules

- Facility reservations, attendance, service delivery, folio charges, payments, and feedback are distinct records with explicit links.
- Capacity and resource allocation must be concurrency-safe and must respect safety restrictions.
- A booking does not prove attendance; attendance does not automatically prove a charge is due unless the approved pricing/entitlement rule says so.
- Package-included and complimentary access must be validated against authoritative eligibility rules.
- Price and tax calculation remain with Revenue Management/Finance; the module must not create a parallel pricing or accounting engine.
- Equipment and consumable stock remain owned by Asset Management and Inventory respectively.
- Safety inspections, closures, incidents, and corrective actions must retain their audit trail.
- Guest personal and sensitive information must be limited to the minimum required for service delivery.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Separate facility configuration, schedule management, capacity changes, reservation handling, check-in, service completion, charge posting, and safety approval as appropriate.
- Restrict access to sensitive guest notes, provider records, incident evidence, and financial information.
- Require approval for changes to safety limits, paid-service rules, and material capacity or operating-policy changes.
- Record actor, timestamp, property, facility, resource, reservation, attendance, reason, approvals, and changes.

## Integrations and boundaries

- Integrate with Reservations/Front Office and Guest Relations/CRM for guest identity, stay context, eligibility, and service history.
- Integrate with Revenue & Rate Management for approved service prices, promotions, and package entitlements.
- Integrate with Finance for folio charges, payments, refunds, deposits, and revenue reporting.
- Integrate with HR for employee assignments, roles, skills, and qualification records.
- Integrate with Asset & Maintenance for facility equipment, inspections, downtime, and work orders.
- Integrate with Inventory for consumables, towels, rentals, and stock-controlled supplies.
- Integrate with Security & Safety Management for incidents, hazards, emergency procedures, and restricted access.
- This module does not replace specialist spa systems, gym access-control systems, pool-control equipment, certified safety systems, or external booking platforms.

## Open decisions before implementation

1. Which facility and recreation types exist at each property and which are in the initial rollout.
2. Facility hierarchy, zones, capacity definitions, and seasonal availability.
3. Which facilities are walk-in only versus reservable and the applicable booking windows.
4. Guest, visitor, child, group, and external-user eligibility rules.
5. Cancellation, no-show, waitlist, and late-arrival policies.
6. Paid, complimentary, package-included, and charge-posting rules.
7. Service catalogue, duration, buffers, resource requirements, and staff qualifications.
8. Facility-specific safety checks, water-quality requirements, limits, and escalation procedures.
9. Rental equipment, deposits, damage/loss handling, and stock controls.
10. Guest consent, sensitive information, and retention requirements for wellness services.
11. Required access-control, booking, or facility equipment integrations.
12. KPIs, utilization formulas, revenue definitions, and reporting access.
13. Applicable legal, safety, accessibility, and operating requirements by property jurisdiction.

## Consequences

This decision establishes Guest Facilities and Recreation product scope only. It does not authorize implementation, schema changes, database migrations, payment integrations, hardware procurement, external provider connections, production changes, or legal/safety compliance claims. Those require subsequent detailed decisions and explicit approval.
