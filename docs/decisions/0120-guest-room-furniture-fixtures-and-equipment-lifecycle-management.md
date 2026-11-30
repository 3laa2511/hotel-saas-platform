# 0120 — Guest Room Furniture, Fixtures & Equipment Lifecycle Management

- **Status:** Approved product/design decision
- **Decision:** 0120
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0016 Procurement & Supplier Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0023 Finance & Accounting; 0026 Facilities & Energy; 0027 Laundry & Linen; 0032 Quality Management; 0045 Information Security & Privacy; 0116 Guest Room & Bathroom Physical Asset Classification; 0117 Guest Room Physical Inventory & Verification; 0118 Guest Room Condition Assessment & Defect Reporting; 0119 Guest Room Refurbishment & Renovation Management
- **Approval boundary:** Lifecycle and ownership decision only; no schema, migration, purchasing, asset registration, disposal, or implementation authorization

## 1. Purpose

Define how the company plans, specifies, acquires, receives, assigns, installs, uses, maintains, relocates, replaces, retires, and disposes of furniture, fixtures, and equipment (FF&E) intended for guest rooms and associated guest-facing spaces.

The decision establishes a coordinated lifecycle view for room FF&E while preserving the authoritative responsibilities of Asset & Maintenance (0015), Procurement (0016), Inventory (0017), Finance (0023), Facilities (0026), Laundry & Linen (0027), and other owning modules.

It supports different property types, room configurations, operating standards, and useful-life expectations. It does not assume that every room has the same furniture or equipment, nor that every physical item qualifies as a capital asset.

## 2. Scope and terminology

For this decision, FF&E may include:
- Beds, bed frames, mattresses, headboards, bedside tables, desks, chairs, sofas, wardrobes, luggage racks, and other movable furnishings.
- Lamps, mirrors, televisions, refrigerators, safes, appliances, and guest-use equipment.
- Guest-facing fixtures and fittings where the company classifies them as tracked FF&E rather than fixed building infrastructure.
- Durable room accessories and equipment assigned to a room or shared guest area.
- Replacement components and accessories where separately controlled.

The boundary between fixed building fixtures, durable movable assets, consumables, textiles, and room capabilities must follow 0116. Classification is based on the item's nature and ownership, not merely where it is located.

Out of scope:
- Fixed building fabric and infrastructure where owned by Facilities (0026).
- Consumables and ordinary stock balances owned by Inventory (0017).
- Linen and reusable textiles owned by Laundry & Linen (0027).
- Guest-owned belongings.
- A duplicate asset register, maintenance system, procurement system, or accounting ledger.
- Automatically charging guests or employees for missing or damaged items.

## 3. Relationship to existing decisions and source-of-truth boundaries

- **0116** classifies room physical items and determines their authoritative owner.
- **0015 Asset & Maintenance** owns canonical asset identity, asset register, assignment, lifecycle state, maintenance history, work orders, and disposal controls.
- **0016 Procurement & Supplier Management** owns supplier records, sourcing, RFQs, purchase orders, and procurement approvals.
- **0017 Inventory & Warehouse** owns stock catalogue, quantities, receipts, issues, transfers, and stock balances.
- **0023 Finance & Accounting** owns financial recognition, capitalization policy, depreciation, invoice/payment records, and ledger postings.
- **0026 Facilities & Energy** owns fixed building infrastructure and relevant facility systems.
- **0027 Laundry & Linen** owns textile and linen custody and processing.
- **0019 Housekeeping & Room Readiness** owns room setup, cleaning, and operational readiness.
- **0117** verifies physical room inventory and expected configuration.
- **0118** assesses condition and reports defects.
- **0119** coordinates refurbishment and renovation projects.

0120 coordinates FF&E requirements, room allocation, lifecycle milestones, and cross-module references. It must not create a second identity or authoritative lifecycle record for an item already managed by 0015.

## 4. FF&E planning and room standards

Authorized property and central functional teams may define:
- Standard FF&E sets by property type and room category.
- Optional, conditional, and property-specific equipment.
- Brand and design standards.
- Performance, durability, safety, cleaning, maintenance, and warranty requirements.
- Approved manufacturers or specification families where procurement policy allows.
- Expected service-life guidance for planning, not automatic retirement.
- Replacement priorities and lifecycle budgets.

A room standard should identify:
- Item category and classification under 0116.
- Required capability or quantity, where meaningful.
- Approved specification and acceptable alternatives.
- Whether individual asset tracking is required.
- Installation and acceptance requirements.
- Maintenance and inspection needs.
- Responsible owning department.
- Effective version and approval history.

Standards are templates, not proof that an item is physically present. Actual room contents must be verified through 0117. Approved room exceptions must remain visible and auditable.

## 5. Lifecycle stages

The coordinated lifecycle may include:

1. **Requirement identified:** a room standard, condition finding, guest experience need, refurbishment, or replacement plan creates a requirement.
2. **Specification prepared:** authorized teams define performance, dimensions, compatibility, finish, quantity, and acceptance criteria.
3. **Funding reviewed:** Finance validates the relevant budget and accounting considerations.
4. **Sourcing and approval:** Procurement manages supplier evaluation and purchasing.
5. **Ordered:** an approved purchase order exists in Procurement.
6. **Received:** delivery is checked and receipt recorded by the authoritative procurement/inventory process.
7. **Inspected and accepted:** condition, quantity, specification, documentation, and safety checks are completed by authorized personnel.
8. **Asset registered or stock recorded:** the authoritative module records the item according to its classification.
9. **Assigned and installed:** the canonical item is associated with a room or location and physically installed.
10. **In service:** item is available for its intended operational use.
11. **Maintained or repaired:** maintenance is handled through 0015 and relevant specialist modules.
12. **Relocated or reassigned:** an authorized movement is recorded by the owning module and confirmed at the destination where required.
13. **Under review / restricted:** damage, safety concern, obsolescence, or repeated failure triggers assessment.
14. **Replaced or retired:** authorized owners complete replacement or retirement in the source-of-truth system.
15. **Disposed / transferred:** disposal, sale, donation, recycling, or transfer follows approved asset, procurement, finance, legal, and environmental procedures.

Exact lifecycle statuses and transitions are subject to detailed design. This conceptual sequence does not authorize any transaction.

## 6. Specification and selection

Before procurement, the requirement should capture, where relevant:
- Room type and intended use.
- Physical dimensions and installation constraints.
- Capacity and load ratings where applicable.
- Material, finish, durability, and cleaning compatibility.
- Electrical, plumbing, network, or other service dependencies.
- Accessibility and ergonomic considerations.
- Guest safety and child-safety considerations where applicable.
- Energy and water efficiency requirements where relevant.
- Warranty, serviceability, spare parts, and support.
- Expected delivery, installation, commissioning, and training needs.
- Approved alternatives and substitution limits.

Technical suitability must be reviewed by qualified personnel. The platform must not infer that a product is safe or compliant solely because a supplier catalogue or AI recommendation describes it that way.

## 7. Procurement and supplier coordination

Procurement (0016) remains authoritative for:
- Supplier onboarding and due diligence.
- RFQ and quotation comparison.
- Commercial approvals.
- Purchase orders and contractual terms.
- Delivery and supplier performance records.

The FF&E lifecycle view may link requirements to those records and track expected room deployment.

Controls:
- A room requirement is not a purchase authorization.
- A quotation is not an approved purchase order.
- No item is considered company-owned or accepted merely because it was delivered to the property.
- Supplier substitutions require review against approved specifications and delegated authority.
- Warranty, service, and return terms should be captured in the appropriate procurement/document records.
- Contractor or supplier access to guest areas must be limited, time-bound, and property-scoped.

## 8. Receiving, inspection, and acceptance

At delivery, the responsible receiving team should verify:
- Item identity and description.
- Quantity and delivery condition.
- Specification and approved substitution.
- Serial number, model, and manufacturer details where applicable.
- Required accessories and components.
- Warranty and operating documentation.
- Visible damage, missing parts, and packaging condition.
- Installation or commissioning requirements.
- Required certificates or specialist test evidence where applicable.

Receipt, stock acceptance, and asset capitalization are different events:
- Inventory (0017) records stock receipt and quantity movements for stock-managed items.
- Asset & Maintenance (0015) registers individual durable assets and their canonical identity where required.
- Finance (0023) determines financial recognition and posting.
- Procurement (0016) retains purchase-order and supplier records.

Rejected, damaged, incomplete, or nonconforming deliveries must be routed through the authoritative procurement, inventory, quality, and supplier processes. Do not mark a room asset as installed or in service before required acceptance and installation checks are complete.

## 9. Asset identity, tagging, and room assignment

Where individual asset tracking is required:
- Asset & Maintenance (0015) creates and owns the canonical asset identity.
- Identifiers such as serial numbers, manufacturer, model, and asset tag should be captured where appropriate.
- Asset tags or QR labels may be used only under an approved property policy and suitable physical conditions.
- Room assignment must reference the canonical asset record.
- Assignment history must preserve previous room/location, effective dates, and authorized movement.
- A room checklist must reference the asset rather than create a second record.
- Items not requiring individual asset tracking remain governed by their appropriate inventory or capability record.

No particular barcode, RFID, QR, or tagging vendor is selected by this decision.

## 10. Installation, commissioning, and room deployment

Installation may require:
- Approved work instructions and installation scope.
- Room access and operational scheduling.
- Qualified installers for electrical, plumbing, structural, or other specialist work.
- Protection of guests, staff, and adjacent occupied areas.
- Functional testing and commissioning.
- Safe disposal of packaging and removed items.
- Documentation of serial numbers, installation date, and warranty start where applicable.
- Confirmation that the installed item matches the approved room specification.

Installation is not complete merely because an item has been delivered or assigned in a record. Physical installation and any required specialist tests must be confirmed.

Where deployment is part of a refurbishment project, 0119 coordinates the project and handover. The FF&E owner updates the authoritative asset or inventory records.

## 11. In-service use and maintenance

Once in service:
- Asset & Maintenance (0015) owns preventive and corrective maintenance records for tracked assets.
- Housekeeping (0019) owns routine room setup and visual housekeeping checks within its scope.
- Facilities (0026) owns relevant fixed building systems and infrastructure.
- Laundry & Linen (0027) owns textile and linen processing.
- Inventory (0017) owns consumable and replacement stock.
- Condition findings are recorded through 0118 and routed to the appropriate owner.

Maintenance schedules, service intervals, safety inspections, and useful-life assumptions must be based on manufacturer guidance, qualified technical advice, property risk, and approved policy. This decision does not invent universal intervals.

A maintenance report does not automatically mean an item is safe to return to service; required technical clearance must come from authorized qualified personnel.

## 12. Relocation, reassignment, and temporary removal

Movements may occur because of:
- Room refurbishment or renovation.
- Operational reconfiguration.
- Maintenance or repair.
- Temporary storage.
- Replacement or surplus redistribution.
- Property-to-property transfer where separately authorized.

Movement controls:
- Identify the canonical asset or stock item.
- Record source and destination locations.
- Record custodian or responsible department where applicable.
- Capture reason, authorizer, movement time, and expected return date for temporary moves.
- Confirm receipt at the destination where policy requires.
- Preserve assignment history.
- Reconcile the physical location with the authoritative record.
- Route stock movements through Inventory (0017) and asset movements through Asset & Maintenance (0015).

A planned move, dispatch note, or task assignment is not proof that the item arrived. No movement may bypass approval or custody controls defined by the owning module.

## 13. Condition, damage, loss, and replacement

When an item is damaged, missing, unsafe, or repeatedly failing:
- Record the observed condition through 0118 or the relevant authoritative incident process.
- Verify presence and room assignment through 0117 where needed.
- Link the canonical asset or inventory record.
- Route repair to Asset & Maintenance (0015), Facilities (0026), or another qualified owner.
- Route safety concerns through Security & Safety (0021) and applicable emergency procedures.
- Assess repair versus replacement using approved technical and financial criteria.
- Preserve the original item history when a replacement is installed.
- Update room standards and configuration if the replacement changes the approved specification.

Do not automatically attribute damage or loss to a guest or employee. Any investigation, liability decision, or charge requires a separate authorized process with evidence and appropriate review.

## 14. Useful life, obsolescence, and lifecycle review

The company may maintain planning guidance for:
- Expected service life.
- Warranty expiry.
- Spare-parts availability.
- Repair frequency and cost.
- Energy or operating efficiency.
- Guest complaints and condition trends.
- Safety notices or manufacturer recalls.
- Compatibility with current room standards.
- Refurbishment and replacement programme timing.

Useful-life guidance is not an automatic disposal date. An item must not be retired solely because a target age has elapsed. Review must consider actual condition, safety, repairability, financial treatment, operational need, and authorized approval.

Repeated failures or safety concerns may require immediate restriction and specialist assessment regardless of age.

## 15. Retirement, disposal, and transfer

When an item is no longer suitable:
- Record the reason for proposed retirement.
- Confirm identity, location, ownership, and condition.
- Check whether repair, reuse, refurbishment, redeployment, or donation is appropriate.
- Obtain required technical, asset, Finance, Procurement, Legal, and management approvals.
- Remove the item from room assignment through the authoritative asset workflow.
- Record disposal, sale, donation, recycling, return, or transfer through the proper source module.
- Update financial records through Finance (0023).
- Preserve evidence, approvals, proceeds, and chain of custody where required.
- Update the room standard or replacement requirement if necessary.

No item may be deleted from the asset register simply to hide loss, damage, or an unresolved discrepancy. Disposal and write-off are distinct controlled events.

## 16. Financial ownership and cost visibility

The FF&E lifecycle view may present linked cost information such as:
- Estimate and approved budget reference.
- Purchase-order value.
- Invoice and payment status references.
- Installation and commissioning cost.
- Maintenance and repair cost.
- Warranty recovery or supplier credit reference.
- Replacement and disposal proceeds.

Finance (0023) remains the source of truth for:
- Capital versus expense classification.
- Asset capitalization and depreciation.
- Fixed-asset register financial values.
- Impairment, write-off, and disposal accounting.
- Tax treatment, invoices, payments, and ledger entries.

The lifecycle workflow must not calculate or post depreciation, create journal entries, edit invoices, or change payment status. Financial policy and jurisdictional requirements require Finance and qualified professional review.

## 17. Warranty, manuals, and product documentation

Relevant documentation may include:
- Warranty terms and expiry.
- Manufacturer manuals and care instructions.
- Installation and commissioning records.
- Service-provider details.
- Spare-parts references.
- Recall and safety notices.
- Product certificates and test reports.
- Approved specifications and substitutions.

Document Management (0014) remains authoritative for controlled document storage and versioning. The asset record may link to the applicable documents. Access must be restricted where documents contain commercial, security, or supplier-sensitive information.

Warranty claims and supplier disputes should be linked to Procurement (0016), Legal (0035), and Finance (0023) as appropriate.

## 18. Safety, accessibility, and sustainability considerations

FF&E selection, installation, and use should consider:
- Stability, anchoring, load capacity, and tip-over risk.
- Electrical and fire safety.
- Material durability and cleanability.
- Accessibility and ease of use.
- Child safety where relevant.
- Water and energy consumption for applicable equipment.
- Repairability, spare-parts availability, and expected life.
- Reuse, recycling, and responsible disposal.
- Manufacturer recalls and safety alerts.

Qualified reviewers must determine applicable standards and compliance requirements. This workflow does not certify a product or room as safe or accessible.

## 19. Reporting and management views

Reports may include:
- FF&E requirements and standard coverage by property and room type.
- Installed items and room assignments using canonical asset references.
- Items received, awaiting inspection, awaiting installation, or held for nonconformance.
- Warranty expiry and service documentation gaps.
- Asset movements and location discrepancies.
- Condition and maintenance trends.
- Repair versus replacement recommendations, clearly marked as advisory.
- Age and useful-life planning views.
- Replacement programme priorities.
- Retired, transferred, and disposed items.
- Cost summaries linked to Finance's authoritative records.

Reports must distinguish expected standards from verified physical presence, estimates from actual financial records, and advisory forecasts from approved decisions.

## 20. Roles, permissions, and segregation of duties

Possible roles:
- **Central FF&E standards owner:** maintains portfolio standards and approved specification guidance.
- **Property FF&E coordinator:** coordinates room requirements and local deployment.
- **Asset custodian:** manages physical custody and movement under 0015.
- **Procurement owner:** manages supplier sourcing and purchasing under 0016.
- **Receiving team:** verifies delivery and records receipt under the correct module.
- **Technical installer / specialist:** installs and commissions within qualification and authorization.
- **Housekeeping representative:** coordinates room setup and readiness.
- **Finance reviewer:** determines financial treatment and validates financial records.
- **Approver:** authorizes lifecycle decisions within delegated authority.

Permissions must be server-side and scoped by company, property, department, assignment, and role. Functional oversight does not automatically grant cross-property execution rights.

Segregate requirement approval, procurement, receiving, asset registration, custody, disposal approval, and financial posting as required by company policy. A person should not approve their own purchase, receipt, asset write-off, and payment by default.

## 21. Audit and history

Preserve:
- Standard and specification versions.
- Requirement and approval history.
- Procurement and receipt references.
- Canonical asset or stock identity.
- Installation and commissioning evidence.
- Room assignment and movement history.
- Maintenance and condition references.
- Warranty and recall history.
- Replacement, retirement, and disposal approvals.
- Financial record references.
- Responsible users and timestamps.

Do not overwrite historical assignments or delete retired item history. Corrections must be attributable and auditable.

## 22. Privacy, security, and access

- Do not inventory or photograph guest-owned belongings.
- Restrict asset location and security-sensitive equipment details to authorized staff.
- Do not store safe combinations, passwords, keys, alarm codes, or other secrets in ordinary FF&E notes.
- Limit contractor and supplier access to approved scope, location, and time.
- Protect attachments and manuals from public access.
- Apply retention, deletion, encryption, and audit controls under 0045 and Document Management (0014).
- Keep all user-facing functions within the single responsive Web Application.

## 23. Outage and manual fallback

If the Web Application is unavailable:
- Follow existing controlled paper procedures for receiving, custody, and movement.
- Preserve canonical asset/stock identifiers where known, source and destination, authorizer, custodian, and event time.
- Do not bypass purchasing, receiving, asset disposal, or financial approval controls.
- Secure paper records and restrict access.
- Reconcile after restoration and check for duplicate movements or registrations.
- Preserve the original event time and later system-entry time.

No general offline-write synchronization architecture is authorized by this decision.

## 24. Pilot questions to resolve before implementation

1. Which pilot property and room categories will be included in the first FF&E baseline?
2. Which FF&E categories require individual asset tracking and which remain inventory or room-capability records?
3. Who owns central room standards and who approves property-specific exceptions?
4. Which identifiers or tags are already used for durable assets?
5. What receiving and acceptance checks are required for each major category?
6. Which items require specialist installation or commissioning?
7. Who is accountable for room custody and asset movement confirmation?
8. Which warranty and recall data must be captured at pilot stage?
9. What condition or failure thresholds trigger repair, replacement, or restricted use?
10. Which financial reports can be linked without duplicating Finance's records?
11. What disposal and write-off approvals apply to the pilot property?
12. How will 0117 verify room contents after initial deployment or replacement?

## 25. Acceptance principles

The lifecycle is ready for later detailed design only if:
- FF&E requirements can be defined by property and room type with versioned specifications and approved exceptions.
- Each item is classified under 0116 and routed to its authoritative owner.
- Individual durable assets use the canonical asset identity in 0015.
- Stock-managed items use Inventory (0017) without duplicate balances.
- Procurement, receipt, acceptance, installation, and financial recognition remain distinct.
- Room assignment and movement history are auditable and physically confirmed where required.
- Maintenance, condition, and room readiness remain owned by their respective modules.
- Useful-life guidance does not cause automatic retirement or disposal.
- Replacement and disposal require appropriate approvals and preserve history.
- Financial records and accounting treatment remain under Finance (0023).
- Privacy, contractor access, and security-sensitive information are controlled.
- All user-facing functions remain in the single responsive Web Application.

## 26. Approval boundary

This document records an approved lifecycle and ownership decision only. It does not authorize database schema changes, migrations, implementation, asset registration, purchasing, supplier appointment, receipt acceptance, room deployment, stock adjustment, maintenance execution, asset retirement, disposal, financial posting, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
