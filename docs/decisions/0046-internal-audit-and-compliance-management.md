# 0046 — Internal Audit & Compliance Management

**Status:** Approved  
**Decision:** Establish an independent internal-audit and compliance-management capability with company-wide oversight and property-level audit coverage.  
**Product boundary:** Audit planning, fieldwork, evidence, findings, remediation, and reporting are managed through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and independence

Provide structured assurance that company operations, controls, policies, and approved procedures are designed and operating as intended.

Internal Audit must remain functionally independent from the activities it reviews. Auditors must not approve, execute, modify, or own the business transactions and controls they are assigned to assess. Reporting lines, appointment authority, and access to senior governance will be defined by the company's actual governance structure.

Compliance coordination supports visibility and evidence of obligations; it does not replace the accountable business owner, Legal advice, or external regulatory authority.

## 2. Audit universe and risk-based planning

Maintain an auditable inventory of organizational units, properties, processes, systems, and significant risks. Build risk-based audit plans that may include:
- Finance, accounting, cash handling, revenue, refunds, and reconciliations.
- Reservations, front office, guest folios, and rate controls.
- Procurement, supplier selection, receiving, inventory, and warehouse movements.
- F&B, outlets, discounts, voids, waste, and room charges.
- HR, attendance, payroll, leave, and employee lifecycle.
- Housekeeping, maintenance, assets, facilities, and utilities.
- Security, safety, quality, sustainability, and regulatory processes.
- IT access, integrations, change management, backups, and information security.
- Contracts, legal records, and delegated authorities.

Audit frequency and depth should be based on risk, materiality, prior findings, change, and available resources. No fixed annual coverage or frequency is assumed.

## 3. Annual and engagement audit plans

Support:
- Annual and multi-period audit planning.
- Risk assessment and prioritization.
- Audit objectives, scope, criteria, methodology, and schedule.
- Assigned audit lead and team, with conflict-of-interest checks.
- Property, department, process, and system scope.
- Planned resources, dependencies, and approvals.
- Changes to approved plans with reasons and audit trail.

Engagements may be scheduled, thematic, follow-up, or specially commissioned under the approved governance process. Management requests must not compromise auditor independence or suppress legitimate findings.

## 4. Audit execution and working papers

Provide controlled workpapers for:
- Opening meetings and information requests.
- Process walkthroughs and control design assessments.
- Sampling plans and sample evidence.
- Test procedures, results, and reviewer notes.
- Interviews and observations.
- Supporting documents, records, and system evidence.
- Draft and final engagement conclusions.

Each workpaper should identify its author, reviewer, date, scope, evidence source, and related test or finding. Evidence must be protected from unauthorized alteration, with versions and access history where appropriate.

## 5. Findings and ratings

Record findings with:
- Clear condition and supporting evidence.
- Applicable policy, control, contract, or requirement (the criteria).
- Cause and impact or risk.
- Severity or priority under an approved rating methodology.
- Responsible management owner.
- Agreed corrective action, due date, and expected evidence.
- Auditor recommendation and management response.

The rating scale and escalation thresholds must be defined and approved later. A finding is not closed merely because management states that an action is complete; closure requires appropriate evidence and independent validation according to risk.

## 6. Corrective and preventive actions

Track management action plans with owners, milestones, deadlines, dependencies, and evidence. Support:
- Drafting and agreement of action plans.
- Progress updates and overdue escalation.
- Requests for revised dates with justification and approval.
- Evidence submission and auditor validation.
- Reopening when remediation is ineffective or the issue recurs.
- Risk acceptance by an authorized governance owner when remediation is deferred or declined.

The source department remains responsible for implementing remediation. Internal Audit validates closure but does not perform the corrective operational work.

## 7. Compliance obligations and control mapping

Maintain a register of applicable internal policies, contractual obligations, licenses, permits, and regulatory requirements supplied or validated by accountable owners and qualified advisers.

Map requirements to:
- Responsible owner and affected property or business unit.
- Relevant process and control.
- Required evidence and review frequency.
- Status, due dates, and known gaps.
- Related incidents, findings, corrective actions, and legal matters.

Legal and Government Relations remain authoritative for legal interpretation, regulatory engagement, and official submissions. Internal Audit can test evidence and report gaps but must not independently declare legal compliance without a validated basis.

## 8. Follow-up and continuous monitoring

Provide dashboards for:
- Open findings by severity, age, owner, and property.
- Overdue and repeatedly extended action plans.
- Recurring issues and root causes.
- Audit-plan completion and coverage.
- Control failures and unresolved exceptions.
- Remediation effectiveness and repeat testing.

Where data analytics are used to identify exceptions, record the source, logic, period, limitations, and validation performed. Automated flags are leads for review, not automatically confirmed findings.

## 9. Reporting and escalation

Support controlled reporting to the authorized governance audience:
- Engagement reports and management responses.
- Property and department findings summaries.
- Company-wide themes and systemic control weaknesses.
- High-risk issue alerts and overdue remediation.
- Audit plan progress and resource constraints.
- Periodic assurance reports and management action tracking.

Final report approval and distribution must follow the independent audit charter and governance structure. Management may provide factual corrections and responses, but must not silently rewrite or suppress auditor conclusions.

## 10. Independence, conflicts, and access

Enforce:
- Separation between auditors and the operational activities they review.
- Conflict-of-interest declarations and reassignment where necessary.
- Read-only access to source records by default.
- Controlled access to sensitive workpapers and evidence.
- Independent review of audit work and finding closure.
- Restricted editing after reports are finalized.
- Time-limited, reasoned access to confidential records.
- Audit logs for access, evidence changes, report approvals, and closure decisions.

Auditors should receive the minimum access needed for their engagement. Audit access must not become a route to bypass HR, guest, payroll, legal, or security data restrictions.

## 11. Evidence, retention, and confidentiality

Store audit evidence in approved private document storage or controlled references to authoritative source records. Apply classification, encryption, retention, legal hold, and disposal rules under Information Security & Privacy and DMS governance.

Avoid unnecessary copies of personal or sensitive data. Preserve evidence integrity and chain-of-custody metadata where required. Do not place privileged legal advice or unrelated confidential material in general audit workpapers.

## 12. Integrations and module boundaries

Coordinate with:
- Finance for accounting, cash, and financial-control evidence.
- Procurement, Inventory, F&B, and Supplier Management for purchasing and stock controls.
- HR, Payroll, Attendance, and Employee Self-Service for workforce controls.
- Reservations, Revenue, and Guest Relations for booking and guest-account controls.
- Quality, Security & Safety, Risk, Legal, and Government Relations for assurance and compliance evidence.
- IT, Integrations, Information Security, and Backup/DR for technology controls.
- DMS for protected working papers and evidence.
- BI for approved audit dashboards and analytical datasets.

Source modules remain authoritative for transactions, operational records, and remediation execution. Audit records link to those sources rather than replacing them.

## 13. User experience

Authorized auditors, management owners, and governance recipients use the same responsive Web Application. Audit-only views and confidential reports are limited by assignment and role. No separate mobile application is introduced.

## 14. Explicit exclusions

This decision does not:
- Define the company's legal governance structure, audit committee, statutory auditor, or reporting authority.
- Replace external financial audit, regulatory inspection, legal advice, or specialist certification.
- Grant auditors operational approval or transaction-editing authority.
- Set final audit rating scales, materiality thresholds, frequencies, or compliance deadlines.
- Authorize implementation, schema changes, migrations, production data access, or changes to the existing Supabase project.

## 15. Open questions for later design

- What is the approved internal-audit charter and functional reporting line?
- Who appoints, evaluates, and protects the independence of internal auditors?
- What audit universe and risk-rating methodology should be adopted?
- Which engagements are mandatory for the first pilot property?
- What sampling, workpaper review, and report sign-off standards apply?
- What finding severity scale, escalation thresholds, and closure evidence are required?
- Who may accept residual risk or approve extensions to corrective-action deadlines?
- Which legal and regulatory obligations have been validated by qualified advisers?
- What evidence retention, confidentiality, and legal-hold rules apply?
- Which analytics and continuous-monitoring procedures are proportionate and reliable?

## 16. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, audit access to production data, external audit procurement, or changes to the existing Supabase project. Detailed audit governance, access rules, and operating procedures require subsequent design and explicit approval.
