# Decision 0030 — Transportation and Fleet Management

- Status: Approved for product blueprint
- Scope: Central fleet governance with property-level transportation operations
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, vehicle integrations, GPS tracking, dispatch integrations, or production changes authorized

## Decision

The platform will include a Transportation & Fleet Management module to govern company-owned, leased, and approved contracted transportation resources across its managed properties. Head Office will oversee fleet policies, vehicle allocation, suppliers, cost reporting, safety standards, and portfolio-wide performance. Property teams will coordinate local transportation requests, trips, vehicle assignments, and operational follow-up within their permissions.

The module will support guest transfers, airport pickups and drop-offs, inter-property transportation, scheduled shuttles, staff transportation where approved, and other company-authorized journeys. It will also manage vehicle records, driver assignments, operating documents, maintenance coordination, fuel, mileage, incidents, and transport costs.

The module is an internal fleet and transportation operations system. It is not a public ride-hailing marketplace, taxi platform, passenger-facing native mobile app, or autonomous vehicle-tracking system.

## Functional scope

### 1. Fleet and vehicle register
- Maintain a central register of company-owned, leased, rented, and approved contracted vehicles.
- Record vehicle identifier, registration/plate number, make, model, year, category, capacity, fuel/energy type, ownership or lease status, property assignment, responsible custodian, and operational status.
- Support vehicle categories such as sedan, SUV, minivan, passenger van, bus, shuttle, and other configurable types.
- Track registration, operating permits, insurance, inspection certificates, lease agreements, warranties, and expiry dates through protected Document Management references.
- Support statuses such as available, assigned, on trip, under maintenance, temporarily unavailable, suspended, and retired.
- Maintain assignment and transfer history between Head Office, properties, and approved operating locations.
- Link vehicles to the Asset & Maintenance module to avoid duplicate asset identities and financial records.
- Record approved vehicle equipment and accessibility features where operationally relevant.
- Do not assume all properties own vehicles; the model must support shared central fleet and contracted providers.

### 2. Driver and authorized operator records
- Maintain driver operational profiles linked to the employee record where the driver is an employee.
- Support approved external/contracted drivers through a controlled supplier or personnel reference without automatically treating them as employees.
- Record driving authorization, license category, license expiry, required permits, training, assigned property, and operational availability where lawful and necessary.
- Track driver assignment, duty schedules, leave/unavailability, and authorization status.
- Restrict access to sensitive personal and licensing data by role and purpose.
- Validate that a driver has the required authorization for the assigned vehicle category before a trip is confirmed.
- Do not assume driver employment status, compensation method, or labor jurisdiction; these remain governed by HR, contracts, and applicable law.

### 3. Transportation service catalogue
- Configure services by property and service area, including airport transfer, point-to-point guest transfer, inter-property shuttle, scheduled route, staff transport, VIP transport, and other approved services.
- Define service availability, operating hours, pickup/drop-off rules, capacity, luggage constraints, accessibility notes, and service-specific instructions.
- Distinguish complimentary, package-included, and chargeable transportation services.
- Service prices, taxes, package entitlements, and revenue recognition remain governed by Revenue & Rate Management and Finance.
- Support property-specific service policies without hard-coding one hotel's operating model across the portfolio.

### 4. Transportation requests and bookings
- Accept transportation requests from authorized front-office, reservations, guest-relations, and other approved teams.
- Link a request to a guest, reservation, group, corporate account, event, or other authorized business record.
- Capture requested service, passenger count, pickup and destination details, scheduled pickup time, flight or arrival reference when relevant, luggage/accessibility requirements, contact instructions, and special operational notes.
- Support single journeys, return journeys, multi-stop journeys, recurring scheduled services, and linked group transfers where appropriate.
- Support request states such as requested, awaiting confirmation, confirmed, assigned, dispatched, passenger picked up, in progress, completed, cancelled, no-show, and exception.
- Keep booking status separate from payment status, folio posting, and vehicle availability.
- Prevent conflicting assignments of a vehicle or driver for overlapping trips, taking into account configurable preparation, travel, and turnaround buffers.
- Support changes, cancellation reasons, late arrivals, flight delays, missed pickups, and reassignments with an audit trail.
- Do not automatically charge a guest or post a folio item merely because a transportation request is created or completed.

### 5. Dispatch and trip operations
- Provide a dispatch board for authorized central and property coordinators.
- Show upcoming requests, pickup deadlines, unassigned trips, driver/vehicle availability, active trips, delays, and operational exceptions.
- Allow authorized dispatchers to assign, reassign, and confirm a driver and vehicle.
- Check driver authorization, vehicle capacity, availability, maintenance status, and scheduling conflicts before assignment.
- Record dispatch, driver acknowledgement, passenger pickup, trip start, arrival, trip completion, and exception timestamps.
- Support dispatcher notes and controlled communication references.
- Provide printable or browser-viewable trip manifests where needed, with only the minimum passenger information required for the journey.
- Support manual dispatch as the baseline; automated optimization or external dispatch integrations require separate approval.
- A trip marked completed must not automatically prove guest payment, driver settlement, or accounting posting.

### 6. Routes, locations, and service areas
- Maintain reusable pickup/drop-off locations such as airports, terminals, hotels, stations, attractions, offices, and approved meeting points.
- Support property-specific and company-wide location catalogues with addresses, access instructions, and map coordinates where available.
- Maintain approved service areas, routes, distance estimates, and expected journey durations.
- Allow manual route and distance entry if mapping services are unavailable.
- Any map provider, geocoding, routing, or traffic integration requires a separate privacy, cost, vendor, and technical assessment.
- Route estimates are operational guidance and must not be represented as guaranteed travel times.
- Do not expose private guest locations or trip details beyond staff who need them for the assigned service.

### 7. Vehicle allocation and utilization
- Support central fleet pools, property-specific vehicle pools, and temporary allocations between properties.
- Define vehicle availability calendars and allocation rules.
- Support planned allocation for seasonal demand, group bookings, events, and airport schedules.
- Track utilization, idle time, trip count, distance, and availability by vehicle, property, service, and period.
- Keep allocation history and reasons for reassignment.
- Allocation must respect vehicle maintenance holds, registration/insurance status, and other safety restrictions.

### 8. Fuel, energy, and operating expenses
- Record fuel or energy transactions with vehicle, date/time, odometer reading, quantity, unit, price, supplier/station, payment method/reference, and supporting receipt where available.
- Support fuel cards or provider statements as imported/manual records; no specific provider integration is assumed.
- Track fuel consumption and efficiency using consistent units and validated odometer readings.
- Record other operating costs such as tolls, parking, cleaning, permits, and trip-related expenses.
- Flag unusual consumption or missing readings for review; automated fraud conclusions must not be inferred from anomalies alone.
- Link supplier, invoice, purchase, payment, and accounting treatment to Procurement and Finance.
- Do not duplicate the Finance ledger or treat a manually entered expense as paid without payment evidence.

### 9. Mileage and odometer management
- Capture opening and closing odometer readings for trips where policy requires them.
- Support periodic odometer readings, imported readings, and authorized corrections with reason and audit history.
- Detect inconsistent, decreasing, duplicated, or implausible readings for review.
- Calculate trip distance only from defined source readings or documented route data, identifying the calculation source.
- Use mileage thresholds to support preventive maintenance reminders.
- Do not claim continuous location or mileage tracking unless a separately approved telemetry integration provides it.

### 10. Maintenance, inspections, and vehicle readiness
- Integrate with Asset & Maintenance for preventive maintenance schedules, work orders, repairs, parts, service providers, and asset lifecycle.
- Track vehicle-specific inspection checklists and readiness checks, including safety equipment and cleanliness where required.
- Support pre-trip and post-trip checks with defect reporting and evidence.
- Place vehicles on maintenance hold when a safety-critical defect or required document expiry makes them unavailable under approved policy.
- Track repair downtime, recurring defects, maintenance cost, and return-to-service authorization.
- Avoid duplicate maintenance work orders or spare-parts stock records.
- Define inspection frequency and vehicle roadworthiness policy only after applicable legal and operational requirements are confirmed.

### 11. Accidents, incidents, fines, and claims
- Record vehicle incidents, accidents, damage, breakdowns, traffic violations, insurance claims, and related investigations.
- Capture event date/time, location, vehicle, driver, trip reference, incident category, severity, description, immediate actions, witnesses or parties where necessary, evidence references, insurer/provider reference, and follow-up.
- Link relevant safety events to Security & Safety Management.
- Track corrective actions, claim status, repair coordination, and authorized closure.
- Restrict sensitive incident details, identity information, and evidence to authorized roles.
- Define responsibility and cost recovery through approved company policy and applicable law; do not automatically deduct fines or damages from employee payroll.

### 12. Driver schedules and duty coordination
- Coordinate driver availability and assignments with the HR scheduling model where drivers are employees.
- Support shift/duty plans, rest/unavailability indicators, substitutions, and assignment history.
- Do not create a separate authoritative attendance or payroll system in this module.
- Driver working hours, breaks, overtime, and legal rest rules must be validated against applicable labor and transportation requirements before automated enforcement.
- For contracted drivers, reference the applicable service agreement and provider availability rather than creating employee records.

### 13. Guest service and communication coordination
- Provide authorized teams with the trip details needed to coordinate pickup and drop-off.
- Record communication events or references such as confirmation, pickup instructions, delay notice, and completion notification.
- Do not assume an SMS, email, WhatsApp, telephony, or push-notification provider; integrations require separate approval.
- Avoid exposing driver personal contact details or guest contact details outside the assigned operational workflow.
- Any guest-facing booking interface or self-service tracking page is not included by this decision and requires separate product approval.

### 14. Charges, folios, and financial controls
- Allow completed or approved chargeable trips to be submitted for review and posting to the relevant guest folio or corporate account through the Reservations/Finance integration.
- Support complimentary, package-included, and chargeable trip classifications with traceable reasons and authorization.
- Keep service delivery, charge approval, folio posting, payment capture, refund, and accounting settlement as separate states/events.
- Prevent duplicate folio charges through stable source references and idempotent posting.
- Support company-paid, guest-paid, and approved third-party/corporate-paid arrangements when configured.
- Do not assume a fare formula, currency, tax, service charge, commission, or driver incentive scheme.
- Finance remains the source of truth for receivables, payables, payments, refunds, and ledger postings.

### 15. Reports and dashboards
- Central dashboards: fleet size and status, utilization, vehicle availability, trip volume, service performance, operating cost, fuel efficiency, maintenance downtime, incident trends, document expiry, and provider performance.
- Property dashboards: upcoming transfers, dispatch queue, assigned drivers/vehicles, active trips, delayed pickups, local availability, and unresolved exceptions.
- Management reports: cost per trip, cost per kilometre, utilization, empty/idle mileage where evidence exists, service mix, guest satisfaction references, and budget variance.
- Driver reports: completed trips, assigned duty, incidents, and service feedback, limited to authorized employment/operational purposes.
- Distinguish estimated from measured distance, scheduled from actual times, and requested from completed trips.
- Clearly identify manually entered, imported, provider-sourced, and telematics-sourced information.
- Restrict personally identifiable trip and incident reports to authorized users.

### 16. Web-only delivery
All Transportation & Fleet Management functions will be delivered in the same responsive web application. Dispatchers, front-office staff, property managers, and authorized drivers may access relevant browser workflows from desktop, tablet, or mobile browsers. No native iOS/Android application or app-store distribution is part of this product scope.

## Core data and workflow rules

- Vehicle master and physical asset identity remain linked to Asset Management; this module must not create duplicate asset identities.
- Employee drivers remain linked to HR employee records; contracted drivers remain linked to the appropriate external provider/personnel reference.
- A transportation request, trip, vehicle assignment, driver duty, maintenance work order, incident, expense, folio charge, payment, and accounting entry are distinct records with explicit references.
- Vehicle and driver assignments must be checked for availability, overlapping schedules, capacity, required authorization, maintenance holds, and required document validity.
- Trip completion does not itself prove payment, folio posting, payroll entitlement, or financial settlement.
- Fuel, mileage, expense, and trip data must retain source, actor, timestamp, and correction history.
- Guest and driver personal data must be minimized and visible only to roles with a legitimate operational need.
- All assignment, status, cost, document, incident, and approval changes must preserve an audit trail.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Define central fleet administrators, property transport coordinators, dispatchers, authorized drivers, maintenance personnel, finance reviewers, safety reviewers, and ordinary requesters.
- Separate request creation, dispatch assignment, expense review, charge approval, and financial posting as appropriate.
- Restrict driver documents, guest itineraries, incident evidence, and sensitive cost reports by role and scope.
- Record actor, timestamp, property, request/trip/vehicle/driver reference, action, reason, approval, and evidence reference.
- Support time-limited driver and dispatcher access with effective dates and prompt revocation when no longer required.

## Integrations and boundaries

- Integrate with Reservations & Front Office for guest, reservation, group, pickup, and folio references.
- Integrate with Guest Relations & CRM for authorized guest-service context and feedback.
- Integrate with HR for employee driver records, schedules, and approved duty context.
- Integrate with Asset & Maintenance for vehicle identity, inspections, maintenance, repair, and lifecycle.
- Integrate with Procurement and Finance for suppliers, contracts, fuel purchases, expenses, charges, payments, and accounting.
- Integrate with Security & Safety for accidents, incidents, investigations, and corrective actions.
- Use Document Management for licenses, registration, insurance, permits, contracts, and incident evidence.
- Future connections to GPS/telematics, fuel cards, mapping/routing, flight-status feeds, dispatch providers, messaging, and vehicle diagnostics require separate vendor, privacy, security, cost, and operational assessment.
- The module does not itself control vehicles, guarantee route safety, provide emergency response, or replace licensed transport operators.

## Open decisions before implementation

1. Fleet ownership model: company-owned, leased, rented, contracted, or mixed by property.
2. Actual vehicle categories, capacities, accessibility requirements, and vehicle standards.
3. Driver employment/contract model, license verification, qualification, and authorization rules.
4. Transportation services to be offered by each property and whether staff transport is in scope.
5. Request sources, booking lead times, cancellation/no-show rules, and guest confirmation process.
6. Dispatch staffing, operating hours, escalation, trip buffers, and service-level targets.
7. Location catalogue, service areas, route estimation, and mapping provider requirements.
8. Vehicle allocation policy between central fleet and properties.
9. Fuel card/provider, expense evidence, mileage units, and fuel-efficiency methodology.
10. Inspection checklists, maintenance intervals, roadworthiness rules, and return-to-service authority.
11. Incident severity, insurance claims, evidence handling, and legal reporting obligations.
12. Driver schedules, working-time limits, rest requirements, and payroll treatment.
13. Chargeable/complimentary service rules, package entitlements, currency, tax, and folio workflow.
14. Whether any GPS/telematics, flight-status, messaging, or external dispatch integration is required.
15. Applicable transportation, labor, insurance, privacy, and data-retention requirements.

## Consequences

This decision establishes Transportation & Fleet Management product scope only. It does not authorize implementation, schema changes, database migrations, vehicle purchases or leases, driver hiring, dispatch execution, GPS tracking, telematics installation, mapping or messaging subscriptions, third-party integrations, financial postings, or production changes. Those require subsequent detailed decisions and explicit approval.
