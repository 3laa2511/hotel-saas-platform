# 0124 — Guest Room Curtains, Window Treatments & Soft Furnishings Management

- **Status:** Approved product decision
- **Decision:** 0124
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0023 Finance & Accounting Management; 0027 Laundry & Linen Management; 0040 UX, Accessibility & Personalization; 0102 Guest In-Room Lighting & Window Controls; 0116 Guest Room Physical Asset Classification; 0120 Guest Room Furniture, Fixtures & Equipment Lifecycle; 0121 Guest Room Furniture Layout & Space Planning; 0122 Guest Room Interior Design, Finishes & Material Standards
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled way to define, catalogue, specify, assign, inspect, maintain, clean, and replace guest-room curtains, window treatments, and related soft furnishings. The capability supports group-wide design consistency while allowing approved property, room-type, and individual-room variations.

The scope includes the fabric elements and their supporting hardware as distinct but related things. It must preserve the authoritative ownership of durable assets, stock, laundry, maintenance, housekeeping, procurement, and finance records in their existing modules.

## 2. Decision

The platform will support:
- Window-treatment standards and specifications by property, room type, and approved design concept.
- Curtains, sheers, blackout curtains, blinds, shades, valances, pelmets, tiebacks, and related fabric treatments.
- Soft furnishings associated with room presentation, such as decorative cushions, throws, bed runners, and other approved fabric accessories.
- Supporting tracks, rods, brackets, motors, and control interfaces as linked components with their own ownership classification.
- Fabric, lining, colour, dimensions, opacity, finish, care instructions, and performance attributes where verified.
- Room-level assignments, inspection findings, cleaning/repair/replacement workflows, and approved substitutions.
- Distinction between manual window treatments and motorized systems.

The decision does not assume that every room has every treatment, that all fabrics are washable by the same method, or that a decorative or blackout product meets a fire, accessibility, acoustic, thermal, or other regulatory standard without suitable evidence.

## 3. Scope and classification

### 3.1 Window treatments

The catalogue may include:
- Sheer curtains and privacy curtains.
- Blackout or room-darkening curtains and linings.
- Roller, Roman, Venetian, vertical, and other blinds or shades.
- Valances, pelmets, decorative side panels, and tiebacks.
- Tracks, rods, brackets, supports, and other mounting hardware.
- Motorized tracks, motors, switches, remotes, and control interfaces where installed.

The record must identify what is actually installed in a room, what is specified as the design standard, and what is merely a proposed option.

### 3.2 Soft furnishings

The scope may include:
- Decorative cushions and cushion covers.
- Throws and bed runners.
- Fabric accessories used for room styling.
- Other approved, removable fabric elements that are not part of the guest's personal belongings.

Bed sheets, towels, robes, blankets, duvets, and other operational linen remain governed by Laundry & Linen Management (0027) and the relevant Housekeeping processes. The presence of a textile in a room does not by itself determine its ownership module; classification follows decision 0116.

### 3.3 Supporting hardware and automation

Tracks, rods, brackets, and fixed mounting components must be classified under the physical-asset model. Durable hardware may be registered as an asset under Asset & Maintenance (0015); stock held for replacement remains under Inventory (0017).

Motorized curtain or blind operation is related to Guest In-Room Lighting & Window Controls (0102). This decision defines the physical treatment, textile specification, and maintenance relationship; 0102 governs the guest-facing control capability and its approved automation behavior.

## 4. Standards, specifications, and design variants

The company may define group standards and reusable specifications, with controlled variations by property, room type, or individual room. A specification may record:
- Treatment type and intended function.
- Fabric composition and supplier reference where known.
- Colour, pattern, texture, weave, finish, and approved sample reference.
- Dimensions and measurement method, including whether values are measured, supplier-provided, estimated, or pending verification.
- Lining type, opacity, and intended light-control outcome.
- Weight and installation requirements where documented.
- Cleaning, laundering, pressing, repair, and storage instructions supplied by a qualified source.
- Relevant test reports, certifications, or compliance evidence, including issuing body, scope, and validity where applicable.
- Approved alternatives, restrictions, and substitution conditions.
- Version, status, effective dates, and approval history.

No generic measurement, fabric-performance, fire-rating, or installation requirement is to be treated as a universal standard. Applicable requirements must be established by competent reviewers for the relevant property and jurisdiction.

## 5. Room assignment and actual installation

The platform should associate the approved treatment specification with a room type or individual room and record the actual installed configuration. Room-specific records may include:
- Window or opening reference and location.
- Treatment type, fabric, lining, colour, and dimensions.
- Number of panels or units where relevant.
- Hardware and mounting arrangement references.
- Installation or replacement date and responsible work record.
- Actual-versus-standard differences and approved exception.
- Reference photographs of the treatment itself, excluding guests and their belongings.

Room assignment is not proof of physical installation. Installation acceptance must be separately recorded by the responsible role, and any safety-critical or technical concern must be referred for qualified assessment.

## 6. Light, privacy, and guest comfort

The intended function may be described using controlled terms such as decorative, light filtering, room darkening, blackout-intended, privacy, or shading. Such descriptions are design intent, not a guarantee of measured performance.

Guest-facing preferences or requests concerning curtains may be handled through the appropriate guest-service workflow. Staff must not promise complete darkness, soundproofing, thermal performance, or privacy outcomes unless supported by verified product and installation evidence.

Window treatments must not obstruct required emergency egress, safety equipment, ventilation, access panels, or other building functions. Any conflict must be escalated to the responsible technical or safety team.

## 7. Cleaning, laundry, and care lifecycle

The system must preserve the difference between:
- Routine room presentation and spot checks.
- Scheduled cleaning or maintenance of installed curtains and blinds.
- Removal and return of detachable textiles for laundering or specialist cleaning.
- Repair, alteration, re-lining, and replacement.
- Temporary removal during maintenance, renovation, or room closure.

Housekeeping (0019) owns room presentation tasks and readiness. Laundry & Linen (0027) owns textile processing where the item is within its operational scope. Maintenance (0015) owns technical work on durable hardware, fixtures, motors, and installation defects. Work instructions must follow the product's documented care requirements; the platform must not infer a safe wash temperature, chemical, or cleaning method.

## 8. Inspection, condition, and exceptions

Authorized staff may record findings such as:
- Clean and acceptable.
- Stained, soiled, or odorous.
- Torn, frayed, faded, discoloured, or otherwise deteriorated.
- Missing, incorrectly fitted, or incorrectly sized.
- Damaged, loose, obstructed, or malfunctioning hardware.
- Blind, track, or motor operation fault.
- Privacy or light-control concern reported by a guest.
- Potential fire, electrical, falling-object, or other safety concern.

Condition severity, operational urgency, and room impact must remain separate attributes. A finding does not automatically change room readiness or reservation inventory. Housekeeping and the responsible technical team determine operational impact through their own workflows.

## 9. Replacement, alteration, and approved substitutions

Replacement or alteration must reference the applicable room standard and record the reason, proposed item, review, approval, effective date, and affected rooms. A substitute must not silently become the new standard.

Where an original fabric or component is unavailable, the responsible design owner may review alternatives using documented samples and specifications. Technical, safety, legal, procurement, and financial approvals remain with the appropriate roles. Changes that form part of a wider refurbishment must follow Guest Room Refurbishment & Renovation Management (0119).

## 10. Integration and source-of-truth boundaries

- **0116 Guest Room Physical Asset Classification:** determines whether an item is a fixed fixture, durable movable asset, consumable/stock item, reusable textile, room capability, or guest-owned belonging.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns the broader interior design language and material standards; this decision applies those standards to window treatments and soft furnishings.
- **0121 Guest Room Furniture Layout & Space Planning:** provides room layout and opening/placement context; it does not own textile care or treatment lifecycle.
- **0102 Guest In-Room Lighting & Window Controls:** owns guest-facing control of motorized curtains, blinds, and window-related control capabilities where supported.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, maintenance work, technical condition, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities, receiving, transfers, issues, and counts for replacement materials or stocked items.
- **0016 Procurement & Supplier Management:** owns supplier onboarding, sourcing, requisitions, purchase orders, and receiving.
- **0027 Laundry & Linen:** owns applicable textile processing, laundry batches, quality checks, and outsourced laundry workflows.
- **0019 Housekeeping & Room Readiness:** owns cleaning, room presentation, task completion, and room-readiness decisions.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization policy, depreciation, and accounting entries.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, change control, contractor coordination, and renovation handover.

The platform must link records across these modules rather than create duplicate stock, asset, laundry, or accounting ledgers.

## 11. Roles and controls

- Group design owners define group standards and permitted variants.
- Property operations and housekeeping teams record room-level condition and presentation findings within their permissions.
- Laundry teams record textile processing outcomes for items assigned to their workflow.
- Maintenance teams manage hardware, mounting, motor, and technical defects.
- Procurement and Finance retain their respective approval and transaction responsibilities.
- Safety, Facilities, Legal, and Quality teams review matters within their competence.
- Role-based access, effective-dated approvals, audit history, and separation of duties apply.
- No staff member gains cross-property execution rights merely through functional reporting or design oversight.

## 12. Privacy and information handling

Records should describe company-managed room treatments and soft furnishings. The system must not catalogue, photograph, or track guest-owned clothing, luggage, or other personal belongings. Reference images should focus on the relevant window treatment or room feature and avoid capturing identifiable guests or unnecessary personal information.

Supplier specifications, test reports, contracts, and other supporting documents must follow the approved private document-management and access-control policies. Public file URLs are not assumed.

## 13. Reporting

Potential reports include:
- Treatment specifications and approved variants by property and room type.
- Rooms with missing, damaged, outdated, or non-standard treatments.
- Cleaning, specialist-care, repair, and replacement workload.
- Hardware and motor faults linked to maintenance work orders.
- Approved substitutions and pending design decisions.
- Supplier, material, and documented test-evidence references.
- Textile processing status where integrated with Laundry & Linen.

Reports must distinguish specified, installed, inspected, clean, functional, and room-ready states; one must not be inferred from another.

## 14. Non-goals and explicit constraints

This decision does not:
- Select a fabric, blind, motor, or automation vendor.
- Require motorization or smart control in every room.
- Replace the controls and automation capability defined in 0102.
- Replace the asset, inventory, procurement, laundry, maintenance, housekeeping, or finance source of truth.
- Guarantee blackout, privacy, acoustic, thermal, fire, or accessibility performance without verified evidence.
- Authorize structural, electrical, or building modifications without appropriate technical approval.
- Authorize collection or tracking of guest personal belongings.
- Authorize native Android or iOS applications; all staff workflows remain in the single responsive browser-based Web Application.

## 15. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Window treatments and soft furnishings can be specified and varied by property, room type, and room.
2. Measured, estimated, supplier-provided, and unverified dimensions are distinguishable.
3. Intended standards can be compared with actual room installations and approved exceptions.
4. Curtains, blinds, supporting hardware, motors, and removable textiles can be classified and linked to their proper owning modules.
5. Cleaning and laundry instructions are evidence-based and are not inferred by the platform.
6. Motorized control behavior remains within decision 0102.
7. Missing, damaged, dirty, unsafe, or malfunctioning items can be routed to the appropriate operational workflow.
8. Room readiness remains owned by Housekeeping and is not automatically inferred from a treatment inspection.
9. Guest personal belongings are excluded from records and imagery.
10. All workflows remain available through the responsive Web Application.
11. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, installation work, or deployment.

## 16. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, installation work, or production deployment. Those require separate planning, review, and explicit approval.
