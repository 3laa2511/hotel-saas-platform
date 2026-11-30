# 0125 — Guest Room Flooring, Rugs & Floor Coverings Management

- **Status:** Approved product decision
- **Decision:** 0125
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0040 UX, Accessibility & Personalization; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0121 Guest Room Furniture Layout & Space Planning; 0122 Guest Room Interior Design, Finishes & Material Standards; 0124 Guest Room Curtains, Window Treatments & Soft Furnishings
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled product capability for defining, documenting, inspecting, maintaining, cleaning, repairing, and replacing guest-room floor finishes and floor coverings. The capability must support different building types, room categories, property standards, and room-specific exceptions without assuming a single flooring solution across the portfolio.

This decision covers both fixed floor finishes and removable or replaceable coverings, while preserving the authoritative ownership of assets, inventory, housekeeping, maintenance, facilities, finance, and renovation records in their respective modules.

## 2. Decision

The platform will support:
- A catalogue of floor finish and floor-covering types, materials, colours, patterns, textures, dimensions, and documented product specifications.
- Property-, building-, floor-, room-type-, and room-level flooring standards.
- Room-level records of installed finishes and removable coverings.
- Rugs, runners, mats, carpets, fitted carpet, and other approved floor coverings.
- Edge transitions, skirting/baseboards, thresholds, trims, and related floor-interface details.
- Inspection of visible condition, cleanliness, damage, and reported hazards.
- Cleaning and care instructions based on verified material/manufacturer guidance.
- Maintenance, repair, replacement, and renovation handoffs.
- Evidence and review records for slip resistance, fire performance, accessibility, and other relevant requirements where applicable.

The platform must not infer regulatory compliance, measured slip resistance, fire rating, acoustic performance, or accessibility suitability from a product name, material category, photograph, or supplier marketing statement.

## 3. Scope and classification

### 3.1 Fixed floor finishes

Examples may include:
- Ceramic and porcelain tile.
- Natural stone, including marble and granite.
- Engineered or solid wood flooring.
- Laminate flooring.
- Vinyl and resilient floor coverings.
- Polished concrete and other hard finishes.
- Fitted carpet and permanently installed textile flooring.
- Other property-approved floor systems.

The catalogue may describe finish, surface texture, pattern, colour, thickness, installation system, grout or joint specification, and supplier references when known and verified.

### 3.2 Removable floor coverings

Examples may include:
- Area rugs and decorative rugs.
- Runners.
- Door mats and protective mats.
- Removable carpet sections or carpet tiles where operationally managed as replaceable components.
- Other approved removable coverings.

The platform must distinguish a removable rug from a fixed floor finish. A rug can be a durable movable asset, stock item, or other classified item according to decision 0116 and the company's asset policy. Its physical placement does not make it part of the fixed building fabric.

### 3.3 Interfaces and accessories

Related elements may include skirting/baseboards, thresholds, transition strips, stair nosings where relevant to a room entrance, edge trims, expansion joints, and floor-protection components. Their classification must follow the physical asset model and relevant maintenance responsibilities.

## 4. Flooring standards and specifications

The platform may define approved flooring specifications by property, building, room type, zone, and individual room. A specification may include:
- Material and product family.
- Manufacturer and supplier references, if known.
- Colour, pattern, texture, finish, and sample reference.
- Product dimensions, thickness, and installation build-up where documented.
- Subfloor and preparation requirements where supplied by qualified design documentation.
- Grout, joint, adhesive, underlay, or transition details where applicable.
- Manufacturer care and cleaning guidance.
- Documented slip-resistance, fire-performance, acoustic, emissions, or other test evidence when relevant.
- Warranty, batch, installation, and maintenance references.
- Approved alternatives and substitution restrictions.
- Version, approval status, effective date, and approving role.

Measured dimensions must be distinguished from estimates, supplier-provided dimensions, and unverified information. The platform must preserve the source and date of material specifications and test evidence.

## 5. Room assignment and as-installed records

Each applicable room may reference its expected floor specification and record the actual installed finish or removable covering. The record may include:
- Room and floor-zone reference.
- Flooring type and catalogue/specification reference.
- Installed date and responsible work order or project.
- Dimensions or coverage where measured and operationally useful.
- Installation method reference and supporting documentation.
- Condition and inspection history.
- Deviations from the approved standard and their approval.
- Replacement or repair history.

The system must distinguish design intent, approved specification, procurement, delivery, installation, inspection, and acceptance as separate lifecycle facts. A catalogue selection or purchase order is not proof that the floor was installed correctly.

## 6. Rugs and floor-covering placement

For removable coverings, the platform may record:
- Intended room or zone placement.
- Approximate or measured dimensions, with source and confidence.
- Orientation and relationship to furniture or circulation paths.
- Approved underlay or anti-slip accessory where specified.
- Cleaning and rotation schedule where applicable.
- Storage or temporary-removal status.
- Condition, replacement, and room reassignment history.

Placement guidance must not be treated as a certified accessibility or safety assessment. Staff must escalate trip, obstruction, instability, or other safety concerns to the responsible qualified team.

## 7. Cleaning and care

Care workflows must be based on documented material and manufacturer instructions. They may cover:
- Routine sweeping, vacuuming, and approved surface cleaning.
- Spot treatment and stain response.
- Specialist carpet or upholstery-equipment cleaning where relevant.
- Polishing, sealing, or other specialist treatment where appropriate.
- Drying and re-entry guidance when supplied by qualified instructions.
- Temporary removal or protection during maintenance or renovation.

Housekeeping (0019) owns routine room cleaning and presentation tasks. Laundry & Linen (0027) owns textile processing for items within its scope, but fixed floor finishes and many fitted coverings are not automatically laundry items. The platform must not prescribe chemicals, temperatures, abrasive methods, or cleaning techniques without reliable material-specific instructions.

## 8. Condition assessment and defect reporting

Authorized staff may record conditions such as:
- Clean and acceptable.
- Stained, soiled, or odorous.
- Scratched, chipped, cracked, faded, or discoloured.
- Loose, lifted, warped, swollen, or uneven.
- Missing grout, damaged joints, or deteriorated sealant.
- Torn, frayed, worn, or damaged carpet/rug.
- Loose or curled edges, unstable transitions, or displaced mats.
- Water ingress, dampness, suspected mould, or persistent odour.
- Suspected trip, slip, sharp-edge, or other safety hazard.

Condition, severity, urgency, and operational impact must be separately recorded. The defect process follows Guest Room Condition Assessment & Defect Reporting (0118). A reported issue does not automatically mark a room unavailable or ready; the authorized operational workflow determines the impact.

## 9. Slip resistance, fire performance, and accessibility evidence

Where relevant to a property or jurisdiction, the platform may store evidence relating to:
- Slip-resistance testing and the precise test method, conditions, and applicable product.
- Fire classification or reaction-to-fire documentation.
- Accessibility-related floor transitions, surface stability, level changes, and clear circulation.
- Acoustic or other performance claims where the project requires them.

The platform must record the scope, issuer, date, validity, and limitations of evidence where available. It must not convert a supplier claim or a generic material label into a compliance assertion. Regulatory interpretation and technical acceptance require competent professionals and the applicable local requirements.

Rugs, mats, transitions, and floor coverings must not obstruct doors, emergency egress, mobility routes, required clearances, or installed safety equipment. Any concern must be referred to the responsible safety, accessibility, facilities, or engineering reviewer.

## 10. Water, moisture, and environmental concerns

Water ingress, leaks, condensation, dampness, persistent moisture, and suspected mould must be routed to Facilities & Energy (0026), Asset & Maintenance (0015), and other responsible teams according to the underlying cause. Housekeeping may record visible observations but must not be expected to diagnose structural or building-services causes.

The platform may link a flooring defect to a room condition assessment, maintenance work order, incident, or renovation project. It must not treat surface cleaning as resolution of an unresolved moisture or building defect.

## 11. Repair, replacement, and renovation

Repairs and replacements must record the affected room or zone, existing specification, proposed solution, reason, approval, work order or project reference, and completion/acceptance evidence.

Where the flooring work forms part of a wider refurbishment, it must follow Guest Room Refurbishment & Renovation Management (0119), including room closure, reservation protection, contractor controls, change approvals, inspection, and handover. Substitutions must not silently become a new property standard.

## 12. Integration and source-of-truth boundaries

- **0116 Guest Room Physical Asset Classification:** determines whether a floor element is a fixed building fixture, durable movable asset, consumable/stock item, reusable textile, room capability, or guest-owned belonging.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns the broader design language, colour and material standards; this decision applies those standards to floor finishes and coverings.
- **0121 Guest Room Furniture Layout & Space Planning:** provides room layout and circulation context; it does not own flooring material lifecycle.
- **0124 Guest Room Curtains, Window Treatments & Soft Furnishings:** covers window treatments and soft furnishing textiles; this decision covers floor finishes and floor coverings.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, maintenance work, technical condition, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for replacement tiles, materials, rugs, underlays, and other stocked items.
- **0016 Procurement & Supplier Management:** owns sourcing, supplier processes, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine room cleaning, presentation tasks, and room-readiness decisions.
- **0026 Facilities & Energy:** owns building-level infrastructure and environmental causes such as leaks and moisture sources.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization policy, depreciation, and accounting entries.
- **0032 Quality Management & Standards:** may audit adherence to approved standards and manage findings and corrective actions.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns the cross-functional room-condition and defect assessment process.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, change control, contractor coordination, and renovation handover.

The platform must link records across these modules rather than create duplicate asset, stock, procurement, maintenance, or accounting ledgers.

## 13. Roles, permissions, and audit

Group design owners may publish portfolio-level material standards. Property teams may propose and document local variants. Housekeeping staff may record cleanliness and visible condition within their permissions. Maintenance and Facilities teams own technical diagnosis and work execution. Safety, accessibility, quality, procurement, and finance reviewers retain their respective responsibilities.

Changes to an approved standard, room assignment, or technical acceptance must be attributable and auditable. Functional oversight does not automatically grant cross-property execution rights. Existing approval thresholds, separation of duties, and role-scoped access continue to apply.

## 14. Privacy and information handling

Records should describe company-managed room flooring and coverings. The platform must not catalogue, photograph, or track guest-owned belongings. Reference images should focus on the relevant floor surface or covering and avoid identifiable guests or unnecessary personal information.

Supplier specifications, test reports, warranties, and work documents must follow the approved private document-management and access-control policies. Public file URLs are not assumed.

## 15. Reporting

Potential reports include:
- Flooring standards and installed materials by property, building, floor, and room type.
- Rooms with missing, damaged, worn, or non-standard floor coverings.
- Open floor-related defects by severity, urgency, and responsible team.
- Cleaning, specialist-care, repair, and replacement workload.
- Recurring moisture or water-ingress issues linked to flooring damage.
- Evidence records for relevant product-performance claims.
- Approved substitutions, pending reviews, and renovation-related flooring work.

Reports must distinguish specified, installed, inspected, clean, safe-to-use, and room-ready states. None may be inferred automatically from another.

## 16. Non-goals and explicit constraints

This decision does not:
- Select a flooring, carpet, rug, cleaning, or installation vendor.
- Establish universal material specifications, slip-resistance thresholds, or fire classifications.
- Certify regulatory compliance, accessibility, or safety based solely on platform records.
- Replace Asset & Maintenance, Inventory, Procurement, Housekeeping, Facilities, Finance, Quality, or Renovation source-of-truth workflows.
- Authorize structural work, waterproofing, electrical work, or building modifications without appropriate technical approval.
- Authorize collection or tracking of guest personal belongings.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 17. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Flooring specifications and approved variants can be managed by property, building, room type, and individual room.
2. Fixed finishes are distinguishable from removable rugs, mats, and other coverings.
3. Design specifications can be compared with actual installed conditions and approved exceptions.
4. Dimensions, performance claims, and test evidence retain their source and verification status.
5. Cleaning and care guidance is based on documented material-specific instructions.
6. Condition, severity, urgency, and room impact remain distinct.
7. Safety, slip, fire, accessibility, and moisture concerns can be routed to qualified teams.
8. Asset, stock, procurement, maintenance, facilities, and financial records remain owned by their designated modules.
9. Room readiness is not automatically inferred from a flooring inspection.
10. Guest personal belongings are excluded from records and imagery.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, construction, or deployment.

## 18. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
