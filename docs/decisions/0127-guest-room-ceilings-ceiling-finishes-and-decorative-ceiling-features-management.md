# 0127 — Guest Room Ceilings, Ceiling Finishes & Decorative Ceiling Features Management

- **Status:** Approved product decision
- **Decision:** 0127
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0021 Security & Safety Management; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0040 UX, Accessibility & Personalization; 0101 Guest In-Room Climate & Environmental Comfort; 0102 Guest In-Room Lighting & Window Controls; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0122 Guest Room Interior Design, Finishes & Material Standards; 0126 Guest Room Walls, Wall Finishes & Decorative Wall Treatments
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled capability for defining, documenting, inspecting, maintaining, repairing, and replacing guest-room ceiling finishes and decorative ceiling features. The capability supports different property construction types, room categories, and approved design variations while preserving the authoritative ownership of building fabric, assets, maintenance, facilities, life-safety systems, procurement, inventory, finance, and renovation records.

This decision concerns ceiling surfaces, finish systems, and decorative features. It does not establish a structural engineering model or take ownership of lighting, HVAC, fire detection, sprinklers, access-control, or other building-service systems installed at or above the ceiling.

## 2. Decision

The platform will support:
- Ceiling-type and finish catalogues, including concrete, plaster, gypsum board, suspended, modular, and other documented ceiling systems.
- Paint, coatings, textures, decorative finishes, and ceiling cladding.
- Cornices, coves, mouldings, decorative beams, coffers, ceiling panels, and approved feature elements.
- Room- and zone-level records of expected and actual ceiling configurations.
- Access panels and service-access locations as documented coordination references.
- Inspection of visible condition, damage, moisture signs, and presentation.
- Evidence-backed care, repair, and replacement instructions.
- Coordination references for lighting, HVAC, fire detection, sprinklers, and other building services.
- Versioned standards, approved property variations, and traceable exceptions.

The platform must not imply that a decorative ceiling record is a structural assessment, fire-system inspection, electrical certification, or proof that required service clearances have been maintained.

## 3. Scope and classification

### 3.1 Ceiling substrates and systems

The catalogue may describe:
- Concrete or other structural ceiling surfaces as observed or documented.
- Plaster and plasterboard finishes.
- Gypsum-board ceilings and bulkheads.
- Suspended ceiling grids and modular ceiling systems.
- Removable or demountable ceiling tiles.
- Other documented ceiling assemblies used in the property.

The record must distinguish the visible finish from the substrate and supporting structure. Structural capacity, suspension design, load-bearing limits, and concealed construction details require authoritative technical documentation and qualified review.

### 3.2 Ceiling finishes and decorative features

The scope may include:
- Paint colours, sheen, texture, and coating systems.
- Decorative plaster and specialist surface finishes.
- Cornices, coves, mouldings, and perimeter details.
- Decorative ceiling panels, coffers, and non-structural visual features.
- Timber, metal, fabric, or composite decorative finishes where approved.
- Feature elements that are part of the room's interior design standard.

The catalogue may retain samples, product references, dimensions, finish schedules, supplier information, and documented care instructions.

### 3.3 Access panels and service interfaces

The platform may record the location and reference of ceiling access panels, removable tiles, inspection hatches, and service zones when supported by property documentation. These records support coordination and maintenance planning only.

The platform must not instruct unqualified staff to open service panels, enter ceiling voids, move suspended-ceiling components, or interact with electrical, HVAC, fire, or other building systems. Access and work remain subject to approved permits, isolation procedures, and competent personnel.

## 4. Ceiling standards and specifications

The company may define ceiling standards by property, building, floor, room type, room zone, and individual room. A specification may include:
- Ceiling system type and finish category.
- Manufacturer, product family, supplier, and reference code where known.
- Colour, texture, sheen, pattern, and sample reference.
- Documented dimensions, thickness, module size, and finish build-up.
- Substrate preparation and installation references where supplied by qualified documentation.
- Maintenance, cleaning, touch-up, and replacement guidance.
- Relevant fire-performance, acoustic, emissions, or other test documentation where applicable.
- Access-panel and service-coordination references.
- Approved alternatives, restricted substitutions, version, approval status, and effective dates.

The platform must distinguish verified measurements, supplier-provided values, estimates, and unknown details. It must not invent structural or technical properties.

## 5. Room and ceiling-zone assignment

The platform may associate an approved ceiling standard with a room type or individual room and, where useful, with a ceiling zone such as main ceiling, bathroom ceiling, entrance bulkhead, perimeter cove, or other documented area.

Room-level records may include:
- Room and ceiling-zone reference.
- Expected ceiling system and finish specification.
- Actual installed configuration.
- Installation or renovation date where known.
- Access-panel locations and service coordination references.
- Supporting drawings, specifications, work orders, and inspection records.
- Condition findings, repairs, and approved deviations.

Design intent, approved specification, procurement, installation, inspection, and acceptance must remain separate lifecycle facts. A catalogue entry or purchase order does not prove correct installation.

## 6. Coordination with building services

Ceilings often contain or interface with lighting fixtures, HVAC diffusers and grilles, sensors, smoke detectors, sprinklers, speakers, access points, and other systems. The platform may link to the authoritative records and approved drawings for those systems.

- Lighting fixtures and guest-facing lighting behavior remain within Guest In-Room Lighting & Window Controls (0102) and relevant technical records.
- HVAC equipment and comfort controls remain within Guest In-Room Climate & Environmental Comfort (0101) and Facilities (0026).
- Fire detection, sprinklers, and life-safety equipment remain under the responsible Safety, Facilities, and approved specialist workflows.
- IT and communication devices remain under the relevant IT and Communications records.
- Ceiling finish records must not be treated as the source of truth for service-device configuration, inspection, or certification.

Any proposed change that could cover, obstruct, relocate, or affect a building-service device requires prior review by the responsible qualified team. Decorative design approval alone is insufficient.

## 7. Cleaning, care, and maintenance

Care instructions must be specific to the actual ceiling material and finish and based on manufacturer or qualified maintenance guidance. Workflows may cover:
- Routine visual inspection and accessible surface cleaning.
- Dust removal and approved spot cleaning.
- Paint touch-up and repainting.
- Repair of plaster, gypsum, panels, mouldings, or decorative features.
- Replacement of damaged modular ceiling tiles.
- Inspection of access-panel condition and visible interface defects.

Housekeeping (0019) owns routine room cleaning and presentation within safe reach and approved procedures. Asset & Maintenance (0015) and Facilities (0026) own technical diagnosis and work execution. The platform must not prescribe ladders, chemicals, solvents, ceiling-void access, electrical isolation, or work-at-height procedures without approved safety and technical controls.

## 8. Condition assessment and defect reporting

Authorized staff may record visible observations such as:
- Clean and acceptable.
- Stained, dusty, marked, or discoloured.
- Paint peeling, blistering, or flaking.
- Plaster cracking, loose finish, or surface deterioration.
- Gypsum-board joint cracks, sagging, or visible deformation.
- Suspended tile displacement, damage, or missing components.
- Loose, detached, or damaged decorative features.
- Water stains, dampness, suspected mould, or recurring moisture.
- Damaged or obstructed access panels.
- Visible interference with a light, diffuser, detector, sprinkler, or other service device.

Condition, severity, urgency, and room impact must remain separate. Findings follow Guest Room Condition Assessment & Defect Reporting (0118). A visual observation does not automatically establish structural danger or determine room availability; urgent concerns must be escalated under property safety procedures.

## 9. Moisture, structural, and concealed-condition concerns

Leaks, water ingress, condensation, persistent dampness, suspected mould, cracking, sagging, unusual movement, or suspected concealed damage must be routed to Facilities (0026), Asset & Maintenance (0015), and qualified technical or safety reviewers as appropriate.

Staff must not diagnose structural capacity, concealed corrosion, suspension failure, or building-services causes from a photograph or surface observation. Covering, repainting, or replacing a finish does not constitute resolution of an underlying defect.

## 10. Fire, acoustic, and technical evidence

Where relevant, the platform may retain documentation for:
- Fire-performance classification of ceiling materials and assemblies.
- Acoustic absorption or sound-isolation claims.
- Emissions and indoor-air documentation.
- Suspension-system and installation specifications.
- Manufacturer limits and approved maintenance instructions.
- Other jurisdiction- or project-specific technical evidence.

Evidence records should identify the issuer, product or assembly tested, method, date, scope, validity, and limitations where available. The platform must not claim that a ceiling is fire-rated, acoustically compliant, structurally safe, or code-compliant merely because a file is attached. Applicability must be assessed by qualified professionals against the actual installed assembly and local requirements.

## 11. Replacement, alterations, and renovation

Changes to ceiling systems or finishes must record the affected room or zone, existing configuration, reason, proposed change, approvals, work reference, inspection, and completion evidence.

Any change involving suspension systems, structural attachment, concealed services, electrical work, HVAC, sprinklers, fire detection, or other life-safety components requires the responsible technical approvals and controlled work process. Wider refurbishment must follow Guest Room Refurbishment & Renovation Management (0119), including room closure, reservation protection, contractor controls, change approval, inspection, and handover.

## 12. Integration and source-of-truth boundaries

- **0116 Guest Room Physical Asset Classification:** determines whether an element is fixed building fabric, a durable asset, stock item, room capability, or another managed category.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns overall interior design language and material standards; this decision applies them to ceilings.
- **0126 Guest Room Walls, Wall Finishes & Decorative Wall Treatments:** covers wall surfaces and wall-mounted decorative treatments; this decision covers ceiling surfaces and features.
- **0121 Guest Room Furniture Layout & Space Planning:** provides room layout context, not ceiling-system ownership.
- **0101 Guest In-Room Climate & Environmental Comfort:** owns guest-facing climate-control capabilities and related HVAC interaction.
- **0102 Guest In-Room Lighting & Window Controls:** owns guest-facing lighting and window-control capabilities.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, technical condition, maintenance work, and asset retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for ceiling tiles, paint, repair materials, and other stocked items.
- **0016 Procurement & Supplier Management:** owns supplier processes, sourcing, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine room cleaning, presentation tasks, and readiness decisions.
- **0021 Security & Safety:** owns relevant safety procedures, incidents, and emergency coordination.
- **0026 Facilities & Energy:** owns building infrastructure and building-services coordination, including moisture and environmental causes.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization, depreciation, and accounting entries.
- **0032 Quality Management & Standards:** may audit adherence to approved finish standards and manage corrective actions.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns the cross-functional room-condition and defect assessment process.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, change control, contractor coordination, and renovation handover.

The platform must link records across these modules rather than create duplicate asset, inventory, maintenance, facilities, or financial ledgers.

## 13. Roles, permissions, and audit

Group design owners may publish portfolio ceiling-finish standards. Property teams may propose local variants and record room-level observations within their permissions. Housekeeping may record visible presentation findings. Maintenance and Facilities teams own technical diagnosis and work execution. Safety, Quality, Procurement, Finance, and other specialist reviewers retain their respective responsibilities.

Changes to approved standards, room assignments, and technical acceptance must be attributable and auditable. Functional oversight does not automatically grant cross-property execution rights. Existing role-scoped access, approval thresholds, and segregation-of-duties rules continue to apply.

## 14. Privacy and information handling

Records must describe company-managed ceiling systems and finishes. They must not be used to catalogue, photograph, or track guest-owned belongings. Reference photographs should focus on the ceiling or relevant defect and avoid identifiable guests or unnecessary personal information.

Technical drawings, service layouts, contractor documents, and test reports must follow approved private document-management and access-control policies. Sensitive building-service details must not be exposed to guest-facing surfaces or unauthorized roles.

## 15. Reporting

Potential reports include:
- Ceiling system and finish standards by property, building, floor, room type, and room.
- Rooms with damaged, deteriorated, or non-standard ceiling finishes.
- Open ceiling defects grouped by severity, urgency, and responsible team.
- Cleaning, repair, repainting, and replacement workload.
- Recurring moisture and leak-related ceiling issues.
- Access-panel and service-coordination exceptions.
- Technical evidence records and pending approvals.
- Renovation-related ceiling work and outstanding handover actions.

Reports must distinguish specified, installed, inspected, technically accepted, and room-ready states. One must not be inferred from another.

## 16. Non-goals and explicit constraints

This decision does not:
- Select a ceiling, panel, coating, or installation vendor.
- Define universal structural, fire, acoustic, or installation standards.
- Certify structural integrity, fire compliance, or building-services compliance based solely on platform records.
- Replace lighting, HVAC, fire-safety, IT, asset, maintenance, facilities, housekeeping, inventory, procurement, finance, quality, or renovation source-of-truth workflows.
- Authorize work at height, ceiling-void access, structural changes, electrical work, or modification of life-safety systems without qualified approval.
- Authorize collection or tracking of guest personal belongings.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 17. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Ceiling systems and finish standards can be managed by property, building, room type, zone, and individual room.
2. Substrate, ceiling system, visible finish, decorative feature, and access-panel references are distinguishable.
3. Expected specifications can be compared with actual installed configurations and approved exceptions.
4. Service-device coordination links to authoritative lighting, HVAC, IT, and life-safety records.
5. Cleaning and repair instructions are based on documented material-specific guidance and approved safety controls.
6. Visible condition, severity, urgency, and room impact remain distinct.
7. Moisture, structural, fire, acoustic, and concealed-service concerns can be routed to qualified teams.
8. Asset, inventory, maintenance, facilities, and financial records remain owned by their designated modules.
9. Room readiness is not automatically inferred from a ceiling inspection.
10. Sensitive building-service information and guest personal belongings are protected.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, construction, or deployment.

## 18. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
