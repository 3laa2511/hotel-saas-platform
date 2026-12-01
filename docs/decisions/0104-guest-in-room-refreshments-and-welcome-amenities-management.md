# 0104 — Guest In-Room Refreshments & Welcome Amenities Management

- **Status:** Approved product decision
- **Decision area:** Guest-room welcome refreshments, complimentary amenities, replenishment, and service fulfilment
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group plans, prepares, delivers, replenishes, records, and reviews guest-room refreshments and welcome amenities provided as part of the guest experience.

Examples may include complimentary drinking water, welcome beverages, tea and coffee supplies, small packaged snacks, welcome baskets, and non-food welcome amenities. Actual offerings, quantities, service frequency, and charging rules are determined by each property under company policy.

This module governs the guest-room welcome and replenishment service. It does not replace restaurant/bar operations, minibar sales and consumption controls, food safety governance, inventory accounting, procurement, or the guest folio and general ledger.

## 2. Relationship to Existing Modules

- **0018 Food & Beverage Management:** owns food and beverage outlets, menus, recipes, POS/KDS, room service, minibar, banquets, and F&B production/fulfilment. Where an amenity is part of a minibar or F&B sale, 0018 remains authoritative for its sale and consumption.
- **0017 Inventory & Warehouse Management:** owns stock items, units of measure, receipts, issues, transfers, counts, batches, expiry where applicable, and stock valuation policy.
- **0023 Finance & Accounting Management:** owns approved charges, guest folio financial entries, taxes, discounts, refunds, revenue recognition, and accounting.
- **0016 Procurement & Supplier Management:** owns supplier records, purchasing, purchase orders, and supplier invoice workflows.
- **0019 Housekeeping & Room Readiness:** owns room preparation, cleaning, room inspection, and readiness.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, check-in, room moves, and check-out.
- **0020 Guest Relations & CRM:** owns guest relationship records, service history, and approved guest preferences.
- **0079 Guest Identity & Party Management:** owns canonical guest identity and party roles.
- **0081 Guest Preferences, Privacy & Consent:** governs guest preferences, privacy notices, consent, and personal-data processing.
- **0021 Security & Safety Management:** owns safety incidents, emergency procedures, and security escalation.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and relevant SOP governance.
- **0043 BI & Executive Reporting:** owns official KPI definitions and executive reporting.
- **0045 Information Security & Privacy:** governs access, audit, classification, and retention.

This module must not duplicate those modules' authoritative records or workflows.

## 3. Scope and Amenity Categories

The property may configure categories such as:

1. **Complimentary refreshments:** items included in the stay or room offer without a separate guest charge.
2. **Paid welcome refreshments:** optional items offered for an explicitly disclosed charge.
3. **Welcome amenities:** non-food items or curated welcome arrangements.
4. **Stay supplies:** tea, coffee, sugar, water, or other approved consumables intended for replenishment.
5. **Special-occasion amenities:** approved welcome arrangements coordinated with the relevant guest-experience workflow.
6. **Contractual or package inclusions:** amenities included through a rate plan, package, corporate agreement, or approved privilege.

Examples are illustrative. No specific product, brand, quantity, or universal inclusion is assumed.

## 4. Amenity Catalogue and Property Configuration

Maintain a configurable catalogue with:
- Stable amenity/item reference.
- Guest-facing name and description.
- Category and classification.
- Food/beverage or non-food designation.
- Complimentary, paid, package-included, or contract-included eligibility.
- Applicable property, room type, rate plan, package, or guest segment where approved.
- Unit of measure and standard serving/packaging size.
- Storage and handling requirements.
- Allergen and ingredient information where relevant and verified.
- Shelf-life and expiry requirements where applicable.
- Approved supplier or product reference.
- Replenishment rules and service instructions.
- Effective dates, approval status, and version history.

Do not hard-code amenity names, quantities, prices, taxes, or inclusion rules. Property-level variations must be explicit and auditable.

## 5. Welcome Packages and Room Amenity Plans

A room amenity plan may define which items are prepared for a room or stay, including:
- Applicable room type, rate plan, package, or approved guest eligibility.
- Item list and planned quantities.
- Complimentary/paid classification.
- Preparation and delivery timing.
- Required presentation or placement instructions.
- Special handling or dietary/allergen notes where appropriate.
- Replenishment conditions.
- Responsible department and checklist.

Plans may be reusable templates, but each actual room preparation must create an operational record tied to the relevant room and stay. Changes to a template must not silently rewrite completed historical preparations.

Special-occasion arrangements may be coordinated with 0087 Guest Special Occasions & Celebrations. Package entitlements remain governed by 0084 Guest Packages, Bundles & Experience Offers.

## 6. Complimentary, Paid, and Included Entitlements

Every amenity offered to a guest must have a clear charging classification:
- Complimentary under property policy.
- Included in an approved rate plan or package.
- Included through a corporate agreement or approved privilege.
- Optional paid item with an explicitly disclosed price.
- Staff-authorized goodwill amenity, with reason and approval where required.

Do not infer that an item is free because it is placed in a guest room. Do not charge a guest unless the applicable price and charging basis were disclosed and accepted or otherwise covered by a valid agreement and policy.

Eligibility must be checked against authoritative rate, package, corporate, and guest privilege records. This module does not create duplicate entitlements or pricing rules.

## 7. Preparation, Delivery, and Replenishment Lifecycle

Support an auditable operational lifecycle such as:
1. Determine the room/stay amenity plan.
2. Generate preparation tasks for the responsible department.
3. Check item availability and required stock.
4. Pick items using inventory-controlled issue workflows.
5. Inspect quality, quantity, packaging, and expiry.
6. Prepare and place the amenities in the assigned room.
7. Record completion and any exceptions.
8. During the stay, process approved replenishment requests or scheduled checks.
9. Record replenished quantities and inventory movements.
10. At check-out, close the stay-specific service tasks and reconcile unresolved paid consumption or missing items through the appropriate owning module.

A task being created is not proof of preparation or delivery. Record the responsible staff member, timestamp, room/stay reference, quantities, and completion evidence appropriate to the task.

## 8. Room and Stay Lifecycle

- Associate room amenity tasks with the correct property, room, and stay.
- Prepare the room according to the confirmed room assignment and applicable service plan.
- Reconcile room changes before delivering amenities to a new room.
- At room move, determine which amenities transfer, are replaced, or remain assigned to the old room.
- At check-out, close operational tasks without erasing completed consumption or financial records.
- Do not automatically charge, discard, or mark items consumed solely because a guest checked out.
- Housekeeping (0019) remains authoritative for room preparation, cleaning, inspection, and readiness.
- Reservations & Front Office (0022) remains authoritative for room assignment and stay status.

## 9. Replenishment Requests and Service Standards

Guests may request replenishment through the approved guest portal or authorized staff channels. The property may define:
- Items eligible for guest-requested replenishment.
- Included quantities and frequency.
- Paid replenishment options.
- Service hours and fulfilment targets.
- Limits for special or scarce items.
- Approval requirements for exceptions.
- Delivery and completion confirmation.

A request must be checked against the guest's entitlement, property rules, and current stock. The interface must distinguish requested, accepted, prepared, dispatched, delivered, declined, and cancelled states as applicable.

Do not promise availability before stock and eligibility are verified.

## 10. Food Safety, Allergens, and Quality

For food and beverage items:
- Follow applicable food-safety, storage, handling, and hygiene requirements.
- Use verified product and supplier information.
- Track batch and expiry information where required by policy or law.
- Apply first-expiry-first-out or another approved stock rotation method.
- Quarantine expired, damaged, contaminated, recalled, or suspect products.
- Do not issue items with unknown or unverified safety status.
- Display allergen information only when verified and maintained by the responsible F&B/quality owner.
- Do not infer that an item is safe for a guest based on an incomplete profile or unverified preference.
- Escalate food-safety incidents under property procedures.

F&B and Quality owners remain responsible for product suitability and food-safety SOPs. This module is not a substitute for a food-safety management system.

## 11. Storage, Expiry, and Waste

- Respect manufacturer and property storage conditions.
- Separate food, beverages, cleaning materials, and non-food amenities as required.
- Record expiry, damaged packaging, spoilage, contamination, and disposal according to inventory policy.
- Do not return opened or temperature-abused items to available stock unless the responsible food-safety policy explicitly permits it.
- Record waste and reason codes through Inventory (0017) and the relevant operational workflow.
- Keep physical stock movement and valuation authoritative in Inventory and Finance.

## 12. Pricing, Consumption, and Guest Folio

This module may record an operational consumption or service event, but it must not post financial entries directly.

- Finance (0023) owns approved prices, tax treatment, guest folio charges, discounts, refunds, and ledger entries.
- F&B/POS/Minibar workflows in 0018 remain authoritative for items sold through those channels.
- Complimentary consumption must not generate a guest charge.
- Package or contract inclusions must be validated against the owning entitlement.
- Paid items must be charged only through an approved, traceable workflow.
- Do not treat an item as consumed merely because it was placed in the room.
- Define whether opened, partially used, missing, or damaged items are chargeable only through explicit approved policy.
- Do not assume that a deposit, pre-authorization, or automatic minibar sensor exists.
- Disputed consumption requires human review and supporting evidence before any adjustment.

## 13. Special Requests and Guest Preferences

Where the service uses guest preferences:
- Use only preferences voluntarily provided or otherwise lawfully available for the defined purpose.
- Keep preferences separate from medical diagnoses and sensitive health records.
- Do not infer allergies, religious requirements, or health conditions from browsing, purchasing, or previous consumption.
- Treat allergy-related requests as safety-critical and route them to trained staff for confirmation.
- Record only the minimum information necessary to fulfil the request.
- Apply consent, access, correction, and retention rules under 0081.
- Do not guarantee an accommodation until the responsible department confirms it can safely fulfil it.

## 14. Special Occasions and Guest Experience Coordination

Welcome amenities may be coordinated with:
- 0087 Guest Special Occasions & Celebrations.
- 0086 Guest VIP, Loyalty Tiers & Recognition.
- 0084 Guest Packages, Bundles & Experience Offers.
- 0085 Guest Corporate Benefits & Privileges.

These modules own their respective guest eligibility, event, package, VIP, or contract context. The amenity service owns only the preparation and fulfilment task. Avoid duplicate guest classifications, package entitlements, or celebration records.

## 15. Faults, Complaints, and Service Recovery

Record operational issues such as:
- Amenity not prepared or delivered.
- Incorrect quantity or item.
- Expired, damaged, or poor-quality product.
- Missing or incomplete welcome package.
- Replenishment delayed or unavailable.
- Incorrect complimentary/paid classification.
- Guest complaint or special request not fulfilled.

Route guest complaints and recovery through 0063 Guest Complaint & Service Recovery. Route product quality and SOP findings through 0032 Quality Management. Inventory discrepancies remain with 0017. Preserve the originating task and stay context.

## 16. Security, Privacy, and Audit

- Apply least-privilege access by company, property, department, and role.
- Restrict catalogue, price classification, entitlement, and policy changes to authorized roles.
- Audit changes to amenity plans, prices/charging classifications, complimentary exceptions, and completed service records.
- Do not store unnecessary guest personal data in room preparation checklists.
- Do not expose guest dietary or other sensitive information to staff without a legitimate need.
- Use approved retention and deletion rules.
- Keep staff override reasons and approvals traceable.
- Do not use this module for guest surveillance or behavioral profiling.

## 17. Reporting

Authorized operational reports may include:
- Amenity catalogue and plans by property/room type.
- Planned versus completed room preparations.
- Replenishment requests, completion times, and exceptions.
- Complimentary versus paid quantities.
- Stock consumption and waste, using Inventory-owned records.
- Expiry and quarantine exceptions.
- Guest complaints related to amenities.
- Cost and revenue summaries using Finance-owned data.
- Supplier or product quality trends where evidence exists.

BI & Executive Reporting (0043) owns official KPI definitions. Do not claim savings, guest satisfaction improvements, or profitability without validated source data and definitions.

## 18. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: approval of policy exceptions and complimentary overrides where required.
- 0016 Procurement & Supplier Management: suppliers, purchase orders, and supplier invoices.
- 0017 Inventory & Warehouse: stock, units, batches, expiry, issues, transfers, counts, and valuation.
- 0018 Food & Beverage: food/beverage operations, POS, minibar, and room-service sale/consumption workflows.
- 0019 Housekeeping & Room Readiness: room preparation and readiness.
- 0020 Guest Relations & CRM: guest relationship and service history.
- 0021 Security & Safety: incidents and safety escalation.
- 0022 Reservations & Front Office: room assignment and stay lifecycle.
- 0023 Finance & Accounting: prices, folios, taxes, refunds, and accounting.
- 0032 Quality Management & Standards: quality inspections, findings, and corrective actions.
- 0043 BI & Executive Reporting: KPI definitions and official reports.
- 0045 Information Security & Privacy: access, audit, security, and retention.
- 0079 Guest Identity & Party Management: canonical guest identity.
- 0081 Guest Preferences, Privacy & Consent: preferences and privacy rules.
- 0084 Guest Packages: package entitlements.
- 0085 Guest Corporate Benefits: contract-based benefits.
- 0086 Guest VIP: VIP recognition and eligibility.
- 0087 Guest Special Occasions: celebration context and coordination.

## 19. Explicit Exclusions

This decision does not authorize:
- Replacing the minibar, restaurant, bar, POS, or room-service workflows in 0018.
- Replacing stock, warehouse, batch, or valuation records in 0017.
- Direct posting to guest folios or the general ledger.
- Hard-coded products, brands, quantities, prices, taxes, or complimentary entitlements.
- Unverified allergen, ingredient, dietary, or food-safety claims.
- Automatic charges based solely on placement, opening, sensor readings, or checkout.
- Automatic deposits, payment capture, or pre-authorization.
- Guest medical profiling or inference of sensitive attributes.
- Procurement, supplier selection, or food-safety certification assumptions.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, provider onboarding, production configuration, deployment, or launch.

## 20. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, F&B, Housekeeping, Front Office, Inventory, Procurement, Finance, Quality, and Privacy must decide:
1. Which amenity categories and items the property will provide.
2. Which items are complimentary, paid, package-included, or contract-included.
3. Applicable room types, rate plans, guest segments, and package entitlements.
4. Standard quantities, preparation timing, replenishment frequency, and service hours.
5. Which department prepares, delivers, replenishes, and closes each task.
6. Whether guest-initiated replenishment is enabled and through which approved channel.
7. Which products require batch/expiry tracking and special storage.
8. Verified ingredient/allergen information and the responsible approver.
9. How opened, partially used, missing, damaged, expired, or wasted items are treated.
10. How paid consumption is confirmed and handed off to F&B/POS/Finance.
11. How room moves and stay extensions affect amenity plans and fulfilment tasks.
12. Which special-occasion, VIP, corporate, and package workflows trigger amenity tasks.
13. What service evidence, audit, and reporting are required.
14. What food-safety, legal, and local regulatory review is required before launch.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize product procurement, supplier selection, food-safety claims, menu or minibar changes, pricing or tax configuration, payment capture, financial posting, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate operational, food-safety, legal, privacy, security, and financial review as applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Amenity catalogue items, room plans, stay-specific tasks, and physical stock records are distinct.
2. Property-specific offerings and quantities are configurable and versioned.
3. Every item has an explicit complimentary, paid, package, or contract entitlement basis.
4. Preparation, delivery, replenishment, and completion are separately recorded.
5. Room moves and checkout do not erase consumption or custody history.
6. Inventory (0017) remains authoritative for stock movements, batches, expiry, and valuation.
7. F&B (0018) remains authoritative for minibar, POS, and room-service sales/consumption.
8. Finance (0023) remains authoritative for guest folio charges and accounting.
9. Food safety, allergen, storage, and expiry rules are applied before items are issued.
10. No charge is generated solely because an amenity was placed in a room.
11. Guest preferences and sensitive information are minimized and handled under approved privacy rules.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
