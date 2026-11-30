# Pilot Survey Issue Management & Corrective Action Workflow

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property room and physical-environment surveys  
**Product surface:** One responsive browser-based Web Application; no native mobile application  
**Scope boundary:** Workflow and governance design only. This document does not authorize implementation, database changes, migrations, production Supabase changes, deployment, or launch.

## 1. Purpose

Establish a traceable process for handling observations and defects discovered during pilot-property surveys, from initial reporting through triage, assignment, corrective work, independent verification where required, closure, and possible reopening.

The workflow must protect guest and employee safety, preserve an accurate history, route work to the authoritative operational department, and avoid creating duplicate maintenance, inventory, asset, finance, or room-readiness records.

## 2. Distinct records and concepts

The following concepts must not be collapsed into one record or status:

1. **Survey observation:** What the surveyor saw, measured, tested, or could not verify, including location, survey context, time, method, and supporting evidence.
2. **Defect / issue:** A validated or provisionally accepted condition requiring investigation, correction, monitoring, or a documented disposition.
3. **Corrective action:** The proposed or approved response to an issue, including containment, repair, replacement, specialist inspection, or other remediation.
4. **Operational task / work order:** The execution record owned by the department or source module responsible for carrying out the work. Existing Maintenance work orders remain authoritative for maintenance execution.
5. **Approval:** A separate authorization decision where policy, risk, cost, procurement, room impact, or other controls require it.
6. **Verification / reinspection:** Evidence that the required outcome has been achieved. Work marked complete is not, by itself, proof that the defect is resolved.

A single observation may be classified as a defect, linked to an existing issue, or closed with a reasoned finding that no defect exists. Multiple observations may be linked to one known defect when they describe the same underlying condition, while preserving each observation's provenance.

## 3. Intake and triage

Every reported item should capture, where applicable:

- Property, building, floor, room or area, and precise asset/location reference.
- Survey, checklist item, observation date/time, reporter, and verification method.
- Factual description of the observed condition; avoid unsupported diagnosis.
- Evidence references, such as photographs, measurements, documents, or specialist reports, subject to privacy and access controls.
- Whether the area was occupied, inaccessible, or subject to access restrictions.
- Initial safety concern and any immediate protective action already taken.

Triage should:

1. Confirm that the report is sufficiently clear and belongs to the property and survey scope.
2. Check for duplicates, recurrence, or an already-open issue/work order.
3. Distinguish a defect from normal wear, missing-by-design items, an unverified condition, or a specialist-only finding.
4. Confirm location, affected asset, operational impact, and whether the issue is active or historical.
5. Assign risk severity and work priority as separate classifications; neither should be inferred solely from the other.
6. Identify the accountable department and the authoritative system/module that owns execution.
7. Determine whether containment, specialist assessment, approval, room restriction, or escalation is required.

A surveyor must not delay urgent safety escalation in order to complete routine data entry or await workflow approval. Immediate hazards must be raised through the property's established emergency and safety procedures, with the actions and notifications subsequently recorded where safe and practical.

## 4. Department routing and source-of-truth ownership

Routing is based on the nature of the work, not merely the location where it was found. Examples include:

- **Maintenance & Asset Management (0015):** repair, diagnosis, preventive maintenance, and maintenance work orders.
- **Inventory & Warehouse Management (0017):** stock availability, issue, receipt, transfer, and stock adjustment processes.
- **Housekeeping & Room Readiness (0019):** cleaning, room presentation, housekeeping tasks, and readiness inspections.
- **Finance & Accounting (0023):** approved financial commitments, supplier invoices, payments, accounting entries, and cost treatment.
- **Facilities & Energy (0026):** building systems, utilities, meters, and facilities-level issues.
- **Laundry & Linen (0027):** linen/textile processing, condition, and laundry circulation.
- **Security & Safety (0021):** hazards, incidents, access/security concerns, and emergency procedures.
- **Procurement & Supplier Management (0016):** sourcing and supplier purchasing workflow where required.

Cross-functional issues may require linked tasks in more than one source module. One accountable owner must coordinate the issue, while each department retains authority over its own execution record. The survey issue must reference these records rather than duplicate their work-order, stock, asset, or accounting ledgers.

If the correct owner is unclear, the issue remains visible in an unassigned/triage queue with an escalation path; it must not disappear or be silently assigned to an arbitrary department.

## 5. Issue lifecycle

The workflow should support the following conceptual states. Exact labels may be localized in the user interface, but their meanings and transition history must remain unambiguous.

| State | Meaning |
|---|---|
| Reported | Observation submitted and awaiting triage. |
| In triage | Validity, classification, duplication, impact, and ownership are being assessed. |
| Accepted | A defect or actionable issue has been confirmed. |
| Assigned | An accountable owner and responsible department have been assigned. |
| Planned | Corrective approach, dependencies, resources, and expected timing have been documented. |
| Awaiting approval | A required approval is outstanding. |
| Approved | Required authorization has been granted. |
| Scheduled | Execution has a planned slot or start condition. |
| In progress | Corrective work is underway. |
| Blocked | Work cannot proceed; a reason, dependency, and next action are recorded. |
| Awaiting verification | Execution is reported complete and the outcome awaits verification. |
| Verified | Required verification has passed. |
| Closed | Closure criteria have been met and the disposition is final for this issue instance. |
| Rejected / not a defect | Triage found no actionable defect; a reason and evidence are retained. |
| Duplicate / linked | This report is linked to an existing issue; its own observation history remains preserved. |
| Cancelled | Work or the issue was cancelled with an authorized reason; cancellation is not deletion. |
| Reopened | New evidence, failed verification, recurrence, or regression has reopened the issue. |

Transitions must be controlled by role and state. For example, a reporter may submit evidence or request review but cannot unilaterally approve expenditure or mark a safety-critical issue verified. Rejection, cancellation, reassignment, approval, verification, and closure require an attributable actor, timestamp, reason, and relevant evidence.

## 6. Corrective action planning and approvals

A corrective action plan should document:

- The defect being addressed and intended outcome.
- Proposed remedy and alternatives considered where relevant.
- Responsible department and named accountable owner.
- Dependencies, required skills, specialist involvement, materials, and supplier needs.
- Operational impact, access requirements, and any proposed room/area restrictions.
- Cost estimate and procurement/financial references when applicable.
- Target dates only where an approved service-level policy or authorized plan defines them.
- Verification method and acceptance criteria before execution begins.

Approval requirements must follow the configurable governance model in Decision 0004. Do not invent monetary thresholds, approval levels, or timeout-based auto-approval. Approval, execution, payment, and accounting posting remain separate activities. Self-approval is prohibited by default unless a formally approved policy explicitly defines a safe exception.

Where work creates a financial commitment, Procurement and Finance retain their respective authority. A survey issue or maintenance task must not directly create an accounting posting or mark a supplier invoice as paid.

## 7. Execution records and ownership changes

When work is executable, create or reference the appropriate authoritative task/work order in the owning module. The issue record should retain the source record identifier, status reference where available, and linkage history.

Reassignment must preserve the previous owner, new owner, reason, timestamp, and any acceptance/handover. Blocked work must identify the blocker, responsible party, and next review/action. Comments and evidence should be append-only or versioned; material corrections must not erase the original report.

If multiple departments are involved, linked tasks should have explicit dependencies and a coordinating issue owner. Completion of one task must not automatically close the overall issue while other required work or verification remains outstanding.

## 8. Verification, closure, and reopening

Verification criteria should be defined during planning and be proportionate to risk and work type. They may include:

- Reinspection of the affected location or asset.
- Functional test or repeat measurement.
- Specialist sign-off where competence or regulation requires it.
- Evidence that the replacement/repair meets the approved specification.
- Confirmation that related defects and operational restrictions have been addressed.

Where risk or policy requires independence, the verifier must be different from the person who performed the corrective work. The verifier records the method, result, date/time, identity, evidence, and any limitations.

Closure requires:
1. All required corrective tasks to be completed in their authoritative systems.
2. Required verification to pass.
3. Outstanding safety concerns and dependencies to be resolved or formally dispositioned by an authorized role.
4. Any room/area restriction to be handled by the authorized operational workflow, not silently cleared by issue closure.
5. A closure reason and evidence trail.

If verification fails, the defect recurs, or credible new evidence shows the condition remains, reopen the issue or create a linked recurrence according to the property's approved policy. Preserve prior closure and verification history; do not overwrite it.

## 9. Safety, room availability, and guest protection

An issue record does not itself change room inventory availability, reservation status, housekeeping readiness, or guest assignment.

- Reservations / Front Office (0022) owns room availability and reservation decisions.
- Housekeeping (0019) owns housekeeping status and readiness.
- Maintenance (0015), Facilities (0026), and Safety/Security (0021) own their respective technical and safety records.
- Any room block, restriction, or release must follow the authorized operational process and protect existing reservations and in-progress stays.

Where an immediate hazard exists, staff must follow the property's emergency response and escalation procedures. The platform is a record and coordination aid, not a substitute for qualified safety judgment or emergency response.

## 10. Evidence, privacy, and audit

Access to issue details and attachments must be role- and property-scoped. Evidence should be limited to what is necessary to explain, assess, correct, and verify the issue.

Avoid capturing identifiable guest information, personal belongings, identity documents, access credentials, or unrelated occupied-room details. If a photograph can document the defect without exposing a guest or personal information, frame it accordingly. Sensitive evidence requires restricted access and an approved retention basis.

Maintain an auditable history of creation, edits, classification changes, ownership transfers, approvals, comments, attachments, linked tasks, verification, closure, cancellation, and reopening. Corrections should be recorded as amendments or new events rather than silent deletion or overwriting. Retention and deletion must follow approved privacy and records policies.

## 11. Service levels and escalation

This decision does not set numeric response or resolution targets. Service-level targets, operating hours, escalation intervals, and notification channels must be approved for the pilot and configured by issue category and severity.

The governance model should distinguish:
- Immediate emergency escalation under property safety procedures.
- High-risk issues requiring prompt accountable review.
- Routine corrective work managed through approved schedules.
- Deferred or capital-project work with documented acceptance of residual risk and an authorized review date.

An overdue target should trigger visibility and escalation, not automatic approval, closure, priority reduction, or deletion. Where no approved target exists, show the issue as lacking a configured target rather than inventing one.

## 12. Reporting and performance measures

Portfolio and property reporting may include:

- Open issues by property, location, department, accountable owner, severity, and priority.
- Issue age and time spent in each lifecycle state.
- Issues overdue against an approved target.
- Recurrence and reopening rates.
- Time to acknowledge, assign, start, and resolve.
- First-time verification pass rate.
- Blocked work and reasons.
- Safety-critical issues and unresolved restrictions.
- Corrective work cost references, sourced from Finance rather than duplicated.

Business Intelligence (0043) owns KPI definitions, calculation rules, reporting permissions, and data freshness. Metrics must distinguish survey observations from validated defects and distinguish execution completion from verified resolution. No performance threshold is implied by this document.

## 13. Pilot acceptance considerations

Before the pilot workflow is considered ready for operational use, governance owners should confirm that:

- Staff understand the difference between an observation, defect, corrective action, work order, approval, and verification.
- Department routing and escalation contacts are defined for the pilot property.
- Safety escalation works independently of routine survey processing.
- Approval and separation-of-duties rules are configured and tested.
- Existing maintenance and operational records can be linked without duplicate ledgers.
- Verification and reopening preserve complete history.
- Room restrictions and release are handled by authorized operational workflows.
- Evidence access, privacy, and retention rules are approved.
- Reports distinguish open, blocked, completed, verified, and closed work.
- Staff have a documented manual fallback for platform unavailability.

These are governance acceptance criteria, not evidence that the workflow has been implemented or tested.

## 14. Explicit exclusions and authorization boundary

This decision does not authorize:
- Database schemas, migrations, or production Supabase changes.
- Application code, automation, integrations, or notification-provider selection.
- Changes to live reservations, room availability, maintenance work orders, inventory, payroll, payments, or accounting.
- Production deployment, fieldwork, or pilot launch.
- Numeric SLAs, financial approval thresholds, or regulatory compliance claims not separately approved.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, accessible on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
