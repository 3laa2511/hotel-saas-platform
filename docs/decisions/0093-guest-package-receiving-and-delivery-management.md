# 0093 — Guest Package Receiving & Delivery Management

- **Status:** Approved product decision
- **Decision area:** Receiving, registering, safeguarding, notifying, and releasing parcels and deliveries addressed to guests
- **Scope:** Company-wide standards with property-level execution
- **Product surface:** Existing responsive internal Web Application and Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define the controlled property workflow for receiving parcels, courier deliveries, and other external shipments addressed to current or expected guests; identifying the intended recipient; recording custody; notifying the guest; safely storing accepted items; and releasing, refusing, or returning them under approved policy.

This capability handles incoming third-party deliveries. It is not a courier marketplace, warehouse management system, postal service, general mailroom for external businesses, or outbound shipping platform.

## 2. Relationship to Existing Modules

- Guest Luggage & Baggage Services (0090) owns guest luggage intentionally accepted as a luggage service.
- Guest Personal Shopping & Errand Assistance (0092) owns purchases and errands arranged by the property on a guest's request.
- Guest Concierge (0091) may coordinate guest communication or exceptional assistance, but does not duplicate parcel custody records.
- Guest Lost & Found (0064) owns unclaimed or unidentified property cases once they become lost-property matters under its policy.
- Security & Safety (0021) owns security incidents, prohibited-item escalation, and related investigations.
- Reservations & Front Office (0022) remains authoritative for guest stay and reservation information.
- CRM and Guest Identity (0079) remain authoritative for guest identity.
- All user-facing workflows remain within the existing responsive Web Application and Guest Portal. No separate native mobile application is included.

## 3. Eligible Delivery Types

Subject to property policy, the module may support:
- Courier parcels addressed to a named guest.
- Retail or online shopping deliveries sent directly by a seller.
- Documents and ordinary mail addressed to a guest.
- Pre-arrival deliveries for an expected guest where the property has agreed to accept them.
- Deliveries for a checked-in guest.
- Deliveries received shortly after departure only where an explicit, approved arrangement exists.
- Multiple parcels associated with one guest or shipment.

The property may exclude categories, sizes, weights, delivery methods, or time windows that it cannot safely manage.

## 4. Property Acceptance Policy

Each property must configure an acceptance policy before enabling the service. It should define:
- Whether parcels are accepted for guests before arrival, during a stay, or after departure.
- Accepted delivery hours and receiving points.
- Permitted parcel sizes, weights, and quantities.
- Required recipient information.
- Whether staff may sign for deliveries and under what authority.
- Whether delivery fees or handling charges apply.
- Storage capacity and maximum holding period.
- Restricted and prohibited item categories.
- Refusal, return-to-sender, and escalation procedures.
- Responsibilities for damage, loss, and disputed receipt.

Do not imply that the hotel accepts every delivery. The property must be able to refuse deliveries that fall outside its policy or capacity.

## 5. Parcel Record and Identification

Each accepted parcel must receive a unique internal reference independent of the courier's tracking number.

Record, as appropriate:
- Internal parcel reference.
- Courier or delivery company name.
- External tracking or consignment reference, if supplied.
- Sender or merchant name when visible and necessary.
- Intended guest name and authorized matching reference.
- Linked guest profile and reservation/stay reference where verified.
- Delivery date/time and receiving staff identity.
- Number of packages in the delivery.
- External packaging condition at receipt.
- Visible labels and handling instructions necessary for safe storage.
- Current status and approved storage location.
- Delivery evidence or receipt reference, where provided.

Do not routinely open parcels, inspect contents, photograph identity documents, or record unnecessary information about the contents. A parcel label or tracking number alone does not prove the identity or authorization of the recipient.

## 6. Recipient Matching and Verification

- Match the named recipient against the appropriate guest identity and reservation records using approved procedures.
- Account for name variations and guests with similar names without exposing one guest's information to another.
- If a match is uncertain, place the parcel in an exception state and request authorized clarification.
- Do not disclose whether another person is staying at the property to an unverified caller or courier.
- For pre-arrival deliveries, use a verified upcoming reservation or an explicitly approved receiving arrangement.
- For post-departure deliveries, require an explicit arrangement and a valid contact/collection plan.
- A room number, surname, courier label, or possession of a tracking reference alone must not authorize release.

## 7. Receiving and Courier Handover

At the receiving point, authorized staff should:
1. Confirm that the delivery falls within the property's acceptance policy.
2. Record the courier and available shipment reference.
3. Count the parcels and compare with the courier's delivery record where available.
4. Inspect only the external packaging for visible damage or suspicious conditions.
5. Record any discrepancy or refusal at the time of handover.
6. Record the receiving staff member and timestamp.
7. Obtain or reference courier proof of delivery where available.
8. Assign an internal parcel reference and approved storage location if accepted.

If a courier requests a signature, staff may sign only under the property's approved delegated authority and must not attest to contents or conditions that were not verified.

## 8. Parcel Lifecycle and Statuses

Support configurable statuses such as:
1. Delivery expected or pre-advised.
2. Arrived at property.
3. Awaiting acceptance review.
4. Accepted into custody.
5. Refused at receiving point.
6. Identity or reservation match pending.
7. Registered and tagged.
8. Awaiting secure storage.
9. Stored.
10. Guest notification pending.
11. Guest notified.
12. Collection requested.
13. Awaiting recipient verification.
14. Released to guest or authorized representative.
15. Return requested.
16. Returned to courier or sender.
17. Exception or damage reported.
18. Unclaimed and awaiting policy review.
19. Transferred to Lost & Found (0064), where appropriate.
20. Closed.

The parcel custody status, guest notification status, courier tracking status, reservation status, and any financial status must remain distinct.

## 9. Storage and Access Control

Support property-configured storage locations such as:
- Controlled reception holding area.
- Secure parcel room.
- Restricted-access storage.
- Refrigerated or special-condition storage only if specifically approved, equipped, and monitored.
- Temporary exception holding area.

Each location may define:
- Property and zone.
- Authorized roles.
- Capacity and operational limits.
- Permitted parcel types.
- Environmental and safety requirements.
- Operating hours and responsible team.
- Availability and restricted status.

Do not assume that a property has refrigerated storage, hazardous-material storage, a safe, smart locker, or specialist equipment. Do not expose exact storage locations to guests or unauthorized staff.

## 10. Guest Notification

Where recipient identity and contact permission are sufficiently established:
- Notify the guest that a parcel has been received.
- Provide the internal parcel reference or a safe collection reference.
- Explain the property's collection hours and applicable policy.
- Explain any visible damage or exception that was recorded.
- Provide the expected holding period and next steps.
- Allow the guest to request collection or identify an authorized representative where policy permits.

Use Guest Communication & Messaging (0078) for canonical communication and Guest Portal (0053) for secure status display. Respect channel preferences and consent under module 0081.

Do not include sensitive sender information, another guest's details, restricted storage locations, or unnecessary parcel-label data in notifications.

## 11. Collection and Authorized Release

Before releasing a parcel:
- Verify the recipient using the property's approved process.
- Confirm the internal parcel reference and package count.
- Verify representative authorization where someone other than the guest collects it.
- Record the releasing staff member, recipient, date/time, and handover result.
- Obtain acknowledgement or signature where required by property policy.
- Record any refusal, discrepancy, or damaged packaging observed at release.
- Preserve the receipt or handover evidence according to retention policy.

A collection code or parcel tag is a reference, not a substitute for recipient verification. Do not release a parcel solely because someone knows the guest's name, room number, tracking number, or internal reference.

## 12. Group and Multiple-Parcel Handling

Support:
- Multiple parcels for one guest.
- One shipment containing multiple separately identifiable packages.
- Group or tour deliveries addressed to an authorized coordinator.
- Rooming-list or group references where approved.
- Batch receiving while preserving individual parcel accountability.
- Partial collection and remaining parcel visibility.

Group & Tour Experience (0069) and Group Booking (0055) may provide context. Access and collection authority must be explicitly scoped; a group coordinator must not automatically gain access to every participant's personal deliveries.

## 13. Refusal, Return, Damage, and Suspicious Deliveries

Support documented handling for:
- Unknown or unverifiable recipient.
- Delivery outside the property's acceptance policy.
- No available secure storage capacity.
- Visible packaging damage.
- Missing or excess package count.
- Courier delivery to the wrong property.
- Guest refusal.
- Sender return request.
- Unclaimed parcel.
- Suspicious, leaking, damaged, or potentially dangerous package.

Rules:
- Record facts, timestamps, staff involved, and courier references.
- Do not open a suspicious parcel.
- Isolate the area and follow the approved emergency/security procedure if a parcel may present a safety threat.
- Escalate to Security & Safety (0021) and relevant authorities as required.
- Do not make unsupported claims about parcel contents or sender intent.
- Return-to-sender must follow courier arrangements and property authority; preserve evidence of handover.
- Damage disputes must distinguish condition observed at arrival from condition observed at release.
- Do not promise compensation, insurance coverage, or refunds without an authorized decision.

## 14. Unclaimed Parcels and Lost & Found Boundary

A parcel accepted into custody remains a parcel-service record while it is being held under the agreed delivery process.

If the parcel remains unclaimed beyond the configured holding period:
- Notify the guest where contact is permitted and practical.
- Follow the property's approved escalation and retention process.
- Consider return to sender where feasible and authorized.
- Transfer the case to Guest Lost & Found (0064) only where the item becomes an unclaimed/lost-property matter under that module's policy.
- Preserve a reference linking the original receipt and custody history to the Lost & Found case.
- Do not silently discard, open, sell, donate, or dispose of parcels.

Lost & Found (0064) remains authoritative for ownership claims and lost-property resolution after transfer.

## 15. Restricted and Prohibited Items

Each property must maintain a reviewed list of items it will not accept or store. This may include:
- Illegal goods.
- Weapons, ammunition, explosives, or hazardous materials.
- Leaking, volatile, flammable, or otherwise dangerous packages.
- Perishable goods or temperature-sensitive products where the property lacks approved storage.
- Prescription medicines, controlled substances, or medical products requiring professional handling, except through a separate lawful and explicitly approved process.
- Alcohol, tobacco, nicotine products, or age-restricted goods unless a separate legal and company policy explicitly authorizes compliant handling; this decision grants no such authorization.
- High-value cash, precious items, or other goods excluded by property policy.
- Items prohibited by law, courier terms, or property rules.

Staff must not open or investigate suspicious parcels themselves. Stop handling, secure the area as instructed, and escalate through Security & Safety (0021), Legal (0035), and the approved emergency process.

## 16. Charges and Financial Boundaries

Where the property charges for parcel receipt, storage, or handling:
- The property service catalogue and Revenue & Rate Management (0024) own approved prices and terms.
- Reservations & Front Office (0022) owns authorized guest folio charges.
- Finance (0023) owns invoices, payments, refunds, accounting, and reconciliation.
- Guest Billing & Payment Experience (0076) owns guest-facing billing/payment interactions.
- Any waiver or complimentary handling must follow the approved authorization workflow (0004).

This module must not create ledger entries, mutate payment state, promise compensation, or issue refunds. Receipt and release of a parcel are operational events, not proof of payment or settlement.

## 17. Staff Operations and Audit

- Assign receiving, storage, notification, and release tasks to authorized staff.
- Support shift handover and visibility of parcels still in custody.
- Require explicit accountability for each custody transfer.
- Restrict actions by company, property, role, and assigned responsibility.
- Record overrides, refusal, release, return, exception handling, and transfer to Lost & Found.
- Preserve an immutable history of important custody events.
- Support supervisor review of overdue, disputed, damaged, and unclaimed parcels.
- Do not allow staff to erase earlier receipt or handover evidence to conceal discrepancies.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Accounts (0080), Preferences & Consent (0081).
- Reservations & Front Office (0022), Guest Portal (0053), Guest Communication (0078), Contact Center (0054).
- Concierge (0091), Luggage & Baggage Services (0090), Personal Shopping & Errands (0092).
- Guest Lost & Found (0064), Guest Complaints (0063), Security & Safety (0021), CRM (0020).
- Group Booking (0055), Group/Tour Experience (0069), DMS (0014), Legal (0035).
- Revenue & Rate (0024), Finance (0023), Guest Billing (0076), BI (0043), Integrations/API Management (0041).

Courier tracking integrations may be considered later through the approved integration catalogue. No courier, carrier, tracking API, locker, scanning device, or notification vendor is selected by this decision.

Use stable references and approved interfaces. Do not duplicate guest, reservation, communication, payment, or lost-property records.

## 19. Reporting and Performance

Potential reports:
- Parcels received, refused, stored, released, and returned.
- Parcels currently held by property and authorized storage location.
- Time from receipt to guest notification and collection.
- Unclaimed and overdue parcels.
- Damage, discrepancy, refusal, and security incidents.
- Courier delivery volumes and discrepancy rates where reliable evidence exists.
- Workload by shift, property, and receiving team.
- Handling charges sourced from Finance.

BI & Executive Reporting (0043) owns official KPI definitions. Distinguish courier delivery confirmation, hotel acceptance, guest notification, and final release. A courier's proof of delivery to the hotel does not prove delivery to the guest.

## 20. Explicit Exclusions

This decision does not:
- Create a public courier, parcel, freight, postal, or warehouse business.
- Replace luggage handling (0090), guest shopping/errands (0092), concierge (0091), or Lost & Found (0064).
- Authorize staff to open or inspect parcel contents as a routine process.
- Authorize acceptance of prohibited, dangerous, or restricted goods.
- Guarantee that a courier will deliver, that a parcel is insured, or that the hotel is liable for its contents.
- Authorize disposal, sale, donation, or opening of unclaimed parcels.
- Select or contract a courier, tracking API, smart locker, scanner, or other vendor.
- Authorize direct financial postings, payments, refunds, or compensation.
- Introduce a separate native iOS or Android application.
- Authorize schema, migrations, implementation, production integrations, data sharing, deployment, or launch.

## 21. Open Decisions for Later Discovery

1. Pilot property acceptance policy and eligible delivery types.
2. Whether pre-arrival and post-departure parcels will be accepted.
3. Accepted parcel size, weight, quantity, and delivery hours.
4. Recipient matching and identity-verification procedure.
5. Whether staff may sign for couriers and the exact delegated authority.
6. Storage locations, capacity, access roles, and safety controls.
7. Notification channels, message content, and consent requirements.
8. Collection codes, signatures, and representative authorization process.
9. Maximum holding period, reminder schedule, return-to-sender, and Lost & Found transfer criteria.
10. Restricted-item list and escalation procedures.
11. Fees, complimentary handling, and approval thresholds, if any.
12. Courier tracking integration or scanning hardware needs, if justified.
13. Retention periods for parcel records, courier evidence, and guest communications.
14. Liability, insurance, and guest-facing terms to be reviewed by Legal and the relevant insurer/adviser.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize launch, acceptance of a new parcel category, courier contracts, hardware procurement, provider onboarding, financial commitments, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Each accepted parcel has a unique internal reference and verified recipient association.
2. Property acceptance rules are applied before custody is assumed.
3. Receipt, storage, notification, collection, return, and exception states are distinct and auditable.
4. Every custody transfer identifies the responsible releasing and receiving parties and timestamp.
5. Release requires recipient or representative authorization.
6. Guest notifications protect private and restricted information.
7. Suspicious or prohibited deliveries are refused or escalated without staff opening them.
8. Unclaimed-property ownership and resolution remain with Lost & Found (0064) after appropriate transfer.
9. Charges, payments, refunds, and compensation remain with their owning modules.
10. Courier delivery to the property is not misrepresented as delivery to the guest.
11. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
12. No implementation or production activity occurs without separate approval.
