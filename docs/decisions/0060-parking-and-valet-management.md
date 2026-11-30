# 0060 — Parking & Valet Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a shared capability to manage parking facilities, vehicle access permissions, parking occupancy, guest and staff parking, and valet operations across the company's properties. The module supports property-level execution with central standards, oversight, and reporting.

The capability is configurable because not every property will have the same parking capacity, layout, operating hours, services, or valet model.

## 2. Operating model

- Head Office may define common policies, data standards, and reporting.
- Each property configures and operates its own parking facilities within approved company policies.
- Parking facilities may be owned, leased, shared, or operated by an approved external provider; ownership and operating arrangements must be recorded rather than assumed.
- Access to parking data and actions is scoped by company, property, facility, role, and operational responsibility.
- Central visibility does not automatically grant unrestricted access to guest or vehicle data.

## 3. Parking facility and space catalogue

- Register parking facilities by property, including outdoor lots, covered garages, basements, designated zones, floors, and sections.
- Model spaces or capacity pools according to the facility's actual operating method.
- Support configurable space attributes such as vehicle class, accessible parking designation, EV charging availability, reserved use, height/size restrictions, and operational restrictions.
- Record capacity, operating hours, entrances/exits, directions, and relevant safety information.
- Support temporary closure or restriction of a zone/space for maintenance, events, safety, or operational reasons.
- Preserve facility and capacity history so reports can explain changes over time.
- Do not assume every parking space requires an individual sensor or a uniquely numbered bay.

## 4. Vehicle records and access permissions

- Record vehicle details only to the extent needed for parking and access operations, such as registration plate, vehicle type, make/model or descriptive identifier when useful, and associated guest, employee, visitor, supplier, or reservation reference.
- Support temporary and recurring access permits with effective dates, permitted facility/zone, purpose, and approval status.
- Support guest, employee, visitor, contractor, supplier, event, and authorized service-vehicle categories.
- Permit authorized staff to record arrival and departure events manually or through a separately approved access-control integration.
- Maintain a traceable history of permit issuance, amendment, revocation, and access events.
- Apply data minimization and retention rules to vehicle registration and movement records.
- Do not create a general-purpose people or vehicle surveillance system.

## 5. Guest parking and reservation linkage

- Link parking requests or entitlements to the relevant guest and reservation where applicable.
- Support advance requests, arrival-time coordination, expected duration, and property-specific parking instructions.
- Distinguish a parking request, a confirmed space reservation, an issued permit, and an actual vehicle arrival.
- If a property offers guaranteed parking reservations, availability and capacity must be protected against concurrent allocation.
- A parking allocation must not change or confirm a room reservation.
- Complimentary or package-included parking eligibility must be read from authorized Revenue & Rate, Reservations, or package entitlement data.
- Guest-facing parking instructions may be shown through the Guest Portal and approved communications channels.

## 6. Parking occupancy and operations

- Provide a current operational view of vehicles checked into each facility or zone, based on recorded events and available integrations.
- Track space or capacity allocation, entry time, exit time, current occupancy, and exceptions.
- Support manual entry/exit recording for properties without automated gates or sensors.
- Clearly label manually entered, sensor-derived, and access-system-derived information.
- Provide configurable workflows for full capacity, unauthorized parking, overstays, misplaced vehicles, blocked spaces, and temporary closures.
- Reconcile unresolved or conflicting entry/exit records through an authorized correction workflow with reasons and audit history.
- Do not claim real-time occupancy where the property relies on delayed or manual updates.

## 7. Valet operations

- Support valet ticket or claim-reference issuance and retrieval.
- Record vehicle handover, received condition notes, keys custody, parking location, valet staff assignment, and return request.
- Track the valet workflow, such as requested, vehicle received, parked, retrieval requested, retrieving, ready for handover, handed back, and exception.
- Record timestamps and responsible staff at handover stages.
- Support condition notes and optional evidence attachments under approved privacy and retention rules.
- Record key custody and transfers between authorized staff.
- Support lost ticket, key, damage allegation, delayed retrieval, and other exception workflows.
- Valet staffing, employee records, and attendance remain owned by HR and relevant workforce modules.
- Vehicle ownership, maintenance, insurance, and fleet lifecycle remain owned by Asset & Maintenance and Transportation & Fleet where applicable.

## 8. Fees, payments, and financial handoff

- Support configurable parking fee rules such as hourly, daily, event-based, overnight, subscription/permit, or complimentary use where the property approves them.
- Rates, taxes, discounts, package inclusions, and commercial conditions must be sourced from or approved through Revenue & Rate Management and Finance governance.
- The module may calculate an operational charge quote, but it must not create an independent accounting ledger.
- Authorized parking charges for in-house guests may be submitted to the Reservations/Folio workflow with idempotent source references.
- Walk-in or non-resident parking charges must use an approved POS/payment workflow.
- Finance remains authoritative for payment capture, cash/bank settlement, refunds, taxes, and accounting entries.
- Distinguish charge created, charge posted, payment received, and settlement reconciled.
- No payment provider, tax regime, fee schedule, or currency is selected by this decision.

## 9. Violations, incidents, and vehicle damage

- Record parking violations such as unauthorized use, prohibited-zone parking, expired permits, obstruction, or overstay.
- Support warning, review, escalation, and resolution workflows according to approved property policy.
- Record reported vehicle damage, loss, theft concerns, accidents, and safety incidents with restricted access.
- Link security incidents to Security & Safety Management rather than duplicating the incident investigation record.
- Route claims and disputes to Risk & Insurance and Legal Affairs where appropriate.
- The module must not automatically impose legal penalties, determine liability, or make insurance coverage decisions.

## 10. EV charging and special facilities

- Allow properties to catalogue EV charging bays and equipment, connector/type information, availability state, and operational restrictions when relevant.
- Track charging session references or usage readings only where the property has an approved operational process or integration.
- Equipment inventory, maintenance, energy consumption, and utility cost records remain with Asset & Maintenance and Facilities & Energy Management.
- No EV charging network, payment provider, hardware vendor, or remote charger-control integration is assumed.
- Accessible parking and other designated spaces must follow property policy and applicable legal requirements after validation.

## 11. External parking operators and suppliers

- Support facilities operated by approved third-party parking or valet providers.
- Supplier identity, qualification, contracts, insurance evidence, and performance are linked to Partner & Vendor Relationship Management, Legal, Procurement, and Risk as applicable.
- Define operational responsibilities and handover evidence for company staff and external operators.
- External operators receive only the minimum authorized access needed to perform contracted duties.
- No external provider portal, integration, or data-sharing arrangement is approved automatically by this decision.

## 12. Reports and dashboards

Provide permission-aware reporting for:
- Parking capacity and occupancy by property, facility, zone, and time period.
- Vehicle entries, exits, duration, and unresolved access records.
- Guest, employee, visitor, supplier, and event parking usage.
- Advance requests, allocations, permit utilization, and no-shows.
- Valet volume, retrieval time, handover exceptions, and service performance.
- Parking revenue and charge/payment reconciliation references.
- Violations, incidents, damage reports, and corrective actions.
- EV charging facility usage where reliable data exists.

Business Intelligence & Executive Reporting owns official KPI definitions, formulas, versioning, and consolidated reporting. Reports must distinguish recorded facts from estimates and identify missing or stale data.

## 13. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest identity and preferences | Guest Relations & CRM |
| Reservation and guest stay | Reservations & Front Office |
| Parking fees, packages, commercial rules | Revenue & Rate Management |
| Folio charges and guest checkout | Reservations & Front Office |
| Payment, settlement, accounting | Finance & Accounting |
| Vehicle, driver, trip, and fleet lifecycle | Transportation & Fleet Management |
| Vehicle/parking equipment maintenance | Asset & Maintenance Management |
| Security incidents and access governance | Security & Safety Management |
| Supplier and operator relationships | Partner & Vendor Relationship Management |
| Contracts and legal matters | Legal Affairs & Contract Management |
| Energy readings and utility costs | Facilities & Energy Management |
| Official KPIs and reports | Business Intelligence & Executive Reporting |

This module owns parking facility configuration, parking permits, parking occupancy records, valet workflow records, and related operational handoffs. It must not duplicate the authoritative records listed above.

## 14. Permissions, privacy, and audit

- Enforce authorization server-side for all views, actions, exports, and integrations.
- Apply least privilege and property/facility scope.
- Restrict vehicle movement history, incident evidence, and guest-linked records to authorized roles.
- Record significant permit changes, manual corrections, overrides, valet handovers, and financial handoffs with actor, timestamp, and reason where appropriate.
- Protect attachments and evidence using private storage and approved access controls.
- Apply approved privacy notices, purpose limitation, retention, deletion, and legal-hold rules.
- Do not store payment card data, access-control secrets, or unrelated sensitive personal information in this module.

## 15. User experience and delivery

- All workflows are part of the same responsive Web Application used on desktop, tablet, and mobile browsers.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide role-specific parking operations queues, clear facility/zone context, accessible controls, Arabic/English support, and RTL/LTR layouts consistent with the platform UX decision.
- Where a property uses physical gates, ticket printers, cameras, sensors, or access terminals, those devices remain external systems unless a separately approved integration is implemented.

## 16. Explicit exclusions

- A fleet-management, driver-management, or trip-dispatch replacement.
- A public parking marketplace or city-wide parking discovery platform.
- Unapproved automatic number-plate recognition, facial recognition, or continuous tracking.
- Unapproved CCTV streaming, recording, or surveillance features.
- Automatic legal penalties or liability determinations.
- A separate payment processor, accounting ledger, or tax engine.
- Assumed real-time sensor/gate integrations or EV charger control.
- Native mobile applications.
- Unapproved external operator access or data sharing.

## 17. Open decisions for later validation

- Which properties have parking facilities, and what are their layouts and capacities?
- Which facilities are company-operated, leased, shared, or outsourced?
- Is parking included for all guests, selected room/rate plans, or charged separately?
- Which guest and employee vehicle data is operationally necessary?
- Do properties need guaranteed parking reservations, or only arrival-time allocation?
- What permit categories, durations, approval roles, and access rules are required?
- Is valet offered at the pilot property, and what is its staffing and key-custody procedure?
- Which physical gates, ticketing systems, sensors, cameras, or access-control vendors exist?
- Are any integrations required, and what legal/privacy/security assessments apply?
- What fee models, currencies, tax rules, discounts, and folio/POS handoffs are approved?
- What are the incident, damage, dispute, evidence, and retention procedures?
- Are EV charging facilities present, and what operational data can reliably be obtained?
- Which occupancy, utilization, revenue, and service KPIs should be adopted?

These remain open; this decision does not invent capacity, prices, legal rules, providers, or service commitments.

## 18. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production data access, physical-device integrations, provider contracts, payment processing, or deployment. Those require separate planning, review, and explicit approval.
