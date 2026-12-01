# Decision 0037 — Owner & Investor Relations

**Status:** Approved for product blueprint  
**Scope:** Authorized ownership, investor, and governance relationships for the operating company and its managed property portfolio  
**Delivery model:** One responsive Web Application; no separate native mobile application  
**Implementation status:** Design decision only. This approval does not authorize implementation, database changes, migrations, integrations, legal-entity restructuring, or production access.

## 1. Purpose and operating model

The platform will include a governed workspace for managing relationships with the company's owners, investors, and other formally recognized stakeholders where such relationships exist.

The module is intended to provide controlled visibility, reporting, communication, and governance records. It must not assume that every property has separate owners, that the operating company has multiple shareholders, or that a particular legal or investment structure exists. The actual ownership and legal-entity structure must be confirmed from authoritative company records and professional advice before it is configured.

The module supports both company-level and property-level contexts, with access determined by documented rights and explicit authorization.

## 2. Owner, investor, and stakeholder register

The module may maintain structured profiles for relevant parties, including:
- Individual or organizational party details.
- Stakeholder classification and relationship to the company or property.
- Relevant contact persons and authorized representatives.
- Effective dates and relationship status.
- Linked legal entities, properties, contracts, and governance records where applicable.
- Supporting documents through Document Management.

The register must not become a second, conflicting legal-entity or employee master. Legal entities and contracts remain linked to their authoritative records in the relevant modules.

Sensitive identity, financial, and contact data must be minimized and accessible only to authorized roles. Beneficial ownership, identity verification, and regulatory reporting fields must not be assumed without jurisdiction-specific legal review.

## 3. Ownership and investment interests

Where supported by verified company documentation, the module may record ownership or investment interests, such as:
- Shareholding or participation interests.
- Capital contributions and contribution dates.
- Ownership changes and effective dates.
- Property-specific investment interests or contractual participation, if applicable.
- Supporting agreements and evidence.

The system must distinguish legal ownership, economic participation, management rights, voting rights, and contractual investment interests; these are not necessarily equivalent.

No ownership percentage, valuation, capital commitment, or investor entitlement may be inferred or invented. Changes must be traceable to an authorized source document and approval process. The module does not itself establish legal ownership or replace statutory registers.

## 4. Owner and investor access portal within the Web Application

Authorized owners or investors may be granted restricted access to relevant information through the same responsive Web Application. Access must be explicitly provisioned and scoped; a stakeholder record does not automatically create a login or grant access.

Possible access scopes include:
- Company-wide portfolio reporting where authorized.
- One or more specified properties.
- Approved financial and operational reports.
- Relevant governance documents, meeting records, and communications.
- Their own approved requests and correspondence.

The system must support read-only access where appropriate, prohibit cross-property or cross-investor disclosure by default, and allow access to be suspended or revoked with an audit trail. No separate public portal or native mobile application is assumed.

## 5. Owner and investor reporting

The module will support scheduled and on-demand reporting for authorized recipients, including:
- Portfolio and property operating performance.
- Occupancy, ADR, RevPAR, revenue, and other approved operational KPIs.
- Financial statements and management reports approved for disclosure.
- Budget versus actual performance.
- Capital expenditure and approved project progress.
- Investment contributions and distributions where applicable.
- Risks, material incidents, and significant operational matters where disclosure is authorized.

Reports must identify their reporting period, scope, currency, data freshness, and KPI definitions. Financial figures must come from Finance and accounting sources; operational metrics must come from their owning modules. This module must not independently recalculate or silently redefine source metrics.

Draft, reviewed, approved, and published report states should be distinguishable. Corrections to published reports must preserve prior versions and the reason for amendment.

## 6. Distributions, returns, and investor entitlements

If the verified legal and contractual structure provides for distributions or investor returns, the module may coordinate their records and workflow, including:
- Proposed distribution periods and calculations.
- Supporting financial results and approved basis.
- Review and approval steps.
- Payee allocation records based on verified entitlements.
- Payment instructions and status references.
- Reconciliation and links to Finance transactions.
- Historical statements and supporting documents.

The module must not independently declare distributable profit, calculate legally binding entitlements from unverified ownership data, initiate payments, or post accounting entries. Finance remains the source of truth for accounting, cash, bank, and payment records. Legal and tax advisers must validate the applicable rules before these workflows are activated.

## 7. Meetings, governance, and resolutions

The module will support owner/investor and governance meetings, including:
- Meeting schedules and invitations.
- Agenda and supporting papers.
- Attendance and representation records.
- Minutes and recorded decisions.
- Resolutions, voting records where applicable, and outcomes.
- Assigned actions, owners, and due dates.
- Follow-up and links to relevant contracts or company records.

Formal notice, quorum, voting, signature, and resolution-validity rules depend on the governing documents and applicable law. The software must not claim that an electronic record or click constitutes a legally valid vote or signature unless the relevant legal requirements and approved process have been established.

## 8. Capital projects and investment tracking

Where applicable, authorized stakeholders may receive visibility into approved capital projects and investments, including:
- Project purpose, approved budget, and funding source.
- Approved capital commitments and contributions.
- Milestones, progress, and completion evidence.
- Budget changes and approvals.
- Actual costs linked to Finance and Procurement.
- Variances, risks, and status reports.

Project execution remains owned by the relevant operational modules. The module provides stakeholder oversight and reporting rather than replacing project, procurement, asset, or accounting workflows.

## 9. Requests, enquiries, and communications

The module will provide a controlled channel for owners or investors to submit questions, information requests, and feedback. Requests may be categorized, assigned, tracked, answered, and escalated according to policy.

Communications and disclosure must respect stakeholder scope and confidentiality. Internal deliberations, privileged legal matters, employee records, guest personal data, and other restricted information must not be exposed through general stakeholder communications.

The module may link to Internal Communications & Collaboration for approved notices and meeting coordination, but it must maintain appropriate separation between internal company discussions and external stakeholder access.

## 10. Permissions, approvals, privacy, and audit

Access will be based on explicit identity verification, assigned stakeholder relationship, property/company scope, and granular permissions. No user receives access merely because they are listed as an owner, investor, representative, or contact.

The system will audit material events, including:
- Stakeholder profile and relationship changes.
- Ownership/investment record changes and their supporting evidence.
- Access grants, changes, suspensions, and revocations.
- Report generation, approval, publication, and access where appropriate.
- Meeting invitations, attendance, resolutions, and amendments.
- Distribution proposals, approvals, and Finance references.
- Requests, responses, and disclosure decisions.

Sensitive records require appropriate classification, private storage, retention, and legal-hold controls. Separation of duties applies to changes in ownership records, report approval, distributions, and other high-impact actions.

## 11. Integrations and source-of-truth boundaries

Expected relationships include:
- **Finance & Accounting:** financial statements, actual transactions, cash movements, approved distribution payments, and reconciliations.
- **Legal Affairs & Contract Management:** legal entities, ownership evidence, investment agreements, governance documents, and formal resolutions.
- **Document Management:** private supporting documents, report packs, meeting papers, and versioned records.
- **Revenue & Rate Management and operational modules:** approved operating KPIs and property performance.
- **Procurement, Assets, and Facilities:** capital project and asset expenditure references.
- **Risk & Insurance:** approved risk and material exposure reporting.
- **Internal Communications & Collaboration:** controlled announcements, invitations, and follow-up.
- **Identity and access management:** authentication and explicit stakeholder access provisioning.

Integrations must preserve source references and authorization boundaries. No payment, banking, e-signature, identity-verification, or investor-management provider is selected or assumed.

## 12. Open decisions for later design

The following matters remain open:
1. The actual legal-entity, shareholder, owner, and investor structure.
2. Whether ownership is held at company, subsidiary, property, or contractual investment level.
3. Which stakeholder categories require platform access and what verification is required.
4. Exact access rights and report disclosure rules for each stakeholder class.
5. Which KPIs and financial reports may be disclosed, and at what level of detail.
6. Reporting frequency, approval owners, and distribution formats.
7. Whether distributions, dividends, or investor returns are applicable and the legally approved calculation process.
8. Currency, valuation basis, capital commitment, and contribution-recording rules.
9. Meeting notice, quorum, representation, voting, and resolution requirements.
10. Capital project oversight and materiality thresholds.
11. Request response ownership, service levels, and escalation.
12. Applicable privacy, company, securities, tax, and record-retention requirements.
13. Any future identity, signature, banking, or investor-reporting integrations.

## 13. Explicit exclusions and approval boundary

This decision does not authorize:
- Assumptions about the company's shareholders, legal entities, property ownership, or investor entitlements.
- Creation or alteration of statutory ownership registers.
- Legal or tax determinations, valuation, or investment advice.
- Automatic calculation or payment of dividends or investor returns.
- Bank, payment, e-signature, identity-verification, or external investor-platform integrations.
- Public investor relations, fundraising, securities offering, or a public investor marketplace.
- Database schema changes, migrations, implementation, or production access.

These matters require verified source documents, further design, appropriate professional review, and explicit approval before activation.
