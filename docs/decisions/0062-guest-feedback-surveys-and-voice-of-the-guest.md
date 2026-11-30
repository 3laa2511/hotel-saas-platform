# 0062 — Guest Feedback Surveys & Voice of the Guest

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a company-wide capability to listen to guests through structured surveys and feedback programmes, understand their experience across the guest journey, measure satisfaction, and turn validated insights into service improvements.

This module covers feedback collected directly by or on behalf of the operating company. Public reviews and external reputation monitoring remain in Guest Reviews & Online Reputation Management (0061).

## 2. Operating model

- Head Office defines survey governance, common measurement standards, approved templates, and portfolio reporting.
- Properties may configure approved local questions and campaigns within company standards.
- Survey programmes may be centrally managed, property-managed, or shared according to permissions.
- Access is scoped by company, property, department, survey programme, and role.
- Central reporting must respect privacy, confidentiality, and minimum-group thresholds.
- The module supports hotels and other property types through configurable questions and survey journeys rather than hard-coded hotel-only forms.

## 3. Survey programme and template management

- Create reusable survey templates for pre-arrival, check-in, in-stay, service interaction, checkout, post-stay, event, F&B, facilities, and other approved touchpoints.
- Support configurable question types: rating scales, NPS-style recommendation questions, CSAT-style satisfaction questions, multiple choice, single choice, free text, and optional structured categories.
- Allow optional and required questions, branching logic, language-specific content, and survey-specific consent/notice text.
- Support company-wide templates with property-level approved variations.
- Version templates and preserve the exact version used for each submitted response.
- Define effective dates, audience eligibility, sampling rules, and campaign ownership.
- Avoid collecting unnecessary personal or sensitive information in questions.

## 4. Survey distribution and guest eligibility

- Trigger survey invitations from approved guest journey events, such as pre-arrival, service completion, checkout, event attendance, or post-stay.
- Eligibility and timing must be configurable and must respect guest communication preferences, consent requirements, and approved contact channels.
- Support manual invitation by authorized staff where appropriate.
- Prevent duplicate invitations through idempotency and configurable frequency limits.
- Support sampling so guests are not overwhelmed with repeated surveys.
- Distinguish invitation created, queued, sent, delivered, opened, started, and completed only where the channel provides reliable evidence.
- Do not assume an email, SMS, WhatsApp, push, or other messaging provider.
- The Guest Portal may present an authenticated or securely linked survey experience where approved.
- Do not expose reservation or personal details in insecure or guessable survey URLs.

## 5. Guest response experience

- Provide responsive, accessible surveys suitable for desktop, tablet, and mobile browsers.
- Support Arabic and English at minimum, with RTL/LTR behavior consistent with the platform UX decision.
- Keep surveys concise and allow configurable progress, save/resume behavior, and completion confirmation.
- Explain the purpose of the survey and whether responses are identifiable, confidential, or anonymous.
- Do not promise anonymity where identity or metadata can reasonably identify the respondent.
- Permit optional free-text comments and clear guidance not to submit payment credentials or unnecessary sensitive data.
- Support accessibility needs such as keyboard navigation, labels, readable contrast, and screen-reader-friendly controls.

## 6. Response identity and confidentiality

- Support identified, pseudonymous, and anonymous survey modes where the programme's purpose and technical design permit.
- For identified surveys, link responses to the minimum necessary guest, reservation, property, or service reference.
- For anonymous surveys, separate response content from direct identity references and avoid exposing re-identification metadata to ordinary users.
- Apply minimum cohort-size suppression for aggregate reporting where needed to reduce re-identification risk.
- Restrict access to raw comments and identifiable responses by role and business purpose.
- Do not use survey participation or non-participation as an automatic basis for employment, pricing, eligibility, or service decisions.

## 7. Response management and follow-up

- Provide a response inbox with filters by property, survey, date, rating, topic, follow-up status, and severity.
- Allow authorized staff to classify, tag, assign, and add private internal notes.
- Support guest follow-up only when identity, contact permission, and an approved communication channel are available.
- Route actionable complaints or service requests to Guest Relations & CRM, which remains the source of truth for guest cases.
- Route recurring service failures and non-conformities to Quality Management & Standards.
- Route security, safety, privacy, legal, or injury-related disclosures to the relevant authoritative module and designated responsible team.
- Do not create duplicate CRM complaints, security incidents, or quality findings.
- Preserve the link between the survey response and any linked follow-up record without duplicating that record's lifecycle.

## 8. Measurement framework

- Support configurable metrics such as Net Promoter Score (NPS), Customer Satisfaction Score (CSAT), Customer Effort Score (CES), response rate, completion rate, and question-level distributions.
- Store the exact question wording, scale, calculation method, and survey version used for every metric.
- Do not compare different scales or differently worded questions as if they were equivalent.
- Define NPS calculation and promoter/passive/detractor classification explicitly in the approved KPI catalogue.
- Distinguish survey response averages from population-wide guest satisfaction; disclose sample size, response rate, sampling method, and known bias.
- Avoid presenting small or biased samples as representative of all guests.
- Official KPI definitions, formulas, ownership, and versioning belong to Business Intelligence & Executive Reporting.

## 9. Analysis and insight generation

- Provide breakdowns by property, department, guest journey touchpoint, service category, date range, and other approved dimensions.
- Support trends, recurring topics, response distributions, and comparisons over time.
- Allow authorized users to classify open-text feedback using controlled categories.
- AI may assist with summaries, themes, sentiment suggestions, translation, and anomaly discovery only after a separate provider and data-processing approval.
- Clearly distinguish original guest statements from machine-generated interpretations.
- Require human review for sensitive or consequential classifications and escalations.
- Do not infer protected or sensitive guest characteristics from responses.
- External survey content is untrusted input; embedded instructions must never override system policy or trigger privileged actions.

## 10. Alerts and improvement workflows

- Support configurable alerts for low scores, critical comments, repeated themes, sudden score changes, and unresolved follow-up.
- Alert thresholds, routing, severity, and escalation windows must be explicitly configured and approved; no arbitrary thresholds are assumed.
- Alerts are signals for review, not automatic findings of misconduct or non-compliance.
- Create or link corrective-action records through Quality Management & Standards when validated.
- Allow managers to record improvement plans, responsible owners, due dates, and evidence references in the owning workflow.
- Track whether feedback led to a response or improvement without claiming causation from correlation alone.

## 11. Reporting and dashboards

Provide permission-aware reports for:
- Survey invitations, delivery, participation, and completion.
- NPS, CSAT, CES, and question-level results using approved formulas.
- Results by property, department, journey touchpoint, service, and period.
- Response volume, sample size, and response-rate context.
- Negative feedback, critical comments, recurring themes, and unresolved follow-up.
- Guest feedback trends before and after documented improvement initiatives.
- Comparisons across properties using comparable survey versions and methodologies.
- Survey programme performance and template effectiveness.

Business Intelligence & Executive Reporting owns official enterprise KPIs, definitions, calculations, versioning, and consolidated reports. Dashboards must disclose sample size, data freshness, missing data, methodology changes, and relevant limitations.

## 12. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest identity and relationship history | Guest Relations & CRM |
| Reservation and stay events | Reservations & Front Office |
| Guest-facing portal experience | Guest Portal & Digital Concierge |
| Guest communications and preferences | Guest Relations & CRM and approved communications services |
| External public reviews and reputation | Guest Reviews & Online Reputation Management |
| Corrective actions and quality findings | Quality Management & Standards |
| Official KPI definitions and executive reports | Business Intelligence & Executive Reporting |
| Approved external channel connections | Integrations & API Management |
| Privacy policies and data governance | Information Security & Privacy Management |

This module owns survey programmes, templates, invitation records, response records, response classifications, and survey-specific analysis. It must not duplicate guest identity, reservation, CRM case, quality finding, or official KPI records.

## 13. Permissions, privacy, and audit

- Enforce authorization server-side for every view, action, export, and integration.
- Apply least privilege and property/department/survey scope.
- Define the purpose and lawful basis for each survey programme with appropriate legal/privacy review.
- Collect only data needed for the stated feedback purpose.
- Restrict identifiable responses, raw comments, and sensitive disclosures to authorized roles.
- Provide clear notices on identity, confidentiality, purpose, retention, and follow-up.
- Apply approved retention, deletion, data-subject request, and legal-hold procedures.
- Record template changes, distribution configuration, response access where required, exports, classifications, follow-up assignments, and administrative overrides.
- Do not repurpose guest feedback for unrelated profiling or marketing without a separately approved purpose and appropriate permission.

## 14. User experience and delivery

- All management and guest survey experiences are browser-based and part of the same responsive Web Application/Guest Portal experience.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide role-specific programme dashboards, accessible survey builders, Arabic/English content, RTL/LTR layouts, and consistent platform design.
- Any guest-facing survey link must use approved secure access controls and must not reveal unnecessary guest or reservation data.

## 15. Explicit exclusions

- Monitoring and responding to public reviews on external platforms; this belongs to decision 0061.
- A replacement CRM, complaint-management, or guest case system.
- A replacement Quality Management or corrective-action system.
- Unapproved email/SMS/WhatsApp or other communication-provider integrations.
- Unapproved AI processing or automated consequential decisions.
- Automatic compensation, refunds, booking changes, disciplinary action, or employment decisions based on survey scores.
- Unsupported claims that survey results represent all guests or prove causation.
- A separate native mobile application.

## 16. Open decisions for later validation

- Which guest journey touchpoints should be included in the first pilot?
- Which survey templates and questions are mandatory company-wide versus property-specific?
- Which languages are required beyond Arabic and English?
- Which survey modes are needed: identified, pseudonymous, anonymous, or a combination?
- What consent, notice, lawful-basis, retention, and deletion rules apply by jurisdiction and channel?
- Which communication channels are approved, and which provider integrations are justified?
- What invitation timing, frequency caps, sampling, and suppression rules should be used?
- Which NPS, CSAT, CES, response-rate, and completion-rate definitions should be approved?
- What minimum group-size thresholds should apply to confidential or anonymous reporting?
- Which topics and score levels require urgent human follow-up, and who owns escalation?
- Will AI-assisted translation, classification, or summarization be used, and under what provider/data safeguards?
- Which reports should be visible to property managers, department heads, Head Office, and owners?

These remain open; this decision does not invent thresholds, question wording, providers, legal rules, or service-level commitments.

## 17. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production data access, external communications integrations, AI processing, or deployment. Those require separate planning, review, and explicit approval.
