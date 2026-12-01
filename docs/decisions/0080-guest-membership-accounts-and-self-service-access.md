# 0080 — Guest Membership, Accounts & Self-Service Access

- **Status:** Approved product decision
- **Decision area:** Guest account lifecycle, authentication experience, and self-service access
- **Scope:** Company-wide guest access policy with property-aware guest experiences
- **Product surface:** Existing responsive Guest Portal within the single Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how guests create, activate, access, secure, recover, and close accounts used to enter the company's Guest Portal and authorized self-service features.

This capability separates three concepts:
- **Guest profile:** the canonical person record governed by Guest Identity, Profiles & Party Management (0079).
- **Guest account:** the authentication identity used to sign in.
- **Access authorization:** the specific reservations, stays, documents, billing views, and actions the signed-in person is permitted to access.

Creating an account does not create a reservation, prove legal identity, establish payer authority, or grant access to another person's data.

## 2. Product and Organizational Model

- Guest accounts are for guests of the operating company's own properties, not a public consumer social network or unrelated-hotel marketplace.
- The account experience is provided through the existing Guest Portal and the same responsive Web Application.
- Head Office governs account security, verification standards, recovery policies, and portfolio-wide access controls.
- Property teams may assist guests with approved account-access issues but cannot bypass verification or grant unrestricted access.
- The account service must remain independent of property-specific reservation and service workflows so a guest can use one account across the company's properties where authorized.

## 3. Account Lifecycle

Support a controlled account lifecycle, with exact states and transition rules finalized in detailed design. Candidate states include:

- Invitation pending.
- Registration pending verification.
- Active.
- Temporarily locked.
- Recovery in progress.
- Suspended for security or policy reasons.
- Closure requested.
- Closed/deactivated.

Account state is distinct from guest-profile state, reservation state, loyalty membership state, and employment/staff account state.

- A guest may have a guest profile without an account.
- A guest may be invited to create an account through an approved reservation or guest-service journey.
- Account activation requires the approved verification process.
- Account suspension or closure revokes account access but does not delete reservations, folios, invoices, documents, or the underlying guest profile.
- Reopening an account requires an approved recovery or reactivation process and must not restore expired delegated access automatically.

## 4. Registration and Account Linking

- Support guest self-registration through the Guest Portal where enabled.
- Support invitation or account activation initiated from an authorized reservation/stay workflow.
- Collect only the minimum registration data required by the selected authentication method.
- Link an account to a canonical guest profile only after the approved identity/account-linking checks in decision 0079.
- A verified email address or phone number proves control of that contact method, not by itself the legal identity of the person or ownership of a reservation.
- Shared family or corporate contact details must not automatically link multiple people to one account.
- If identity matching is ambiguous, require a controlled review rather than silently linking or merging profiles.
- Existing guests must be able to complete a reservation without being forced to create an account unless a separately approved legal or operational rule requires it.
- Registration must not expose whether another person already has an account or reservation.

## 5. Authentication Methods and Provider Boundary

The platform must support a secure, replaceable authentication architecture. Possible methods for later evaluation include:

- Email-based verification or one-time codes.
- Phone-based one-time codes.
- Password-based authentication with appropriate protections.
- Approved passkey or federated identity options if justified.

No specific authentication provider, SMS/email provider, social login, or identity vendor is selected by this decision.

The chosen method must be evaluated for:
- Account recovery and contact-method changes.
- Phishing and account-takeover resistance.
- Rate limiting, abuse prevention, and credential stuffing protection.
- Session security and revocation.
- Accessibility and usability for guests with different devices and abilities.
- Delivery reliability and operational cost for one-time codes.
- Privacy, legal basis, data residency, and provider security.

Do not store plaintext passwords, one-time codes, recovery secrets, or provider credentials in ordinary application records or logs.

## 6. Sign-in, Sign-out, and Session Management

- Provide a clear sign-in and sign-out experience.
- Use secure session handling with appropriate expiration, renewal, and revocation controls.
- Protect session cookies and tokens using the approved architecture and browser security practices.
- Rotate or renew session credentials safely; prevent session fixation and reuse after logout or revocation.
- Provide a view of active sessions/devices where supported and proportionate.
- Allow the guest to revoke an individual session or all other sessions.
- Revoke sessions after account suspension, confirmed compromise, or account closure.
- Avoid revealing sensitive information in session/device labels.
- Shared-device and public-computer use must be considered, including clear logout behavior and protection against cached private guest data.
- Session duration and inactivity timeout remain policy decisions; do not hard-code unapproved durations.

## 7. Account Recovery and Contact Changes

- Provide a recovery journey that does not reveal whether an account or reservation exists.
- Require verification through approved recovery factors before resetting credentials or changing authentication methods.
- Higher-risk changes—such as replacing the primary email/phone, recovering a locked account, or changing passkeys—may require additional verification or manual review.
- Notify the guest through previously verified channels when security-sensitive account changes occur, where lawful and technically available.
- Provide a controlled process for lost access to the original contact method.
- Staff assistance must not bypass required verification or disclose credentials, one-time codes, or recovery secrets.
- Account recovery does not itself authorize access to another guest's reservation, documents, payment information, or profile.

## 8. Authorization and Guest Self-Service Scope

Authentication confirms which account is signed in; authorization determines what that account may do.

- Enforce authorization server-side for every page, API, download, and action.
- Resolve access to a reservation or stay through explicit, verified relationships and grants defined by decision 0079.
- Support only the permitted actions for the relevant guest role and workflow.
- Distinguish lead guest, booker, occupant, accompanying guest, group coordinator, payer, invoice recipient, guardian, and authorized representative.
- A signed-in account must not automatically see every reservation associated with a matching name, phone number, email address, or household.
- Delegated access must be scoped by resource, actions, validity period, and revocation conditions.
- Guest access to documents, private messages, billing, and personal information must be independently authorized.
- A guest may submit a request for a reservation change, cancellation, or service; the owning module must validate and execute the action under its own policy.
- Self-service access must not bypass staff approvals, legal identity checks, payment verification, or property operating rules.

## 9. Shared Reservations, Families, and Group Access

- Support multiple guest accounts linked to the same reservation only through explicit participant and access rules.
- The lead guest may be granted defined coordination privileges, but does not automatically receive access to all private data belonging to other participants.
- A group coordinator's access must be limited to the group information and actions explicitly authorized.
- Minors must not be assumed to have independent account rights; guardian/representative workflows require separate policy and verification.
- Delegated access must be revocable and must expire when its purpose or authorized period ends.
- Removing one participant's access must not delete or alter the underlying reservation or other participants' access.
- Account sharing between family members is not a substitute for individual authorization.

## 10. Account Security and Abuse Prevention

Implement security controls appropriate to the selected authentication method, including:

- Rate limiting and abuse detection for registration, sign-in, verification, and recovery.
- Protection against credential stuffing, enumeration, brute force, automated registration, and one-time-code abuse.
- Risk-based step-up verification for sensitive account changes or access.
- Secure notification of suspicious activity where supported.
- Session revocation and account suspension workflows.
- Security event logging without storing passwords, one-time codes, tokens, or unnecessary personal data.
- Safe handling of account compromise reports and support escalation.
- Monitoring and incident response under Information Security & Privacy Management (0045) and IT & Communications Management.

Do not rely on IP address, device fingerprinting, or geolocation as sole proof of identity. Any risk signals must be proportionate, privacy-reviewed, and explainable to authorized operators.

## 11. Guest Profile Linking, Duplicate Accounts, and Unlinking

- One guest profile may be linked to an approved account according to the identity model; any support for multiple accounts per person must be explicitly governed.
- Do not create duplicate guest profiles simply because a guest uses a different sign-in method.
- Account linking must preserve the canonical guest identifier and audit the linking evidence.
- Unlinking or changing the linked profile requires verification and a controlled process.
- Suspected account/profile mismatches must trigger restricted access or review rather than exposing the wrong person's records.
- Account linking and unlinking must not merge guest profiles or transfer loyalty points, payment authority, document-signing authority, or legal identity verification automatically.
- Profile merge rules remain owned by decision 0079.

## 12. Notifications and Security Communications

- Provide in-portal notices for account status and security events.
- Security notifications may include successful registration, new sign-in where supported, recovery initiation/completion, contact-method changes, session revocation, and account closure.
- Email or SMS delivery requires an approved provider and communication policy; no provider is selected here.
- Security messages must avoid including passwords, one-time codes in logs, full payment details, or unnecessary reservation information.
- Delivery, provider acceptance, and actual guest awareness must be treated as distinct states.
- Marketing consent is not required to send necessary account-security notices where a valid legal basis exists; legal/privacy review must confirm applicable requirements.

## 13. Account Closure, Deactivation, and Data Retention

- Allow guests to request account closure through a secure workflow.
- Verify the request and explain that closing the account is not the same as cancelling a reservation, deleting a guest profile, refunding a payment, or deleting legally retained business records.
- Revoke active sessions and future sign-in access when closure is completed.
- Preserve required reservations, folios, invoices, payments, signed documents, audit records, and other business evidence under approved retention and legal-hold rules.
- Remove or de-identify account-specific data only where permitted and coordinated with authoritative systems.
- Support account reactivation only through a controlled process; old sessions and expired delegated grants must not be restored.
- Handle deceased-person, legal representative, and disputed ownership requests under a separate approved process.

## 14. Support and Administrative Operations

- Provide a limited support workflow for account-access enquiries.
- Staff may view only the minimum account status and verification metadata needed to assist.
- Support staff must never see passwords, one-time codes, recovery secrets, or authentication tokens.
- Staff-assisted contact changes, account unlocks, suspensions, and recovery require documented reasons, appropriate authorization, and audit.
- Privileged support access must be time-limited and reviewed.
- Central oversight does not grant unrestricted access to guest profiles, reservations, documents, or financial data.
- Account support must not alter reservation, folio, loyalty, or legal records directly.

## 15. Accessibility, Localization, and Usability

- Support Arabic and English with RTL/LTR behavior across registration, sign-in, verification, recovery, account settings, and security notifications.
- Design for desktop, tablet, and mobile browsers in one responsive Web Application.
- Support keyboard navigation, screen readers, clear focus states, readable error messages, and accessible verification alternatives where feasible.
- Avoid authentication flows that rely exclusively on visual puzzles, color, or inaccessible interaction.
- Do not expose private guest data in browser page titles, notifications, or shared-device previews unnecessarily.
- Provide understandable explanations when access is denied without revealing another person's account or reservation existence.

## 16. Reporting and Audit

Provide operational and security reporting such as:
- Registration and activation rates.
- Account/profile linking outcomes and exceptions.
- Verification and recovery outcomes.
- Locked, suspended, and closed accounts.
- Session revocation and suspicious activity trends.
- Support-assisted account changes.
- Delegated-access grants, expiries, and revocations.

All reports must be permission-scoped and privacy-minimized. Record account lifecycle changes, authentication security events, session actions, recovery actions, profile links/unlinks, and administrative interventions. Do not log secrets or raw authentication factors.

Business Intelligence owns official KPI definitions. Information Security owns security monitoring and incident governance.

## 17. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity, Profiles & Party Management (0079) for canonical guest identity and profile linking.
- Guest Portal & Digital Concierge (0053) for guest-facing access and navigation.
- Reservations & Front Office and Group & Corporate Booking for reservation-party relationships.
- Guest Billing & Payment Experience for authorized payer access.
- Guest Digital Documents & E-Signature for document-specific identity and signing checks.
- Loyalty & Guest Rewards for membership linking.
- Guest Communication & Messaging for permitted notifications and conversations.
- Information Security & Privacy Management and platform IAM for security policies and authorization.
- Integrations & API Management for approved provider adapters.

The account service owns authentication-account lifecycle and sessions. CRM owns guest profiles. Each business module owns its transactions and authorization requirements. The account service must not become a second reservation, guest, payment, or loyalty database.

## 18. Explicit Exclusions

This decision does not authorize or establish:
- A separate iOS or Android application.
- A public social account or consumer marketplace.
- A specific identity provider, email/SMS provider, social login, or passkey vendor.
- Forced account creation for every reservation.
- Automatic account linking based only on shared contact details or matching names.
- Automatic access to every reservation associated with a guest's contact information.
- A new guest-profile master, reservation store, folio, payment ledger, or loyalty ledger.
- Legal identity verification or collection of identity-document images by default.
- Staff access to passwords, one-time codes, or recovery secrets.
- Database schema, migrations, application implementation, production identity-provider configuration, production data access, or deployment.

## 19. Open Decisions for Later Discovery

1. Whether the pilot supports optional guest accounts, invitation-only accounts, or both.
2. Initial authentication method(s) and provider evaluation criteria.
3. Account-to-profile linking and recovery verification policy.
4. Whether one canonical guest profile may be linked to more than one login account, and under what controls.
5. Session duration, inactivity timeout, device/session visibility, and revocation behavior.
6. Shared reservation, group coordinator, family, minor, and guardian access rules.
7. Step-up verification requirements for high-risk actions.
8. Security notification channels and approved provider.
9. Account closure, reactivation, retention, and legal representative procedures.
10. Support staff roles, audit requirements, and escalation paths.
11. Accessibility requirements for verification and recovery.
12. Jurisdiction-specific identity, privacy, and consumer protection requirements.

## 20. Approval Boundary

This is an approved product-scope decision only. It does not authorize database schema design, migrations, application implementation, identity-provider selection or configuration, external provider integration, production account creation, production data access, or deployment. Those require separate technical, security, privacy, and legal review where applicable, followed by explicit approval.
