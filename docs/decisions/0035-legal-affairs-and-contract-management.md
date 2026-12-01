# 0035 — Legal Affairs and Contract Management

**Status:** Approved  
**Decision date:** 2026-11-30  
**Project:** Hotel SaaS Platform  
**Scope:** One operating company managing multiple properties  
**Interface model:** One responsive Web Application; no separate native mobile app

## 1. Decision

The platform will include a centralized **Legal Affairs & Contract Management** module. Head Office Legal (or the company-designated authorized legal function) governs legal records, contract standards, review workflows, legal obligations, disputes, and portfolio oversight. Property teams may initiate requests, provide operational information, monitor local obligations, and execute approved activities within delegated authority.

The module is a controlled legal-workflow and records-management capability. It does not replace qualified legal counsel, official registries, courts, regulators, notaries, or jurisdiction-specific legal advice.

## 2. Contract register and lifecycle

- Maintain a central register of contracts, agreements, amendments, addenda, memoranda of understanding, and other approved legal instruments.
- Support contract categories including property leases, management/operation agreements, suppliers, procurement, maintenance, outsourced services, corporate clients, travel agencies, event services, employment-related agreements, insurance, technology, transportation, and other configurable types.
- Record contract title/reference, parties, contracting legal entity, property or portfolio scope, owner, responsible department, counterparty contacts, effective date, expiry date, renewal terms, notice periods, value/currency where known, status, confidentiality classification, and linked documents.
- Support lifecycle states such as requested, drafting, under legal review, under business review, awaiting approval, awaiting signature, active, suspended, expired, terminated, disputed, and archived.
- Support multi-party contracts, parent/child agreements, master agreements, schedules, statements of work, and linked amendments.
- Preserve signed versions and historical terms; amendments must not silently overwrite the executed agreement.
- Distinguish contract status from payment, delivery, performance, and accounting status.
- Record contract owner and operational owner separately where needed.

## 3. Contract request, drafting, and review

- Allow authorized departments and properties to submit contract requests with purpose, scope, counterparty, commercial context, requested dates, supporting documents, and urgency.
- Route requests through configurable business, procurement, finance, security, IT, HR, and legal reviews as relevant.
- Maintain approved templates and clause libraries with version control and ownership.
- Support draft creation, redlines, comments, review assignments, issue tracking, and negotiation history.
- Identify deviations from approved templates and require appropriate legal or management review.
- Record legal review outcomes, unresolved issues, accepted deviations, and conditions before execution.
- Do not represent automated text analysis as legal approval or a substitute for qualified review.
- Link quotations, purchase requisitions, approvals, and supplier records to the relevant contract without duplicating their source workflows.

## 4. Approval, authority, and execution

- Use the central approval workflow and delegation-of-authority framework for review and approval.
- Define approval paths by contract type, contracting entity, property scope, risk, value, duration, and other company-approved criteria.
- Separate requester, commercial owner, legal reviewer, approver, authorized signatory, and contract administrator roles.
- Prevent self-approval by default where separation of duties applies.
- Maintain an approved signatory/authority register with effective dates and scope, subject to legal validation.
- Record signature status, signing parties, signing dates, execution evidence, and the final executed document.
- Support wet-ink signature evidence and future electronic-signature integrations without assuming a provider or legal validity.
- No contract becomes approved or executed merely because a draft is uploaded or a workflow task is completed.
- Preserve all approval decisions, delegations, exceptions, and execution records.

## 5. Obligations, milestones, and renewals

- Extract and track material obligations, deliverables, service levels, reporting duties, insurance requirements, compliance duties, payment milestones, notice periods, and renewal conditions.
- Assign each obligation an accountable owner, responsible department/property, due date or recurrence, evidence requirement, and escalation path.
- Support recurring obligations and milestone calendars.
- Provide configurable reminders ahead of expiry, renewal, notice, insurance certificate, permit, and reporting deadlines.
- Escalate overdue or at-risk obligations according to company policy.
- Track completion evidence, waivers, disputes, and approved changes.
- Distinguish system reminders from formal legal notices; sending a reminder does not itself satisfy a contractual notice requirement.
- Preserve notice method, recipient, dispatch evidence, and receipt evidence where relevant.

## 6. Counterparty and legal entity references

- Link counterparties to the central supplier, corporate customer, agency, employee, insurer, or partner records where those master records exist.
- Avoid creating duplicate supplier, customer, employee, or legal-entity masters.
- Record legal names, registration references, jurisdiction, authorized representatives, and verification status only where necessary and lawfully obtained.
- Support multiple contracting entities and property ownership/operating structures without assuming every property belongs to the same legal entity.
- Keep the legal entity structure configurable pending formal confirmation by the company and legal advisers.
- Restrict sensitive counterparty documents and due-diligence information by role and purpose.

## 7. Licences, permits, powers, and official records

- Maintain a register of company/property licences, permits, registrations, powers of attorney, authorizations, and other official records as applicable.
- Record issuing authority, holder/legal entity, covered property/activity, reference number, issue/expiry dates, conditions, renewal requirements, and evidence.
- Track application, pending review, active, suspended, expired, revoked, and renewal states where relevant.
- Link permits to the operational module responsible for the underlying activity, such as Facilities, F&B, Transportation, Security & Safety, or HR.
- Provide alerts for upcoming expiry, required inspections, and renewal deadlines.
- Do not assume a permit is valid merely because a copy has been uploaded; verification and official status must be recorded.
- Applicable licence categories and responsible authorities remain subject to jurisdictional legal review.

## 8. Disputes, claims, and legal matters

- Maintain a restricted register of disputes, claims, litigation, arbitration, mediation, regulatory inquiries, and other legal matters.
- Record matter reference, parties, jurisdiction, subject, related contracts/incidents, assigned counsel, responsible internal owner, key dates, status, exposure estimate, and next action.
- Track deadlines, hearings, submissions, evidence requests, correspondence, settlement proposals, and decisions.
- Link relevant insurance claims, incidents, HR matters, supplier disputes, and financial records using controlled references.
- Support privileged/confidential classification and matter-specific access restrictions.
- Preserve chronology, evidence provenance, legal holds, and decisions.
- Do not store unnecessary sensitive personal data or distribute privileged legal advice beyond authorized recipients.
- Legal assessments, litigation strategy, settlement advice, and court submissions remain the responsibility of qualified counsel and authorized decision-makers.

## 9. Legal notices and correspondence

- Maintain controlled records of formal notices, demand letters, breach notices, termination notices, regulatory correspondence, and other material communications.
- Record sender, recipient, delivery method, dispatch date, required response deadline, delivery/receipt evidence, related contract or matter, and responsible owner.
- Support incoming and outgoing correspondence with document versioning and audit history.
- Distinguish draft communications from approved and dispatched notices.
- Do not assume an email, in-app notification, or system-generated reminder constitutes legally valid service unless counsel confirms the applicable requirements.
- Email, courier, e-signature, and external communication integrations are not assumed.

## 10. Contract performance and compliance monitoring

- Track contract deliverables, service levels, renewal conditions, supplier obligations, insurance certificates, and other performance evidence.
- Link operational performance and service incidents to Procurement, Quality, IT, Facilities, Transportation, or other owning modules.
- Record breaches, suspected breaches, waivers, cure periods, remediation, and escalation.
- Support periodic contract reviews and counterparty performance assessments.
- Keep supplier qualification and purchase-order execution in Procurement & Supplier Management.
- Keep invoices, payments, accruals, and accounting entries in Finance.
- Legal review may advise on consequences, but the module must not automatically declare a breach or terminate a contract without authorized review.

## 11. Document management and retention

- Store contract files, signed copies, amendments, legal opinions, permits, notices, evidence, and correspondence through the central Document Management module.
- Use metadata, versioning, private storage, granular access, integrity checks where appropriate, and audit trails.
- Maintain a complete relationship between a contract record and its executed documents and amendments.
- Support retention schedules, legal holds, archival, and controlled disposition.
- Do not expose public or guessable document URLs.
- Retention periods, deletion obligations, cross-border transfer, and legal-hold procedures must be confirmed by jurisdiction and counsel.
- Preserve superseded drafts only according to approved retention and privilege policies.

## 12. Legal risk and reporting

Provide central and property-level reporting for:
- Contracts by status, category, entity, property, owner, and counterparty.
- Upcoming expiries, renewals, notice deadlines, and unfulfilled obligations.
- Contracts awaiting legal review, approval, or signature.
- Obligations overdue, at risk, waived, or disputed.
- Licence and permit status, expiries, and renewal progress.
- Disputes and legal matters by status, exposure category, and upcoming deadlines.
- Contract deviations, exceptions, and concentration of counterparty exposure.
- Legal service workload and turnaround times, using defined and privacy-respecting metrics.

Reports must distinguish estimates from verified financial exposure and must not disclose privileged matters to unauthorized audiences.

## 13. Governance, accountability, and approvals

- Head Office Legal (or the formally designated legal owner) governs templates, legal review standards, legal records, and matter access.
- Property General Managers and department heads are responsible for initiating requests and fulfilling assigned obligations within their authority.
- Finance, Procurement, HR, IT, Security, and other functions review contracts relevant to their remit.
- Authorized company signatories execute agreements within formally delegated authority.
- Material exceptions, settlements, waivers, contract termination, and risk acceptance follow the approved authority and approval framework.
- No monetary thresholds, signatory powers, legal entity assumptions, or contract approval rules are invented in this decision.
- Maintain a complete audit trail of access, review, approval, execution, amendments, notices, and closure.

## 14. Integrations and ownership boundaries

- **Document Management:** controlled storage, versioning, signatures/evidence, permits, notices, and legal files.
- **Procurement & Supplier Management:** supplier master, sourcing, purchase orders, supplier contracts, and performance.
- **Finance & Accounting:** contract values, commitments, invoices, payments, claims, provisions, and settlements.
- **HR & Employee Management:** employment-related agreements, authorized employee records, and workforce matters.
- **Risk & Insurance Management:** insured contracts, policy obligations, disputes, and risk treatment references.
- **Sales & Marketing / Guest Relations & CRM:** corporate accounts, agencies, client agreements, and guest-related legal matters where appropriate.
- **IT & Communications:** technology, software, data-processing, hosting, and service-provider agreements.
- **Facilities & Energy / Asset & Maintenance:** property leases, service agreements, permits, and maintenance contracts.
- **Transportation & Fleet:** vehicle leases, transport suppliers, and fleet-related legal records.
- **Security & Safety:** permits, incidents, official correspondence, and safety-related obligations.
- **Quality Management & Standards / Sustainability:** standards, certification, environmental obligations, and audit findings.

Each connected module remains the source of truth for its own business records. Legal Affairs uses stable references and controlled access rather than maintaining duplicate operational or financial ledgers.

## 15. Access, confidentiality, and audit

- Enforce company, property, department, contract, counterparty, and legal-matter access scopes.
- Support restricted, confidential, and privileged classifications with matter-specific access lists.
- Apply least privilege, purpose limitation, and data minimization.
- Log access, downloads, exports, changes, reviews, approvals, and sharing of sensitive records as required.
- Use private Document Management storage and authorization checks; never rely on obscurity of file URLs.
- Support legal holds and controlled retention/disposition.
- Temporary access and delegated authority must be scoped, time-limited where appropriate, and audited.

## 16. Application and device model

All functionality will be delivered through the same responsive Web Application used across the platform. Authorized staff may use desktop computers, tablets, or mobile browsers. There will be no separate iOS or Android application and no app-store distribution requirement.

## 17. Explicit exclusions and assumptions not approved

This decision does not authorize or assume:
- A specific jurisdiction, legal entity structure, law firm, counsel, court, regulator, or legal framework.
- A specific e-signature provider or that electronic signatures are valid for every document type.
- Automatic legal advice, breach determinations, contract enforceability assessments, or litigation strategy.
- Automatic contract execution, renewal, termination, settlement, or waiver.
- A particular email, courier, case-management, registry, or e-filing integration.
- Production system access, integrations, deployments, schema changes, or database migrations.

## 18. Open questions for later design

- What is the confirmed legal entity and property ownership/operating structure?
- Which jurisdictions govern the company, its properties, employees, guests, and counterparties?
- Who is the designated legal owner and which external counsel or firms are engaged?
- Which contract categories and approved templates are currently in use?
- What is the delegation-of-authority and authorized-signatory matrix?
- Which contracts require wet-ink signatures, notarization, registration, or other formalities?
- What notice methods, service requirements, and evidence are legally acceptable?
- Which licences, permits, registrations, and powers of attorney apply to each property?
- What retention periods, privilege rules, legal holds, and cross-border data restrictions apply?
- Which disputes, claims, and contract obligations should be included in the pilot?
- Which external legal, signature, registry, email, and document integrations may be needed later?

## 19. Implementation boundary

This is a product and domain decision only. It does not authorize implementation, database schema or migration changes, production data access, external provider selection, or deployment. Those require separate design, explicit approval, and controlled implementation planning.
