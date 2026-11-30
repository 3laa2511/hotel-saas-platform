# 0128 — Guest Room Doors, Frames, Hardware & Locking Systems Management

- **Status:** Approved product decision
- **Decision:** 0128
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0021 Security & Safety Management; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0040 UX, Accessibility & Personalization; 0070 Guest Room Key & Access Management; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0121 Guest Room Furniture Layout & Space Planning; 0122 Guest Room Interior Design, Finishes & Material Standards; 0126 Guest Room Walls, Wall Finishes & Decorative Wall Treatments
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled capability for documenting, specifying, inspecting, maintaining, repairing, and replacing guest-room doors, frames, hardware, and their physical locking components. The capability supports different property types and door configurations while preserving clear ownership boundaries between physical door assets, electronic access credentials, life-safety systems, maintenance, facilities, security, procurement, inventory, finance, and renovation.

This decision covers the physical door assembly and its installed hardware. Authorization to enter a room, credential issuance, key lifecycle, access events, and electronic access policies remain governed by Guest Room Key & Access Management (0070) and the applicable security controls.

## 2. Decision

The platform will support:
- A catalogue of door types, materials, dimensions, finishes, frames, and physical components.
- Room-, property-, and door-level records of specified and installed assemblies.
- Hinges, handles, closers, stops, seals, thresholds, viewers, and other physical hardware.
- Physical mechanical locksets and the hardware interfaces of electronic locks.
- Inspection of operation, condition, alignment, closure, and visible damage.
- Evidence-backed maintenance, adjustment, repair, and replacement workflows.
- Documentation of fire-door and other performance evidence where applicable.
- Coordination with electronic access, emergency egress, fire safety, accessibility, and building systems.
- Versioned standards, room-specific exceptions, and auditable approvals.

The platform must not treat the existence of a lock record as proof of secure access control, fire-door certification, safe egress, or regulatory compliance.

## 3. Scope and classification

### 3.1 Door types and physical assemblies

The catalogue may include:
- Guest-room entrance doors.
- Connecting doors between rooms or suites.
- Bathroom and internal room doors.
- Service or utility doors associated with a guest-room area where applicable.
- Sliding, hinged, folding, or other approved door configurations.
- Timber, metal, glass, composite, or other documented door materials.

The platform must distinguish the door leaf, frame, glazing, panels, and supporting building fabric. Structural openings, lintels, wall construction, and load-bearing components remain under qualified building and engineering documentation.

### 3.2 Frames, seals, and thresholds

The scope may include:
- Door frames, linings, architraves, and trims.
- Hinges and pivot hardware.
- Thresholds and transition details.
- Perimeter seals, acoustic seals, and weather seals where applicable.
- Drop seals and other door-bottom components.
- Vision panels and glazing interfaces.
- Documented installation and adjustment references.

The platform may record the intended performance of a seal or threshold only where supported by product and assembly evidence. It must not infer acoustic, smoke-control, weather, or fire performance from appearance alone.

### 3.3 Physical hardware

The catalogue may include:
- Handles, levers, knobs, pulls, and escutcheons.
- Hinges, pivots, closers, and door coordinators.
- Door stops, holders, restrictors, and kick plates.
- Peepholes/viewers and approved vision devices.
- Mechanical latch and lock hardware.
- Electronic-lock physical housings, strike plates, cylinders, and mounting components.
- Other approved accessories attached to the door assembly.

Physical hardware inventory and maintenance do not own access credentials, permissions, or the authoritative history of electronic access events.

## 4. Door and hardware standards

The company may define standards by property, building, floor, room type, door purpose, and individual door. A specification may include:
- Door type, operation, material, finish, colour, and design reference.
- Door leaf and frame dimensions, where measured or documented.
- Hardware set and component references.
- Hinge, closer, latch, and seal specifications.
- Glazing and vision-panel details where applicable.
- Manufacturer, supplier, model, product code, and warranty references.
- Installation, adjustment, inspection, and care instructions.
- Fire, smoke, acoustic, security, accessibility, or other evidence where relevant.
- Approved alternatives and prohibited substitutions.
- Version, approval status, effective dates, and approving role.

Measurements and performance claims must retain their source and verification status. The system must distinguish design intent, supplier-provided information, measured as-installed information, and unverified estimates.

## 5. Room and door assignment

Each managed door may have a stable identifier linked to its property, building, floor, room, and door purpose. Records may include:
- Door identifier and location.
- Expected specification and approved hardware set.
- Actual installed door, frame, and hardware components.
- Installation or replacement date where known.
- Supplier, product, batch, warranty, and work-order references.
- Inspection history, defects, adjustments, and repairs.
- Electronic-lock integration reference without exposing credentials or secrets.
- Approved deviations and acceptance records.

A room may contain multiple doors with different functions and security implications. The system must not assume that every door is a guest entrance or that every door uses the same access policy.

## 6. Physical locks and electronic access boundary

Mechanical locksets and the physical components of electronic locks may be documented and maintained in this capability. The authoritative lifecycle for keys, cards, mobile credentials if separately approved, access permissions, issuance, revocation, access events, and access policy remains in decision 0070.

The platform must:
- Link a physical lock or electronic-lock device to its relevant 0070 record.
- Avoid storing key secrets, PINs, credential payloads, cryptographic material, or unrestricted master-key details in ordinary door records.
- Distinguish a mechanical fault from an access-policy or credential issue.
- Route access incidents to Security and the authorized access-management workflow.
- Avoid granting access rights merely because a staff member can view or maintain a door asset.

No electronic lock vendor, communication protocol, mobile credential method, or integration provider is selected by this decision.

## 7. Door operation, adjustment, and inspection

Inspection workflows may assess:
- Smooth opening and closing.
- Correct alignment and clearances according to approved specifications.
- Hinge stability and visible fixing condition.
- Latch engagement and mechanical operation.
- Closer operation and controlled closing where installed.
- Handle, stop, seal, threshold, and viewer condition.
- Visible damage, corrosion, looseness, warping, or excessive wear.
- Unusual noise, friction, sticking, or failure to latch.
- Signs of forced entry or tampering requiring security escalation.

Inspection criteria and tolerances must come from approved manufacturer instructions, project specifications, and applicable professional guidance. The platform must not invent universal gap dimensions, closing forces, or acceptance tolerances.

## 8. Fire doors, emergency egress, and life safety

Where a door is designated as a fire-resisting, smoke-control, or other life-safety door, the platform may store:
- Door-set identity and approved assembly specification.
- Applicable certification or test evidence.
- Labels and traceability information.
- Required compatible hardware and seals.
- Inspection and maintenance records.
- Defects, impairment reports, corrective actions, and reinspection evidence.
- Responsible competent reviewer and approval history.

A fire-rated door's performance may depend on the complete tested or approved assembly, including leaf, frame, glazing, seals, hinges, closer, latch, and installation. Replacing one component with an unapproved alternative may invalidate the evidence.

The platform must not certify a fire door or determine legal compliance from a component catalogue. It must not allow routine operational convenience to override required emergency egress. Emergency release and escape behavior must follow the approved building design and applicable requirements. Any suspected obstruction, failure, or impairment must be escalated promptly through property safety procedures.

## 9. Accessibility, privacy, and guest safety

Door and hardware records may include verified accessibility-related characteristics, such as documented clear opening, handle type, threshold condition, and approved operating features. Suitability must be reviewed against the actual room, route, guest needs, and applicable requirements by qualified personnel.

Door viewers, glazing, and privacy features must be documented according to their actual installed function. The platform must not introduce cameras, microphones, facial recognition, or guest surveillance as part of this capability.

Bathroom privacy locks and emergency release arrangements, where installed, must be documented and maintained according to approved safety guidance. The platform must not expose guest room occupancy or access information to unauthorized roles.

## 10. Condition assessment and defect reporting

Authorized staff may record conditions such as:
- Scratched, chipped, dented, stained, or faded surfaces.
- Swelling, warping, delamination, corrosion, or water damage.
- Loose or damaged hinges, handles, closers, stops, or fixings.
- Door misalignment, sticking, rubbing, or failure to latch.
- Damaged, missing, or degraded seals.
- Cracked glazing, damaged vision panels, or loose glazing beads.
- Broken mechanical lock components.
- Electronic-lock hardware damage or visible tampering.
- Damaged thresholds or trip hazards.
- Suspected fire-door impairment or compromised egress.

Condition, severity, urgency, and operational impact must remain separate attributes. Findings follow Guest Room Condition Assessment & Defect Reporting (0118). A defect report does not itself change room readiness or reservation availability. Safety-critical issues must be escalated immediately according to approved property procedures.

## 11. Maintenance, repair, and replacement

Asset & Maintenance (0015) owns technical work orders and the canonical durable-asset lifecycle. The door capability may provide the door-specific context, component references, inspection checklists, and links to those work orders.

Maintenance records may include:
- Adjustment and lubrication where manufacturer-approved.
- Hinge, closer, handle, seal, latch, and frame repair.
- Replacement of damaged components with approved compatible parts.
- Electronic-lock physical hardware repair coordinated with decision 0070.
- Reinspection and return-to-service evidence.
- Recurring failure analysis and replacement recommendations.

No repair or replacement may compromise a certified assembly, emergency egress, accessibility, or security control. Where the correct replacement cannot be verified, the door must be escalated to a competent reviewer rather than fitted with an assumed equivalent component.

## 12. Integration and source-of-truth boundaries

- **0070 Guest Room Key & Access Management:** owns key/card/credential lifecycle, authorization policy, access events, and electronic access administration.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, technical maintenance work, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for hinges, handles, seals, locks, replacement doors, and other stocked components.
- **0016 Procurement & Supplier Management:** owns sourcing, supplier records, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine room presentation and readiness decisions; it does not certify lock security or fire-door compliance.
- **0021 Security & Safety:** owns security incidents, emergency procedures, and safety escalation.
- **0026 Facilities & Energy:** owns building infrastructure and related building-service coordination.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization, depreciation, and accounting entries.
- **0032 Quality Management & Standards:** may audit adherence to approved door and hardware standards and manage corrective actions.
- **0116 Guest Room Physical Asset Classification:** determines whether the door assembly or component is fixed building fabric, a durable movable asset, stock, or another managed category.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns the cross-functional room-condition and defect assessment process.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, contractor coordination, change control, room closure, and handover.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns design language and finish standards; this decision applies them to doors and visible hardware.
- **0126 Guest Room Walls, Wall Finishes & Decorative Wall Treatments:** owns wall finishes and decorative treatments around the opening, not the door assembly itself.

The platform must link records across these modules rather than create duplicate asset, stock, procurement, access-event, maintenance, or financial ledgers.

## 13. Roles, permissions, and audit

Group standards owners may publish portfolio door and hardware standards. Property teams may propose approved local variants. Housekeeping staff may record visible presentation issues within their permissions. Maintenance teams own technical diagnosis and physical repair. Security and access administrators own credential and access-policy actions. Qualified fire-safety, accessibility, engineering, and quality reviewers retain their respective approval responsibilities.

A person authorized to maintain a door is not automatically authorized to issue credentials, inspect access logs, override an access policy, or approve a fire-safety exception. Changes to standards, door assignments, lock-device links, and technical acceptance must be attributable and auditable. Existing role-scoped permissions, approval thresholds, and separation-of-duties rules continue to apply.

## 14. Privacy and information handling

Door records must describe company-managed physical assets and must not be used to track guest movements or create unauthorized occupancy profiles. Access credentials, secret keys, PINs, cryptographic material, and sensitive security configurations must not be stored in ordinary asset notes or exposed in general reports.

Photographs should focus on the door or defect and avoid identifiable guests or unnecessary personal information. Security-sensitive drawings, keying schedules, and access-system documents must follow approved restricted document access policies.

## 15. Reporting

Potential reports include:
- Door and hardware standards by property, building, room type, and door.
- Installed door assemblies and approved deviations.
- Doors with recurring faults, damage, or overdue inspections.
- Maintenance workload and replacement-part demand.
- Fire-door inspection status and unresolved impairments where applicable.
- Electronic-lock hardware faults linked to 0070 without exposing credentials.
- Accessibility-related door observations and pending qualified reviews.
- Warranty, supplier, and replacement history.
- Renovation work and outstanding door handover actions.

Reports must distinguish specified, installed, inspected, operational, secure, fire-compliant, and room-ready states. None may be inferred automatically from another.

## 16. Non-goals and explicit constraints

This decision does not:
- Select a door, lock, hardware, access-control, or integration vendor.
- Define universal door dimensions, clearances, closing forces, or fire ratings.
- Certify fire resistance, security, accessibility, or regulatory compliance based solely on platform records.
- Replace decision 0070 for keys, credentials, access policies, or access events.
- Authorize bypassing emergency egress, fire-door requirements, or security controls.
- Authorize storage of credential secrets in ordinary door records.
- Authorize structural opening changes, wall alterations, or building modifications without qualified approval.
- Authorize collection or tracking of guest personal belongings or movements.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 17. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Door assemblies and hardware can be managed by property, building, room, door purpose, and individual door.
2. Door leaf, frame, seals, threshold, mechanical hardware, and electronic-lock physical components are distinguishable.
3. Expected specifications can be compared with actual installed assemblies and approved exceptions.
4. Electronic access credentials, permissions, and events remain owned by decision 0070.
5. Fire-door, egress, accessibility, and performance claims require relevant evidence and qualified review.
6. Condition, severity, urgency, and room impact remain distinct.
7. Maintenance and replacement workflows preserve compatible hardware and approved assembly requirements.
8. Asset, inventory, procurement, security, maintenance, facilities, and finance records remain owned by their designated modules.
9. Room readiness is not automatically inferred from a door inspection.
10. Credential secrets and sensitive security details are protected from unauthorized access.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, construction, or deployment.

## 18. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
