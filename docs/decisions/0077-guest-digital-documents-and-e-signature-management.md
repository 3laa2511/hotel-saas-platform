# 0077 — Guest Digital Documents & E-Signature Management

- **Status:** Approved product decision
- **Decision area:** Guest-facing digital documents, forms, acknowledgements, and electronic signature coordination
- **Scope:** Company-wide governance with property-level execution
- **Product surface:** Existing responsive Guest Portal within the single Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a secure guest-facing experience for viewing, completing, acknowledging, signing where legally and operationally permitted, and retrieving documents associated with a reservation or stay. The module coordinates document requests and signature workflows while preserving the Central Document & Records Management system as the authoritative repository for managed records and Legal Affairs as the authority for approved templates, legal review, signature policy, and legal interpretation.

## 2. Operating model

- Head Office establishes document governance, approved templates, classification, retention requirements, and signature policies in coordination with Legal Affairs and Information Security & Privacy Management.
- Properties may select approved document templates and configure permitted operational workflows for their accommodation type and jurisdiction.
- Guests interact through the existing browser-based Guest Portal; staff use the same responsive Web Application.
- Documents may be requested before arrival, during the stay, at checkout, or after departure when an approved process requires it.
- The module supports guest-facing document workflows only; it does not replace the company's central DMS or become a general document-management platform.
- No separate iOS or Android application is introduced.

## 3. Document catalogue and classification

Support a governed catalogue of guest-facing document types, such as:

- Reservation confirmations and stay summaries.
- Registration forms and permitted guest information forms.
- Property policies and terms presented for acknowledgement.
- Consent and preference forms where a valid legal basis and process are established.
- Service-specific waivers or acknowledgements only after Legal approval.
- Event, recreation, transport, or other service documents where required.
- Checkout statements, receipts, invoices, and other issued financial documents as read-only references from their authoritative modules.
- Other property-specific documents approved by Legal and the relevant business owner.

Each document type must define its purpose, owner, applicable jurisdiction/property, template version, required fields, classification, whether acknowledgement or signature is required, permitted signing method, retention rule, and authoritative source.

Do not assume that every document needs a signature or that a signature is legally valid for every document type.

## 4. Template governance and versioning

- Legal Affairs and the responsible business owner approve templates before publication.
- Support Arabic and English versions with controlled translation and version linkage.
- Record template owner, approval status, effective date, expiry/supersession, jurisdiction, and applicable property types.
- Preserve the exact template and content version presented to each guest.
- A template update must not silently alter a document already issued, acknowledged, or signed.
- Retired templates remain available for historical verification but cannot be used for new requests unless explicitly reactivated through approval.
- Changes to legally significant wording require Legal review before publication.
- Property-specific variations must remain within approved central rules and be versioned.

## 5. Document request and workflow lifecycle

Support configurable lifecycle states such as:

- Draft.
- Pending internal approval.
- Approved for issue.
- Requested from guest.
- Available to guest.
- In progress.
- Submitted by guest.
- Awaiting verification.
- Acknowledged.
- Signed.
- Rejected or correction requested.
- Expired.
- Withdrawn or cancelled.
- Superseded.
- Archived.

A workflow may require staff preparation, guest completion, internal review, a second party's signature, or final issuance depending on document type.

- Assign an accountable internal owner and due date.
- Support reminders through approved channels only.
- Permit authorized correction requests without overwriting the submitted original.
- Record withdrawal or cancellation with actor, timestamp, and reason.
- Distinguish a document being viewed, downloaded, completed, acknowledged, signed, verified, and legally accepted; these are not interchangeable states.

## 6. Guest access and identity verification

- Provide document access through the existing authenticated Guest Portal or a secure reservation-linked verification process approved by Information Security & Privacy Management.
- Use scoped, expiring access links where permitted; protect against enumeration, replay, unauthorized forwarding, and brute-force attempts.
- Require stronger identity verification for higher-risk documents or signature actions according to Legal and Security policy.
- Record the verification method and outcome without storing unnecessary identity data.
- Do not expose another guest's documents merely because they share a reservation, room, group, or payer relationship.
- Group reservations must apply explicit participant-level access rules.
- Staff access is restricted by property, reservation, document classification, and operational need.

## 7. Form completion and data validation

- Support configurable fields such as text, date, selection, checkbox, and other approved input types.
- Define required/optional fields, validation rules, field instructions, and conditional sections.
- Prefill information only from authorized source records and show the guest what information is being reused.
- Allow the guest to review and correct permitted information before submission.
- Changes to authoritative guest or reservation records must be routed to their owning workflows rather than silently changing source data.
- Minimize sensitive personal information and avoid collecting identity documents or sensitive data unless separately approved as necessary and lawful.
- Preserve the submitted form snapshot and version for audit.

## 8. Acknowledgement and consent

- Support acknowledgement of approved policies, notices, instructions, and terms where the responsible owner and Legal have confirmed the required process.
- Present the complete applicable content and version before requesting acknowledgement.
- Require an affirmative guest action; viewing or downloading is not acknowledgement.
- Record the identity or verified session, document version, action, timestamp, language, and relevant evidence.
- Where consent is involved, identify the purpose, data categories, withdrawal mechanism, and consequences as approved by Legal and Privacy.
- Do not bundle unrelated consent purposes into one forced acknowledgement.
- Do not interpret acknowledgement as a waiver of statutory rights or as proof of legal consent unless the approved legal process supports that interpretation.

## 9. Electronic signature workflow

- Support signature workflows only for document types explicitly approved by Legal for electronic signing in the relevant jurisdiction.
- Signature methods may be evaluated separately, such as typed-name confirmation, drawn signature, verified one-time code, or a qualified/advanced signature service where required and available.
- No signing method is selected or deemed legally sufficient by this decision.
- Record signer identity verification, intent to sign, document version, signature method, timestamps, audit evidence, and final document integrity reference.
- Where multiple signatories are required, enforce the configured signing order and roles.
- Support witness or staff countersignature only where approved.
- Preserve the signed final document and its evidence package in the approved DMS.
- If a document requires wet-ink signing or another legally prescribed method, the system must direct staff and guest to that process rather than presenting an unsupported electronic alternative.
- Do not claim non-repudiation, legal enforceability, qualified signature status, or regulatory compliance without verified legal and provider evidence.

## 10. Corrections, refusal, withdrawal, and expiry

- A guest may decline or abandon a signature request; record the state without fabricating consent.
- If a guest identifies an error, route the correction to the authoritative owner.
- Do not edit a signed document in place; issue a corrected or replacement version with a clear relationship to the original.
- Preserve withdrawn, expired, rejected, and superseded documents according to approved retention policy.
- Withdrawal of consent, where applicable, must be handled through the approved privacy/legal process and must not erase evidence that must lawfully be retained.
- Provide staff with escalation paths for unsigned mandatory documents without automatically denying a guest service or stay unless a lawful, approved policy explicitly requires it.
- Any exception must be authorized, reasoned, and audited.

## 11. Issued financial and reservation documents

- Reservation confirmations and stay summaries must be sourced from Reservations & Front Office.
- Receipts, invoices, credit notes, and payment confirmations must be sourced from Finance or the authoritative payment workflow.
- The module may present and securely deliver these records but must not generate or modify their legal or accounting content.
- Distinguish a folio statement, pro forma document, payment receipt, tax invoice, and other document types.
- Preserve issuer, legal entity, document number, currency, issue date, and status as supplied by the source.
- Corrections, reissues, and cancellations remain with the issuing module and must preserve historical references.

## 12. Guest and staff notifications

- Show pending, completed, rejected, expired, and superseded document tasks in the Guest Portal.
- Provide authorized staff with queues for documents awaiting preparation, review, verification, signature, or follow-up.
- External email, SMS, WhatsApp, or other notifications require a separately approved provider, channel policy, guest preference/consent, and integration.
- Notification content must avoid exposing sensitive document details or personal information.
- Reminders must stop or update when the workflow state changes.
- Do not treat delivery or read receipts as proof of acknowledgement or signature.

## 13. Storage, integrity, and retention

- Store authoritative document files and signature evidence in the approved private DMS/object-storage architecture.
- Keep workflow metadata, source references, version identifiers, access policy, and integrity references linked to the DMS record.
- Support checksums or equivalent integrity evidence where appropriate.
- Use private access controls, encryption, malware scanning, backup, and restoration procedures defined by the DMS and Information Security policies.
- Apply document-specific retention schedules, legal holds, and secure disposal rules approved by Legal.
- Preserve historical versions and signature evidence for the required period.
- Do not store documents in public buckets or expose predictable permanent download URLs.
- Data residency and storage provider/region remain undecided pending the wider platform security and hosting review.

## 14. Accessibility and localization

- Support Arabic and English, including correct RTL/LTR form layout and signature presentation.
- Ensure readable document rendering and clear instructions on desktop, tablet, and mobile browsers.
- Support keyboard navigation, accessible labels, suitable contrast, and understandable validation errors.
- Preserve the language and version presented to the guest.
- Where bilingual copies are provided, identify which language version governs if the approved legal template specifies one.
- Do not imply that an automatically translated version is legally authoritative without approval.

## 15. Reporting and audit

Provide authorized operational reporting such as:

- Documents requested, completed, acknowledged, signed, rejected, expired, and overdue.
- Completion time by document type, property, and workflow stage.
- Requests awaiting guest action or internal verification.
- Signature completion and failure rates by approved method.
- Template usage and version distribution.
- Correction, withdrawal, and replacement activity.
- Access and download activity where legally appropriate.

Audit template publication, document issue, guest access, form submission, acknowledgement, signature initiation/completion, verification, correction, withdrawal, download, and archival events.

Reports must distinguish operational completion from legal validity. Official KPI definitions remain governed by Business Intelligence & Executive Reporting.

## 16. Privacy, security, and legal safeguards

- Enforce server-side authorization for every document, template, guest, reservation, signature, and evidence request.
- Apply data minimization, purpose limitation, privacy notices, consent rules, and retention controls.
- Do not collect or retain raw biometric identifiers or signature biometrics by default.
- Do not use a drawn signature image as the sole proof of identity or legal intent.
- Protect verification codes, tokens, and signing sessions; never expose secrets in logs or URLs.
- Record access and administrative actions in tamper-resistant audit trails.
- Restrict staff access to sensitive or legally privileged documents.
- Review cross-border transfer, electronic-signature validity, consumer protection, and sector-specific requirements with qualified Legal counsel before production use.
- Security and privacy controls follow Information Security & Privacy Management; legal policy and interpretation remain with Legal Affairs.

## 17. Integrations and source-of-truth boundaries

- **Central Document & Records Management (DMS):** authoritative file storage, versioning, classification, retention, and legal hold.
- **Legal Affairs & Contract Management:** approved legal templates, signature policy, jurisdictional review, and legal validity assessment.
- **Guest Portal & Digital Concierge:** secure guest access, document tasks, form completion, and signing interface.
- **Reservations & Front Office:** reservation, stay, guest relationship, and reservation confirmation source records.
- **CRM / Guest Relations:** guest identity, communication preferences, and related service cases.
- **Finance & Accounting / Guest Billing & Payment Experience:** authoritative invoices, receipts, credit notes, and payment confirmations.
- **Information Security & Privacy Management:** authentication, authorization, data protection, audit, and incident controls.
- **Integrations & API Management:** approved signature-provider interfaces, event delivery, idempotency, retries, and reconciliation.
- **Business Intelligence:** official KPI definitions and portfolio reporting.

## 18. Explicit exclusions

This module does not:

- Replace the central DMS or create an independent document repository.
- Decide legal enforceability of an electronic signature or select a signature provider.
- Claim that every document can be electronically signed.
- Replace statutory identity verification, immigration, registration, or other government-mandated processes.
- Collect identity-document images, biometric identifiers, or sensitive personal data by default.
- Generate or alter authoritative invoices, receipts, reservations, or financial records.
- Treat a view, download, checkbox, or notification read receipt as a signature or legally valid consent.
- Automatically deny accommodation or services because a document is incomplete without an approved lawful policy.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, vendor selection, external data sharing, or production data access.

## 19. Open decisions for later discovery

- Which guest document types are required for the pilot property and each accommodation type?
- Which documents require acknowledgement, signature, or no guest action?
- Which jurisdictional laws and legal requirements apply to each document type?
- Which identity verification and electronic-signature methods are legally sufficient?
- Is an external signature provider required, and what evidence/API capabilities must it provide?
- Which documents may be completed before arrival versus only at the property?
- What are the approved policies for minors, group participants, corporate payers, representatives, and multiple signatories?
- Which fields may be prefilled from guest/reservation records?
- What are the retention periods, legal-hold requirements, and deletion rules?
- Which languages are authoritative for each legal document?
- Which external notification channels are approved?
- What exception process applies when a guest cannot or refuses to sign?
- What audit evidence and reporting must be available to Legal and property management?

## 20. Approval boundary

This decision approves the product scope and intended behavior of Guest Digital Documents & E-Signature Management only. It does not approve implementation, schema design, migrations, production integrations, signature-provider selection, legal validity of any signature method, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
