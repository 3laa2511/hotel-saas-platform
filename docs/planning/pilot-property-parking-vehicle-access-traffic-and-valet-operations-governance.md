# Pilot Property Guest & Staff Parking, Vehicle Access, Traffic Flow & Valet Operations Governance

**Status:** Approved product and operational design decision  
**Scope:** Pilot-property parking capacity, vehicle access, traffic circulation, guest/staff parking, loading zones and valet custody operations  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet and mobile  
**Implementation status:** Planning only; no physical gate control, parking enforcement, vehicle tracking, payment integration, procurement, field work or production change is authorized

## 1. Purpose

Define how the operating company plans, allocates, monitors and governs vehicle access and parking at each property, including guest and employee parking, accessible spaces, service/loading areas, traffic circulation and valet parking where offered.

The platform coordinates reservations, permits, capacity records, operational tasks, custody evidence, incidents and financial handoffs. It is not a traffic-control system, gate controller, vehicle immobilizer, public-road enforcement authority or substitute for trained valet staff and approved site safety procedures.

Property layouts and services differ. The pilot survey must establish which parking facilities and services actually exist. Do not assume every property has a garage, surface lot, controlled gate, valet service, EV charging, accessible bays or automated occupancy equipment.

## 2. Scope and core principles

Potential capabilities include:

- Guest, visitor, employee, management, contractor and service-provider parking.
- Allocated, reserved, shared, accessible, short-stay, long-stay and restricted spaces.
- Parking zones, floors, bays, circulation lanes, ramps and pedestrian paths.
- Vehicle and permit records with data minimization.
- Entry/exit event recording and manual fallback.
- Loading, unloading, taxi, transfer and emergency access areas.
- Valet intake, custody, storage, retrieval and handover.
- Parking occupancy and capacity reporting.
- Parking fees, validations, waivers and folio/Finance handoff.
- Vehicle incidents, damage claims, lost property and complaints.
- Parking equipment and maintenance coordination.

Principles:

1. Guest and pedestrian safety takes precedence over convenience and throughput.
2. Emergency vehicle access, fire routes, exits and evacuation assembly areas must remain unobstructed.
3. Capacity and availability must be based on verified operational data, not assumed from a floor plan or stale sensor.
4. Accessible parking and routes must follow verified design and applicable requirements; no compliance claim is inferred.
5. A parking reservation is not a guarantee of a specific physical bay unless explicitly confirmed by the property.
6. Vehicle custody transfers must be attributable and evidence-based.
7. Vehicle and driver data are personal data; collect only what is necessary for a defined purpose.
8. No default ANPR/license-plate recognition, facial recognition, continuous tracking or audio recording.
9. Local parking operation must continue safely during application/network outages.
10. The platform must distinguish a planned allocation, a permit, an observed vehicle, a confirmed entry/exit and a physically occupied bay.

## 3. Parking facility and zone register

Maintain a versioned register aligned with property/building plans and the physical survey.

Possible zone types:

- Guest parking.
- Employee parking.
- Accessible parking.
- VIP or reserved parking, where policy permits.
- Short-stay pickup/drop-off.
- Taxi, shuttle and transfer staging.
- Valet intake and retrieval.
- Valet vehicle storage.
- Loading/unloading and delivery bays.
- Contractor/service-provider parking.
- Motorcycle/bicycle parking, where present.
- EV charging bays, where installed and approved.
- Emergency vehicle access and fire lanes.
- No-parking, turning, pedestrian-only and restricted zones.

For each zone and space, record where applicable:

- Stable identifier, property, building/floor/level and map reference.
- Space type, dimensions/capacity and verified physical constraints.
- Intended user group, allocation policy and operating hours.
- Accessibility features and verified route connection.
- Vehicle-height/weight/size restrictions where confirmed.
- Entry/exit routes, circulation direction and pedestrian crossings.
- Signage, lighting, drainage and observed condition.
- Emergency/fire-service access constraints.
- EV charger association and charger owner, if present.
- Occupancy detection method and last verified status, if any.
- Operational owner, inspection status and evidence.

A space record does not certify structural capacity, accessibility compliance, fire access or engineering suitability. Those require competent inspection and approved documentation.

## 4. Parking inventory, capacity and allocation

The property establishes the authoritative parking inventory and operational capacity after site verification.

Support distinct concepts:

- **Physical capacity:** verified number and type of usable spaces.
- **Operational capacity:** spaces currently available for normal use after closures or restrictions.
- **Reserved capacity:** spaces committed to approved reservations or defined groups.
- **Occupied spaces:** physically confirmed occupied spaces.
- **Unavailable spaces:** closed for maintenance, safety, construction or other approved reason.
- **Unverified spaces:** status unknown or not recently checked.

Allocation rules may vary by property and period. They should be configurable and approved, not hard-coded. Consider guest priority, staff allocation, accessible-space protection, event demand, long-stay parking and service operations.

Controls:

- Do not allocate the same exclusive bay to overlapping commitments.
- Do not count a reservation as a physical occupancy confirmation.
- Do not oversell operational capacity.
- Do not use accessible spaces for general allocation merely because demand is high.
- Record the reason, owner, start/end and approval for closures or temporary reassignment.
- Distinguish a parking entitlement from a confirmed bay assignment.
- Provide a manual reconciliation process for discrepancies between records and physical conditions.

## 5. Guest parking and reservation coordination

Guest parking may be included in a stay, offered as an optional service, allocated by availability or managed under a property-specific policy.

The workflow may support:

1. Parking requirement captured during booking, pre-arrival or check-in.
2. Vehicle details collected only when necessary and with appropriate notice.
3. Entitlement and fee policy checked against the reservation or package.
4. Capacity checked for the expected period.
5. Parking request confirmed, waitlisted or declined.
6. Bay or zone assigned when operationally appropriate.
7. Arrival and parking instructions provided.
8. Entry/occupancy confirmed by an authorized method.
9. Departure, extension or early release recorded.
10. Parking charges or adjustments handed to Finance.

A guest parking request must not silently alter the room reservation, room assignment or guest identity record. Reservations (0022) remains authoritative for the stay; Revenue (0024) owns pricing policy; Finance (0023) owns financial records.

If no specific bay is guaranteed, communicate that clearly. Late arrivals, extensions, vehicle changes and full-capacity situations require a defined property procedure.

## 6. Employee, contractor and visitor parking

Employee parking entitlements are based on approved policy and effective-dated assignments, not merely on an active login.

- HR remains authoritative for employment and organizational status.
- Department managers request business need and expected schedule.
- Property management or the delegated parking authority approves allocation.
- Temporary assignments have explicit scope and expiry.
- Contractors and suppliers are linked to an active contract, work order, host or approved visit where relevant.
- Visitor parking requires host, purpose and expected duration.
- Reserved accessible spaces and emergency access are not repurposed for convenience.
- Revocation or change of entitlement is reviewed after role change, termination, contract end or policy change.

Collect only the vehicle and identity information required for parking operations. Do not create a general vehicle movement history for HR or performance monitoring.

## 7. Vehicle and permit records

A vehicle record should be purpose-limited and distinct from a person, guest, employee, reservation and parking permit.

Possible fields, only where needed:

- Vehicle category and descriptive type.
- Registration identifier/plate number where necessary for operational identification.
- Country/region of registration if relevant.
- Make/model or colour only where needed to distinguish vehicles.
- Permit or entitlement reference.
- Associated guest, employee, contractor or visit reference.
- Validity period, permitted zone and usage conditions.
- Special size/accessibility requirements voluntarily supplied and operationally necessary.
- Status: requested, approved, active, suspended, expired, revoked or unknown.

Controls:

- Do not collect vehicle ownership documents by default.
- Do not assume the driver is the registered vehicle owner.
- Avoid collecting driver licence or national identity images unless a separately approved legal necessity exists.
- Limit access to vehicle identifiers and movement records.
- Establish correction, deletion and retention procedures.
- Do not infer a person's identity, residence, wealth, behavior or relationships from a vehicle.

## 8. Vehicle entry and exit operations

The platform may coordinate entry/exit logs using manual confirmation or a future approved read-only integration.

Distinguish:

- Permit valid for the period.
- Vehicle expected.
- Arrival observed.
- Entry confirmed by an authorized operator or approved source.
- Parking location assigned.
- Departure observed.
- Exit confirmed.
- Record unresolved or uncertain.

For each event, retain source, timestamp, operator/device reference, location and confidence/status. A gate event does not by itself prove which person was driving or that the vehicle parked in an assigned bay.

Controls:

- Gate operation and physical barrier control remain with approved local equipment and operators.
- No remote barrier opening/closing or vehicle immobilization is authorized.
- Manual procedures must preserve safe traffic flow and emergency access.
- Tailgating, denied entry, lost permit and vehicle/plate mismatch are handled by trained staff.
- Do not hold vehicles in a way that blocks public roads, emergency routes or pedestrian paths.
- Any future integration must be read-only by default and independently reviewed for safety, privacy and cybersecurity.

## 9. Traffic circulation, pedestrian safety and loading zones

The physical survey and qualified review should document:

- Vehicle entry and exit routes.
- One-way/two-way circulation and turning areas.
- Ramps, gradients, headroom and visibility constraints.
- Pedestrian routes, crossings and separation from vehicle movement.
- Drop-off and pickup areas.
- Taxi, shuttle and transfer staging.
- Loading docks, delivery bays and service routes.
- Emergency vehicle routes, fire lanes and assembly areas.
- Signage, speed-control measures and lighting.
- Temporary traffic arrangements during events, construction or maintenance.

The application may publish approved maps and operational instructions, assign staff posts and record hazards. It must not remotely operate traffic lights, bollards, barriers, elevators or other physical equipment under this decision.

Traffic plans and restrictions require property-specific review by competent personnel and any relevant authority. Never assume a hotel parking circulation plan authorizes changes to public roads.

## 10. Accessible parking and inclusive arrival

Accessible parking and the route from parking to the property entrance must be verified as a connected journey.

Record, where applicable:

- Designated accessible spaces and verified dimensions/features.
- Step-free routes, ramps, lifts and entrance connections.
- Accessible pickup/drop-off arrangements.
- Signage and obstruction checks.
- Temporary closures and alternative arrangements.
- Guest assistance requests, shared only with staff who need the information.

Do not ask guests to disclose diagnoses. Record functional assistance requirements only when voluntarily provided and necessary to deliver the requested service. Accessible spaces and routes must not be reassigned without an approved, lawful and safe process.

## 11. Valet parking service lifecycle

Where valet is offered, it is a controlled vehicle-custody service. The platform should support the full lifecycle:

1. **Arrival and request:** identify the service request, vehicle and guest/stay reference where needed.
2. **Terms and fee disclosure:** communicate service scope, charges, operating hours and relevant limitations before acceptance.
3. **Intake inspection:** record visible pre-existing damage and vehicle condition using a standardized checklist.
4. **Belongings and special instructions:** avoid inventorying personal contents; record only specific items or instructions necessary for custody and explicitly acknowledged.
5. **Key custody:** issue a unique custody reference and record who received and holds the key.
6. **Vehicle movement:** assign an authorized valet operator and approved parking destination.
7. **Secure storage:** record the storage zone/bay and any movement or handover.
8. **Retrieval request:** validate the requester and custody reference under approved procedure.
9. **Vehicle preparation:** retrieve the correct vehicle and record readiness.
10. **Handover inspection:** record condition observations and any new discrepancy.
11. **Guest handover:** confirm the receiving person and time under the approved identity/authorization process.
12. **Closure:** reconcile keys, vehicle, service charges, incident reports and outstanding exceptions.

Every custody transfer must identify releasing and receiving personnel, timestamp, vehicle reference, key reference and destination/status. A service is not complete merely because a retrieval request was marked fulfilled.

## 12. Valet safety, staffing and operating controls

- Only trained and authorized personnel may drive guest vehicles.
- Verify the required driving authorization and insurance/contract arrangements through the property's approved process; the platform does not certify legal driving eligibility.
- Establish speed, route, key handling, parking and prohibited-use procedures.
- Prohibit personal use, unauthorized passengers and unapproved vehicle movement.
- Define shift handover for vehicles and keys still in custody.
- Ensure secure, access-controlled key storage.
- Use a clear process for lost keys, vehicle not found, wrong vehicle retrieval, damage, accident, breakdown or suspected theft.
- Do not leave keys in vehicles or unsecured public locations.
- Avoid recording unnecessary cabin contents or personal belongings.
- Set workload and retrieval queue practices that do not encourage unsafe driving.
- Use approved staffing and supervision appropriate to actual service demand.

The application must not dispatch an unqualified driver or treat a digital assignment as proof that the person is competent and authorized.

## 13. Vehicle condition, damage and incident handling

At valet intake and handover, use a consistent, factual condition record. Where images are used, capture only the vehicle exterior/necessary condition evidence, avoid people and private contents, and apply access and retention restrictions.

Incident types may include:

- Pre-existing or newly observed damage.
- Collision or property damage.
- Vehicle/key loss or misidentification.
- Unauthorized movement or access.
- Vehicle not located or retrieval delay.
- Theft allegation or suspicious activity.
- Fire, flood, weather or environmental exposure.
- Parking obstruction, unsafe maneuver or pedestrian incident.
- Charging equipment or vehicle-related incident where applicable.

Records should separate observation, allegation, confirmed fact, assessment and liability determination. Include incident time/location, involved personnel, vehicle/custody references, witness/evidence records, immediate safety actions, notifications, insurer/legal handoff where appropriate, investigation and corrective action.

Do not admit liability, determine fault, promise compensation or alter evidence through an automated workflow. Escalate serious incidents under the approved safety/security and legal procedures.

## 14. Parking fees, validations and financial handoff

Parking pricing and eligibility are property-configured and must not be hard-coded.

Possible fee models include complimentary stay entitlement, per-use, hourly, daily, event-based, validated parking, subscription or contracted allocation, only where approved.

The platform may calculate or display a proposed charge from an approved rate rule, but Finance remains authoritative for financial posting, receipts, refunds, tax treatment and reconciliation.

Controls:

- Clearly disclose fees and conditions before service acceptance.
- Distinguish a quoted fee, accrued service charge, posted charge, payment and refund.
- Support authorized validation, waiver, discount and correction with reason and audit.
- Prevent duplicate posting through stable service references and idempotent handoff.
- Route guest-stay charges to the guest folio through Reservations/Finance contracts.
- Support third-party payer or company billing only through approved Finance arrangements.
- Do not collect or store payment-card credentials in the parking module.
- No payment gateway, tax jurisdiction or payment method is selected by this decision.

For valet, parking or retrieval service disputes, retain the operational evidence and refer financial resolution to Finance and the approved guest service process.

## 15. Occupancy, sensors and operational reporting

Occupancy may be established by authorized staff, reconciled counts, ticket/gate events or approved sensors. The method and freshness must be visible.

- Sensor readings are not automatically ground truth.
- Unknown, stale, conflicting and failed readings must remain distinguishable.
- Do not claim real-time availability without an approved and sufficiently fresh source.
- Reconcile manual counts and system events.
- Report physical, operational, reserved, occupied and unavailable capacity separately.
- Track average and peak utilization only where source data is sufficiently complete.
- Avoid collecting persistent movement trails for individual guests or employees.

Dashboards may show capacity by zone, occupancy status, reservations, waitlists, closures, entry/exit exceptions, valet queue, vehicles in custody and unresolved incidents.

## 16. EV charging and special vehicle facilities

If EV charging exists, register chargers and bays under the appropriate asset and facilities ownership.

- Record charger identity, location, connector/capability and operational status as verified.
- Coordinate maintenance and energy metering with Facilities & Energy (0026) and Asset/Maintenance (0015).
- Define access, user eligibility, charging fee and safety procedures separately.
- Do not assume a charger is operational from its listing.
- Do not remotely energize, de-energize or control charging equipment under this decision.
- Fuel, LPG, hydrogen or other special vehicle storage/refueling arrangements require separate specialist safety review; none is assumed.

## 17. Privacy, retention and access governance

Vehicle registrations, entry/exit events, valet custody and incident records may identify individuals. Establish purpose limitation, transparency, lawful basis, data minimization, role-based access, retention and secure disposal under applicable jurisdiction.

Separate retention policies should be considered for:

- Parking requests and permits.
- Vehicle identifiers and guest/employee associations.
- Entry/exit events.
- Occupancy/sensor records.
- Valet intake/handover condition images.
- Key custody and staff handover.
- Parking charges and financial evidence.
- Incidents, claims and legal holds.

No universal retention duration is assumed. Each period requires documented purpose, legal/privacy review, operational need and approval. Do not enable ANPR, facial recognition, audio recording, continuous GPS tracking or cross-property movement profiling by default.

## 18. Roles, permissions and separation of duties

- **Property management:** accountable for parking policy, capacity, service scope and operational risk acceptance within delegated authority.
- **Parking/Valet supervisor:** owns daily allocation, staffing, vehicle custody and shift handover.
- **Security:** supports controlled access, incidents, key security and emergency route protection.
- **Front Office/Guest Relations:** coordinates guest requests, arrival information and service recovery.
- **HR:** authoritative employee status and organizational assignment; does not automatically grant parking.
- **Department/zone owner:** requests and validates operational allocation.
- **Facilities/Maintenance:** owns physical parking assets, equipment maintenance and defects.
- **Safety:** reviews traffic/pedestrian hazards, emergency access and relevant safety controls.
- **Finance:** owns pricing approval where delegated, financial posting, payment, refund and reconciliation.
- **IT/Security:** reviews any future integration, privacy and cyber boundaries.
- **Platform Super Admin:** platform administration only; no implied physical gate, vehicle or key authority.
- **Internal Audit/Compliance:** independently reviews allocations, exceptions, custody, charges and evidence.

Separate request, approval, allocation, vehicle custody, financial adjustment and audit roles where practicable. High-risk exceptions and waivers must be attributable and time-limited.

## 19. Dependencies and ownership boundaries

This capability coordinates with, but does not replace:

- **0015 Asset & Maintenance Management:** parking infrastructure, gates, barriers, chargers and equipment asset records/work orders.
- **0019 Housekeeping & Room Readiness:** housekeeping/service access coordination where relevant.
- **0020 Guest Relations & CRM:** guest identity, requests and complaints.
- **0021 Security & Safety Management:** security incidents, access policy and safety response.
- **0022 Reservations & Front Office:** stay and guest folio context; no duplicate reservation or guest ledger.
- **0023 Finance & Accounting:** authoritative charges, receipts, refunds and accounting.
- **0024 Revenue & Rate Management:** approved parking/valet rate rules where applicable.
- **0026 Facilities & Energy Management:** facility zones, utilities, energy and EV charging dependencies.
- **0029 IT & Communications Management:** networks and supported infrastructure.
- **0030 Transportation & Fleet Management:** company-owned/leased/contracted fleet and guest transfer operations; guest valet vehicles are not fleet assets.
- **0041 Integrations & API Management:** approved future integration contracts.
- **0045 Information Security & Privacy Management:** personal data and security governance.
- **0060 Parking & Valet Management:** existing guest-facing parking/valet domain; this decision defines pilot-property operational governance and must be reconciled with 0060 rather than creating a duplicate module.
- **0066 Guest Property Experience & In-Stay Services:** guest discovery/request experience.
- **0079 Guest Identity, Profiles & Party Management:** canonical guest identity.
- **0089 Guest Airport & Station Transfer Booking Management:** transfer booking and handoff; not parking allocation.

**Overlap resolution:** Decision 0060 already establishes the enterprise guest-facing Parking & Valet capability. This pilot design is its operational implementation blueprint for property-level capacity, traffic, custody and control. It does not create a second independent parking product or duplicate guest-facing booking, pricing or financial ownership.

## 20. Pilot readiness gates

Before activating the parking or valet workflow at the pilot property:

1. Survey and verify all parking zones, physical spaces, routes, signs, barriers and access points.
2. Confirm actual physical and operational capacity and any size/height/weight restrictions.
3. Map pedestrian paths, accessible routes, emergency lanes, fire-service access and assembly areas.
4. Approve allocation rules for guests, staff, visitors, contractors and events.
5. Define whether guest parking is included, optional, reserved or subject to availability.
6. If valet exists, approve service terms, staff competency, insurance/contract arrangements and custody procedures.
7. Establish key custody, vehicle inspection, handover and incident evidence standards.
8. Confirm fee, validation, waiver and folio/Finance handoff rules.
9. Review personal-data collection, notices, access and retention with Legal/Privacy.
10. Validate manual fallback for gate, network, application and sensor outages.
11. Resolve critical safety hazards and formally manage remaining exceptions.
12. Obtain property management, Security, Safety, Facilities, Front Office and Finance acceptance as applicable.

Readiness approval does not itself authorize procurement, installation, live integration, physical enforcement or valet service launch.

## 21. Explicit exclusions and authorization boundary

This decision does not:

- Select or procure parking hardware, barriers, ticketing systems, sensors, cameras, ANPR, EV chargers or valet technology.
- Assert that the pilot property has a specific number of spaces or any particular parking service.
- Approve public-road traffic changes, traffic enforcement or vehicle immobilization.
- Authorize automatic number-plate recognition, facial recognition, audio recording, continuous GPS tracking or individual movement profiling.
- Authorize remote barrier/gate control, traffic signal control, vehicle immobilization or charger control.
- Authorize vehicle custody, valet operations, driving or key issuance at the property without separate operational approval.
- Authorize payment gateway integration, card-data storage, tax rules or financial posting outside Finance approval.
- Authorize live integration with access control, CCTV, sensors or OT systems.
- Authorize field survey, procurement, installation, contractor appointment or property access by itself.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

Any operational activity requires its own approved scope, competent personnel, safety/privacy review, change plan and explicit authorization.

## 22. Decision summary

The pilot property will govern parking through a verified space and zone register, transparent capacity and allocation rules, guest/staff/visitor permit workflows, safe traffic and pedestrian circulation, controlled valet custody where offered, evidence-based incident handling, Finance-owned financial records, privacy safeguards and resilient manual fallback.

The platform coordinates records and workflows only. Physical gate operation, traffic control, vehicle driving, key custody and safety-critical infrastructure remain under approved local procedures and authorized personnel. This design is reconciled with existing decision 0060 and does not create a duplicate parking module.