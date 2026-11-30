# 0129 — Guest Room Windows, Glazing, Frames & Window Hardware Management

- **Status:** Approved product decision
- **Decision:** 0129
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0021 Security & Safety Management; 0023 Finance & Accounting Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0040 UX, Accessibility & Personalization; 0065 Guest Accessibility & Special Assistance Management; 0101 Guest In-Room Climate & Environmental Comfort; 0102 Guest In-Room Lighting & Window Controls; 0116 Guest Room Physical Asset Classification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0122 Guest Room Interior Design, Finishes & Material Standards; 0124 Guest Room Curtains, Window Treatments & Soft Furnishings; 0128 Guest Room Doors, Frames, Hardware & Locking Systems
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a controlled capability for documenting, specifying, inspecting, maintaining, repairing, and replacing guest-room windows, glazing, frames, and physical window hardware. The capability supports different property types, façade conditions, room configurations, and window systems while preserving the authoritative ownership of building fabric, assets, maintenance, facilities, safety, accessibility, procurement, inventory, finance, and renovation.

This decision covers the physical window assembly and its installed glazing and hardware. Automated curtains and window treatments remain within decision 0102 and 0124 as applicable. Building-wide façade engineering and structural design remain under qualified building documentation and professional review.

## 2. Decision

The platform will support:
- A catalogue of window types, frame materials, glazing configurations, finishes, and opening mechanisms.
- Room-, property-, façade-zone-, and individual-window records of specified and installed assemblies.
- Glass panes, insulated glazing units, films, coatings, gaskets, seals, and glazing beads.
- Hinges, handles, locks, restrictors, stays, tracks, rollers, and other physical hardware.
- Documented fixed, operable, sliding, hinged, tilt, or other approved configurations.
- Inspection of visible condition, operation, weather ingress, condensation, and damage.
- Evidence-backed maintenance, repair, and replacement workflows.
- Documentation of safety-glazing, thermal, acoustic, weather, and other performance evidence where applicable.
- Coordination with curtains, blinds, automated controls, HVAC, ventilation, façade systems, and guest safety.
- Versioned standards, approved property variations, and auditable exceptions.

The platform must not infer that a window is safe to open, that glazing is safety-rated, or that a window assembly meets building requirements merely because a product or photograph is recorded.

## 3. Scope and classification

### 3.1 Window types and configurations

The catalogue may include:
- Fixed windows that are not intended to open.
- Side-hung, top-hung, tilt, tilt-and-turn, pivot, sliding, or folding windows.
- Windows integrated into balcony or terrace doors, where the window-specific component is clearly identified.
- Clerestory, skylight, rooflight, or other specialized glazing only where the property has such installations and the relevant technical ownership is established.
- Other documented window configurations.

The platform must record whether a window is fixed, operable, restricted, or not verified. It must not assume that every guest-room window is intended to open or may be operated by a guest.

### 3.2 Frames and perimeter interfaces

The scope may include:
- Aluminium, timber, uPVC, steel, composite, and other documented frame materials.
- Sashes, mullions, transoms, subframes, and frame trims.
- Glazing beads and retainers.
- Perimeter gaskets, weather seals, and drainage interfaces.
- Sills, internal reveals, and documented interface details.
- Fixings and hardware references where available.

Structural façade supports, anchors, lintels, waterproofing membranes, and load-bearing interfaces require authoritative building records and qualified review. The platform must not represent a visible frame record as a structural assessment.

### 3.3 Glazing and glass treatments

The catalogue may describe:
- Single, laminated, toughened/tempered, wired, patterned, tinted, coated, or insulated glazing configurations where documented.
- Double- or triple-glazed units and their recorded build-up.
- Low-emissivity, solar-control, acoustic, privacy, or other specialist coatings where supported by evidence.
- Applied films and approved decorative or privacy treatments.
- Spacers, edge seals, and replaceable glazing components where relevant.

The platform must distinguish glass type, glazing assembly, surface treatment, and applied film. It must not infer safety performance, thermal properties, acoustic ratings, or impact resistance from appearance or marketing descriptions alone.

## 4. Window and glazing standards

The company may define standards by property, building, façade orientation or zone, floor, room type, and individual window. A specification may include:
- Window type and operating configuration.
- Frame material, finish, colour, profile, and dimensions.
- Glazing type, documented thickness, build-up, and coating.
- Hardware set, seals, gaskets, restrictors, and locking components.
- Documented thermal, solar, acoustic, weather, impact, and safety characteristics.
- Manufacturer, supplier, model, product code, batch, and warranty references.
- Installation, inspection, cleaning, maintenance, and replacement guidance.
- Approved alternatives, restricted substitutions, version, approval status, and effective dates.

The system must retain the origin and verification status of measurements and performance claims. It must distinguish design intent, supplier-provided data, measured as-installed configuration, and unverified estimates.

## 5. Room and window assignment

Each managed window may have a stable identifier linked to its property, building, floor, room, and façade or room zone. Records may include:
- Window identifier and location.
- Window type and operating capability.
- Expected specification and actual installed configuration.
- Frame, glazing, seals, hardware, and treatment references.
- Installation or replacement date where known.
- Manufacturer, supplier, warranty, and work-order references.
- Inspection history, defects, repairs, and approved deviations.
- Relevant drawings, schedules, product documentation, and evidence.

A room may contain multiple windows with different orientations, opening capabilities, privacy requirements, and exposure conditions. The platform must not assume that all windows in a room share the same specification.

## 6. Opening, restriction, and guest safety

The platform may record approved operating instructions and verified restrictions for each window. Records may identify:
- Fixed versus operable status.
- Approved opening direction and mechanism.
- Restrictors or opening-limit devices where installed.
- Locks and latches.
- Guest-operable controls versus staff-only maintenance access.
- Documented child-safety or fall-prevention provisions where applicable.
- Inspection and maintenance evidence.

The platform must not recommend disabling, removing, or bypassing a restrictor or lock for convenience. Any change to opening limits, guards, barriers, or fall-protection features requires qualified review against the actual building design and applicable requirements.

Window records must not be used to imply that a room is safe for unsupervised children or that a fall risk has been eliminated without appropriate assessment. Safety incidents and urgent hazards must be routed to Security & Safety (0021) and the responsible technical team.

## 7. Weather sealing, water ingress, and condensation

The capability may track visible or reported conditions such as:
- Air leakage or drafts.
- Water ingress around frames or sills.
- Damaged, compressed, missing, or degraded gaskets.
- Blocked or damaged drainage paths.
- Condensation on glass or frame surfaces.
- Moisture between panes of an insulated glazing unit.
- Staining, corrosion, swelling, or deterioration of adjacent finishes.

The system must distinguish observed symptoms from confirmed causes. Condensation may involve indoor humidity, ventilation, surface temperature, glazing performance, or other factors; staff observations must not be treated as a definitive diagnosis. Facilities (0026) and Asset & Maintenance (0015) own technical investigation and work. Related wall or ceiling damage may be recorded through the appropriate room-condition workflow.

## 8. Thermal, solar, acoustic, and privacy performance

Where relevant, the platform may retain verified evidence for:
- Thermal transmittance or other documented thermal characteristics.
- Solar heat gain and light-transmission characteristics.
- Acoustic performance of the complete glazing/window assembly.
- Weather resistance and air/water performance.
- Visual privacy and obscuration characteristics.
- Safety-glazing classification and applicable test evidence.

Evidence must identify the tested product or assembly, issuer, method, date, scope, and limitations where available. The platform must not claim that a room is soundproof, energy-efficient, private, or compliant based only on a generic glass description or unattached supplier statement.

## 9. Cleaning, care, and maintenance

Care instructions must be specific to the installed frame, glass, coating, film, gasket, and hardware and based on manufacturer or qualified maintenance guidance. Workflows may cover:
- Routine accessible glass cleaning.
- Frame and sill cleaning.
- Inspection of visible seals and drainage interfaces.
- Approved lubrication or adjustment of hardware.
- Repair or replacement of handles, hinges, rollers, restrictors, and seals.
- Glazing replacement and post-installation inspection.
- Reinspection and return-to-service evidence.

Housekeeping (0019) owns routine room cleaning within approved safe-access procedures. Asset & Maintenance (0015) and Facilities (0026) own technical diagnosis and work execution. Work at height, exterior façade access, glass removal, heavy glazing handling, and work near electrical or automated equipment require appropriate trained personnel, equipment, permits, and safety controls. The platform must not prescribe unsafe cleaning chemicals or improvised access methods.

## 10. Condition assessment and defect reporting

Authorized staff may record visible conditions such as:
- Scratched, chipped, cracked, or broken glass.
- Frame dents, corrosion, swelling, warping, or finish deterioration.
- Loose glazing beads or visible movement.
- Damaged, missing, or degraded seals.
- Failed handles, hinges, locks, stays, rollers, or restrictors.
- Window sticking, misalignment, or inability to close or latch.
- Water ingress, drafts, or unexplained condensation.
- Damaged safety barriers or restrictors.
- Suspected tampering or forced entry.
- Damage to adjacent finishes caused by suspected window leakage.

Condition, severity, urgency, and room impact must remain separate. Findings follow Guest Room Condition Assessment & Defect Reporting (0118). Cracked, loose, or broken glazing and suspected fall hazards require immediate escalation under property safety procedures. A defect report does not itself certify the window safe or automatically change room readiness.

## 11. Replacement, alterations, and façade work

Changes to window assemblies, glazing type, frame configuration, opening limits, films, coatings, or hardware must record the affected room or façade zone, existing configuration, proposed change, reason, approvals, work reference, inspection, and completion evidence.

Changes affecting façade appearance, waterproofing, structural support, fire strategy, ventilation, acoustic performance, energy performance, or fall protection require review by the responsible qualified professionals and relevant authorities where applicable. Wider refurbishment must follow Guest Room Refurbishment & Renovation Management (0119), including room closure, reservation protection, contractor controls, variation approval, inspection, and handover.

## 12. Integration and source-of-truth boundaries

- **0124 Guest Room Curtains, Window Treatments & Soft Furnishings:** owns curtains, blinds, sheers, blackout treatments, and their textile or treatment lifecycle.
- **0102 Guest In-Room Lighting & Window Controls:** owns guest-facing automated controls for supported windows, curtains, blinds, and related scenes; this decision owns the physical window assembly.
- **0101 Guest In-Room Climate & Environmental Comfort:** owns guest-facing climate controls and relevant HVAC interaction, not the window asset lifecycle.
- **0015 Asset & Maintenance:** owns canonical durable-asset identity, technical condition, maintenance work, and retirement.
- **0017 Inventory & Warehouse:** owns stock quantities and movements for glass, seals, handles, rollers, replacement components, and other stocked items.
- **0016 Procurement & Supplier Management:** owns sourcing, supplier records, requisitions, purchase orders, and receiving.
- **0019 Housekeeping & Room Readiness:** owns routine room cleaning and readiness decisions, not technical window certification.
- **0021 Security & Safety:** owns safety incidents, security events, emergency procedures, and escalation.
- **0026 Facilities & Energy:** owns building infrastructure, façade/building-service coordination, and technical investigation of moisture or environmental causes.
- **0023 Finance & Accounting:** owns payments, expenses, capitalization, depreciation, and accounting entries.
- **0032 Quality Management & Standards:** may audit adherence to approved window and glazing standards and manage corrective actions.
- **0065 Guest Accessibility & Special Assistance:** owns guest assistance and accessibility coordination; verified physical window characteristics may be supplied as reference data.
- **0116 Guest Room Physical Asset Classification:** determines whether a window component is fixed building fabric, durable asset, stock, or another managed category.
- **0118 Guest Room Condition Assessment & Defect Reporting:** owns the cross-functional room-condition and defect assessment process.
- **0119 Guest Room Refurbishment & Renovation:** owns project-level scope, contractor coordination, change control, room closure, and renovation handover.
- **0122 Guest Room Interior Design, Finishes & Material Standards:** owns interior design language and finish standards; this decision applies them to window assemblies.
- **0128 Guest Room Doors, Frames, Hardware & Locking Systems:** covers door assemblies; this decision covers window assemblies. Combined balcony door systems must have clearly assigned component ownership.

The platform must link records across these modules rather than create duplicate asset, stock, procurement, maintenance, facilities, or financial ledgers.

## 13. Roles, permissions, and audit

Group standards owners may publish portfolio window and glazing standards. Property teams may propose local variations and record room-level observations within their permissions. Housekeeping staff may record visible presentation findings. Maintenance and Facilities teams own technical diagnosis and work execution. Security and qualified technical reviewers retain their respective safety and acceptance responsibilities.

A person authorized to clean or inspect visible surfaces is not automatically authorized to remove glazing beads, adjust restrictors, open façade assemblies, or perform work at height. Changes to approved standards, window assignments, opening restrictions, and technical acceptance must be attributable and auditable. Existing role-scoped permissions, approval thresholds, and separation-of-duties rules continue to apply.

## 14. Privacy and information handling

Window records must describe company-managed physical assets and must not be used to monitor guests or infer their activities. Photographs should focus on the window or defect and avoid identifiable guests or unnecessary personal information.

Façade drawings, security-related opening details, and technical building documents must follow approved restricted document access policies. Guest-facing surfaces must not expose sensitive building layouts or security configurations.

## 15. Reporting

Potential reports include:
- Window types and glazing standards by property, building, façade zone, room type, and room.
- Installed configurations and approved deviations.
- Fixed, operable, restricted, and unverified window counts.
- Open defects grouped by severity, urgency, and responsible team.
- Recurring water-ingress, condensation, and seal failures.
- Hardware repair, glazing replacement, and maintenance workload.
- Safety-glazing and performance evidence status where applicable.
- Warranty, supplier, and replacement history.
- Renovation work and outstanding window handover actions.

Reports must distinguish specified, installed, inspected, operable, safe, compliant, and room-ready states. None may be inferred automatically from another.

## 16. Non-goals and explicit constraints

This decision does not:
- Select a window, glazing, frame, film, hardware, automation, or integration vendor.
- Define universal glass thicknesses, opening limits, thermal values, acoustic ratings, or safety classifications.
- Certify structural, façade, fire, fall-protection, weather, acoustic, or regulatory compliance based solely on platform records.
- Replace decisions 0102 or 0124 for automated window controls and window treatments.
- Authorize disabling restrictors, guards, locks, or other safety features.
- Authorize unqualified glass handling, exterior façade access, or work at height.
- Authorize structural changes or modifications to waterproofing, fire strategy, or building systems without qualified approval.
- Authorize guest surveillance or collection of guest personal information through window records.
- Authorize native Android or iOS applications; all workflows remain in the single responsive browser-based Web Application.

## 17. Acceptance criteria for this product decision

The future design must demonstrate that:
1. Window assemblies can be managed by property, building, façade zone, room type, and individual window.
2. Fixed, operable, restricted, and unverified configurations are distinguishable.
3. Frames, glazing, coatings, seals, hardware, and opening restrictions have separate traceable records.
4. Expected specifications can be compared with actual installed assemblies and approved exceptions.
5. Guest-facing automated controls and window treatments remain owned by 0102 and 0124.
6. Safety, thermal, acoustic, weather, privacy, and performance claims require relevant evidence and qualified review.
7. Condition, severity, urgency, and room impact remain distinct.
8. Maintenance, inventory, procurement, facilities, security, and finance records remain owned by their designated modules.
9. Room readiness is not automatically inferred from a window inspection.
10. Sensitive building and guest information is protected.
11. All workflows remain available through the responsive Web Application.
12. This decision authorizes product-scope design only and does not authorize implementation, schema changes, migrations, production integration, procurement, construction, or deployment.

## 18. Approval boundary

This decision is approved as part of the product blueprint. It does not authorize code implementation, database schema or migration changes, Supabase production changes, external provider selection, procurement, construction, installation work, or production deployment. Those require separate planning, review, and explicit approval.
