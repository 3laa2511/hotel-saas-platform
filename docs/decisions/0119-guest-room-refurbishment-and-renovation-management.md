# 0119 — Guest Room Refurbishment & Renovation Management

- **Status:** Approved product/design decision
- **Decision:** 0119
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0004 Configurable Approval Workflows; 0015 Asset & Maintenance Management; 0016 Procurement & Supplier Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0022 Reservations & Front Office; 0023 Finance & Accounting; 0026 Facilities & Energy; 0027 Laundry & Linen; 0032 Quality Management; 0035 Legal Affairs & Contract Management; 0044 Backup & Business Continuity; 0045 Information Security & Privacy; 0116 Guest Room & Bathroom Physical Asset Classification; 0117 Guest Room Physical Inventory & Verification; 0118 Guest Room Condition Assessment & Defect Reporting
- **Approval boundary:** Workflow and ownership decision only; no schema, migration, procurement, construction, or implementation authorization

## 1. Purpose

Define a controlled lifecycle for planned refurbishment, renovation, upgrade, and room-improvement projects across company-operated accommodation properties.

The workflow coordinates the project from initial proposal and condition evidence through scope definition, approvals, design/specification, budgeting, procurement, room scheduling, execution oversight, inspection, handover, asset/configuration updates, and operational reopening.

It applies to individual rooms, groups of rooms, room types, suites, bathrooms, and approved guest-facing room facilities. It must support property-specific standards and portfolio-level oversight without assuming every property or room has the same layout, finish, or equipment.

## 2. Scope and terminology

For this decision:
- **Refurbishment** means planned renewal, repair, replacement, or refresh of room finishes, furnishings, equipment, and guest-facing facilities, generally within an approved scope.
- **Renovation** means a more substantial alteration, reconfiguration, or upgrade that may involve building fabric, services, layouts, or specialist contractors.
- **Upgrade / improvement** means an approved change intended to improve functionality, guest experience, accessibility, efficiency, durability, or property standards.
- **Project** means a controlled body of work with defined scope, affected rooms, accountable owner, approvals, schedule, budget, and acceptance criteria.

The exact project classification, accounting treatment, permits, technical requirements, and approval thresholds must be set by authorized company policy and qualified advisers. This decision does not assume that every refurbishment is capital expenditure or that every repair is a renovation.

In scope:
- Planned room and bathroom refurbishment.
- Furniture, fixtures, equipment, finishes, and guest-facility replacement or upgrades.
- Room layout and configuration changes.
- Multi-room, floor, building, or phased property programmes.
- Contractor and supplier coordination.
- Project milestones, inspections, variations, handover, and post-work verification.
- Operational room closure and controlled reopening coordination.
- Links to procurement, finance, asset, inventory, maintenance, housekeeping, facilities, quality, and reservations records.

Out of scope:
- Routine reactive maintenance and ordinary repair work orders.
- Routine housekeeping, cleaning, and room-turnover tasks.
- Direct execution of accounting, purchasing, payroll, or stock transactions by this workflow.
- Architectural or engineering certification by unqualified staff.
- Automatically changing guest reservations or charging guests.
- A public contractor marketplace or construction tender exchange.

## 3. Relationship to existing modules

This workflow coordinates a project but does not replace authoritative domain records:

- **Asset & Maintenance (0015):** owns asset identity, asset lifecycle, maintenance work orders, technical maintenance history, and repair execution.
- **Procurement & Supplier Management (0016):** owns supplier due diligence, RFQs, purchase orders, contracts and procurement lifecycle.
- **Inventory & Warehouse (0017):** owns stock, receipts, issues, transfers, and inventory balances.
- **Housekeeping & Room Readiness (0019):** owns cleaning, room setup, inspections, and operational readiness.
- **Reservations & Front Office (0022):** owns room assignments, reservations, and room availability.
- **Finance & Accounting (0023):** owns budgets as approved financial records, commitments, invoices, payments, capitalization policy, ledger postings, and cost reporting.
- **Facilities & Energy (0026):** owns building services, infrastructure, utility systems, and relevant facility records.
- **Laundry & Linen (0027):** owns textile and linen processing and custody.
- **Quality Management (0032):** owns formal quality inspections, nonconformities, corrective/preventive action, and quality assurance.
- **Legal Affairs (0035):** owns legal review, contracts where assigned, disputes, and legal obligations.
- **0116:** provides the classification rules for room physical assets and capabilities.
- **0117:** verifies physical inventory and room configuration.
- **0118:** assesses existing room condition and records defects.

A project record should link to canonical records in these modules. It must not maintain parallel supplier, purchase-order, invoice, asset, stock, maintenance, linen, reservation, or general-ledger records.

## 4. Project initiation and justification

A project may be proposed based on:
- 0118 condition assessments and recurring defects.
- Asset lifecycle or obsolescence evidence.
- Guest feedback and service-quality trends.
- Accessibility or guest-experience improvements.
- Property standards or approved brand requirements.
- Energy, water, or operating-efficiency opportunities.
- Planned property investment and management priorities.
- Renovation or refurbishment recommendations from qualified specialists.

A proposal should capture:
- Property and affected room/building scope.
- Business objective and rationale.
- Current condition evidence and linked records.
- Desired outcome and measurable acceptance criteria.
- Preliminary scope and exclusions.
- Indicative cost and schedule, clearly marked as estimates.
- Operational impact and room-capacity implications.
- Dependencies, risks, permits, and specialist reviews to investigate.
- Proposed project owner and sponsor.

A proposal is not an approved commitment to spend, procure, close rooms, or start construction.

## 5. Scope definition and design control

Before approval to execute, the project should establish:
- Rooms, zones, and physical areas affected.
- Existing conditions and relevant survey references.
- Work packages and deliverables.
- Items to repair, retain, remove, replace, or add.
- Proposed room configuration and capabilities.
- Materials, finishes, performance requirements, and approved alternatives.
- Technical drawings or specifications where required.
- Accessibility, safety, fire, electrical, water, ventilation, and other specialist requirements as applicable.
- Work exclusions and assumptions.
- Inspection and acceptance criteria.
- Required approvals and responsible specialists.

Designs and specifications must be versioned. Changes after approval must be managed as controlled revisions or variations. Do not assume that a room-type template can be applied without reviewing actual room differences.

No design document in this workflow substitutes for a signed professional design, engineering approval, permit, or statutory certificate where one is required.

## 6. Project classification and governance

The company should configure project classes appropriate to its operating model, such as:
- Cosmetic refresh.
- Furniture and equipment replacement.
- Bathroom refurbishment.
- Room reconfiguration.
- Building-services upgrade.
- Accessibility improvement.
- Major renovation.
- Multi-room or property-wide programme.

Classification may determine required reviews, documentation, risk assessment, procurement approach, and approval route. It must not automatically determine accounting treatment or legal obligations without Finance and qualified review.

Each project must have:
- An accountable project owner.
- An authorized sponsor.
- A property operational representative.
- Relevant technical and departmental reviewers.
- Finance and Procurement participation as required.
- A defined approval path under 0004.
- Separation between approval, purchasing, execution verification, and payment authorization.

No universal monetary thresholds or automatic approvals are introduced here.

## 7. Budget, estimates, commitments, and financial control

The project workflow may coordinate:
- Initial estimates and cost breakdowns.
- Approved project budget reference.
- Cost categories and work-package estimates.
- Contingency assumptions where approved.
- Procurement commitments and change requests.
- Supplier invoices and payment status references.
- Forecast versus actual reporting.
- Project closeout cost summary.

Finance (0023) remains the source of truth for financial records, including budget authorization where defined by company policy, commitments, invoices, payments, capitalization, depreciation, and ledger posting.

Controls:
- Estimates must be distinguishable from approved budgets and actual costs.
- A project approval is not a purchase order or payment authorization.
- A purchase order must be created and approved in Procurement (0016).
- Invoices must follow Finance's validation and approval workflow.
- No project user may directly edit posted accounting entries.
- Cost changes and budget overruns require the approved variation and financial approval path.
- Capital versus expense treatment must be determined by Finance under applicable policy and professional advice.
- Taxes, withholding, statutory charges, and jurisdictional requirements must not be hard-coded by this decision.

## 8. Procurement, suppliers, and contractors

The project may identify required materials, equipment, professional services, and contractor packages. Procurement (0016) owns supplier qualification, RFQ, purchase orders, commercial comparison, and procurement approvals.

The workflow may link:
- Approved supplier and contractor records.
- Scope of work and specifications.
- Contract and purchase-order references.
- Delivery schedules and material submittals.
- Insurance, permits, licences, and qualifications where required.
- Site access and coordination requirements.
- Contractor performance observations.
- Defects, nonconformities, and corrective actions.

Controls:
- No supplier is considered approved solely because it is referenced by a project.
- No purchase or appointment is authorized by a draft project.
- Contract terms and legal obligations require the appropriate Legal and Procurement review.
- Contractor access must be time-bound, property-scoped, and controlled.
- Contractors must not receive unrestricted access to guest data, occupied rooms, or unrelated company systems.
- Contractor performance records must follow company policy and fair review procedures.

## 9. Room scheduling and operational availability

A project schedule should identify:
- Planned start and finish dates.
- Affected rooms and zones.
- Work sequence and dependencies.
- Delivery and storage constraints.
- Noise, dust, odor, water, power, and access impacts.
- Work hours and guest-impact controls.
- Inspection and approval milestones.
- Contingency and delay handling.
- Phased handback dates.

Room availability and reservation changes remain owned by Reservations & Front Office (0022). The project workflow may request a planned operational hold, but it must not silently change room availability.

Before an authorized room closure:
- Identify affected rooms and effective dates.
- Review existing and future reservations.
- Assign an authorized operational owner to manage availability decisions and guest impact.
- Coordinate alternative room arrangements through existing reservation procedures.
- Record the authority and reason for the hold.
- Protect in-progress stays; no automatic guest relocation or cancellation.

A room must not be treated as unavailable or available solely because a project milestone was edited. Operational restrictions and releases must be confirmed through the authoritative workflow.

## 10. Execution oversight and progress

The project may track work packages and milestones such as:
- Site preparation and protection.
- Removal and disposal.
- Civil, finish, or building-services work.
- Electrical, plumbing, HVAC, and specialist installation.
- Furniture, fixtures, and equipment installation.
- Decoration and final finishes.
- Testing and commissioning.
- Cleaning and housekeeping handover.
- Inspection, snagging, and final acceptance.

For each work package, record:
- Responsible party.
- Planned and actual dates.
- Dependencies.
- Progress evidence.
- Inspection requirements.
- Blockers and risks.
- Variations and approvals.
- Linked procurement, maintenance, asset, or quality records.

Progress percentages and contractor-reported completion must be clearly distinguished from independently verified completion. AI-generated summaries or estimates must not approve work, accept variations, or authorize payment.

## 11. Change control and variations

A change may be requested due to:
- Hidden conditions discovered during work.
- Material unavailability or approved substitution.
- Design improvement.
- Safety or technical requirement.
- Guest or operational impact.
- Cost or schedule change.
- Scope omission or error.

A variation request should describe:
- Original approved scope.
- Proposed change and rationale.
- Affected rooms and work packages.
- Technical and quality implications.
- Cost and schedule impact.
- Operational and guest impact.
- Updated risk assessment.
- Required reviewers and approvers.
- Versioned drawings/specifications where applicable.

No variation may be treated as approved merely because work has begun or a supplier has proposed it. Emergency protective action must follow the relevant safety and emergency policy; subsequent commercial or scope regularization remains subject to formal review.

## 12. Quality, inspections, testing, and commissioning

Inspection and acceptance plans should be defined before execution and may include:
- Material and sample approval.
- Concealed-work inspections where required.
- Installation and workmanship checks.
- Functional testing of equipment and building services.
- Water, drainage, electrical, HVAC, and other specialist testing as applicable.
- Accessibility and safety review by qualified personnel.
- Finish and appearance inspection.
- Room configuration and equipment verification.
- Defect and snag-list management.
- Required certificates, warranties, manuals, and as-built records.

Quality Management (0032) owns formal quality findings and CAPA where invoked. Asset & Maintenance (0015) owns maintenance records and asset updates. Facilities (0026) owns relevant infrastructure records. Qualified specialists own technical clearance within their competence.

A project cannot self-certify regulatory compliance. Acceptance criteria must identify who is qualified to sign off each technical or statutory requirement.

## 13. Handover and room reopening

Handover should confirm, as applicable:
- Approved scope completed or outstanding exceptions documented.
- Required inspections and tests passed.
- Critical defects resolved and non-critical exceptions formally accepted by authorized roles.
- Required permits, certificates, warranties, manuals, and as-built documentation received.
- Asset and equipment records updated by their authoritative owners.
- Inventory and linen movements reconciled by their owning modules.
- Room configuration and physical inventory verified through 0117 where required.
- Condition reassessed through 0118 where required.
- Cleaning, setup, and readiness completed by Housekeeping (0019).
- Facilities and maintenance records updated.
- Reservations and Front Office receive an authorized release signal.
- Final handover and acceptance are recorded with date, authority, and evidence references.

Project completion is not equivalent to room readiness. A room may return to availability only after required technical clearance, project handover, housekeeping readiness, and the authorized Reservations/Front Office release process are complete.

Outstanding minor work may be carried forward only through an approved exception with an owner, due date, operational impact, and review authority. Critical safety or technical blockers cannot be waived by an unauthorized project role.

## 14. Asset, inventory, and room configuration updates

After installation, removal, or replacement:
- Asset & Maintenance (0015) owns asset registration, assignment, lifecycle, and disposal records.
- Inventory (0017) owns stock receipt, issue, return, and balance adjustments.
- Laundry & Linen (0027) owns textile and linen custody.
- 0116 classification rules determine whether an item is a fixed fixture, durable movable asset, consumable, textile, room capability, or guest-owned item.
- 0117 verifies the resulting physical room inventory and configuration where required.
- 0118 records the post-work condition where required.

The project record stores references and handover evidence; it does not directly create duplicate ledgers or bypass receiving, tagging, disposal, or stock-control approvals.

## 15. Safety, environmental, and occupied-property controls

Project plans must identify risks relevant to the work, including:
- Contractor and employee site safety.
- Guest, visitor, and staff segregation from work areas.
- Fire exits and emergency routes.
- Dust, fumes, noise, vibration, and hazardous materials.
- Water and electrical isolation.
- Hot work and other permit-controlled activities where applicable.
- Waste handling and disposal.
- Working at height and confined spaces where applicable.
- Protection of adjacent occupied rooms and public areas.
- Security of tools, materials, keys, and access credentials.

The appropriate qualified safety, facilities, engineering, and legal roles must determine applicable requirements. This decision does not declare a particular work method, permit, or certification sufficient.

No work should proceed in an occupied room without the property's approved access, guest-notification, and safety procedure. Emergency and life-safety systems must not be disabled except through authorized procedures with required protective controls.

## 16. Risk, delay, and issue management

The project should maintain a controlled risk and issue register covering:
- Scope uncertainty and hidden conditions.
- Cost escalation and funding availability.
- Material or contractor delays.
- Technical incompatibility.
- Permit and regulatory dependencies.
- Guest disruption and room-capacity loss.
- Quality defects and rework.
- Safety and environmental risks.
- Data, access, and contractor-security risks.
- Handover and documentation gaps.

Each material risk or issue should have an owner, impact, likelihood or priority under approved policy, mitigation, due date, escalation path, and history.

Project delay must be visible to property operations and Reservations where room availability is affected. No automated guest compensation, refund, or relocation decision is authorized by this workflow.

## 17. Roles and segregation of duties

Possible roles:
- **Project sponsor:** accountable for business rationale and sponsorship.
- **Project manager/coordinator:** manages scope, milestones, dependencies, risks, and reporting.
- **Property operations representative:** coordinates room access, operational holds, guest impact, and handover.
- **Technical/design reviewer:** reviews specifications and technical suitability within competence.
- **Procurement owner:** manages sourcing, supplier qualification, and purchasing records.
- **Finance reviewer:** validates budget treatment and financial controls.
- **Legal reviewer:** reviews contracts, permits, disputes, and obligations where required.
- **Contractor/supplier:** performs only the contracted scope under controlled access.
- **Quality inspector:** performs required independent inspection.
- **Asset/facilities owner:** updates authoritative records and technical clearances.
- **Authorized approver:** approves project stages and variations within delegated authority.

The same person should not approve their own project proposal, variation, procurement, work acceptance, and payment by default. Separation of duties and delegated authority must follow 0004 and company policy. Functional oversight does not grant automatic cross-property execution rights.

## 18. Documents, evidence, and audit

The project may reference or store controlled documents such as:
- Approved scope and specifications.
- Drawings and revision history.
- Estimates and approved budget references.
- RFQs, contracts, and purchase-order references.
- Method statements and risk assessments.
- Permits, certificates, inspection reports, and test results.
- Material and sample approvals.
- Progress and defect evidence.
- Warranties, manuals, and as-built records.
- Handover and acceptance records.

Document Management (0014) remains authoritative for controlled document storage and versioning. Sensitive commercial, legal, and security documents must have restricted access.

Preserve:
- Project creation and approval history.
- Scope and design versions.
- Budget and variation approvals.
- Room closure and release references.
- Supplier and contractor references.
- Milestones, inspections, and evidence.
- Decisions, exceptions, and acceptance authority.
- Asset, inventory, facilities, and maintenance references.
- Handover and project closure.

Historical project records must remain interpretable after room changes, supplier changes, or policy updates.

## 19. Reporting and portfolio oversight

Management reporting may include:
- Proposed, approved, active, paused, and completed projects.
- Projects by property, building, floor, room type, and work category.
- Planned versus actual schedule and milestone variance.
- Estimated, approved, committed, and actual cost, each clearly distinguished.
- Room-nights or room-capacity impact using authoritative availability data.
- Open variations, risks, issues, defects, and exceptions.
- Contractor and supplier performance references.
- Inspection, handover, and documentation completion.
- Asset and room-configuration update status.
- Post-completion defects and rework trends.

Reports must show source, period, status, and data freshness. Portfolio comparisons must account for differences in property type and project scope. Project dashboards do not replace Finance's official financial statements or Procurement's official supplier records.

## 20. Privacy, security, and access

- Restrict project access by company, property, project assignment, and role.
- Limit contractor access to approved areas, dates, and information.
- Do not expose guest identities, reservation details, or personal data to contractors unless strictly necessary and separately authorized.
- Do not photograph guests or guest belongings as project evidence.
- Store drawings, access details, security-sensitive plans, and commercial documents under appropriate classification.
- Do not store keys, passwords, alarm codes, or other secrets in ordinary project notes.
- Apply retention, deletion, encryption, and audit controls under 0045 and 0014.
- Keep all project interfaces within the single responsive Web Application.

## 21. Outage and manual fallback

If the Web Application is unavailable:
- Use approved controlled project forms and site records.
- Preserve project identifier, revision, room scope, author, and observation/approval timestamps.
- Follow existing safety, emergency, procurement, and financial authorization processes; system outage does not relax approval requirements.
- Secure paper records and restrict access.
- Reconcile records after restoration, checking for duplicate variations, milestones, inspections, and handover evidence.
- Preserve the original event time and later system-entry time.

No general offline-write synchronization architecture or authority to bypass source modules is approved by this decision.

## 22. Pilot questions to resolve before implementation

1. Which pilot property and room categories will be eligible for the first refurbishment project?
2. Who sponsors projects and who owns day-to-day project coordination?
3. What project classes and approval routes will be used?
4. Which design and technical reviews are mandatory for each class?
5. How will Finance distinguish estimates, approved budgets, commitments, actual costs, and capital versus expense treatment?
6. Which procurement and contract records must be linked?
7. Who can request room holds and who authorizes them?
8. How will the property protect existing reservations and in-progress stays?
9. Which inspections, certificates, warranties, and as-built documents are required at handover?
10. What criteria permit a room to be released back to Reservations and Front Office?
11. Which asset, inventory, linen, room-inventory, condition, and housekeeping updates are required before reopening?
12. What manual site and approval records are used during system outages?

## 23. Acceptance principles

The workflow is ready for later detailed design only if:
- A project can be proposed with a defined business rationale, room scope, and preliminary impact.
- Scope, specifications, and revisions are controlled and auditable.
- Estimates, approved budgets, commitments, invoices, and actual costs remain distinct and owned by Finance/Procurement.
- Project approvals, variations, purchasing, work acceptance, and payment are appropriately segregated.
- Room closures and releases are coordinated through authorized Reservations and Front Office processes.
- Contractors have limited, time-bound, property-scoped access.
- Milestone completion is distinguished from independently inspected and accepted work.
- Technical, safety, and statutory clearances are provided only by appropriately qualified authorized personnel.
- Asset, inventory, linen, maintenance, facilities, and housekeeping records are updated by their authoritative owners.
- Reopening requires project handover plus applicable technical clearance and housekeeping readiness.
- Historical project, variation, evidence, and approval records are preserved.
- All user-facing project functions remain in the single responsive Web Application.

## 24. Approval boundary

This document records an approved workflow decision only. It does not authorize database schema changes, migrations, implementation, property refurbishment, construction, contractor appointment, procurement, budget commitment, room closure, technical certification, accounting treatment, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
