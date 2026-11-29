# 0034 — Risk and Insurance Management

**Status:** Approved  
**Decision date:** 2026-11-30  
**Project:** Hotel SaaS Platform  
**Scope:** One operating company managing multiple properties  
**Interface model:** One responsive Web Application; no separate native mobile app

## 1. Decision

The platform will include a centralized **Risk & Insurance Management** module. Head Office establishes the enterprise risk framework, risk appetite and governance, insurance oversight, reporting standards, and portfolio-level monitoring. Each property identifies and manages local risks, maintains treatment plans, escalates material exposures, and records control evidence within its authority.

The module must support strategic, financial, operational, safety, security, legal, compliance, technology, environmental, supplier, and reputational risk categories as configurable domains. It is a governance and record-management capability; it does not replace professional risk advice, legal counsel, insurance brokers, insurers, emergency services, or statutory controls.

## 2. Enterprise and property risk register

- Maintain a central risk taxonomy and risk register with company-wide and property-level scopes.
- Record risk title, description, category, cause, event, potential consequence, affected objectives, property, department, process, owner, and relevant stakeholders.
- Support risks affecting multiple properties, shared services, suppliers, systems, or the whole company.
- Link related risks, incidents, audit findings, business continuity plans, assets, contracts, and insurance policies.
- Distinguish inherent risk, current/residual risk, target risk, and accepted risk.
- Record risk status, review date, next review, escalation status, and supporting evidence.
- Preserve historical assessments and ownership changes; do not overwrite prior risk decisions.

## 3. Risk assessment methodology

- Provide configurable assessment methodologies approved by Head Office.
- Support likelihood, impact, velocity, exposure, control effectiveness, and other dimensions where selected by the company.
- Allow impact dimensions such as financial, guest/staff safety, operational disruption, legal/regulatory, data/privacy, environmental, and reputational consequences.
- Support configurable scoring scales, matrices, weights, thresholds, and escalation rules.
- Version assessment methodologies and preserve the version used for every assessment.
- Record assessor, date, evidence, assumptions, rationale, confidence, and review/approval.
- Distinguish qualitative assessments from measured or quantified exposure.
- Do not invent universal risk scores, appetite thresholds, or mandatory response times in this decision.

## 4. Risk appetite, tolerance, and escalation

- Record company-approved risk appetite statements and tolerances by risk category and organizational scope.
- Define escalation paths from property management to central risk owners and executive management.
- Support exceptions and formal risk acceptance with documented rationale, approver, scope, expiry/review date, and compensating controls.
- Require reassessment when conditions, controls, incidents, laws, or business operations materially change.
- Apply separation of duties for high-impact risk acceptance and closure where policy requires.
- No property may silently override a centrally mandated risk control.

## 5. Risk treatment and mitigation plans

- Create treatment plans with options such as avoid, reduce, transfer, or accept, subject to company policy.
- Record actions, control changes, accountable owners, deadlines, dependencies, required resources, and expected residual risk.
- Support multiple actions per risk and linked actions across properties or departments.
- Track proposed, approved, in progress, blocked, completed, verified, ineffective, and cancelled states as configured.
- Require evidence and independent verification where the risk level or policy warrants it.
- Escalate overdue actions and material increases in exposure.
- Preserve treatment history, changes to due dates, accepted exceptions, and closure rationale.
- Link corrective actions to Quality Management & Standards where they originate from audits or non-conformities.

## 6. Controls and assurance

- Maintain a catalogue of preventive, detective, corrective, and compensating controls.
- Record control objective, owner, scope, frequency, evidence, design status, operating status, and last test date.
- Map controls to risks, policies, standards, processes, and relevant obligations.
- Schedule control self-assessments and independent testing where required.
- Record control failures, exceptions, remediation, and retest outcomes.
- Reuse Quality Management & Standards audit and CAPA records rather than duplicating their workflows.
- A documented control must not be assumed effective without appropriate testing or evidence.

## 7. Incident, loss, and near-miss linkage

- Link relevant incidents, accidents, security events, safety reports, service disruptions, claims, and near misses from their owning modules.
- Record incident references, dates, affected operations, severity, losses, response actions, and lessons learned where access is authorized.
- Support post-incident risk reassessment and creation of treatment actions.
- Keep incident investigation and emergency response workflows in Security & Safety or other designated operational modules.
- Do not duplicate sensitive incident evidence or personal/medical details in the risk register.
- Restrict access to privileged, sensitive, or legally restricted investigations.

## 8. Insurance policy register

- Maintain a central register of company and property insurance policies, including property/building, contents, equipment, business interruption, public/general liability, employer-related coverage, cyber, fleet/motor, and other relevant classes as applicable.
- Record insurer, broker/intermediary, policy number/reference, insured legal party, covered property/assets/activities, coverage type, limits, deductibles/excesses, exclusions, territory, effective dates, expiry, premium, currency, and payment status where known.
- Link policy schedules, certificates, endorsements, correspondence, and supporting documents through Document Management.
- Support master policies with property-specific schedules and endorsements.
- Track renewal dates, notice periods, premium due dates, required declarations, and outstanding insurer/broker requests.
- Distinguish policy status (draft, quoted, pending, active, expired, cancelled, disputed) from premium payment and claim status.
- Do not assume all properties are insured under one legal entity or policyholder; the insured legal entity must be confirmed.
- Do not interpret coverage or exclusions as legal advice; policy wording and broker/insurer confirmation remain authoritative.

## 9. Insurance claims and recoveries

- Register potential and notified claims with policy reference, incident reference, claimant/insured party, insurer/broker, date of loss, notification deadline, claim type, estimated loss, claimed amount, deductible, and supporting evidence.
- Track claim lifecycle such as identified, notice pending, notified, documentation requested, under assessment, accepted, partially accepted, rejected, settled, withdrawn, or closed.
- Maintain chronology of notifications, submissions, adjuster visits, correspondence, decisions, payments, and outstanding requirements.
- Support multiple claim payments or partial settlements and distinguish insurer-approved amounts from cash actually received.
- Link repairs, asset damage, vehicle incidents, supplier liabilities, and financial records to their owning modules.
- Finance remains the source of truth for receivables, recoveries, cash receipt, and accounting entries.
- Preserve disputed decisions, appeal deadlines, and recovery evidence.
- Do not automatically assume an incident is covered or that a submitted claim will be paid.

## 10. Business continuity and resilience linkage

- Maintain references to company and property business continuity plans, critical services, dependencies, recovery strategies, and responsible owners.
- Link business impact analyses, recovery priorities, emergency arrangements, and exercise results where the company approves their scope.
- Track continuity tests, tabletop exercises, lessons learned, and resulting risk actions.
- Coordinate with IT & Communications for technology recovery and backup evidence; with Security & Safety for emergency plans; and with Facilities for building and utility resilience.
- Do not replace detailed IT disaster recovery procedures or emergency response plans owned by their specialist modules.
- Recovery time and recovery point objectives (RTO/RPO) must be defined and approved separately; this decision does not invent targets.

## 11. Key risk indicators and reporting

Provide central and property dashboards for:
- Risk exposure by category, property, department, owner, and severity.
- Inherent versus residual risk and changes over time.
- Risks outside approved appetite or tolerance.
- Overdue assessments, treatment actions, and control tests.
- Control failures, exceptions, and accepted risks approaching review/expiry.
- Incident and near-miss trends linked to risk categories.
- Insurance coverage inventory, upcoming renewals, missing documentation, and policy gaps identified for review.
- Claims by status, estimated exposure, disputed amount, settlement, and actual recovery.
- Business continuity exercise status and outstanding resilience actions.

Support configurable Key Risk Indicators (KRIs), thresholds, trends, owners, data sources, and alert rules. Clearly distinguish indicators based on verified data from estimates or incomplete submissions. A dashboard warning is not a substitute for required escalation or action.

## 12. Governance, accountability, and approvals

- Head Office Risk owns the enterprise framework, taxonomy, methodology, appetite proposals, and consolidated reporting.
- Executive/company leadership approves risk appetite and material risk acceptance according to the company's governance structure.
- Property General Managers and designated risk coordinators own local risk identification, review, and treatment coordination.
- Department heads own controls and treatment actions assigned to their operations.
- Finance owns insurance premium payment and financial recovery records.
- Legal/authorized management and insurance professionals review policy wording, coverage interpretation, claims strategy, and legal obligations.
- Use the central approval workflow framework for risk acceptance, material exceptions, and policy-sensitive decisions.
- No monetary thresholds, risk appetite values, or claim approval limits are invented in this decision.
- All approvals, overrides, delegations, and reassessments must be auditable.

## 13. Integrations and ownership boundaries

- **Security & Safety:** incidents, accidents, investigations, emergency plans, and safety controls.
- **Quality Management & Standards:** audits, non-conformities, control testing, and CAPA.
- **IT & Communications:** cyber/technology risks, outages, backup and recovery evidence, and IT control references.
- **Asset & Maintenance:** asset exposures, damage, maintenance controls, and lifecycle risks.
- **Facilities & Energy:** building, utility, environmental, and infrastructure exposures.
- **Transportation & Fleet:** vehicle policies, driver-related exposures, accidents, and motor claims.
- **Finance & Accounting:** premiums, deductibles, provisions where approved, claim receivables, recoveries, and accounting.
- **Procurement & Supplier Management:** supplier, contract, outsourcing, and supply-chain risks.
- **Document Management:** policy schedules, certificates, evidence, contracts, and claim files.
- **Sustainability & Environmental Management:** environmental exposures, obligations, and environmental incident references.
- **HR & Employee Management:** authorized workforce, employment, and competency-related risk context.
- **Central Dashboards:** portfolio exposure and governance reporting.

Each connected module remains the source of truth for its own operational, financial, and evidentiary records. Risk & Insurance should use stable references and controlled access rather than duplicating source records.

## 14. Access, privacy, and audit

- Enforce company, property, department, risk-category, and record-level access boundaries.
- Restrict sensitive claims, legal correspondence, personal information, security details, and privileged investigations.
- Use private Document Management storage with authorization checks; do not expose public or guessable evidence URLs.
- Record access, export, approval, and modification events for sensitive risk and insurance records as required.
- Apply data minimization, retention, legal-hold, and deletion policies after legal review.
- Temporary access and delegated authority must be scoped, time-limited where appropriate, and audited.

## 15. Application and device model

All functionality will be delivered through the same responsive Web Application used across the platform. Staff may use desktop computers, tablets, or mobile browsers. There will be no separate iOS or Android application and no app-store distribution requirement.

## 16. Explicit exclusions and assumptions not approved

This decision does not authorize or assume:
- A specific insurance broker, insurer, policy provider, claims administrator, or external risk platform.
- A particular legal entity, policyholder structure, jurisdiction, insurance obligation, or coverage adequacy.
- Automatic insurance coverage determinations, legal opinions, or claim acceptance predictions.
- Automatic risk acceptance or closure without authorized review.
- A specific enterprise risk framework, scoring scale, risk appetite, or KRI threshold.
- Full business continuity or disaster recovery implementation within this module.
- Production system access, integrations, deployments, schema changes, or database migrations.

## 17. Open questions for later design

- What is the legal and operating entity structure, and which entity owns or leases each property and vehicle?
- Which insurance policies, brokers, insurers, and renewal schedules currently exist?
- Which properties, assets, activities, and liabilities are covered by each policy?
- What are the current risk taxonomy, appetite statements, scoring methodology, and escalation matrix?
- Who may accept material residual risks and approve exceptions?
- Which risk categories and KRIs are mandatory for the pilot property?
- How should claims, notification deadlines, deductibles, and insurer correspondence be handled?
- Which incident and loss records are legally sensitive or subject to special retention?
- What business continuity plans, critical services, dependencies, and exercises already exist?
- Which local laws, insurance requirements, and reporting obligations apply to each operating entity and property?

## 18. Implementation boundary

This is a product and domain decision only. It does not authorize implementation, database schema or migration changes, production data access, external provider selection, or deployment. Those require separate design, explicit approval, and controlled implementation planning.
