# 0070 — Guest Room Key & Access Management

- **Status:** Approved product decision
- **Decision area:** Guest room access operations
- **Scope:** Company-wide governance with property-level execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Manage the operational lifecycle of guest room keys and electronic access credentials, including issuance, assignment, handover, replacement, revocation, and audit. Provide authorized staff with a reliable view of credential status while preserving the access-control system as the authority for actual lock behavior and access events.

## 2. Operating model

- Head Office defines common policies, approved credential procedures, oversight, and portfolio reporting.
- Each property configures its room/door inventory, lock-system integration, authorized operators, and local operating procedures.
- The module supports physical metal keys, keycards, and supported electronic credentials without assuming a particular lock vendor or credential technology.
- A property's access-control installation may continue to operate independently; this module coordinates approved operations and records evidence returned by connected systems.
- Guest access is scoped to the relevant property, room, and authorized stay period.

## 3. Credential catalogue and inventory

- Maintain credential types, identifiers or masked references, status, property ownership, and operational location where applicable.
- Support reusable keycards and controlled physical-key inventory.
- Distinguish a physical credential from the access permissions currently encoded or assigned to it.
- Track available, issued, assigned, returned, disabled, lost, damaged, quarantined, and retired states as appropriate to the credential type.
- Support secure stock custody and controlled issuance of master or emergency keys.
- Avoid storing raw cryptographic secrets, encryption keys, PINs, vendor administrator passwords, or unmasked credential data in ordinary application records.
- Sensitive identifiers must be masked or tokenized where feasible and visible only to authorized roles.

## 4. Guest credential issuance

- Issue a room credential only after the responsible Reservations & Front Office workflow confirms the guest's eligible stay and room assignment.
- Associate the credential with the appropriate guest/stay reference, room or permitted access area, property, and valid-from/valid-until window.
- Support one or more authorized credentials per stay when property policy allows.
- Record issuer, recipient verification outcome, issue time, credential reference, and relevant reservation/stay reference.
- Do not treat credential issuance as check-in confirmation or modify reservation status.
- Do not expose one guest's room or credential details to another guest or unauthorized employee.
- Where the lock system supports it, use time-bounded permissions aligned with the approved stay and property policy.

## 5. Handover, return, and custody

- Record credential handover and return with timestamps and responsible staff.
- Support guest acknowledgement where appropriate, without treating acknowledgement as proof of identity beyond the approved verification procedure.
- Track reusable cards returned to stock and any required secure reset/re-encoding confirmation.
- Support shift handover for physical key custody and controlled key cabinets.
- Record missing, damaged, unreturned, or disputed credentials as exceptions for follow-up.
- A credential's operational status must not be inferred solely from whether a physical card was returned; the access-control system's revocation/encoding result must be tracked separately.

## 6. Replacement, loss, and revocation

- Provide a controlled workflow to report lost, stolen, damaged, or compromised credentials.
- Revoke or disable the affected credential through an approved access-control adapter or documented manual procedure.
- Record the request, authorizer where required, execution result, time, operator, and system response/evidence.
- Issue replacement credentials only after the previous credential's risk has been addressed according to property policy.
- Support urgent revocation escalation for credible security concerns.
- Do not claim a credential is disabled until the lock system or authorized operator confirms the action.
- Any applicable guest fee or compensation must be handled through approved Revenue, Reservations, and Finance workflows; this module cannot post charges.

## 7. Room changes, extensions, and early departure

- React to confirmed room moves, stay extensions, and departures from Reservations & Front Office.
- Reconcile the guest's existing credential permissions with the new room and validity period.
- Revoke old room access and issue/update new access only through an authorized operation.
- Preserve the history of old and new assignments and the confirmation returned by the access system.
- A requested room move or extension does not itself change access permissions until the owning reservation workflow confirms the change.
- Check-out, folio settlement, and payment remain separate processes; access revocation must follow the approved property policy and must not silently alter financial records.

## 8. Staff, contractor, and master-key access

- Support references to staff access credentials and authorized access profiles where the property chooses to manage them through this module.
- Employee identity and employment status remain owned by HR; user identity and authentication remain owned by the platform identity layer.
- Access rights must be based on approved role, property, department, duty, and time scope—not merely job title.
- Master keys, override credentials, and restricted-area access require enhanced authorization, custody controls, and audit.
- Temporary contractor/vendor access must be linked to an approved visit, work order, contract, or service request where available, with an explicit time window and sponsor.
- Emergency access must follow the approved break-glass procedure, with reason capture, immediate audit, and post-event review.
- This module does not grant blanket access to all rooms or replace Security & Safety governance.

## 9. Electronic lock integrations

- Use a vendor-neutral adapter boundary for supported lock systems.
- Integration capabilities may include credential encoding, permission assignment, revocation, lock/door inventory, battery or device health where supported, and access-event retrieval where legally and technically approved.
- Maintain explicit mapping between platform room/door references and vendor lock identifiers.
- Track request, response, correlation/idempotency reference, outcome, timestamp, and retry/reconciliation state.
- Distinguish queued, sent, accepted, completed, failed, and unknown outcomes; do not equate API acceptance with successful encoding or lock operation.
- Handle timeouts and uncertain outcomes through reconciliation before issuing duplicate or conflicting commands.
- Protect vendor credentials and signing keys in an approved secret manager, never in ordinary configuration records or logs.
- Do not assume a vendor, SDK, protocol, network topology, or real-time connectivity.

## 10. Access events and security evidence

- Where an approved lock system provides access events, ingest and display the permitted event data with source, event time, ingestion time, door/lock reference, credential reference, and outcome.
- Distinguish device-reported event time from platform receipt time and identify clock uncertainty.
- Do not claim complete access-event coverage unless the vendor integration guarantees it.
- Restrict access to room-entry history and security-sensitive evidence.
- Retain only the data necessary for the approved security and operational purpose.
- Requests for CCTV footage or other surveillance evidence follow Security & Safety and Information Security & Privacy policies; this module does not create a video surveillance system.

## 11. Lock faults and maintenance

- Allow authorized users to report lock, encoder, reader, door, or key-cabinet issues.
- Link faults to the relevant asset and create or reference an Asset & Maintenance work order.
- Track operational impact, affected rooms, temporary approved fallback procedure, owner, and resolution.
- Do not store emergency override secrets in tickets or ordinary maintenance notes.
- Distinguish a maintenance-reported fault from telemetry confirmed by an integrated device.

## 12. Manual and fallback procedures

- Provide controlled manual recording when an integration is unavailable, where property policy permits.
- Require operator identity, reason, affected credential/room, time, and supervisor review where configured.
- Clearly label manual actions as manual; never present them as vendor-confirmed electronic operations.
- Reconcile manual actions with the lock system after service restoration.
- Do not authorize broad offline write capability or bypass security controls.
- Maintain property-specific fallback procedures for guest access continuity and emergency response.

## 13. Security, privacy, and audit

- Enforce server-side authorization at company, property, department, room, credential, and operation scope.
- Apply least privilege and separation of duties for issuing, revoking, administering, and reviewing high-risk credentials.
- Require stronger authentication or step-up verification for sensitive administrative and master-key operations where supported by the platform security design.
- Record immutable audit events for issuance, assignment, encoding, revocation, replacement, override, manual fallback, and administrative changes.
- Prevent secrets and sensitive credential payloads from appearing in logs, exports, notifications, or support tickets.
- Apply retention, access review, incident response, and legal-hold controls through Information Security & Privacy Management, Security & Safety, and Legal Affairs.
- Do not implement biometric identification, facial recognition, or guest/staff tracking as part of this decision.

## 14. Reporting

Provide operational reports such as:

- Credentials issued, returned, outstanding, lost, damaged, disabled, and retired.
- Revocation and encoding success/failure rates, with vendor-confirmed versus manual actions separated.
- Credentials with uncertain or unreconciled status.
- Master-key custody and emergency-access events.
- Lock/encoder faults and related maintenance status.
- Access events available from approved integrations, with clear coverage and freshness indicators.
- Exceptions requiring supervisor or security review.

Official KPI definitions and executive reporting are governed by Business Intelligence & Executive Reporting.

## 15. Integrations and source-of-truth boundaries

- **Reservations & Front Office:** confirmed stay eligibility, room assignment, room moves, extensions, check-in/out events.
- **Housekeeping:** room operational status; does not control credential permissions.
- **HR:** employee identity and employment status.
- **Identity and Access Management / Information Security:** user authentication, role assignments, MFA, access reviews, and privileged access governance.
- **Security & Safety:** security incidents, emergency access policy, investigations, and restricted evidence.
- **IT & Communications:** approved network/device support and integration operations.
- **Asset & Maintenance:** lock, encoder, reader, door, and key-cabinet assets and work orders.
- **Partner & Vendor Management / Procurement / Legal:** lock-system provider relationships, contracts, procurement, and due diligence.
- **Integrations & API Management:** adapter lifecycle, API credentials, webhooks, monitoring, retry, and reconciliation.
- **Finance:** any approved fees or financial adjustments; this module does not maintain a ledger.

## 16. Explicit exclusions

This module does not:

- Replace the physical lock system's control plane or guarantee a door's physical state.
- Select a lock vendor, credential technology, or hardware model.
- Store vendor administrator passwords, encryption keys, raw cryptographic secrets, or unprotected PINs.
- Replace Reservations & Front Office or determine guest eligibility independently.
- Replace HR or platform identity management.
- Provide a full CCTV, surveillance, facial-recognition, or continuous tracking platform.
- Automatically charge guests, settle folios, or issue refunds.
- Guarantee real-time access logs where the hardware/vendor does not provide them.
- Create a separate iOS/Android application; all management surfaces remain in the single responsive Web Application.
- Authorize a production lock integration, vendor data sharing, implementation, schema, migrations, or production access.

## 17. Open decisions for later discovery

- What lock, encoder, reader, and key-cabinet systems are installed at the pilot property?
- Which vendor APIs, SDKs, protocols, and support contracts are available?
- Which credential types are currently used and how are master keys controlled?
- What identity verification procedure is required before issuing or replacing guest credentials?
- What are the approved access validity rules for early arrival, late departure, extensions, and room moves?
- Which staff roles may issue, revoke, administer, and review credentials?
- What step-up authentication and dual-control rules are required for master or emergency keys?
- Which access-event fields are available, lawful to retain, and necessary?
- What retention periods apply to credential and access-event records?
- What manual fallback and post-restoration reconciliation procedures does each property require?
- What device-health monitoring and maintenance integrations are supported?

## 18. Approval boundary

This decision approves the product scope and intended behavior of Guest Room Key & Access Management only. It does not approve implementation, schema design, migrations, production lock integration, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
