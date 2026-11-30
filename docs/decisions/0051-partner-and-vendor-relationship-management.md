# 0051 — Partner & Vendor Relationship Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application.

## 1. Purpose

Establish a centralized capability to manage the company's ongoing commercial and operational relationships with external partners, vendors, service providers, agencies, and other organizations that support the hotel portfolio.

The module provides a relationship record, ownership, performance history, communication context, risk indicators, and renewal visibility. It complements existing specialist modules and does not replace their authoritative workflows.

## 2. Relationship scope and categories

Support configurable relationship categories, including:
- Travel agencies, tour operators, and destination-management companies.
- Corporate travel and accommodation partners.
- Transportation, transfer, and logistics providers.
- Recreation, excursions, wellness, and guest-experience partners.
- Outsourced housekeeping, laundry, cleaning, security, maintenance, and facilities providers.
- Technology, communications, and managed IT service providers.
- Food, beverage, and other operational service partners.
- Event, conference, and catering partners.
- Other approved commercial or operational partners.

A relationship may be company-wide, property-specific, or shared across selected properties. Categories and classifications must be configurable rather than hard-coded.

## 3. Organization and contact records

- Maintain a controlled organization profile with legal/trading names where supplied, category, status, operating regions, service capabilities, and relationship owner.
- Maintain authorized business contacts and their roles using data-minimization principles.
- Link the organization to relevant properties, departments, services, contracts, procurement records, and approved integrations.
- Support parent/branch relationships where verified and useful; do not infer legal ownership.
- Detect likely duplicate organizations and provide controlled merge/correction workflows with audit history.
- Distinguish a prospective partner, active partner, temporarily suspended partner, and ended relationship from the status of any individual contract or purchase order.

## 4. Relationship lifecycle

Support configurable lifecycle stages such as:
- Identified or prospective.
- Initial assessment.
- Due diligence and qualification in progress.
- Approved for engagement.
- Active relationship.
- Under review or improvement plan.
- Suspended or restricted.
- Ended or archived.

Transitions may require evidence and approval according to partner category, risk, property scope, and delegated authority. A relationship status must not automatically create a purchase commitment, activate a contract, or authorize payment.

## 5. Relationship ownership and engagement history

- Assign a central relationship owner and, where appropriate, property-level coordinators.
- Record meetings, business reviews, service discussions, agreed actions, and relevant correspondence metadata.
- Track relationship objectives, opportunities, concerns, commitments, and follow-up dates.
- Maintain a chronological, auditable relationship history.
- Store sensitive documents in the private Document Management capability and link them by authorized reference; do not create a second document repository.
- Do not store passwords, API keys, payment credentials, or other secrets in notes or contact records.

## 6. Due diligence, qualification, and risk

- Provide configurable assessment checklists by partner category and risk.
- Track required business documents, licences, insurance evidence, certifications, references, and expiry dates where applicable.
- Record assessment outcome, reviewer, evidence reference, date, conditions, and next review date.
- Link risk assessments and treatments to Risk & Insurance Management.
- Route legal review and disputes to Legal Affairs; route security/privacy assessments to Information Security; route quality findings to Quality Management.
- Apply enhanced review to partners with access to guest data, company systems, restricted areas, or critical operations.
- Do not imply that uploaded evidence proves legal compliance or certification without verification.

## 7. Contracts and commercial terms

- Display authorized references to relevant contracts, amendments, service schedules, and renewal dates.
- Legal Affairs & Contract Management remains the source of truth for contract drafting, review, approval, signature authority, obligations, and legal status.
- Procurement remains the source of truth for sourcing, RFQs, purchase requisitions, purchase orders, and supplier selection workflows.
- Finance remains the source of truth for invoices, payables, receivables, settlements, and accounting.
- Revenue & Rate Management owns guest-facing rates, commissions, and applicable pricing rules.
- This module may track relationship-level commercial objectives and approved summary terms, but must not independently amend contracts, prices, commissions, payment terms, or financial records.

## 8. Service performance and SLA monitoring

- Define partner-specific service expectations and link to approved SLA or contract terms.
- Track service quality, timeliness, availability, responsiveness, complaint trends, fulfilment, and agreed operational measures.
- Capture service reviews from authorized property and central stakeholders.
- Distinguish measured performance, reported feedback, estimates, and unverified claims.
- Record service failures and improvement commitments with owner, due date, evidence, and review outcome.
- Link operational incidents, guest complaints, quality findings, and IT tickets to their source modules rather than duplicating case records.
- Escalate repeated or critical failures through configurable governance and the relevant specialist process.

## 9. Partner scorecards and business reviews

- Provide configurable scorecards by partner category and service type.
- Support periodic business reviews with agenda, participants, evidence, decisions, actions, and next review date.
- Compare providers only where scope, service definitions, and measurement methods are comparable.
- Preserve scorecard methodology and historical versions.
- Allow partners' submitted performance data to be marked as self-reported until independently validated.
- Do not automatically rank, suspend, or terminate a partner solely from an unreviewed score.

## 10. Opportunities and collaboration

- Record potential collaborations, service improvements, guest-experience opportunities, and proposed joint initiatives.
- Assign an internal sponsor, expected benefit, affected properties, dependencies, risks, and decision status.
- Route proposals involving spend, guest pricing, data sharing, exclusivity, brand use, or legal commitments through the relevant approval workflow.
- Do not authorize public marketplace listings, referral commissions, or revenue-sharing arrangements by default.

## 11. Renewal, suspension, and exit

- Provide alerts for upcoming contract, licence, insurance, and qualification expiries based on recorded dates.
- Support periodic relationship reviews and renewal recommendations.
- Record suspension or termination reasons, approvals, effective dates, affected properties, transition tasks, and outstanding obligations.
- Coordinate service continuity and replacement planning with Shared Services, Procurement, Operations, Risk, Legal, and relevant properties.
- Ending a relationship must not delete historical contracts, purchase orders, invoices, incidents, or audit records.

## 12. Reporting

Provide permission-aware reports for:
- Partner and vendor directory by category, status, and property scope.
- Active, prospective, suspended, and ended relationships.
- Upcoming renewals and expiring qualification evidence.
- SLA performance, service reviews, and improvement actions.
- Risk and due-diligence status.
- Relationship coverage across the property portfolio.
- Concentration and dependency indicators where reliable data exists.
- Opportunities, review cadence, and overdue follow-ups.

BI & Executive Reporting remains responsible for official enterprise KPI definitions and governed executive reporting.

## 13. Access, governance, and audit

- Enforce server-side permissions by company, property, department, partner category, and record sensitivity.
- Separate relationship ownership from authority to select suppliers, approve contracts, accept goods/services, or release payments.
- Restrict sensitive due-diligence, pricing, dispute, and personal-contact information.
- Audit creation, changes, approvals, assessments, status transitions, exports, and access to restricted records.
- Preserve historical relationships and links to financial, legal, procurement, and operational evidence.
- Apply retention and legal-hold policies through the relevant governance processes.

## 14. Integrations and boundaries

Potential controlled links include:
- Procurement & Supplier Management for sourcing, supplier qualification, RFQs, POs, and receipts.
- Legal Affairs & Contract Management for contracts, obligations, disputes, and notices.
- Finance & Accounting for approved financial references and exposure reports.
- Risk & Insurance for risk assessments, insurance evidence, and treatments.
- Quality Management for audits, non-conformities, and corrective actions.
- Guest Relations & CRM for partner-related guest feedback.
- Transportation, Events, Guest Facilities, F&B, IT, and Shared Services for operational performance.
- Document Management for private evidence and controlled records.
- Integrations & API Management for any separately approved data exchange.

No external integration or data sharing is authorized by this decision.

## 15. User experience

- All functionality is delivered through the same responsive Web Application.
- Support Arabic and English, RTL/LTR, and accessible desktop, tablet, and mobile-browser layouts.
- Provide central portfolio views and scoped property workspaces according to permissions.
- No separate iOS or Android application or app-store distribution.

## 16. Explicit exclusions

This module does not:
- Replace Procurement, Supplier Management, Legal, Finance, Risk, Quality, or specialist operational modules.
- Approve purchases, contracts, invoices, payments, guest rates, or commissions.
- Establish a public partner marketplace or partner self-service portal.
- Assume any specific vendor, travel agency, payment provider, API, or external platform.
- Establish a legal entity structure, regulatory jurisdiction, tax treatment, or mandatory certification.
- Authorize automatic suspension, termination, or commercial commitments.

## 17. Open questions for later design

1. Which partner categories are in scope for the pilot property and initial rollout?
2. Which relationships are centrally owned versus property-owned?
3. What due-diligence evidence is required by category and risk?
4. Which service-level measures and review frequencies apply to each service?
5. What partner risk scoring and escalation criteria should be approved?
6. Which partner records and documents may be visible to property teams?
7. How should prospective partners be qualified and approved?
8. What renewal and exit lead times are required?
9. Which partner contacts may receive company communications, and under what consent/legal basis?
10. Are partner portals, external integrations, or data-sharing arrangements needed in a later phase?
11. Which metrics are comparable across providers and properties?
12. What retention and legal-hold rules apply to relationship records?

## 18. Approval boundary

This decision approves the product capability and functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, vendor selection, contract execution, purchase commitments, payment integrations, partner portals, or external data sharing. Those require separate design, security/legal review where applicable, and explicit approval.
