# 0106 — Guest In-Room Drinking Water & Water Dispenser Management

- **Status:** Approved product decision
- **Decision area:** Guest-room drinking water provision, dispensers, filtration equipment, replenishment, hygiene, and verified quality records
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group plans, provides, replenishes, inspects, cleans, and maintains drinking water offered to guests in rooms and accommodation units.

The capability may cover sealed bottled water, approved refillable containers, room-level water dispensers, filtration equipment, and related guest instructions where these facilities are actually provided by the property.

The system must distinguish operational availability from verified water quality. A record that water is present, a dispenser is powered on, or a filter has been replaced is not by itself proof that water is safe or suitable to drink.

## 2. Scope

Depending on the property, the module may coordinate:
- Complimentary bottled drinking water.
- Paid bottled drinking water where explicitly offered and approved.
- Refillable water containers and their controlled handling.
- Room-level drinking water dispensers.
- Point-of-use filtration equipment and replaceable filters.
- Water replenishment tasks and service requests.
- Cleaning and sanitization schedules for dispensers and reusable containers.
- Filter replacement schedules, usage limits, and service records.
- Water source references and approved quality test records.
- Out-of-service restrictions, maintenance requests, and guest notifications.
- Guest-facing instructions for using available drinking water facilities.

Not every property or room is assumed to have a dispenser, filter, refill station, or identical water supply arrangement.

## 3. Relationship to Existing Modules and Source of Truth

- **0104 Guest In-Room Refreshments & Welcome Amenities:** owns the broader welcome-amenity and room-refreshment coordination. Bottled water may be included in a welcome amenity plan, but its water-specific source, quality, dispenser, filter, and hygiene controls are governed here. Avoid duplicate amenity tasks or stock ledgers.
- **0018 Food & Beverage Management:** owns F&B outlets, POS/KDS, room service, minibar, beverage service, and any F&B-managed bottled-water sale or consumption workflow. Where water is sold through minibar/POS, 0018 remains authoritative for the sale and consumption event.
- **0017 Inventory & Warehouse Management:** owns bottled-water stock, containers, filters where stocked, receipts, issues, transfers, counts, batches, expiry where applicable, and valuation policy.
- **0015 Asset & Maintenance Management:** owns durable dispensers, filtration units, plumbing equipment where registered, maintenance plans, work orders, repairs, and asset lifecycle.
- **0019 Housekeeping & Room Readiness:** owns room cleaning, room setup, inspection, and readiness. Dispenser cleaning and room-level setup must be coordinated through approved Housekeeping workflows.
- **0026 Facilities & Energy Management:** owns building water infrastructure, water meters, utility readings, consumption allocation, and building-level water quality/utility coordination where applicable.
- **0021 Security & Safety Management:** owns safety incident escalation and emergency response.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, room moves, check-in, and check-out.
- **0016 Procurement & Supplier Management:** owns suppliers, purchasing, purchase orders, and supplier invoice workflows.
- **0023 Finance & Accounting:** owns approved guest charges, folios, taxes, refunds, and accounting entries.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and relevant SOP governance.
- **0038 Government Relations & Regulatory Compliance:** owns regulatory obligation records and authority interactions.
- **0041 Integrations & API Management:** governs approved integration contracts, retries, and external-system boundaries.
- **0045 Information Security & Privacy:** governs access, security, audit, and retention.

This module must not create duplicate authoritative inventory, asset, F&B sales, financial, or building-utility records.

## 4. Property and Room Configuration

Each property may configure:
- Drinking water provision method by room type or individual unit.
- Whether water is complimentary, package-included, or chargeable.
- Approved water products, container types, and serving sizes.
- Dispenser and filtration equipment actually installed.
- Refill and replenishment frequency.
- Cleaning and sanitization procedures.
- Filter type, replacement interval, rated capacity, and manufacturer instructions where verified.
- Water source references and applicable testing requirements.
- Guest-facing instructions, notices, and service contact details.
- Applicable room-level restrictions and out-of-service conditions.
- Effective dates, policy versions, and approval history.

A template may define a standard setup, but actual equipment and water provision must be verified for each room or unit.

## 5. Water Provision and Classification

Every provision method must have a clear operational and commercial classification:
- Complimentary sealed bottled water.
- Complimentary refill from an approved and verified source.
- Water included through an approved rate plan, package, or contract.
- Paid bottled water or other approved chargeable water service.
- Temporary restriction or suspension of a provision method.

Do not assume an item is free because it is placed in the room. Do not charge a guest unless the price and charging basis were disclosed and accepted or are covered by a valid agreement and approved policy.

The module does not own pricing, taxes, or accounting treatment.

## 6. Water Source and Quality Evidence

For each property-level drinking water source, maintain references to the available authoritative evidence, which may include:
- Source type, such as sealed supplier product, municipal supply, approved treated supply, or another property-approved source.
- Source or supplier identity and relevant approval records.
- Treatment and filtration configuration where applicable.
- Sampling and laboratory test records where required.
- Test date, sample point, tested parameters, result, units, laboratory or responsible authority, and validity/next-test date where supplied.
- Applicable standard or acceptance criteria as confirmed by qualified personnel.
- Restrictions, advisories, corrective actions, and clearance records.

Important controls:
- Do not invent water-quality thresholds or legal standards.
- Do not mark water as certified or safe based only on a staff checkbox.
- Do not treat an expired, missing, incomplete, or failed test as a passing result.
- Do not infer that a filter removes a particular contaminant unless verified documentation for that exact model and operating conditions supports the claim.
- Water quality decisions must be made by qualified property, laboratory, engineering, or regulatory personnel as applicable.
- If credible evidence indicates contamination or a quality concern, the affected source or equipment must be restricted under approved safety procedures until cleared by an authorized person.

## 7. Bottled Water Handling

Where bottled water is provided:
- Record the approved product, supplier, size, packaging, and applicable batch/expiry information.
- Keep sealed products protected from contamination, heat, and improper storage according to supplier guidance and property SOPs.
- Use inventory-controlled receiving and issue processes.
- Record placement or replenishment as an operational event without assuming consumption.
- Distinguish complimentary, package-included, and paid items.
- Handle damaged, opened, leaking, expired, recalled, or suspect products through the approved quarantine and disposal workflow.
- Where sold through minibar or POS, the authoritative sale and consumption record remains in 0018.

## 8. Dispensers and Reusable Containers

Where a property provides a dispenser or refillable container:
- Record the equipment reference, location, model/capacity where known, and actual supported capabilities.
- Maintain approved cleaning, sanitization, inspection, and maintenance procedures.
- Track reusable container identity or controlled quantity where property policy requires it.
- Ensure containers are cleaned and handled in accordance with approved hygiene procedures before reuse.
- Record dispenser status, visible condition, leaks, abnormal taste/odor reports, and other operational concerns.
- Do not return a container or dispenser to service after a contamination concern until the approved procedure and authorized clearance are complete.
- Do not assume that a dispenser has automatic monitoring, UV treatment, flow measurement, or connected sensors.

## 9. Filter Management

For filtration equipment, maintain verified configuration information such as:
- Filter manufacturer and model.
- Compatibility with the installed equipment.
- Manufacturer-rated capacity and replacement guidance.
- Installation date and responsible technician.
- Replacement due date or usage threshold when supported.
- Actual replacement date, filter reference/batch where available, and technician.
- Inspection and maintenance history.
- Any documented limitations on contaminant reduction or water-treatment performance.

Controls:
- Filter replacement reminders must be based on verified manufacturer instructions and approved operating policy.
- A reminder is not proof that replacement occurred.
- An overdue filter must trigger the configured inspection/restriction policy; do not silently extend its service life.
- Do not claim a filter guarantees drinking-water safety.
- Filter selection and replacement must be performed by authorized personnel using compatible parts and documented procedures.
- Filter inventory remains under 0017 and equipment maintenance remains under 0015.

## 10. Cleaning, Hygiene, and Sanitation

- Cleaning schedules must be configured by property based on equipment instructions, water source, usage, and applicable requirements.
- Housekeeping and/or trained technical staff must be assigned according to the approved SOP.
- Record cleaning/sanitization date, responsible person, method or checklist reference, and outcome.
- Follow manufacturer instructions and applicable hygiene requirements.
- A completed checklist is evidence of a recorded task, not a guarantee that contamination is absent.
- Suspected biofilm, contamination, unusual odor/taste, visible residue, pests, or improper handling must be escalated.
- Reusable bottles and containers must have a controlled cleaning and storage process.
- The system must distinguish cleaning due, cleaning completed, inspection passed, and equipment cleared for use.

## 11. Replenishment and Guest Requests

Guests may request additional water through the approved Guest Portal or authorized staff channels.

- Check room/stay eligibility, property policy, current stock, and whether the request is complimentary or chargeable.
- Do not promise availability before it is confirmed.
- Generate a task for the responsible department.
- Record accepted, prepared, dispatched, delivered, declined, unavailable, and cancelled states as applicable.
- A dispatched item is not automatically a delivered item.
- Replenishment quantities and frequency are configurable by property and applicable entitlement.
- Guest requests must not bypass source restrictions, quality advisories, or equipment out-of-service status.
- Where the water source is restricted, provide only an approved alternative and communicate clearly through authorized staff.

## 12. Room and Stay Lifecycle

- Associate room-level equipment and replenishment tasks with the physical room/unit and relevant stay.
- Verify the destination room's actual water provision method after a room move.
- At check-in, use the confirmed room assignment and applicable provision policy.
- At check-out, close operational tasks without automatically marking water consumed or charging the guest.
- Long-stay properties may configure periodic dispenser cleaning, filter checks, and water-quality reviews.
- Housekeeping remains authoritative for room cleaning and readiness under 0019.
- Reservations & Front Office remains authoritative for room assignment and stay status under 0022.

## 13. Out-of-Service, Quality Alerts, and Incident Handling

Record and route events such as:
- Failed, damaged, leaking, or unresponsive dispenser.
- Filter overdue, incompatible, damaged, or incorrectly installed.
- Failed, overdue, or missing water-quality test.
- Suspected contamination or unusual water appearance, odor, or taste.
- Bottled water recall, expiry, damaged seal, or supplier concern.
- Cleaning or sanitization failure.
- Guest illness or complaint potentially associated with water, without making a medical or causation determination.

When a credible safety or quality concern exists:
1. Mark the affected source, dispenser, or product as restricted or out of service under approved policy.
2. Prevent staff workflows from treating the affected source as available.
3. Escalate to the designated property safety, engineering, quality, and management roles.
4. Provide an approved alternative water source where available.
5. Preserve relevant test, batch, supplier, maintenance, and incident evidence.
6. Restore service only after documented clearance by an authorized person.

The platform must not diagnose illness or determine causation. Emergency and public-health response follows the property's approved procedures and applicable authorities.

## 14. Charges, Folio, and Financial Controls

- Complimentary water must not generate a guest charge.
- Package or contract inclusions must be validated against the owning entitlement.
- Paid water items require a clear disclosed price and the required guest or payer authorization.
- Minibar/POS sales remain authoritative in 0018.
- Approved guest charges are handed to Finance (0023) through an authorized workflow.
- This module must not post ledger entries, capture payments, issue refunds, or mark a folio paid.
- Do not charge solely because water was placed in a room, a bottle was opened, or a dispenser was used unless an explicitly approved and disclosed policy supports the charge and the authoritative workflow records it.
- Disputed charges and corrections follow Finance's audited adjustment/reversal process.

## 15. Inventory, Assets, and Procurement

- Bottled water, replacement filters, reusable containers, and other stocked items are controlled through Inventory (0017).
- Durable dispensers and installed filtration equipment are controlled through Asset & Maintenance (0015).
- Supplier qualification, purchase orders, and supplier invoices are controlled through Procurement (0016).
- Record references to stock and assets rather than maintaining competing balances.
- Quarantine, recall, disposal, and replacement must follow the owning module's process.
- No supplier, brand, filter model, or equipment vendor is selected by this decision.

## 16. Guest Information and Communication

- Guest-facing instructions must accurately describe the room's actual equipment and available water provision.
- Service requests use the approved guest portal and communication channels.
- Communication follows Guest Communication (0078) and guest preferences, privacy, and consent rules (0081).
- Do not make unsupported claims such as “purified,” “mineral,” “filtered,” “contaminant-free,” or “safe for everyone.”
- Display source or test information only when validated and approved for guest disclosure.
- Do not collect health information or infer medical conditions from water requests or complaints.
- Do not expose internal security, supplier, or personal staff details to guests.

## 17. Roles, Permissions, and Audit

- Enforce server-side authorization scoped by company, property, department, and role.
- Separate routine replenishment access from quality approval, technical maintenance, and source restriction/clearance permissions.
- Only authorized personnel may approve water-quality evidence, change source status, clear restrictions, or approve filter substitutions.
- Record actor, timestamp, property, room/equipment/source reference, action, reason, and relevant evidence reference for important changes.
- Preserve history of test results, filter changes, cleaning, incidents, restrictions, and clearance.
- Do not overwrite failed tests or historical service records.
- Apply security, classification, and retention controls under 0045.
- Functional oversight does not grant cross-property execution rights.

## 18. Reporting

Potential operational reports include:
- Water provision method and dispenser coverage by property and room.
- Bottled water replenishment and stock issues.
- Filter replacement due/overdue status.
- Dispenser cleaning and sanitization completion.
- Water-quality tests due, expired, failed, or pending review.
- Restricted sources and open corrective actions.
- Equipment faults, maintenance downtime, and recurring incidents.
- Guest requests, fulfilment time, and exceptions.
- Waste and product expiry using authoritative inventory data.

BI & Executive Reporting (0043) owns official KPI definitions. Do not report water safety compliance, water quality, savings, or guest health outcomes without validated evidence and approved definitions.

## 19. Integrations and Outage Handling

- Integrations with Inventory, Asset & Maintenance, Housekeeping, F&B/POS, Reservations, Finance, Quality, and Facilities follow 0041.
- No water-testing laboratory, supplier portal, sensor, smart dispenser, filter telemetry, or building-management vendor is selected or assumed.
- An integration response failure must not be treated as a completed replenishment, filter replacement, test, cleaning, maintenance repair, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate stock movements or charges.
- During platform outages, staff follow approved manual water-safety, cleaning, replenishment, and restriction procedures, then reconcile records after recovery.
- Water-quality restrictions and emergency procedures must not depend solely on the web application.

## 20. Explicit Exclusions

This decision does not authorize:
- Assuming every room has a dispenser, filter, refill station, or identical water source.
- Claiming water is safe, purified, mineral, or compliant without validated evidence.
- Defining legal water-quality limits or replacing laboratory/regulatory review.
- Installing or purchasing dispensers, filters, plumbing, or water-treatment systems.
- Replacing F&B/minibar/POS, inventory, asset/maintenance, housekeeping, procurement, finance, or facilities systems.
- Remote operation of water-treatment equipment or automatic quality certification.
- Automatic guest charges based solely on placement, refill, bottle opening, or dispenser usage.
- Medical diagnosis or claims that water caused or did not cause an illness.
- Guest surveillance or behavioral profiling.
- Selecting a supplier, water brand, filter model, laboratory, device protocol, or external integration.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which room types and individual rooms receive bottled water, refillable containers, dispensers, or filters.
2. The approved water source(s) and responsible property owner for each source.
3. Applicable local drinking-water requirements, testing standards, sampling points, and test frequency.
4. Which laboratory or qualified authority provides and approves test evidence.
5. Which water-quality results may be shown to guests and in what wording.
6. Which products are complimentary, package-included, or chargeable.
7. How bottled water is received, stored, issued, and tracked by batch/expiry.
8. The exact dispenser and filter models installed, if any.
9. Manufacturer-approved filter compatibility, capacity, and replacement schedule.
10. Cleaning, sanitization, and inspection SOPs and responsible roles.
11. The process for guest reports of unusual taste, odor, appearance, or suspected illness.
12. The source restriction, alternative supply, escalation, and documented clearance procedure.
13. How replenishment and room moves are handled.
14. The F&B/POS/Finance handoff for any chargeable water.
15. The manual safety fallback during platform or integration outages.
16. Any required food-safety, public-health, engineering, legal, or regulatory review before launch.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize water-source approval, laboratory certification, supplier selection, product procurement, installation, filter replacement outside approved maintenance procedures, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate qualified operational, engineering, quality, food-safety, legal, privacy, and financial review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Water provision methods and equipment are configured per actual property and room.
2. Operational availability is distinct from verified water-quality status.
3. Quality claims require current, validated evidence and authorized approval.
4. Inventory owns bottled water, filters, and stock movements.
5. Asset & Maintenance owns durable dispensers and technical maintenance.
6. Housekeeping owns room cleaning and readiness.
7. F&B owns minibar/POS sales and consumption.
8. Finance owns guest charges and accounting.
9. Filter reminders do not imply replacement or water-quality certification.
10. Credible quality concerns can restrict a source and trigger an approved alternative and escalation.
11. No unsupported health, safety, or purification claims are displayed.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
