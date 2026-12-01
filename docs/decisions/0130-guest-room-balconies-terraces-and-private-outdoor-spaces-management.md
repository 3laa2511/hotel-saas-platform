# 0130 — Guest Room Balconies, Terraces & Private Outdoor Spaces Management

- **Status:** Approved product decision
- **Decision:** 0130
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0021 Security & Safety Management; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0040 UX, Accessibility & Personalization; 0065 Guest Accessibility & Special Assistance Management; 0071 Guest In-Room Technology & Smart Room Management; 0101 Guest In-Room Climate & Environmental Comfort; 0102 Guest In-Room Lighting & Window Controls; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0120 Guest Room Furniture, Fixtures & Equipment Lifecycle; 0122 Guest Room Interior Design, Finishes & Material Standards; 0125 Guest Room Flooring, Rugs & Floor Coverings; 0128 Guest Room Doors, Frames, Hardware & Locking Systems; 0129 Guest Room Windows, Glazing, Frames & Window Hardware
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled capability for documenting, specifying, inspecting, maintaining, and managing balconies, terraces, patios, and other private outdoor spaces assigned to or directly associated with guest rooms. The capability supports different property types and outdoor configurations while preserving the authoritative ownership of structural building systems, waterproofing, drainage, safety, accessibility, assets, maintenance, housekeeping, procurement, inventory, finance, and renovation.

This decision covers the guest-facing private outdoor-space experience and its documented physical components. It does not constitute structural engineering approval, fall-protection certification, façade approval, or permission to use a space whose safety or operating status is uncertain.

## 2. Decision

The platform will support:
- A catalogue of private outdoor-space types and their documented capabilities.
- Assignment of balconies, terraces, patios, courtyards, and similar spaces to properties, buildings, rooms, or accommodation units.
- Recording of access arrangements, boundaries, dimensions, occupancy limits where professionally established, and approved use restrictions.
- Documentation of floors, finishes, drainage, barriers, railings, screens, doors, windows, and fixed outdoor fixtures.
- Management references for outdoor furniture, shade equipment, lighting, and guest amenities.
- Inspection of visible condition, cleanliness, damage, water accumulation, and reported hazards.
- Safety observations, defect escalation, maintenance, repair, and renovation records.
- Coordination with room inventory, reservations, housekeeping, accessibility, facilities, security, and guest services.
- Versioned standards, property variations, and auditable approvals.

The platform must not infer that an outdoor space is safe for use, structurally adequate, accessible, or compliant merely because it is listed as a room feature.

## 3. Scope and outdoor-space classification

### 3.1 Types of private outdoor spaces

The catalogue may include:
- Private balconies connected to guest rooms.
- Private terraces or roof terraces assigned to a room or unit.
- Ground-level patios and private gardens.
- Private courtyards or enclosed outdoor areas.
- Outdoor decks or platforms associated with accommodation units.
- Other documented private or restricted-use outdoor spaces.

The system must distinguish private, shared, restricted, staff-only, and public spaces. A space must not be presented as private merely because it is adjacent to a guest room. The assignment and access boundary must be verified by the property.

### 3.2 Space identity and room association

Each managed space may have a stable identifier linked to:
- Operating property and building.
- Floor, level, or external zone.
- Guest room, apartment, chalet, or accommodation unit.
- Space type and verified access route.
- Private/shared/restricted classification.
- Expected and actual physical features.
- Applicable inspection, maintenance, and safety records.

A room may have more than one outdoor area, and one outdoor area may be shared by multiple rooms or users. The model must represent these relationships explicitly rather than assume a one-to-one mapping.

## 4. Space boundaries, access, and permitted use

Records may describe:
- The physical boundary and access point.
- Door or window connection to the guest room.
- Privacy screens, partitions, and visual exposure.
- Whether access is guest-only, shared, staff-controlled, or restricted.
- Approved use hours or restrictions where the property has formally established them.
- Any documented limitations on occupancy, furniture, equipment, or activities.

Door and window assemblies remain governed by decisions 0128 and 0129. Access credentials and permissions remain governed by 0070. Security (0021) owns access-related incidents and safety escalation.

The platform must not create an access permission or imply that a guest is authorized to enter a shared or restricted space merely because the space appears in a guest-room record.

## 5. Structural safety, barriers, and fall protection

The platform may retain qualified documentation and inspection evidence for:
- Balustrades, railings, parapets, guards, and barriers.
- Barrier height, openings, anchorage, and other measured characteristics where documented by competent personnel.
- Structural support and attachment references.
- Glass barriers and their documented assembly.
- Gates, access restrictions, and child-safety features where installed.
- Defects, movement, corrosion, looseness, cracking, or suspected instability.

Structural adequacy, load capacity, fall-protection performance, and code compliance must be assessed by qualified professionals against the actual construction and applicable requirements. The platform must not invent universal barrier heights, loading values, permissible gaps, or occupancy limits.

Any suspected loose railing, unstable barrier, damaged glass guard, cracked support, or other fall hazard must trigger immediate escalation and restriction of access under approved property safety procedures. A room or outdoor space must not be marked safe based only on a housekeeping checklist.

## 6. Floors, surfaces, and weather exposure

The platform may document outdoor flooring and surface systems such as:
- Tile, stone, concrete, timber decking, composite decking, and other approved finishes.
- Outdoor rugs or removable mats where permitted.
- Surface transitions, thresholds, and edge details.
- Drainage slopes and visible drainage points as documented.
- Surface condition, wear, cracking, movement, staining, and slip observations.

The platform may record manufacturer guidance and qualified evidence related to slip resistance, weather exposure, cleaning, and durability. It must not claim a surface is slip-proof or safe in wet conditions without relevant evidence.

Indoor/outdoor thresholds and door interfaces must be coordinated with decisions 0128 and 0129. Flooring standards and room finish ownership remain linked to 0125 and 0122 as applicable.

## 7. Waterproofing, drainage, and water management

Records may include:
- Visible drains, outlets, channels, and drainage grates.
- Documented waterproofing system references.
- Inspection and maintenance history.
- Water pooling, slow drainage, overflow, leakage, dampness, and staining observations.
- Related defects affecting ceilings, walls, rooms below, or adjacent façades.
- Qualified inspection reports and repair evidence.

The platform must distinguish visible symptoms from confirmed root causes. Waterproofing membranes, concealed drainage, structural falls, façade interfaces, and below-surface defects require Facilities (0026), Asset & Maintenance (0015), and qualified specialists. Housekeeping observations do not certify waterproofing integrity.

## 8. Outdoor fixtures, furniture, and amenities

The platform may record fixed or movable items associated with the outdoor space, including:
- Built-in seating, benches, counters, and planters.
- Outdoor tables, chairs, loungers, and approved accessories.
- Shade structures, umbrellas, awnings, and canopies.
- Approved outdoor lighting and power fixtures.
- Planters and landscape features.
- Screens, partitions, and privacy elements.
- Other property-approved guest amenities.

Durable assets follow Asset & Maintenance (0015) and FF&E Lifecycle Management (0120). Consumable stock follows Inventory (0017). Outdoor textiles follow Laundry (0027) where applicable. Guest-facing automated lighting or supported controls remain under 0102 and 0071 as appropriate. Movable furniture must be suitable for the exposure conditions and secured or stored according to approved property procedures.

## 9. Weather, environmental exposure, and operating restrictions

The platform may record property-defined operating guidance for:
- High winds and storms.
- Heavy rain, flooding, and water accumulation.
- Extreme heat or cold.
- Dust, sand, or other local environmental conditions.
- Temporary closure for maintenance, safety, or cleaning.
- Restrictions on umbrellas, loose furniture, open flames, or other equipment.

Thresholds and closure decisions must come from approved property procedures and competent safety or facilities personnel. The system must not invent universal weather limits or automatically declare a space safe based on generic weather data.

## 10. Privacy, noise, and guest experience

The platform may document privacy characteristics such as visual screening, separation from neighboring rooms, and shared-space boundaries. It may also record guest-reported noise or nuisance issues and route them to the responsible team.

It must not introduce cameras, microphones, facial recognition, continuous occupancy tracking, or guest surveillance as part of this capability. Any approved security equipment remains subject to separate governance, legal review, and decision 0021.

Guest-facing descriptions must accurately distinguish private from shared outdoor spaces and must not promise views, privacy, quiet, accessibility, or exclusive use unless verified and approved.

## 11. Accessibility and inclusive use

The platform may retain verified information about:
- Step-free access and route characteristics.
- Door and threshold transitions.
- Clear circulation areas and turning space where measured.
- Surface conditions and known barriers.
- Accessible seating or other approved features.
- Any restrictions requiring guest assistance.

Accessibility suitability must be assessed against the complete route, door, outdoor space, and guest requirements by qualified personnel. Decision 0065 owns guest assistance and accessibility coordination. A feature label alone does not certify accessibility or legal compliance.

## 12. Housekeeping, inspection, and readiness

Housekeeping (0019) may own routine cleaning and presentation tasks for private outdoor spaces, including:
- Surface cleaning and removal of ordinary debris.
- Furniture arrangement and visible condition checks.
- Removal of leaves or visible obstructions from accessible areas.
- Reporting visible drainage issues, stains, damage, or hazards.
- Preparing the space for guest arrival according to approved checklists.

Technical inspection, repairs, waterproofing, structural review, and safety acceptance remain with the responsible specialist teams. Outdoor-space cleanliness does not imply structural safety, and a room must not be marked ready if a required safety restriction remains unresolved.

## 13. Condition assessment and defect reporting

Authorized staff may record visible observations such as:
- Cracked, loose, uneven, or damaged flooring.
- Slippery surfaces or trip hazards.
- Standing water, blocked drains, or overflow.
- Damaged, loose, corroded, or unstable barriers and railings.
- Cracked or damaged glass panels.
- Water ingress, dampness, or damage to adjacent rooms.
- Loose, damaged, or weathered outdoor furniture.
- Damaged shade structures, screens, lighting, or fixtures.
- Exposed wiring or other visible service hazards.
- Privacy or boundary defects.

Condition, severity, urgency, and operational impact must remain separate. Findings follow Guest Room Condition Assessment & Defect Reporting (0118). Safety-critical findings require immediate escalation. A defect record does not itself certify the space safe or automatically change reservation inventory.

## 14. Maintenance, repair, and temporary closure

Asset & Maintenance (0015) and Facilities (0026) own technical work orders and infrastructure repairs. Security & Safety (0021) owns safety incident escalation and relevant restrictions. Workflows may cover:
- Routine surface and fixture maintenance.
- Drainage inspection and clearing by authorized staff.
- Furniture repair, replacement, and securing.
- Barrier, railing, and glazing repair by qualified contractors.
- Waterproofing and façade repairs.
- Temporary closure and controlled reopening.
- Reinspection and evidence-backed acceptance.

The platform must preserve the reason, authority, scope, affected space, start/end status, guest impact, work reference, and reopening approval for restrictions. Staff must not remove barriers, bypass safety controls, or perform work at height without approved procedures and competent personnel.

## 15. Reservations, room features, and guest-facing descriptions

Reservations and Front Office (0022) remain the source of truth for room inventory, room assignment, and reservation lifecycle. The outdoor-space capability may supply verified room features and restrictions to booking and guest-facing descriptions.

The system must distinguish:
- A room with a private outdoor space.
- A room with access to a shared outdoor space.
- A room with no outdoor space.
- A space temporarily unavailable or restricted.
- A space whose configuration or access status has not been verified.

A room feature must not be marketed as private, exclusive, accessible, or available when the property records do not substantiate that claim. Temporary closure and material changes to room features must be communicated to Reservations and relevant guest-service workflows.

## 16. Integration and source-of-truth boundaries

- **0015 Asset & Maintenance:** owns canonical durable-asset identity, technical maintenance, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for replacement materials and consumables.
- **0016 Procurement & Supplier Management:** owns supplier sourcing, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine cleaning, presentation, and readiness decisions.
- **0021 Security & Safety:** owns safety incidents, emergency procedures, access-related escalation, and safety restrictions.
- **0022 Reservations & Front Office:** owns room inventory, assignment, reservation lifecycle, and room availability decisions.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization, depreciation, and accounting entries.
- **0026 Facilities & Energy:** owns building infrastructure, façade interfaces, waterproofing, drainage systems, and technical environmental investigation.
- **0032 Quality Management & Standards:** may audit compliance with approved property standards and corrective actions.
- **0065 Guest Accessibility & Special Assistance:** owns guest assistance and accessibility coordination.
- **0070 Guest Room Key & Access:** owns credentials and access permissions for controlled spaces where applicable.
- **0071 Guest In-Room Technology & Smart Room:** owns approved smart-room device capabilities, not structural safety or asset maintenance.
- **0101 Guest In-Room Climate & Environmental Comfort:** owns guest-facing climate controls and HVAC interactions.
- **0102 Guest In-Room Lighting & Window Controls:** owns supported guest-facing lighting and window-control capabilities.
- **0116 Guest Room Physical Asset Classification:** determines whether components are fixed building fabric, durable assets, stock, or another managed category.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns cross-functional condition and defect assessment.
- **0119 Guest Room Refurbishment & Renovation:** owns project scope, contractors, change control, room closure, and handover.
- **0120 Guest Room Furniture, Fixtures & Equipment Lifecycle:** owns FF&E lifecycle context for outdoor furniture and equipment.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns design language and material standards.
- **0125 Guest Room Flooring, Rugs & Floor Coverings:** owns floor finish standards and material lifecycle references.
- **0128 Guest Room Doors, Frames, Hardware & Locking Systems:** owns door assemblies and hardware.
- **0129 Guest Room Windows, Glazing, Frames & Window Hardware:** owns window assemblies and hardware.

The platform must link records across these modules rather than create duplicate asset, inventory, reservation, maintenance, safety, facilities, or financial ledgers.

## 17. Roles, permissions, and audit

Group standards owners may publish portfolio standards for outdoor-space types, furniture, finishes, and approved amenities. Property teams may propose local variations and record observations within their permissions. Housekeeping may complete routine cleaning and visible checks. Maintenance and Facilities teams own technical diagnosis and repairs. Security & Safety and qualified specialists retain their respective risk assessment, restriction, and acceptance responsibilities. Reservations owns guest inventory and room availability decisions.

A person authorized to clean a balcony is not automatically authorized to approve structural safety, remove a restriction, or reopen a closed terrace. Changes to space classification, access boundaries, occupancy restrictions, safety acceptance, and guest-facing feature descriptions must be attributable and auditable. Existing role-scoped access, approval thresholds, and separation-of-duties rules continue to apply.

## 18. Privacy and information handling

Records must describe company-managed spaces and assets. They must not be used to record or monitor guests' private activities. Photographs should focus on the space or defect and avoid identifiable guests or unnecessary personal information.

Building drawings, barrier details, restricted access routes, and security-sensitive layouts must follow approved private document-management and access-control policies. Guest-facing surfaces must not expose sensitive building or security information.

## 19. Reporting

Potential reports include:
- Private and shared outdoor spaces by property, building, room, and type.
- Verified guest-room features and access classifications.
- Open defects and safety restrictions by severity and responsible team.
- Drainage, water-ingress, and waterproofing issues.
- Barrier, railing, surface, and fixture inspection status.
- Outdoor furniture and amenity inventory references.
- Temporary closures, affected rooms, and reopening approvals.
- Maintenance workload, contractor activity, and renovation handover.
- Accessibility observations and pending qualified reviews.

Reports must distinguish documented, inspected, operational, safe, accessible, private, available, and room-ready states. None may be inferred automatically from another.

## 20. Non-goals and explicit constraints

This decision does not:
- Select a construction, waterproofing, railing, glazing, furniture, landscaping, or maintenance vendor.
- Define universal structural capacities, barrier heights, occupancy limits, or weather thresholds.
- Certify structural integrity, fall protection, waterproofing, accessibility, or regulatory compliance based solely on platform records.
- Replace the authoritative maintenance, facilities, security, reservation, or finance workflows.
- Authorize structural modifications, barrier removal, façade changes, or work at height without qualified approval.
- Authorize guest surveillance or collection of guest personal information through outdoor-space records.
- Assume every guest room has a balcony, terrace, or private outdoor area.
- Assume that a space is private, exclusive, safe, or accessible without verified evidence.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 21. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Outdoor spaces can be managed by property, building, room, zone, and individual space.
2. Private, shared, restricted, and public classifications are explicit and verified.
3. Structural barriers, surfaces, drainage, fixtures, furniture, and access arrangements are distinguishable.
4. Safety observations and restrictions can be recorded, escalated, and audited.
5. Structural, fall-protection, waterproofing, accessibility, and compliance claims require qualified evidence.
6. Housekeeping presentation checks remain separate from technical and safety acceptance.
7. Reservations receives verified room-feature and temporary-closure information without taking over technical ownership.
8. Asset, inventory, maintenance, facilities, safety, and finance records remain owned by their designated modules.
9. Room readiness and guest-facing claims are not inferred from incomplete or unverified outdoor-space records.
10. Sensitive building and guest information is protected.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, construction, or deployment.

## 22. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
