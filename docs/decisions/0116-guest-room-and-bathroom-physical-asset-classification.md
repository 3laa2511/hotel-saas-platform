# 0116 — Guest Room & Bathroom Physical Asset Classification

- **Status:** Approved product/design decision
- **Decision:** 0116
- **Operating scope:** One operating company managing multiple accommodation properties
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Related decisions:** 0015 Asset & Maintenance Management; 0017 Inventory & Warehouse Management; 0019 Housekeeping & Room Readiness; 0026 Facilities & Energy Management; 0027 Laundry & Linen Management; 0032 Quality Management & Standards; 0045 Information Security & Privacy Management; 0107–0114 guest room and bathroom capabilities
- **Approval boundary:** Classification and ownership rules only; no schema or implementation authorization

## 1. Purpose

Establish one consistent classification method for physical items, fixtures, equipment, furnishings, consumables, textiles, and room capabilities present in guest rooms and bathrooms.

The purpose is to prevent the same physical object from being independently registered as multiple assets, stock items, room amenities, and maintenance records. Each physical item must have one authoritative identity and owner, while other modules may reference it for room setup, guest service, inspections, and reporting.

The classification applies across hotels, serviced apartments, chalets, guesthouses, and other company-operated accommodation types. It must reflect what is physically verified at each property and room.

## 2. Core classification principles

1. **One physical object, one canonical identity:** where an item is individually tracked, its authoritative record must be unique. Other modules reference that record rather than creating duplicates.
2. **Classification follows operational purpose and control:** classify an item by how it is owned, controlled, replenished, maintained, and accounted for—not merely by where it is placed.
3. **Room presence is not asset ownership:** recording that a room has a kettle, mirror, safe, or scale does not automatically create a fixed-asset record.
4. **Asset and room capability are distinct:** a room capability describes what a guest can use; an asset record describes an individually or collectively controlled durable item.
5. **Inventory is not an asset register:** stock quantities and movements remain in Inventory; durable asset identity, maintenance and lifecycle remain in Asset & Maintenance.
6. **Consumable is not automatically chargeable:** pricing and guest entitlement are governed by the relevant product, package, Revenue, Reservations, and Finance workflows.
7. **Textile custody is specialized:** reusable linen and textiles remain under Laundry & Linen, even when they appear in room amenity plans.
8. **No duplicate maintenance histories:** maintenance work orders attach to the canonical asset or approved building-system reference.
9. **Property configuration is authoritative:** templates may suggest expected items, but only a verified room survey confirms actual presence.
10. **Historical accuracy:** changes to classification, ownership, room assignment, and status must be effective-dated and auditable; completed historical room/stay records must not be silently rewritten.

## 3. Required classification categories

### 3.1 Fixed building fixture or building-system component

Examples:
- Built-in plumbing, taps, sinks, toilets, cisterns, drains, shower and bath installations.
- Fixed electrical circuits, outlets, lighting circuits, ventilation and extraction equipment.
- Permanently installed accessibility or safety fittings.
- Built-in cabinetry or architectural fittings where treated as part of the building.

Ownership:
- Facilities & Energy (0026) owns building-system context, utilities, meters, and infrastructure records.
- Asset & Maintenance (0015) owns maintainable assets, work orders, inspections, and repair history according to the approved asset policy.
- Guest-facing modules may reference verified capabilities and report defects but do not own duplicate technical records.

The company must define whether a building component is individually asset-tagged, grouped under a system, or tracked only as a room/building capability. Do not assume every fixture requires an individual asset tag.

### 3.2 Durable movable asset or equipment

Examples:
- Television, refrigerator, kettle, hair dryer, safe, scale, desk lamp, movable mirror, portable appliance, room telephone, and other reusable equipment.
- Furniture and durable guest-room equipment where the company chooses to track individual units or groups.

Ownership:
- Asset & Maintenance (0015) owns the canonical asset record, asset lifecycle, condition, assignment, maintenance plan, work orders, and retirement.
- Inventory (0017) may own spare parts and consumable accessories.
- Guest experience modules reference the asset and record only the operational capability or guest-facing availability needed for their workflows.

A durable item is not automatically a fixed asset for accounting purposes. Capitalization, depreciation, useful life, and financial treatment are determined by Finance & Accounting (0023) under approved accounting policy.

### 3.3 Consumable stock item

Examples:
- Toiletries, soap, shampoo, toilet paper, tissues, sanitary bags, cleaning supplies, batteries held as replaceable stock, and other consumables.
- Disposable guest supplies and single-use items.

Ownership:
- Inventory & Warehouse (0017) owns item catalogue where applicable, stock quantities, receipts, issues, transfers, counts, batches, expiry, quarantine, and valuation policy.
- Procurement & Supplier Management (0016) owns suppliers and purchasing workflows.
- Housekeeping (0019) owns room setup and replenishment task execution.
- Guest amenity modules such as 0107 define guest-facing plans, eligibility, instructions, and requests; they must reference stock rather than maintain parallel quantities.

A consumable may be supplied in a complimentary, package-included, contract-included, or paid context. Finance owns approved charges and accounting.

### 3.4 Reusable textile and linen

Examples:
- Bed sheets, pillowcases, duvets and covers, blankets, towels, bath mats, bathrobes, reusable fabric items, and related linen.

Ownership:
- Laundry & Linen (0027) owns textile catalogue where applicable, custody and movement states, clean/soiled/in-transit/quarantine lifecycle, laundry batches, quality checks, and costs.
- Housekeeping (0019) owns room placement, bed-making, bathroom setup, and room readiness.
- Inventory (0017) may own unopened or unissued new stock according to the approved handoff policy; once controlled as reusable operational linen, the authoritative custody lifecycle belongs to Laundry.

Do not create a second stock or asset ledger for the same linen. The transition from new stock to operational linen must be defined by an approved process before implementation.

### 3.5 Room capability or configuration attribute

Examples:
- Room has a bathtub, shower, bidet, magnifying mirror, kitchenette, accessible grab bars, particular bed configuration, bathroom storage, or a guest scale.
- Presence of a feature or service capability that may not need an individually maintained asset record.

Ownership:
- The relevant domain module owns the guest-facing meaning and capability definition.
- The room/property master data owner maintains physical room identity and approved configuration.
- Asset & Maintenance remains the authority for a linked durable asset where one exists.
- Housekeeping may verify presence and visible condition during room inspections but cannot certify engineering or legal compliance.

A capability record must be linked to the physical room and, where applicable, to its canonical asset or building-system reference. It must not create a duplicate physical object.

### 3.6 Guest-owned or guest-brought personal property

Examples:
- Suitcases, toiletries, clothing, personal devices, valuables, and other belongings brought by the guest.

These are not company assets, inventory, or room amenities. Do not create asset or stock records for guest property merely because it is present in a room.

If the property accepts custody of an item, use the relevant controlled guest-custody workflow, such as luggage services, valuables custody, lost and found, or package handling. Do not inventory or photograph personal belongings as part of ordinary room configuration or housekeeping.

### 3.7 Building and room systems

Examples:
- Water supply and drainage, HVAC, ventilation, electrical distribution, network infrastructure, electronic locks, and approved room automation.

Ownership is determined by the authoritative system:
- Facilities & Energy (0026): building utilities, meters, energy and water infrastructure.
- Asset & Maintenance (0015): maintainable physical equipment and work orders.
- IT & Communications (0029): approved network, telephony, IT endpoints, and related infrastructure.
- Guest Room Key & Access (0070): guest credential lifecycle and lock-access operations.
- Integrations & API Management (0041): approved external integration contracts and operational boundaries.

Guest-facing modules may reference capabilities and raise service/defect requests but must not maintain shadow system inventories or control records.

## 4. Classification decision procedure

For every newly discovered room or bathroom item, apply the following order:

1. Is it guest-owned property? If yes, do not classify it as company asset or stock; use a custody workflow only if the property formally accepts custody.
2. Is it a disposable or replenishable item? If yes, classify it as consumable stock under Inventory (0017), with guest-facing presentation under the relevant module.
3. Is it a reusable textile? If yes, use Laundry & Linen (0027) for its operational custody lifecycle.
4. Is it permanently installed or part of a building system? If yes, classify it as a building fixture/system component and assign Facilities (0026) and/or Asset & Maintenance (0015) ownership according to the approved asset policy.
5. Is it durable, reusable, movable equipment? If yes, determine whether the property requires individual asset tracking under 0015. Do not create an asset record solely because a guest-facing module mentions it.
6. Is it only a statement that a room offers a feature? If yes, record a room capability/configuration attribute and link any underlying asset/system reference where applicable.
7. Does it require periodic inspection, repair, calibration, or safety verification? If yes, link to the authoritative asset/system and maintenance or quality workflow; this does not change its primary classification.
8. Does it have a financial or chargeable aspect? If yes, Finance/Revenue policy determines accounting and guest charges; do not infer classification from price.

If an item plausibly fits more than one category, record one primary authoritative classification and additional non-owning tags/capabilities. Escalate unresolved cases to the designated Asset, Inventory, Laundry, Facilities, and Finance owners rather than creating duplicate records.

## 5. Canonical identity and relationships

The future data model should support, without prescribing table names or schema:
- A stable physical item or system identity where individual tracking is required.
- A room/property capability record for verified guest-facing features.
- A relationship from a room capability to one or more canonical assets or building-system references where applicable.
- Effective-dated room assignment and relocation history.
- Primary owning domain and accountable department.
- Classification category and lifecycle status.
- Source reference to the authoritative module.
- Inspection and maintenance references rather than copied work-order histories.
- Evidence and verification metadata where required by policy.

Do not use room number, display name, product name, serial number alone, or a free-text description as the only universal identity. Uniqueness and identifier rules must be designed during the later data-model phase.

## 6. Shared lifecycle and status rules

The classification framework should distinguish at least:
- Planned or expected.
- Physically verified.
- Available for guest use.
- Temporarily unavailable.
- Under inspection.
- Under maintenance.
- Removed from room.
- Transferred to another room/property.
- Retired or disposed.

These are conceptual states, not a mandate to use one universal status enum. Each authoritative domain may require its own lifecycle. A room capability may be unavailable while its underlying asset remains in service elsewhere; an asset may be under maintenance while a room record preserves historical presence.

Never infer that:
- A dispatched replacement has arrived.
- A maintenance ticket is closed because the room task is closed.
- An asset is safe because it is listed as available.
- A room feature exists because it appears in a template.
- A consumable is in stock because a room plan requests it.

## 7. Inspection, maintenance, and quality boundaries

- Asset & Maintenance (0015) owns technical inspection plans, work orders, repairs, maintenance evidence, and return-to-service authorization for assets under its policy.
- Housekeeping (0019) owns cleaning, visual checks, room setup, and readiness checks.
- Quality Management (0032) owns quality standards, audits, nonconformities, corrective actions, and SOP governance.
- Facilities & Energy (0026) owns building infrastructure and utility-related operations.
- Security & Safety (0021) owns incidents and safety response.
- Guest-facing decisions 0107–0114 may define what a guest-facing feature means, what staff should verify for service delivery, and how to report a defect. They must not independently certify technical safety, engineering compliance, or legal accessibility.

Inspection frequencies, technical tolerances, calibration intervals, and acceptance criteria must come from manufacturer documentation, qualified professionals, applicable law, or approved property policy. Do not invent universal values.

## 8. Room surveys and configuration governance

Before a pilot property configures its rooms:
- Conduct a physical survey of representative room types and all known exceptions.
- Record actual presence, type, condition, and location of fixtures and equipment.
- Identify items that require individual asset tracking, stock control, textile custody, or capability-only recording.
- Confirm owner department and responsible team for every classification.
- Reconcile existing asset, stock, linen, and maintenance records to avoid duplicates.
- Capture evidence only where necessary and authorized; avoid guest belongings and sensitive personal data.
- Have the responsible property departments review and sign off the classification.
- Preserve survey date, verifier, property/room scope, and subsequent correction history.

Room-type templates may be generated from verified patterns but must allow individual room exceptions. A template must never be treated as proof that a fixture or asset is physically installed.

## 9. Ownership and accountability matrix

| Record or activity | Authoritative owner |
|---|---|
| Durable asset identity, lifecycle, maintenance plan and work order | Asset & Maintenance 0015 |
| Consumable stock, stock movement, batch and expiry | Inventory & Warehouse 0017 |
| Reusable operational linen custody and laundry lifecycle | Laundry & Linen 0027 |
| Room cleaning, setup, visual checks and readiness | Housekeeping 0019 |
| Building utilities, water/energy infrastructure and meters | Facilities & Energy 0026 |
| Guest-facing amenity, comfort and equipment capabilities | Relevant guest domain decision (0107–0114) |
| Quality standards, audits and corrective actions | Quality Management 0032 |
| Safety incidents and emergency response | Security & Safety 0021 |
| Guest identity and canonical preferences | Guest Relations & CRM 0020, under consent/privacy rules 0081 |
| Guest charges, capitalization, depreciation and accounting treatment | Finance & Accounting 0023 |
| Supplier and purchasing records | Procurement & Supplier Management 0016 |
| IT/network and telephony infrastructure | IT & Communications 0029 |
| Guest room credential and lock-access lifecycle | Guest Room Key & Access 0070 |

Functional oversight does not grant cross-property execution rights. Access remains scoped by company, property, department, role, and task.

## 10. Examples

| Physical item or feature | Primary classification | Authoritative owner | Guest-facing reference |
|---|---|---|---|
| Shampoo bottle | Consumable stock | Inventory 0017 | Bathroom amenities 0107 |
| Refillable shampoo dispenser | Durable fixture/asset if individually tracked | Asset & Maintenance 0015 | Bathroom amenities 0107 |
| Bath towel | Reusable textile | Laundry 0027 | Bathroom amenities 0107 / Housekeeping 0019 |
| Wall-mounted shower mixer | Fixed fixture/building component | Maintenance 0015 / Facilities 0026 | Bathing experience 0109 |
| Bathroom grab bar | Fixed safety/accessibility fixture | Maintenance 0015; Safety/Accessibility oversight | Accessibility 0110 / 0065 |
| Bathroom cabinet | Durable fixture or room capability, per asset policy | Asset & Maintenance 0015 if tracked | Storage 0112 |
| Illuminated mirror | Durable fixture/asset with lighting capability | Asset & Maintenance 0015; electrical system owner as applicable | Mirrors/grooming 0113 |
| Bathroom scale | Durable equipment if individually tracked | Asset & Maintenance 0015 | Scale capability 0114 |
| Guest suitcase | Guest-owned property | No company asset owner; custody workflow only if accepted | Luggage services workflow |
| Toilet paper | Consumable stock | Inventory 0017 | Bathroom amenities 0107 |
| Bathroom exhaust fan | Building-system component / maintainable asset | Facilities 0026 / Asset & Maintenance 0015 | Room comfort request as applicable |
| Room television | Durable equipment if tracked | Asset & Maintenance 0015; IT 0029 for approved IT support | In-room entertainment 0099 |

These are classification examples, not mandatory accounting treatments. The company’s approved asset policy determines whether a particular durable item is individually tagged, grouped, or treated as a room capability.

## 11. Privacy, security, and audit

- Do not create inventories of guest personal belongings during room surveys or routine inspections.
- Do not collect guest health readings from bathroom equipment, including scales.
- Do not introduce cameras, microphones, biometric identification, or occupancy surveillance as a means of asset verification.
- Restrict asset, room, and maintenance information by least privilege and property scope.
- Record who verified or changed a room capability, asset assignment, or classification and when.
- Protect technical secrets, credentials, and sensitive integration payloads from asset notes, exports, and ordinary logs.
- Apply retention, deletion, access review, and incident controls through Information Security & Privacy Management (0045).

## 12. Reporting

Permitted reports include:
- Verified room capabilities by property and room type.
- Durable asset coverage and assignment exceptions.
- Consumable and linen references by authoritative owner.
- Unclassified or disputed items awaiting review.
- Duplicate identity candidates for reconciliation.
- Items with missing owner department or maintenance responsibility.
- Out-of-service equipment and unresolved room-readiness impact.
- Survey completion and room configuration verification status.

Reports must distinguish verified physical presence from template expectations and must not combine stock quantities, asset counts, and room capabilities into one misleading total.

## 13. Pilot questions to resolve before implementation

1. Which asset-tagging and capitalization policy is already approved by Finance?
2. Which durable room items require individual tracking, and which may be tracked by room or equipment group?
3. Which fixed building components are maintained as system-level records rather than individual room assets?
4. At what point does new linen stock transfer into Laundry's operational custody?
5. Which department owns physical room surveys and who approves exceptions?
6. Which existing asset, inventory, linen, and maintenance records must be reconciled before pilot configuration?
7. What minimum evidence is needed for room verification without collecting unnecessary personal or sensitive data?

## 14. Acceptance principles

The classification framework is ready for later design only when:
- Every example item has one primary authoritative owner.
- Cross-module references do not create duplicate physical identities or ledgers.
- Room capabilities are verified and distinguishable from expected template values.
- Asset, inventory, textile, building-system, and guest-owned categories are distinguishable.
- Financial treatment remains under Finance policy.
- Maintenance, housekeeping, quality, and safety responsibilities remain separate and auditable.
- Room survey history and classification changes are traceable.
- Privacy and property-scoped access requirements are preserved.
- The product remains one responsive Web Application.

## 15. Approval boundary

This document records an approved classification decision only. It does not authorize database schema design finalization, migrations, implementation, bulk asset tagging, inventory reconciliation, procurement, vendor selection, production changes, or deployment. Each requires a separately reviewed plan and explicit approval.
