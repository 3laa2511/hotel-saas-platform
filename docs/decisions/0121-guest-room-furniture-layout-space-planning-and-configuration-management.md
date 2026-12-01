# 0121 — Guest Room Furniture Layout, Space Planning & Configuration Management

- **Status:** Approved product/design decision
- **Decision:** 0121
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0019 Housekeeping & Room Readiness; 0026 Facilities & Energy; 0032 Quality Management & Standards; 0035 Legal Affairs & Contract Management; 0045 Information Security & Privacy; 0065 Guest Accessibility & Special Assistance; 0116 Guest Room & Bathroom Physical Asset Classification; 0117 Guest Room Physical Inventory & Verification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0120 Guest Room Furniture, Fixtures & Equipment Lifecycle Management
- **Approval boundary:** Layout and configuration management decision only; no schema, migration, construction, engineering certification, or implementation authorization

## 1. Purpose

Define how approved room layouts, furniture arrangements, space plans, and room configuration drawings are created, reviewed, versioned, assigned to physical rooms, updated, and compared with observed conditions.

The capability provides a reliable reference for how a room is intended to be arranged and what spatial constraints or capabilities apply. It supports property-specific room designs, room types, suites, serviced apartments, chalets, guesthouses, and rooms with legitimate individual differences.

It does not replace architectural or engineering design systems, building information modelling (BIM), the asset register, room inventory, condition assessment, maintenance, or statutory approval processes.

## 2. Scope

In scope:
- Room layout templates by property, building, floor, room type, and approved configuration.
- Individual room layouts and documented deviations from a room-type template.
- Furniture, fixture, and equipment placement references.
- Room dimensions, zones, circulation paths, doors, windows, and fixed constraints where verified and relevant.
- Layout versions, review, approval, effective dates, and supersession.
- Proposed layout alternatives for refurbishment and room improvement projects.
- Comparison of approved layout with installed/observed arrangement.
- Accessibility and operational review references.
- Controlled layout attachments, diagrams, and supporting documents.
- Change history and reports on room configuration consistency.

Out of scope:
- Producing certified architectural, structural, mechanical, electrical, plumbing, fire, or life-safety designs.
- Replacing professional CAD/BIM applications or their authoritative source files.
- Automatically certifying accessibility, building-code, fire, or statutory compliance.
- Maintaining duplicate asset identities or maintenance records.
- Continuous location tracking of movable furniture or guests.
- Automatically changing reservations, room availability, or housekeeping readiness.
- Public guest-facing floor-plan sales or real-estate marketing functions.

## 3. Relationship to existing decisions

- **0015 Asset & Maintenance:** owns canonical identities and authoritative records for tracked durable assets and equipment.
- **0019 Housekeeping & Room Readiness:** owns room cleaning, setup, inspection, and readiness.
- **0026 Facilities & Energy:** owns fixed building systems and infrastructure.
- **0032 Quality Management:** owns formal quality findings and corrective/preventive action.
- **0065 Guest Accessibility & Special Assistance:** owns guest assistance needs and relevant accessibility coordination.
- **0116:** classifies physical items and room capabilities.
- **0117:** verifies physical inventory and actual room configuration.
- **0118:** assesses condition and records defects.
- **0119:** coordinates refurbishment and renovation projects.
- **0120:** coordinates FF&E lifecycle, assignment, installation, movement, replacement, and retirement.

0121 owns the controlled room layout/configuration reference and its version history. It may link to canonical assets and room records, but must not create duplicate asset, inventory, or maintenance records.

## 4. Layout hierarchy and applicability

Layouts may be maintained at multiple levels:
- **Property standard:** broad design principles and shared conventions.
- **Building or floor plan:** spatial context and fixed building constraints where maintained.
- **Room-type template:** typical arrangement for a category of rooms.
- **Individual room layout:** verified arrangement for a specific physical room.
- **Temporary approved arrangement:** time-bounded layout used during an event, maintenance activity, or approved operational exception.

A room-type template is not proof that every room matches it. Individual room layouts must capture material differences such as dimensions, structural columns, windows, doors, bathroom configuration, balcony access, fixed services, and other physical constraints.

Each layout must state its scope and applicability. A layout must not be assigned to a room merely because the room has a similar marketing name.

## 5. Layout content and spatial references

Depending on the level of detail, a layout may include:
- Room outline and verified dimensions.
- Room zones and intended use.
- Door, window, and opening positions.
- Fixed walls, columns, built-in storage, and other immovable constraints.
- Bed, bedside table, wardrobe, desk, chair, sofa, and luggage-space placement.
- Bathroom fixtures and relevant access clearances.
- Kitchenette and appliance positions where applicable.
- Television, safe, refrigerator, and other equipment locations.
- Electrical outlets, lighting points, plumbing, and service interfaces where verified and appropriate.
- Circulation routes and access to doors and essential facilities.
- Accessibility-related features and clearances where assessed by qualified reviewers.
- Furniture and equipment references linked to 0120/0015 records.
- Drawing scale, units, orientation, source, survey date, and confidence/verification status.

Measurements must identify units and source. Estimated or inherited dimensions must be visibly distinguished from physically surveyed dimensions. Do not present approximate measurements as verified facts.

## 6. Layout representation and file formats

The platform may store:
- A controlled visual representation for browser viewing.
- Structured room zones and placement references where supported by the approved design.
- Attachments or links to professional CAD/BIM drawings and source documents.
- Exported PDF or image views for review and controlled site use.

No CAD/BIM vendor, file format, rendering engine, or drawing editor is selected by this decision.

If a source drawing is maintained in a specialist application, that source remains authoritative for professional design edits. The Web Application may display a controlled derivative and link to the approved source version.

The system must not imply that a static image or PDF is an editable engineering model. Any structured layout editor requires separate technical design and approval.

## 7. Furniture and equipment placement references

Where a layout identifies a specific item:
- Reference its canonical asset identity under 0015 when individually tracked.
- Reference the relevant FF&E specification or lifecycle record under 0120 where applicable.
- Use category/specification references for items that are not individually tracked.
- Distinguish fixed fixtures from movable furniture and equipment under 0116.
- Record intended placement separately from confirmed physical placement.
- Preserve placement history where a tracked asset moves.

A symbol or label on a layout does not establish that the item was purchased, received, installed, safe, functional, or physically present. Those facts belong to their authoritative workflows and must be verified separately.

## 8. Layout creation, review, and approval lifecycle

A controlled layout may follow this conceptual lifecycle:

1. **Draft:** layout is created or imported with its scope, source, dimensions, and author.
2. **Survey pending:** physical measurements or constraints require verification.
3. **In review:** relevant property, operations, accessibility, facilities, and technical reviewers examine the proposal.
4. **Changes requested:** review findings are recorded and addressed.
5. **Approved for defined use:** authorized roles approve the layout for a stated scope and purpose.
6. **Effective:** the approved version applies to specified rooms or room types from a defined date.
7. **Superseded:** a later approved version replaces it for future use.
8. **Archived:** retained for history and reference, not active assignment.

Approval must state the purpose and authority. Approval for furniture placement or operational reference is not professional engineering sign-off, construction authorization, or statutory certification.

Exact status names and transitions require detailed design.

## 9. Measurement and physical survey governance

For individual room layouts:
- Identify the surveyor and survey date.
- Record which dimensions and features were physically checked.
- Record the measurement method and units where useful.
- Mark inaccessible or unverified areas.
- Record material differences from prior drawings.
- Link photographs or sketches only where privacy-safe and necessary.
- Require specialist measurement or survey when accuracy affects structural, electrical, plumbing, fire, accessibility, or other regulated work.

A room layout must show whether it is based on verified measurements, a legacy drawing, an estimate, or a combination. Do not silently promote an estimated drawing to verified status.

## 10. Space planning and circulation

Space planning should consider:
- Intended room occupancy and approved room use.
- Furniture dimensions and door/window swing.
- Access to beds, wardrobes, bathrooms, and guest facilities.
- Circulation routes and safe access to exits.
- Housekeeping and maintenance access.
- Equipment ventilation and service clearances where applicable.
- Luggage placement and storage.
- Accessibility requirements and clearances where applicable.
- Child safety and other property-approved risk considerations.
- Guest comfort, privacy, and functional use.

The platform may provide visual warnings or validation checks against configured constraints. Such warnings are advisory unless a qualified and authorized reviewer confirms the applicable requirement.

Do not invent universal clearance dimensions or claim code compliance without a jurisdiction-specific, professionally validated rule set.

## 11. Accessibility and inclusive layout review

Where relevant, layout review should consider:
- Step-free access and turning space.
- Door clear widths and opening direction.
- Bed access and transfer space.
- Bathroom access and fixture approach.
- Reach ranges and controls.
- Grab bars, shower seats, and other installed accessibility features.
- Clear circulation and removal of obstructions.
- Emergency access and communication features.

Accessibility review must involve appropriately qualified personnel and follow applicable property and jurisdictional requirements. A room layout label such as "accessible" must not be inferred from a room name or marketing description alone.

Guest-specific assistance preferences remain governed by 0065 and privacy/consent requirements. The layout system must not infer a guest's disability or health condition.

## 12. Change control and layout revisions

Changes may be initiated by:
- Physical survey discrepancies.
- Furniture or equipment replacement or relocation.
- Room refurbishment or renovation under 0119.
- Building or facilities changes.
- Accessibility improvement.
- Guest experience or operational feedback.
- Safety or quality findings.

A revision should record:
- Previous approved version.
- Proposed change and reason.
- Affected property, rooms, zones, and room types.
- Updated measurements and item placement.
- Impact on circulation, access, services, and operations.
- Required reviewers and approvals.
- Effective date and implementation status.
- Linked project, asset, facilities, or maintenance references.

Do not overwrite an approved layout in place. Preserve the prior version and make the new version effective only after the required review and approval.

Emergency protective changes must follow the relevant safety and property procedures; the layout record can be updated and formally reviewed afterward without treating the emergency action as ordinary pre-approval.

## 13. Comparison of intended layout with actual room arrangement

The platform should support a controlled comparison between:
- Approved intended layout.
- Latest verified room configuration.
- Known asset placement references.
- Observed deviations and unresolved questions.

Possible outcomes:
- Matches approved layout.
- Approved room-specific variation.
- Temporary authorized variation.
- Unapproved deviation.
- Unable to verify.
- Layout outdated and survey required.

A deviation record should identify the affected zone or item, observation date, assessor, reason if known, operational impact, and responsible owner.

A deviation is not automatically a defect or policy violation. It may be an approved room exception, a legitimate property-specific condition, or a change awaiting review.

Physical verification is performed through 0117; condition defects are recorded through 0118; asset assignment and movement are handled by 0015; FF&E lifecycle changes are coordinated through 0120.

## 14. Operational use and room readiness

Layouts may support:
- Housekeeping room setup and furniture placement references.
- Maintenance access and equipment-location references.
- Refurbishment planning.
- Guest accessibility and assistance coordination.
- Room inspection and physical inventory verification.
- Property management and design consistency reviews.

However:
- Housekeeping (0019) remains authoritative for room cleanliness and readiness.
- Reservations & Front Office (0022) remains authoritative for room assignment and availability.
- Asset & Maintenance (0015) remains authoritative for asset state and maintenance restrictions.
- A layout approval does not make a room ready or available.
- A deviation does not automatically block a room or change a reservation.
- Operational restrictions require authorized decisions through their owning workflows.

## 15. Integration with refurbishment and renovation

For projects managed under 0119:
- Link the existing approved layout and identify the proposed revision.
- Capture before/after layouts and revision history.
- Identify affected room groups and implementation sequence.
- Link specifications and FF&E placement references.
- Coordinate review of fixed services and technical constraints.
- Record approval and effective dates.
- Verify actual implementation through 0117 and applicable technical/quality inspections.
- Update the active room layout only after authorized acceptance.

A project drawing marked "proposed" must not be presented as the current installed configuration.

## 16. Documents, evidence, and version history

A layout record may include:
- Drawing or plan identifier.
- Version number and status.
- Property, building, floor, room, or room-type scope.
- Scale, units, orientation, and source.
- Survey date and verification status.
- Author, reviewers, and approvers.
- Revision summary and change reason.
- Linked specifications and asset references.
- Controlled source files and rendered derivatives.
- Approval, effective, supersession, and archive dates.

Document Management (0014) remains authoritative for controlled document storage, permissions, retention, and versioned attachments. The layout record should link to controlled files rather than create an ungoverned duplicate document repository.

## 17. Reporting and management views

Reports may include:
- Active approved layouts by property, building, floor, room type, and room.
- Rooms with no verified individual layout.
- Layouts based on estimated or outdated measurements.
- Pending reviews and proposed revisions.
- Room-specific exceptions and temporary arrangements.
- Differences between approved layouts and verified physical arrangements.
- FF&E placement references and unresolved asset-location discrepancies.
- Accessibility review status, without implying certification.
- Layout changes linked to refurbishment projects.
- Rooms requiring resurvey after physical changes.

Reports must distinguish proposed, approved, effective, superseded, and archived versions. They must show source and verification status and must not present missing data as confirmed compliance.

## 18. Roles, permissions, and segregation of duties

Possible roles:
- **Central design standards owner:** maintains portfolio-level layout conventions and templates.
- **Property layout coordinator:** manages local layouts and room applicability.
- **Surveyor:** records physical dimensions and observed constraints.
- **Designer / specialist:** prepares professional drawings within their competence.
- **Operations reviewer:** reviews usability, housekeeping, and service access.
- **Facilities / technical reviewer:** checks relevant fixed services and technical constraints.
- **Accessibility reviewer:** reviews applicable accessibility requirements.
- **Approver:** authorizes a layout for a defined use and scope.
- **Document controller:** maintains controlled source files and revision references.

Permissions must be server-side and scoped by company, property, project, room assignment, and role. Functional oversight does not grant automatic cross-property execution rights.

The person who authors a layout should not be its sole approver by default. Technical and accessibility sign-off must come from appropriately qualified authorized personnel.

## 19. Privacy, security, and access

- Do not include guest identities, reservation details, or personal belongings in layout drawings.
- Do not photograph occupied rooms without the property's approved access and privacy procedure.
- Restrict detailed floor plans, access routes, service locations, and security-sensitive layouts to authorized roles.
- Do not include safe combinations, passwords, alarm codes, keys, or other secrets in layout labels or notes.
- Protect source drawings and attachments from public access.
- Apply classification, retention, deletion, and audit controls under 0045 and 0014.
- Keep all user-facing functions within the single responsive Web Application.

## 20. Outage and manual fallback

If the Web Application is unavailable:
- Use the property's approved controlled drawing and revision process.
- Clearly mark draft, approved, and superseded versions.
- Record author, reviewer, approver, scope, and effective date.
- Prevent unapproved printed plans from being mistaken for current approved layouts.
- Secure physical copies, particularly those showing restricted areas or building services.
- Reconcile changes after restoration and preserve original approval and effective timestamps.

No general offline editing or synchronization architecture is authorized by this decision.

## 21. Pilot questions to resolve before implementation

1. Which pilot property, room types, floors, and individual rooms require baseline layouts?
2. Which existing drawings are available, and what is their source and verification status?
3. Who owns room layout standards and individual room approval?
4. Which measurement fields are mandatory for the pilot?
5. Will the Web Application display controlled PDFs/images only at first, or is a structured editor required later?
6. Which professional CAD/BIM source formats must be linked or previewed?
7. Which accessibility and circulation reviews require qualified sign-off?
8. How are approved room-specific deviations recorded?
9. Which physical changes trigger mandatory resurvey and layout revision?
10. Who confirms that a proposed renovation layout matches the completed room?
11. Which floor-plan details require restricted access?
12. What is the controlled process for superseding printed plans during an outage?

## 22. Acceptance principles

The capability is ready for later detailed design only if:
- Layouts can be scoped by property, building, floor, room type, and individual room.
- Room-type templates do not override verified room-specific differences.
- Measurements identify units, source, survey date, and verification status.
- Draft, reviewed, approved, effective, superseded, and archived versions are distinguishable.
- Intended placement is distinct from verified physical presence and canonical asset assignment.
- Changes are versioned and preserve historical layouts.
- Accessibility and technical reviews require qualified authorization where applicable.
- Layout comparisons can record approved exceptions and unresolved deviations.
- Layout approval does not imply construction permission, legal compliance, technical certification, or room readiness.
- Source documents and sensitive floor plans are access-controlled.
- All user-facing functions remain in the single responsive Web Application.

## 23. Approval boundary

This document records an approved layout and configuration management decision only. It does not authorize database schema changes, migrations, implementation, professional design certification, construction, room alterations, asset movement, procurement, room blocking, statutory approval, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
