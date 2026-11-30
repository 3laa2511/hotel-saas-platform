# 0103 — Guest In-Room Entertainment & Gaming Equipment Management

- **Status:** Approved product decision
- **Decision area:** Guest-facing supplementary entertainment equipment and gaming devices supplied by the hotel
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group catalogues, assigns, prepares, provides, supports, retrieves, and maintains supplementary in-room entertainment and gaming equipment supplied by a property for guest use.

Examples may include game consoles, controllers, charging docks, selected media players, adapters, and approved accessories. Availability depends on the actual equipment and the property's approved service offering.

This module covers the guest service and custody lifecycle of such equipment. It does not replace the television/channel/content service, the broader smart-room platform, the central asset register, IT endpoint management, or the hotel's general inventory and procurement functions.

## 2. Relationship to Existing Modules

- **0099 Guest Television & In-Room Entertainment Management:** owns room television endpoints, channel line-ups, licensed content, welcome/information screens, and TV-session reset. This module covers supplementary gaming/entertainment equipment and its guest-use lifecycle. TV and content entitlements remain with 0099.
- **0071 Guest In-Room Technology & Smart Room Management:** owns the broader smart-room device capability model and integration boundaries. This module defines the guest service, assignment, custody, and operational workflow for the equipment in scope.
- **0015 Asset & Maintenance Management:** owns the authoritative physical asset register, maintenance schedules, work orders, repairs, and asset lifecycle.
- **0029 IT & Communications Management:** owns network infrastructure, approved network access, software/device management, and technical support infrastructure.
- **0017 Inventory & Warehouse Management:** owns stock balances, receiving, transfers, and inventory movements for stocked consumables or accessories where applicable.
- **0019 Housekeeping & Room Readiness:** owns room cleaning and readiness workflows.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, room moves, check-in, and check-out.
- **0020 Guest Relations & CRM:** owns guest relationship records and service history.
- **0079 Guest Identity & Party Management:** owns canonical guest identity and party roles.
- **0081 Guest Preferences, Privacy & Consent:** governs applicable privacy notices, consent, guest preferences, and personal-data processing.
- **0021 Security & Safety Management:** owns security incidents, restricted-area procedures, and safety escalation.
- **0023 Finance & Accounting:** owns authoritative charges, deposits where approved, refunds, write-offs, and accounting entries.
- **0041 Integrations & API Management:** governs approved device/provider interfaces and credentials.
- **0045 Information Security & Privacy:** governs security controls, access, audit, classification, and retention.

No module may duplicate another module's authoritative records or silently assume its responsibilities.

## 3. Scope

The service may support property-provided supplementary equipment such as:
- Game consoles and approved gaming devices.
- Controllers, charging docks, and approved peripherals.
- Selected standalone media players or streaming accessories when not already governed as part of the TV service.
- Adapters, cables, headsets, and other approved accessories.
- Equipment bundles or kits offered to a guest.
- Loan equipment that is stored centrally and delivered to a room.

The property decides which categories are offered. Do not assume that every room contains a console, that every property provides gaming equipment, or that every accessory is available for loan.

## 4. Equipment Catalogue and Capability Record

Maintain a service catalogue describing equipment that a property is authorized to offer. Relevant information may include:
- Stable equipment category and model reference.
- Guest-facing name and description.
- Supported functions and compatible accessories.
- Property and eligible room types.
- Whether the item is permanently installed, room-assigned, or loanable.
- Setup, usage, safety, and return instructions.
- Age or content restrictions where applicable and legally reviewed.
- Availability state and service eligibility.
- Cleaning and hygiene requirements.
- Support and escalation instructions.

The catalogue must distinguish a product category from an individual physical unit. It must not claim compatibility or capabilities that have not been verified.

## 5. Physical Equipment and Custody

Each individually tracked unit should reference its authoritative asset record in 0015 and may include:
- Internal equipment reference or asset tag.
- Serial number where operationally necessary.
- Model and category.
- Owning property and storage location.
- Current room or custody location.
- Included accessories and kit contents.
- Condition and operational state.
- Assignment and movement history.
- Cleaning, inspection, and maintenance status.
- Warranty or supplier reference where available.

Do not create a competing asset register. The service may keep operational assignment and guest-service references while 0015 remains authoritative for the physical asset lifecycle.

For low-value accessories that are managed as stock rather than individually serialized assets, use Inventory (0017) policies instead of forcing individual asset records.

## 6. Service Offering and Availability

Properties may define:
- Equipment available by property or room type.
- Whether equipment is standard in a room or available on request.
- Loan periods and operating hours.
- Quantity available for loan.
- Guest eligibility and applicable restrictions.
- Delivery and collection arrangements.
- Cleaning and inspection turnaround.
- Temporary suspension due to maintenance, safety, or stock shortage.

Availability must be derived from current assignments, service status, and inventory/asset information. A request is not a confirmed booking until the property has reserved or assigned an available unit.

Do not promise equipment that is unavailable, unverified, or incompatible with the destination room.

## 7. Guest Request and Fulfilment Lifecycle

Where the property offers equipment on request, support a controlled lifecycle such as:
1. Guest views eligible equipment and service instructions.
2. Guest submits a request for a room and stay.
3. The system checks eligibility and availability.
4. Authorized staff confirm or decline the request.
5. Staff pick and inspect the equipment and included accessories.
6. Staff record dispatch/delivery and custody handover.
7. Guest receives setup and safe-use instructions.
8. Staff retrieve or receive the equipment at the end of the service period.
9. Staff inspect, clean, reset, and return the unit to available stock or asset location.
10. Exceptions are routed to the responsible department.

The exact statuses and service-level targets are property-configurable. Do not treat a guest request as proof of delivery or successful handover.

## 8. Room Assignment and Stay Lifecycle

- Associate equipment assignments with the relevant property, room, and stay.
- Validate room eligibility and compatibility before delivery.
- At room move, explicitly decide whether the equipment follows the guest, is collected, or is replaced by another compatible unit.
- At check-out, identify all equipment and accessories that must be returned or inspected.
- Do not automatically mark an item returned solely because the guest checked out.
- Prevent an unreturned item from silently becoming available for another guest.
- Coordinate cleaning and room readiness with Housekeeping (0019).
- Reservations & Front Office (0022) remains authoritative for room assignment and stay status.

For permanently installed room equipment, track serviceability and room association without creating a fictitious loan/return transaction.

## 9. Setup, Compatibility, and Guest Instructions

Provide concise, property-approved instructions for:
- Powering on and shutting down.
- Selecting the correct TV input where applicable.
- Pairing or connecting supported controllers and accessories.
- Charging and safe storage.
- Using approved guest accounts or guest modes.
- Requesting technical assistance.
- Returning equipment and all included accessories.

Do not expose engineering credentials, administrative menus, staff network credentials, or privileged device settings to guests.

Compatibility must be verified for the actual room setup, display, ports, network policy, and equipment model. Do not assume a device will work with every television or room configuration.

## 10. Accounts, Sessions, and Guest Data

Where a device supports guest accounts, profiles, streaming accounts, online gaming, or saved sessions:
- Prefer a property-managed guest mode or temporary profile where technically supported.
- Do not ask guests to disclose passwords to staff.
- Do not store guest passwords, authentication tokens, payment credentials, or private account secrets in ordinary service records.
- Explain account sign-in and sign-out responsibilities clearly.
- Provide an approved reset, sign-out, and data-clear procedure before equipment is assigned to another guest.
- Record completion of the reset checklist without recording the guest's credentials or private content.
- Escalate devices that cannot be safely reset or whose prior session remains accessible.
- Do not inspect personal messages, saved media, browsing history, or other private guest content as part of routine servicing.

The property must review third-party account terms and licensing before offering shared or property-managed accounts.

## 11. Content, Licensing, and Usage Policy

- Offer only content, games, and services that the property is authorized to provide.
- Respect applicable age ratings, parental controls, regional restrictions, and licensing terms.
- Do not imply that a subscription or game purchase is included unless the property has confirmed that entitlement.
- Do not permit unauthorized purchases using a previous guest's account or payment method.
- Do not enable unrestricted purchasing or account changes on shared property devices.
- Property rules and guest instructions must clearly identify any limits, charges, or exclusions.
- Legal Affairs (0035) and the responsible business owner must review licensing and contractual obligations where needed.

No game publisher, console ecosystem, streaming provider, or content subscription is selected by this decision.

## 12. Charges, Deposits, and Damage

The service may identify a chargeable service or a potential damage/loss incident, but it must not create accounting entries directly.

- Finance (0023) owns approved tariffs, guest billing, deposits, refunds, adjustments, write-offs, and ledger entries.
- Any rental or service fee must be disclosed and approved before the guest accepts the service.
- A deposit or pre-authorization is not assumed and requires a separate approved policy and payment capability.
- Damage, missing accessories, or non-return must be recorded with evidence and reviewed under property policy.
- Do not automatically charge a guest based solely on an unverified staff note or automated device signal.
- Disputes and damage claims require an authorized review and documented decision.
- Any accepted charge must be handed to the appropriate Finance/folio workflow with traceable source references.

## 13. Cleaning, Hygiene, and Safety

Define cleaning and inspection requirements appropriate to each equipment category, especially controllers, headsets, and shared accessories.

- Record cleaning/inspection completion where required.
- Quarantine equipment that is damaged, contaminated, unsafe, or incomplete.
- Do not return quarantined equipment to available status until cleared by an authorized person.
- Provide safe power, cable management, ventilation, and handling instructions.
- Do not allow damaged power supplies, exposed wiring, swollen batteries, or overheating equipment to be issued.
- Do not leave loose cables or equipment in a way that creates avoidable trip or access hazards.
- Follow manufacturer instructions and property safety procedures.

Safety incidents are escalated to Security & Safety (0021) and the responsible technical/maintenance team.

## 14. Faults, Maintenance, and Technical Support

Support reports may include:
- Device will not power on.
- Controller or accessory missing or not pairing.
- Display or audio connection failure.
- Network or online service unavailable.
- Device overheating, damaged, or unsafe.
- Account/session not reset.
- Game or content entitlement unavailable.
- Equipment missing, incomplete, or not returned.
- Device incompatible with the assigned room.

0015 owns physical asset maintenance and work orders. 0029 owns network and technical infrastructure support. The service should retain the guest request and assignment context and link to the authoritative support/work-order record.

A faulty or unverified unit must not be advertised as available. Record diagnosis, repair, replacement, testing, and return-to-service status.

## 15. Security and Network Boundaries

- Guest devices must use approved network segmentation and access policies.
- Do not connect guest equipment to staff, payment, property-management, or restricted operational networks.
- Do not expose internal network credentials or administrative device interfaces.
- Use approved updates and configuration procedures.
- Restrict remote administration to authorized IT personnel.
- Do not install unapproved monitoring software or collect guest gameplay, browsing, or communications data.
- Any telemetry must be limited to necessary operational health and security data under approved policy.
- Keep device access and configuration changes auditable.

## 16. Loss, Non-Return, and Disputes

For equipment or accessories not returned:
- Preserve the assignment and handover evidence.
- Contact the guest through approved channels and follow property procedures.
- Record item identity, last confirmed custody, timestamps, and investigation status.
- Escalate suspected theft or security incidents to authorized staff.
- Do not make automatic accusations or charges.
- Resolve financial treatment through Finance (0023).
- Update the asset or inventory record through its owning module after an authorized outcome.

The process must distinguish a missing accessory, an incomplete kit, a damaged return, a guest dispute, and a confirmed loss.

## 17. Reporting

Authorized operational reports may include:
- Equipment catalogue and offering by property.
- Available, assigned, in-use, cleaning, quarantined, and maintenance states.
- Guest requests, fulfilment time, and outstanding collections.
- Equipment utilization and loan frequency.
- Missing or damaged accessories and unresolved disputes.
- Cleaning/reset checklist completion.
- Device faults, downtime, and maintenance backlog.
- Cost and charge summaries using Finance-owned data.

BI & Executive Reporting (0043) owns official KPI definitions. Avoid collecting or reporting individual guest gameplay or content-consumption behavior.

## 18. Integrations and Source-of-Truth Boundaries

Potential integrations may include approved device-management or console-management capabilities, but no provider or protocol is selected.

- 0004 Approval Workflows: approval of exceptions and policy changes where required.
- 0015 Asset & Maintenance: physical asset identity, maintenance, and repair.
- 0017 Inventory & Warehouse: stocked accessories and inventory movement.
- 0019 Housekeeping & Room Readiness: room cleaning and readiness.
- 0021 Security & Safety: incidents and safety escalation.
- 0022 Reservations & Front Office: room and stay context.
- 0023 Finance & Accounting: charges, deposits, refunds, and accounting.
- 0029 IT & Communications: network, device administration, and technical support.
- 0035 Legal Affairs & Contract Management: licensing and contractual review.
- 0041 Integrations & API Management: approved external interfaces.
- 0043 BI & Executive Reporting: official KPI definitions.
- 0045 Information Security & Privacy: security, access, audit, and retention.
- 0071 Guest In-Room Technology: broad smart-room capability model.
- 0079 Guest Identity & Party Management: canonical guest identity.
- 0081 Guest Preferences, Privacy & Consent: guest data and privacy rules.
- 0099 Guest Television & In-Room Entertainment: television endpoints, channels, and licensed TV content.

## 19. Explicit Exclusions

This decision does not authorize:
- Replacing or duplicating the TV, channel, or content platform in 0099.
- Replacing the broader smart-room platform in 0071.
- Replacing the authoritative asset register or maintenance workflows in 0015.
- Replacing inventory and warehouse controls in 0017.
- A public gaming lounge, arcade, or third-party marketplace.
- Unlicensed games, content, subscriptions, or account sharing.
- Storing guest passwords, payment credentials, private messages, or personal content.
- Guest access to staff networks or administrative device settings.
- Unapproved gameplay monitoring, browsing-history collection, cameras, or microphones.
- Automatic damage charges, deposits, or financial postings.
- Selection or procurement of any console, accessory, provider, or subscription.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, provider onboarding, production configuration, deployment, or launch.

## 20. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, Front Office, Housekeeping, IT, Engineering, Security, Finance, Legal, and Privacy must decide:
1. Whether the pilot property offers any supplementary gaming/entertainment equipment.
2. Which device categories, models, accessories, and room types are supported.
3. Which units are permanently installed and which are loan equipment.
4. Whether guests request equipment through the guest portal, Front Office, or another approved channel.
5. How availability, reservation, delivery, handover, retrieval, and return are confirmed.
6. Which staff roles may assign, collect, inspect, quarantine, and reset equipment.
7. What setup, cleaning, hygiene, and safety checks apply to each device category.
8. Which guest account modes, reset procedures, and privacy safeguards are technically supported.
9. Which games/content/subscriptions are licensed and what age or purchase restrictions apply.
10. Whether any fees or deposits are offered and how Finance approves and processes them.
11. How damage, missing accessories, non-return, and disputes are investigated and resolved.
12. Network segmentation, update, and remote-support requirements.
13. How asset and accessory records are maintained by 0015 and 0017.
14. What evidence is required before a device is considered available and ready for another guest.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize equipment procurement, licensing, account sharing, network changes, device-management onboarding, financial charges or deposits, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate technical, operational, safety, legal, privacy, security, and financial review as applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. The service catalogue distinguishes equipment categories from individual physical units.
2. Physical assets and maintenance remain authoritative in 0015; stock accessories remain governed by 0017 where applicable.
3. Equipment availability reflects current assignment, condition, cleaning, and maintenance state.
4. Guest requests are distinct from confirmed assignment, delivery, handover, retrieval, and return.
5. Room moves and check-out do not silently release equipment or erase custody responsibility.
6. Guest credentials and private content are not stored in ordinary service records.
7. Shared devices have an approved sign-out/reset and inspection process before reassignment.
8. Content licensing, age restrictions, and purchase controls are reviewed before offering devices to guests.
9. Guest equipment is isolated from restricted operational networks.
10. Damage, loss, and non-return require documented human review; no automatic charge is created.
11. Faulty, unsafe, incomplete, or unverified equipment cannot be represented as available.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
