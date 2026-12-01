# 0063 — Guest Complaint & Service Recovery Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a governed end-to-end workflow for receiving, assessing, assigning, investigating, resolving, and learning from guest complaints and service failures across the company's properties.

The module establishes a consistent service-recovery process with property-level execution and central oversight. It complements Guest Relations & CRM by providing specialized complaint case handling without creating a duplicate guest relationship history or duplicate complaint records.

## 2. Operating model

- Head Office defines complaint governance, severity taxonomy, service-recovery standards, escalation policy, and portfolio reporting.
- Each property operates its complaint queues and assigns responsible departments and case owners.
- Central Guest Relations or designated management may oversee cross-property, high-risk, overdue, or escalated cases within explicit permissions.
- Case visibility is restricted by property, department, severity, confidentiality, and assigned responsibility.
- Central oversight does not automatically grant unrestricted access to sensitive guest, employee, legal, or incident information.
- Complaint workflows must support all property types managed by the company.

## 3. Complaint intake channels

- Accept complaints created by authorized staff from reception, call center, guest portal, email or other channels only where those channels are approved and integrated.
- Support complaints reported in person, by phone, through guest portal, through approved communication channels, or identified during service delivery.
- Allow staff to record a complaint on behalf of a guest, with source and reporter attribution.
- Link the complaint to a guest, reservation, stay, property, department, service, or transaction where known and necessary.
- Support anonymous or third-party reports when the operating policy permits, while clearly identifying limitations for follow-up.
- Record intake channel, time received, reporter, location, and source references.
- Do not assume an external messaging or telephony provider.

## 4. Complaint record and lifecycle

- Maintain a unique complaint/case reference and a structured case record.
- Capture concise issue summary, detailed description, occurrence time, report time, property, relevant service, category, severity, impact, and requested outcome.
- Support attachments or evidence only where needed and with restricted access.
- Model configurable lifecycle states such as received, triaged, assigned, investigating, awaiting information, action in progress, pending guest response, resolved, closed, reopened, and escalated.
- Record every material state change with actor, timestamp, and reason.
- Distinguish operational resolution from guest acknowledgement and final case closure.
- Permit reopening when new information or a recurring issue justifies it.
- Preserve history; closed cases must not be silently overwritten or deleted.

## 5. Classification, severity, and prioritization

- Provide configurable complaint categories such as room condition, cleanliness, staff conduct, check-in/out, food and beverage, facilities, transport, billing, safety, accessibility, privacy, noise, and service delays.
- Support severity and priority levels defined by company policy.
- Allow multiple affected departments or services where appropriate.
- Distinguish urgency, guest impact, safety risk, financial impact, and reputational sensitivity.
- High-risk allegations or safety-related reports must be routed promptly to designated responsible functions.
- No severity threshold, response target, or legal classification is invented by this decision.
- Classification is an operational aid and does not establish fault, liability, or legal conclusions.

## 6. Ownership, assignment, and collaboration

- Assign a primary case owner and responsible department.
- Support collaboration between departments and property management while preserving one accountable case owner.
- Allow reassignment with reason and history.
- Support internal notes, action checklists, evidence references, and controlled handoffs.
- Restrict sensitive notes and attachments to authorized participants.
- Department managers may view and act only within their granted property and functional scope.
- Central escalation does not automatically transfer execution responsibility unless the workflow explicitly changes ownership.

## 7. Investigation and resolution workflow

- Provide configurable investigation steps appropriate to complaint category and severity.
- Capture facts, timelines, relevant service records, staff statements where authorized, evidence references, root-cause hypotheses, and findings.
- Distinguish reported allegations, verified facts, and internal assessments.
- Record proposed corrective service actions, responsible person, due date, and completion evidence.
- Support partial resolution and multi-action cases.
- Do not treat a response sent to the guest as proof that the underlying operational issue has been fixed.
- Link validated recurring or systemic issues to Quality Management & Standards for formal non-conformity and corrective/preventive action workflows.
- Link security, safety, privacy, legal, insurance, or employment matters to their authoritative modules and designated teams.

## 8. Service recovery and guest communication

- Support configurable service-recovery actions such as apology, explanation, service correction, replacement service, follow-up, or other approved gestures.
- Allow a proposed remedy to be reviewed and approved according to the company's approval matrix.
- Financial compensation, discounts, complimentary services, refunds, folio adjustments, or payment reversals must be processed through the owning commercial, reservation, and finance workflows with required approvals.
- A complaint handler cannot independently authorize a payment, refund, compensation, or accounting adjustment unless separately authorized by policy and the relevant workflow.
- Support guest communication history or references, while CRM remains the authoritative guest interaction history.
- Record the communication channel, author, time, and delivery evidence where available.
- Avoid disclosing internal investigations, employee personal data, security details, or privileged legal information to guests.
- Guest acknowledgement or satisfaction with the response is recorded separately from the internal case resolution state.

## 9. Response and resolution targets

- Support configurable first-response, update, escalation, and resolution targets by category, severity, property, or channel.
- Allow business-hours calendars, holidays, pause reasons, and clock rules to be defined by policy.
- Display elapsed time, due dates, overdue status, and target breaches.
- Escalate overdue or high-risk cases to configured supervisors and central owners.
- No fixed SLA, automatic penalty, or timeout-based case closure is assumed.
- Any target or escalation policy must be approved and versioned.

## 10. Repeat complaints and trend analysis

- Detect potential duplicate or related complaints using references, guest/reservation links, category, property, time window, or similarity suggestions.
- Require authorized human confirmation before merging or linking cases.
- Preserve original reports and their source references.
- Identify recurring problems by property, department, service, category, supplier, or operational process.
- Distinguish a repeated symptom from a confirmed common root cause.
- Route systemic findings to Quality Management & Standards and operational owners.
- AI may suggest summaries, categorization, duplicate candidates, or trends only after a separately approved provider and data-processing review; human validation remains required.

## 11. Guest follow-up and feedback

- Support a configurable follow-up task to confirm whether the guest's concern has been addressed.
- Link relevant Guest Feedback Surveys & Voice of the Guest responses when a survey is sent as part of a follow-up.
- Do not automatically send a survey or marketing communication without approved eligibility, preferences, and channel rules.
- Guest feedback and survey responses remain authoritative in the Guest Feedback module.
- Public review monitoring and responses remain in Guest Reviews & Online Reputation Management.

## 12. Reporting and dashboards

Provide permission-aware reports for:
- Complaint volume by property, department, category, severity, channel, and period.
- First-response and resolution times against approved targets.
- Open, overdue, escalated, reopened, and resolved cases.
- Guest acknowledgement and follow-up outcomes where captured.
- Service-recovery actions and approval status.
- Repeat complaints and recurring themes.
- Complaint sources and channel trends.
- Case workload by owner and department.
- Systemic issues linked to quality findings and corrective actions.

Business Intelligence & Executive Reporting owns official KPI definitions, calculations, versioning, and consolidated reports. Dashboards must distinguish open cases, operationally resolved cases, guest-acknowledged outcomes, and closed cases.

## 13. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest identity and relationship history | Guest Relations & CRM |
| Guest interaction history and contact preferences | Guest Relations & CRM |
| Complaint case workflow and service-recovery tracking | Guest Complaint & Service Recovery Management |
| Reservation, stay, and folio records | Reservations & Front Office |
| Rates, discounts, and commercial rules | Revenue & Rate Management |
| Payments, refunds, and accounting | Finance & Accounting |
| Formal non-conformities and corrective/preventive actions | Quality Management & Standards |
| Security and safety incident investigations | Security & Safety Management |
| Legal matters and privileged advice | Legal Affairs & Contract Management |
| Insurance and claims | Risk & Insurance Management |
| Guest survey programmes and responses | Guest Feedback Surveys & Voice of the Guest |
| External public reviews and responses | Guest Reviews & Online Reputation Management |
| Official KPIs and executive reporting | Business Intelligence & Executive Reporting |

CRM may retain a linked summary or reference to a complaint for relationship context, but the complaint lifecycle and operational case record must have one authoritative owner in this module. Other modules retain ownership of their own records.

## 14. Permissions, privacy, and audit

- Enforce authorization server-side for every view, action, export, and integration.
- Apply least privilege and scope access by property, department, case assignment, and sensitivity.
- Apply additional restrictions to allegations involving employees, safety, security, privacy, legal matters, or sensitive guest information.
- Collect only information necessary to assess and resolve the complaint.
- Protect attachments and evidence using private storage and approved access controls.
- Record access to restricted cases, assignments, classification changes, approvals, exports, and material case updates where required.
- Apply approved retention, deletion, legal-hold, and data-subject request procedures.
- Do not use complaint allegations as automatic proof for disciplinary or employment decisions.
- Preserve the distinction between a guest's report, verified facts, and management conclusions.

## 15. User experience and delivery

- All complaint intake, management, investigation, approval, and reporting workflows are part of the same responsive Web Application.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide role-specific queues, clear ownership and due dates, accessible workflows, Arabic/English support, and RTL/LTR layouts consistent with the platform UX decision.
- Guest-facing complaint submission may use the existing Guest Portal & Digital Concierge; this decision does not create a separate guest application.

## 16. Explicit exclusions

- A duplicate guest CRM or general guest interaction-history system.
- A duplicate security, safety, legal, insurance, or HR investigation system.
- A replacement for formal Quality non-conformity and CAPA management.
- Independent payment, refund, folio, discount, or accounting processing.
- Automatic liability findings, disciplinary decisions, or legal determinations.
- Automatic case closure solely because a timer expires or a response was sent.
- Unapproved external communication channels or AI providers.
- Public review monitoring or response publication; handled by decision 0061.
- A separate native mobile application.

## 17. Open decisions for later validation

- Which complaint intake channels are included in the first pilot?
- Which categories and severity levels should be standardized company-wide?
- Which roles own triage, case ownership, investigation, approval, and closure?
- What first-response, update, and resolution targets should apply by severity and property?
- Which cases require mandatory central escalation?
- What service-recovery gestures may be proposed, and which approval thresholds apply?
- How should guest acknowledgement, dissatisfaction, and reopening be handled?
- Which evidence types may be collected, and what retention rules apply?
- How should employee-related allegations be segregated and reviewed?
- Which cases must be linked to Security, Legal, Risk, Quality, or Finance?
- Which reports and minimum privacy thresholds should be visible to property and central management?
- What pilot property and workflows should be included first?

These remain open; this decision does not invent response SLAs, compensation amounts, legal rules, or authority thresholds.

## 18. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production data access, external communication integrations, AI processing, compensation or payment execution, or deployment. Those require separate planning, review, and explicit approval.
