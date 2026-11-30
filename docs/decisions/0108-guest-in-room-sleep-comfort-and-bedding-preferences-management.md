# 0108 — Guest In-Room Sleep Comfort & Bedding Preferences Management

- **Status:** Approved product decision
- **Decision area:** Guest sleep-comfort preferences, bed configuration, bedding setup, and additional bedding requests
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group configures, records, prepares, fulfils, and maintains guest sleep-comfort and bedding arrangements across hotels, serviced apartments, chalets, guesthouses, and other accommodation types.

The capability covers guest-selectable preferences and operational setup for beds, pillows, mattresses, duvets, blankets, sheets, mattress protectors, and related bedding accessories where provided by a property.

Preferences are optional and must not be treated as medical facts or inferred from sensitive characteristics. Actual available products and configurations vary by property and room.

## 2. Scope

Depending on property capability, the catalogue may include:
- Pillow types, sizes, fill materials, and firmness categories.
- Mattress types, sizes, and verified firmness categories.
- Mattress toppers and protectors.
- Sheets, duvet covers, duvets, comforters, and blankets.
- Additional pillows, blankets, and bedding sets.
- Bed configuration options, such as twin, double, or other supported arrangements, where applicable.
- Guest preferences for pillow or bedding selection.
- Pre-arrival bed setup and room inspection checklists.
- Additional bedding requests during a stay.
- Cleaning, replacement, quarantine, and availability coordination.
- Guest-facing descriptions and instructions for available choices.

The module does not guarantee that every option is available at every property or room. It must display only choices that the property has confirmed and can fulfil.

## 3. Relationship to Existing Modules and Source of Truth

- **0027 Laundry & Linen Management:** owns linen and textile catalogue, clean/soiled/in-transit/quarantine states, custody and movement, laundry batches, processing, quality checks, and costs. This module defines guest-facing setup requirements and references Laundry records; it does not own textile lifecycle.
- **0019 Housekeeping & Room Readiness:** owns bed-making, room setup, cleaning, inspection, task assignment, and readiness. Bedding preparation and additional-item delivery must be coordinated through Housekeeping.
- **0017 Inventory & Warehouse Management:** owns stock quantities and movements for controlled bedding supplies, pillows, blankets, protectors, and replacement items where stocked. This module must not create a parallel stock ledger.
- **0015 Asset & Maintenance Management:** owns durable bed frames, mechanical/adjustable bed systems, and registered equipment, including maintenance and work orders. Ordinary linen and bedding textiles remain under 0027.
- **0022 Reservations & Front Office:** owns room assignment, bed configuration associated with a reservation, room moves, check-in, and check-out.
- **0020 Guest Relations & CRM:** owns canonical guest profile and approved guest preferences/history. This module may consume only the minimum relevant preference needed for a stay.
- **0053 Guest Portal & Digital Concierge:** provides the secure guest-facing browser portal through which supported requests may be submitted.
- **0078 Guest Communication & Messaging:** owns approved guest communication channels and communication lifecycle.
- **0081 Guest Preferences, Privacy & Consent:** governs preference purpose, consent where required, withdrawal, and retention.
- **0023 Finance & Accounting:** owns approved charges, guest folios, payments, refunds, and accounting entries.
- **0032 Quality Management & Standards:** owns quality inspections, nonconformities, corrective actions, and SOP governance.
- **0045 Information Security & Privacy:** governs access, classification, security, audit, and retention.

No authoritative textile, inventory, room, guest identity, or financial records are duplicated here.

## 4. Property and Room Configuration

Each property may configure:
- Bed and bedding configurations by room type and physical unit.
- Supported pillow types, sizes, materials, and firmness labels.
- Mattress and topper options where the property can actually provide them.
- Standard quantities of sheets, pillows, duvets, blankets, and protectors.
- Additional bedding options and maximum fulfilment limits.
- Guest-facing descriptions, availability, and request deadlines.
- Cleaning, inspection, replacement, and storage procedures.
- Which options are complimentary, included, or chargeable, if any.
- Effective dates, policy versions, and approval history.

Templates may define a default setup, but room-specific configuration must reflect the actual bed and bedding available. Do not promise a choice based solely on a room-type template if the physical unit cannot fulfil it.

## 5. Bedding Catalogue and Descriptions

A bedding option may include:
- Stable item or option reference.
- Guest-facing name and description.
- Category, size, material, fill type, and firmness label where verified.
- Applicable bed sizes and room types.
- Availability and fulfilment limits.
- Cleaning and handling instructions.
- Laundry or inventory reference.
- Supplier or product reference where relevant.
- Complimentary/included/paid classification.
- Effective date and approval status.

Use plain, factual descriptions. Do not make unverified claims about therapeutic, orthopedic, allergy-safe, antimicrobial, cooling, or medical benefits. Firmness labels and material descriptions must be based on supplier information or approved property specifications.

## 6. Guest Sleep Preferences

Guests may optionally express practical preferences such as:
- Preferred pillow type or firmness category.
- Request for an additional pillow or blanket.
- Preference for a lighter or warmer bedding option, where supported.
- Preference for a particular available bed setup.
- Request for a mattress topper, if the property offers one.
- Request to have a specific available setup prepared before arrival.

Controls:
- Preferences are voluntary and may be changed or withdrawn.
- Record only what is needed to fulfil the guest's current or future approved request.
- Do not infer preferences from age, disability, medical condition, nationality, religion, or other sensitive characteristics.
- Do not convert a preference into a medical note or diagnosis.
- Do not assume a historical preference is still valid; apply the guest's current consent and preference rules.
- Distinguish a guest preference from a confirmed operational arrangement.
- Where a preference cannot be fulfilled, communicate the limitation clearly and offer an available alternative where appropriate.

Canonical guest preference records remain under CRM and the privacy rules of 0081. The room task should contain only the operational instruction needed by authorized staff.

## 7. Bed Setup and Pre-Arrival Preparation

A configurable bed setup plan may specify:
- Confirmed bed configuration for the assigned room.
- Standard pillow and bedding quantities.
- Selected guest preferences applicable to the stay.
- Additional approved items.
- Required clean textile status.
- Bed-making and presentation checklist.
- Inspection criteria and responsible role.

A typical workflow:
1. Read the confirmed room assignment and actual room capabilities.
2. Retrieve only the current relevant guest preference or request.
3. Check whether the requested option is available and compatible with the bed.
4. Obtain clean textiles through Laundry (0027).
5. Prepare the bed through Housekeeping (0019).
6. Inspect cleanliness, condition, quantity, and presentation.
7. Record fulfilment or an exception.
8. Confirm room readiness only through the authoritative Housekeeping workflow.

A preference record or task assignment is not proof that the bedding was prepared or delivered.

## 8. Additional Bedding Requests During a Stay

Guests may request additional pillows, blankets, duvets, or other approved bedding through the Guest Portal or authorized staff channels.

- Check actual property and room capability.
- Check available clean stock through Laundry/Inventory as appropriate.
- Confirm whether the request is complimentary, included, or chargeable.
- Create a Housekeeping fulfilment task.
- Record accepted, prepared, dispatched, delivered, unavailable, declined, and cancelled states as applicable.
- Record the quantity and item actually delivered.
- Do not promise availability until it is confirmed.
- Do not deliver soiled, quarantined, damaged, or otherwise unserviceable textiles.
- If a request cannot be fulfilled, communicate clearly and record the reason.

## 9. Hygiene, Cleaning, and Textile Condition

- Laundry (0027) owns cleaning and processing of reusable bedding textiles.
- Housekeeping (0019) owns bed setup, room inspection, and replacement during room servicing.
- Clean, soiled, in-transit, quarantined, and damaged states must remain distinct.
- A textile must not be represented as clean unless the Laundry process confirms the required state.
- Stained, torn, wet, contaminated, pest-affected, or otherwise suspect bedding must be removed from guest use and routed to the approved workflow.
- Mattress protectors and reusable toppers must follow their approved cleaning and inspection procedure.
- Disposable or single-use items, if any, must follow the relevant inventory and disposal process.
- Do not claim a textile is allergen-free or medically safe without verified evidence and approved wording.

## 10. Mattress and Bed Equipment

- Bed frames, adjustable bases, and other durable equipment are assets under 0015 where registered.
- Mattress and topper product details may be referenced for guest-facing descriptions, but textile processing and cleaning records remain with their owning workflows.
- Faults such as broken bed frames, unstable supports, malfunctioning adjustable bases, or unsafe mechanisms must be routed to Asset & Maintenance.
- Do not remotely operate adjustable beds unless a separately approved and validated integration exists.
- Do not assume that all beds are adjustable or that every mattress can be exchanged during a stay.
- A room with a safety-relevant bed defect must follow the property restriction and room-readiness process.

## 11. Room, Reservation, and Stay Lifecycle

- Bedding preferences and setup tasks must be linked to the correct room and stay.
- Before check-in, preparation uses the confirmed room assignment and current applicable preferences.
- A room move triggers a new capability check against the destination room; the old room's setup must not be assumed to transfer.
- Reservation changes must update pending tasks without rewriting completed historical records.
- Long stays may support periodic bedding replacement and guest requests under property policy.
- At check-out, Housekeeping inspects bedding and routes used textiles to Laundry.
- Check-out does not itself prove damage, loss, or chargeable use.
- Reservations (0022) owns room assignment and stay state; Housekeeping (0019) owns readiness.

## 12. Complimentary, Included, and Paid Options

- Standard bedding setup may be complimentary under property policy.
- Room-rate, package, or corporate inclusions must be validated against their owning entitlement.
- Any paid upgrade, special bedding hire, or additional service must have a disclosed price and required guest/payer authorization.
- Do not infer a charge because a guest requested, used, or retained an item in the room.
- Any approved charge is handed to Finance (0023) through an authorized workflow.
- This module must not create ledger entries, capture payments, issue refunds, or alter folio balances.
- Any damage or loss claim requires approved evidence, policy, dispute handling, and Finance review; no automatic charge is permitted.

## 13. Accessibility and Special Assistance

- Where a guest voluntarily requests an accessible or practical bedding arrangement, staff may record the minimum operational instruction required to fulfil it.
- Any accessibility-specific assistance must coordinate with 0065 Guest Accessibility & Special Assistance.
- Do not infer disability or medical need from a bedding choice.
- Do not promise clinical or therapeutic outcomes.
- If a request requires specialist assessment or equipment beyond property capability, route it to the appropriate trained staff and communicate limitations.
- Apply privacy and retention controls to any sensitive information received.

## 14. Roles, Permissions, and Approvals

- Enforce server-side authorization scoped by company, property, department, role, and assigned task.
- Housekeeping may prepare beds, deliver approved additional items, and complete inspections.
- Laundry roles control textile processing, cleanliness state, and quarantine clearance.
- Inventory roles control stock movements and counts.
- Maintenance roles control bed-equipment work orders and technical clearance.
- Authorized property roles approve catalogue options, exceptional charges, and policy changes.
- Approval workflows follow 0004; no thresholds are invented here.
- Staff overrides, substitutions, and exception closures require actor, timestamp, and reason.
- Central functional oversight does not grant cross-property execution rights.

## 15. Guest Communication and Preference Privacy

- Guest-facing preferences and requests use the existing responsive Web Application and approved guest portal.
- Apply 0078 communication controls and 0081 preference/consent rules.
- Do not expose internal staff notes, operational details, or other guests' data.
- Keep room-task instructions minimal and operational.
- Do not store medical explanations where a non-sensitive practical instruction is sufficient.
- Do not infer or generate sensitive personal attributes using AI.
- A failed notification must not be treated as proof that a request was not received or fulfilled.

## 16. Reporting

Potential operational reports include:
- Supported bedding options by property and room type.
- Guest preferences and request fulfilment, using minimized and authorized data.
- Pre-arrival bed setup completion and exceptions.
- Additional bedding requests and fulfilment times.
- Clean textile availability and quarantine exceptions using Laundry records.
- Bed equipment defects and maintenance downtime using Asset & Maintenance records.
- Repeated guest complaints or quality issues.
- Stock usage and replacement trends using Inventory data.

BI & Executive Reporting (0043) owns official KPI definitions. Do not report health outcomes, therapeutic benefits, or service-performance claims without validated evidence and approved definitions.

## 17. Security, Privacy, and Audit

- Apply least-privilege, server-side authorization and property-level data isolation.
- Audit preference access where required, preference-to-task use, setup completion, substitutions, overrides, and exception closure.
- Collect only the information needed for the specific guest-service purpose.
- Apply guest privacy and consent requirements under 0081 and information-security controls under 0045.
- Do not use cameras, microphones, sleep tracking, biometric monitoring, or continuous room surveillance as part of this module.
- Do not infer sleep disorders, health conditions, disability, or other sensitive traits.
- Preserve history and correction reasons rather than silently overwriting completed records.

## 18. Integrations and Outage Handling

- Integrations with CRM, Reservations, Guest Portal, Housekeeping, Laundry, Inventory, Asset & Maintenance, Finance, and Accessibility follow 0041.
- No bedding supplier, smart bed, sleep sensor, mattress telemetry, or external provider is selected or assumed.
- Failed integration calls must not be represented as completed textile processing, room setup, delivery, maintenance, or financial posting.
- Use idempotent requests and reconciliation for retries to avoid duplicate requests or stock movements.
- During platform outages, staff follow approved manual bed preparation, hygiene, and guest-service procedures, then reconcile records after recovery.
- Cleanliness, quarantine, and safety restrictions must remain effective even if the web application is unavailable.

## 19. Explicit Exclusions

This decision does not authorize:
- Assuming every property or room supports the same bedding options.
- Replacing Laundry, Housekeeping, Inventory, Asset & Maintenance, Reservations, CRM, or Finance.
- A parallel textile custody or stock ledger.
- Medical, therapeutic, orthopedic, allergen-free, or sleep-health claims without verified evidence and approval.
- Sleep tracking, biometric monitoring, cameras, microphones, or guest surveillance.
- Remote control of beds or adjustable bases.
- Automatic guest charges for additional, used, missing, or damaged bedding.
- Inferring sensitive traits from bedding preferences.
- Selecting suppliers, mattress brands, sleep sensors, connected beds, or external integrations.
- A native iOS or Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 20. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which room types and individual units support each bed and bedding configuration.
2. The approved pillow, mattress, topper, duvet, blanket, and linen catalogue.
3. The factual product descriptions and firmness/material labels that may be shown to guests.
4. Which bedding options are standard, complimentary, included, or chargeable.
5. The guest preference collection channel, timing, retention, and withdrawal process.
6. How current preferences are distinguished from historical preferences.
7. The pre-arrival bed setup and inspection checklist.
8. The process for additional bedding requests and service windows.
9. Laundry cleaning, processing, clean-stock, quarantine, and replacement procedures.
10. Inventory controls for any separately stocked bedding items.
11. Maintenance escalation for bed frames and adjustable equipment.
12. Handling of damaged, stained, contaminated, or missing bedding.
13. Room-move and long-stay bedding workflows.
14. Coordination with Accessibility & Special Assistance where required.
15. How any paid option is disclosed, authorized, and handed to Finance.
16. Applicable local hygiene, consumer, accessibility, privacy, and safety requirements.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize procurement, mattress or bedding replacement programmes, supplier selection, new laundry procedures, connected-bed or sleep-monitoring technology, pricing, guest charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate operational, engineering, quality, accessibility, privacy, legal, and financial review as applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Bedding options and standard setups are configurable by property and actual room.
2. Guest preferences are voluntary, current, purpose-limited, and distinct from confirmed fulfilment.
3. No medical or sensitive attribute is inferred from a bedding preference.
4. Laundry (0027) remains authoritative for textile processing, custody, cleanliness, and quarantine.
5. Housekeeping (0019) remains authoritative for bed setup, inspection, and room readiness.
6. Inventory (0017) remains authoritative for stock movements and counts.
7. Asset & Maintenance (0015) remains authoritative for durable bed equipment and work orders.
8. Room moves trigger destination-room capability checks.
9. Additional requests and delivery outcomes are traceable.
10. Complimentary, included, and paid options are explicit; no automatic charge is created.
11. No sleep tracking, surveillance, or unsupported therapeutic claim is introduced.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
