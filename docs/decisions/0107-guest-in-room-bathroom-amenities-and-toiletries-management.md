# 0107 — Guest In-Room Bathroom Amenities & Toiletries Management

- **Status:** Approved product decision
- **Decision area:** Guest bathroom amenities, toiletries, replenishment, hygiene, and room setup
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group configures, prepares, replenishes, inspects, and manages guest bathroom amenities and toiletries across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers personal-care consumables and bathroom guest supplies, as well as the coordination of towels and bathrobes where they are part of the guest bathroom setup. Actual offerings, quantities, product types, and service frequencies are property-configurable.

This module coordinates the guest-facing amenity experience. It does not replace inventory, housekeeping, laundry, procurement, F&B, finance, or quality-management source systems.

## 2. Scope

Depending on the property, the catalogue may include:
- Shampoo, conditioner, and hair-care products.
- Bath gel, body wash, soap bars, and hand wash.
- Body lotion and approved personal-care products.
- Dental kits, shaving kits, combs, shower caps, vanity kits, and similar guest toiletries.
- Toilet paper, tissues, sanitary bags, and approved bathroom consumables.
- Towels, bath mats, bathrobes, and slippers where managed as guest bathroom supplies.
- Dispensers, refillable amenity bottles, wall-mounted holders, and associated fittings.
- Complimentary, package-included, contract-included, and chargeable amenity options.
- Room setup plans, replenishment requests, inspection checklists, and exception records.
- Product expiry, batch, storage, recall, and quality references where applicable.

This scope does not imply that every property supplies every listed item or that every item is complimentary.

## 3. Relationship to Existing Modules and Source of Truth

- **0017 Inventory & Warehouse Management:** owns consumable stock, receipts, issues, transfers, counts, batches, expiry where applicable, and valuation policy. This module references stock items and requests replenishment; it must not maintain a parallel stock balance.
- **0019 Housekeeping & Room Readiness:** owns room cleaning, bathroom cleaning, room setup, inspection, task assignment, and room readiness. Bathroom amenity preparation and replenishment must be coordinated through its workflows.
- **0027 Laundry & Linen Management:** owns towel, bath mat, bathrobe, linen, and other reusable textile lifecycle, including clean/soiled/in-transit/quarantine states, laundry batches, quality checks, and costs. This module may define room presentation requirements but does not own textile custody or laundry records.
- **0016 Procurement & Supplier Management:** owns supplier records, purchasing, purchase orders, and supplier invoice workflows.
- **0015 Asset & Maintenance Management:** owns durable dispensers, holders, and registered equipment, maintenance plans, work orders, and repairs.
- **0018 Food & Beverage Management:** owns food and beverage operations. Edible welcome products remain under the appropriate F&B or amenity workflow and must not be duplicated.
- **0020 Guest Relations & CRM:** owns canonical guest preferences and guest relationship history.
- **0022 Reservations & Front Office:** owns room assignment, reservation and stay lifecycle, room moves, check-in, and check-out.
- **0023 Finance & Accounting:** owns approved guest charges, folios, taxes, refunds, and accounting entries.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and SOP governance.
- **0045 Information Security & Privacy:** governs access, data classification, security, audit, and retention.
- **0041 Integrations & API Management:** governs approved integration contracts, retries, and external-system boundaries.

The module must not duplicate the authoritative records or workflows owned by these areas.

## 4. Property and Room Configuration

Each property may configure:
- Bathroom amenity catalogue and approved product variants.
- Amenity plans by room type, rate plan, package, or individual room where appropriate.
- Standard quantities and presentation requirements.
- Complimentary, package-included, contract-included, or paid classification.
- Replenishment frequency, service windows, and guest-request eligibility.
- Dispenser/refill model and permitted refill procedure, if used.
- Storage conditions, shelf-life and expiry tracking requirements.
- Product language, guest-facing description, and instruction requirements.
- Reusable textile setup requirements and handoff to Laundry.
- Effective dates, approval status, and version history.

A room-type template is a default only. Property staff must be able to record approved exceptions for individual units without rewriting historical completed tasks.

## 5. Product Catalogue and Classification

Each consumable amenity may have:
- Stable item reference and category.
- Guest-facing name and description.
- Brand/product variant where selected by the property.
- Packaging or dispenser format.
- Unit of measure and standard quantity.
- Complimentary, package-included, contract-included, or paid classification.
- Applicable room types, rate plans, and eligibility rules.
- Supplier and inventory references.
- Storage and handling instructions.
- Batch, expiry, recall, and quality information where relevant.
- Ingredient, allergen, warning, and usage information only where verified.
- Approval status and effective dates.

Do not hard-code brands, product quantities, prices, tax rules, or universal inclusions. Product substitutions must follow property approval and any guest-consent requirements.

## 6. Room Amenity Plans and Setup

A bathroom amenity plan may define:
- Required items and quantities.
- Room category or unit eligibility.
- Placement and presentation instructions.
- Complimentary or paid status.
- Replenishment conditions.
- Textile requirements such as towel and bathrobe quantities.
- Dispenser refill or replacement checks.
- Inspection steps and responsible department.
- Guest-specific approved arrangements where necessary.

Plans may be reused as templates. Each actual room preparation must create a stay- or room-linked operational record. Editing a template must not silently alter completed historical records.

Housekeeping (0019) owns execution and room readiness. Laundry (0027) owns reusable textile processing and custody.

## 7. Complimentary, Paid, and Included Entitlements

Every amenity must have an explicit charging basis:
- Complimentary under property policy.
- Included in an approved room rate or package.
- Included through an approved corporate agreement or privilege.
- Optional paid amenity with a clearly disclosed price.
- Staff-authorized goodwill amenity under the applicable approval workflow.

Do not infer that an amenity is free merely because it is placed in the bathroom. Do not charge a guest unless the price and charging basis were disclosed and accepted or are covered by a valid agreement and approved policy.

Package entitlements remain governed by 0084 Guest Packages. Corporate benefits remain governed by 0085. Finance (0023) remains the authority for guest charges and accounting.

## 8. Preparation, Delivery, and Replenishment Lifecycle

A configurable operational lifecycle may include:
1. Determine the amenity plan from the room, stay, rate, package, or approved request.
2. Generate Housekeeping tasks.
3. Verify item availability through Inventory (0017).
4. Pick or issue consumables using the authoritative inventory workflow.
5. Obtain clean textiles through Laundry (0027).
6. Inspect packaging, condition, expiry, and presentation.
7. Place or replenish items in the assigned bathroom.
8. Record completion and exceptions.
9. Process guest requests, refusals, approved substitutions, and replenishment.
10. Close the task with an auditable outcome.

The system must distinguish planned, picked, prepared, delivered/placed, refused, unavailable, cancelled, and completed states as applicable. Assignment or dispatch is not proof of delivery.

## 9. Replenishment and Guest Requests

Guests may request additional toiletries or bathroom supplies through the approved Guest Portal or authorized staff channels.

Property rules may define:
- Items eligible for replenishment.
- Included quantities and frequency.
- Paid options and disclosed prices.
- Service hours and expected fulfilment times.
- Limits on scarce or special items.
- Approval requirements for exceptions.
- Whether opened or used items are replaced as standard service.

A request must be checked against eligibility, property rules, current stock, and any applicable safety or quality restriction. The interface must not promise availability before confirmation.

Guest requests must not automatically create a paid order or folio charge.

## 10. Dispensers and Refillable Toiletry Containers

Where refillable or wall-mounted dispensers are used:
- Record the dispenser reference, room location, product compatibility, and actual configuration.
- Define approved refill, cleaning, inspection, and replacement procedures.
- Use only approved products compatible with the dispenser and documented by the property.
- Prevent mixing incompatible products or refilling an unverified container.
- Record product batch/expiry where required by policy.
- Record cleaning and refill dates, responsible staff, and exceptions.
- Restrict a leaking, damaged, contaminated, or otherwise unsafe dispenser until cleared.
- Do not assume automatic level sensing, tamper detection, or connected telemetry.

Durable dispensers remain assets under 0015. Refill products remain stock under 0017. Room cleaning and readiness remain under 0019.

## 11. Product Safety, Ingredients, Allergens, and Expiry

- Follow applicable product labelling, storage, handling, and consumer-safety requirements.
- Track batch and expiry dates where relevant to the product and property policy.
- Quarantine expired, recalled, damaged, contaminated, leaking, or suspect products.
- Display ingredient, allergen, fragrance, or warning information only when verified from the responsible supplier/product source.
- Do not claim a product is hypoallergenic, dermatologically safe, suitable for sensitive skin, or medically appropriate without validated evidence and approved wording.
- Do not infer a guest's allergies, medical conditions, skin type, religion, or other sensitive attributes.
- Guest-provided safety concerns must be handled respectfully and routed to trained staff; the platform does not provide medical advice.
- Product selection and safety claims require appropriate property, supplier, quality, and legal review.

## 12. Towels, Bathrobes, and Reusable Textiles

Towels, bath mats, bathrobes, and similar reusable textiles may appear in the bathroom amenity plan for room setup purposes, but:
- Laundry & Linen (0027) owns textile identity/catalogue where applicable, clean/soiled/in-transit/quarantine status, batches, laundry processing, quality checks, and cost records.
- Housekeeping (0019) owns room placement, setup, and inspection.
- This module may define expected quantities and guest presentation only.
- Used textiles must not be marked clean or available without the required Laundry process.
- Missing, damaged, stained, or contaminated textiles must be routed to the owning workflow.
- Textile replacement or loss charges must not be automatic and require approved evidence, policy, guest dispute handling, and Finance controls.

## 13. Room and Stay Lifecycle

- Amenity plans are associated with the actual room and relevant stay.
- Before check-in, Housekeeping prepares the bathroom according to the confirmed room assignment and approved plan.
- Room moves trigger a review of the destination bathroom setup and any pending guest requests.
- Stay extensions may trigger replenishment according to property policy.
- At check-out, Housekeeping inspects and closes operational tasks without erasing historical replenishment or textile records.
- Checkout alone does not prove consumption, loss, or damage and must not trigger an automatic charge.
- Housekeeping remains authoritative for room readiness; Reservations & Front Office remains authoritative for room assignment and stay status.

## 14. Quality, Complaints, and Service Recovery

Record issues such as:
- Missing or incorrect toiletries.
- Empty or leaking dispensers.
- Expired, damaged, recalled, or suspect products.
- Incorrect amenity classification or guest charge.
- Incomplete replenishment.
- Dirty, stained, damaged, or missing towels and bathrobes.
- Guest concern about product ingredients, fragrance, or suitability.
- Repeated setup or service failures.

Route:
- Guest complaints and recovery to 0063 Guest Complaint & Service Recovery.
- Product or process nonconformities to 0032 Quality Management.
- Textile custody and processing issues to 0027 Laundry.
- Stock discrepancies to 0017 Inventory.
- Equipment faults to 0015 Asset & Maintenance.
- Any approved financial correction to 0023 Finance.

Preserve the originating room/stay and task references.

## 15. Pricing, Charges, and Guest Folio

- Complimentary amenities create no guest charge.
- Package or corporate inclusions must be validated against the owning entitlement.
- Paid amenities require disclosed prices and the required guest or payer authorization.
- Charges are handed to Finance (0023) through an approved workflow.
- F&B/POS-managed products remain under 0018.
- This module must not post ledger entries, capture payments, issue refunds, or mark a folio paid.
- Placement in a room does not automatically establish consumption or acceptance of a paid item.
- Disputed or incorrect charges follow Finance's audited adjustment and reversal process.

## 16. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping roles may complete approved setup, cleaning, inspection, and replenishment tasks.
- Inventory roles control stock movements and item counts.
- Laundry roles control textile processing and clean/soiled status.
- Authorized property roles approve catalogue changes, product substitutions, amenity entitlements, and exceptional complimentary treatment.
- Approval workflows follow 0004; no monetary thresholds are invented here.
- Staff overrides, substitutions, cancellations, and exceptions require reason codes and an auditable actor/timestamp.
- Central functional oversight does not grant cross-property execution rights.

## 17. Guest Communication and Preferences

- Guest-facing information and requests use the existing responsive Web Application and approved guest communication channels.
- Apply communication preferences and consent rules under 0078 and 0081.
- Use only guest preferences voluntarily provided or lawfully available for the specific purpose.
- Do not infer allergies, skin conditions, health status, or other sensitive attributes.
- Minimize personal information in Housekeeping task notes.
- Do not expose internal supplier, staff, or security details to guests.
- A failed notification must not be treated as proof that a request was not received or fulfilled.

## 18. Reporting

Potential operational reports include:
- Amenity catalogue and setup plans by property and room type.
- Planned versus completed bathroom setup.
- Replenishment requests, completion times, and exceptions.
- Complimentary, package-included, and paid item quantities.
- Product expiry, recall, quarantine, and waste.
- Dispenser cleaning, refill, and maintenance exceptions.
- Towel and bathrobe readiness using Laundry-owned records.
- Guest complaints and recurring quality issues.
- Stock consumption and cost using authoritative Inventory/Finance data.

BI & Executive Reporting (0043) owns official KPI definitions. Do not claim cost savings, guest satisfaction improvements, or product safety performance without validated source data and approved definitions.

## 19. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property scoping.
- Audit catalogue changes, amenity-plan versions, complimentary overrides, substitutions, replenishment completion, product quarantine, and exception closure.
- Store only guest information necessary to fulfil the service.
- Apply data classification, retention, and access policies under 0045 and guest privacy rules under 0081.
- Do not use cameras, microphones, facial recognition, or other surveillance to verify amenity use.
- Do not infer guest health or personal characteristics from product selection or consumption.
- Preserve historical records and correction reasons rather than silently overwriting completed tasks.

## 20. Integrations and Outage Handling

- Inventory, Housekeeping, Laundry, Procurement, Asset & Maintenance, F&B, Reservations, Finance, Quality, and Guest CRM remain the authoritative owners of their respective workflows.
- Approved integration contracts follow 0041.
- No supplier, dispenser vendor, connected device, or external provider is selected or assumed.
- Failed integration responses must not be represented as completed stock movement, laundry processing, delivery, maintenance, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate stock movements or charges.
- During platform outages, staff follow approved manual hygiene, room setup, and replenishment procedures, then reconcile records after recovery.
- Safety or product recall restrictions must remain effective even if the web application or an integration is unavailable.

## 21. Explicit Exclusions

This decision does not authorize:
- Assuming all properties or rooms provide the same toiletries, towels, or bathrobes.
- Replacing Inventory, Housekeeping, Laundry, Procurement, Asset & Maintenance, F&B, or Finance.
- A parallel stock or textile custody ledger.
- Unverified product, ingredient, allergen, hypoallergenic, or medical claims.
- Automatic guest charges for used, opened, missing, or damaged amenities.
- Guest health profiling or surveillance.
- A public toiletries marketplace or supplier marketplace.
- Selection of product brands, suppliers, dispenser hardware, or external integrations.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which bathroom amenity categories and exact products are offered by each room type.
2. Which products are complimentary, paid, package-included, or contract-included.
3. Standard quantities, replenishment frequency, and guest-request rules.
4. Product catalogue ownership and approval process.
5. Supplier, product, ingredient, warning, and expiry information sources.
6. Storage and handling requirements and any applicable local product-safety obligations.
7. Whether the property uses single-use packaging, refillable containers, or wall-mounted dispensers.
8. Approved dispenser refill, cleaning, inspection, and replacement procedures.
9. How opened, partially used, expired, recalled, damaged, or suspect products are handled.
10. Which towels, bath mats, bathrobes, and slippers are included and their handoff to Laundry.
11. Housekeeping setup and inspection checklist, timing, and responsible roles.
12. How room moves and extended stays affect replenishment.
13. How paid products are disclosed, accepted, and handed to Finance or F&B.
14. How product complaints, ingredient concerns, and quality incidents are escalated.
15. Any required quality, legal, privacy, and regulatory review before launch.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize procurement, supplier selection, product safety certification, pricing, guest charges, new laundry or inventory procedures, dispenser installation, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate operational, quality, legal, privacy, and financial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Bathroom amenity plans are configurable by property and actual room type.
2. Consumable toiletries remain under Inventory (0017) and durable dispensers under Asset & Maintenance (0015).
3. Housekeeping (0019) owns bathroom setup, cleaning, inspection, and room readiness.
4. Laundry (0027) owns reusable towels, bathrobes, and textile processing/custody.
5. Complimentary, package-included, and paid entitlements are explicit and auditable.
6. Product safety, ingredient, allergen, and expiry claims rely on verified evidence.
7. Replenishment and delivery states are distinct and traceable.
8. No guest charge is created solely by placing or opening an amenity.
9. Guest preferences and personal information are minimized and handled under approved privacy rules.
10. No product-use surveillance or sensitive-attribute inference is introduced.
11. All user-facing workflows remain within the single responsive Web Application.
12. No implementation or production activity occurs without separate approval.
