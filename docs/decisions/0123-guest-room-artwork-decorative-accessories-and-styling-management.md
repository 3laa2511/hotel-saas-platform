# 0123 — Guest Room Artwork, Decorative Accessories & Styling Management

- **Status:** Approved product/design decision
- **Decision:** 0123
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0014 Central Document and Records Management; 0015 Asset and Maintenance Management; 0016 Procurement and Supplier Management; 0017 Inventory and Warehouse Management; 0019 Housekeeping and Room Readiness; 0021 Security and Safety Management; 0023 Finance and Accounting Management; 0027 Laundry and Linen Management; 0032 Quality Management and Standards; 0035 Legal Affairs and Contract Management; 0045 Information Security and Privacy Management; 0049 Brand Management and Standards; 0116 Guest Room & Bathroom Physical Asset Classification; 0117 Guest Room Physical Inventory & Verification Workflow; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management; 0120 Guest Room Furniture, Fixtures & Equipment Lifecycle Management; 0121 Guest Room Furniture Layout, Space Planning & Configuration Management; 0122 Guest Room Interior Design, Finishes & Material Standards Management
- **Approval boundary:** Artwork, decorative accessory, and styling governance only; no procurement, installation, conservation certification, or implementation authorization

## 1. Purpose

Define how the company selects, documents, approves, places, maintains, rotates, lends, replaces, and retires artwork and decorative accessories used in guest rooms and related accommodation spaces.

The capability helps each property express its approved identity through coherent styling collections while preserving traceability, ownership, rights, safety considerations, and room-specific variations.

It governs decorative intent and the operational lifecycle of decorative pieces. It does not replace the canonical asset register, procurement, inventory, maintenance, document management, legal rights management, housekeeping, or professional conservation services.

## 2. Scope

In scope:
- Original artwork, paintings, prints, photographs, illustrations, and wall décor.
- Sculptures, ornaments, decorative objects, and display pieces.
- Decorative mirrors and non-structural decorative accessories.
- Vases, bowls, trays, tabletop accessories, and shelf styling.
- Indoor decorative plants and planters where the property chooses to manage them.
- Decorative cushions and styling accessories, without taking over linen processing.
- Seasonal and event-related decorative arrangements.
- Room-type and property-specific styling collections.
- Artwork and accessory placement references.
- Ownership, loan, lease, consignment, and supplier-supplied status.
- Provenance, creator, source, licence, and usage-right references.
- Condition observations, incidents, movement, temporary removal, and replacement.
- Rotation, display periods, and approved temporary arrangements.
- Styling guides, photographs, and approved visual references.
- Links to refurbishment, procurement, inventory, asset, and quality workflows.

Out of scope:
- Room layout, furniture placement, and circulation planning, owned by 0121.
- Interior finish and material standards, owned by 0122.
- Canonical asset identity, depreciation, and maintenance work orders, owned by 0015.
- FF&E lifecycle for furniture and equipment, owned by 0120.
- General stock balances and warehouse transactions, owned by 0017.
- Laundry processing and linen custody, owned by 0027.
- Art valuation, authentication, restoration, or conservation certification unless performed by qualified external specialists and recorded as evidence.
- Copyright ownership or legal interpretation by the platform.
- Guest personal belongings and guest-created content unless a separate approved process applies.
- Public art marketplace, auction, or commercial resale platform.

## 3. Relationship to existing decisions

- **0014 Document Management:** authoritative storage, versioning, access, and retention for artwork documentation, certificates, licences, and photographs.
- **0015 Asset & Maintenance:** canonical asset identity, custody, condition/maintenance records, and asset accounting references for tracked pieces.
- **0016 Procurement & Supplier Management:** supplier due diligence, purchasing, loans, contracts, and procurement approvals.
- **0017 Inventory & Warehouse:** stock quantities and warehouse movements for decorative consumables or stock-managed items.
- **0019 Housekeeping:** room cleaning, setup, and readiness; no independent authority to discard or relocate controlled artwork.
- **0021 Security & Safety:** incidents, access, loss, theft, and safety controls.
- **0023 Finance:** payments, valuation accounting policy, insurance accounting, and financial records.
- **0027 Laundry & Linen:** processing and custody of reusable textiles.
- **0032 Quality:** inspections, findings, corrective actions, and quality evidence.
- **0035 Legal Affairs:** contracts, licences, rights, disputes, and legal review.
- **0049 Brand Management:** group and property brand standards.
- **0116:** physical item classification.
- **0117:** physical verification and reconciliation.
- **0118:** condition assessment and defect reporting.
- **0119:** refurbishment and renovation project lifecycle.
- **0120:** furniture, fixtures, and equipment lifecycle.
- **0121:** room layout and placement context.
- **0122:** interior design, finish, and material standards.

0123 owns the decorative collection, styling intent, approved display assignments, and decorative-item-specific governance. Where a decorative piece is a tracked asset, 0015 remains the canonical asset record. 0123 must link to it rather than create a duplicate asset identity.

## 4. Decorative collection hierarchy

Collections may be defined at:
- **Group collection:** company-wide approved artwork or decorative language.
- **Property collection:** works and objects reflecting a specific property identity.
- **Building or zone collection:** curated items for a defined building, floor, lobby, corridor, or accommodation zone.
- **Room-type collection:** standard decorative arrangement for a room category.
- **Individual room assignment:** approved room-specific pieces and styling.
- **Seasonal or event collection:** time-bounded display arrangement with effective dates.
- **Special display collection:** curated pieces requiring special handling, access, or security.

Each collection must identify its owner, purpose, applicable property/space, approval status, effective period, and source references. A collection template does not prove that every listed piece is physically present in every room.

## 5. Decorative item catalogue

A decorative item record may include:
- Unique catalogue reference.
- Item name and descriptive title.
- Item type and category.
- Creator, artist, photographer, designer, or manufacturer where known.
- Description, dimensions, materials, medium, colour, and style.
- Image or controlled visual reference.
- Ownership status: company-owned, property-owned, leased, loaned, consigned, supplier-provided, or other approved classification.
- Acquisition/source reference and date where known.
- Provenance and authenticity documentation references where available.
- Copyright, licence, reproduction, and display-right references.
- Restrictions on handling, photography, display, reproduction, or transfer.
- Fragility, handling, mounting, environmental, or cleaning guidance where supplied.
- Canonical asset link where individually tracked.
- Condition and verification status.
- Current location/assignment and movement history.
- Record owner, approval status, and revision history.

Unknown provenance or ownership must be explicitly recorded as unknown or pending verification. Do not infer authenticity, value, creator, or rights from an image or supplier description alone.

## 6. Artwork rights, licences, and provenance

Before display or reproduction, the company should record the rights basis appropriate to the use:
- Purchased original with documented transfer or applicable rights terms.
- Licensed artwork or photography with defined permitted use.
- Commissioned work with a written agreement defining display and reproduction rights.
- Public-domain work where status has been appropriately verified.
- Loaned or consigned work with owner and display conditions.
- Supplier-provided decorative work with explicit permission and restrictions.

The record should capture:
- Rights holder or contracting party where known.
- Licence/contract reference.
- Permitted locations and display purpose.
- Whether reproduction in websites, marketing, social media, guest portals, or internal materials is allowed.
- Territory, term, attribution, and usage restrictions where relevant.
- Expiry and renewal dates.
- Evidence source and legal review status.

Physical possession does not automatically grant copyright or reproduction rights. A right to display an original object does not necessarily grant the right to photograph, reproduce, publish, or commercially use its image.

Legal Affairs (0035) owns legal review and contract interpretation. The platform must not make unsupported legal determinations or treat an uploaded certificate as automatically authentic.

## 7. Styling standards and visual composition

A styling guide may define:
- Decorative theme and intended atmosphere.
- Approved combinations of artwork, objects, plants, and accessories.
- Colour, scale, proportion, texture, and visual balance references.
- Placement concepts relative to room zones and furniture.
- Height, orientation, grouping, and display conventions.
- Rules for bedside, desk, shelf, console, and wall arrangements.
- Room-type variations and approved local identity.
- Seasonal arrangements and permitted display windows.
- Items that must not be combined or used in certain locations.
- Reference photographs, illustrations, and mood boards.

Styling guidance must be consistent with the active room layout (0121) and interior design/material standards (0122). It must not override circulation, accessibility, safety, or technical requirements.

## 8. Display assignment and location control

A decorative item may be assigned to:
- A property or shared public space.
- A building, floor, corridor, or defined zone.
- A room type as a template reference.
- A specific physical room.
- A temporary event or display location.
- An approved off-site storage or conservation location.

Assignment records should distinguish:
- Intended display location.
- Actual verified location.
- Planned installation or removal date.
- Effective display period.
- Responsible custodian or team.
- Mounting/installation reference where applicable.
- Verification date and verifier.
- Temporary movement, storage, or loan status.

A room-type assignment is a styling instruction, not proof of physical presence. Actual location must be verified through the appropriate inventory/asset process.

## 9. Ownership, custody, loans, and consignment

Decorative pieces may have different ownership and custody arrangements. The record must distinguish legal ownership from physical custody and display responsibility.

For loaned, leased, or consigned pieces, record:
- Owner and authorized contact.
- Agreement and custody terms.
- Start/end dates and renewal conditions.
- Permitted locations and display conditions.
- Insurance responsibilities where contractually defined.
- Handling, transport, and packing requirements.
- Condition evidence at receipt and return.
- Restrictions on relocation, photography, cleaning, or reproduction.
- Return confirmation and unresolved claims.

No item may be transferred, lent, sold, discarded, or relocated outside its permitted terms without the required authorization. Finance and Legal Affairs retain their respective authority over accounting and contractual obligations.

## 10. Condition, handling, and preservation

Condition records may capture:
- Initial condition at receipt or assignment.
- Existing wear, marks, fading, cracks, chips, loose components, or other visible issues.
- Damage or deterioration discovered during display.
- Handling, mounting, transport, and storage requirements.
- Cleaning restrictions and approved methods.
- Environmental requirements supplied by a qualified conservator or manufacturer.
- Professional assessment or restoration references.
- Condition at removal, transfer, or return.

Fragile, valuable, culturally significant, or specialist pieces may require qualified handling and conservation advice. The platform must not invent preservation conditions or present generic cleaning instructions as suitable for every material or artwork.

Housekeeping must follow approved care instructions and must not use unapproved chemicals, move mounted pieces, or discard damaged objects without the applicable process.

## 11. Safety, mounting, and placement review

Before display, relevant reviewers should consider:
- Secure mounting and appropriate load-bearing support.
- Risk of falling, tipping, breakage, or sharp edges.
- Glass, mirrors, ceramics, and fragile materials.
- Heat, moisture, direct sunlight, and other environmental exposure.
- Electrical, fire, sprinkler, detector, and access clearances.
- Obstruction of doors, exits, walkways, accessible routes, and service points.
- Child safety and foreseeable guest interaction.
- Plant toxicity, allergens, pests, water leakage, and maintenance where applicable.
- Security risks for portable or high-value pieces.

Technical installation and safety approval must be performed by appropriately qualified personnel. A styling approval is not structural, fire, electrical, or accessibility certification.

## 12. Plants and living decorative elements

Where indoor plants or living decorative elements are used, records may include:
- Plant/species identification where known.
- Location and display period.
- Watering and care responsibility.
- Light, temperature, and humidity needs supplied by a competent source.
- Toxicity or allergen warnings where verified.
- Pest inspection and treatment restrictions.
- Planter, drainage, and water containment requirements.
- Replacement, quarantine, or removal reason.

Do not assume a plant is safe for children, pets, or guests without reliable evidence. Plant care and pest-control procedures must follow property policy and qualified advice.

## 13. Rotation, seasonal display, and temporary removal

The platform should support planned rotation:
- Between rooms, properties, or public spaces where permitted.
- Between permanent and temporary displays.
- For seasonal, cultural, or event-related styling.
- For cleaning, maintenance, conservation, or photography.
- For loan return or contract expiry.

A rotation plan should identify the item, current and destination locations, responsible custodian, approvals, transport/packing requirements, effective dates, and verification at both ends.

Temporary removal must not silently erase the item's assignment or history. If an item is removed for damage, safety, or suspected loss, route the event to the relevant incident, condition, security, or maintenance workflow.

## 14. Damage, loss, theft, and incident handling

When damage, loss, theft, or suspected unauthorized movement occurs:
- Preserve the item's catalogue and asset identity.
- Record discovery date, location, reporter, and circumstances.
- Record condition and evidence without altering original records.
- Restrict movement or handling if necessary.
- Notify authorized property/security roles.
- Link a security incident under 0021 where appropriate.
- Link a condition or defect assessment under 0118.
- Notify Legal Affairs, Finance, insurer, lender, or owner where required by policy or contract.
- Record investigation outcome, recovery, repair, replacement, or claim status.
- Preserve chain-of-custody evidence for loaned or high-value pieces.

The platform must not assign blame or determine insurance liability automatically.

## 15. Procurement, inventory, and financial boundaries

- **Procurement (0016):** sourcing, quotations, purchase orders, supplier contracts, and approvals.
- **Inventory (0017):** stock quantities and warehouse movements for stock-managed decorative items.
- **Assets (0015):** canonical records and maintenance for individually tracked durable pieces.
- **FF&E (0120):** lifecycle of furniture and equipment; decorative art may be linked where classified as a tracked asset, but 0123 retains styling assignment.
- **Finance (0023):** payment, capitalization, depreciation, valuation policy, insurance accounting, and financial posting.
- **Legal Affairs (0035):** ownership, loan, licence, consignment, and rights contracts.

0123 may initiate a documented design or replacement request, but it must not create purchase orders, stock balances, asset records, invoices, valuations, or accounting entries itself.

## 16. Housekeeping and operational presentation

Housekeeping (0019) may use approved styling guides for room setup and presentation. The workflow should support:
- Room-specific styling checklist references.
- Confirmation that required pieces are present and correctly placed.
- Approved substitutes where the original piece is temporarily unavailable.
- Reporting of missing, damaged, or misplaced items.
- Special handling and cleaning instructions.
- Escalation for items requiring specialist care.

A styling checklist does not replace room cleanliness, inspection, or readiness approval. A missing decorative item must not automatically change room availability or reservation status.

## 17. Reporting and management views

Reports may include:
- Decorative collections by group, property, building, room type, and room.
- Catalogue items by ownership and custody status.
- Items on loan, consignment, or lease with upcoming expiry/return dates.
- Artwork with incomplete provenance or rights documentation.
- Items with restricted reproduction or photography permissions.
- Current display assignments and unverified locations.
- Rotation schedules and overdue movements.
- Condition issues, incidents, and conservation referrals.
- Missing or damaged pieces.
- Approved styling variations by property.
- Items requiring specialist mounting, handling, or maintenance.
- Reconciliation between catalogue, asset register, and physical verification.

Reports must distinguish unknown, unverified, pending, approved, and confirmed information. Estimated values, authenticity, or rights status must never be presented as verified facts.

## 18. Roles, permissions, and segregation of duties

Possible roles:
- **Central brand/design curator:** defines group decorative direction and portfolio collections.
- **Property styling coordinator:** manages local collections and room assignments.
- **Curator/artwork specialist:** researches and documents pieces within their competence.
- **Rights/legal reviewer:** reviews ownership, licence, loan, and reproduction terms.
- **Asset custodian:** manages custody and verified location for tracked pieces.
- **Housekeeping reviewer:** confirms operational presentation and approved care instructions.
- **Facilities/safety reviewer:** reviews mounting and physical placement risks.
- **Security reviewer:** manages incidents and restricted high-value items.
- **Approver:** authorizes collection standards, display assignments, and exceptions.
- **Document controller:** maintains controlled certificates, contracts, and evidence.

Permissions must be server-side and scoped by company, property, location, collection, and role. Functional oversight does not automatically grant cross-property execution rights. The creator or requester should not be the sole approver by default.

## 19. Privacy, security, and document control

- Do not include guest identities, reservation details, or guest belongings in artwork records or styling photographs.
- Avoid photography of occupied rooms unless the property's approved access and privacy procedures permit it.
- Restrict access to high-value item locations, security-sensitive display details, and lender information.
- Restrict contracts, certificates, provenance documents, and commercially sensitive information to authorized roles.
- Do not expose private loan or owner contact details to general operational users.
- Do not place passwords, access codes, keys, or other secrets in item notes.
- Use controlled storage, retention, and audit under 0014 and 0045.
- Keep all user-facing functions within the single responsive Web Application.

## 20. Outage and manual fallback

If the Web Application is unavailable:
- Use the property's approved controlled catalogue and movement forms.
- Record item identity, current and destination location, custodian, date/time, condition, and authorization.
- Preserve loan restrictions and handling instructions.
- Secure high-value or fragile pieces using the property's physical custody procedures.
- Clearly identify draft and superseded styling guides.
- Reconcile movements and display changes after restoration without losing original event times or approvals.

No general offline editing or synchronization architecture is authorized by this decision.

## 21. Pilot questions to resolve before implementation

1. Which pilot property, room types, and shared spaces need decorative collections?
2. What artwork and decorative pieces currently exist, and who owns them?
3. Which pieces are company-owned, property-owned, loaned, leased, or consigned?
4. What provenance, purchase, loan, and licence documentation is available?
5. Who approves artwork selection, display, relocation, and reproduction?
6. Which pieces require individual asset tracking under 0015?
7. Which decorative items can be managed as non-serialized stock under 0017?
8. What level of room-specific placement verification is required?
9. Which pieces require specialist mounting, conservation, or environmental controls?
10. Are indoor plants part of the pilot scope, and who owns their care?
11. Which styling photographs and documents may be used internally or publicly?
12. What process applies to missing, damaged, loaned, or disputed pieces?
13. How will seasonal rotation and temporary removal be scheduled?
14. Which item-location details must be restricted for security reasons?

## 22. Acceptance principles

The capability is ready for later detailed design only if:
- Decorative collections can be scoped by group, property, zone, room type, and individual room.
- Catalogue identity is distinct from canonical asset identity and stock records.
- Ownership, custody, loan, lease, and consignment are distinguishable.
- Provenance and usage-right status are evidence-based and may remain explicitly unknown.
- Physical display assignment is distinct from verified actual location.
- Styling guidance is consistent with approved room layouts and interior design standards.
- Handling, cleaning, mounting, and preservation requirements are supported by appropriate evidence.
- Substitutions, rotation, temporary removal, and returns preserve history and authorization.
- Damage, loss, theft, and incidents link to the relevant authoritative workflows.
- Guest privacy, rights restrictions, and sensitive location information are protected.
- All user-facing functions remain in the single responsive Web Application.

## 23. Approval boundary

This document records an approved artwork, decorative accessory, and styling management decision only. It does not authorize database schema changes, migrations, implementation, purchasing, lending, sale, installation, mounting, restoration, disposal, room alterations, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
