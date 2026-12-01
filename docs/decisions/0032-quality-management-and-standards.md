# 0032 — Quality Management and Standards

**Status:** Approved  
**Decision date:** 2026-11-30  
**Project:** Hotel SaaS Platform  
**Scope:** One operating company managing multiple properties  
**Interface model:** One responsive Web Application; no separate native mobile app

## 1. Decision

The platform will include a centralized **Quality Management & Standards** module. Head Office defines and governs company-wide quality frameworks, standards, audit programmes, scoring methodologies, and portfolio reporting. Each property performs routine inspections, records findings, assigns corrective actions, and monitors local compliance.

The module supports continuous improvement across all property types managed by the company. Standards and checklists must be configurable by property type, service, department, risk, and applicable operating context rather than assuming every property has identical facilities or services.

## 2. Standards and controlled documents

- Maintain a controlled catalogue of policies, operating standards, service standards, procedures, and quality requirements.
- Organize standards by domain, property type, department, facility, process, and risk category.
- Support versioning, owners, reviewers, approvers, effective dates, review dates, and retirement/supersession.
- Publish approved standards to applicable properties and departments, with acknowledgement or training requirements where configured.
- Preserve historical versions so an inspection can be evaluated against the standard effective at the time.
- Link controlled documents to the Document Management module; do not create a duplicate document repository.
- Distinguish mandatory company standards from guidance, property-specific procedures, and externally imposed requirements.
- Do not claim legal or certification compliance merely because a standard or checklist exists.

## 3. Checklists and inspection templates

- Create reusable inspection templates for rooms, housekeeping, public areas, F&B outlets, kitchens, pools, facilities, safety, front office, service delivery, and other configurable areas.
- Support different checklist types: routine, opening/closing, pre-operation readiness, hygiene, service quality, safety-related quality, supplier delivery, and audit.
- Configure sections, questions, response types, scoring, evidence requirements, critical-failure flags, and conditional follow-up questions.
- Support pass/fail, compliant/non-compliant, rating scales, numeric measurements, notes, and evidence attachments as appropriate.
- Define applicability rules by property, property type, outlet, department, asset, or process.
- Allow templates to be drafted, reviewed, approved, published, revised, and retired.
- Preserve the template version used for each completed inspection.
- Ensure scoring formulas and weights are versioned and transparent; avoid silently recalculating historical results after a template changes.

## 4. Inspection planning and execution

- Schedule recurring inspections by property, department, area, checklist, frequency, and assigned inspector.
- Support ad-hoc, follow-up, spot, and unannounced inspections with appropriate authorization.
- Assign inspections to central quality auditors, property quality teams, department supervisors, or other authorized roles.
- Record planned date, actual start/completion, scope, inspector, participants where relevant, and inspection status.
- Support desktop, tablet, and mobile-browser use through the same responsive Web Application.
- Allow inspectors to record observations, notes, measurements, photographs, attachments, and evidence references.
- Support draft, in-progress, submitted, reviewed, finalized, and reopened states under controlled permissions.
- Record the inspected area or entity precisely enough to support follow-up without collecting unnecessary personal data.
- Preserve inspection history and prevent silent alteration of finalized results; corrections require a reason and audit record.

## 5. Findings and non-conformities

- Record each finding with category, severity, risk, affected standard, location, responsible department, evidence, and discovery source.
- Distinguish observations, opportunities for improvement, minor non-conformities, major non-conformities, and critical findings through configurable classification.
- Support immediate containment or escalation for critical issues where company policy requires it.
- Link findings to relevant incidents, maintenance requests, housekeeping tasks, guest complaints, supplier issues, or safety records without duplicating their source records.
- Track recurrence and related findings to identify systemic issues.
- Allow authorized reviewers to challenge, clarify, accept, reject, or reclassify findings with documented rationale.
- Maintain a complete, timestamped history of status and ownership changes.

## 6. Corrective and preventive actions (CAPA)

- Create corrective and preventive action plans from findings, audits, complaints, trends, or management reviews.
- Record root-cause analysis, immediate correction, corrective action, preventive action, accountable owner, due date, required resources, and verification method.
- Support multiple actions per finding and linked actions across related findings where justified.
- Define review and approval steps according to severity, risk, property, and company policy.
- Track open, in progress, awaiting evidence, pending verification, effective, ineffective, overdue, and closed states as configured.
- Require evidence and independent verification where policy demands it.
- Do not allow an action owner to self-verify closure by default for high-risk or critical findings.
- Reopen ineffective or recurring actions with a recorded reason.
- Preserve the original finding and all action history; closure does not erase the non-conformity.

## 7. Audits and assessment programmes

- Plan internal quality audits across properties, departments, processes, and standards.
- Support central audits, property self-assessments, thematic audits, follow-up audits, and supplier/service-provider assessments.
- Define audit scope, criteria, schedule, auditor assignment, independence requirements, evidence, findings, and report approval.
- Support risk-based audit frequency and configurable sampling plans.
- Record audit outcomes, strengths, non-conformities, observations, and improvement opportunities.
- Track audit programme completion and overdue follow-ups.
- External certification or regulatory audits may be recorded and coordinated, but the module does not itself certify the company or replace an accredited auditor.

## 8. Guest feedback and service quality

- Link relevant guest complaints, surveys, reviews, and service recovery cases from Guest Relations & CRM.
- Classify feedback by property, department, service, issue type, severity, and source.
- Identify recurring patterns and potential systemic quality problems.
- Keep guest complaint handling and communication in the CRM/support workflow; Quality Management consumes authorized references and analysis rather than duplicating the guest case.
- Protect guest identity and sensitive details through role-based access and data minimization.
- Distinguish individual feedback scores from verified operational audit results.

## 9. Training, competence, and awareness

- Identify training or competency requirements arising from standards, inspection failures, audits, and CAPA.
- Link assigned learning and completion evidence to Learning & Training Management.
- Track required acknowledgements of revised standards and procedures.
- Do not automatically change employee employment status, compensation, or permissions based solely on a quality score or training result.
- Restrict employee-level quality information to authorized managers and HR/quality roles.

## 10. Supplier and outsourced-service quality

- Support quality assessments of suppliers and outsourced service providers using approved criteria.
- Link supplier identity, contracts, purchase orders, receipts, and corrective requests to Procurement & Supplier Management.
- Record delivery/service quality, evidence, repeated issues, and improvement plans.
- Avoid creating a second supplier master or altering supplier approval status without the owning procurement workflow.
- Share quality findings with Procurement and relevant property managers according to access rules.

## 11. Scoring, KPIs, and reporting

Provide configurable scorecards and dashboards for:
- Inspection completion and overdue inspections.
- Compliance rates by standard, property, department, area, and time period.
- Findings by severity, category, recurrence, and age.
- CAPA completion, overdue actions, verification outcomes, and effectiveness.
- Audit programme coverage and results.
- Guest feedback themes and service-quality trends.
- Supplier quality performance.
- Training and standards acknowledgement completion.
- Comparative property performance and portfolio-wide trends.

Scoring definitions, weights, thresholds, sampling, and exclusions must be documented and versioned. Reports must distinguish missing data from a passing result and avoid misleading comparisons between properties with different facilities or service scopes.

## 12. Governance, accountability, and approvals

- Head Office Quality owns company-wide standards, frameworks, audit methodology, and consolidated oversight.
- Property management is accountable for local implementation and resourcing.
- Department managers own operational compliance and assigned corrective actions.
- Inspectors and auditors must have appropriate competence and independence for the inspection type.
- Separate finding creation, action ownership, verification, and closure approvals where risk warrants.
- Use the central approval workflow framework for escalations and decisions; no monetary or severity thresholds are invented here.
- Support temporary delegation with scope, expiry, and audit history.
- Preserve evidence of approvals, overrides, exceptions, and accepted risks.

## 13. Integrations and ownership boundaries

- **Document Management:** controlled standards, procedures, evidence, audit reports, and versioned documents.
- **Guest Relations & CRM:** guest complaints, surveys, service recovery, and feedback.
- **Housekeeping & Room Readiness:** room inspections, cleaning quality, and readiness defects.
- **Food & Beverage:** outlet, kitchen, buffet, banquet, hygiene, and service quality records.
- **Security & Safety:** safety incidents, inspections, emergency readiness, and risk findings.
- **Asset & Maintenance / Facilities:** equipment, building condition, work orders, and corrective maintenance.
- **Learning & Training:** competency requirements, training assignments, and completion evidence.
- **Procurement & Supplier Management:** supplier quality, deliveries, and vendor corrective actions.
- **HR & Employee Management:** role accountability and authorized competency context.
- **Finance:** approved quality-related costs and management reporting, while Finance remains the accounting source of truth.
- **Central Dashboards:** portfolio-level quality trends with property and role-based access boundaries.

Each connected module remains the source of truth for its own operational records. Quality findings should link to source records using stable references rather than copying and independently maintaining them.

## 14. Access, privacy, and audit

- Apply company, property, department, and record-level access boundaries.
- Restrict sensitive guest, employee, supplier, incident, and evidence data to authorized roles.
- Use private file storage and controlled evidence access through Document Management.
- Record access to sensitive findings and evidence where required by policy.
- Define retention, deletion, and legal-hold rules before production use.
- Do not expose quality records or individual employee scores to unauthorized users.
- Preserve immutable audit history for finalized inspections, findings, approvals, and CAPA transitions.

## 15. Application and device model

All functionality will be delivered through the same responsive Web Application used across the platform. Quality staff and property teams may use desktop computers, tablets, or mobile browsers. There will be no separate iOS or Android application and no app-store distribution requirement.

## 16. Explicit exclusions and assumptions not approved

This decision does not authorize or assume:
- Automatic certification, accreditation, or legal compliance declarations.
- A specific external quality standard, certification body, or audit vendor.
- Automated scoring that replaces professional judgement or required verification.
- Automatic disciplinary, employment, payroll, or compensation consequences for findings.
- A specific survey, review, messaging, or external inspection integration.
- Production system access, integrations, deployments, schema changes, or database migrations.

## 17. Open questions for later design

- Which quality standards and certification frameworks does the company currently follow or intend to adopt?
- Which inspection templates are mandatory for the pilot property and its departments?
- Who owns standards, approves revisions, and grants property-specific exceptions?
- What severity classifications, escalation deadlines, and closure verification rules are required?
- Which audit frequency and sampling rules apply to each area?
- How should quality scores be normalized across different property types and facility sets?
- Which guest feedback sources are currently used, and what data can be shared with Quality?
- What evidence retention, privacy, and access rules apply to guest and employee records?
- Which external regulatory, hygiene, accessibility, fire-safety, or certification obligations apply in each operating jurisdiction?
- What portfolio KPIs and management review cadence are required?

## 18. Implementation boundary

This is a product and domain decision only. It does not authorize implementation, database schema or migration changes, production data access, external provider selection, or deployment. Those require separate design, explicit approval, and controlled implementation planning.
