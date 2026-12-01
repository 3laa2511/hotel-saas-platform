# 0113 — Guest In-Room Bathroom Mirrors & Personal Grooming Fixtures Management

- **Status:** Approved product decision
- **Decision area:** Bathroom mirrors, mirror lighting, and installed personal grooming fixtures
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group records, prepares, inspects, maintains, and supports bathroom mirrors and installed personal grooming fixtures across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers ordinary mirrors, magnifying mirrors, illuminated mirrors, mirror-mounted accessories, and approved grooming-related fixtures installed in the bathroom. It coordinates verified room capabilities, housekeeping presentation, guest requests, defect reporting, and maintenance handoffs.

It does not replace general lighting, electrical asset management, housekeeping, maintenance, bathroom amenities, or guest accessibility source systems.

## 2. Scope

Depending on the actual room and property, the capability may include:
- Fixed bathroom mirrors and mirrored panels.
- Vanity mirrors and mirrors integrated into cabinets.
- Magnifying mirrors, including wall-mounted or movable-arm types.
- Illuminated mirrors and mirrors with integrated lighting.
- Mirror demisters or heated mirror features where installed and approved.
- Mirror-mounted shelves, accessory holders, and grooming-item supports.
- Designated mounting points or holders for approved grooming tools.
- Guest-facing operating instructions for installed mirror features.
- Cleaning and visual inspection requirements.
- Defect reporting for cracks, chips, unstable mounts, loose arms, damaged edges, lighting faults, and electrical concerns.
- Guest requests for explanation, assistance, or an approved alternative.

This scope does not imply that every room has a magnifying or illuminated mirror, that grooming appliances are supplied, or that any mirror has a particular electrical or safety rating unless verified.

## 3. Relationship to Existing Modules and Source of Truth

- **0102 Guest In-Room Lighting & Window Controls:** owns room lighting circuits, lighting groups, scenes, and supported controls. Integrated mirror lighting may be cross-referenced but must not create a second lighting-control source.
- **0105 Guest In-Room Kitchenette & Cooking Facilities:** unrelated to bathroom grooming appliances; no kitchen appliance catalogue is duplicated here.
- **0107 Guest In-Room Bathroom Amenities & Toiletries:** owns toiletries and amenity provision. This module does not manage consumable grooming products.
- **0110 Guest In-Room Bathroom Accessibility & Safety Features:** owns verified accessibility and safety features. Mirror height, reach, positioning, and safe access may be referenced without duplicating its records.
- **0111 Guest In-Room Bathroom Privacy & Personal Hygiene Facilities:** owns bathroom privacy and personal hygiene fixtures; grooming mirrors remain distinct unless a combined fixture requires linked records.
- **0112 Guest In-Room Bathroom Storage & Organization:** owns bathroom cabinets, drawers, shelves, and personal-item storage. Mirror cabinets may link to both modules while each retains its own responsibility.
- **0015 Asset & Maintenance Management:** owns durable equipment/asset records where applicable, preventive maintenance, work orders, electrical or mechanical repairs, and technical clearance.
- **0019 Housekeeping & Room Readiness:** owns mirror cleaning, room presentation, visual checks, defect reporting, and readiness.
- **0017 Inventory & Warehouse Management:** owns stock balances and movements for replacement parts and separately stocked supplies.
- **0029 IT & Communications Management:** owns approved IT/network infrastructure and support; no networked mirror or connected grooming device is assumed.
- **0026 Facilities & Energy Management:** owns building-level electrical infrastructure and energy systems where relevant.
- **0065 Guest Accessibility & Special Assistance:** coordinates guest accessibility requirements and assistance.
- **0022 Reservations & Front Office:** owns room assignment, room moves, stay lifecycle, and room availability.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal for supported requests.
- **0023 Finance & Accounting:** owns approved guest charges, folios, payments, refunds, and accounting entries.
- **0045 Information Security & Privacy:** governs data classification, access, security, audit, and retention.

No duplicate asset, lighting-control, electrical, stock, housekeeping, maintenance, or financial source of truth is created.

## 4. Property and Room Mirror Capability Register

Each property may document actual mirror and grooming fixtures for each physical bathroom, including:
- Fixture category and stable reference.
- Actual room location and mounting arrangement.
- Fixed, movable, folding, or extendable status.
- Mirror dimensions and useful viewing area where operationally relevant.
- Magnification level only where verified and useful to guest instructions.
- Integrated lighting presence and supported controls.
- Demister or heated feature presence where verified.
- Power source and electrical classification only as documented by qualified personnel.
- Manufacturer/model references where useful for maintenance.
- Approved guest-facing operating instructions.
- Cleaning and inspection procedure.
- Maintenance or asset reference.
- Current condition, defect, and temporary restriction status.
- Verification date, responsible role, and configuration history.

Room-type templates may be used as defaults only. Physical-room records must reflect the actual installed fixture. Do not promise features that have not been verified.

## 5. Mirror Types and Guest Use

The property may classify:
- Standard fixed mirrors.
- Vanity mirrors.
- Magnifying mirrors.
- Adjustable-arm mirrors.
- Folding or extendable mirrors.
- Mirrored cabinet doors.
- Illuminated mirrors.
- Mirrors with approved demister or heating features.

For each installed type, maintain only the details needed for room preparation, guest guidance, inspection, and maintenance. Guest instructions must match the actual fixture and avoid unsupported claims about magnification, lighting, anti-fog performance, or durability.

## 6. Mirror Lighting and Electrical Features

Where mirror lighting or electrical features are installed:
- Record the verified feature and its approved guest-accessible controls.
- Integrated mirror lighting must coordinate with the authoritative lighting configuration under 0102.
- Do not duplicate lighting circuits, scenes, or control state in this module.
- Report flickering, exposed wiring, overheating, unusual odor, damaged switches, moisture ingress, or electrical trips immediately through approved maintenance and safety procedures.
- Guests and housekeeping staff must not open electrical enclosures or perform repairs.
- Electrical diagnosis and repair require qualified authorized personnel.
- Do not invent voltage, ingress-protection, isolation, or electrical safety ratings.
- Do not assume dimming, color-temperature adjustment, touch controls, motion sensors, or network connectivity unless verified.
- A potentially unsafe electrical fixture must be restricted from use under approved property procedures until authorized clearance.

## 7. Demister and Heated Mirror Features

Where a demister or heated mirror feature is installed:
- Record its presence and verified guest-accessible operation.
- Provide only approved instructions and manufacturer-supported limitations.
- Report failure, unusual heat, visible damage, or suspected moisture ingress.
- Technical inspection and repair belong to qualified Maintenance/Facilities personnel.
- Do not promise a particular clearing time or temperature without validated product information.
- Do not infer guest bathroom occupancy or behavior from demister operation.
- No remote operation, smart scheduling, or connected control is assumed.

## 8. Grooming Accessory Supports and Electrical Outlets

The property may document installed supports and designated locations for grooming items, including:
- Hairdryer holders where supplied.
- Shaver or grooming accessory holders.
- Approved shelves or supports near the vanity.
- Dedicated electrical outlets intended for grooming appliances.
- Manufacturer-provided accessory mounts.

Controls:
- The presence of a holder does not imply that an appliance is supplied.
- The presence of an outlet does not imply that every appliance is compatible.
- Outlet location, permitted use, and electrical suitability must follow verified property and manufacturer guidance.
- Do not invent outlet ratings, voltage compatibility, or permitted appliance types.
- Loose, cracked, overheated, wet, or damaged outlets must be reported immediately.
- Housekeeping may perform visual checks but must not open outlets, test wiring, or repair electrical fixtures.
- Do not store guest appliances, chargers, or personal grooming products in system records.
- No appliance usage tracking or smart power monitoring is assumed.

## 9. Cleaning, Handling, and Room Presentation

- Housekeeping (0019) owns routine mirror cleaning, room presentation, and visual inspection.
- Cleaning products and methods must follow approved property procedures and manufacturer instructions.
- Do not use abrasive methods or chemicals unless approved for the actual mirror, coating, frame, and finish.
- Inspect for visible cracks, chips, loose mounts, damaged edges, corrosion, unstable arms, and residue that affects safe use.
- A cracked, unstable, or potentially hazardous mirror must be restricted and escalated under approved procedures.
- Staff must not attempt to remove, remount, or repair fixed mirrors without authorization.
- Cleaning completion is not proof of structural or electrical safety.
- Do not claim clinical disinfection or specialized coating protection without validated evidence.

## 10. Safety, Accessibility, and Ergonomics

Mirror and grooming fixture placement must:
- Avoid sharp or exposed edges and unstable mounting.
- Avoid obstructing movement, door swings, accessible routes, or emergency access.
- Avoid blocking grab bars, emergency pull cords, or other verified safety features.
- Provide usable access consistent with the room's documented design and approved accessibility information.
- Keep electrical equipment and outlets subject to qualified installation and applicable safety requirements.
- Avoid unsupported claims that a room is accessible solely because a mirror is adjustable or positioned at a particular height.

Verified accessibility features remain under 0110 and guest assistance under 0065. Any relocation, new mounting, structural modification, or electrical change requires appropriate qualified review and approval.

## 11. Guest Requests and Defect Reporting

Guests may request or report:
- A missing or damaged mirror.
- A loose, unstable, or difficult-to-position magnifying mirror.
- A mirror light or demister that does not work.
- A cracked mirror or sharp edge.
- A missing or damaged grooming-item holder.
- An outlet or electrical fixture that appears unsafe.
- Clarification about how to use an installed feature.
- An approved alternative arrangement where available.

Requests may arrive through the Guest Portal or authorized staff channels. Capture only minimum operational information:
- Property, room, and active stay reference.
- Request or defect category.
- Time and reporting channel.
- Any immediate safety or accessibility concern.
- Assigned department and work-order reference.
- Temporary restriction or alternative arrangement, if applicable.
- Completion and guest communication outcome.

Do not promise an appliance, replacement, repair, or alternative before the responsible team confirms availability and feasibility.

## 12. Defect, Maintenance, and Return-to-Service Lifecycle

A configurable workflow may include:
1. Receive a guest report or inspection finding.
2. Classify the defect and identify any immediate safety or electrical concern.
3. Apply approved temporary restrictions where needed.
4. Create or link the authoritative Maintenance work order under 0015.
5. Assign qualified personnel for structural, mechanical, or electrical work as appropriate.
6. Record diagnosis, repair, replacement parts, and work performed in the owning system.
7. Complete required mounting, stability, and electrical checks.
8. Record authorized technical clearance.
9. Notify Housekeeping to clean and restore room presentation if needed.
10. Update room readiness through the authoritative workflow.
11. Communicate the confirmed outcome to the guest where appropriate.

A task assignment or notification is not proof that a mirror or electrical feature has been repaired or is safe to use.

## 13. Housekeeping and Room Lifecycle

- Before check-in, Housekeeping verifies mirror cleanliness, visible condition, and approved room presentation.
- A room move triggers a capability check for the destination bathroom if a guest request depends on a particular mirror or grooming fixture.
- Missing, damaged, or restricted features must not be represented as available.
- At check-out, Housekeeping performs the approved inspection and reports new damage without routinely recording guest personal belongings.
- Room readiness and stay status remain separate.
- Reservations (0022) owns room assignment and stay lifecycle; Housekeeping (0019) owns readiness; Maintenance (0015) owns technical clearance.

## 14. Charges and Finance

- Normal use of installed mirrors, mirror lighting, demisters, holders, and designated grooming outlets is part of the room's approved facilities and is not a chargeable event.
- No charge may be inferred from use of a mirror or grooming fixture.
- Any separately offered paid grooming service or appliance rental requires a distinct approved service definition, disclosed price, and required guest/payer authorization.
- Damage or loss claims require approved evidence, property policy, dispute handling, and Finance controls; no automatic charge is permitted.
- Finance (0023) owns all approved charges, folio changes, refunds, and accounting.
- This module must not create ledger entries, capture payments, or alter folio balances.

## 15. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping performs approved cleaning, room setup, visual checks, and defect reporting.
- Maintenance roles control technical diagnosis, mechanical repairs, mounting, stability checks, and return-to-service clearance.
- Qualified electrical personnel control electrical inspection, repair, testing, and clearance.
- Facilities roles control building-level electrical infrastructure where relevant.
- Accessibility roles coordinate guest requirements through 0065.
- Authorized property managers may apply room restrictions or approve service recovery within delegated authority.
- Approval workflows follow 0004; no monetary or technical thresholds are invented here.
- Overrides, restrictions, technical clearances, and exception closure require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 16. Reporting

Potential operational reports include:
- Verified mirror and grooming fixture capabilities by property and physical room.
- Room inspection completion and exceptions.
- Mirror, mount, lighting, demister, holder, and outlet defects by category.
- Maintenance work orders and recurring fault trends using 0015 data.
- Temporary restrictions and time to authorized return to service.
- Housekeeping cleaning and room-presentation exceptions.
- Guest requests and fulfilment outcomes using minimized data.
- Accessibility-related room mismatches routed through 0065.

BI & Executive Reporting (0043) owns official KPI definitions. Reports must not be used to infer guest grooming habits or monitor personal behavior.

## 17. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit room capability changes, inspections, defect reports, restrictions, maintenance handoffs, technical clearances, and exception closure.
- Apply data minimization, classification, retention, and access controls under 0045 and guest privacy rules under 0081.
- Do not photograph or catalogue guest personal grooming products or belongings as part of routine mirror or fixture inspections.
- Do not use mirrors, outlets, lights, or connected devices to monitor guest presence or behavior.
- Do not introduce cameras, microphones, facial recognition, or hidden sensors through this capability.
- Do not collect usage histories from grooming fixtures.
- Do not expose one guest's requests or information to another guest.
- Preserve historical records and correction reasons rather than silently overwriting completed tasks.

## 18. Integrations and Outage Handling

- Integrations with Housekeeping, Maintenance, Facilities, Lighting Controls, Inventory, Reservations, Guest Portal, Accessibility, CRM, and Finance follow 0041.
- No mirror vendor, smart mirror platform, connected grooming appliance, or external provider is selected or assumed.
- Any proposed connected feature requires separate technical, security, privacy, accessibility, and operational review.
- Failed integration calls must not be represented as completed cleaning, repair, technical clearance, room release, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate work orders or status transitions.
- During platform outages, staff follow approved manual inspection, electrical safety, room-entry, and maintenance procedures, then reconcile records after recovery.
- Basic mirror use and emergency safety procedures must not depend solely on the Web Application or network availability.

## 19. Explicit Exclusions

This decision does not authorize:
- Assuming every room has magnifying mirrors, illuminated mirrors, demisters, or grooming outlets.
- Supplying or renting grooming appliances as a default room feature.
- Replacing the lighting control source under 0102.
- Electrical installation, outlet modification, mirror mounting, structural work, or unqualified repair.
- Smart mirrors, guest profiling, usage tracking, cameras, microphones, or hidden sensors.
- Collecting information about guest grooming habits or personal products.
- Automatic guest charges for normal fixture use or unverified damage.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 20. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which actual rooms have standard mirrors, magnifying mirrors, illuminated mirrors, mirrored cabinets, and demisters.
2. Which grooming accessory supports and designated outlets are installed.
3. The manufacturer/model and verified guest-accessible features where operationally necessary.
4. The approved cleaning methods for mirror glass, coatings, frames, and finishes.
5. The visual inspection procedure for cracks, chips, mounts, edges, and adjustable arms.
6. The maintenance categories, urgency, and qualified roles for mechanical and electrical defects.
7. Electrical safety requirements and inspection evidence for any grooming outlet or illuminated mirror.
8. How integrated mirror lighting is represented under the authoritative 0102 lighting configuration.
9. How room capability is checked when a guest requests a specific mirror or feature.
10. How accessible mirror features are verified and coordinated through 0110 and 0065.
11. Which replacement parts are managed through Inventory and which fixtures are maintained as assets.
12. Any applicable local electrical, building, accessibility, fire, and workplace safety requirements.
13. Whether any connected mirror or grooming integration is genuinely needed and separately approved.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize construction, drilling, mirror installation, procurement, supplier selection, electrical work, outlet changes, smart-device deployment, guest monitoring, appliance rental, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate qualified engineering, maintenance, electrical, safety, privacy, legal, accessibility, quality, and financial review as applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Mirror and grooming fixture records reflect actual equipment in each physical bathroom.
2. Room-type templates never override verified physical-room facts.
3. Integrated mirror lighting remains coordinated with the authoritative lighting configuration under 0102.
4. Housekeeping (0019) owns cleaning, room presentation, visual inspection, and readiness.
5. Maintenance (0015) owns technical work orders, repairs, and return-to-service clearance.
6. Electrical work is performed and cleared only by qualified authorized personnel.
7. Accessibility and safety features remain coordinated through 0110 and 0065.
8. No guest grooming products, habits, or fixture usage histories are collected.
9. No cameras, microphones, hidden sensors, or guest monitoring are introduced.
10. No automatic guest charge is created from normal fixture use.
11. All user-facing workflows remain within the single responsive Web Application.
12. No implementation or production activity occurs without separate approval.
