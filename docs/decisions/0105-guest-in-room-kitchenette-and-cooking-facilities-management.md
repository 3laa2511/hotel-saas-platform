# 0105 — Guest In-Room Kitchenette & Cooking Facilities Management

- **Status:** Approved product decision
- **Decision area:** Guest-room kitchenettes, cooking facilities, equipment readiness, and safe operational handover
- **Operating scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** One responsive Web Application for desktop, tablet, and mobile browsers; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group records, prepares, inspects, maintains, and supports kitchenettes and cooking facilities provided within guest rooms, suites, serviced apartments, chalets, and other eligible accommodation units.

The capability applies only where a property actually provides such facilities. A standard hotel room must not be assumed to contain a kitchenette, cooking appliance, cookware, or food-preparation equipment.

The module coordinates guest-facing readiness and operational workflows. It does not replace engineering asset management, housekeeping, inventory, food-and-beverage operations, procurement, or finance.

## 2. Scope

Depending on the property and unit, the catalogue may include:
- Kitchenette presence and configured facility type.
- Counters, sinks, taps, cabinets, and approved work surfaces.
- Refrigerators, freezers, microwaves, kettles, coffee makers, toasters, and other approved small appliances.
- Cooking appliances such as hobs, cooktops, ovens, or induction units where explicitly installed and approved.
- Cookware, utensils, cutlery, crockery, glassware, and serving items.
- Waste and recycling facilities.
- Guest-facing operating instructions and safety notices.
- Pre-arrival and post-departure inspection checklists.
- Missing, damaged, dirty, unsafe, or malfunctioning item reports.
- Cleaning, replenishment, and room-readiness coordination.
- Guest requests for additional approved equipment or utensils.

The actual equipment inventory, appliance capabilities, and permitted use are property-specific and must be validated.

## 3. Relationship to Existing Modules and Source of Truth

- **0015 Asset & Maintenance Management:** owns asset registration, asset lifecycle, preventive maintenance, work orders, repair history, and maintenance cost records. This module references those assets and may raise work requests; it does not create a competing asset register.
- **0017 Inventory & Warehouse Management:** owns consumable and controlled stock quantities, receipts, issues, transfers, counts, and valuation. This module may request replenishment or report missing items but must not maintain a separate stock ledger.
- **0018 Food & Beverage Management:** owns food preparation, restaurant/bar operations, room service, minibar, and any managed food-service operation. A guest kitchenette is not a second F&B outlet or POS.
- **0019 Housekeeping & Room Readiness:** owns cleaning, room preparation, room inspections, task allocation, and readiness status. Kitchenette cleaning and setup must be coordinated through its workflows.
- **0022 Reservations & Front Office:** owns reservation, stay, room assignment, room moves, check-in, and check-out lifecycle.
- **0016 Procurement & Supplier Management:** owns suppliers, procurement, purchase orders, and supplier invoice workflows.
- **0023 Finance & Accounting:** owns approved charges, guest folios, payments, refunds, invoices, and accounting entries.
- **0021 Security & Safety Management:** owns safety incidents, emergency procedures, and security escalation.
- **0026 Facilities & Energy Management:** owns building-level utilities, meters, energy readings, and facilities consumption reporting.
- **0029 IT & Communications Management:** owns relevant IT/network infrastructure and support where a connected appliance or control relies on it.
- **0041 Integrations & API Management:** governs approved integration contracts, credentials, retries, and external-system boundaries.
- **0045 Information Security & Privacy:** governs access, security, audit, and retention.

No module listed above should have its authoritative records duplicated here.

## 4. Property and Room Configuration

Each property may configure:
- Whether a room, suite, apartment, or accommodation category includes a kitchenette.
- Facility type and permitted capability, such as beverage preparation only, reheating only, or approved cooking.
- The equipment and utensils assigned to each unit.
- Standard quantities and required setup.
- Applicable room types and individual room exceptions.
- Guest-facing instructions, warnings, and usage restrictions.
- Cleaning and inspection requirements.
- Replenishment rules and service responsibilities.
- Effective dates, policy versions, and approval history.

Templates may be used for similar units, but each physical unit must retain its own verified configuration. A template must not imply that an appliance is installed in every room of that type without confirmation.

## 5. Equipment and Utensil Register

The module may maintain a room-level operational checklist and references to authoritative records for:
- Appliance or item type and description.
- Room/unit and location within the kitchenette.
- Quantity and expected setup.
- Asset tag or inventory reference when one exists.
- Condition and last inspection result.
- Operational availability or restriction.
- Guest instruction and safety notice reference.
- Last reported fault, damage, or missing-item case.

Durable appliances remain assets under 0015. Consumable and controlled stock remains under 0017. The room-level checklist is not a replacement for either register.

Do not store passwords, access tokens, or other device secrets in ordinary equipment records.

## 6. Capability and Safety Classification

Each facility and appliance must be classified according to its actual approved capability. Examples include:
- Beverage preparation only.
- Heating or reheating only.
- Cooking permitted under property policy.
- Not for guest use.
- Temporarily unavailable pending inspection or repair.

Do not infer that a microwave, kettle, toaster, hob, oven, or other appliance is safe or permitted merely because it appears in a catalogue. Use and availability depend on verified installation, condition, manufacturer guidance, property policy, and applicable local requirements.

The system must not expose guest controls for a facility marked unavailable, restricted, or under maintenance.

## 7. Pre-Arrival Setup and Inspection

For a unit with a kitchenette, an approved setup checklist may include:
1. Confirm the assigned room and its configured kitchenette facilities.
2. Verify that required appliances and utensils are present.
3. Check visible cleanliness and hygiene.
4. Check for visible damage, unsafe conditions, or exposed wiring.
5. Confirm that required guest instructions and warnings are available.
6. Confirm that appliances are in the approved operational state.
7. Record missing, damaged, or unsafe items.
8. Route cleaning or maintenance exceptions to the responsible workflow.
9. Confirm completion through the Housekeeping/Room Readiness process.

A completed checklist is evidence of a recorded inspection, not a guarantee that hidden defects do not exist. Any suspected electrical, gas, fire, water, or other safety issue must be escalated and the affected equipment or facility restricted until an authorized person clears it.

## 8. Cleaning, Hygiene, and Turnover

- Kitchenette cleaning is part of the approved Housekeeping workflow.
- Properties define cleaning frequency, responsible roles, required materials, and inspection criteria.
- Food-contact surfaces, sinks, utensils, cookware, and appliances must be cleaned according to applicable hygiene procedures and manufacturer instructions.
- Used or visibly contaminated utensils must not be marked ready without the required cleaning and inspection.
- Items requiring replacement or specialist cleaning must be routed to the responsible department.
- Room turnover must include a review of missing, damaged, or unserviceable items.
- The module must not mark the room ready independently of 0019.

## 9. Guest Instructions and Use

Where facilities are available, the guest-facing experience may provide:
- A clear list of facilities actually present in the assigned unit.
- Plain-language operating instructions.
- Relevant warnings and permitted-use restrictions.
- Guidance for reporting a malfunction or unsafe condition.
- A request path for approved additional utensils or equipment.
- Contact information or service request routing through approved guest channels.

Instructions must be consistent with the actual model and installation. Do not publish generic instructions that could be unsafe for a different appliance.

The platform is not an appliance remote-control system unless a future, separately approved integration explicitly supports a defined device capability. No remote activation of cooking appliances is authorized by this decision.

## 10. Guest Requests and Additional Items

Guests may request approved additional utensils, cookware, or equipment through the Guest Portal or authorized staff channels.

- Requests must be checked against property policy, availability, safety, and the room's approved facility type.
- Items must not be supplied if their use is prohibited or the property cannot safely support them.
- Fulfilment and delivery must be recorded.
- Any charge must be disclosed and authorized through the applicable Finance/Front Office workflow before fulfilment.
- The module must not create a charge, payment, or folio entry directly.
- Reusable items issued to a room may require custody/return tracking under property policy.
- Requests for food, ingredients, catering, or meal preparation must route to 0018 or another approved F&B workflow.

## 11. Missing, Damaged, or Unsafe Items

Record issues such as:
- Missing utensils, cookware, or equipment.
- Damaged or broken crockery or glassware.
- Appliance not powering on or operating abnormally.
- Leaks, blocked drains, damaged taps, or water issues.
- Electrical, gas, heat, smoke, or burning smell concerns.
- Excessive dirt, pests, contamination, or hygiene concerns.
- Missing safety instructions or damaged warning labels.

Operational handling:
- Restrict access or mark the affected facility unavailable where safety may be affected.
- Notify Housekeeping for cleaning and room-readiness implications.
- Raise an Asset & Maintenance work request under 0015 for equipment or facility faults.
- Route building utility or infrastructure issues to 0026 or the relevant engineering team.
- Escalate safety incidents under 0021.
- Record the room impact without silently changing reservation or stay records.
- Do not charge the guest for damage or missing items automatically; any assessment and charge must follow approved evidence, policy, dispute handling, and Finance controls.

## 12. Maintenance and Asset Lifecycle

- Durable appliances and installed equipment are registered and maintained under 0015.
- Preventive maintenance schedules and technical repair records remain in 0015.
- This module may display an equipment status and link to the relevant work order.
- A work order being created does not mean the equipment is repaired.
- Only an authorized maintenance role may clear a maintenance restriction after inspection.
- Replacement or disposal follows asset and procurement policies.
- No appliance brand, service provider, warranty, or maintenance contract is assumed.

## 13. Inventory and Replenishment

- Inventory (0017) remains authoritative for controlled stock, receipts, issues, transfers, counts, and valuation.
- This module may request replacement utensils or consumables and record room setup requirements.
- Replenishment must be traceable to an approved stock issue or purchasing workflow.
- Missing, broken, discarded, or replaced items must have an appropriate reason and disposition.
- Durable asset replacements must follow 0015 and Procurement 0016 where applicable.
- Do not create a parallel count or valuation ledger in this module.

## 14. Utilities and Energy Considerations

- Building-level electricity, gas, water, and energy reporting belongs to 0026.
- Appliance energy characteristics may be referenced from verified technical records where available.
- The module may support operational reminders to switch off or safely isolate equipment according to approved property procedures.
- It must not remotely switch cooking equipment, gas supplies, or safety systems.
- Do not claim energy savings without validated meter data and an approved measurement method.
- Guest use must not be monitored through cameras, microphones, or invasive behavioral tracking.

## 15. Room and Stay Lifecycle

- Kitchenette configuration is attached to the physical room/unit, not inferred from the guest profile.
- Before check-in, Housekeeping verifies the facilities and setup required for the assigned room.
- A room move triggers review of the destination unit's actual facilities and any outstanding requests.
- At check-out, Housekeeping inspects the kitchenette and records missing, damaged, or unclean items.
- Checkout must not automatically create a damage charge or imply that an item was consumed.
- Room readiness remains owned by 0019 and room assignment/stay state remains owned by 0022.
- In serviced apartments or longer stays, property policy may define periodic inspections, replenishment, and maintenance access with appropriate guest notice.

## 16. Permissions and Approvals

- Access is scoped by company, property, department, role, and assigned task.
- Housekeeping may complete approved room setup and cleaning checks.
- Engineering/maintenance roles may inspect, restrict, repair, and clear equipment according to their authorization.
- Property management may approve facility policies and guest-use restrictions.
- Only authorized roles may change equipment capability classifications or safety instructions.
- Approval workflows follow 0004; no monetary or safety approval thresholds are invented here.
- Staff overrides, unsafe-condition closures, and exceptions require an attributable audit record.
- Functional oversight does not grant cross-property execution rights.

## 17. Guest Communication

- Guest-facing information and requests use the existing responsive Web Application.
- Communications follow Guest Communication 0078 and guest preferences/consent rules under 0081.
- Do not expose internal maintenance notes, security details, or other guests' information.
- A notification failure must not be treated as proof that a guest request was not received or fulfilled.
- Emergency reporting must use the property's approved emergency channels and must not depend solely on this module.

## 18. Reporting

Potential operational reports include:
- Units with kitchenettes and their verified facility configurations.
- Pre-arrival inspection completion and exceptions.
- Missing, damaged, unavailable, or restricted equipment.
- Cleaning and turnover exceptions.
- Maintenance requests, open faults, and downtime using 0015 records.
- Additional-item requests and fulfilment.
- Inventory replacement and issue trends using 0017 data.
- Safety incidents routed through 0021.
- Property-level readiness and recurring defect trends.

BI & Executive Reporting (0043) owns official KPI definitions. Do not report equipment availability, safety compliance, maintenance performance, or cost savings without validated source records and definitions.

## 19. Security, Privacy, and Audit

- Enforce server-side authorization and property-level data isolation.
- Keep audit history for configuration changes, inspection outcomes, restrictions, clearances, overrides, and guest-request fulfilment.
- Collect only the guest and stay information needed for service delivery.
- Apply retention and access policies under 0045.
- Do not use cameras, microphones, facial recognition, or continuous monitoring to inspect guest kitchenette use.
- Do not infer guest cooking habits, health status, diet, or other sensitive attributes.
- Keep appliance credentials and network secrets in approved secret-management systems, not ordinary records.

## 20. Integrations and Outage Handling

- Reservations/Front Office (0022), Housekeeping (0019), Asset & Maintenance (0015), Inventory (0017), Procurement (0016), F&B (0018), Facilities & Energy (0026), Security & Safety (0021), and Finance (0023) remain the authoritative owners of their respective workflows.
- Approved integrations follow 0041.
- No connected appliance, IoT platform, building-management system, vendor, or protocol is selected or assumed.
- Failed integration calls must not be represented as completed maintenance, inventory movement, guest charge, or room readiness.
- Where digital workflows are unavailable, staff follow an approved manual inspection and safety procedure, then reconcile records when service is restored.
- Safety-critical restrictions and escalation must remain effective during system outages; the hotel must maintain independent physical and operational safety procedures.

## 21. Explicit Exclusions

This decision does not authorize:
- Assuming every room has a kitchenette or cooking facilities.
- Installing or purchasing appliances or equipment.
- Replacing the asset, maintenance, inventory, procurement, F&B, housekeeping, or finance modules.
- Remote activation or control of cooking appliances, hobs, ovens, gas valves, or heating elements.
- Bypassing appliance safety interlocks, fire systems, electrical protections, or gas safety procedures.
- Providing food, ingredients, catering, or meal preparation as a new F&B operation.
- Automatic damage assessments, guest penalties, or folio charges.
- Guest surveillance, behavior profiling, or recording of kitchenette activity.
- A native iOS or Android application.
- Selecting a hardware vendor, device protocol, service provider, or external integration.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this capability at the pilot property, confirm:
1. Which room types and individual units actually contain kitchenettes or cooking facilities.
2. The exact appliance, utensil, and cookware catalogue per unit.
3. Which appliances are permitted for guest use and under what restrictions.
4. Which facilities are beverage-only, reheating-only, or approved for cooking.
5. The applicable electrical, gas, fire, ventilation, water, and food-hygiene requirements.
6. The responsible departments for setup, cleaning, inspection, maintenance, and guest requests.
7. The inspection checklist and evidence required before room release.
8. The process for missing, broken, contaminated, or unsafe items.
9. The guest instruction language and approved appliance-specific manuals.
10. The inventory and asset references for items that require stock or asset control.
11. How room moves, long stays, and periodic inspections are handled.
12. Whether additional equipment may be issued and whether any approved charges apply.
13. How maintenance restrictions are applied and cleared.
14. The manual safety fallback during platform or integration outages.
15. Any local legal, fire, electrical, gas, accessibility, and public-health review required before launch.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize procurement, installation, appliance use, safety certification, supplier selection, pricing, guest damage charges, integrations, schema changes, migrations, implementation, production configuration, deployment, or launch. Those require separate operational, engineering, food-safety, legal, privacy, and financial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Kitchenette presence and capability are configured per actual room/unit, not assumed universally.
2. Room-level setup checklists do not replace authoritative asset or inventory records.
3. Appliance use restrictions and safety status are visible and enforced in staff workflows.
4. Housekeeping owns cleaning and room readiness.
5. Asset & Maintenance owns durable equipment, work orders, repairs, and maintenance clearance.
6. Inventory owns stock quantities and movements.
7. F&B owns food preparation, sales, minibar, and room-service workflows.
8. Finance owns guest charges and accounting.
9. Guest requests cannot bypass property safety policy or create unapproved charges.
10. Suspected safety hazards trigger restriction and escalation, not ordinary task closure.
11. No remote cooking-appliance control or surveillance is introduced by this module.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
