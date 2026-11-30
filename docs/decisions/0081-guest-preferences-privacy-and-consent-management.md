# 0081 — Guest Preferences, Privacy & Consent Management

- **Status:** Approved product decision
- **Decision area:** Guest preferences, privacy choices, consent records, and personal-data rights
- **Scope:** Company-wide guest privacy governance with property-level operational use
- **Product surface:** Existing responsive Web Application and Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define a consistent, privacy-aware way to collect, store, apply, review, and honor guest preferences, communication choices, consent records, and personal-data rights across the company's properties and guest-facing services.

This capability must distinguish:
- A **preference**, which expresses how a guest would like a service delivered.
- A **consent**, which is an affirmative permission for a clearly described purpose where consent is the applicable legal basis.
- A **communication choice**, such as a preferred channel or marketing opt-out, which may be governed by consent or another applicable legal rule.
- A **privacy notice acknowledgement**, which records that information was presented or acknowledged; it is not automatically consent.
- A **legal basis or operational authority**, which must be determined under applicable law and policy and must not be mislabeled as consent.
- A **data-subject request**, through which a guest exercises an applicable right concerning their personal data.

The module establishes guest-facing controls and governance records. It does not replace the central Information Security & Privacy Management function or Legal Affairs, and it does not create duplicate guest identity or marketing systems.

## 2. Governance and Ownership

- Company-level governance defines privacy standards, approved purposes, notices, consent wording, retention rules, and escalation paths.
- Property teams collect and use only the guest information required for their authorized operational purpose.
- CRM / Guest Identity (0079) remains the authoritative owner of the guest profile, relationship preferences, and guest-level preference references.
- This capability governs the taxonomy, policy, lifecycle, and evidence for guest privacy choices and consent.
- Information Security & Privacy Management (0045) owns enterprise privacy governance, data classification, privacy risk, and security controls.
- Legal Affairs (0035) reviews notices, consent language, legal bases, retention obligations, and jurisdiction-specific rights.
- Sales & Marketing (0025) owns marketing audiences, campaigns, and execution, but must honor centrally governed guest permissions and suppression records.
- Guest Communication (0078) and notification services enforce approved channel and purpose choices at send time.
- Reservations, Finance, HR, and other source modules retain their own operational records and legal obligations.
- A preference or consent update must not silently change a reservation, contract, payment, or other authoritative business record.

## 3. Preference Categories

Support configurable preference categories, with purpose, sensitivity, ownership, and visibility rules. Examples include:

### 3.1 Service and stay preferences
- Preferred language.
- Preferred form of address or display name.
- Room or accommodation preferences.
- Bedding, floor, view, location, or quiet-room requests where available.
- Arrival/departure communication preferences.
- Housekeeping timing or service preferences.
- Dining and service preferences where operationally relevant.
- Preferred contact channel and suitable contact times.

### 3.2 Accessibility and assistance preferences
- Assistance requested for mobility, hearing, vision, communication, or other accessibility needs.
- Equipment or room-readiness requests.
- Relevant service coordination notes.

These may reveal sensitive information. Store only the minimum operational detail, restrict visibility, and avoid recording diagnoses or unnecessary medical history. Detailed medical information remains outside the general preference profile and follows decision 0058 and approved restricted processes.

### 3.3 Loyalty and recognition preferences
- Preferred recognition or benefit communication.
- Membership-related display preferences where supported.
- Guest choices concerning optional programme communications.

Loyalty membership and points remain owned by decision 0056.

### 3.4 Preference metadata
Each preference should support, as appropriate:
- Guest profile reference.
- Preference category and value.
- Purpose and operational context.
- Source: guest-entered, staff-recorded, imported, or system-derived.
- Confidence or verification state where relevant.
- Created, updated, and effective timestamps.
- Last confirmed date and review/expiry date.
- Visibility and sensitivity classification.
- Staff actor or source-system reference for changes.

Preferences are requests, not guaranteed service commitments. Property capability, availability, safety, and confirmed reservation terms remain authoritative.

## 4. Preference Collection and Management

- Guests may view and update preferences through the existing Guest Portal where the preference is eligible for self-service.
- Staff may record or correct preferences only within their assigned role, property scope, and legitimate operational purpose.
- Explain why a preference is requested when it is not self-evident.
- Avoid mandatory collection of optional preferences.
- Permit guests to leave optional fields unanswered.
- Preserve source and change history for meaningful preference updates.
- Support effective dates and expiry/reconfirmation for preferences that may become stale.
- Allow a guest to request correction where a preference cannot be directly edited by the guest.
- Do not infer a sensitive preference from unrelated behavior, demographics, booking patterns, or AI predictions.
- Do not convert a one-time request into a permanent preference without an appropriate basis and clear notice.
- Do not treat a preference as consent to marketing, profiling, data sharing, or unrelated processing.

## 5. Consent and Permission Taxonomy

Maintain configurable consent and permission categories with clear, specific purposes. Potential categories for assessment include:
- Marketing email.
- Marketing SMS or other approved messaging channels.
- Optional promotional communications through the Guest Portal.
- Optional personalization or preference-based recommendations.
- Optional sharing with a named partner where a valid purpose and legal basis require permission.
- Optional participation in a loyalty or guest programme where distinct consent is legally required.

Do not assume that every processing activity requires consent. Legal Affairs and Privacy Governance must determine the appropriate legal basis for each purpose and jurisdiction.

Consent must be:
- Specific to a clearly described purpose.
- Freely given where consent is the legal basis.
- Informed through an accessible notice.
- An affirmative action; no preselected checkboxes or silence-as-consent.
- Separate from unrelated terms and conditions where required.
- As easy to withdraw as it was to give.
- Recorded with evidence sufficient for audit and legal review.

A guest's acceptance of booking terms, portal access, or service delivery must not be reused as blanket marketing consent.

## 6. Consent Record and Evidence

For each consent event, retain only the evidence required by approved policy. The record may include:
- Guest profile reference.
- Purpose and channel scope.
- Consent state: granted, withdrawn, expired, superseded, or otherwise policy-defined.
- Notice and wording version presented.
- Timestamp and applicable time zone.
- Collection source and user journey.
- Affirmative action and evidence reference.
- Locale/language of the notice.
- Relevant channel/contact-point reference.
- Withdrawal timestamp and method.
- Staff or system actor where applicable.
- Legal basis classification and policy version, where approved.

Consent history must be append-only or otherwise preserve a tamper-evident history of changes. Do not overwrite a prior grant when a guest withdraws or changes a choice.

A record that a notice was displayed or acknowledged must remain distinguishable from a consent grant.

## 7. Withdrawal, Opt-Out, and Suppression

- Guests must be able to withdraw consent or opt out through a clear, accessible process.
- Where possible, provide channel-specific controls so a guest can opt out of marketing SMS while retaining permitted service communications.
- Process withdrawal promptly according to approved legal and operational requirements.
- Maintain suppression evidence so downstream systems do not resume prohibited marketing after synchronization, import, or profile merge.
- A withdrawal must not be interpreted as a request to cancel a reservation, terminate a service, or close an account.
- Essential transactional or security communications may continue only where an appropriate legal basis and policy permit them; they must not contain promotional content disguised as service notices.
- Do not make marketing consent a condition of booking or receiving an unrelated service unless Legal confirms a lawful and necessary basis.
- A guest may change preferences without granting consent to other purposes.

## 8. Communication Purpose and Channel Enforcement

Communication systems must evaluate both purpose and channel before sending.

Distinguish at minimum:
- Reservation and stay-related service messages.
- Operational service updates requested by the guest.
- Account-security and authentication notices.
- Legal, safety, or other necessary notices under an approved basis.
- Marketing and promotional messages.
- Research, survey, or feedback invitations.

For each send decision, the system should be able to identify:
- Recipient and verified contact point where required.
- Communication purpose and classification.
- Channel.
- Applicable preference and consent/suppression state.
- Policy and template version.
- Sending system and timestamp.
- Delivery/provider status where available.

Marketing permissions must not automatically authorize service providers, partners, or unrelated properties to contact the guest. Any cross-entity or partner use requires a separately approved purpose, legal basis, and access arrangement.

## 9. Privacy Notices and Transparency

- Maintain approved, version-controlled privacy notices in Arabic and English, with additional languages if approved.
- Present the relevant notice at or before the applicable collection/use point.
- Explain the purpose, categories of data, recipients or processors where required, retention principles, rights, and contact route in understandable language.
- Support property- or workflow-specific notices where the processing genuinely differs.
- Record which notice version was presented and when, where evidence is required.
- Make clear that acknowledging a notice does not automatically mean the guest consented to every activity described.
- Provide a route to the company's privacy contact or designated responsible function.
- Legal Affairs and Privacy Governance approve the content; property staff must not invent or materially alter legal notices.

## 10. Guest Personal-Data Rights Requests

Provide a controlled intake and tracking workflow for requests that may include, subject to applicable law:
- Access to personal data.
- Correction of inaccurate data.
- Deletion or erasure.
- Restriction or objection to certain processing.
- Data portability.
- Withdrawal of consent.
- Information about processing or sharing.
- Other rights applicable in the relevant jurisdiction.

The workflow must:
- Verify the requester's identity proportionately before disclosing or changing data.
- Determine the applicable jurisdiction, scope, and legal response requirements.
- Identify the relevant source systems and data processors.
- Track received date, request type, identity verification, assigned owner, legal review, deadlines, decisions, exceptions, and completion evidence.
- Support partial fulfillment where some records must be retained by law or legitimate business requirements.
- Explain refusals, limitations, or extensions as required by applicable law.
- Avoid exposing another guest's data in shared reservations or group records.
- Preserve a restricted audit trail of the request and actions taken.

No universal statutory response deadline is assumed by this decision. Legal Affairs must configure jurisdiction-specific deadlines and exceptions.

## 11. Data Discovery, Correction, Deletion, and Retention Coordination

A guest profile may be referenced by many systems. A request cannot be fulfilled safely by deleting only the CRM profile.

- Maintain a governed inventory of relevant data domains and system owners.
- Coordinate searches and actions across CRM, Reservations, Guest Portal, Communications, Documents, Loyalty, Surveys, Complaints, and Finance where applicable.
- Distinguish personal profile attributes from records that must be retained as evidence of a transaction or legal obligation.
- Apply correction to the authoritative source, then propagate approved changes through references and downstream copies.
- Where deletion is not permitted, restrict use, retain only what is required, and document the legal or policy reason.
- Apply anonymization or pseudonymization only where technically and legally appropriate.
- Respect legal holds, disputes, audits, and statutory retention requirements.
- Do not promise complete deletion from backups or third-party systems unless the approved retention and processor arrangements support that outcome.
- Ensure data-subject request completion includes downstream processors where required.

## 12. Sensitive Preferences and Restricted Data

- Classify accessibility, dietary, health-related, religious, and other potentially sensitive preferences under the approved data classification policy.
- Do not assume every such attribute is legally sensitive in every jurisdiction; obtain Legal/Privacy classification.
- Collect only the minimum detail needed to provide the requested service.
- Restrict access by role, property, purpose, and time where appropriate.
- Avoid displaying sensitive details on general dashboards, shared-device screens, notifications, exports, or guest-facing group views.
- Do not use sensitive preferences for unrelated segmentation, advertising, pricing discrimination, or automated eligibility decisions.
- Guest medical records and clinical information are not part of this module.

## 13. Third-Party Sharing and Processor Governance

- Do not share guest preferences or personal data with a partner, supplier, travel agency, technology provider, or other third party merely because the guest has a reservation or uses a service.
- Define the purpose, data categories, recipient, legal basis, security requirements, retention, and contract terms before sharing.
- Where consent is required, capture a specific, informed, revocable permission for the relevant recipient/purpose.
- Where another legal basis applies, record the approved basis and notice requirements instead of fabricating consent.
- Partner and Vendor Management (0051), Legal Affairs (0035), Integrations & API Management (0041), and Information Security & Privacy (0045) participate according to their responsibilities.
- No external data-enrichment, advertising, analytics, identity, or marketing provider is selected or authorized by this decision.
- Cross-border transfers and data residency require explicit legal and security review.

## 14. Automated Personalization and AI Boundaries

- Basic preference-based presentation may be used only within approved purposes and access rules.
- Any profiling or automated personalization that materially affects a guest must undergo privacy, fairness, transparency, and legal review.
- Do not infer sensitive attributes or use them for targeting.
- AI may help draft preference summaries or classify guest feedback only if an approved provider and data-processing arrangement exist.
- AI-generated inferences must be labeled as suggestions, reviewed where necessary, and never silently written as verified guest preferences.
- AI must not decide legal basis, grant consent, reject rights requests, or override a guest's opt-out.
- Respect the AI governance controls in decision 0042 and security/privacy requirements in decision 0045.

## 15. Security, Access, and Audit

- Apply server-side authorization and least privilege to preference and consent records.
- Restrict access to sensitive preference categories and rights-request case details.
- Record creation, changes, viewing of restricted attributes, consent events, withdrawals, exports, and administrative overrides as appropriate.
- Avoid logging unnecessary raw personal data or full consent evidence in general application logs.
- Protect consent and suppression records against unauthorized modification.
- Require reason, actor, timestamp, and approval for exceptional changes or overrides.
- Provide a controlled audit trail for Legal, Privacy, and authorized internal audit functions.
- Follow security incident handling and retention rules from decisions 0045 and 0046.

## 16. Guest Portal Experience

Within the existing Guest Portal, provide an understandable privacy and preferences area where guests may, as authorized:
- Review and update ordinary service preferences.
- Review communication choices by purpose/channel.
- Grant or withdraw optional consents.
- View relevant privacy notices.
- Submit a personal-data rights request.
- Track the status of their request where appropriate.
- Ask for correction of a preference that requires staff review.

The interface must support Arabic and English, RTL/LTR, keyboard and screen-reader access, desktop/tablet/mobile browsers, and accessible explanations. It must not reveal internal security rules, another person's profile, or restricted operational data.

## 17. Reporting and Governance Metrics

Potential measures include:
- Preference completeness and freshness by category, without encouraging unnecessary collection.
- Consent grants and withdrawals by purpose/channel/notice version.
- Marketing suppression coverage and enforcement exceptions.
- Privacy-notice version distribution.
- Data-subject requests by type, status, age, and outcome.
- Requests requiring legal review or cross-system coordination.
- Unauthorized-access attempts and privacy incidents, reported through restricted security channels.
- Third-party sharing registers and review status.

Business Intelligence (0043) owns official KPI definitions. Reports must be aggregated and privacy-minimized; suppress small groups where re-identification is possible. Consent rate must not be used as a staff performance target that encourages coercive collection.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity, Profiles & Party Management (0079) and CRM for canonical profile and preference references.
- Guest Membership, Accounts & Self-Service Access (0080) for authenticated guest access.
- Guest Communication & Messaging (0078) and approved notification delivery for purpose/channel enforcement.
- Sales & Marketing (0025) for campaign suppression and marketing eligibility.
- Guest Portal (0053), Loyalty (0056), Surveys (0062), and Reviews (0061) where preferences are relevant.
- Guest Documents (0077) and central DMS for notices and rights-request evidence where appropriate.
- Information Security & Privacy (0045), Legal Affairs (0035), Internal Audit (0046), Integrations (0041), and BI (0043).

CRM remains the source of truth for guest profile preferences. This capability owns governed consent/permission evidence and the privacy-rights workflow. Communication channels enforce the current permitted state at send time. Source modules retain their own transactional data and retention obligations.

## 19. Explicit Exclusions

This decision does not authorize or establish:
- A separate native iOS or Android application.
- A new CRM, guest identity master, account provider, or marketing automation platform.
- Blanket consent for all processing or communication.
- Treating notice acknowledgement, booking acceptance, or portal registration as blanket marketing consent.
- Collecting optional or sensitive preferences by default.
- Automatic deletion of legally required reservations, folios, invoices, payments, contracts, audit records, or signed documents.
- Unapproved partner sharing, cross-border transfer, data enrichment, advertising, or external analytics.
- Automated legal decisions or AI-controlled consent/rights handling.
- A jurisdiction-specific legal interpretation or compliance certification.
- Database schema, migrations, implementation, production data access, provider selection, or deployment.

## 20. Open Decisions for Later Discovery

1. Applicable legal jurisdictions and the company's operating/legal entity structure.
2. Approved processing-purpose catalogue and legal basis for each purpose.
3. Preference taxonomy, sensitivity classifications, and pilot-required fields.
4. Consent purposes, channels, wording, notice versions, and evidence requirements.
5. Transactional, security, marketing, survey, and service-message classification rules.
6. Guest privacy contact, request verification, case ownership, and escalation.
7. Jurisdiction-specific rights, exemptions, response deadlines, and retention schedules.
8. Cross-system data inventory and processor/third-party register.
9. Cross-border data transfer and data residency requirements.
10. Guest self-service controls and staff-assisted correction workflow.
11. Suppression synchronization and enforcement/reconciliation requirements.
12. Approved AI/personalization use cases and impact assessment requirements.

## 21. Approval Boundary

This is an approved product-scope decision only. It does not authorize legal conclusions for any jurisdiction, database schema design, migrations, application implementation, production processing of additional sensitive data, external provider selection, third-party data sharing, cross-border transfers, production data access, or deployment. Those require separate technical, legal, privacy, and security review where applicable, followed by explicit approval.
