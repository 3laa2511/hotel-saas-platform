# 0112 — Guest In-Room Bathroom Storage & Organization Management

- **Status:** Approved product decision
- **Decision area:** Bathroom storage fixtures, personal-item organization, and related room-readiness coordination
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group records, prepares, inspects, maintains, and supports bathroom storage and organization facilities across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers installed bathroom cabinets, drawers, shelves, vanity storage, mirrored cabinets, towel storage fixtures, and designated places for guest personal belongings. It coordinates verified room capabilities, housekeeping setup, guest requests, defect reporting, and maintenance handoffs.

It does not create a duplicate inventory, housekeeping, laundry, maintenance, accessibility, or guest-property custody system.

## 2. Scope

Depending on the actual room and property, the capability may include:
- Bathroom vanity cabinets and cupboards.
- Drawers and drawer organizers supplied as room fixtures.
- Fixed or approved wall-mounted shelves.
- Mirrored cabinets and medicine-cabinet-style storage, where installed.
- Under-sink storage units and doors.
- Towel shelves, racks, and designated towel storage locations.
- Hooks, rails, and holders intended for personal items.
- Designated counter or shelf space for guest toiletries and personal belongings.
- Storage fixture dimensions, usable capacity, location, and access constraints where operationally useful.
- Guest-facing descriptions and instructions for unusual or restricted fixtures.
- Housekeeping setup and visual inspection.
- Guest requests concerning missing, damaged, inaccessible, or insufficient storage.
- Defect reporting for loose shelves, damaged hinges, jammed drawers, broken handles, sharp edges, or unstable fixtures.

This scope does not imply that every room has the same storage facilities or that any cabinet is suitable for medication, valuables, hazardous substances, or regulated items.

## 3. Relationship to Existing Modules and Source of Truth

- **0107 Guest In-Room Bathroom Amenities & Toiletries:** owns toiletries and amenity provision. This module may record where amenities are presented but does not manage their consumable stock.
- **0111 Guest In-Room Bathroom Privacy & Personal Hygiene Facilities:** owns bathroom privacy fixtures and personal hygiene facilities. Hooks or holders may be cross-referenced where they serve hygiene fixtures, without duplicating their source records.
- **0108 Guest In-Room Sleep Comfort & Bedding Preferences:** owns bedding and sleep-comfort preferences; this module does not manage bedroom wardrobes or general bedroom storage.
- **0027 Laundry & Linen Management:** owns towel and textile inventory, processing, clean/soiled states, and linen circulation. Bathroom storage locations do not become a second linen ledger.
- **0019 Housekeeping & Room Readiness:** owns room setup, cleaning, placement of approved items, visual inspections, and readiness.
- **0015 Asset & Maintenance Management:** owns durable asset records where applicable, preventive maintenance, work orders, repairs, and technical clearance.
- **0017 Inventory & Warehouse Management:** owns stock balances and movements for replacement parts and separately stocked supplies.
- **0110 Guest In-Room Bathroom Accessibility & Safety Features:** owns accessibility and safety feature verification. Storage placement must not obstruct accessible routes or safety features.
- **0065 Guest Accessibility & Special Assistance:** coordinates guest accessibility requirements and assistance.
- **0022 Reservations & Front Office:** owns room assignment, room moves, stay lifecycle, and room availability.
- **0020 Guest Relations & CRM:** owns canonical guest profile and relationship history.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal for supported requests.
- **0023 Finance & Accounting:** owns approved guest charges, folios, payments, refunds, and accounting entries.
- **0045 Information Security & Privacy:** governs data classification, access, security, audit, and retention.

No duplicate asset, stock, linen, guest-property custody, room-readiness, or financial source of truth is created.

## 4. Property and Room Storage Capability Register

Each property may document actual storage facilities for each physical bathroom, including:
- Fixture category and stable reference.
- Actual location within the bathroom.
- Fixed, built-in, or movable status.
- General dimensions and usable capacity where relevant.
- Shelf, drawer, compartment, and door configuration.
- Material and finish where relevant to cleaning and maintenance.
- Maximum load only where confirmed by manufacturer or qualified engineering evidence.
- Ventilation or moisture-related limitations where documented.
- Locking mechanism, if any, and its intended purpose.
- Guest-accessible features and approved instructions.
- Cleaning and inspection requirements.
- Maintenance or asset reference.
- Current condition, defect, and temporary restriction status.
- Verification date, responsible role, and configuration history.

Room-type templates may be used as defaults only. Physical-room records must reflect the actual installed fixtures. Do not promise storage capacity or features that have not been verified.

## 5. Storage Fixture Catalogue

The property may classify installed fixtures, including:
- Vanity cabinets and cupboards.
- Drawers and drawer inserts.
- Fixed shelves and ledges.
- Mirrored cabinets.
- Under-sink cupboards.
- Towel shelves and racks.
- Personal-item hooks and rails.
- Approved countertop organizers supplied by the property.
- Other property-specific storage fixtures.

For each fixture, retain only information needed for room preparation, guest guidance, inspection, and maintenance. Manufacturer, model, installation details, and warranty references may be linked to the authoritative asset or maintenance record rather than copied into a duplicate register.

## 6. Guest Personal-Item Organization

The room may provide designated areas for guests to place toiletries and ordinary personal belongings. The system may document:
- Which surfaces and compartments are intended for guest use.
- Whether a space is shared, private to the assigned room, or staff-only.
- Any weight, moisture, heat, or access limitation supported by evidence.
- Whether a fixture is available, restricted, or out of service.
- Approved guest-facing instructions.

Controls:
- Do not inspect, catalogue, photograph, or record the contents of a guest's personal belongings as part of routine room readiness.
- Do not assume a guest has consented to staff handling personal items.
- Staff must follow approved room-entry and guest-property handling procedures.
- If an item is found unattended or appears lost, follow Lost & Found (0064), not this storage capability.
- If a guest voluntarily deposits valuables with the property, follow Personal Belongings & Valuables Custody (0095).
- Do not represent ordinary bathroom cabinets as secure safes or valuables custody facilities.
- Do not promise privacy or security beyond the actual installed fixture and approved property policy.

## 7. Towels and Linen Storage Locations

Where bathrooms include towel shelves, racks, cabinets, or designated linen locations:
- Record the physical storage location and intended presentation.
- Housekeeping (0019) owns room setup and placement.
- Laundry & Linen (0027) owns towel and textile stock, processing, and clean/soiled circulation.
- Inventory (0017) owns any separately managed consumable or replacement stock.
- This module must not record duplicate towel quantities as an independent inventory ledger.
- Do not mix clean and used textiles in a way that contradicts approved hygiene procedures.
- Defective or contaminated storage fixtures must be reported and handled under approved room-readiness and maintenance procedures.

## 8. Cleaning, Moisture, and Material Care

- Housekeeping owns routine cleaning and visual condition checks.
- Cleaning methods must follow approved property procedures and fixture/material manufacturer instructions.
- Do not invent chemical compatibility, waterproof ratings, load ratings, or moisture tolerances.
- Report swelling, corrosion, delamination, mold-like growth, persistent dampness, loose fixings, or other deterioration for assessment.
- Do not conceal moisture damage through cosmetic room setup.
- Technical assessment and repair belong to Maintenance/Facilities as appropriate.
- Do not claim clinical disinfection or mold remediation without validated evidence and approved procedures.
- Any special cleaning requirement must be documented in the owning housekeeping or maintenance procedure.

## 9. Safety, Accessibility, and Ergonomics

Storage fixtures must not:
- Obstruct door swings, safe movement, emergency access, or evacuation routes.
- Block grab bars, emergency pull cords, accessible controls, or other verified safety features.
- Create sharp edges, unstable projections, snagging hazards, or trip hazards.
- Require guests to reach beyond a safe or approved range.
- Be overloaded beyond a documented safe capacity.
- Place heavy items where they may fall onto guests.

Accessibility suitability is not inferred from a fixture's presence. Guest requirements remain under 0065, and verified room accessibility features remain under 0110. Any relocation, mounting, or structural change requires appropriate technical review and approval.

## 10. Locks and Restricted Storage

If a bathroom storage fixture has a lock:
- Record the actual purpose and authorized user group.
- Distinguish staff-only/service storage from guest-accessible storage.
- Do not describe an ordinary cabinet lock as a safe or valuables-security control.
- Do not store access codes, keys, or other secrets in ordinary room capability records.
- Any key or electronic access integration must follow approved IT/security controls.
- Lost keys, failed locks, suspected tampering, or unauthorized access are escalated to the appropriate Maintenance/Security workflow.
- Do not use storage locks to restrict guest access to facilities that the property has promised as part of the room.

## 11. Guest Requests and Service Recovery

Guests may request or report:
- A missing or damaged shelf, drawer, cabinet, hook, or towel rack.
- A fixture that cannot be opened or closed.
- A storage area that is not clean or ready.
- An item or fixture that obstructs safe use.
- A need for an approved alternative arrangement.
- Clarification about which storage spaces are intended for guest use.

Requests may arrive through the Guest Portal or authorized staff channels. Capture only minimum operational information:
- Property, room, and active stay reference.
- Request or defect category.
- Time and reporting channel.
- Any immediate safety or accessibility concern.
- Assigned department and work-order reference.
- Temporary restriction or alternative arrangement, if applicable.
- Completion and guest communication outcome.

Do not promise a repair, replacement, or additional fixture before the responsible team confirms availability and feasibility.

## 12. Defect, Maintenance, and Return-to-Service Lifecycle

A configurable workflow may include:
1. Receive a guest report or inspection finding.
2. Classify the defect and identify any immediate safety or accessibility concern.
3. Apply an approved temporary restriction if required.
4. Create or link the authoritative Maintenance work order under 0015.
5. Assign qualified personnel.
6. Record diagnosis, repair, replacement parts, and work performed in the owning system.
7. Complete required stability, mounting, and functional checks.
8. Record authorized technical clearance.
9. Notify Housekeeping to clean and restore room presentation if needed.
10. Update room readiness through the authoritative workflow.
11. Communicate the confirmed outcome to the guest where appropriate.

A notification or task assignment is not proof that a fixture has been repaired or is safe to use.

## 13. Housekeeping and Room Lifecycle

- Before check-in, Housekeeping verifies visible cleanliness, fixture condition, and approved setup.
- Guest-use surfaces must be presented clean and free of staff-only supplies or maintenance materials.
- A room move triggers a check of the destination bathroom's actual storage features and any relevant guest request.
- Missing, damaged, or restricted fixtures must not be represented as available.
- At check-out, Housekeeping performs the approved inspection and reports new damage or defects without routinely cataloguing guest belongings.
- Room readiness and stay status remain separate.
- Reservations (0022) owns room assignment and stay lifecycle; Housekeeping (0019) owns readiness; Maintenance (0015) owns technical clearance.

## 14. Charges and Finance

- Normal access to installed bathroom storage fixtures is part of the room's approved facilities and is not a chargeable event.
- No charge may be inferred from use of a cabinet, shelf, drawer, hook, or towel rack.
- Any separately offered paid storage service requires a distinct approved service definition, disclosed price, and required guest/payer authorization.
- Damage or loss claims require approved evidence, property policy, dispute handling, and Finance controls; no automatic charge is permitted.
- Finance (0023) owns all approved charges, folio changes, refunds, and accounting.
- This module must not create ledger entries, capture payments, or alter folio balances.

## 15. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping performs approved cleaning, room setup, visual checks, and defect reporting.
- Maintenance roles control technical diagnosis, repairs, mounting, stability checks, and return-to-service clearance.
- Facilities roles control building-level infrastructure where relevant.
- Accessibility roles coordinate guest requirements through 0065.
- Security roles handle suspected tampering, unauthorized access, and related incidents.
- Authorized property managers may apply room restrictions or approve service recovery within delegated authority.
- Approval workflows follow 0004; no monetary or technical thresholds are invented here.
- Overrides, restrictions, technical clearances, and exception closure require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 16. Reporting

Potential operational reports include:
- Verified bathroom storage capabilities by property and physical room.
- Room inspection completion and exceptions.
- Storage fixture defects by type and location.
- Maintenance work orders and recurring fault trends using 0015 data.
- Temporary restrictions and time to authorized return to service.
- Housekeeping setup and cleaning exceptions.
- Guest requests and fulfilment outcomes using minimized data.
- Accessibility-related room mismatches routed through 0065.

BI & Executive Reporting (0043) owns official KPI definitions. Reports must not be used to profile guest possessions, infer wealth, or monitor guest behavior.

## 17. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit room capability changes, inspections, defect reports, restrictions, maintenance handoffs, technical clearances, and exception closure.
- Apply data minimization, classification, retention, and access controls under 0045 and guest privacy rules under 0081.
- Do not record or photograph the contents of guest cabinets, drawers, bags, toiletries, or personal belongings during routine operations.
- Do not use storage fixtures or sensors to monitor guest presence or behavior.
- Do not store valuables, medication, identity documents, or other sensitive guest items on the assumption that an ordinary cabinet is secure.
- Do not expose one guest's requests or information to another guest.
- Preserve historical records and correction reasons rather than silently overwriting completed tasks.

## 18. Integrations and Outage Handling

- Integrations with Housekeeping, Maintenance, Facilities, Inventory, Laundry, Reservations, Guest Portal, Accessibility, Security, CRM, and Finance follow 0041.
- No smart cabinet, electronic lock, occupancy sensor, connected storage, or external provider is selected or assumed.
- Failed integration calls must not be represented as completed cleaning, repair, technical clearance, room release, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate work orders or status transitions.
- During platform outages, staff follow approved manual room inspection, guest privacy, and maintenance procedures, then reconcile records after recovery.
- Guest access to ordinary storage fixtures must not depend solely on the Web Application or network availability.

## 19. Explicit Exclusions

This decision does not authorize:
- Assuming every room has the same bathroom storage fixtures.
- Creating a duplicate inventory, linen, housekeeping, maintenance, or asset register.
- Recording, photographing, or inspecting the contents of guest personal belongings as a routine process.
- Treating ordinary cabinets as safes or valuables custody facilities.
- Storing medication, identity documents, or regulated materials under an unapproved storage policy.
- Installing or modifying fixtures, walls, plumbing, electrical systems, or structural supports.
- Introducing smart cabinets, sensors, guest tracking, or connected locks.
- Automatic guest charges for normal fixture use or unverified damage.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 20. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which actual rooms have cabinets, drawers, shelves, mirrored cabinets, towel storage, and personal-item holders.
2. Which fixtures are fixed, movable, guest-accessible, or staff-only.
3. Any documented load limits, mounting details, material restrictions, or moisture limitations.
4. Approved cleaning methods and inspection frequency for each fixture type.
5. How clean towels are presented without duplicating Laundry & Linen stock records.
6. Which replacement parts are managed through Inventory and which durable fixtures are maintained as assets.
7. The process for reporting unstable, damaged, corroded, damp, or sharp-edged fixtures.
8. Maintenance roles authorized to repair, remount, test, and clear fixtures.
9. How storage placement is checked against verified accessibility and safety features.
10. How staff-only or locked storage is identified and access is controlled.
11. How guest requests and room moves are handled without recording guest possessions.
12. Any applicable local building, fire, accessibility, hygiene, and workplace safety requirements.
13. Whether any electronic or connected storage equipment is actually required and separately approved.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize construction, drilling, fixture installation, procurement, supplier selection, structural changes, electrical work, smart-device deployment, guest-property inspection, new storage-security promises, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate qualified engineering, maintenance, safety, privacy, legal, accessibility, quality, and financial review as applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Storage records reflect actual fixtures in each physical bathroom.
2. Room-type templates never override verified physical-room facts.
3. Guest-use storage is distinguished from staff-only storage and valuables custody.
4. Housekeeping (0019) owns room setup, cleaning, visual inspection, and readiness.
5. Laundry & Linen (0027) remains the source of truth for towels and textiles.
6. Maintenance (0015) owns technical repairs, work orders, and return-to-service clearance.
7. Inventory (0017) owns replacement stock and stock movements where applicable.
8. Accessibility and safety features remain coordinated through 0065 and 0110.
9. Guest possessions are not recorded, photographed, or inspected as a routine process.
10. No ordinary cabinet is represented as a safe or secure valuables facility.
11. No automatic guest charge is created from normal fixture use.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
