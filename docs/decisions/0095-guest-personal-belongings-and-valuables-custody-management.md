# 0095 — Guest Personal Belongings & Valuables Custody Management

- **Status:** Approved product decision
- **Decision area:** Controlled temporary custody of guest belongings and valuables voluntarily entrusted to a property
- **Scope:** Company-wide standards with property-level execution
- **Product surface:** Existing responsive internal Web Application and Guest Portal where appropriate; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define a secure, traceable process for a property to accept, identify, safeguard, monitor, and return personal belongings or valuables that a guest voluntarily entrusts to the property for temporary custody.

The module establishes clear custody responsibility, item condition records, authorized access, controlled storage, guest or representative release, exception handling, and an auditable chain of custody.

It does not create an insurance product, guarantee the value or authenticity of an item, establish legal liability, or imply that every property provides a safe-deposit facility.

## 2. Relationship to Existing Modules

- Guest Luggage & Baggage Services (0090) owns ordinary luggage, baggage intake, storage, movement, and room delivery.
- Guest Package Receiving & Delivery (0093) owns parcels and courier deliveries.
- Guest Postal Mail & Document Handling (0094) owns letters and physical correspondence.
- Guest Lost & Found (0064) owns property found by staff or left behind, rather than property voluntarily accepted into custody.
- Security & Safety (0021) owns security incidents and restricted-area procedures.
- Asset & Maintenance (0015) owns hotel assets and maintenance work orders, not guest property.
- Central Document & Records Management (0014) owns company records and approved digital evidence storage.
- Guest Identity (0079) and Reservations & Front Office (0022) remain authoritative for guest identity and stay relationships.
- Finance (0023) owns any approved financial charges, deposits, refunds, and accounting treatment.
- Legal Affairs (0035) owns legal review of liability terms, claims, disputes, and applicable legal obligations.

All staff and guest-facing workflows remain in the single responsive Web Application and Guest Portal. No separate iOS or Android application is included.

## 3. Scope of Custodied Property

Subject to property policy, the service may support:
- Small personal valuables voluntarily handed to authorized staff.
- Jewelry, watches, or other small personal effects.
- Personal electronics and accessories.
- Wallets, purses, or similar personal containers, without routine inspection of contents.
- Important physical personal items accepted under a specific approved procedure.
- Sealed or closed containers only where the property's policy and applicable law permit acceptance without inspection.

Each property must define accepted and prohibited categories. The system must not imply that every item can be accepted.

The service may be offered at reception, an approved custody desk, or a designated secure facility. A property's actual facilities and staffing determine which workflows can be enabled.

## 4. Explicit Exclusions and Boundaries

This module does not:
- Replace luggage/baggage handling (0090), parcels (0093), postal mail (0094), or Lost & Found (0064).
- Provide a general public storage locker, self-storage, or unattended public deposit service.
- Guarantee item authenticity, ownership, declared value, condition, or market price.
- Automatically insure an item or establish insurance coverage.
- Define the hotel's legal liability, limitation of liability, or compensation obligations.
- Authorize staff to open wallets, bags, containers, or devices as a routine procedure.
- Require staff to record passwords, PINs, access codes, or unlock personal devices.
- Authorize staff to use, test, charge, connect, or access a guest's electronic device.
- Create a financial ledger, accept payment, or settle claims directly.
- Select a safe, vault, locker, insurance carrier, security provider, or hardware vendor.
- Introduce a separate native mobile application.
- Authorize schema, migrations, implementation, production integrations, deployment, or launch.

## 5. Property Custody Policy

Before enabling the service, each property must approve and configure:
- Accepted item categories and prohibited items.
- Whether sealed containers may be accepted and under what conditions.
- Authorized receiving roles and operating hours.
- Designated storage areas and available security controls.
- Whether custody is available during a stay, before arrival, or after departure.
- Maximum item size, quantity, declared-value policy, and capacity limits.
- Whether the property accepts items requiring special environmental conditions.
- Required item description, condition, and evidence.
- Guest acknowledgement and custody terms approved by Legal.
- Release verification and representative authorization.
- Retention, collection deadline, reminder, and unclaimed-property process.
- Incident, damage, loss, dispute, and escalation procedure.
- Any approved handling fee or deposit, if applicable.
- Staff training and shift handover requirements.

A property must not enable a custody category until it has the facilities, staffing, and approved procedures to manage it safely.

## 6. Acceptance Eligibility and Risk Review

At intake, authorized staff must:
1. Confirm the service and item category are permitted by property policy.
2. Confirm the person handing over the item is authorized to do so.
3. Identify the intended guest using approved identity and reservation procedures.
4. Explain the approved custody terms and obtain acknowledgement where required.
5. Record an objective description and visible condition.
6. Record a guest-declared value only if policy requires or permits it, clearly marked as declared and unverified.
7. Determine whether the item can be safely stored in an approved location.
8. Accept or refuse the item and record the decision.

Refuse or escalate items that are prohibited, unsafe, suspicious, unlawful to accept, beyond approved capacity, or incompatible with available storage.

Do not make assumptions about an item's contents, authenticity, ownership, or value.

## 7. Guest and Item Association

Associate each custody record with:
- A unique internal custody reference.
- The guest profile in Guest Identity (0079), where verified.
- The relevant reservation or stay in Reservations (0022), where applicable.
- The person physically handing over the item.
- The person entitled to retrieve it.
- Any separately authorized representative.
- The property and receiving point.

A guest profile, reservation, room number, or similar name alone does not prove that a person owns an item or is authorized to retrieve it.

For group stays, corporate bookings, shared rooms, or family travel, identify the actual depositor and authorized recipient rather than relying only on the lead guest.

## 8. Item Description and Condition Record

Capture only information needed to identify and safeguard the item:
- Item category and neutral description.
- Brand or model only when relevant and visible.
- Serial number or unique identifier only where appropriate and proportionate.
- Quantity and count of separately accepted items.
- Visible color, distinguishing marks, and external features.
- Visible condition at intake, including pre-existing damage.
- Packaging or seal condition, if applicable.
- Guest-declared value, if required, with explicit unverified status and currency.
- Intake date/time and receiving staff member.
- Optional photographs only where approved, necessary, proportionate, and consented to under policy.
- Guest acknowledgement and any approved custody terms reference.

Avoid recording unnecessary sensitive details. Do not photograph identity documents, payment cards, passwords, private screens, or personal content as a routine requirement.

Where the item is sealed or closed and accepted without inspection, record that it was not opened and that its contents were not verified.

## 9. Custody Reference and Identification

Each accepted custody record receives a unique, non-guessable internal reference. Each physical item or sealed group of items must be distinguishable through an approved tag, seal, container reference, or other controlled identifier.

The identifier must:
- Link to the custody record without exposing guest details.
- Avoid displaying room numbers or sensitive personal information.
- Remain attached or associated with the item while in custody.
- Be checked at every custody transfer and release.
- Not be reusable while a prior custody record remains active.

The system must not assume a specific label printer, barcode, QR code, RFID tag, safe, or locker is available. Those are property-level hardware decisions.

## 10. Custody Lifecycle

Support distinct and auditable states, such as:
1. Intake started.
2. Eligibility review pending.
3. Refused.
4. Accepted into custody.
5. Awaiting storage.
6. Stored and secured.
7. Guest acknowledgement pending.
8. Custody active.
9. Retrieval requested.
10. Retrieval authorization pending.
11. Retrieval approved.
12. Released to guest.
13. Released to authorized representative.
14. Collection cancelled.
15. Overdue or unclaimed.
16. Exception or discrepancy reported.
17. Damage or loss incident opened.
18. Transferred to Lost & Found (0064), where appropriate.
19. Closed.

Keep item custody status separate from reservation status, guest notification status, financial settlement, insurance status, and incident resolution.

## 11. Storage and Security Controls

Support property-configured storage locations, such as:
- Restricted-access custody room.
- Approved safe or vault.
- Individual controlled locker.
- Secured reception holding area.
- Other approved property facility.

Do not assume all properties have the same facilities or security grade.

Each configured storage location should define:
- Property and physical zone.
- Authorized roles and access rules.
- Capacity and permitted item categories.
- Availability and operating hours.
- Custody responsibility and shift handover process.
- Required dual-control or witness rules, if approved.
- Inspection and maintenance status where relevant.

The system should avoid exposing exact storage details to guests or unauthorized employees. Access must be restricted to staff with legitimate operational need.

No employee should remove an item from storage without a recorded custody event. Shared keys, codes, combinations, and other physical access secrets must not be stored in ordinary custody notes.

## 12. Chain of Custody

Every material custody event must record:
- Item/custody reference.
- Previous and new custody state.
- Date/time.
- Staff member performing the action.
- Staff member receiving or witnessing the transfer, where required.
- Origin and destination storage reference, with restricted visibility.
- Reason and relevant approval.
- Item/seal condition at transfer.
- Guest or representative acknowledgement, where applicable.

Support:
- Intake from guest.
- Transfer between authorized staff.
- Shift handover.
- Movement between approved storage locations.
- Retrieval from storage.
- Inspection of exterior condition without opening.
- Release to guest or authorized representative.
- Transfer to Lost & Found or another approved incident workflow.

A transfer must not silently overwrite the previous custodian. Preserve an append-only event history or equivalent tamper-evident audit record.

## 13. Guest Acknowledgement and Terms

Before accepting an item, present the current approved custody terms in an understandable format and capture acknowledgement where required.

The acknowledgement should identify:
- The accepted item or item group.
- The custody reference.
- The intake condition record.
- The declared-value status, if recorded.
- The approved collection process and hours.
- The collection deadline or holding policy.
- Any applicable approved charge or deposit.
- Relevant terms version and acknowledgement time.

Legal Affairs (0035) must approve liability wording and any disclaimer. The software must not invent legal terms, imply that a disclaimer overrides applicable law, or represent acknowledgement as proof of ownership or item value.

## 14. Guest Notifications and Retrieval Requests

Use Guest Communication & Messaging (0078) and Guest Portal (0053), where enabled and permitted, to:
- Confirm that an item has been accepted into custody.
- Provide the internal custody reference.
- Explain the approved retrieval procedure and hours.
- Allow the guest to request retrieval.
- Notify the guest of an approved exception or collection deadline.

Notifications must not reveal storage locations, security arrangements, or another guest's information.

Respect Guest Preferences, Privacy & Consent (0081). Avoid sending sensitive item descriptions or declared values through insecure channels.

A guest retrieval request is not itself authorization to release an item. Staff must complete the configured verification process.

## 15. Release to Guest

Before release:
- Verify the guest through the property's approved identity procedure.
- Match the custody reference and physical item identifier.
- Confirm the item's exterior condition and count.
- Record the staff member retrieving it from storage.
- Record the staff member releasing it.
- Obtain guest acknowledgement or signature where required.
- Record date/time and any discrepancy.
- Close the custody record only after the physical handover is confirmed.

Do not release based only on a room number, name, message, email address, or possession of a custody reference.

## 16. Release to an Authorized Representative

A representative may collect an item only where the guest has granted explicit, verifiable authorization and property policy permits it.

Record:
- The authorizing guest.
- The representative's identity using the approved minimum verification.
- Scope of authorization, including which item(s) and any expiry.
- Authorization method, date/time, and verification outcome.
- Staff approval where required.
- Representative acknowledgement at handover.

Do not accept an informal claim of family, corporate, tour-group, or personal relationship as authorization. Do not allow one guest's authorization to grant access to other guests' items.

## 17. Prohibited and High-Risk Items

Each property must maintain a Legal- and Security-reviewed prohibited-items policy. Categories may include:
- Weapons and ammunition.
- Explosives, flammable, toxic, corrosive, radioactive, or otherwise hazardous substances.
- Illegal goods or controlled substances.
- Perishable or biologically hazardous materials.
- Items requiring environmental controls the property cannot provide.
- Unlawfully held property or items with suspicious ownership.
- Items exceeding approved value, size, or quantity limits.
- Cash or financial instruments where the property has not explicitly approved handling procedures.

The system should support policy categories and refusal reasons without attempting to determine legality or safety automatically. Escalate uncertainty to Security (0021) and Legal (0035). Staff must not open suspicious containers to investigate them.

## 18. Damage, Loss, Tampering, and Disputes

Support incident records for:
- Missing item.
- Incorrect item or count.
- Visible damage.
- Broken or altered seal.
- Unauthorized access or movement.
- Disputed condition at intake or release.
- Disputed ownership or authority.
- Alleged theft or misconduct.
- Guest complaint or compensation request.

For an incident:
1. Preserve the original custody and transfer history.
2. Record objective facts, time, people involved, and visible evidence.
3. Restrict further movement except as directed by approved security procedure.
4. Notify the authorized supervisor and Security (0021).
5. Escalate legal, liability, and claim questions to Legal (0035).
6. Route any guest complaint through the approved complaint process.
7. Keep incident findings and financial resolution separate from the custody record.

Do not promise reimbursement, admit liability, or calculate compensation automatically. Finance and Legal own their respective decisions.

## 19. Overdue, Unclaimed, and Post-Departure Items

Each property must define collection deadlines, reminders, and escalation rules.

For items not collected:
- Notify the guest using permitted channels.
- Record reminder attempts and outcomes.
- Restrict access while the item remains in custody.
- Follow the approved policy for post-departure collection, authorized forwarding, or transfer.
- Transfer to Lost & Found (0064) only when it meets that module's unclaimed/lost-property criteria.
- Preserve the original custody history and a linked reference after transfer.

Do not automatically open, discard, sell, donate, destroy, or claim ownership of an uncollected item. Any disposal, sale, donation, or legally mandated transfer requires a separately approved lawful process and recorded authorization.

## 20. Fees, Deposits, Insurance, and Finance Boundaries

The property may choose to offer complimentary or paid custody only after business and legal approval.

Where charges or deposits are approved:
- Revenue & Rate Management (0024) owns approved pricing and terms.
- Approval Workflows (0004) govern required exceptions and waivers.
- Reservations & Front Office (0022) owns authorized guest folio charges.
- Finance (0023) owns invoices, payments, deposits, refunds, claims accounting, and reconciliation.
- Guest Billing & Payment Experience (0076) owns guest-facing payment interactions.

This module does not post ledger entries or mutate payment state.

A declared value is not an appraisal, verified replacement cost, insured value, or accepted liability limit. The platform must not imply insurance coverage. Any insurance product, policy, limit, exclusion, or claim workflow requires separate insurer, broker, Legal, and Finance review.

## 21. Reporting and Operational Oversight

Potential reports:
- Items currently held by property.
- Items by category and custody location.
- Custody intake, transfers, releases, and representative collections.
- Overdue and unclaimed items.
- Storage capacity and category restrictions.
- Custody events missing required acknowledgements.
- Open damage, loss, tampering, and dispute incidents.
- Chain-of-custody exceptions and shift handover discrepancies.
- Handling charges and deposits sourced from Finance.

BI & Executive Reporting (0043) owns official KPI definitions. Reports must distinguish accepted custody from a guest's mere request, and must distinguish item release from financial or incident closure.

## 22. Audit, Privacy, and Retention

- Apply least-privilege access by company, property, role, assignment, and legitimate operational need.
- Audit viewing of sensitive custody records and every material custody event.
- Preserve the original item description, condition, declared-value status, acknowledgements, and custody history.
- Restrict photographs and personal identifiers to approved necessity and retention rules.
- Do not record device passwords, PINs, or private content.
- Avoid exposing sensitive item descriptions in notifications, exports, or broad dashboards.
- Define retention and deletion rules with Legal, Privacy, and Security before implementation.
- Preserve records subject to an authorized dispute, investigation, or legal hold.
- Do not allow users to erase or silently rewrite custody evidence.

## 23. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Accounts (0080), Preferences & Consent (0081).
- Reservations & Front Office (0022), Guest Portal (0053), Guest Communication (0078).
- Luggage & Baggage Services (0090), Guest Package Receiving (0093), Postal Mail (0094).
- Lost & Found (0064), Security & Safety (0021), Guest Complaints (0063), Guest Relations & CRM (0020).
- Central Document & Records Management (0014), Legal Affairs (0035), Information Security & Privacy (0045).
- Approval Workflows (0004), Revenue & Rate (0024), Finance (0023), Guest Billing (0076), BI (0043), Integrations/API Management (0041).

Use stable references and approved interfaces. Do not duplicate guest identity, reservation, accounting, payment, incident, legal, or lost-property records.

## 24. Open Decisions for Later Discovery

1. Which property types and pilot property locations will offer custody?
2. Which item categories are accepted, restricted, or prohibited?
3. Are sealed containers accepted, and what exact conditions apply?
4. What storage facilities and security controls exist at the pilot property?
5. Are declared values collected, and what limits or evidence are required?
6. Are photographs necessary for any categories, and what consent and retention rules apply?
7. Which roles may accept, access, transfer, and release items?
8. Is dual control or a witness required for selected categories?
9. What identity-verification and representative-authorization process is appropriate?
10. What custody terms and liability language will Legal approve?
11. What are the collection deadline, reminders, post-departure process, and Lost & Found transfer criteria?
12. Are custody fees or deposits permitted, and what approvals apply?
13. Does any property require lockers, safes, barcode labels, or other hardware?
14. What retention periods apply to custody records, photographs, and acknowledgements?
15. What incident, insurance, and claims process is approved by Legal, Security, and Finance?

## 25. Approval Boundary

This document records approved product direction only. It does not authorize acceptance of any new item category, custody service launch, insurance coverage, liability terms, hardware procurement, provider onboarding, financial commitments, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 26. Acceptance Principles

Later design and implementation must demonstrate that:
1. Every accepted item has a unique internal custody reference.
2. Acceptance is limited to categories and conditions approved by the property.
3. Guest identity, depositor identity, and retrieval authority are separately verified.
4. Item descriptions and condition records are objective and proportionate.
5. Sealed or closed items are not routinely opened or inspected.
6. Every material custody transfer is attributable, timestamped, and auditable.
7. Storage access is restricted and no physical movement is silently omitted.
8. Release requires verified guest or explicitly authorized representative approval.
9. Exceptions preserve original evidence and escalate to Security and Legal as appropriate.
10. Unclaimed property is transferred to Lost & Found only under its approved criteria.
11. Declared value is not misrepresented as appraisal, insurance, or liability acceptance.
12. Financial charges, deposits, refunds, and claims remain with their owning modules.
13. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
14. No implementation or production activity occurs without separate approval.
