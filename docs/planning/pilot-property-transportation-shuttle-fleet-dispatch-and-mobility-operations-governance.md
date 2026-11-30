# Pilot Property Guest & Staff Transportation, Shuttle, Fleet Dispatch & Mobility Operations Governance

**Status:** Approved product and operational design decision  
**Scope:** Pilot-property transport operations, guest and staff journeys, shuttle services, fleet dispatch, driver scheduling and trip execution  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet and mobile  
**Implementation status:** Planning only; no vehicle procurement, dispatch execution, live tracking, telematics integration, transport launch or production change is authorized

## 1. Purpose and relationship to existing decisions

Define the property-level operating model for transportation services delivered by the operating company or its approved transport providers. This includes guest transfers, scheduled shuttles, staff transport, internal property mobility, fleet availability and dispatch coordination.

This is an operational blueprint for the pilot property. It elaborates the existing enterprise **0030 Transportation & Fleet Management** capability and coordinates with **0059 Guest Arrival, Departure & Transfer Experience** and **0089 Guest Airport & Station Transfer Booking Management**. It does not create a second fleet, transport-booking or transfer product.

The scope is property transportation, not a public ride-hailing marketplace, taxi-hailing platform, passenger transportation business open to the public, or an independent logistics service.

The pilot survey must establish which services, vehicles, drivers, routes and providers actually exist. Do not assume the property owns vehicles, operates a shuttle, offers airport transfers or employs drivers directly.

## 2. Operating principles

1. Passenger, pedestrian and road safety takes precedence over schedule adherence and utilization.
2. Every trip must have an authorized service request, defined purpose, accountable operator and recorded outcome.
3. Vehicle, driver, passenger, booking, dispatch assignment and trip are separate records and concepts.
4. A requested trip is not a confirmed booking; a confirmed booking is not a dispatched vehicle; dispatch is not proof of pickup or completion.
5. Dispatch decisions must consider vehicle suitability, driver authorization, capacity, accessibility needs, service area, timing and operating constraints.
6. Do not promise live vehicle location, arrival estimates or provider availability without a validated source.
7. No passenger transport operation may begin until licensing, insurance, contracts, safety and local regulatory requirements are reviewed by competent parties.
8. The platform coordinates workflows and records; it does not replace driver judgement, transport operator accountability or emergency procedures.
9. Financial records remain owned by Finance (0023); vehicle assets and maintenance records remain owned by their source modules.
10. No continuous GPS tracking, in-cabin audio/video recording or passenger profiling by default.

## 3. Transport service catalogue

The property may configure only services it actually offers and has approved, such as:

- Airport transfers.
- Rail, bus terminal and seaport transfers where applicable.
- Scheduled hotel shuttle routes.
- On-demand property-to-property transfers within an approved service area.
- Staff commuting services.
- Employee movement between properties or work sites.
- Guest group and tour transport.
- Event and conference transport.
- Mobility assistance and accessible transport coordination.
- Internal campus transport, buggy or cart operations where present.
- Contracted transport-provider services.

Each service definition should include service owner, eligible users, operating area, service hours, request lead time, capacity rules, vehicle requirements, booking and cancellation policy, pricing or entitlement source, provider, safety restrictions and escalation contacts.

No service is assumed to be available 24/7. Service areas, schedules and operating windows must be approved and property-specific.

## 4. Fleet register and vehicle classification

Maintain a controlled vehicle register for company-owned, leased, rented and contracted vehicles. Distinguish a fleet vehicle from a guest's personal vehicle handled by Valet (0060).

Possible classifications:

- Passenger car, SUV or accessible vehicle.
- Minibus, shuttle bus or coach.
- Utility/service vehicle.
- Electric or hybrid vehicle.
- Buggy/cart or other internal mobility equipment.
- Special-purpose vehicle, only where approved.

For each vehicle, record only applicable and verified information:

- Stable fleet identifier and ownership/contract model.
- Make, model, year and registration identifier where necessary.
- Vehicle class, seating capacity and permitted passenger capacity.
- Luggage capacity and dimensional constraints.
- Accessibility equipment and verified capabilities.
- Fuel/energy type and approved operating range where known.
- Assigned property, department or provider.
- Operational status and availability.
- Required permits, inspection and insurance references with expiry dates.
- Maintenance status and open safety restrictions.
- Equipment and emergency kit checklist where applicable.
- Approved service categories and route restrictions.

Do not assume a vehicle's seating capacity equals its safe operational passenger capacity. The authorized specification and applicable rules govern. Do not store unnecessary registration documents or sensitive owner information in general user-visible screens.

## 5. Vehicle operational status and availability

Separate vehicle condition, serviceability and dispatch availability.

Suggested operational states:

- Pending verification.
- Available.
- Reserved for an approved trip.
- Assigned / awaiting departure.
- In service.
- Returning / repositioning.
- Temporarily unavailable.
- Under maintenance.
- Restricted pending inspection.
- Out of service.
- Retired / disposed.

A vehicle must not be dispatchable if required documents have expired, a safety restriction is active, capacity is insufficient, required equipment is missing or maintenance has grounded it.

Availability must be calculated from confirmed operational status and overlapping commitments. A stale status must be marked unknown, not treated as available.

## 6. Driver and transport workforce governance

Drivers may be employees or approved third-party provider personnel. HR remains the authoritative source for employee identity and employment status; provider contracts remain under Procurement/Legal ownership.

Record, subject to lawful necessity and restricted access:

- Driver identity and employment/provider relationship.
- Assigned property or transport provider.
- Verified driving authorization categories relevant to assigned vehicles.
- Licence/permit reference and expiry, where legally required.
- Required training and competency evidence.
- Medical/fitness-to-drive status only to the extent legally necessary; do not collect diagnosis details.
- Induction, safety briefing and incident training completion.
- Work schedule, shift and on-call assignment.
- Suspension/restriction status and approving authority.

The platform must not infer that an employee is authorized to drive a vehicle merely because their job title or role suggests it. Dispatch eligibility requires current, verified authorization for the actual vehicle and service.

Driver scheduling must respect applicable working-time, rest, fatigue and safety rules. Do not invent legal limits or allow dispatch to override a known rest or duty restriction. HR (0005–0010) owns employment, shifts, attendance and payroll; this module consumes approved operational availability.

## 7. Guest transport request and booking lifecycle

Guest transport requests may originate from the official booking website, guest portal, contact center, Front Office or an authorized staff member.

A typical lifecycle:

1. Guest or authorized staff member requests a service.
2. Capture origin, destination, date/time, passenger count and relevant luggage/accessibility needs.
3. Validate service area, service hours, lead time and policy.
4. Check capacity and provider availability through an authoritative source.
5. Provide price/entitlement information from the approved source.
6. Confirm, waitlist, decline or request clarification.
7. Record changes, cancellation and guest notifications.
8. Dispatch a suitable vehicle and authorized driver.
9. Record pickup and trip progress using approved operational events.
10. Confirm drop-off and trip completion.
11. Record service exceptions, charges and feedback.
12. Reconcile the trip with Finance where a charge or provider cost applies.

A request is not confirmed until capacity and service availability are actually validated. Never fabricate a vehicle, driver, booking slot, provider confirmation or arrival time.

For airport/station journeys, coordinate with decision 0089 for transport booking and decision 0059 for the wider guest arrival/departure journey. Keep transport execution separate from the guest's hotel reservation and room status.

## 8. Staff transportation workflow

Staff transport may include fixed routes, scheduled shuttles, shift-based pickup, inter-property movement and approved late-shift transport.

- HR/department managers provide authorized staff eligibility and shift context.
- Transport operations define routes, pickup points, capacity and schedules.
- Staff requests and attendance records remain separate.
- Only necessary passenger and pickup information is exposed to drivers.
- Route changes and missed pickups require a documented operational process.
- Staff transport must not become a mechanism for continuous employee location monitoring.
- Sensitive employee circumstances must not be exposed in general route manifests.

Staff transport charges or subsidies, if any, follow approved HR and Finance policies. No deduction from wages or employee charge is assumed.

## 9. Shuttle routes, schedules and stops

For each shuttle service, maintain a versioned route and timetable:

- Route identifier, purpose and service area.
- Approved stops and pickup/drop-off locations.
- Route sequence and direction.
- Planned departure/arrival windows.
- Days of operation and exceptions.
- Vehicle class and passenger capacity.
- Accessibility capability.
- Operator/provider and responsible supervisor.
- Passenger eligibility and booking requirements.
- Detours, closures and emergency alternatives.

Routes must be reviewed for road suitability, vehicle dimensions, turnaround areas, passenger safety, accessibility and any required permissions. The platform may display approved routes and schedules; it does not authorize road changes or automatically navigate drivers onto unsafe or prohibited roads.

Do not advertise a shuttle departure as available if its capacity or operational status is not confirmed.

## 10. Dispatch and trip assignment

Dispatch should evaluate candidate vehicles and drivers against:

- Service type and authorization.
- Vehicle capacity, class, accessibility and luggage requirements.
- Driver authorization, shift and rest status.
- Vehicle location only if a lawful, approved and sufficiently fresh source exists.
- Current and upcoming commitments.
- Route/service area and timing.
- Vehicle serviceability and restrictions.
- Provider confirmation and contractual scope.

Dispatch lifecycle:

- Unassigned.
- Candidate selection.
- Assignment proposed.
- Assignment accepted/confirmed.
- Driver and vehicle notified.
- En route to pickup.
- Arrived at pickup.
- Passenger boarded / pickup confirmed.
- Trip in progress.
- Arrived at destination.
- Drop-off confirmed.
- Completed.
- Cancelled, failed, interrupted or disputed.

Record who made or changed an assignment, when, and why. Reassignment must preserve the history and notify affected parties where appropriate.

The system must not automatically force a driver to accept an unsafe, unauthorized or infeasible trip. Human dispatchers remain accountable for operational decisions.

## 11. Trip execution and passenger handling

For each trip, retain the minimum necessary operational record:

- Trip and booking references.
- Service type and approved route.
- Origin and destination.
- Scheduled and actual pickup/drop-off times.
- Assigned vehicle and driver/provider.
- Passenger count and necessary assistance/luggage notes.
- Status events and source.
- Exception, delay or cancellation reason.
- Completion confirmation and service feedback where appropriate.

Passenger manifests must be restricted to staff who need them. Drivers should see only the information needed to perform the assigned trip. Do not expose guest profiles, room folios, unrelated reservations or sensitive preferences.

Define procedures for no-show, late passenger, passenger count mismatch, missed connection, flight/train delay, vehicle breakdown, route obstruction, medical emergency and passenger complaint. Emergencies follow property and local emergency procedures, not an automated app workflow.

## 12. Airport, station and terminal transfer coordination

Transfers must support relevant travel details where supplied and necessary:

- Terminal/station/port and pickup point.
- Arrival/departure direction.
- Flight/train/ferry/bus reference if voluntarily supplied and operationally useful.
- Scheduled arrival/departure and last-confirmed update source.
- Passenger and luggage counts.
- Meet-and-greet instructions and contact method.
- Buffer and waiting policy.
- Delay, cancellation and no-show handling.

External schedule information must be treated as unverified unless received from an approved, current source. Do not promise automatic flight/train monitoring or real-time changes until an integration is selected, authorized and tested.

Decision 0089 owns the transfer booking domain; this operational design owns dispatch and trip execution. Decision 0059 coordinates the guest's broader arrival/departure experience.

## 13. Third-party transport providers

A provider may be used only after approved due diligence and contracting.

Track:

- Legal/business identity and accountable contacts.
- Contract scope, properties and service categories.
- Approved vehicles and drivers.
- Required licences, permits and insurance evidence.
- Service hours, capacity and service-area commitments.
- Pricing and invoicing terms.
- Safety, incident and complaint obligations.
- Data sharing, confidentiality and retention requirements.
- Subcontracting restrictions and approval.
- Performance review, suspension and exit process.

A provider's stated availability is not confirmed until the provider or an approved integration confirms it. Contract expiry or missing required evidence must trigger review and may restrict new assignments.

Procurement (0016), Legal (0035), Vendor Management (0051), Finance (0023) and Security/Privacy (0045) retain their source responsibilities. No provider or commercial contract is selected by this decision.

## 14. Maintenance, inspections and vehicle readiness

Asset & Maintenance (0015) remains authoritative for vehicle assets, work orders and maintenance history. Fleet operations consume readiness status and must not create a competing maintenance ledger.

Before dispatch, require the approved pre-trip checks appropriate to vehicle/service, such as:

- Visible vehicle condition and cleanliness.
- Tyres, lights, mirrors and required safety equipment.
- Fuel/charge sufficiency for the planned service.
- Required documents and emergency equipment.
- Accessibility equipment where promised.
- Outstanding defect and restriction review.

Inspection checklists and frequencies must be established by competent vehicle/fleet personnel and applicable requirements. Do not invent inspection intervals or imply that a completed digital checklist certifies roadworthiness.

A defect with potential safety impact must immediately block dispatch pending authorized assessment and release. Repair completion and return-to-service approval are separate steps.

## 15. Fuel, energy, mileage and operating costs

Record operational consumption and cost data only where supported by reliable evidence:

- Odometer readings at defined events.
- Fuel or energy purchase/consumption records.
- Charging sessions and meter evidence where available.
- Trip distance from a validated source.
- Tolls, parking and approved trip expenses.
- Maintenance and repair cost references.
- Provider invoices and contract charges.

Do not infer exact trip distance, fuel use, emissions or savings from an unverified route or estimate. Finance owns invoices, payments, accounting and reconciliation; Facilities & Energy (0026) owns relevant property energy/metering sources; Sustainability (0033) owns approved environmental methodology.

## 16. Safety, accessibility and passenger welfare

Establish property-specific controls for:

- Passenger capacity and seat-belt use.
- Child seats or restraints where offered and legally required.
- Accessible vehicles and boarding assistance.
- Luggage securing and safe loading.
- Driver fatigue and distraction.
- Vehicle breakdown and roadside safety.
- Weather, flooding, visibility and route hazards.
- Passenger safeguarding and lost property.
- Emergency communications and escalation.
- Incident reporting and evidence preservation.

Do not promise accessibility features unless verified for the assigned vehicle and trip. Do not collect diagnoses; capture functional assistance requirements only when voluntarily provided and operationally necessary.

For serious incidents, prioritize immediate safety and emergency response, then notify designated property management, Security/Safety, Legal and insurers as required. The platform must not determine fault or liability automatically.

## 17. Cancellations, delays, no-shows and service recovery

Define policy by service type and contract, with clear guest/staff communication.

Possible exception categories:

- Guest cancellation or change.
- Property cancellation.
- Provider rejection or cancellation.
- Driver or vehicle unavailable.
- Late pickup or missed pickup.
- Passenger no-show.
- Incorrect passenger/vehicle capacity.
- Route closure or severe weather.
- Breakdown or incident.
- External flight/train schedule change.
- Service completed with dispute.

Capture the event, responsible party where established, evidence, impact, notifications, rebooking or alternative transport offered, financial treatment and closure. Do not automatically charge a guest or employee for a no-show or cancellation without an approved policy and Finance handling.

## 18. Pricing, guest folio and financial controls

Transport may be complimentary, included in a package, charged per trip, contracted, event-based or paid by a third party, but only under approved property and commercial policy.

- Revenue (0024) owns approved rate rules and pricing strategy where applicable.
- Reservations/Front Office (0022) provides guest stay and folio context.
- Finance (0023) owns financial posting, receipts, refunds, tax treatment, accounts payable and reconciliation.
- Procurement/Legal own supplier contract commitments.
- Transport operations provide trip completion and cost evidence.

Separate quote, confirmed price, completed service, accrued charge, posted transaction, payment and refund. A trip must not create duplicate folio charges if its completion event is retried. Use stable service references and idempotent handoffs in any future implementation.

Third-party payer, corporate account and split payment treatment follow Finance-approved folio and billing rules. No card-data storage, payment gateway, tax jurisdiction or payment method is selected here.

## 19. Location data, communications and privacy

A future location feature, if separately approved, must be purpose-limited, transparent and proportionate.

- No continuous driver or passenger GPS tracking by default.
- No in-cabin audio/video recording by default.
- No passenger behavior profiling.
- No use of transport data for unrelated employee performance monitoring.
- Collect location only for a defined trip/service need and for the shortest justified period.
- Clearly identify whether a location is live, delayed, manually entered or estimated.
- Restrict driver and passenger contact details to the assigned service.
- Define retention and deletion for trip, location, contact and incident records.
- Support appropriate access, correction and privacy requests.

No universal retention period or legal basis is assumed. Legal/Privacy must approve purposes, notices, lawful basis, cross-border processing and retention under the applicable jurisdiction before activation.

## 20. Communications and guest experience

The responsive Web Application may provide:

- Booking request and confirmation details.
- Pickup point and approved instructions.
- Service status based on verified events.
- Delay, cancellation and reassignment notices.
- Contact with the property or authorized transport coordinator.
- Accessibility and luggage assistance coordination.
- Post-trip feedback and complaint submission.

Notifications must distinguish confirmed facts from estimates. No messaging, maps, telephony, SMS, email, push or third-party provider is assumed; integration choices require separate approval. Guest-facing pages remain browser-based and responsive, with Arabic/English and RTL/LTR support consistent with platform decision 0040.

## 21. Roles, access and separation of duties

- **Head Office Transport/Fleet owner:** group policy, standards, portfolio reporting and provider oversight.
- **Property management:** local service approval, capacity, risk and operational accountability.
- **Transport dispatcher:** trip allocation, schedule management and exception coordination.
- **Driver:** assigned trip details and permitted trip status updates only.
- **Fleet supervisor:** vehicle readiness, shift and fleet availability oversight.
- **Maintenance:** vehicle defects, work orders and return-to-service authority.
- **HR:** employee status, shift and employment records.
- **Front Office/Guest Relations:** guest request coordination and service recovery.
- **Security/Safety:** incident and passenger safety escalation.
- **Finance:** rates/financial policy within delegated authority, posting and reconciliation.
- **Procurement/Legal:** provider due diligence and contracts.
- **IT/Security/Privacy:** access, integrations, data protection and cyber review.
- **Platform Super Admin:** platform-level administration only; no implied dispatch or transport operating authority.
- **Internal Audit:** independent review of dispatch, costs, incidents, access and exceptions.

Use property and service scopes, least privilege, effective-dated assignments, audited overrides and separation of request, approval, dispatch, trip completion verification and financial adjustment where practicable.

## 22. Reporting and operational performance

Possible measures, with documented definitions and reliable source data:

- Trips requested, confirmed, completed, cancelled and failed.
- On-time pickup/drop-off against the approved service window.
- Wait time and delay distribution.
- Vehicle utilization and unavailable time.
- Fleet readiness and overdue maintenance indicators.
- Driver duty/shift compliance exceptions.
- Shuttle occupancy and route performance.
- Cost per completed trip where cost allocation is validated.
- Provider service-level performance.
- Guest/staff complaints and service recovery.
- Safety incidents and corrective actions.
- Booking-to-dispatch and dispatch-to-completion data quality.

Do not rank drivers using raw trip counts or uncontextualized GPS data. Metrics must account for service type, route, shift, capacity, external disruption and data completeness. BI (0043) owns the KPI catalogue and executive definitions.

## 23. Outage and manual fallback

Transport must remain safe if the application, network, mapping service or provider integration is unavailable.

Define approved manual procedures for:

- Receiving and recording requests.
- Confirming provider and vehicle availability.
- Dispatching authorized drivers.
- Maintaining a minimal trip manifest.
- Recording pickup/drop-off and passenger count.
- Communicating delays and cancellations.
- Reporting incidents and safety restrictions.
- Reconciling manual events into the system after recovery.

Manual records must be access-controlled, timestamped, attributable and reconciled to prevent duplicate bookings, trips or charges. Do not store unnecessary passenger data on personal devices or informal messaging channels. No offline-write architecture or synchronization mechanism is approved by this planning decision.

## 24. Dependencies and ownership boundaries

This capability coordinates with, but does not replace:

- **0015 Asset & Maintenance Management:** vehicle asset register, work orders, inspections and maintenance history.
- **0016 Procurement & Supplier Management:** vehicle/provider procurement and supplier lifecycle.
- **0020 Guest Relations & CRM:** guest profile, preferences and complaints.
- **0021 Security & Safety Management:** incidents, emergency response and safety governance.
- **0022 Reservations & Front Office:** guest stay, room context and folio linkage.
- **0023 Finance & Accounting:** authoritative financial records, charges, refunds, supplier invoices and reconciliation.
- **0024 Revenue & Rate Management:** approved transport pricing and packages.
- **0029 IT & Communications:** supported infrastructure and communication systems.
- **0030 Transportation & Fleet Management:** enterprise source capability; this document is its pilot-property operational blueprint.
- **0035 Legal Affairs & Contract Management:** regulatory review, contracts, liability and claims.
- **0040 UX, Accessibility & Personalization:** responsive, bilingual and accessible web experience.
- **0041 Integrations & API Management:** approved provider and external data contracts.
- **0043 Business Intelligence:** KPI definitions and reporting.
- **0045 Information Security & Privacy:** data governance and access safeguards.
- **0051 Partner & Vendor Relationship Management:** provider lifecycle and performance.
- **0054 Contact Center Management:** transport enquiries and service coordination.
- **0055 Group & Corporate Booking:** group and event passenger context.
- **0059 Guest Arrival, Departure & Transfer Experience:** overall guest journey coordination.
- **0060 Parking & Valet:** property parking and guest personal vehicle custody; distinct from fleet dispatch.
- **0069 Guest Group & Tour Experience:** group itinerary and participant coordination.
- **0089 Guest Airport & Station Transfer Booking:** transfer booking and guest travel details; this document covers dispatch and trip execution.
- **HR modules 0005–0010:** employee identity, status, scheduling, attendance and payroll source records.
- **0026 Facilities & Energy and 0033 Sustainability:** energy and environmental evidence where relevant.

**Overlap resolution:** 0030 remains the enterprise Transportation & Fleet capability. This document defines pilot-property operating workflows and readiness controls. Decisions 0059 and 0089 remain guest-journey and transfer-booking sources respectively. No duplicate module, fleet ledger, reservation engine, HR record or Finance ledger is created.

## 25. Pilot readiness gates

Before activating any transport service at the pilot property:

1. Confirm which transport services are actually offered and who operates each.
2. Verify vehicle ownership/lease/provider arrangements and the permitted operating scope.
3. Review applicable transport licensing, permits, insurance and contractual obligations with qualified Legal/Compliance advisers.
4. Verify each vehicle's capacity, suitability, accessibility capability and safety status.
5. Verify driver authorization, competence, training and work/rest arrangements.
6. Approve routes, stops, pickup points, operating hours and emergency alternatives.
7. Define booking, confirmation, cancellation, no-show, delay and service recovery policies.
8. Approve dispatch authority, assignment controls, handover and trip completion evidence.
9. Define guest/staff data collection, notices, access, location policy and retention.
10. Approve pricing, folio handoff, provider invoicing and reconciliation with Finance.
11. Establish incident response, breakdown, emergency and passenger safeguarding procedures.
12. Test manual fallback, communications and reconciliation.
13. Obtain sign-off from property management, Transport/Fleet, HR, Safety, Security, Maintenance, Front Office, Finance, Legal and Privacy as applicable.

Readiness approval does not itself authorize vehicle procurement, provider appointment, transport service launch, live tracking or production integrations.

## 26. Explicit exclusions and authorization boundary

This decision does not:

- Create a public ride-hailing, taxi marketplace, passenger transport or logistics business.
- Select a transport provider, fleet vendor, booking platform, map provider, telematics supplier or communications service.
- Confirm that any particular vehicle, driver, shuttle, route or transfer service exists or is available.
- Authorize vehicle procurement, leasing, contracting, driver hiring or provider appointment.
- Authorize transport operations, passenger service launch, route changes or public-road permissions.
- Authorize continuous GPS tracking, geofencing enforcement, in-cabin audio/video recording or passenger profiling.
- Authorize autonomous dispatch or automated safety-critical driving decisions.
- Authorize vehicle control, remote immobilization, remote unlocking or telematics commands.
- Authorize payment gateway integration, card-data storage, tax rules or financial posting outside Finance approval.
- Authorize live integration with external flight/train systems, maps, provider systems or vehicle devices.
- Authorize field survey, installation, contractor access or physical changes by itself.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

Any operational activity requires its own approved scope, competent personnel, legal and safety review, change plan and explicit authorization.

## 27. Decision summary

The pilot property will govern transport through a verified service catalogue, fleet and driver eligibility records, approved routes and schedules, controlled booking and dispatch lifecycle, trip execution evidence, maintenance readiness, provider governance, passenger safety, privacy, Finance-owned financial records and resilient manual fallback.

This is a property-level operational blueprint for enterprise capability 0030, coordinated with guest journey 0059 and transfer booking 0089. It does not create a public transport marketplace or duplicate existing modules. The platform remains one responsive browser-based Web Application; no implementation or operational launch is authorized by this decision.