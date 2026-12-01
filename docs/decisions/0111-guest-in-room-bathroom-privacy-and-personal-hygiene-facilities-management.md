# 0111 — Guest In-Room Bathroom Privacy & Personal Hygiene Facilities Management

- **Status:** Approved product decision
- **Decision area:** Bathroom privacy fixtures, personal hygiene facilities, and related guest-service coordination
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group documents, prepares, inspects, maintains, and supports bathroom privacy fixtures and personal hygiene facilities across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers installed personal hygiene facilities such as handheld bidet sprayers, bidet fixtures, approved washlet features where present, personal-item holders, bathroom waste receptacles, and bathroom privacy hardware such as door locks, latches, and occupancy indicators.

It coordinates verified room capability, housekeeping checks, guest requests, defect reporting, and maintenance handoffs. It does not replace maintenance, housekeeping, safety, guest accessibility, or asset-management source systems.

## 2. Scope

Depending on the actual room and property, the capability may include:
- Handheld bidet sprayers and their hoses, holders, valves, and controls.
- Bidet fixtures and integrated bidet functions where installed.
- Approved electronic washlet functions where installed and separately reviewed.
- Personal hygiene accessory holders and shelves.
- Bathroom waste bins and approved waste receptacles.
- Sanitary disposal containers where provided.
- Hooks and holders for personal items, clothing, and towels.
- Bathroom door locks, latches, privacy indicators, and emergency-release hardware.
- Guest-facing operating instructions for installed fixtures.
- Cleaning and inspection checklists for visible condition and readiness.
- Guest requests for replacement, assistance, or fixture explanation.
- Defect reports for leaks, broken locks, damaged fixtures, and unavailable facilities.

This scope does not imply that all properties provide the same hygiene facilities, that any specific fixture is universally required, or that a waste receptacle is intended for every waste category.

## 3. Relationship to Existing Modules and Source of Truth

- **0107 Guest In-Room Bathroom Amenities & Toiletries:** owns toiletries and bathroom amenity plans. This module does not duplicate consumable toiletries or amenity stock.
- **0110 Guest In-Room Bathroom Accessibility & Safety Features:** owns the accessibility and safety feature dimension, including verified grab bars, bathing seats, and emergency assistance features. Privacy hardware and hygiene fixtures may be cross-referenced without duplicating its records.
- **0109 Guest In-Room Bathroom Comfort & Bathing Experience:** owns general bathing fixtures and shower/bath experience. Bidet and personal hygiene facilities are managed here, while shared plumbing faults route to Maintenance.
- **0019 Housekeeping & Room Readiness:** owns bathroom cleaning, room setup, routine visual checks, waste removal, defect reporting, and room readiness.
- **0015 Asset & Maintenance Management:** owns durable equipment/asset records where registered, preventive maintenance, work orders, repairs, technical inspection, and return-to-service clearance.
- **0021 Security & Safety Management:** owns property-wide safety governance, incident management, emergency procedures, and safety escalation. Privacy-related security incidents and bathroom hazards route to the appropriate workflow.
- **0026 Facilities & Energy Management:** owns building-level plumbing infrastructure, utilities, water systems, and facility-level monitoring.
- **0017 Inventory & Warehouse Management:** owns stock balances and movements for separately stocked replacement parts, receptacles, and supplies where applicable.
- **0022 Reservations & Front Office:** owns room assignment, room moves, stay lifecycle, and room availability.
- **0020 Guest Relations & CRM:** owns canonical guest profile and relationship history.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal for supported requests.
- **0078 Guest Communication & Messaging:** owns approved guest communication channels.
- **0065 Guest Accessibility & Special Assistance:** coordinates guest accessibility requests and assistance.
- **0045 Information Security & Privacy:** governs data classification, access, security, audit, and retention.
- **0023 Finance & Accounting:** owns approved guest charges, folios, payments, refunds, and accounting entries.

No duplicate asset, stock, maintenance, room-readiness, guest identity, safety, or financial source of truth is created.

## 4. Property and Room Capability Register

Each property may document the actual facilities present in each physical bathroom, including:
- Handheld sprayer presence, type, location, and visible controls.
- Bidet or integrated hygiene fixture presence and type.
- Electronic features and approved operating instructions, if any.
- Personal-item holders, shelves, and hooks.
- Waste receptacle types and permitted use.
- Bathroom door lock, latch, privacy indicator, and emergency-release configuration.
- Guest-facing instructions and language availability.
- Cleaning and inspection requirements.
- Maintenance and asset references.
- Availability, defect, and temporary restriction status.
- Verification date, responsible role, and configuration history.

Room-type templates may be used as defaults only. Physical-room records must reflect the actual installed equipment. Do not promise a facility that is not verified for the assigned room.

## 5. Personal Hygiene Fixtures and Guest Instructions

For each installed fixture, the property may maintain:
- Stable fixture reference and category.
- Guest-facing name and concise description.
- Actual room location.
- Approved operating instructions.
- Relevant manufacturer guidance.
- Cleaning and inspection procedure.
- Known limitations or restrictions.
- Maintenance reference and defect status.

Instructions must be property- and fixture-specific, clear, and available in supported languages. Do not assume a universal bidet sprayer control, water pressure, temperature setting, or operating method.

Electronic washlet or integrated bidet functions may be described only if installed, approved, maintained, and available in the assigned room. Do not assume heated seats, dryers, remote controls, automatic lids, sensors, or other features.

## 6. Bidet Sprayers, Bidet Fixtures, and Water Connections

Where installed:
- Record the actual fixture, hose, holder, valve, and control arrangement.
- Provide only approved guest operating instructions.
- Report leaks, loose connections, damaged hoses, faulty valves, unusual pressure, or unstable controls.
- Do not expose engineering-only valves or central plumbing controls to guests.
- Do not invent water pressure or temperature limits.
- Technical repairs, replacements, and pressure-related checks belong to qualified Maintenance/Facilities personnel.
- A damaged or leaking fixture may be restricted from use until authorized clearance.
- Housekeeping may report visible concerns but must not perform unapproved plumbing repairs.
- No remote operation or automated water-control integration is assumed.

## 7. Electronic Hygiene Fixtures

Where electronic bidet or washlet equipment exists:
- Record the installed model and verified capabilities where operationally necessary.
- Provide approved instructions for guest-accessible functions only.
- Record power, control, sensor, water, or mechanical faults through the Maintenance workflow.
- Do not expose maintenance menus, service credentials, or engineering controls to guests.
- Do not assume network connectivity, remote access, user profiling, or cloud services.
- Any connected-device integration requires separate technical, security, privacy, and operational approval.
- Do not collect guest usage history or personal profiles from the equipment.
- Ensure a safe manual fallback or approved out-of-service procedure where applicable.

## 8. Bathroom Privacy Hardware

The capability register may document:
- Door locks and latches.
- Privacy indicators and occupied/vacant indicators.
- Emergency-release mechanisms.
- Door closers and associated hardware where relevant.
- Known operating limitations and approved instructions.

Controls:
- Verify that the privacy lock works as intended under the property's approved inspection procedure.
- Report a lock that does not secure, cannot release, jams, or creates an entrapment concern.
- Emergency-release hardware must remain usable by authorized staff according to approved policy.
- Do not disable, obstruct, or conceal emergency release mechanisms.
- Do not assume a privacy indicator is an electronic occupancy sensor.
- Do not use locks, indicators, or sensors to monitor guest activity.
- Any electronic lock or access-control integration follows the approved security and access-management design.
- Technical repairs and safety clearance remain with Maintenance/Security as applicable.

## 9. Waste Receptacles and Personal-Item Storage

Depending on property policy, bathroom provisions may include:
- General waste bins.
- Sanitary disposal receptacles where provided.
- Lidded or pedal-operated bins.
- Hooks, shelves, and holders for personal items.
- Approved liners and replacement supplies.

Property procedures must define:
- Which waste categories each receptacle accepts.
- Cleaning, disinfection, liner replacement, and removal frequency.
- Safe handling and disposal requirements.
- Any special waste-handling restrictions.
- How damaged, overflowing, or contaminated receptacles are reported.
- Which items are consumable supplies versus durable fixtures.

This module does not define clinical, infectious, hazardous, or regulated waste handling. Any such waste must follow the applicable approved property and legal procedure.

## 10. Cleaning, Hygiene, and Room Readiness

- Housekeeping (0019) owns bathroom cleaning, waste removal, room setup, and visual readiness checks.
- Cleaning and disinfection follow approved property procedures and manufacturer instructions.
- Reusable accessories and fixtures must have clear cleaning and inspection instructions.
- Used or contaminated items must not be represented as clean or ready.
- Damaged, leaking, contaminated, or unsafe fixtures must be reported and restricted as appropriate.
- Any consumable toiletries remain under 0107 and Inventory (0017).
- Reusable towels and bath textiles remain under Laundry & Linen (0027).
- Housekeeping completion is not a substitute for technical inspection or plumbing repair.
- Do not claim clinical disinfection or infection prevention without validated evidence and approved governance.

## 11. Guest Requests and Fault Reporting

Guests may submit requests or reports through the Guest Portal or authorized staff channels, including:
- Explanation of how to use an installed hygiene fixture.
- Request for an available approved personal hygiene accessory.
- Report of a leaking sprayer or hose.
- Report of a broken bidet or electronic function.
- Report of a door lock or latch that does not work.
- Report of a missing or damaged waste receptacle.
- Request for an alternative arrangement or assistance.

Capture only the minimum operational information:
- Property, room, and active stay reference.
- Request or defect category.
- Time and reporting channel.
- Any immediate privacy or safety concern.
- Assigned department and work-order reference.
- Temporary restriction or alternative arrangement, if applicable.
- Completion and guest communication outcome.

Do not promise availability or repair completion before the responsible team confirms it.

## 12. Defect, Maintenance, and Return-to-Service Lifecycle

A configurable workflow may include:
1. Receive the guest report or inspection finding.
2. Classify the issue and identify any immediate safety or privacy risk.
3. Apply approved temporary restrictions where needed.
4. Create or link the authoritative Maintenance work order under 0015.
5. Assign qualified personnel.
6. Record diagnosis, repair, replacement parts, and work performed in the owning system.
7. Complete required technical tests.
8. Record authorized return-to-service clearance.
9. Notify Housekeeping to restore room presentation if necessary.
10. Update room readiness through the authoritative workflow.
11. Communicate the confirmed outcome to the guest where appropriate.

A task assignment or notification is not proof that a repair or privacy concern has been resolved.

## 13. Privacy, Safety, and Incident Escalation

- A guest report that a bathroom door cannot lock, opens unexpectedly, or cannot be opened from inside must be handled promptly under approved property procedures.
- Suspected tampering, unauthorized access, or a privacy breach must be routed to Security/Safety (0021).
- A leak, electrical fault, broken fixture, or other physical hazard must be routed to Maintenance/Facilities and the appropriate safety process.
- Staff must respect guest privacy when entering an occupied room and follow the property's authorized entry and knock/announcement procedures.
- Do not record bathroom activity, personal hygiene behavior, or guest presence through cameras, microphones, or sensors.
- Do not photograph a guest or personal belongings as part of routine bathroom checks.
- If evidence is necessary for a specific authorized maintenance or incident investigation, minimize capture, restrict access, and apply retention controls.

## 14. Accessibility and Special Assistance

- Actual accessible hygiene fixtures and their features may be recorded as room capability facts.
- Guest accessibility requirements and assistance coordination remain under 0065.
- Do not infer disability, medical condition, or personal hygiene needs.
- A fixture's presence does not by itself establish that it is suitable for a particular guest.
- Verify room-level features against the guest's voluntarily provided requirements.
- Any accessible fixture installation or modification requires appropriate technical review and approval.
- Apply data minimization and discreet handling of guest requests.

## 15. Room, Reservation, and Stay Lifecycle

- Facility records and operational tasks link to the actual physical room.
- Before check-in, Housekeeping verifies visible setup and reports unresolved defects.
- A room move triggers a capability check for the destination bathroom.
- A privacy lock or hygiene fixture fault must not be silently carried over as though repaired.
- Room restrictions and return-to-service status are managed by the authoritative room/maintenance workflow.
- At check-out, Housekeeping performs the approved inspection and records any new defects.
- Reservations (0022) owns room assignment and stay status; Housekeeping (0019) owns room readiness; Maintenance/Safety own technical and incident clearance.

## 16. Charges and Finance

- Standard use of installed bathroom hygiene fixtures, locks, and waste receptacles is not a chargeable event.
- No charge may be inferred from fixture use, guest reports, waste disposal, or maintenance incidents.
- Any separately offered paid amenity or service requires a distinct approved service definition, disclosed price, and required guest/payer authorization.
- Finance (0023) owns all approved charges, folio changes, refunds, and accounting.
- This module must not create ledger entries, capture payments, or alter folio balances.
- Damage or loss claims require approved evidence, property policy, dispute handling, and Finance controls; no automatic charge is permitted.

## 17. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping performs approved cleaning, waste handling, room setup, and visual defect reporting.
- Maintenance roles control technical diagnosis, plumbing/electrical repairs, testing, and return-to-service clearance.
- Facilities roles control building-level utility and infrastructure workflows.
- Security/Safety roles handle privacy incidents and safety escalation.
- Accessibility roles coordinate guest requirements through 0065.
- Authorized property managers may apply room restrictions or service recovery within delegated authority.
- Approval workflows follow 0004; no monetary or technical thresholds are invented here.
- Overrides, restrictions, technical clearances, and exception closure require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 18. Reporting

Potential operational reports include:
- Hygiene fixture and privacy hardware capabilities by property and room.
- Pre-arrival inspection completion and exceptions.
- Sprayer, bidet, lock, latch, and waste-receptacle defects.
- Maintenance work orders and recurring fault trends using 0015 data.
- Temporary room restrictions and time to authorized return to service.
- Housekeeping inspection and cleaning exceptions.
- Guest requests and fulfilment outcomes using minimized data.
- Privacy and safety incidents through the authoritative 0021 workflow.

BI & Executive Reporting (0043) owns official KPI definitions. Do not use reports to profile guest hygiene behavior or infer sensitive personal characteristics.

## 19. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit room capability changes, inspection results, defect reports, privacy restrictions, maintenance handoffs, technical clearances, and exception closure.
- Apply data minimization, classification, retention, and access controls under 0045 and guest privacy rules under 0081.
- Do not use bathroom cameras, microphones, facial recognition, occupancy tracking, or guest activity monitoring.
- Do not collect electronic bidet usage history or personal hygiene profiles.
- Do not expose one guest's requests or information to another guest.
- Preserve historical records and correction reasons rather than silently overwriting completed tasks.

## 20. Integrations and Outage Handling

- Integrations with Housekeeping, Maintenance, Facilities, Security/Safety, Reservations, Guest Portal, Accessibility, CRM, Finance, and Quality follow 0041.
- No bidet vendor, smart washlet service, occupancy sensor, privacy-monitoring provider, or external integration is selected or assumed.
- Failed integration calls must not be represented as completed cleaning, repair, technical clearance, room release, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate work orders or status transitions.
- During platform outages, staff follow approved manual privacy, room-entry, cleaning, maintenance, and guest-assistance procedures, then reconcile records after recovery.
- Emergency release and privacy procedures must not depend solely on the Web Application or network availability.

## 21. Explicit Exclusions

This decision does not authorize:
- Assuming every room has a bidet, sprayer, washlet, privacy indicator, or specific waste receptacle.
- Replacing Housekeeping, Maintenance, Facilities, Security/Safety, Accessibility, Inventory, or Finance.
- Guest hygiene behavior monitoring, bathroom occupancy tracking, cameras, microphones, or surveillance.
- Electronic guest profiling or storage of personal hygiene usage history.
- Remote plumbing operation or connected-fixture control.
- Unqualified plumbing, electrical, lock, or structural repairs.
- Clinical or regulated waste handling beyond separately approved procedures.
- Inferring sensitive guest characteristics from requests or fixture use.
- Automatic guest charges for fixture use, waste disposal, or reported damage.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which actual rooms contain bidet sprayers, bidet fixtures, electronic washlets, and associated accessories.
2. The approved guest-facing operating instructions for each installed fixture.
3. Which bathroom privacy locks, latches, indicators, and emergency-release arrangements are installed.
4. The lock inspection, emergency release, and authorized room-entry procedures.
5. Which waste receptacles are provided and the waste categories each may accept.
6. Housekeeping cleaning, disinfection, liner replacement, and waste-removal procedures.
7. The distinction between consumable supplies, durable fixtures, and inventory-controlled replacement parts.
8. Maintenance work-order categories, urgency, qualified roles, and return-to-service requirements.
9. The process for privacy-related incidents and suspected unauthorized access.
10. How room moves and unresolved defects affect room matching and readiness.
11. Accessibility feature verification and coordination with 0065.
12. Any applicable local plumbing, electrical, building, privacy, safety, and waste-management requirements.
13. Whether any electronic fixture or connected integration is necessary and separately approved.
14. How guest requests are communicated discreetly and retained only as long as needed.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize plumbing or electrical modifications, lock replacement programmes, construction, fixture procurement, supplier selection, connected-device deployment, guest monitoring, new waste-handling regimes, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate qualified engineering, maintenance, safety, privacy, legal, accessibility, quality, and financial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Hygiene fixtures and privacy hardware reflect the actual equipment installed in each physical room.
2. Guest instructions are fixture-specific, verified, and property-approved.
3. Housekeeping (0019) owns cleaning, waste handling, room setup, and visual readiness.
4. Maintenance (0015) owns technical repairs, work orders, and authorized return-to-service clearance.
5. Facilities (0026) owns building-level plumbing and utility infrastructure.
6. Security/Safety (0021) owns privacy incidents and safety escalation.
7. Accessibility requests remain owned by 0065 and are matched against verified room features.
8. Privacy locks and emergency releases are inspected under approved procedures.
9. No bathroom surveillance, hygiene profiling, or electronic usage history is introduced.
10. No automatic guest charge is created from fixture use, waste disposal, or a maintenance report.
11. All user-facing workflows remain within the single responsive Web Application.
12. No implementation or production activity occurs without separate approval.
