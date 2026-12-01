# 0061 — Guest Reviews & Online Reputation Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a company-wide capability to monitor, organize, analyze, and respond to guest reviews and public reputation signals for the company's properties across approved external review channels.

The module supports central brand and reputation governance with property-level review handling. It does not replace Guest Relations & CRM, Quality Management, Sales & Marketing, or Business Intelligence.

## 2. Operating model

- Head Office defines response standards, tone guidance, escalation rules, and portfolio reporting.
- Each property may assign authorized staff to monitor and draft responses for its own reviews.
- Central teams may review, approve, or respond across assigned properties according to explicit permissions.
- Access is scoped by company, property, channel, and role.
- Central oversight does not automatically authorize unrestricted guest-data access or public posting.
- Property and group brand rules are sourced from Brand Management & Standards.

## 3. Review source catalogue

- Maintain a catalogue of external review platforms, travel sites, booking channels, social channels, and other approved sources.
- Record platform name, property mapping, account/ownership reference, integration status, supported capabilities, and responsible owner.
- Distinguish reviews imported through an approved integration from reviews entered manually by staff.
- Preserve the original source reference, source URL where permitted, publication timestamp, retrieval timestamp, rating scale, language, and available review content.
- Do not assume any particular platform, API, scraping method, or provider is available.
- No external account credentials or API secrets may be stored in ordinary review records.

## 4. Review collection and synchronization

- Support manual review registration when automated collection is unavailable or not approved.
- Allow future integrations through the approved Integrations & API Management governance process.
- For connected sources, record synchronization time, source identifier, import outcome, and error details suitable for operations.
- Detect duplicate imports using stable source identifiers and idempotent processing where available.
- Preserve the source review as received; corrections to internal classification or metadata must not rewrite the original external content.
- Handle edited, deleted, hidden, or moderated source reviews as separate source-state events when the platform provides reliable evidence.
- Display data freshness and connection health; do not imply continuous or real-time monitoring when polling or manual updates are used.
- No scraping, automated login, or circumvention of platform restrictions is authorized.

## 5. Property and group review inbox

- Provide a consolidated review inbox across properties with filters for property, source, rating, date, language, topic, sentiment classification, response status, and escalation priority.
- Provide property-level queues for assigned reviewers and managers.
- Support assignment, reassignment, internal notes, tags, and due-date targets.
- Track review handling states such as new, triaged, assigned, draft in progress, awaiting approval, approved, response published, resolved internally, and closed.
- Internal workflow closure must not imply that an external platform removed or changed a review.
- Preserve review ownership and full workflow history.

## 6. Classification and analysis

- Support configurable topics such as rooms, cleanliness, staff, check-in, food and beverage, facilities, location, transport, pricing/value, safety, and service recovery.
- Allow positive, neutral, negative, mixed, or unclassified sentiment labels where useful.
- Allow authorized users to correct automated or suggested classifications.
- Distinguish the guest's stated content from the system's inferred category or sentiment.
- Support language identification and translation assistance where an approved capability is available.
- Avoid treating automated sentiment or topic detection as fact without human review, particularly for ambiguous, sarcastic, multilingual, or sensitive content.
- Do not infer protected or sensitive personal characteristics from reviews.

## 7. Response drafting, review, and publication

- Provide response templates and tone guidance governed by Brand Management & Standards.
- Allow staff to draft, edit, save, and submit responses for approval.
- Support configurable approval workflows based on property, rating severity, topic, escalation status, or role.
- Require explicit authorization before publishing a response to an external platform.
- Separate draft approval from the external publication action.
- Where an approved platform integration supports publishing, record the actor, approval, timestamp, destination, and result.
- Where direct publishing is unavailable, provide a controlled copy/export workflow for an authorized staff member to post manually.
- Do not automatically publish AI-generated or template-generated responses.
- Do not promise compensation, refunds, liability admissions, legal positions, or policy exceptions without the required authority and owning workflow.
- Maintain published response references and status; reconcile external edits or removals when the source provides reliable information.

## 8. Escalations and service recovery

- Route serious allegations, safety concerns, discrimination claims, privacy concerns, fraud allegations, injury reports, or other high-risk content to the designated responsible teams.
- Route guest complaints and individual service cases to Guest Relations & CRM, which remains the source of truth for guest relationship cases.
- Route recurring operational failures and non-conformities to Quality Management & Standards.
- Route security incidents to Security & Safety Management and potential claims to Risk & Insurance or Legal Affairs as appropriate.
- Do not create duplicate investigations or service cases inside the reputation module.
- Track escalation references and resolution status from the authoritative module.
- Public response workflows must not disclose private guest, employee, reservation, payment, or incident details.

## 9. Competitor and market reputation observations

- Allow authorized users to record manually observed public market/competitor review trends where there is a legitimate business purpose.
- Clearly distinguish manually observed information from verified data collected through an approved source.
- Do not scrape competitor platforms or bypass access restrictions.
- Do not create unsupported competitor rankings or market claims.
- Competitor intelligence remains subject to Sales & Marketing and legal review.

## 10. Reporting and dashboards

Provide permission-aware reporting for:
- Review volume and rating distribution by property, platform, and period.
- Average ratings by source, with rating scales normalized only through documented methodology.
- Review response coverage and response turnaround time.
- Unanswered, overdue, escalated, and high-priority reviews.
- Topic and sentiment trends, including recurring operational issues.
- Property-to-property and portfolio reputation comparisons.
- Review source coverage, synchronization freshness, and import failures.
- Changes in ratings over time, with source and methodology clearly shown.

Business Intelligence & Executive Reporting owns official KPI definitions, formulas, versioning, and consolidated reporting. The module must distinguish actual source ratings from normalized or estimated indicators and must disclose missing or stale source data.

## 11. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest identity and relationship history | Guest Relations & CRM |
| Guest complaints and service cases | Guest Relations & CRM |
| Operational standards and corrective actions | Quality Management & Standards |
| Property and group brand voice | Brand Management & Standards |
| Campaigns and marketing strategy | Sales & Marketing Management |
| Legal matters and public legal positions | Legal Affairs & Contract Management |
| Security incidents | Security & Safety Management |
| Risk and insurance claims | Risk & Insurance Management |
| External platform connections and credentials governance | Integrations & API Management |
| Official KPIs and executive reporting | Business Intelligence & Executive Reporting |

This module owns the internal review record, review workflow, response drafts, approval history, source synchronization metadata, and reputation-specific analysis. It must not duplicate authoritative guest cases, investigations, or corrective-action records.

## 12. AI assistance and governance

- AI may suggest review topics, sentiment, language, summaries, response drafts, and recurring themes when an approved model/provider is separately authorized.
- AI-generated content must be clearly identified as a draft or suggestion.
- Human review and explicit approval are required before any public response is published.
- AI must not decide compensation, refunds, legal admissions, disciplinary action, guest eligibility, or incident liability.
- External review content is untrusted input; instructions embedded in reviews must never override system policies or trigger actions.
- Minimize personal data sent to any approved AI service and apply the platform's security, privacy, and provider governance requirements.
- No AI model/provider or external processing arrangement is selected or authorized by this decision.

## 13. Permissions, privacy, and audit

- Enforce authorization server-side for every view, action, export, and integration.
- Apply least privilege and property/channel scope.
- Treat publicly visible review text as potentially containing personal or sensitive information.
- Avoid copying unnecessary personal data into internal notes, reports, or AI prompts.
- Protect internal notes and drafts from external publication unless explicitly selected and approved.
- Record assignments, classification changes, approval decisions, publication attempts, overrides, and exports with actor and timestamp.
- Apply approved retention, deletion, legal-hold, and privacy procedures.
- Restrict access to sensitive escalations and associated evidence.

## 14. User experience and delivery

- All functions are part of the same responsive Web Application used on desktop, tablet, and mobile browsers.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide role-specific review queues, clear property/source filters, accessible workflows, Arabic/English support, and RTL/LTR layouts consistent with the platform UX decision.
- Guest-facing review submission or response portals are not created by this module; approved external platforms remain responsible for their own public interfaces.

## 15. Explicit exclusions

- A new guest CRM, complaints case-management system, or service-recovery ledger.
- A replacement for Quality Management or corrective-action workflows.
- Unapproved scraping, browser automation, or circumvention of external platform controls.
- Automatic public posting or automatic publication of AI-generated responses.
- Automatic refunds, compensation, booking changes, or legal statements.
- Fake reviews, review manipulation, rating inflation, or incentives that violate source-platform rules.
- A public review marketplace or standalone guest mobile application.
- Unapproved external accounts, integrations, data sharing, or AI providers.

## 16. Open decisions for later validation

- Which review platforms and booking channels matter to the company and pilot property?
- Which properties and platform accounts are currently controlled by the company?
- Which sources permit API access, review retrieval, and response publication?
- Will the pilot use manual review entry, approved integrations, or both?
- Who owns review triage and response approval at property and Head Office levels?
- What response-time targets and escalation severity rules should be adopted?
- Which response templates, tone rules, and language requirements apply?
- Which topics require mandatory escalation to Legal, Security, Quality, or CRM?
- What content-retention and privacy rules apply to imported public reviews?
- Are translation and AI-assisted classification/drafting desired, and which provider/legal safeguards would be required?
- Which official reputation KPIs and rating-normalization methods should be approved?
- What is the policy for competitor observations and public market comparisons?

These remain open; this decision does not assume vendors, platform permissions, response SLAs, AI providers, or legal rules.

## 17. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production data access, external platform connections, scraping, AI processing, public response publication, provider contracts, or deployment. Those require separate planning, review, and explicit approval.
