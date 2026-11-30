# 0126 — Guest Room Walls, Wall Finishes & Decorative Wall Treatments Management

- **Status:** Approved product decision
- **Decision:** 0126
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0035 Legal Affairs & Contract Management; 0040 UX, Accessibility & Personalization; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0121 Guest Room Furniture Layout & Space Planning; 0122 Guest Room Interior Design, Finishes & Material Standards; 0123 Guest Room Artwork, Decorative Accessories & Styling; 0125 Guest Room Flooring, Rugs & Floor Coverings
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled capability to define, catalogue, approve, inspect, maintain, repair, and replace guest-room wall finishes and decorative wall treatments. The capability supports portfolio design standards while allowing documented property, room-type, and room-specific variations.

This decision covers the visible finish and decorative treatment applied to room walls and related wall surfaces. It does not replace building fabric, structural, moisture, electrical, fire-safety, asset, maintenance, procurement, inventory, finance, or renovation source-of-truth processes.

## 2. Decision

The platform will support:
- Wall paint systems, colours, textures, and decorative finishes.
- Wallpaper and other wall-covering products.
- Decorative wall panels, cladding, and approved surface treatments.
- Timber, stone, tile, metal, fabric, acoustic, and composite wall finishes where used.
- Mouldings, trims, borders, feature walls, and decorative surface details.
- Approved finish schedules and material samples by property and room type.
- Room-level records of specified and actually installed wall finishes.
- Inspection of visible condition and presentation, including damage and defects.
- Evidence-backed cleaning, maintenance, repair, and replacement instructions.
- Approval, versioning, and traceable deviations from group or property standards.

The platform must distinguish decorative finish information from the underlying wall construction and building services. A decorative panel record is not a structural drawing, fire certificate, acoustic certification, or proof of safe installation.

## 3. Scope and classification

### 3.1 Paint and applied finishes

The catalogue may include:
- Paint colour, product family, sheen, texture, and finish.
- Primer, coating, and finish-system references where documented.
- Decorative plaster, textured coatings, specialist paint effects, and similar treatments.
- Approved colour palettes and room-specific feature-wall schemes.
- Manufacturer care, touch-up, and repainting guidance.

The system must record the source and version of colour references. A colour name or screen rendering is not guaranteed to reproduce the physical finish exactly.

### 3.2 Wallpaper and wall coverings

The catalogue may include:
- Printed, patterned, textured, textile, vinyl, or other wall-covering products.
- Product and batch references where available.
- Pattern repeat, direction, matching, seam, and installation notes where documented.
- Approved adhesives and substrate requirements from the relevant technical specification.
- Cleaning and maintenance instructions.
- Replacement and discontinuation information.

### 3.3 Wall panels, cladding, and decorative elements

The scope may include:
- Decorative timber, stone, metal, laminate, fabric, and composite panels.
- Feature-wall cladding and surface overlays.
- Decorative mouldings, trims, borders, and framing.
- Non-structural decorative screens or wall-mounted design elements.
- Acoustic decorative panels where installed and appropriately specified.

Fixed building components and durable movable items must be classified according to decision 0116. The platform must not assume that a decorative panel is non-structural merely from its appearance; installation and building-fabric questions require qualified review.

### 3.4 Boundaries with other wall-mounted items

Artwork, mirrors, televisions, signage, and other mounted objects remain within their respective product or operational decisions. This decision may record the wall finish context and approved mounting constraints but does not take ownership of those objects or their lifecycle.

## 4. Wall finish standards and specifications

The platform may define group standards and approved variations by property, building, floor, room type, wall zone, and individual room. A specification may include:
- Finish category and intended use.
- Manufacturer, product family, supplier, and reference code where known.
- Colour code, sample reference, texture, sheen, pattern, and finish.
- Material composition and documented dimensions or thickness.
- Substrate preparation and application requirements where provided by qualified specifications.
- Adhesive, coating, sealant, or installation-system references where applicable.
- Cleaning, touch-up, repair, and replacement guidance from a reliable source.
- Relevant test reports, fire-performance evidence, emissions documentation, or other applicable certificates.
- Approved alternatives and prohibited substitutions.
- Version, approval status, effective dates, and approving role.

The system must distinguish measured, supplier-provided, estimated, and unverified information. It must not invent technical properties or treat marketing descriptions as verified evidence.

## 5. Room and wall-zone assignment

The platform may associate a wall-finish standard with a room type or individual room and, where useful, with a wall zone such as headboard wall, feature wall, entrance wall, bathroom-adjacent wall, or other documented location.

Room-level records may include:
- Room and wall-zone reference.
- Expected finish specification.
- Actual installed product and finish.
- Installation or last-renovation date where known.
- Reference sample, product batch, or work-order link where available.
- Condition and inspection history.
- Approved deviations, repair history, and replacement records.

The system must distinguish design intent, approved specification, procurement, delivery, installation, inspection, and acceptance. A selected catalogue product or purchase order does not prove installation or successful completion.

## 6. Colour, visual consistency, and property variation

Group design owners may define common palettes and visual principles. Each property may maintain approved local variants consistent with its property identity and operating requirements. Room-specific exceptions must be explicit, versioned, and approved under the company's authority matrix.

Reference images and digital colour previews are supporting design aids only. Final physical acceptance must use the appropriate sample or documented inspection method defined by the responsible design team. The system must retain the reference standard used for a decision so that later revisions do not silently rewrite historical room records.

## 7. Cleaning, care, and maintenance

Care instructions must be based on the actual material and manufacturer guidance. Workflows may cover:
- Routine dusting and surface cleaning.
- Approved spot-cleaning methods.
- Stain treatment and specialist cleaning.
- Paint touch-ups and repainting.
- Wallpaper seam, edge, or surface repair.
- Panel, trim, and cladding inspection.
- Planned replacement or removal during refurbishment.

Housekeeping (0019) owns routine room cleaning and presentation tasks. Asset & Maintenance (0015) owns technical diagnosis and work orders for fixed assets and building-related defects. The platform must not prescribe cleaning chemicals, solvents, abrasive tools, or repair methods without verified material-specific guidance.

## 8. Condition assessment and defect reporting

Authorized staff may record observations such as:
- Clean and acceptable.
- Scuffed, scratched, stained, or marked.
- Paint peeling, bubbling, fading, or discolouration.
- Wallpaper lifting, tearing, bubbling, seam separation, or pattern damage.
- Cracked, loose, warped, chipped, or damaged wall panels or trims.
- Dampness, water staining, suspected mould, or persistent odour.
- Surface irregularity or visible substrate exposure.
- Suspected loose mounting, falling-object risk, sharp edge, or other safety concern.

Condition, severity, urgency, and operational impact must remain separate attributes. The process follows Guest Room Condition Assessment & Defect Reporting (0118). A wall-finish observation does not automatically change room readiness or reservation availability.

## 9. Moisture, substrate, and building-fabric concerns

Water ingress, leaks, condensation, dampness, suspected mould, substrate deterioration, cracks, and recurring finish failure must be routed to Facilities & Energy (0026), Asset & Maintenance (0015), and other qualified teams according to the underlying issue.

Housekeeping staff may record visible observations but must not be expected to diagnose structural, plumbing, waterproofing, or building-envelope causes. Repainting or covering a visible symptom must not be treated as resolution of an unresolved underlying defect.

## 10. Fire, acoustic, health, and installation evidence

Where relevant, the platform may store documentation relating to:
- Fire performance of wall-covering and panel materials.
- Smoke or emissions test evidence where applicable.
- Acoustic performance claims and their test scope.
- Installation and fixing requirements.
- Indoor-air or chemical-emissions documentation.
- Other jurisdiction- or project-specific technical requirements.

Each evidence record should identify the issuer, product or assembly tested, method, date, validity, and limitations where known. The platform must not claim regulatory compliance or suitability merely because a document is attached. Qualified reviewers must determine applicability to the actual installation and jurisdiction.

No wall drilling, cutting, penetration, concealed-service work, structural alteration, or installation of heavy panels is authorized by this decision. Such work requires the relevant technical approvals and controlled work process.

## 11. Replacement, alterations, and renovation

Changes to wall finishes must record the affected room or zone, existing specification, reason, proposed replacement, approvals, work reference, and completion evidence. Approved substitutions must not silently become the new standard.

Where work is part of a wider refurbishment or renovation, decision 0119 governs project scope, room closure, reservation protection, contractor controls, change approvals, inspection, and handover. Any changes affecting electrical, plumbing, fire, structural, or other building systems must be reviewed by the competent team.

## 12. Integration and source-of-truth boundaries

- **0116 Guest Room Physical Asset Classification:** determines whether an element is a fixed building fixture, durable movable asset, consumable/stock item, reusable textile, room capability, or guest-owned belonging.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns the overall interior design language and material standards; this decision applies them to wall surfaces and decorative treatments.
- **0123 Guest Room Artwork, Decorative Accessories & Styling:** owns artwork and decorative accessories; this decision records wall-finish context but does not take ownership of the artwork or accessory itself.
- **0125 Guest Room Flooring, Rugs & Floor Coverings:** owns floor finishes and floor coverings; this decision is limited to wall surfaces and treatments.
- **0121 Guest Room Furniture Layout & Space Planning:** provides room layout and placement context; it does not own wall-finish material lifecycle.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, technical condition, maintenance work, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for paint, wallpaper, panels, repair materials, and other stocked items.
- **0016 Procurement & Supplier Management:** owns sourcing, suppliers, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine cleaning, room presentation, and readiness decisions.
- **0026 Facilities & Energy:** owns building infrastructure and underlying moisture, leak, ventilation, or environmental causes.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization, depreciation, and accounting entries.
- **0032 Quality Management & Standards:** may audit adherence to approved finish standards and manage corrective actions.
- **0035 Legal Affairs & Contract Management:** reviews relevant material, licensing, contractor, and contractual issues.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns the cross-functional room-condition and defect assessment process.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, change control, contractor coordination, and renovation handover.

The platform must link records across these modules rather than create duplicate asset, inventory, procurement, maintenance, or financial ledgers.

## 13. Roles, permissions, and audit

Group design owners may publish portfolio finish standards. Property design or operations leads may propose local variations. Housekeeping staff may record visible cleanliness and presentation findings within their permissions. Maintenance and Facilities teams own technical diagnosis and work execution. Quality, Safety, Procurement, Finance, and Legal reviewers retain their respective responsibilities.

Changes to approved standards, room assignments, and technical acceptance must be attributable and auditable. Functional oversight does not automatically grant cross-property execution rights. Existing role-scoped permissions, approval thresholds, and segregation-of-duties rules continue to apply.

## 14. Privacy and information handling

Records must describe company-managed room finishes and building surfaces. They must not be used to catalogue, photograph, or track guest-owned belongings. Reference photographs should focus on the wall finish and avoid identifiable guests or unnecessary personal information.

Supplier specifications, technical reports, samples, warranties, and contractor documents must follow approved private document-management and access-control policies. Public file URLs are not assumed.

## 15. Reporting

Potential reports include:
- Approved wall-finish standards and variants by property, building, room type, and wall zone.
- Rooms with non-standard, damaged, or deteriorated wall finishes.
- Open defects grouped by severity, urgency, and responsible team.
- Cleaning, touch-up, repair, and repainting workload.
- Recurring moisture or substrate issues linked to finish failure.
- Product and test-evidence references.
- Approved substitutions, pending design approvals, and renovation-related work.

Reports must distinguish specified, installed, inspected, clean, technically accepted, and room-ready states. One must not be inferred from another.

## 16. Non-goals and explicit constraints

This decision does not:
- Select a paint, wallpaper, panel, adhesive, or contractor vendor.
- Define universal colour, material, fire, acoustic, emissions, or installation standards.
- Certify regulatory compliance or building safety based solely on platform records.
- Replace asset, inventory, procurement, housekeeping, facilities, finance, quality, legal, or renovation source-of-truth workflows.
- Authorize structural changes, wall penetrations, concealed-service work, or building modifications without qualified approval.
- Authorize collection or tracking of guest personal belongings.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 17. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Wall-finish specifications and approved variants can be managed by property, building, room type, wall zone, and individual room.
2. Paint, wallpaper, panels, cladding, trims, and decorative wall treatments can be catalogued without conflating them with artwork or mounted equipment.
3. Design standards can be compared with actual installed finishes and approved exceptions.
4. Product claims, dimensions, samples, and technical evidence retain their source and verification status.
5. Cleaning and repair instructions are based on material-specific guidance.
6. Visible condition, severity, urgency, and room impact remain distinct.
7. Moisture, substrate, installation, fire, acoustic, and other technical concerns can be routed to qualified teams.
8. Asset, stock, procurement, maintenance, facilities, and financial records remain owned by their designated modules.
9. Room readiness is not automatically inferred from a wall-finish inspection.
10. Guest personal belongings are excluded from records and imagery.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, construction, or deployment.

## 18. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
