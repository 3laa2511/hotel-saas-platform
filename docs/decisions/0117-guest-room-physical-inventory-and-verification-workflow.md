# 0117 — Guest Room Physical Inventory & Verification Workflow

- **Status:** Approved product/design decision
- **Decision:** 0117
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0023 Finance & Accounting; 0026 Facilities & Energy; 0027 Laundry & Linen; 0032 Quality Management; 0045 Information Security & Privacy; 0116 Guest Room & Bathroom Physical Asset Classification
- **Approval boundary:** Workflow and ownership decision only; no schema, migration, or implementation authorization

## 1. Purpose

Define a controlled, auditable workflow for physically verifying the fixtures, equipment, furniture, amenities, textiles, and room capabilities present in guest rooms.

The workflow compares verified physical conditions against an approved room configuration or checklist, records discrepancies, routes each discrepancy to its authoritative owner, and preserves review and approval history.

It must work across hotels, serviced apartments, chalets, guesthouses, and other company-operated accommodation types. It must support property-specific standards and room exceptions without assuming that all rooms are identical.

## 2. Scope

In scope:
- Initial room and bathroom surveys before a property or room enters operational service.
- Scheduled periodic physical verification.
- Event-driven verification after renovation, maintenance, room moves, equipment replacement, damage, or reported discrepancies.
- Pre-opening and reopening checks where authorized by the property.
- Comparison of expected room capabilities and equipment against actual observed presence and condition.
- Recording missing, additional, damaged, inaccessible, unsafe, unverified, or mismatched items.
- Assigning discrepancies to the responsible department.
- Review, correction, approval, and closure of inventory/verification rounds.
- Room-level and property-level verification history and reports.

Out of scope:
- Replacing the authoritative asset register, stock ledger, linen custody ledger, accounting records, or maintenance work-order system.
- Treating a room checklist as proof of legal, engineering, fire, electrical, hygiene, or accessibility compliance.
- Tracking guest-owned belongings during ordinary room verification.
- Automatically charging guests or employees for missing items.
- Unapproved device-based surveillance, continuous tracking, or automated image recognition.

## 3. Relationship to 0116 classification

0116 defines what an observed item is and which domain owns its authoritative record. 0117 defines how staff verify the item in a physical room.

The workflow must:
- Reference canonical asset IDs where individual assets are tracked.
- Reference Inventory item/catalogue identifiers for consumables without creating new stock balances.
- Reference Laundry & Linen records for reusable textiles where applicable.
- Record room capability presence for features that do not require individual asset tracking.
- Reference building-system or Facilities records for fixed infrastructure.
- Route technical defects to Asset & Maintenance (0015), not maintain a second work-order history.
- Route stock discrepancies to Inventory (0017), not change stock balances directly.
- Route linen discrepancies to Laundry & Linen (0027), not create a parallel linen ledger.
- Route cleaning/readiness findings to Housekeeping (0019).
- Route safety incidents through Security & Safety (0021).

One physical object must not be duplicated merely because it appears on several room checklists.

## 4. Verification plan and checklist templates

Authorized property roles may create versioned verification plans for:
- Property-wide room surveys.
- Room types or accommodation categories.
- Individual room exceptions.
- Bathroom-specific fixture and amenity verification.
- Durable equipment and furniture verification.
- Consumable amenity setup.
- Linen and textile setup.
- Reopening, post-maintenance, or post-renovation verification.

Each checklist item should define:
- The expected capability, category, or referenced item.
- Whether it is required, optional, or conditional for that room.
- The classification and authoritative owner under 0116.
- The expected quantity or presence only where meaningful.
- Acceptable observation choices (present, absent, damaged, inaccessible, not applicable, unable to verify, additional item found).
- Whether a discrepancy requires review or a specialist inspection.
- The evidence required by approved property policy, if any.
- Template version and effective date.

Templates are planning aids, not proof of actual presence. A room-specific approved exception must be visible to the verifier and retained in history. Do not force a room to match a generic template where the physical design legitimately differs.

## 5. Verification workflow lifecycle

A verification round may follow this conceptual lifecycle:

1. **Draft:** scope, rooms, checklist version, schedule, and responsible team are prepared.
2. **Submitted for review:** plan is checked for correct scope and authority.
3. **Approved to execute:** authorized reviewer permits the round to begin.
4. **In progress:** assigned verifiers inspect rooms and record observations.
5. **Discrepancies pending:** findings are routed to their owning departments.
6. **Corrections in progress:** responsible teams perform their own authorized work.
7. **Re-verification required:** affected checklist items or rooms are checked again.
8. **Submitted for final review:** verifier submits completed observations and unresolved exceptions.
9. **Approved / conditionally accepted / rejected:** an authorized reviewer decides based on approved policy.
10. **Closed:** the round is finalized with immutable history and links to outstanding work.

A round must not be closed merely because every checklist line has been filled. Required discrepancies, approvals, or exceptions must be resolved or explicitly accepted by an authorized role according to policy.

This lifecycle is conceptual; exact state names and transition rules will be refined during detailed workflow design.

## 6. Room-by-room verification

For each room, authorized staff may:
- Confirm room identity and current operational context.
- Load the applicable checklist version and approved room exceptions.
- Verify physical presence and visible condition of expected items.
- Record additional items that are not on the template for classification review.
- Record missing, damaged, inaccessible, unsafe, or unverified items.
- Confirm quantity only where a meaningful count is required.
- Reference an existing asset or authoritative domain record.
- Add concise operational notes without recording guest personal data.
- Submit findings for review and departmental routing.

A verifier must distinguish:
- **Not present:** item was checked for and was not found.
- **Not applicable:** the room is not expected to have that capability.
- **Unable to verify:** the verifier could not safely or reasonably confirm the item.
- **Damaged / unsafe:** visible or reported condition requires action.
- **Additional item:** item is present but not represented in the approved configuration and needs classification.
- **Verified present:** item or capability was physically observed.

Do not silently convert "unable to verify" into "present" or "not applicable."

## 7. Discrepancy management and departmental routing

Each discrepancy should include:
- Room and property reference.
- Checklist item and template version.
- Classification under 0116, if known.
- Observation and severity according to approved policy.
- Date/time and verifier identity.
- Canonical asset, stock, linen, building-system, or room-capability reference where available.
- Responsible department and linked follow-up record.
- Status and resolution evidence.
- Re-verification requirement where applicable.

Routing examples:
- Missing or damaged durable equipment → Asset & Maintenance (0015), with Inventory/Procurement involvement where replacement stock or purchasing is needed.
- Consumable shortage → Inventory (0017) and Housekeeping (0019) for replenishment execution.
- Linen shortage, damage, or quality issue → Laundry & Linen (0027) and Housekeeping (0019).
- Cleaning or room setup failure → Housekeeping (0019).
- Water, drainage, ventilation, electrical, or fixed building defect → Facilities (0026) and/or Asset & Maintenance (0015).
- Accessibility or safety concern → relevant accessibility owner (0065), Maintenance (0015), and/or Security & Safety (0021).
- Unclassified or duplicate item → asset/inventory domain owners for classification under 0116.

The workflow coordinates and references these actions; it does not execute stock adjustments, asset disposals, purchases, financial postings, or maintenance closure on behalf of the owning module.

## 8. Movement, replacement, and room assignment changes

When equipment or furnishings move between rooms:
- Record the movement through the authoritative asset or inventory workflow.
- Update the room capability or assignment reference after the movement is confirmed.
- Preserve previous room assignment and effective dates.
- Require confirmation at the destination where the operating policy calls for it.
- Do not treat a planned transfer or dispatched task as proof of arrival.
- Reconcile the source and destination rooms when the movement affects their verified configuration.

For replacement:
- Retire or detach the old item only through its authoritative lifecycle.
- Reference the replacement item's canonical identity.
- Record the date the replacement was physically installed and verified.
- Keep historical stay/room records unchanged.

## 9. Verification frequency and triggers

No universal frequency is imposed by this decision. Each property must approve risk-based schedules and event triggers.

Potential triggers include:
- Initial property onboarding and room activation.
- Scheduled periodic verification.
- Room renovation or major refurbishment.
- Asset installation, replacement, relocation, or retirement.
- Significant maintenance completion.
- Damage, loss, safety concern, or repeated guest complaint.
- Reopening after extended closure.
- Quality audit finding or approved management request.

Schedules must be configurable by property, room category, item criticality, and approved policy. Do not invent mandatory daily, weekly, monthly, or annual intervals.

## 10. Roles, segregation of duties, and approvals

Possible roles:
- **Verification coordinator:** defines scope, checklist version, rooms, and schedule.
- **Room verifier:** physically checks assigned rooms and records observations.
- **Department resolver:** handles discrepancies within the owning department.
- **Independent reviewer:** checks completeness, evidence, and exception handling.
- **Approver:** accepts or rejects the verification round within delegated authority.
- **Property management:** reviews outstanding exceptions and operational impact.
- **Central functional owner:** provides standards and oversight without automatic cross-property execution rights.

The same person should not approve their own verification round by default. Exceptions require an explicit approved policy and audit trail. Technical clearance must come from qualified authorized personnel; a general room verifier cannot certify engineering safety or legal compliance.

Permissions must be server-side and scoped by company, property, department, assigned rooms, and role. Functional oversight does not itself grant room access or execution permission.

## 11. Evidence and attachments

Evidence may include:
- A checklist observation.
- A reference to an existing asset or maintenance record.
- A limited photograph of a fixture or equipment defect where policy permits.
- A signed or acknowledged review record.
- Manufacturer or property documentation reference.

Evidence controls:
- Do not photograph guests, guest documents, personal belongings, medication, or sensitive information.
- Avoid capturing an entire occupied room when a close-up of the relevant fixture is sufficient.
- No bathroom surveillance or continuous image capture.
- Apply private storage, access controls, retention, deletion, and audit under 0014 Document Management and 0045 Information Security & Privacy.
- Do not make photo evidence mandatory where it creates privacy or safety risks.

## 12. Room availability and guest operations

A verification finding may affect room readiness, but it does not itself change reservation or occupancy states.

- Housekeeping (0019) remains authoritative for cleaning and room-readiness status.
- Reservations & Front Office (0022) remains authoritative for room assignment and reservation availability.
- A critical defect may trigger an authorized operational hold through the owning workflow.
- The system must not automatically cancel, relocate, or modify a guest reservation merely because a discrepancy is recorded.
- Rooms with unresolved findings may be conditionally accepted only where approved property policy allows it and the risk/authority is documented.
- Guest-in-progress protection and safe handling of occupied rooms must be respected.

## 13. Reporting and management views

Permitted reporting includes:
- Verification completion by property, room type, and room.
- Verified versus expected room capabilities.
- Missing, additional, damaged, unsafe, and unverified findings.
- Open discrepancies by owner department, severity, and age.
- Re-verification and approval status.
- Repeated findings and recurring equipment faults.
- Room exceptions and template version drift.
- Asset, inventory, linen, and maintenance reference reconciliation.
- Time to resolve discrepancies, with data freshness and scope clearly shown.

Reports must distinguish observed facts from expected template values, and must not imply that a completed checklist certifies regulatory compliance.

## 14. Audit, history, and corrections

Preserve:
- Who created and approved the round.
- Checklist/template version used.
- Which rooms were in scope.
- Who verified each room and when.
- Original observations and subsequent corrections.
- Who resolved and reviewed each discrepancy.
- Linked authoritative work, asset, inventory, or linen references.
- Any accepted exception and the authority/reason for acceptance.
- Final closure and reopening history where allowed.

Do not overwrite completed historical rounds when a checklist template changes. Corrections must be appended or versioned with attribution and timestamps.

## 15. Privacy, security, and data minimization

- Do not inventory, photograph, or describe guest-owned belongings during ordinary room checks.
- Do not collect guest weight, medical readings, identity documents, or unrelated personal information.
- Do not use cameras, microphones, facial recognition, or continuous occupancy tracking for verification.
- Restrict room and asset details to authorized roles and property scope.
- Protect uploaded evidence and operational notes from public access.
- Apply retention and deletion policies under 0045 and relevant document controls.
- Maintain access and change audit trails.

## 16. Outage and manual fallback

If the Web Application is unavailable:
- Use a property-approved controlled paper or offline checklist.
- Record the form identifier, property, room, verifier, date/time, and template version.
- Keep records securely and restrict access.
- Reconcile and enter findings after service restoration, preserving the original observation time and the later entry time.
- Prevent duplicate discrepancy or work-order creation during reconciliation.
- Do not treat an offline checklist as permission to perform restricted asset, stock, financial, or maintenance actions.

No general offline-write synchronization architecture is approved by this decision.

## 17. Pilot questions to resolve before implementation

1. Which pilot room types and physical rooms will be surveyed first?
2. Which department owns the verification schedule and checklist approval?
3. Which items require individual asset verification versus capability-only confirmation?
4. Which consumables and linen items are checked by quantity, and at what operational handoff?
5. Which discrepancies block room readiness, and who has authority to decide?
6. What evidence is genuinely necessary for each finding?
7. Which existing asset, inventory, linen, and maintenance records must be reconciled?
8. What paper fallback form and post-outage reconciliation procedure will the pilot property approve?
9. Which verification frequency is justified by the pilot property's own risk and operating policy?

## 18. Acceptance principles

The workflow is ready for later detailed design only if:
- A verification round can be scoped by property, room, room type, and versioned checklist.
- Actual observations are clearly distinguished from expected template values.
- A room verifier can record present, absent, damaged, unsafe, not applicable, unable to verify, and additional items without ambiguity.
- Every discrepancy can be routed to its authoritative owner and linked to the canonical record.
- Asset, stock, linen, maintenance, and room-readiness ledgers are not duplicated or directly mutated by this workflow.
- Room movements and replacements preserve history and require physical confirmation where policy demands.
- Review, approval, exception, and re-verification steps are auditable and permission-controlled.
- Guest privacy and occupied-room protections are enforced.
- Reports distinguish verification completion from regulatory or technical certification.
- All user-facing functions remain in the single responsive Web Application.

## 19. Approval boundary

This document records an approved workflow decision only. It does not authorize database schema changes, migrations, implementation, bulk physical audits, asset tagging, stock adjustments, linen reconciliation, maintenance execution, procurement, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
