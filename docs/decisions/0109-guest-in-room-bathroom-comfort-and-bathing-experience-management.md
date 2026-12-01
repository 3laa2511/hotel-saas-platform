# 0109 — Guest In-Room Bathroom Comfort & Bathing Experience Management

- **Status:** Approved product decision
- **Decision area:** Guest bathroom fixtures, bathing facilities, shower experience, safe operation, and related service coordination
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group documents, prepares, inspects, maintains, and supports the guest bathing experience in bathrooms across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers the actual bathing facilities and their guest-facing operating information: showers, shower heads, mixers and controls, bathtubs where installed, screens, doors, curtains, drains, and associated bathroom fixtures.

It coordinates guest requests, room readiness, maintenance, and safety information. It does not replace maintenance, facilities, housekeeping, water-system operations, or asset-management source systems.

## 2. Scope

Depending on the actual room and property, the catalogue may include:
- Shower enclosures, shower trays, walk-in showers, and shower heads.
- Hand showers, overhead showers, hoses, brackets, and approved accessories.
- Hot/cold water mixers, thermostatic controls, and user-operated valves.
- Bathtubs, bath fillers, taps, and approved bath accessories.
- Shower screens, doors, curtains, tracks, seals, and splash guards.
- Bathroom drains, traps, floor drains, and visible drainage fixtures.
- Guest-facing operating instructions and notices.
- Approved accessibility-related bathing equipment where installed.
- Guest requests and reports about water temperature, flow, leaks, blockages, or fixture operation.
- Pre-arrival inspection checklists and room-level bathing-facility capability records.
- Maintenance requests, defects, restrictions, and return-to-service coordination.

This scope does not imply every property or room has a bathtub, thermostatic mixer, accessible bathing fixture, or any particular water-control technology.

## 3. Relationship to Existing Modules and Source of Truth

- **0015 Asset & Maintenance Management:** owns durable fixture/equipment asset records where registered, preventive maintenance, work orders, repairs, parts, and technical return-to-service clearance.
- **0026 Facilities & Energy Management:** owns building-level water and energy infrastructure, meters, utility readings, consumption, and facility-level monitoring. This module does not operate the central water plant or utility system.
- **0019 Housekeeping & Room Readiness:** owns bathroom cleaning, room setup, visual checks, housekeeping defect reporting, and room readiness.
- **0071 Guest In-Room Technology & Smart Room Management:** owns approved smart-room device capabilities and integrations. This module must not duplicate device control or assume connected bathroom equipment.
- **0107 Guest In-Room Bathroom Amenities & Toiletries:** owns guest toiletries and bathroom amenity plans; this module may reference their placement but does not own those products.
- **0104 Guest In-Room Refreshments & Welcome Amenities:** owns welcome amenities and refreshments; not bathroom fixture operations.
- **0101 Guest In-Room Climate & Environmental Comfort:** owns guest-facing room climate controls, not shower water controls.
- **0021 Security & Safety Management:** owns property-wide safety incidents, emergency procedures, and safety governance. Bathroom hazards and incidents must be routed to the appropriate safety workflow.
- **0022 Reservations & Front Office:** owns room assignment, reservation/stay lifecycle, room moves, and room availability status.
- **0020 Guest Relations & CRM:** owns canonical guest profile and guest relationship history.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal for supported service requests.
- **0065 Guest Accessibility & Special Assistance:** coordinates guest accessibility needs and assistance.
- **0023 Finance & Accounting:** owns approved guest charges, folios, payments, refunds, and accounting entries.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and SOP governance.
- **0045 Information Security & Privacy:** governs access, classification, security, audit, and retention.
- **0041 Integrations & API Management:** governs approved integration contracts and external-system boundaries.

No duplicate maintenance, utility, room-readiness, guest identity, safety, or financial source of truth is created.

## 4. Property and Room Capability Register

Each property may configure the actual bathing facilities available by room type and physical unit, including:
- Shower type and installed fixture references.
- Shower head and hand-shower availability.
- User control type and documented operating instructions.
- Bathtub presence and type, if installed.
- Shower screen, door, curtain, and enclosure configuration.
- Drain and visible fixture references needed for maintenance.
- Approved accessibility fixtures and their availability.
- Guest-facing descriptions, instructions, and restrictions.
- Inspection requirements and responsible department.
- Maintenance and safety escalation routes.
- Effective dates and configuration history.

Room-type templates are defaults only. Physical-room records must reflect actual installed equipment. Do not display or promise a bathing feature that is not confirmed for the assigned room.

## 5. Guest-Facing Bathing Information

The Web Application may present concise and accessible instructions for:
- Operating shower and bath controls.
- Identifying hot and cold controls where applicable.
- Using installed shower heads, hand showers, and bath fixtures.
- Operating shower doors, screens, or curtains.
- Understanding any property-approved water-use or safety notice.
- Reporting a leak, blockage, unstable fitting, unusual water temperature, or other fault.
- Requesting assistance.

Instructions must be property- and fixture-specific, available in supported languages, and reviewed for accuracy. Do not assume a universal control layout or provide unsafe instructions for unfamiliar equipment.

## 6. Water Temperature, Pressure, and Flow Safety

- Guest-facing controls and instructions must respect the property's approved technical and safety limits.
- Do not invent a universal safe temperature, pressure, or flow setting in this product decision.
- Any thermostatic limiter, anti-scald device, pressure regulator, or mixing valve must be specified and maintained by qualified property personnel under applicable standards.
- Guests must not be given access to engineering-only controls or central water-system settings.
- A reported dangerously hot, unexpectedly cold, unstable, or fluctuating water supply must be treated as a service and potential safety issue and escalated promptly.
- The system may record guest reports and technical inspection outcomes but does not certify water safety or automatically adjust central water systems.
- No remote temperature or pressure control is assumed.
- Any automated monitoring or control requires a separate approved technical, safety, cybersecurity, and operational design.

## 7. Pre-Arrival Inspection and Room Readiness

A configurable bathing-facility inspection may include:
- Visible cleanliness and condition of shower, bathtub, screen, door, and curtain.
- Fixture stability and visible damage.
- Shower head, hose, and hand-shower condition.
- Visible leaks and abnormal dripping.
- Drainage and standing-water observations.
- Correct operation of guest-accessible controls using approved procedures.
- Visible seal, grout, and water-ingress concerns.
- Presence and legibility of guest instructions where required.
- Accessibility fixture condition where installed.
- Any unresolved defect or room restriction.

Housekeeping (0019) owns the room-cleaning and readiness checklist. Technical testing, repair, and clearance remain with Maintenance (0015) or the appropriate Facilities team. A visual housekeeping check must not be represented as a technical certification.

## 8. Guest Requests and Fault Reporting

Guests may submit a request or report through the Guest Portal or authorized staff channels, including:
- Difficulty operating a shower or bathtub.
- Low or unusually high water flow.
- Unstable or fluctuating water temperature.
- Leaking shower head, hose, mixer, tap, or enclosure.
- Blocked drain or standing water.
- Damaged or loose fixture.
- Shower door, screen, or curtain problem.
- Request for assistance or an accessible bathing arrangement.

The workflow should capture:
- Property, room, and active stay reference.
- Report category and concise description.
- Time reported and reporting channel.
- Urgency and any immediate guest-safety concern.
- Whether the guest needs assistance or an alternative arrangement.
- Assigned department and work-order reference.
- Temporary room restriction or relocation recommendation where appropriate.
- Guest communication and closure outcome.

The platform must not promise a repair time or successful outcome before the responsible team confirms it.

## 9. Defect, Maintenance, and Return-to-Service Lifecycle

A configurable workflow may include:
1. Receive the guest report or inspection finding.
2. Classify the issue and assess immediate safety implications.
3. Apply approved temporary restrictions or guest assistance.
4. Create or link a Maintenance work order under 0015.
5. Assign qualified staff.
6. Record diagnosis, repair, parts, and work performed in the owning system.
7. Complete required technical checks.
8. Record authorized return-to-service clearance.
9. Notify Housekeeping to restore room presentation if needed.
10. Update room availability/readiness through the authoritative workflow.
11. Communicate the outcome to the guest where appropriate.

A task assignment, technician arrival, or work-order closure alone must not be treated as technical clearance unless the authorized maintenance process records that clearance.

## 10. Leaks, Drainage, and Water-Ingress Concerns

- Visible leaks, persistent dripping, blocked drains, overflow, and water escaping the intended bathing area must be reportable and traceable.
- Issues that may damage the room, adjacent rooms, electrical equipment, or building fabric require prompt escalation to Maintenance/Facilities and the applicable safety procedure.
- Where required, authorized staff may restrict the bathroom or room until inspected.
- Housekeeping may report visible issues but must not undertake unapproved plumbing or electrical repairs.
- Water ingress, mould, persistent dampness, and recurring drainage problems should be linked to the appropriate maintenance and quality records.
- Building-level supply, drainage, and utility infrastructure remain under Facilities (0026) and Maintenance (0015).
- The module does not automatically close a leak or declare a bathroom safe based on a guest notification.

## 11. Bathtubs and Special Bathing Features

Where a bathtub or special bathing feature is actually installed:
- Record its type, room location, controls, and approved guest instructions.
- Define property-specific cleaning and inspection requirements.
- Record visible defects, leaks, unstable fittings, and drainage concerns.
- Provide guest guidance only for features confirmed in the assigned room.
- Any jets, whirlpool, steam, or other specialized equipment must have a separately approved operating and maintenance procedure before being represented as available.
- Do not assume a bathtub is suitable for every guest or that it is accessible.
- Do not make medical, therapeutic, or wellness claims about bathing features.
- Specialist equipment and controls remain under the appropriate Asset & Maintenance and Facilities ownership.

## 12. Shower Screens, Doors, Curtains, and Bathroom Fixtures

- Record installed screen, door, curtain, seal, and accessory types where operationally useful.
- Include visible condition checks for cracks, loose fittings, damaged tracks, failed seals, and sharp edges.
- Route structural, glass, plumbing, and mechanical repairs to qualified maintenance staff.
- Housekeeping handles routine cleaning according to approved procedures and reports defects.
- Do not instruct guests to operate damaged or unstable fixtures.
- Replacement parts and durable equipment remain under Maintenance/Inventory procurement workflows as applicable.
- No automated door, screen, or curtain control is assumed.

## 13. Accessibility and Guest Assistance

- Record actual accessibility features at room level, not merely a room-type marketing label.
- Guest requests for bathing assistance or accessible arrangements coordinate with 0065 Guest Accessibility & Special Assistance.
- Do not infer a disability or medical condition from a request.
- Do not promise an accessible bathing arrangement unless the assigned room's actual features are verified.
- Any equipment installation, transfer aid, grab rail, shower seat, or other modification requires property approval, appropriate technical review, and documented maintenance/inspection.
- Do not provide personal-care assistance workflows beyond the property's approved staffing, safeguarding, and legal policies.
- Minimize sensitive information in operational notes.

## 14. Cleaning, Hygiene, and Guest Amenities Boundaries

- Housekeeping (0019) owns bathroom cleaning and room readiness.
- 0107 owns toiletries, bathroom consumables, and guest amenity plans.
- Laundry (0027) owns towels, bath mats, bathrobes, and reusable textile processing.
- This module may provide fixture-specific inspection steps and defect routing but must not duplicate cleaning, amenity stock, or textile custody records.
- Cleaning chemicals and methods must follow property-approved procedures and manufacturer instructions.
- The system must not assert microbiological cleanliness or water potability without valid evidence and an approved responsible process.

## 15. Room, Reservation, and Stay Lifecycle

- Bathing-facility records and tasks must link to the actual room and, where relevant, the active stay.
- Before check-in, confirmed room capability and unresolved safety/maintenance restrictions must be considered by room readiness and room assignment workflows.
- A room move requires a fresh capability check against the destination room.
- An unresolved defect must not be silently carried over as though repaired.
- A room restriction or return-to-service status is recorded by the authoritative room/maintenance workflow.
- At check-out, Housekeeping performs the approved inspection and reports new defects.
- Reservations (0022) remains authoritative for room assignment and stay status; Housekeeping (0019) remains authoritative for readiness.

## 16. Guest Charges and Finance

- Standard use of installed bathing fixtures is not a chargeable event.
- No charge may be inferred from water usage, guest reports, fixture use, or a maintenance incident.
- Any optional paid bathing service or special equipment arrangement requires a separate approved service definition, disclosed price, and required guest/payer authorization.
- Finance (0023) owns all approved folio charges, refunds, payments, and accounting.
- This module must not create ledger entries, capture payments, or alter folio balances.
- Damage or loss claims require approved evidence, property policy, dispute handling, and Finance controls; no automatic charge is permitted.

## 17. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping may complete approved visual checks, cleaning, and defect reporting.
- Maintenance roles control technical diagnosis, repair, testing, and return-to-service clearance.
- Facilities roles control building-level utility and infrastructure workflows.
- Safety roles handle incidents and escalation under 0021.
- Authorized property managers may apply approved room restrictions or service recovery actions within their delegated authority.
- Approval workflows follow 0004; no thresholds are invented here.
- Overrides, temporary restrictions, technical clearance, and exception closure require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 18. Reporting

Potential operational reports include:
- Bathing facility types and capabilities by property and room.
- Pre-arrival inspection completion and exceptions.
- Guest-reported shower, bath, drainage, and water-supply issues.
- Maintenance work orders, recurring faults, and repair times using 0015 data.
- Room restrictions and time to authorized return to service.
- Water-ingress and recurring drainage trends.
- Accessibility feature availability and fulfilment exceptions, with minimized data.
- Guest complaints and quality findings.

BI & Executive Reporting (0043) owns official KPI definitions. Water-consumption and utility-performance reports remain sourced from Facilities (0026). Do not claim water safety, hygiene certification, or engineering compliance without validated evidence.

## 19. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit capability changes, guest-facing instruction changes, defect classification, room restrictions, maintenance handoffs, technical clearances, and exception closure.
- Collect only the guest information required to resolve the request.
- Apply privacy and retention controls under 0045 and guest preference/consent requirements under 0081.
- Do not use cameras, microphones, presence sensors, or bathroom monitoring to observe guest bathing activity.
- Do not collect water-use telemetry linked to an identifiable guest unless a separately approved, necessary, proportionate, and lawful design exists.
- Preserve historical findings and correction reasons rather than silently overwriting completed records.

## 20. Integrations and Outage Handling

- Integrations with Housekeeping, Maintenance, Facilities, Reservations, Guest Portal, Accessibility, Safety, Finance, and Quality follow 0041.
- No plumbing control system, smart shower, water sensor, utility provider, or fixture vendor is selected or assumed.
- Failed integration calls must not be represented as completed repairs, technical clearance, room release, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate work orders or status transitions.
- During platform outages, staff follow approved manual safety, maintenance, and room restriction procedures, then reconcile records after recovery.
- Immediate safety procedures must not depend solely on application availability.

## 21. Explicit Exclusions

This decision does not authorize:
- Assuming all rooms have the same shower, bathtub, pressure, temperature control, or accessibility features.
- Replacing Maintenance, Facilities, Housekeeping, Asset Management, Safety, or Finance.
- Central water-system operation or engineering control.
- Remote shower temperature/pressure/flow control.
- Smart shower, sensor, telemetry, or automated fixture integration.
- Bathroom cameras, microphones, guest activity tracking, or surveillance.
- Medical, therapeutic, wellness, or water-safety claims without evidence and approval.
- Unqualified plumbing, electrical, glass, or structural repairs by housekeeping staff.
- Automatic guest charges for fixture use, water consumption, or reported damage.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Actual shower, bathtub, mixer, screen, door, curtain, and drainage configurations by room.
2. Which fixtures and operating instructions may be shown to guests.
3. Property-approved operating and safety limits and the responsible technical owner.
4. Inspection checklist, frequency, and responsible Housekeeping roles.
5. Which findings are housekeeping defects versus technical maintenance work orders.
6. Urgency classification and escalation process for hot-water hazards, leaks, overflow, and drainage issues.
7. Room restriction and authorized return-to-service rules.
8. Maintenance response and guest communication expectations.
9. Any installed accessibility bathing features and their inspection requirements.
10. Cleaning methods, chemical procedures, and manufacturer instructions.
11. Whether any special bathing equipment requires a separate approved SOP.
12. How room moves and unresolved defects affect room assignment and readiness.
13. Applicable local building, plumbing, water, electrical, glass-safety, accessibility, and consumer requirements.
14. Whether any future sensor or connected-fixture proposal is justified and separately approved.
15. Any optional paid service, its disclosure, authorization, and Finance handoff.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize plumbing or building modifications, fixture procurement, supplier selection, engineering setpoints, safety certification, connected devices, sensors, remote controls, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate engineering, maintenance, facilities, safety, accessibility, quality, privacy, legal, and financial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Bathing-facility capabilities reflect the actual fixtures installed in each room.
2. Guest-facing instructions are accurate, property-specific, accessible, and reviewed.
3. No universal temperature, pressure, or flow limits are invented by the application.
4. Maintenance (0015) owns technical work orders, repairs, and authorized return-to-service clearance.
5. Facilities (0026) owns building-level water and utility infrastructure.
6. Housekeeping (0019) owns cleaning, visual checks, and room readiness.
7. Guest reports and inspection findings are traceable to room, stay, and maintenance records.
8. Leaks, drainage failures, and potential safety hazards follow approved escalation and restriction workflows.
9. Accessibility features are verified at actual room level and do not rely on assumptions.
10. No surveillance, guest activity monitoring, or unapproved remote fixture control is introduced.
11. No automatic guest charge is created from fixture use or a maintenance report.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
