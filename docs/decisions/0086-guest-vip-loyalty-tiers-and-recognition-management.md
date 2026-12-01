# 0086 — Guest VIP, Loyalty Tiers & Recognition Management

- **Status:** Approved product decision
- **Decision area:** Guest recognition, VIP classification, loyalty tiers, and associated service privileges
- **Scope:** Company-wide recognition governance with property-level execution
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the company recognizes guests through loyalty tiers, VIP classifications, relationship-based recognition, and service arrangements associated with those classifications.

The system must distinguish two related but different concepts:

- **Loyalty tier:** a commercial membership status determined by the approved loyalty programme's qualification rules, such as eligible activity, qualifying stays, or other explicitly configured criteria.
- **VIP / operational recognition:** a service and relationship classification assigned through authorized company or property governance, such as an important corporate guest, executive, returning guest, special occasion, or management-designated relationship.

A guest may hold a loyalty tier without VIP status, VIP recognition without a loyalty membership, both, or neither.

This module coordinates recognition and related service privileges. It does not own guest identity, loyalty points, corporate contracts, rates, reservations, or operational service execution.

## 2. Product and Organizational Model

- Recognition programmes operate within the company's own portfolio and approved brands/properties.
- Head Office defines group-wide recognition principles, tier governance, VIP categories, privacy rules, and reporting standards.
- Properties may apply authorized local recognition categories and service practices within central policy.
- Recognition can be company-wide, brand-specific, property-specific, or limited to an approved guest relationship or campaign.
- Support hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses.
- No public marketplace or unrelated hotel membership network is assumed.
- All guest-facing views and staff operations remain within the existing responsive Web Application and Guest Portal.

## 3. Recognition Model and Separation of Concepts

Maintain separate records and lifecycles for:

1. **Guest identity:** canonical person/profile from Guest Identity & Profiles (0079).
2. **Guest account:** authentication and access from Guest Membership & Self-Service Access (0080).
3. **Loyalty membership:** programme membership from Loyalty & Guest Rewards (0056).
4. **Loyalty tier:** qualification status and tier history under the loyalty programme's rules.
5. **VIP classification:** operational or relationship recognition assigned under this decision.
6. **Corporate benefits:** contract- or account-based entitlements governed by decision 0085.
7. **Service entitlements:** benefits delivered by the relevant source service modules.

Do not infer a VIP classification solely from loyalty points, spending, room rate, corporate payer status, or an employee's personal judgment without an authorized policy basis.

Do not treat VIP recognition as a financial balance, stored value, or automatic discount.

## 4. Loyalty Tier Governance

Loyalty & Guest Rewards (0056) remains the authoritative owner of:
- Loyalty membership and account status.
- Points earning, redemption, expiry, and ledger.
- Tier qualification rules and evaluation.
- Tier progression and downgrade where configured.
- Loyalty benefits and tier-specific programme entitlements.

This module may display and coordinate tier-based recognition, but it must not create a second loyalty tier engine or independently calculate points.

Tier definitions may be configured by the loyalty programme and referenced here for service coordination. Potential attributes include:
- Tier identifier, name, and description.
- Programme and brand scope.
- Effective dates and version.
- Qualification criteria reference.
- Benefits catalogue references.
- Recognition wording and display policy.
- Upgrade/downgrade communication rules.

No tier names, number of levels, thresholds, spend requirements, qualifying nights, or review period are selected by this decision.

## 5. VIP and Operational Recognition Categories

Support configurable VIP/recognition categories, for example:
- Company or group VIP.
- Property VIP.
- Corporate executive or designated representative.
- Important partner or official guest.
- Returning or long-standing guest.
- Special-occasion recognition.
- Service-recovery recognition.
- Management-designated guest.
- Other approved relationship categories.

These are examples, not mandatory labels or a fixed ranking.

Each category should define:
- Stable identifier and internal description.
- Guest-facing label, if any.
- Scope: company, brand, property, or department.
- Eligibility rationale and permitted assignment authorities.
- Effective dates and review/expiry requirements.
- Associated service-recognition profile.
- Confidentiality and visibility level.
- Required approval and audit evidence.
- Whether the category can coexist with other classifications.

Avoid stigmatizing or discriminatory labels. Internal classifications must be factual, purpose-limited, and governed.

## 6. VIP Assignment, Approval, and Review

VIP classification may be assigned through:
- Authorized central management.
- Authorized property General Manager or delegated role.
- Approved corporate relationship or executive office workflow.
- A documented special-occasion or service-recovery process.
- Another explicitly approved policy.

The assignment must record:
- Guest profile reference.
- Recognition category and scope.
- Reason code and concise supporting rationale.
- Requester and approving authority.
- Start and end dates or next review date.
- Source relationship or event reference where relevant.
- Applicable recognition policy version.
- Any permitted service profile.
- Assignment, renewal, downgrade, suspension, and revocation history.

Controls:
- Self-assignment is prohibited.
- Self-approval is prohibited by default.
- High-privilege or portfolio-wide classifications may require additional approval.
- Temporary recognition should expire or be reviewed rather than becoming permanent by accident.
- Revocation or downgrade must preserve history and must not rewrite past stays.
- A guest must not be penalized or treated unfairly because a classification expires.
- Emergency recognition may use a separately approved, auditable exception process.

No approval thresholds or named approving job titles are assumed.

## 7. Eligibility and Evidence

Possible evidence for VIP recognition may include:
- Approved corporate or partner relationship.
- Executive or official guest designation.
- Documented guest relationship history.
- Authorized management nomination.
- Special event or occasion.
- A documented service-recovery decision.
- Other approved, purpose-limited evidence.

Evidence must be proportionate to the decision. Do not collect sensitive personal information merely to justify a recognition label.

A guest's spending, nationality, religion, health status, political views, or other sensitive personal attributes must not be used as an unapproved recognition criterion. Any legally sensitive or protected criterion requires explicit legal and policy review and must not be inferred by the system.

## 8. Recognition Benefits and Service Profiles

A recognition profile may reference approved benefits such as:
- Welcome amenities or personalized greeting.
- Designated arrival or departure coordination.
- Priority handling where operationally available.
- Room preference consideration.
- Authorized upgrade eligibility.
- Dining, recreation, spa, or transportation arrangements.
- Dedicated contact or escalation route.
- Special occasion preparation.
- Approved communication or service preferences.

Each benefit must reference its authoritative definition and fulfilment owner.

- Corporate contract privileges remain governed by decision 0085.
- Loyalty tier benefits remain governed by 0056.
- Room upgrade and upsell rules remain governed by 0075.
- Reservations owns room inventory, rates references, room assignment, and stay state.
- Housekeeping owns room readiness and preparation.
- F&B, Recreation, Transportation, Events, and other service modules own their execution.
- Finance owns any monetary adjustment or financial treatment.

VIP status does not guarantee an upgrade, availability, waived charge, or service outside approved policy. Benefits that depend on capacity must be described as subject to availability.

## 9. Recognition Across the Guest Journey

Recognition may be surfaced to authorized staff at relevant operational moments:
- Reservation creation and pre-arrival review.
- Arrival planning and check-in.
- In-stay service coordination.
- Dining, recreation, events, and transportation requests.
- Guest complaint or service-recovery handling.
- Departure and post-stay relationship follow-up.

The staff interface should show only the information necessary to deliver the approved service. A visible VIP indicator must not reveal confidential nomination details, private relationship notes, or sensitive evidence.

Recognition must not bypass normal identity verification, reservation authorization, payment controls, safety requirements, or service capacity.

## 10. Guest-Facing Transparency and Preferences

Within the Guest Portal, guests may see:
- Their loyalty tier and public tier benefits where the loyalty programme permits.
- Relevant recognition benefits or service entitlements.
- Applicable terms, conditions, and availability limitations.
- A route to ask about a missing or incorrectly applied benefit.

Operational VIP classifications may remain internal where they are not intended as a public membership status. Do not expose confidential internal labels or management notes by default.

Guest communication must follow the guest's communication preferences and consent. A recognition classification does not create marketing consent or authorize unsolicited promotional messages.

## 11. Privacy, Confidentiality, and Access

- VIP classification and relationship notes are personal data and must be access-controlled.
- Apply least privilege by company, property, department, and operational need.
- Restrict access to nomination rationale, executive relationship information, and sensitive notes.
- Do not disclose a guest's VIP status to another guest or an employer without an authorized basis.
- Do not create broad staff-wide lists of high-profile guests.
- Avoid exposing VIP status in public-facing screens, printed documents, or notifications where unnecessary.
- Maintain access and change audit trails for sensitive classifications.
- Apply Guest Preferences, Privacy & Consent (0081), Information Security & Privacy (0045), Legal (0035), and DMS controls.
- Define retention and deletion rules for nominations and supporting evidence.
- Avoid surveillance, profiling beyond approved purpose, or sensitive-attribute inference.

## 12. Conflicts, Overrides, and Exceptions

Handle cases such as:
- Loyalty tier changes during a confirmed stay.
- VIP status expires while a guest is in-house.
- A corporate benefit conflicts with a loyalty benefit.
- A service benefit is unavailable at the selected property.
- Multiple recognition categories apply.
- A guest disputes a classification or benefit.
- A VIP request conflicts with safety, accessibility, legal, or operational requirements.
- A manual override is requested outside normal policy.

Resolution principles:
- Respect confirmed reservation and contract terms.
- Do not retroactively remove a confirmed benefit without authorized review.
- Use the owning module's rules to resolve pricing, inventory, and fulfilment conflicts.
- Record the decision, reason, actor, and approval.
- Offer a reasonable alternative where authorized.
- Route service failures to CRM/Guest Complaint workflows and financial remedies to Finance.
- Never allow VIP status to bypass security or safety controls.

## 13. Reporting and Performance

Potential reports include:
- Loyalty tier distribution and movement, sourced from Loyalty.
- VIP classifications by category, property, and active period.
- Assignments, renewals, expirations, and revocations.
- Benefit eligibility, requests, and fulfilment.
- Recognition-related service exceptions.
- Guest satisfaction and repeat-stay trends where lawful and methodologically valid.
- Service cost or financial impact only where Finance-approved data exists.
- Policy compliance and manual override activity.

Distinguish loyalty tier status from VIP classification, and entitlement from actual fulfilment. BI (0043) owns official KPI definitions. Do not claim that VIP status caused increased revenue or retention without an approved measurement methodology.

## 14. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079) for canonical guest identity.
- Guest Accounts (0080) for authenticated guest access.
- Loyalty & Guest Rewards (0056) for membership, points, tier qualification, and loyalty entitlements.
- Corporate Benefits & Privileges (0085) for contract-based benefits.
- Reservations & Front Office (0022) for reservation and stay context.
- Guest Room Upgrade & Upselling (0075) for upgrade offers and acceptance.
- Guest Portal (0053), Guest Experience (0066), Guest Messaging (0078), and Preferences/Consent (0081) for guest-facing information and communication.
- Housekeeping, F&B, Recreation, Events, Transportation, and other service modules for fulfilment.
- Finance (0023) for financial adjustments and accounting.
- CRM (0020), Guest Complaint (0063), Risk (0034), Legal (0035), Security & Privacy (0045), and BI (0043) for oversight and reporting.

This module owns VIP classification records, approval/review history, recognition policy references, and coordination of operational recognition. Loyalty remains authoritative for loyalty tiers and points.

## 15. Explicit Exclusions

This decision does not authorize or establish:
- A new loyalty points ledger or independent tier-qualification engine.
- Automatic VIP assignment based only on spending or a single metric.
- Guaranteed upgrades, discounts, complimentary services, or priority irrespective of availability.
- Employer or partner access to private guest profile or stay details.
- Sensitive-attribute profiling or discriminatory classification.
- Public disclosure of internal VIP labels or nomination rationale.
- A public membership marketplace or unrelated hotel network.
- A new native iOS or Android application.
- A specific loyalty, CRM, identity, or communication provider.
- Database schema, migrations, application implementation, production data access, external provider configuration, or deployment.

## 16. Open Decisions for Later Discovery

1. Whether loyalty tiers are global, brand-specific, or property-specific.
2. Tier names, number of levels, qualification and downgrade rules, and review periods.
3. Which loyalty-tier data is displayed to operational staff and guests.
4. VIP categories and whether a standard company-wide taxonomy is required.
5. Authorized nominators and approvers by classification and scope.
6. Evidence and reason-code requirements.
7. Expiry, renewal, review, and emergency override policy.
8. Recognition benefits by property type and operational capability.
9. Conflict resolution among VIP, loyalty, corporate, package, and voucher benefits.
10. Visibility and confidentiality levels for staff and guest interfaces.
11. Guest correction or dispute process for profile-linked classifications.
12. Privacy retention, access review, and reporting suppression rules.
13. Pilot scope and measures of service quality and programme effectiveness.

## 17. Approval Boundary

This is an approved product-scope decision only. It does not authorize a loyalty programme launch or modification, VIP policy publication, commercial commitments, complimentary-service budgets, rate or reservation changes, provider selection, database schema design, migrations, application implementation, production data access, external integrations, or deployment. Those require separate commercial, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.
