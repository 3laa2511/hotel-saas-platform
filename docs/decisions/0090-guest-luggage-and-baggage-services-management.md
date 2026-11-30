# 0090 — Guest Luggage & Baggage Services Management

- **Status:** Approved product decision
- **Decision area:** Guest luggage receipt, custody, storage, delivery, collection, and handover
- **Scope:** Company-wide standards with property-level execution
- **Product surface:** Existing responsive Website, Guest Portal where appropriate, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the company manages luggage and baggage services during guest arrival, in-house stay, room moves, events, and departure. The capability covers receiving, identifying, holding, storing, moving, delivering, collecting, and handing over luggage while maintaining a clear custody history.

It is a controlled operational service, not a general courier, freight, parcel delivery, or baggage airline-handling platform.

## 2. Product and Operating Model

- Head Office defines group-wide luggage custody, security, service, and audit standards.
- Each property configures its storage locations, operating hours, staff queues, service levels, and local procedures.
- The capability supports hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses where luggage services are offered.
- Luggage may be handled by authorized bell staff, concierge, front office, security, or approved service providers according to property policy.
- All staff workflows remain within the existing responsive Web Application, usable from desktop, tablet, and mobile browsers.
- No separate native iOS or Android application is included.

## 3. Service Catalogue

Support configurable services such as:
- Arrival luggage receipt and room delivery.
- Temporary luggage storage before check-in.
- Storage after check-out.
- Luggage collection from a guest room.
- Luggage transfer between rooms during an approved room move.
- Group and tour luggage coordination.
- Event-related luggage holding where the property permits it.
- Departure collection and lobby staging.
- Handover to an authorized guest representative or approved transport operator.
- Other property-approved baggage assistance.

Each service definition may include:
- Stable identifier, bilingual name, and description.
- Eligible properties and operating hours.
- Request channel and responsible department.
- Expected service time and priority policy.
- Permitted luggage types, size, and weight limitations where necessary.
- Storage eligibility and maximum holding period.
- Custody and handover requirements.
- Required approvals, safety restrictions, and escalation route.

Do not advertise a service that the property cannot reliably provide.

## 4. Luggage Record and Identification

Each accepted item or controlled luggage unit should receive a unique, non-guessable internal identifier. A luggage record may include:
- Luggage reference and optional printed tag/QR/barcode.
- Linked guest profile and reservation/stay reference.
- Group or party reference where relevant.
- Luggage category and a concise physical description.
- Quantity and count of grouped items.
- Visible condition at receipt, including existing damage if relevant.
- Received date/time and receiving staff identity.
- Current custody status and authorized storage location.
- Special handling instructions that are operationally necessary.

Avoid recording highly personal descriptions or unnecessary contents. Do not ask staff to open or inventory luggage contents as a routine process.

## 5. Guest and Reservation Association

- CRM / Guest Identity & Profiles (0079) remains authoritative for guest identity.
- Reservations & Front Office (0022) remains authoritative for reservation, room assignment, and stay status.
- Guest party and representative roles must follow the approved guest identity and authorization model.
- A room number alone is not proof that a person is authorized to collect luggage.
- Luggage may be associated with a group, event, or transfer only through an authorized reference.
- Do not create a duplicate guest profile or reservation record.

Where luggage is received before a room is assigned, it may be held against a verified guest/request reference and linked to the reservation when available.

## 6. Custody Lifecycle and Statuses

Support a controlled lifecycle such as:
1. Service requested.
2. Awaiting identity/authorization verification.
3. Accepted into custody.
4. Tagged and condition recorded.
5. Awaiting storage or delivery.
6. Stored in an identified location.
7. Retrieval requested.
8. Retrieval in progress.
9. Assigned for delivery.
10. Out for delivery / in internal transit.
11. Delivered to authorized recipient.
12. Collection requested.
13. Handover pending verification.
14. Released to authorized recipient.
15. Exception, discrepancy, or damage reported.
16. Transfer to another authorized custodian.
17. Closed.

The item custody status must remain separate from the service request status, guest reservation status, and any lost-and-found case.

Every custody transfer must record the releasing person, receiving person, timestamp, and destination/status.

## 7. Storage Locations and Capacity

Support a configurable location hierarchy within each property, such as:
- Main luggage room.
- Reception holding area.
- Secure storage room.
- Group luggage area.
- Temporary staging location.
- Other approved restricted location.

Each location may define:
- Property and zone.
- Access roles.
- Capacity or operational limits.
- Permitted item categories.
- Security and environmental requirements.
- Opening hours and responsible team.
- Active, unavailable, or restricted status.

Do not expose exact storage locations to guests or unauthorized staff where doing so could create a security risk. Do not treat an item as stored unless an authorized location and custody event have been recorded.

## 8. Delivery, Retrieval, and Handover

A delivery or retrieval task should include:
- Luggage item references and count.
- Origin and destination.
- Guest/reservation association.
- Assigned team or staff queue.
- Due time and priority.
- Verification requirements.
- Completion evidence and exception notes.

Before release:
- Verify the recipient using the property's approved procedure.
- Verify authorization for representatives, group coordinators, or third-party collectors.
- Confirm item count and identity using the internal tag/reference.
- Record the handover time and releasing/receiving parties.
- Obtain acknowledgement where policy requires it.

Do not rely solely on a room number, name, or possession of a tag as proof of authority. The tag is an operational reference, not a credential.

## 9. Guest-Facing Requests and Status

Within the existing Guest Portal, guests may where appropriate:
- Request luggage collection or delivery.
- Request temporary storage.
- View whether a request is received, being handled, or completed.
- Provide delivery instructions.
- Report a discrepancy or damage.
- Request help through Guest Communication.

Do not expose internal custody notes, staff-only locations, access-control details, or another guest's luggage records.

The Guest Portal must not let a guest unilaterally release luggage to a third party or override the property's identity and handover controls.

## 10. Group, Tour, and Event Luggage

Support controlled group workflows:
- Group luggage manifests with item counts and authorized coordinator.
- Batch receiving and tagging with individual item accountability.
- Staging and scheduled room delivery.
- Luggage transfer between property locations.
- Coordinated collection for group departure.
- Handover references for an approved transport provider.

Group & Tour Experience (0069), Group Booking (0055), Events (0031), and Guest Travel Experiences (0088) may provide context, but they do not replace item-level custody records.

A group coordinator may only access or authorize luggage actions within their explicitly approved scope.

## 11. Security, Loss, Damage, and Exceptions

Support incident workflows for:
- Missing item or count discrepancy.
- Damaged luggage.
- Incorrect delivery or release.
- Unverified collector.
- Unauthorized access to storage.
- Suspected tampering.
- Abandoned or unclaimed luggage.
- Emergency evacuation or relocation of stored items.

Rules:
- Keep an immutable custody history; do not erase or rewrite earlier handovers.
- Record condition observations and evidence proportionately.
- Escalate suspected theft, tampering, or security incidents to Security & Safety (0021).
- Link found/unclaimed property to Guest Lost & Found (0064) when it becomes a lost-property case; do not duplicate its claims, ownership verification, and return workflow.
- Link guest complaints to CRM/Guest Complaint (0063).
- Link operational defects or storage equipment issues to Maintenance/Asset workflows.
- Do not make unsupported allegations against guests or staff.

## 12. Privacy and Prohibited Handling

- Record only information necessary to identify and safely handle luggage.
- Do not routinely collect or record luggage contents, valuables, cash, medication details, passport numbers, or other sensitive contents.
- If a guest voluntarily declares a special handling need, record only the minimum operational instruction and restrict access.
- Any property policy for prohibited, dangerous, perishable, oversized, or unusually valuable items must be approved and communicated before acceptance.
- Do not store weapons, hazardous materials, or illegal items as ordinary luggage-service records; follow approved safety and legal escalation procedures.
- Protect guest identity, room association, travel details, and custody history.
- Apply Security & Safety (0021), Information Security & Privacy (0045), Guest Privacy & Consent (0081), and Legal (0035).
- Define retention and deletion rules for luggage records and incident evidence.

## 13. Lost & Found Boundary

This module manages luggage that is intentionally received or handled as part of a guest service.

Guest Lost & Found (0064) remains authoritative when an item is:
- Found without an identifiable owner.
- Reported missing as personal property.
- Claimed by a guest as lost property.
- Held pending ownership verification.
- Returned, shipped, disposed of, or otherwise resolved under lost-property policy.

If a luggage item goes missing during a recorded custody process, this module preserves its custody trail and links to a Lost & Found/security case as appropriate. Do not create a competing lost-property ownership and claims process here.

## 14. Staffing and Operational Management

- Assign tasks to authorized departments, teams, or staff.
- Support queues, workload visibility, shift handover, and escalation.
- Staff identity and employment status come from HR/IAM sources.
- Restrict release and override permissions by role and property scope.
- Support supervisor review for exceptions, high-risk handovers, and unresolved custody.
- Record late tasks and service-level outcomes.
- Do not assume a specific luggage-room hardware, tag printer, scanner, or access-control vendor.

## 15. Charges and Financial Boundaries

Where a property charges for storage, porterage, or special handling:
- Revenue & Rate Management (0024) owns approved pricing and commercial terms.
- Reservations/Folio (0022) owns authorized guest folio charges.
- Finance (0023) owns invoices, payments, refunds, accounting, and reconciliation.
- Complimentary or waived services require the relevant approval policy.
- Package, corporate, loyalty, VIP, and voucher entitlements remain owned by their respective modules.

This module must not directly post financial ledger entries, mutate payment state, issue refunds, or promise unauthorized complimentary services. Custody completion and financial settlement are separate facts.

## 16. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Portal (0053), Guest Accounts (0080), and Preferences/Consent (0081).
- Reservations & Front Office (0022), Room Move (0074), Arrival/Departure (0059), Guest Check-in (0067), Guest Check-out (0068), and Guest Communication (0078).
- Guest Lost & Found (0064), Guest Complaint (0063), CRM (0020), Security & Safety (0021), and DMS (0014).
- Group Booking (0055), Group/Tour Experience (0069), Events (0031), Travel Experiences (0088), and Transfer Booking (0089).
- Housekeeping (0019), Transportation & Fleet (0030), Asset & Maintenance (0015), and Facilities (0026).
- Revenue & Rate (0024), Finance (0023), BI (0043), and Integrations/API Management (0041).

Use stable references and approved APIs. Do not duplicate guest, reservation, room, vehicle, employee, payment, or lost-property records.

## 17. Reporting and Performance

Potential reports include:
- Luggage items received, stored, delivered, and released.
- Average time from request to acceptance, delivery, or collection.
- Items currently in custody by property and approved location.
- Overdue storage and unresolved custody.
- Discrepancies, damage, missing-item, and security incidents.
- Service volume by shift, property, and service type.
- Charges and costs only from Finance-approved sources.

BI (0043) owns official KPI definitions. Distinguish items received, items delivered, items released, unresolved exceptions, and lost-property cases. Do not infer successful service from a closed request if item custody was not confirmed.

## 18. Explicit Exclusions

This decision does not:
- Create a courier, parcel, freight, or public baggage-delivery business.
- Replace Guest Lost & Found (0064).
- Replace reservations, room assignment, housekeeping, transportation dispatch, or security incident management.
- Authorize routine luggage-content inventories or collection of sensitive contents.
- Authorize release based solely on room number, name, or possession of a luggage tag.
- Assume RFID, GPS trackers, smart lockers, scanners, tag printers, or access-control integrations.
- Authorize direct financial postings, payments, or refunds.
- Introduce a separate native iOS or Android application.
- Authorize provider selection, schema, migrations, implementation, production data access, deployment, or launch.

## 19. Open Decisions for Later Discovery

1. Pilot property luggage service catalogue and operating hours.
2. Storage locations, capacity, access roles, and emergency procedures.
3. Luggage tag format and whether QR/barcode printing is needed.
4. Guest verification and authorized representative handover policy.
5. Group luggage manifests and coordinator permissions.
6. Maximum storage periods and unclaimed luggage policy.
7. Prohibited, oversized, perishable, or special-handling item policy.
8. Damage/discrepancy evidence and escalation procedure.
9. Complimentary versus paid services, rates, and approval thresholds.
10. Retention periods for routine custody records and incident evidence.
11. Hardware, scanner, printer, or storage-lock integrations, if later justified.
12. Pilot service-level and reporting targets.

## 20. Approval Boundary

This document records approved product direction only. It does not authorize launch, hardware procurement, supplier contracts, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 21. Acceptance Principles

Later design and implementation must demonstrate that:
1. Each accepted luggage item or controlled group has a unique internal reference.
2. Every custody transfer records who released and received the item, when, and where it went.
3. Guest identity, reservation association, and collector authority are verified through approved processes.
4. Storage locations and access are controlled and auditable.
5. Guest-facing status does not expose restricted storage or staff information.
6. Lost-property claims and ownership verification remain in Decision 0064.
7. Security incidents and complaints are linked to their authoritative workflows.
8. Charges, payments, refunds, and accounting remain with their owning modules.
9. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
10. No implementation or production activity occurs without separate approval.
