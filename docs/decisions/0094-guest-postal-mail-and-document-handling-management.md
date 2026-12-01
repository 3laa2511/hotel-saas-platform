# 0094 — Guest Postal Mail & Document Handling Management

- **Status:** Approved product decision
- **Decision area:** Receiving, registering, safeguarding, notifying, and releasing physical postal mail and paper correspondence addressed to guests
- **Scope:** Company-wide standards with property-level execution
- **Product surface:** Existing responsive internal Web Application and Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define a controlled property workflow for receiving physical letters, postcards, ordinary mail, registered mail, and other paper correspondence addressed to current or expected guests; verifying the intended recipient; recording custody; notifying the guest; securely holding the correspondence; and releasing, refusing, or returning it under approved policy.

This capability is for physical guest correspondence. It is not a postal operator, parcel or courier management system, document digitization repository, legal document service, or general company mailroom.

## 2. Relationship to Existing Modules

- Guest Package Receiving & Delivery (0093) owns parcels, courier shipments, and package handling.
- Guest Luggage & Baggage Services (0090) owns luggage custody.
- Guest Personal Shopping & Errands (0092) owns purchases and errands arranged by the property.
- Central Document & Records Management (0014) owns company records and controlled digital document storage.
- Guest Digital Documents & E-Signature (0077) owns guest-facing digital documents and approved electronic signature workflows.
- Guest Lost & Found (0064) owns lost-property cases where a letter or document becomes an unclaimed/lost item under its policy.
- Reservations & Front Office (0022) remains authoritative for reservation and stay information.
- CRM and Guest Identity (0079) remain authoritative for guest identity.
- All user-facing workflows remain within the existing responsive Web Application and Guest Portal. No separate native mobile application is included.

## 3. Eligible Mail Types

Subject to property policy, support:
- Ordinary letters and postcards.
- Registered or tracked letters.
- Official or business correspondence addressed to a guest.
- Paper documents delivered by an approved postal service.
- Invitations and other physical correspondence.
- Multiple letters for one guest.
- Mail received before arrival where the property has agreed to accept it.
- Mail received after departure only under an explicit, approved arrangement.

The property may restrict mail types, delivery services, quantities, or time windows that it cannot safely and reliably manage.

## 4. Property Acceptance Policy

Each property must configure an acceptance policy before enabling the service. It should define:
- Whether mail is accepted before arrival, during a stay, or after departure.
- Accepted mail types and delivery hours.
- Receiving points and authorized receiving roles.
- Required recipient information and matching process.
- Whether staff may sign for registered mail and under what delegated authority.
- Secure storage arrangements and access restrictions.
- Guest notification process and permitted channels.
- Maximum holding period and reminder schedule.
- Refusal, return-to-sender, and unclaimed-mail procedures.
- Handling of sensitive, legal, official, or suspicious correspondence.
- Applicable service charges, if any, subject to separate approval.

Do not imply that the property accepts all mail or can act as a legal representative, registered agent, or official service address.

## 5. Mail Record and Identification

Each accepted mail item should receive a unique internal reference independent of any postal tracking number.

Record only what is operationally necessary:
- Internal mail reference.
- Mail type (ordinary, registered, tracked, postcard, or configured category).
- Postal service or delivery provider, if known.
- External tracking or registered-mail reference, if supplied.
- Sender name or organization as visible on the exterior, where necessary.
- Intended recipient name.
- Linked guest profile and reservation/stay reference where verified.
- Arrival date/time and receiving staff identity.
- External envelope/package condition.
- Whether a delivery signature or receipt was provided.
- Current custody status and approved storage location.
- Handover, return, or exception references.

Do not routinely open, scan, photograph, copy, or read correspondence. Do not record envelope contents or infer the nature of a letter from its appearance.

## 6. Recipient Matching and Verification

- Match the addressee against Guest Identity (0079) and reservation information (0022) using approved procedures.
- Handle name variations and similar names without disclosing guest information.
- If the match is uncertain, hold the item in an exception state and seek authorized clarification.
- For pre-arrival mail, use a verified upcoming reservation or explicit approved receiving arrangement.
- For post-departure mail, require an explicit arrangement and a valid collection or forwarding plan.
- Do not disclose whether a person is staying at the property to an unverified sender, postal worker, caller, or other guest.
- A room number, surname, external tracking number, or possession of a mail reference alone does not authorize release.
- Do not treat a guest account as proof of authority for another guest's correspondence.

## 7. Receiving and Postal Handover

At the receiving point, authorized staff should:
1. Confirm that the mail type falls within the property's acceptance policy.
2. Identify the postal provider and available tracking reference.
3. Confirm the addressee as written on the exterior without opening the correspondence.
4. Record the external condition and any visible damage.
5. Record the delivery time and receiving staff identity.
6. Record any signature, receipt, or proof of delivery supplied by the postal provider.
7. Assign an internal reference and secure storage location if accepted.
8. Record refusal or discrepancy immediately if the property cannot accept the item.

Staff may sign for registered mail only under the property's explicit delegated authority. A signature must not imply that staff verified the contents, legal validity, or identity of the sender.

## 8. Mail Lifecycle and Statuses

Support configurable statuses such as:
1. Expected or pre-advised.
2. Arrived at property.
3. Awaiting acceptance review.
4. Accepted into custody.
5. Refused at receiving point.
6. Recipient match pending.
7. Registered.
8. Awaiting secure storage.
9. Stored.
10. Guest notification pending.
11. Guest notified.
12. Collection requested.
13. Awaiting recipient verification.
14. Released to guest or authorized representative.
15. Forwarding requested.
16. Forwarding authorized and pending.
17. Returned to postal provider or sender.
18. Exception or damage reported.
19. Unclaimed and awaiting policy review.
20. Transferred to Lost & Found (0064), where appropriate.
21. Closed.

Keep mail custody status separate from notification status, postal tracking status, reservation status, legal service status, and any financial status.

## 9. Secure Storage and Access Control

Support property-configured storage locations such as:
- Controlled front-office holding cabinet.
- Restricted-access mailroom.
- Secure correspondence storage.
- Temporary exception holding area.

Each location may define:
- Property and zone.
- Authorized roles and access rules.
- Capacity and operational limits.
- Storage conditions and security requirements.
- Opening hours and responsible team.
- Active, unavailable, or restricted status.

Do not assume the property has a dedicated mailroom, safe, fire-rated cabinet, or specialist storage equipment. Do not expose exact storage locations to guests or unauthorized staff.

Access to correspondence must be limited to staff who need it to receive, safeguard, notify, or release the item. The exterior envelope itself may contain personal information and must be protected.

## 10. Guest Notification

Where the recipient and contact permissions are sufficiently established:
- Notify the guest that physical mail has arrived.
- Provide a safe internal reference and collection instructions.
- State the collection hours and any applicable holding deadline.
- Explain visible damage or an exception without speculating about contents.
- Allow the guest to request collection or an authorized representative where policy permits.

Use Guest Communication & Messaging (0078) for canonical communications and Guest Portal (0053) for secure status display. Respect guest preferences and consent under module 0081.

Notifications must not expose another guest's identity, sender details beyond what is appropriate, or restricted storage information. Do not include images of the envelope or address label by default.

## 11. Collection and Authorized Release

Before releasing mail:
- Verify the guest using the property's approved procedure.
- Confirm the internal mail reference and number of items.
- Verify the representative's authorization if someone other than the guest collects the correspondence.
- Record the releasing staff member, recipient, date/time, and outcome.
- Obtain acknowledgement or signature where required by policy.
- Record refusal or visible condition concerns at handover.
- Preserve evidence according to the approved retention policy.

A collection code, mail reference, room number, or knowledge of the guest's name is not sufficient by itself to authorize release.

Do not hand over correspondence to another guest, family member, colleague, tour leader, or company representative unless the guest has explicitly authorized that person or a valid legal/operational authority has been verified.

## 12. Forwarding and Return-to-Sender

Where property policy and applicable law permit:
- Allow the guest to request forwarding to an address they provide.
- Verify the guest's identity and authority before accepting forwarding instructions.
- Record the destination only for the purpose and period required to fulfil the request.
- Obtain any required guest approval for postage or handling charges.
- Use an approved postal provider and retain the dispatch/receipt reference.
- Distinguish forwarding requested, forwarding approved, handed to postal provider, and confirmed delivery if tracking supports it.
- Return undeliverable or refused mail to sender only under approved procedures and postal rules.

Do not forward mail automatically based on a guest's previous address or an unverified phone/email request. Do not guarantee delivery by the postal provider.

## 13. Sensitive, Official, and Legal Correspondence

- Staff must not open or interpret guest correspondence as a routine process.
- Do not claim that the hotel has legally served a notice, accepted legal process, or acted as an official agent merely by receiving a letter.
- If a delivery appears to be a court notice, legal process, government communication, confidential business document, or other sensitive correspondence, follow a Legal-approved procedure.
- Escalate questions about legal effect, deadlines, or obligations to Legal Affairs (0035) or the guest's chosen adviser; hotel staff must not provide legal advice.
- Do not copy, scan, or retain the contents unless a specific lawful basis and approved procedure exist.
- If an authorized authority requests a handover or access, verify the authority and follow Legal and Security procedures.
- Preserve chain-of-custody evidence where legally required without exposing the contents to unauthorized staff.

## 14. Suspicious, Damaged, or Misdelivered Mail

Support documented handling for:
- Unknown or unverifiable addressee.
- Mail delivered to the wrong property.
- Visible envelope damage or signs of tampering.
- Unexpected or suspicious material.
- Missing registered-mail receipt or tracking discrepancy.
- Guest dispute about receipt or release.
- Mail delivered after the guest's departure without prior arrangement.

Rules:
- Record objective observations, date/time, staff involved, and provider references.
- Do not open suspicious, leaking, or potentially dangerous mail.
- Stop handling and follow the approved security/emergency procedure where a threat is suspected.
- Escalate to Security & Safety (0021) and relevant authorities as required.
- Do not make unsupported allegations about senders or contents.
- Preserve the original custody history when an incident is opened.

## 15. Unclaimed Mail and Lost & Found Boundary

Mail accepted into custody remains a mail-service record while held under the agreed receiving process.

If it remains unclaimed beyond the configured holding period:
- Notify the guest where contact is permitted.
- Follow the approved reminder and escalation process.
- Consider return to sender or guest-authorized forwarding where lawful and feasible.
- Transfer to Guest Lost & Found (0064) only where it becomes an unclaimed/lost-property matter under that module's policy.
- Preserve a reference linking the original mail receipt and custody history to the Lost & Found case.
- Do not open, discard, destroy, sell, donate, or otherwise dispose of correspondence without a lawful, approved procedure.

Lost & Found (0064) remains authoritative for ownership claims and lost-property resolution after transfer.

## 16. Charges and Financial Boundaries

Where the property charges for mail handling, storage, or forwarding:
- The property service catalogue and Revenue & Rate Management (0024) own approved prices and terms.
- Reservations & Front Office (0022) owns authorized guest folio charges.
- Finance (0023) owns invoices, payments, refunds, accounting, and reconciliation.
- Guest Billing & Payment Experience (0076) owns guest-facing billing/payment interactions.
- Any waiver or complimentary handling follows Approval Workflows (0004).

This module must not create ledger entries, mutate payment state, promise compensation, or issue refunds. Receipt, storage, release, and dispatch of correspondence are operational events, not proof of financial settlement.

## 17. Staff Operations and Audit

- Assign receiving, storage, notification, collection, and forwarding tasks to authorized staff.
- Support shift handover and visibility of mail still in custody.
- Record each custody transfer and responsible staff member.
- Restrict access by company, property, role, assignment, and legitimate operational need.
- Record overrides, refusal, release, forwarding, return, exception handling, and Lost & Found transfer.
- Preserve an auditable history of important events.
- Support supervisor review of overdue, disputed, sensitive, and unclaimed mail.
- Do not allow staff to erase earlier receipt or handover evidence to conceal discrepancies.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Accounts (0080), Preferences & Consent (0081).
- Reservations & Front Office (0022), Guest Portal (0053), Guest Communication (0078), Contact Center (0054).
- Guest Package Receiving & Delivery (0093), Luggage & Baggage Services (0090), Concierge (0091).
- Guest Lost & Found (0064), Guest Complaints (0063), Security & Safety (0021), CRM (0020).
- Central Document & Records Management (0014), Guest Digital Documents & E-Signature (0077), Legal Affairs (0035).
- Revenue & Rate (0024), Finance (0023), Guest Billing (0076), BI (0043), Integrations/API Management (0041).

Postal tracking integrations may be considered later through the approved integration catalogue. No postal provider, tracking API, scanning device, mailroom hardware, or notification vendor is selected by this decision.

Use stable references and approved interfaces. Do not duplicate guest, reservation, communication, legal, payment, or lost-property records.

## 19. Reporting and Performance

Potential reports:
- Mail received, refused, stored, released, forwarded, and returned.
- Mail currently held by property and approved storage location.
- Time from receipt to guest notification and collection.
- Unclaimed and overdue mail.
- Registered-mail receipt and handover discrepancies.
- Damaged, disputed, misdelivered, and security incidents.
- Workload by shift, property, and receiving team.
- Forwarding and handling charges sourced from Finance.

BI & Executive Reporting (0043) owns official KPI definitions. Distinguish postal delivery to the property, hotel acceptance, guest notification, release to guest, and forwarding to a postal provider. Receipt by the hotel does not prove receipt by the guest.

## 20. Explicit Exclusions

This decision does not:
- Create a postal operator, public mail service, or general company mailroom.
- Replace parcel/courier management (0093), luggage handling (0090), or concierge (0091).
- Replace the corporate DMS (0014) or guest digital documents/e-signature (0077).
- Authorize staff to routinely open, read, scan, copy, or photograph correspondence.
- Authorize the property to act as a legal agent, registered office, or legal process server.
- Guarantee legal service, postal delivery, or delivery deadlines.
- Authorize automatic forwarding, disposal, destruction, or opening of unclaimed mail.
- Select or contract a postal provider, tracking API, scanner, or mailroom hardware.
- Authorize direct financial postings, payments, refunds, or compensation.
- Introduce a separate native iOS or Android application.
- Authorize schema, migrations, implementation, production integrations, data sharing, deployment, or launch.

## 21. Open Decisions for Later Discovery

1. Pilot property acceptance policy and eligible mail types.
2. Whether pre-arrival and post-departure mail will be accepted.
3. Registered-mail signature authority and staff delegation.
4. Recipient matching and identity-verification procedure.
5. Secure storage locations, access roles, and capacity.
6. Notification channels, message content, and consent requirements.
7. Guest collection and representative authorization process.
8. Whether forwarding is permitted and which postal providers may be used.
9. Maximum holding period, reminder schedule, return-to-sender, and Lost & Found transfer criteria.
10. Handling rules for legal, official, confidential, or sensitive correspondence.
11. Fees, complimentary handling, and approval thresholds, if any.
12. Retention periods for mail records, delivery receipts, and guest communications.
13. Whether postal tracking integrations or scanning hardware are justified.
14. Legal review of any property role in receiving registered or official legal correspondence.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize launch, acceptance of a new mail category, postal contracts, hardware procurement, provider onboarding, financial commitments, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Each accepted mail item has a unique internal reference and verified recipient association.
2. Property acceptance rules are applied before custody is assumed.
3. Staff do not routinely open or inspect correspondence.
4. Receipt, storage, notification, collection, forwarding, return, and exception states are distinct and auditable.
5. Every custody transfer identifies responsible parties and timestamp.
6. Release requires guest or representative authorization.
7. Sensitive and legal correspondence follows approved Legal and Security procedures.
8. Unclaimed-property ownership and resolution remain with Lost & Found (0064) after appropriate transfer.
9. Digital document storage and signature remain with modules 0014 and 0077.
10. Charges, payments, refunds, and compensation remain with their owning modules.
11. Postal delivery to the property is not misrepresented as delivery to the guest.
12. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
13. No implementation or production activity occurs without separate approval.
