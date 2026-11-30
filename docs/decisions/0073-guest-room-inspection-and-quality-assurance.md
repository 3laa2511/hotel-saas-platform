# 0073 — Guest Room Inspection & Quality Assurance

- **Status:** Approved product decision
- **Decision area:** Guest room inspections and operational quality assurance
- **Scope:** Company-wide standards with property-level inspection execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a controlled inspection and assurance workflow for guest rooms across the property portfolio. The module supports room-condition checks before arrival, during occupancy where authorized, after maintenance or corrective work, and after departure. It records inspection criteria, findings, evidence, corrective follow-up, and verification while preserving the ownership of Housekeeping, Maintenance, Quality Management, and Reservations.

## 2. Operating model

- Head Office Quality may define shared inspection standards, templates, severity guidance, and portfolio reporting.
- Each property may configure approved local checklists and inspection schedules to reflect its room types, facilities, and operating practices.
- Local supervisors assign inspections to authorized employees and reviewers.
- Central oversight does not automatically grant unrestricted access to room, guest, or employee records.
- Inspection types may include routine readiness checks, pre-arrival checks, post-cleaning checks, post-maintenance verification, periodic condition audits, and complaint-triggered inspections.

## 3. Inspection templates and checklists

- Support versioned templates by property, room type, accommodation category, and inspection purpose.
- Checklist sections may cover cleanliness, linen and amenities, bathroom condition, furniture, fixtures, lighting, HVAC, television and room technology, safety observations, accessibility features, and general presentation.
- Support response types such as pass, fail, not applicable, not inspected, numeric measurement, short note, and evidence required.
- Allow mandatory items, conditional questions, severity defaults, and guidance text.
- Require a reason when an item is marked not applicable or not inspected where configured.
- Preserve the exact checklist version used for each completed inspection.
- Changes to an approved template apply prospectively; they must not silently rewrite historical inspection results.

## 4. Inspection scheduling and assignment

- Create inspections manually or from approved operational triggers such as cleaning completion, room move, maintenance completion, guest complaint, or scheduled quality rounds.
- Triggers create an inspection task only; they do not independently change room readiness or reservation status.
- Assign by property, building, floor, room, inspection type, role, and shift.
- Support due windows, priority, reassignment, escalation, and supervisor review.
- Prevent unauthorized employees from inspecting rooms outside their assigned scope.
- Record assignment, acceptance, start, submission, review, and completion timestamps.
- Allow an inspection to be cancelled or superseded with a reason and audit history.

## 5. Inspection execution and room access

- Provide a browser-based inspection interface usable on desktop, tablet, or mobile browsers.
- Display only the room and guest context necessary for the inspection.
- Where inspection occurs during an active stay, require the property's approved room-entry and guest-notification procedure.
- Do not treat an inspection assignment as permission to enter an occupied room.
- Record whether the room was vacant, occupied, or access was not obtained, based on authorized operational information.
- Support pause and resume without losing already recorded answers.
- Distinguish inspector observations from guest-reported issues and device-generated telemetry.

## 6. Findings, severity, and evidence

- Record each failed or noteworthy item with description, category, severity, location within the room, and recommended follow-up.
- Support photo attachments where useful and permitted by property policy.
- Avoid capturing guests, personal belongings, identity documents, or unrelated private information in inspection photos.
- Support evidence metadata, upload time, uploader, and integrity references.
- Use configurable severity categories such as critical, major, minor, and observation; exact definitions and escalation thresholds are property/company policy decisions.
- Critical safety concerns must be escalated through Security & Safety and the relevant emergency procedure.
- A finding is not considered resolved merely because a work order was created.

## 7. Corrective actions and maintenance handoff

- Create or link a Maintenance work order for physical defects, equipment failures, and repairs.
- Route cleanliness, linen, amenities, and presentation findings to Housekeeping.
- Route standards non-conformities or repeated systemic issues to Quality Management.
- Route safety hazards to Security & Safety and other responsible specialists.
- Track owner, due time, status, evidence, and completion response from the source module.
- Support reinspection or targeted verification after the responsible team reports completion.
- Preserve the relationship between original finding, corrective action, work order, and verification outcome.
- Do not create duplicate maintenance or quality findings when an authoritative record already exists.

## 8. Inspection review and room readiness boundary

- Support configurable supervisor review for selected inspection types, high-severity findings, failed mandatory items, or risk-based sampling.
- Inspection outcomes may be draft, submitted, passed, passed with observations, failed, awaiting correction, awaiting verification, or closed.
- A passed inspection is evidence of the checklist result at a particular time; it is not a guarantee that no subsequent defect exists.
- Housekeeping remains authoritative for cleaning tasks and room-clean/dirty/readiness status.
- Reservations & Front Office remains authoritative for room assignment, room availability, and guest check-in/out.
- A failed inspection may recommend that a room be held from sale or flagged for review, but any inventory or sellability change must be executed by the authorized Reservations/Front Office workflow.
- No inspection result may silently override an active stay or confirmed reservation.

## 9. Reinspection and closure

- Allow targeted reinspection of failed checklist items or the full room, according to policy.
- Compare original and follow-up results while preserving both records.
- Require evidence or reviewer approval for configured critical findings.
- Close findings only after the responsible owner supplies the required completion evidence and an authorized reviewer verifies it where required.
- Reopen or create a linked recurrence record when the issue returns.
- Record accepted exceptions, waiver authority, reason, expiry, and follow-up where company policy allows.
- Do not permit self-verification where separation of duties is required.

## 10. Guest complaints and service recovery

- Link guest-reported room issues from CRM or Guest Complaint & Service Recovery Management.
- Where a complaint results in an inspection, retain the link to the original case rather than creating a duplicate complaint.
- Protect guest identity and complaint details from inspectors who do not need them.
- Inspection results may inform service recovery, but compensation, refunds, room moves, and guest communications remain with their owning workflows and approval policies.

## 11. Reporting and quality analytics

Provide operational reporting such as:

- Inspections due, completed, overdue, cancelled, and awaiting review.
- Pass/fail rates by property, room type, checklist section, and period.
- Findings by category, severity, recurrence, and room.
- Time from finding creation to corrective action and verified closure.
- Reinspection outcomes and repeat failures.
- Room readiness delays associated with inspection findings, using source-module timestamps.
- Inspection workload and reviewer activity.
- Trends in guest complaints linked to room-condition findings.

Reports must show inspection volume and sample coverage; a high pass rate from a small or biased sample must not be presented as proof of portfolio-wide quality. Official KPI formulas and executive reporting remain governed by Business Intelligence & Executive Reporting.

## 12. Privacy, security, and audit

- Enforce server-side authorization by company, property, department, room, inspection, and evidence record.
- Restrict room inspection access according to assigned duties and approved entry procedures.
- Store photos and attachments in private storage with access checks, retention controls, and malware scanning.
- Do not intentionally collect guest images, personal documents, or sensitive personal information.
- Record checklist version, inspector, timestamps, answer changes, review actions, evidence links, and closure decisions.
- Preserve historical results; corrections must be attributed and must not erase the original observation.
- Apply data retention, legal hold, access review, and incident handling through Information Security & Privacy Management and Legal Affairs.

## 13. Integrations and source-of-truth boundaries

- **Housekeeping:** cleaning status, task completion, room presentation work, and operational room-readiness state.
- **Reservations & Front Office:** room inventory, room assignment, guest stay, and authorized availability/hold actions.
- **Asset & Maintenance:** assets, faults, work orders, repair activity, and maintenance completion evidence.
- **Quality Management & Standards:** corporate standards, audit programmes, non-conformities, CAPA, and independent quality oversight.
- **Security & Safety:** safety incidents, hazards, emergency escalation, and restricted evidence.
- **CRM / Guest Complaint & Service Recovery:** guest-reported issues, complaint lifecycle, and guest communication.
- **Guest Room Key & Access Management:** approved access credential processes; inspection does not grant room access.
- **Guest In-Room Technology & Smart Room Management:** device status and faults where confirmed by approved integrations.
- **DMS:** private evidence storage, document classification, and retention.
- **Business Intelligence:** official KPI definitions, portfolio scorecards, and executive reporting.
- **Integrations & API Management:** approved interfaces, event delivery, idempotency, retries, and reconciliation.

## 14. Explicit exclusions

This module does not:

- Replace Housekeeping cleaning operations or own room-clean/dirty/readiness status.
- Replace Maintenance work orders or perform repairs.
- Replace Quality Management's enterprise standards, audit programme, or CAPA governance.
- Independently change room inventory, block a room from sale, or modify a reservation.
- Authorize entry into an occupied guest room.
- Perform continuous room surveillance or covert guest/staff monitoring.
- Require photo evidence for every checklist item.
- Guarantee a room remains defect-free after an inspection.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, or production data access.

## 15. Open decisions for later discovery

- Which room inspection types are required for the pilot property?
- Which room categories and checklist templates are needed?
- Which checklist items are mandatory, and which failures prevent a pass?
- What severity definitions and escalation times should apply?
- Which inspection types require independent supervisor review?
- What is the approved procedure for inspecting occupied rooms?
- Which findings should create Housekeeping tasks versus Maintenance work orders or Quality non-conformities?
- What evidence and photo rules apply, including retention and privacy restrictions?
- How should failed inspections be communicated to Reservations without automatically changing inventory?
- What sampling methodology should be used for periodic quality checks?
- Which reports and service-level targets should BI define after pilot observation?

## 16. Approval boundary

This decision approves the product scope and intended behavior of Guest Room Inspection & Quality Assurance only. It does not approve implementation, schema design, migrations, production integrations, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
