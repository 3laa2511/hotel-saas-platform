# 0079 — Guest Identity, Profiles & Party Management

- **Status:** Approved product decision
- **Decision area:** Guest identity, guest profiles, reservation parties, and relationship management
- **Scope:** Company-wide guest identity governance with property-level operational use
- **Product surface:** One responsive Web Application, including the existing Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Establish one reliable, privacy-aware guest identity and profile capability for the operating company. It must identify people consistently across enquiries, reservations, stays, services, billing interactions, loyalty, communications, and post-stay engagement while preserving the distinct roles people may hold in a particular transaction or stay.

The capability prevents duplicate or fragmented guest records, supports group and family travel, and controls what each person may see or do. It is not a general identity-provider replacement and does not make every person associated with a reservation an authorized user of every related record.

## 2. Core Identity Principles

- A person has one canonical guest profile within the company's approved identity scope, subject to identity confidence and privacy rules.
- A guest profile is distinct from a reservation, stay, account/login, loyalty membership, payer, invoice recipient, and communication conversation.
- A person may have different roles in different reservations or at different times.
- Relationships between people are contextual and must not be treated as proof of legal guardianship, ownership, or authority.
- The system must support guests who have no login account and guests whose identity is not yet fully verified.
- Do not force a profile merge when identity evidence is uncertain.
- Store only data required for a defined operational, contractual, legal, or guest-experience purpose.
- Identity matching, profile merging, access grants, and sensitive-data viewing must be controlled and auditable.

## 3. Canonical Guest Profile

Maintain a canonical guest profile with configurable fields and clear provenance. Depending on approved business and legal needs, fields may include:

- Internal immutable guest identifier.
- Display name and structured name components where needed.
- Preferred language and communication preferences.
- Contact methods such as email address and telephone number, with verification status and timestamps.
- Country or locale where operationally necessary.
- Guest-entered preferences, such as room or service preferences, with source and last-confirmed date.
- Accessibility or assistance preferences only to the minimum extent required and with restricted visibility.
- VIP or service-recognition indicators with authorized source, owner, and audit.
- Profile status, duplicate-review status, and identity-confidence level.
- Created/updated timestamps and record provenance.

Additional identity attributes required by local law or a property's operating process must be separately justified, classified, access-controlled, and retained according to approved policy. No jurisdiction-specific mandatory field is assumed by this decision.

Do not collect or retain passport, national ID, visa, payment-card, biometric, or detailed medical data in the general guest profile by default. If an approved legal or operational workflow requires such data, it must be handled by a separately reviewed restricted process with explicit purpose, access, retention, and security controls.

## 4. Guest Roles and Reservation Party Model

A reservation or stay may involve multiple people and organizations. Model their roles explicitly rather than assuming one "guest" field represents everyone.

Potential contextual roles include:

- **Lead guest / primary contact:** person coordinating the reservation.
- **Reservation holder / booker:** person who made or is contractually responsible for the booking.
- **Registered guest / occupant:** person expected or recorded to stay.
- **Accompanying guest:** another person associated with the same stay.
- **Child / minor:** a guest requiring applicable age-related and guardian procedures.
- **Authorized representative:** person permitted to act for another guest within a defined scope.
- **Payer:** person or organization making a payment.
- **Invoice recipient:** person or organization named on an invoice, subject to Finance and legal rules.
- **Corporate or group coordinator:** authorized contact acting for a group or company.
- **Emergency contact:** person to contact under an approved procedure; this does not grant general access to reservation data.

Roles are contextual, effective-dated where necessary, and may overlap. A payer is not automatically an occupant; an occupant is not automatically the reservation holder; and a lead guest is not automatically authorized to view every other party member's private data.

## 5. Group, Family, and Shared-Stay Relationships

- Support multiple guest profiles associated with an individual, linked, group, or corporate reservation.
- Support rooming lists and participant associations without treating an imported rooming-list row as a verified identity or confirmed reservation.
- Support family/group relationships only where relevant to an approved workflow.
- Record relationship type, source, verification status where applicable, and effective dates.
- Do not infer legal parentage, guardianship, marital status, or authority from a shared surname, address, room, or booking.
- For minors, apply property and jurisdiction-approved procedures for guardian/representative authorization and visibility.
- Allow a group coordinator to access only the group information and actions explicitly granted to that person.
- Keep private messages, documents, billing details, accessibility information, and personal contact details scoped to the relevant individual unless a valid authorization permits sharing.

## 6. Guest Account and Authentication Separation

The guest profile is not the guest's login account.

- A guest may have a profile without ever creating an account.
- A guest may access the Guest Portal through an approved authenticated account or secure verification flow.
- Account credentials, authentication factors, sessions, and recovery mechanisms belong to the platform's identity and access-management layer, not the CRM profile.
- Linking an account to a guest profile requires a controlled verification process and an auditable event.
- A shared email address or telephone number does not prove that two people are the same person or that one may access the other's stay.
- Account recovery must not reveal whether another person has a profile or reservation.
- Revoking an account or session must not delete the guest profile or historical reservations.

## 7. Identity Verification and Confidence

Support distinct verification levels rather than a single unqualified "verified" flag.

Possible states include:

- Unverified / guest-entered.
- Contact method verified.
- Reservation access verified.
- Staff-reviewed identity match.
- Verified through an approved legal/operational process.
- Verification expired or requires re-check.

The meaning, evidence, and permitted use of each level must be defined by the relevant workflow and jurisdiction. Contact verification is not proof of legal identity. Reservation access verification is not automatically sufficient for regulated identity checks, e-signature, or high-risk account recovery.

Store verification method, outcome, timestamp, responsible actor or provider reference, and expiry/review status where appropriate. Avoid storing copies of identity documents in the general guest profile.

## 8. Duplicate Detection, Matching, and Profile Merge

Support controlled duplicate detection and resolution using appropriately protected matching signals, which may include verified contact points, name similarity, reservation references, and other approved attributes.

- Matching signals are evidence for review, not proof by themselves.
- Shared family contact details, common names, transliteration, spelling variations, and reused corporate contacts can create false matches.
- Provide candidate matches with confidence and explainable reasons to authorized reviewers.
- Automatic linking may be permitted only for narrowly defined, low-risk, high-confidence cases approved in a later policy.
- Merging profiles requires authorized review, a reason, and an auditable record of source and surviving profile identifiers.
- Preserve source values, provenance, and history; do not silently discard conflicting information.
- Support correction or reversal of an erroneous merge through a controlled process that restores relationships and audit history.
- Reservations, folios, payments, documents, loyalty transactions, and messages must retain stable references and traceability through a merge.
- A merge must never transfer account access, payer authority, consent, legal identity verification, or document-signing authority without separate validation.

## 9. Contact Points and Communication Preferences

- Store multiple contact points per guest where needed, with type, normalized value, purpose, verification state, preferred status, and effective dates.
- Allow a guest to specify a preferred language and permitted communication channels/purposes.
- Distinguish service/transactional communication from marketing.
- Consent and opt-out records must include purpose, channel, source, timestamp, notice/version where relevant, and withdrawal history.
- Do not infer marketing consent from a reservation, stay, loyalty membership, or guest-initiated service message.
- CRM is the authoritative owner of guest relationship preferences; communication delivery is performed by the approved messaging/notification capabilities.
- Do not expose a contact point to another guest merely because they share a reservation or room.

## 10. Guest Preferences and Service Context

Support configurable preferences that improve service without creating unnecessary or sensitive profiling, such as:

- Preferred language and name/display preference.
- Room or accommodation preferences.
- Bedding, floor, view, or location requests where available.
- Communication preferences and contact timing.
- Dietary or service preferences only where required and appropriately protected.
- Accessibility and assistance requests with restricted access and minimal detail.
- Loyalty recognition and eligible benefit references.

Preferences are requests or recorded facts, not guaranteed service commitments. Availability, safety, legal requirements, and operational capability remain authoritative. Preferences should carry source, last-confirmed date, confidence, and expiry/review rules where appropriate. A preference must not silently override a confirmed reservation, rate, safety rule, or property policy.

## 11. Guest History and Relationship Timeline

Provide authorized staff with a consolidated, permission-aware view of relevant guest history, including references to:

- Reservations and stays.
- Guest service requests and fulfilment outcomes.
- Complaints and service recovery.
- Communication conversations.
- Surveys and feedback.
- Loyalty membership and points activity.
- Documents and acknowledgements.
- Billing or payment references only to the extent the role is authorized to view them.
- Accessibility or special-assistance records only for staff with a legitimate operational need.

The timeline is a composed view of source records, not a duplicate transaction store. It must respect source-module permissions, privacy classification, retention, and purpose. Do not expose restricted records simply because a user can open the guest profile.

## 12. Guest Portal Access and Party-Level Authorization

- Each guest may access only their own profile data and the reservation/stay information explicitly authorized for them.
- Lead-guest or group-coordinator access must be explicitly scoped and revocable.
- A guest's ability to see shared booking details does not automatically grant access to another person's documents, private messages, payment instruments, or personal information.
- Third-party payers receive only the billing scope approved by the payer authorization workflow and Finance policy.
- Legal guardians or representatives require an approved verification and authorization process.
- Access grants must specify subject, resource, permitted actions, scope, validity period, and revocation conditions.
- Guest-facing actions must be checked server-side on every request; hiding a button in the interface is not authorization.
- Maintain audit evidence for granting, changing, using, and revoking delegated access.

## 13. Privacy, Security, and Data Governance

- Classify profile attributes by sensitivity and purpose.
- Apply least privilege, property/company scope, purpose limitation, and field-level restrictions where needed.
- Encrypt sensitive data in transit and at rest under the approved security architecture.
- Avoid logging raw identity documents, full contact details, credentials, or sensitive free-text content.
- Apply approved retention, correction, deletion, legal-hold, and data-subject request policies across linked systems.
- Preserve legally required business records where deletion is restricted, while limiting unnecessary profile use.
- Record access to restricted guest attributes and privileged profile operations.
- Do not use guest profiles for covert surveillance, discriminatory scoring, or unrelated automated decisions.
- Data residency, cross-border transfer, lawful basis, and jurisdiction-specific obligations remain subject to legal and privacy review.

## 14. Roles and Operational Responsibilities

- **CRM / Guest Identity:** authoritative guest profile, relationship history, preferences, duplicate review, and profile governance.
- **Reservations & Front Office:** reservation, stay, room assignment, and reservation-party roles for each booking.
- **Guest Portal:** guest-facing access and display, enforcing the permissions and identity verification provided by the authoritative services.
- **Finance:** payer, invoice recipient, folio, payment, and financial authority within financial workflows.
- **Loyalty:** membership and points ledger linked to the guest profile, without becoming the identity master.
- **Guest Communication:** conversations and channel delivery, respecting CRM preferences and access grants.
- **Legal / Privacy / Security:** policy for sensitive attributes, identity verification, retention, and delegated access.
- **Property staff:** maintain operationally necessary guest information within their permissions and correct inaccuracies through controlled workflows.

## 15. Integrations and Source-of-Truth Boundaries

Expected integrations include:

- CRM and Guest Relations.
- Reservations & Front Office and Group & Corporate Booking.
- Guest Portal, check-in, checkout, and guest experience.
- Guest Billing & Payment Experience and Finance.
- Loyalty & Guest Rewards.
- Guest Communication & Messaging.
- Guest Accessibility & Special Assistance and Guest Medical & Wellness, with restricted data sharing.
- Guest Digital Documents & E-Signature and central DMS.
- Surveys, complaints, reviews, and BI.

Stable guest identifiers should be used across modules. Each domain owns its own transactional records and status. Identity corrections and profile merges must propagate safely through references without rewriting historical business events.

## 16. Reporting and Data Quality

Provide permission-aware measures such as:

- Profiles by status and verification level.
- Duplicate candidates, confirmed duplicates, merge/reversal counts.
- Missing or stale contact details.
- Contact verification coverage.
- Preference completeness where genuinely needed.
- Guest profile corrections and access requests.
- Delegated access grants, expiries, and revocations.
- Data quality issues by property and source.

Reports must not expose personal data unnecessarily. Business Intelligence owns official KPI definitions and aggregation policy. Do not treat a high profile-completion rate as a goal if it encourages collection of unnecessary personal data.

## 17. Explicit Exclusions

This decision does not authorize or establish:

- A separate native iOS or Android application.
- A new authentication provider or replacement for platform IAM.
- A duplicate CRM, reservation database, folio, payment ledger, or loyalty ledger.
- Automatic merging based only on matching names, shared phone numbers, or shared email addresses.
- Automatic legal identity verification or jurisdiction-specific document collection.
- Default storage of passport/ID images, biometric templates, payment-card data, or detailed medical records in the general profile.
- Unrestricted sharing among family members, group participants, bookers, payers, and occupants.
- External identity, data enrichment, marketing, or verification providers.
- Database schema, migrations, implementation, production data access, or deployment.

## 18. Open Decisions for Later Discovery

1. Exact profile fields required for the pilot property and each accommodation type.
2. Guest identifier and account-linking strategy, including secure access and recovery.
3. Guest party/role catalogue and rules for minors, guardians, corporate coordinators, and representatives.
4. Identity verification levels and the legal/operational processes that require each level.
5. Duplicate matching signals, confidence thresholds, reviewer roles, merge reversal, and audit requirements.
6. CRM ownership boundaries and synchronization contracts with Reservations and other modules.
7. Consent and preference taxonomy, notices, purposes, and retention.
8. Field-level access classification for contact, accessibility, dietary, and other sensitive preferences.
9. Data retention, correction, deletion, legal hold, and cross-border handling by jurisdiction.
10. Pilot guest portal authorization model for shared reservations, third-party payers, and group stays.

## 19. Approval Boundary

This is an approved product-scope decision only. It does not authorize database schema design, migrations, application implementation, production data access, identity-provider selection, external verification services, external data sharing, or deployment. Those require separate discovery, security/legal review where applicable, and explicit approval.
