# 0118 — Guest Room Condition Assessment & Defect Reporting

- **Status:** Approved product/design decision
- **Decision:** 0118
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0019 Housekeeping & Room Readiness; 0021 Security & Safety Management; 0026 Facilities & Energy Management; 0032 Quality Management & Standards; 0045 Information Security & Privacy; 0116 Guest Room & Bathroom Physical Asset Classification; 0117 Guest Room Physical Inventory & Verification Workflow
- **Approval boundary:** Workflow and ownership decision only; no schema, migration, or implementation authorization

## 1. Purpose

Define a consistent, auditable process for assessing the observable physical and operational condition of guest rooms and recording defects that require attention.

The process distinguishes ordinary wear, cosmetic deterioration, functional defects, damage, hygiene concerns, and potential safety hazards. It helps property teams determine the appropriate urgency, route findings to the authoritative department, track corrective work, and verify the result.

This decision covers assessment and defect reporting. It does not create a second asset register, maintenance system, housekeeping checklist, safety incident system, or quality audit repository.

## 2. Relationship to existing decisions

The responsibilities remain distinct:

- **0117 Physical Inventory & Verification:** confirms whether expected items and capabilities are present and reconciles observed items against approved room configuration.
- **0118 Condition Assessment:** evaluates the observed condition of rooms, fixtures, furniture, equipment, and facilities, and records defects or deterioration.
- **0015 Asset & Maintenance:** owns asset lifecycle, technical maintenance records, work orders, repair execution, and maintenance closure.
- **0019 Housekeeping & Room Readiness:** owns cleaning, room setup, housekeeping inspections, and operational readiness status.
- **0021 Security & Safety:** owns safety incidents, emergency response, and relevant security controls.
- **0026 Facilities & Energy:** owns building services and infrastructure such as water, electrical distribution, HVAC infrastructure, and energy systems.
- **0032 Quality Management:** owns formal quality inspections, findings, corrective and preventive action, and quality assurance.

A defect report must link to the authoritative record where one exists. This workflow coordinates assessment and follow-up; it must not duplicate technical work orders, safety incident records, or formal quality findings.

## 3. Scope

In scope:
- Initial condition assessment during property onboarding or room commissioning.
- Routine condition assessments according to property-approved schedules.
- Event-driven assessments after guest reports, damage, maintenance, renovation, room moves, or repeated service issues.
- Assessment of room surfaces, doors, windows, furniture, fixtures, bathroom facilities, equipment, and observable building-service conditions.
- Classification of findings by condition, severity, urgency, and operational impact.
- Recording photographs or other evidence where appropriate and privacy-safe.
- Routing defects to the correct owning department.
- Tracking linked corrective action status and required reinspection.
- Room condition history and property-level trend reporting.

Out of scope:
- Technical certification, engineering diagnosis, statutory inspection, or legal compliance attestation by unqualified staff.
- Executing repairs or directly changing maintenance work-order states.
- Creating a duplicate asset register or maintenance history.
- Treating ordinary wear as employee or guest fault.
- Automatically charging a guest or employee for damage.
- Monitoring guests or occupied rooms through cameras, microphones, sensors, or continuous tracking.

## 4. Assessment scope and checklist design

Condition assessment templates may be configured by:
- Property and accommodation type.
- Room category or room configuration.
- Room zone (sleeping area, bathroom, kitchenette, balcony, entrance, or other approved zone).
- Asset or fixture category.
- Assessment trigger (routine, guest-reported, post-maintenance, pre-opening, post-renovation).
- Risk and operational criticality.

A template may include:
- Item or room feature being assessed.
- Canonical asset or facilities reference, if applicable.
- Observable condition criteria.
- Applicable condition options.
- Severity guidance and escalation instructions.
- Whether specialist inspection is required.
- Evidence requirements, if justified.
- Template version, effective date, and approving authority.

Templates must be versioned. A change to a template must not rewrite historical assessments. Property-specific differences and approved room exceptions must remain visible.

## 5. Condition vocabulary

The platform should support a controlled vocabulary that can be configured and localized. At minimum, distinguish:

- **Good / serviceable:** observed condition is acceptable for its intended use.
- **Normal wear:** expected deterioration from ordinary use, without a currently identified functional failure.
- **Cosmetic defect:** appearance is affected but no functional or safety impact has been established.
- **Functional defect:** the item or facility does not operate as intended.
- **Damaged:** physical damage is observed.
- **Hygiene concern:** cleanliness or sanitation concern requiring Housekeeping or specialist review.
- **Potential safety hazard:** an observed condition may create a risk and requires prompt authorized assessment.
- **Unusable / unavailable:** the feature or item cannot currently be used.
- **Unable to assess:** access, occupancy, visibility, or other circumstances prevented reliable assessment.
- **Not applicable:** the feature is not present or not expected in this room configuration.

Do not equate "unable to assess" with good condition. Do not infer hidden defects from appearance alone. Record the observation separately from a suspected cause or diagnosis.

## 6. Assessment workflow lifecycle

A condition assessment may follow this conceptual lifecycle:

1. **Draft:** scope, room list, trigger, template version, and assessor are defined.
2. **Approved to assess:** an authorized coordinator confirms the scope and access arrangements.
3. **In progress:** the assessor records observations for the assigned room and zones.
4. **Findings submitted:** observed defects and evidence are submitted for review.
5. **Triage:** an authorized reviewer confirms classification, urgency, and responsible owner.
6. **Action referred:** the finding is linked to a maintenance, housekeeping, facilities, safety, or quality record.
7. **Correction in progress:** the owning department performs its own authorized workflow.
8. **Awaiting reinspection:** the responsible team reports completion and the condition needs verification.
9. **Reinspected:** an authorized assessor checks the result and records whether the defect is resolved.
10. **Closed / accepted with exception / remains open:** the authorized reviewer records the outcome and any rationale.

These are conceptual lifecycle stages. Exact statuses, transitions, escalation timers, and service levels require later detailed design and property approval.

A defect must not be marked resolved merely because a work order was created or a department reported completion. Where policy requires physical verification, the room or item must be reinspected.

## 7. Defect report content

A defect report should contain, as applicable:
- Property, building, floor, room, and room-zone references.
- Assessment date/time and assessor identity.
- Template version and assessment trigger.
- Affected item, fixture, or facility reference under 0116.
- Observed condition and concise factual description.
- Distinction between observed fact and suspected cause.
- Severity and urgency, with the applicable policy basis.
- Functional, guest-experience, hygiene, or safety impact.
- Whether the room or a specific feature is usable.
- Evidence references, where permitted.
- Responsible department and linked authoritative record.
- Required follow-up and reinspection criteria.
- Triage, correction, acceptance, and closure history.

Do not require a diagnosis from staff who are not qualified to provide one.

## 8. Severity, urgency, and operational impact

The platform should support a configurable triage model. The model must be approved by company and property management with appropriate functional input.

Possible conceptual categories:
- **Critical:** credible immediate danger, major essential-service failure, or condition requiring immediate protective action by authorized personnel.
- **High:** significant defect that materially affects safe or intended room use and requires prompt intervention.
- **Moderate:** functional or material defect that should be scheduled and tracked but does not automatically establish that the whole room is unusable.
- **Low:** minor cosmetic or non-urgent deterioration suitable for planned attention.
- **Observation:** wear or condition worth monitoring without a currently required corrective work order.

Severity and urgency are not interchangeable. A low-severity issue may become urgent due to context; a high-severity issue may require immediate action even if the room is unoccupied.

The platform must not hard-code universal response times, monetary thresholds, or automatic room-blocking rules in this decision.

## 9. Room and guest operational impact

Condition findings may inform room operations but do not directly own room availability.

- Housekeeping (0019) remains authoritative for cleaning and room-readiness state.
- Reservations & Front Office (0022) remains authoritative for room assignment, reservation, and availability.
- Asset & Maintenance (0015) or Facilities (0026) owns technical restrictions and work execution within its remit.
- Security & Safety (0021) owns safety incident handling and emergency procedures.
- Authorized property roles decide whether an affected room or feature must be placed on operational hold, following approved policy.
- A report alone must not automatically cancel or relocate an in-progress guest stay.
- Any room restriction must be communicated to the relevant operational owners through controlled workflow and retained with reason, authority, and effective time.
- Reopening or releasing a restricted room requires the relevant authorized clearance and readiness process.

A completed condition assessment does not mean that a room is clean, stocked, safe, legally compliant, or ready for occupancy.

## 10. Departmental routing and source-of-truth boundaries

Examples of routing:
- Furniture, equipment, locks, appliances, and tracked durable assets → Asset & Maintenance (0015).
- Fixed water, drainage, electrical, ventilation, HVAC, and building infrastructure → Facilities (0026) and/or Asset & Maintenance (0015), according to ownership.
- Cleaning, odor, linen presentation, and housekeeping setup concerns → Housekeeping (0019), with Laundry & Linen (0027) when textile processing is involved.
- Consumable shortages → Inventory (0017) and the operational department responsible for replenishment.
- Potential safety incident or emergency → Security & Safety (0021) and the designated emergency response process.
- Repeated standards failure or systemic quality issue → Quality Management (0032).
- Accessibility feature defect → relevant accessibility owner (0065), Asset & Maintenance (0015), and/or Facilities (0026).

The receiving module owns its work status and authoritative resolution record. The assessment record retains a reference and a summarized outcome, not a parallel copy of the receiving module's full lifecycle.

## 11. Reinspection and defect closure

Where reinspection is required:
- Define the specific condition that must be verified.
- Identify who is authorized to reinspect.
- Verify the affected item or room after the owning department reports completion.
- Record pass, partial resolution, failure, or unable-to-verify outcome.
- Reopen or refer the finding if the defect remains.
- Preserve original observation, correction history, and reinspection evidence.
- Do not erase prior defects when a repair is completed.

A reviewer may accept a non-critical residual condition only when property policy permits it, the rationale and authority are recorded, and any guest/operational impact is handled. Safety-critical issues cannot be waived by an unauthorized role.

## 12. Roles, permissions, and segregation of duties

Possible roles:
- **Assessment coordinator:** defines assessment scope, schedule, and approved template.
- **Assessor:** inspects assigned rooms and records factual observations.
- **Triage reviewer:** validates classification, priority, and routing.
- **Owning department:** performs corrective work in its authoritative module.
- **Reinspector:** verifies the post-correction condition where required.
- **Approver:** accepts exceptions or closes the assessment within delegated authority.
- **Property management:** reviews operational impact and unresolved high-priority findings.
- **Central functional owner:** maintains standards and oversight without automatic cross-property execution rights.

Permissions must be server-side and scoped by company, property, department, assigned rooms, and role. Functional oversight does not automatically grant room access or execution rights.

The same person should not approve their own assessment or exception by default. Self-review exceptions require an explicitly approved policy and audit trail. Only appropriately qualified and authorized personnel may provide technical or safety clearance.

## 13. Evidence, photographs, and privacy

Evidence may include factual notes, references to authoritative records, and limited photographs of the defect where permitted.

Controls:
- Do not photograph guests, guest documents, personal belongings, medication, or sensitive information.
- Avoid broad room images where a close-up of the affected fixture is sufficient.
- Do not enter an occupied room without the property's approved access and guest privacy procedure.
- No bathroom surveillance, continuous capture, facial recognition, audio recording, or guest monitoring.
- Store evidence privately with role-based access, retention, deletion, and audit controls under 0014 and 0045.
- Do not make photography mandatory where it creates privacy, safety, or operational risks.
- Do not use image recognition or AI to make final safety, blame, or financial determinations.

## 14. Guest reports and complaint integration

A defect may originate from:
- Staff assessment.
- Guest complaint or service request.
- Housekeeping observation.
- Maintenance inspection.
- Quality audit.
- Post-event or post-renovation review.

Where a guest report initiates the process:
- Link to the originating complaint or service request where authorized.
- Do not copy unnecessary guest personal data into the defect record.
- Keep guest communication and service recovery in their authoritative modules.
- Record whether the issue was acknowledged, inspected, referred, and resolved.
- Do not expose internal technical notes or staff-only evidence through the guest portal.

## 15. Reporting and analytics

Reports may include:
- Room condition summaries by property, building, floor, room type, and zone.
- Defects by severity, category, age, and responsible department.
- Open versus resolved findings and reinspection outcomes.
- Recurring defects by asset, fixture, room, or property.
- Normal wear trends and planned refurbishment needs.
- Guest-reported versus staff-detected findings.
- Time from observation to triage, referral, correction, and verification.
- Rooms or features under operational restriction, with reasons and authority.
- Repeated defects and potential systemic quality issues.

Reports must show data freshness, assessment coverage, and unresolved/unassessed rooms. They must not present an unassessed room as defect-free or claim legal/technical compliance based only on a general condition checklist.

## 16. Audit and historical record

Preserve:
- Assessment scope and template version.
- Assessor, reviewer, approver, and timestamps.
- Original observations and every subsequent correction.
- Severity changes and the reason/authority for each change.
- Departmental routing and canonical work references.
- Reinspection outcome and evidence reference.
- Accepted exceptions, their rationale, authority, and expiry/review date where applicable.
- Room restrictions and authorized release references.
- Closure and reopening history.

Historical assessments must remain interpretable even after templates, room configurations, or departmental ownership rules change.

## 17. Privacy, security, and data minimization

- Record only information necessary to describe and resolve the physical defect.
- Do not create records of guest belongings or infer guest behavior.
- Restrict room access, defect notes, and attachments to authorized roles.
- Protect evidence from public URLs and unauthorized downloads.
- Apply retention and deletion rules under 0045 and document controls under 0014.
- Maintain audit records for viewing, editing, export, and sensitive actions as policy requires.
- Do not use assessment data to assign fault or impose charges without a separate, reviewed process and due authority.

## 18. Outage and manual fallback

If the Web Application is unavailable:
- Use a property-approved controlled paper or offline assessment form.
- Record the form identifier, property, room, assessor, observation time, and applicable template/version.
- Follow existing emergency and safety escalation procedures immediately; do not wait for system restoration.
- Store paper records securely and restrict access.
- Enter or reconcile findings after restoration while preserving observation time and later entry time.
- Check for duplicate defect reports and duplicate work referrals before creating linked records.
- Do not perform restricted asset, stock, finance, or maintenance actions merely because a manual assessment exists.

No general offline-write synchronization architecture is authorized by this decision.

## 19. Pilot questions to resolve before implementation

1. Which pilot property, buildings, room categories, and zones are in scope?
2. Which role owns condition-assessment standards and template approval?
3. Which condition vocabulary and severity guidance will the pilot approve?
4. Which findings require immediate escalation and which authorized roles can restrict a room?
5. Which findings require technical inspection or specialist clearance?
6. Which defect categories require mandatory reinspection after correction?
7. How should the workflow link guest complaints without duplicating guest records?
8. What evidence is necessary, and what retention period is justified?
9. What paper fallback and reconciliation process will the pilot property approve?
10. Which baseline assessments are needed before the first room enters operational service?

## 20. Acceptance principles

The workflow is ready for later detailed design only if:
- Assessments are scoped by property, room, zone, trigger, and versioned template.
- Observed condition is separated from suspected cause and technical diagnosis.
- Normal wear, cosmetic defects, functional defects, damage, hygiene concerns, potential hazards, and unable-to-assess outcomes are distinguishable.
- Severity, urgency, and room impact are separately represented.
- Every defect can be routed to the correct authoritative department without duplicating its records.
- Room restrictions and release decisions require authorized roles and auditable reasons.
- Reinspection can verify corrective results without erasing historical findings.
- Guest privacy and occupied-room access controls are respected.
- Reports distinguish assessed, unassessed, and unresolved conditions.
- The workflow does not claim safety certification, legal compliance, or room readiness from a generic assessment.
- All user-facing functionality remains in the single responsive Web Application.

## 21. Approval boundary

This document records an approved workflow decision only. It does not authorize database schema changes, migrations, implementation, physical room inspections, technical certification, maintenance execution, room blocking, financial charges, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
