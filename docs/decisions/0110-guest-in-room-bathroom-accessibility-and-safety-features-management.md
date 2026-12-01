# 0110 — Guest In-Room Bathroom Accessibility & Safety Features Management

- **Status:** Approved product decision
- **Decision area:** Accessible bathroom features, guest safety equipment, inspection, and service coordination
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group records, verifies, prepares, inspects, maintains, and supports accessibility and safety features within guest bathrooms across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers installed and approved features such as grab bars, shower seats, accessible bathing fixtures, slip-resistance provisions, entry/exit arrangements, reachable controls, and emergency assistance devices where actually present.

The module coordinates room capability information, guest requests, operational checks, defect reporting, and maintenance handoffs. It does not certify legal accessibility compliance, replace qualified safety inspections, or replace the source systems responsible for maintenance, housekeeping, guest assistance, and safety incidents.

## 2. Scope

Depending on the actual room and property, the capability may include:
- Fixed grab bars and support rails.
- Shower seats, fold-down seats, and approved bathing chairs.
- Accessible shower enclosures and level-access shower arrangements.
- Accessible bathtub transfer aids where approved and installed.
- Slip-resistant flooring, mats, and surface treatments where specified.
- Door widths, thresholds, clearances, and entry/exit arrangements as documented room attributes.
- Reachable shower controls, taps, dispensers, and other bathroom fixtures.
- Accessible washbasins, mirrors, toilets, and associated support features where within the bathroom capability register.
- Visual or tactile notices and guest instructions.
- Emergency call cords, pull switches, or other assistance devices where installed and approved.
- Room-level accessibility capability records, photographs only where approved and necessary, inspection checklists, defects, and maintenance handoffs.
- Guest requests for accessible bathroom arrangements and assistance coordination.

This scope does not imply that every property has these features, that a single feature makes a bathroom accessible, or that all guests with similar requests have the same requirements.

## 3. Relationship to Existing Modules and Source of Truth

- **0065 Guest Accessibility & Special Assistance:** owns guest accessibility requests, assistance coordination, and the guest's approved service requirements. This module supplies verified room-feature information and fulfilment status; it does not duplicate the guest assistance case.
- **0015 Asset & Maintenance Management:** owns durable equipment/asset records where registered, preventive maintenance, work orders, repairs, technical inspections, and authorized return-to-service clearance.
- **0021 Security & Safety Management:** owns property-wide safety governance, incident management, emergency procedures, and safety escalation. Bathroom hazards and incidents route to this module's approved processes.
- **0019 Housekeeping & Room Readiness:** owns bathroom cleaning, room setup, visual checks, defect reporting, and room readiness.
- **0109 Guest In-Room Bathroom Comfort & Bathing Experience:** owns the general bathing-facility capability and guest bathing experience. This decision adds the accessibility/safety feature dimension without duplicating shower/bath fixture operations.
- **0107 Guest In-Room Bathroom Amenities & Toiletries:** owns toiletries and bathroom amenity plans, not durable accessibility equipment.
- **0026 Facilities & Energy Management:** owns building-level facilities, utilities, and infrastructure. Structural building changes and common-area accessibility remain with the appropriate Facilities workflow.
- **0022 Reservations & Front Office:** owns room assignment, room moves, reservation/stay lifecycle, and room availability.
- **0020 Guest Relations & CRM:** owns canonical guest identity and approved guest relationship history.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal for supported requests.
- **0078 Guest Communication & Messaging:** owns approved guest communication channels.
- **0045 Information Security & Privacy:** governs data classification, access, security, audit, and retention.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and SOP governance.
- **0023 Finance & Accounting:** owns approved guest charges, folios, payments, refunds, and accounting entries.

No duplicate guest profile, assistance case, asset, work order, safety incident, or room-readiness source of truth is created.

## 4. Actual Room Accessibility Capability Register

Each property may document verified features for each physical room, with room-type templates used only as defaults.

A capability record may include:
- Room and bathroom identifier.
- Feature category and stable reference.
- Actual installed equipment and configuration.
- Fixed, removable, or portable classification.
- Dimensions and clearances where measured and relevant.
- Manufacturer/model and load rating where available and verified.
- Approved operating instructions and limitations.
- Inspection status and last verification date.
- Maintenance/asset reference.
- Availability status and temporary restrictions.
- Supporting evidence and approval history where appropriate.
- Effective date and responsible verifier.

Do not mark a room as accessible based only on a marketing label, room category, or the presence of one grab bar. Do not infer dimensions, load ratings, compliance, or suitability where they have not been measured and verified.

## 5. Feature Catalogue and Classification

The property may maintain a catalogue of feature types, such as:
- Fixed support rails and grab bars.
- Fold-down or fixed shower seats.
- Approved portable shower chairs.
- Level-access showers and threshold treatments.
- Slip-resistance surfaces or approved mats.
- Accessible doors, clearances, and circulation space.
- Reachable controls and fixtures.
- Emergency call cords or assistance devices.
- Visual, tactile, and multilingual instruction signs.
- Other property-approved accessible bathroom equipment.

For each feature, record only relevant and verifiable details, including installation status, approved use, limitations, inspection criteria, and responsible department.

A removable portable aid must not be represented as a permanently installed fixture. A feature awaiting inspection or repair must not be represented as available.

## 6. Guest Requirements and Room Matching

Guest accessibility requests are owned by 0065. When matching a request to a room:
- Use only the guest's voluntarily provided, current, relevant requirements.
- Match requirements against verified physical-room capabilities.
- Distinguish a guest's requested feature from a feature confirmed in the assigned room.
- Identify any mismatch or uncertainty before confirming the room arrangement.
- Do not infer disability, diagnosis, mobility level, or medical condition.
- Do not use a generic accessibility label as a substitute for feature-level details.
- Where no room can be confirmed to meet the request, escalate to authorized staff for a clear discussion of available options.
- Do not promise an arrangement until room capability and operational readiness are verified.

The module should provide structured feature facts to the authorized room-matching process, while 0065 remains the authoritative guest assistance workflow.

## 7. Guest-Facing Information and Instructions

The responsive Web Application may present:
- Verified room-specific bathroom accessibility features.
- Accurate descriptions of fixed and portable equipment.
- Important limitations and operating instructions.
- How to request assistance.
- How to report a damaged or unavailable feature.
- Any temporary restriction that affects safe use.

Information must be factual, clear, accessible, and available in supported languages. Avoid ambiguous terms such as “fully accessible” unless the property has a documented and approved basis for that exact claim.

Do not publish internal security details, staff-only procedures, or unverified technical specifications.

## 8. Pre-Arrival Inspection and Room Readiness

A configurable inspection may include:
- Presence of required features listed for the actual room.
- Secure mounting and visible condition of grab bars and support rails.
- Stability, locking, and condition of shower seats or chairs.
- Condition of slip-resistance provisions.
- Clear access routes and usable door/threshold arrangements.
- Reachability and operation of guest-accessible controls.
- Condition and accessibility of emergency assistance devices where installed.
- Clear and accurate guest instructions.
- Absence of obstruction, damage, sharp edges, or other visible hazards.
- Confirmation that no unresolved restriction prevents safe use.

Housekeeping (0019) owns room setup and its approved visual checks. Technical testing, load verification, installation assessment, and safety clearance must be completed by authorized qualified personnel under the appropriate Maintenance/Safety process. A housekeeping checklist is not an engineering or legal accessibility certificate.

## 9. Grab Bars and Support Rails

- Record the location, type, installation reference, and verified specifications where available.
- Do not infer a safe load rating from appearance or product category.
- Installation, anchoring, load testing, and repairs must be handled by qualified personnel under approved procedures.
- A loose, corroded, cracked, unstable, or otherwise suspect support rail must be reported immediately and restricted from use until cleared.
- Housekeeping may report visible concerns but must not tighten, reinstall, or repair structural supports unless specifically qualified and authorized.
- Maintenance (0015) owns the technical work order and return-to-service clearance.
- Do not represent a decorative rail or towel rail as a support rail.

## 10. Shower Seats, Bathing Chairs, and Transfer Aids

Where provided:
- Record whether the seat is fixed, fold-down, removable, or portable.
- Record verified capacity and manufacturer instructions where available.
- Define storage, cleaning, inspection, and issue/return procedures.
- Verify stability, locking mechanisms, feet, surfaces, and visible condition before use.
- Remove damaged, unstable, or unverified equipment from service.
- Do not improvise transfer aids or instruct staff to perform physical transfers outside approved training and policy.
- Portable equipment availability must be checked before confirming a guest request.
- Cleaning and disinfection procedures must follow approved product and manufacturer instructions.

## 11. Slip Resistance, Floors, and Thresholds

- Record approved floor/surface features and relevant inspection criteria.
- Report loose mats, curled edges, damaged flooring, standing water, failed drainage, or other slip hazards.
- Do not claim a floor is slip-proof or compliant without valid evidence and appropriate review.
- Portable mats must be approved for the bathroom surface and must not introduce trip or movement hazards.
- Structural flooring, threshold, and drainage changes require Facilities/Maintenance review and authorization.
- Housekeeping owns routine cleaning and reporting; technical repairs and clearance remain with the appropriate owner.

## 12. Emergency Assistance Devices

Where emergency call cords, pull switches, alarms, or other assistance devices are installed:
- Record the actual device, location, accessible reach, and approved test procedure.
- Define responsible monitoring/response roles and escalation coverage.
- Test according to an approved schedule and record the result.
- Record outages, faults, and temporary restrictions.
- A device must not be represented as operational unless its test and response path are confirmed.
- No automatic connection to emergency services is assumed.
- Do not invent response-time guarantees.
- Any alarm integration, monitoring service, or external emergency provider requires a separately approved operational, technical, privacy, and safety design.
- Emergency procedures must remain available during application or network outages.

## 13. Defects, Incidents, and Temporary Restrictions

Issues may include:
- Loose or damaged grab bars.
- Unstable shower seats or chairs.
- Missing or unavailable requested equipment.
- Damaged flooring, unsafe mats, or threshold hazards.
- Inaccessible or obstructed controls.
- Failed emergency call devices.
- Water leaks or drainage issues affecting safe access.
- A room capability record that no longer reflects the physical room.

Workflow:
1. Receive the inspection finding, guest report, or staff report.
2. Assess immediate risk under the property's approved safety procedure.
3. Restrict the affected feature or room where authorized and necessary.
4. Notify the appropriate Maintenance/Safety/Housekeeping roles.
5. Create or link the authoritative work order or incident record.
6. Record the technical inspection, repair, or replacement.
7. Obtain authorized clearance before restoring availability.
8. Update the room capability register and room-readiness status.
9. Notify the guest or authorized staff of the confirmed outcome.

A report, work-order assignment, or notification is not proof that a hazard is resolved.

## 14. Cleaning, Hygiene, and Equipment Custody

- Housekeeping (0019) owns bathroom cleaning, room setup, and visual checks.
- Maintenance (0015) owns durable equipment repair and technical condition.
- Laundry (0027) owns reusable textiles such as towels and bath mats.
- Inventory (0017) owns stock movements for separately stocked supplies and replacement items.
- Cleaning and disinfection must follow approved property procedures and manufacturer instructions.
- Portable aids must have clear clean/ready versus used/awaiting-cleaning states where they are reissued.
- Equipment that cannot be safely cleaned or inspected must be quarantined pending review.
- Do not claim infection prevention or clinical suitability without validated evidence and approved governance.

## 15. Room Assignment, Moves, and Stay Lifecycle

- Accessibility features must be recorded against the actual physical room.
- Room assignment must use verified capability data and the guest's current approved requirements.
- A room move triggers a new feature match and operational readiness check.
- A feature from the original room must not be assumed to exist in the destination room.
- Temporary removal, repair, or restriction must update availability promptly.
- Check-in must not override an unresolved safety restriction.
- At check-out, Housekeeping reports damage or missing equipment through the owning workflow.
- Reservations (0022) owns room assignment and stay state; Housekeeping (0019) owns readiness; Maintenance/Safety own technical and safety clearance.

## 16. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Accessibility roles coordinate guest requirements and assistance through 0065.
- Housekeeping performs approved setup, visual checks, and defect reporting.
- Maintenance roles control technical inspection, installation, repair, and return-to-service clearance.
- Safety roles control incident assessment and emergency procedures.
- Authorized property managers may apply room restrictions or approve service recovery within delegated authority.
- Approval workflows follow 0004; no financial or technical thresholds are invented here.
- Feature verification, overrides, restrictions, technical clearances, and exception closure require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 17. Privacy and Guest Communication

- Guest accessibility requests and personal details remain governed by 0065, CRM, and privacy rules under 0081.
- Store only the minimum operational details required to fulfil the request safely.
- Avoid unnecessary diagnosis, medical history, or sensitive detail in room-level notes.
- Limit feature-level guest requirement access to authorized staff with a legitimate service need.
- Guest-facing communication must be respectful, discreet, and clear about verified capability and limitations.
- Apply approved communication preferences under 0078 and 0081.
- Do not infer a disability or health condition from a room request or equipment use.
- Do not expose one guest's accessibility requirements to other guests.

## 18. Reporting

Potential reports include:
- Verified bathroom accessibility features by property and physical room.
- Inspection status and upcoming inspection requirements.
- Feature availability, temporary restrictions, and maintenance exceptions.
- Guest request fulfilment and room-match exceptions, using minimized data.
- Defects, work orders, and time to authorized clearance using Maintenance data.
- Emergency assistance device test status where such devices exist.
- Repeat safety findings and corrective actions.
- Equipment replacement and maintenance trends.

BI & Executive Reporting (0043) owns official KPI definitions. Do not use reports to profile guests or infer disability prevalence. Do not claim legal accessibility compliance from the presence of feature records alone.

## 19. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit room capability changes, verification, inspection, guest-request handoffs, restrictions, maintenance clearances, and exception closure.
- Apply data minimization, classification, retention, and access controls under 0045 and 0081.
- Do not use bathroom cameras, microphones, facial recognition, or guest activity tracking.
- Do not record continuous monitoring of bathroom occupancy or guest movement.
- If approved evidence images are necessary for a technical inspection, restrict access, avoid capturing guests or personal belongings, and apply a defined retention period.
- Preserve historical feature and inspection records with correction reasons rather than silently overwriting them.

## 20. Integrations and Outage Handling

- Integrations with Accessibility, Reservations, Housekeeping, Maintenance, Safety, Facilities, Guest Portal, CRM, and Quality follow 0041.
- No equipment vendor, alarm provider, sensor, or emergency-response integration is selected or assumed.
- Failed integrations must not be represented as completed inspections, verified room capability, emergency-device tests, repairs, or room release.
- Use idempotent requests and reconciliation for retries to avoid duplicate work orders or status transitions.
- During platform outages, staff follow approved manual safety, inspection, room restriction, and guest-assistance procedures, then reconcile records after recovery.
- Emergency assistance procedures must not depend solely on the Web Application or network availability.

## 21. Explicit Exclusions

This decision does not authorize:
- Declaring a room legally or universally accessible based on a feature checklist alone.
- Inferring disability, diagnosis, or medical needs.
- Replacing Guest Accessibility, Housekeeping, Maintenance, Facilities, Safety, or Finance.
- Unverified grab-bar load ratings, equipment capacities, or slip-resistance claims.
- Unqualified installation, structural modification, or repair.
- Physical transfer or personal-care services outside approved staffing and training.
- Emergency-service integration or guaranteed emergency response.
- Bathroom cameras, microphones, movement tracking, or surveillance.
- Automatic guest charges for equipment use, damage, or missing items.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which actual rooms contain accessible bathroom features and the exact installed configuration.
2. The feature catalogue and approved guest-facing descriptions.
3. Any applicable dimensions, clearances, load ratings, manufacturer specifications, and evidence sources.
4. Which staff roles may verify features and what qualifications are required.
5. Inspection checklists, frequency, and responsible teams.
6. Grab-bar and shower-seat installation, testing, and maintenance standards.
7. Portable equipment cleaning, storage, issue/return, and availability procedures.
8. Slip-resistance and threshold inspection procedures.
9. Emergency call-device testing, monitoring ownership, and response procedures where devices exist.
10. Room matching and mismatch escalation with Guest Accessibility (0065) and Reservations (0022).
11. Room restriction and authorized return-to-service rules.
12. How feature faults affect room readiness and room moves.
13. Privacy controls for accessibility requirements and any approved inspection evidence.
14. Applicable local building, accessibility, fire, electrical, occupational safety, and consumer requirements.
15. Whether any future connected device or emergency integration is necessary and separately approved.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize accessibility certification, construction or structural modification, fixture procurement, installation, supplier selection, equipment load testing, emergency-service integration, new monitoring devices, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate qualified engineering, maintenance, safety, accessibility, quality, privacy, legal, and financial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Accessibility features are recorded and verified against the actual physical room.
2. A single feature or generic room label does not imply full accessibility or legal compliance.
3. Guest requirements are owned by 0065 and matched against verified room capability.
4. Maintenance (0015) owns technical equipment records, repairs, and return-to-service clearance.
5. Housekeeping (0019) owns cleaning, room setup, and visual readiness checks.
6. Safety (0021) owns incident and emergency governance.
7. Room moves trigger a new capability and readiness check.
8. Defects, temporary restrictions, and clearance decisions are traceable.
9. Emergency assistance devices are represented as available only after approved testing and response-path confirmation.
10. Sensitive guest information is minimized and access-controlled.
11. No surveillance, unsupported compliance claim, or automatic guest charge is introduced.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
