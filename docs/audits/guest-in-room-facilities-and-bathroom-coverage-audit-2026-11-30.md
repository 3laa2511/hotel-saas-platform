# 0115 — Guest In-Room Facilities & Bathroom Coverage Audit

- **Status:** Approved audit; completed as a documentation review
- **Date:** 2026-11-30
- **Repository:** `3laa2511/hotel-saas-platform`
- **Branch:** `docs/phase-0-blueprint-import`
- **Audit scope:** Decisions 0107–0114 and their principal source-of-truth dependencies
- **Audit mode:** Read-only review of approved decision documents; no product implementation, schema, migration, or production changes.

## 1. Executive conclusion

The eight decisions provide broad coverage of guest-facing bathroom amenities, textiles and sleep comfort, bathing fixtures, accessibility/safety features, privacy and personal-hygiene fixtures, storage, mirrors/grooming fixtures, and optional weighing equipment.

**Conclusion: do not create another narrow bathroom submodule at this stage.** The current set is sufficient as a product-domain decomposition for planning. The remaining topics identified below should first be handled as explicit capabilities and ownership rules within existing decisions or the relevant building/maintenance workflows. A new decision should be proposed only if pilot-property discovery proves a distinct operational lifecycle, permissions model, or reporting requirement that cannot be represented cleanly in the existing owners.

This is a coverage assessment, not a declaration that every property contains every fixture. All equipment and amenities remain capability-based and property-configurable.

## 2. Decisions reviewed

| Decision | Coverage | Assessment |
|---|---|---|
| 0107 Bathroom Amenities & Toiletries | Toiletries, consumables, dispensers, amenity plans, replenishment, towels/bathrobes presentation, product safety | Core consumables and guest supplies are covered. Inventory, Housekeeping, Laundry, Procurement, and Finance retain their authoritative records. |
| 0108 Sleep Comfort & Bedding Preferences | Beds and bedding options, guest preferences, room setup, additional bedding | Relevant to in-room comfort, not bathroom fixtures. Preferences must remain voluntary and non-medical. |
| 0109 Bathroom Comfort & Bathing Experience | Shower/bath fixtures, bathing instructions, water pressure/temperature/flow, leaks and drainage | Core bathing experience is covered. Engineering and Facilities own technical systems and safe operating limits. |
| 0110 Bathroom Accessibility & Safety Features | Verified accessibility features, grab bars, shower seats, slip resistance, emergency pull cords where installed | Physical accessibility/safety features are covered without assuming regulatory compliance. |
| 0111 Bathroom Privacy & Personal Hygiene Facilities | Bidets/shattaf and hygiene fixtures, waste receptacles, bathroom privacy mechanisms and related guest-facing use | Covers guest-facing privacy and hygiene use. Interior privacy hardware must not duplicate guest-room credential/door-access management. |
| 0112 Bathroom Storage & Organization | Cabinets, drawers, shelves, holders, personal-item storage and room-level configuration | Covers fixed and provided storage fixtures. Must not record, inventory, or photograph guests' personal belongings. |
| 0113 Bathroom Mirrors & Personal Grooming Fixtures | Mirrors, magnifying/illuminated mirrors, grooming fixtures and associated electrical/safety issues | Covers mirror and grooming provision. Electrical infrastructure and durable-asset maintenance remain with their owners. |
| 0114 Bathroom Scales & Personal Weight Measurement Equipment | Room-provided scales, availability, inspection, maintenance, calibration where required | Covers optional equipment. Explicitly excludes collection or retention of guest weight and health readings. |

## 3. Coverage matrix

| Capability area | Primary decision/owner | Coverage result |
|---|---|---|
| Toiletries, toilet paper, tissues, sanitary bags, dispensers and guest consumables | 0107; Inventory 0017; Housekeeping 0019 | Covered |
| Towels, bath mats, bathrobes and reusable textiles | 0107 presentation; Laundry 0027 lifecycle; Housekeeping 0019 placement | Covered with clear ownership boundary |
| Bedding and sleep-comfort options | 0108; Laundry 0027; Housekeeping 0019 | Covered |
| Shower, bath, bathing fixtures, water comfort, leaks and drainage | 0109; Maintenance 0015; Facilities 0026 | Covered at guest-experience level; technical system ownership remains external |
| Accessibility and installed bathroom safety features | 0110; Guest Accessibility 0065; Maintenance 0015; Security & Safety 0021 | Covered, subject to physical verification and property-specific legal review |
| Bidets, handheld sprays and personal-hygiene fixtures | 0111; Maintenance 0015; Facilities 0026 | Covered at guest-facing level |
| Bathroom waste receptacles and hygiene-waste handling | 0111; Housekeeping 0019; Facilities/Sustainability as applicable | Partially specified; operational disposal rules need property SOPs, not a new guest module |
| Bathroom privacy latches/indicators | 0111; Maintenance 0015; Security & Safety 0021 | Covered; distinguish from room-entry credentials under 0070 |
| Cabinets, drawers, shelves, hooks and holders | 0112; Maintenance 0015; Inventory 0017 where stocked | Covered |
| Mirrors, magnifying mirrors and grooming fixtures | 0113; Maintenance 0015; IT 0029 only for approved connected infrastructure | Covered |
| Scales and measurement equipment | 0114; Maintenance 0015; Medical & Wellness 0058 only for separately approved assistance | Covered with strong data-minimization boundary |
| Guest requests and service communications | Guest Portal 0053; Messaging 0078; CRM 0020; Housekeeping 0019 | Covered by shared guest-service workflows |
| Room cleaning, inspection and readiness | Housekeeping 0019 | Existing authoritative owner |
| Durable assets, repairs and work orders | Asset & Maintenance 0015 | Existing authoritative owner |
| Consumable stock, spare parts and stock movements | Inventory 0017 | Existing authoritative owner |
| Building water, HVAC, energy and infrastructure | Facilities & Energy 0026 | Existing authoritative owner |
| Room access credentials and electronic locks | Guest Room Key & Access 0070 | Existing authoritative owner |
| Privacy, security, audit and retention | Information Security & Privacy 0045; Guest Preferences/Consent 0081 | Existing cross-cutting owners |

## 4. Overlap and duplication findings

### 4.1 0107 versus 0111

0107 owns toiletries and bathroom consumables, including toilet paper, tissues, sanitary bags, dispensers, and amenity products. 0111 owns the guest-facing use and privacy/hygiene aspects of installed personal-hygiene fixtures, including bidets and related privacy facilities. Keep the boundary explicit:
- Product/consumable catalogue, quantities, stock and replenishment remain 0107/0017/0019.
- Fixed fixture capability, guest instructions, privacy-related operation and defect reporting remain 0111 with 0015/0026 maintenance ownership.
- Do not create duplicate product stock or parallel amenity plans.

### 4.2 0109 versus 0111

0109 covers bathing experience and water comfort, including relevant shower/bath fixtures and water-flow concerns. 0111 covers personal-hygiene fixtures and guest privacy. Shared plumbing faults must create or reference one authoritative maintenance work order; avoid duplicate fault records. Engineering determines technical limits and repair clearance.

### 4.3 0110 versus other fixture decisions

0110 is the authority for verified bathroom accessibility and safety features. Other decisions may record the presence of a fixture for operational context, but must not independently certify accessibility, safety compliance, or suitability. Guest assistance needs remain governed by 0065 and applicable privacy rules.

### 4.4 0112 versus 0113

0112 owns storage and organization fixtures; 0113 owns mirrors and personal-grooming fixtures. A mirror cabinet may be represented as one physical asset with multiple capabilities, not duplicated assets or maintenance histories. The property asset register should identify the physical object and link relevant capability classifications.

### 4.5 0113 versus 0102 / 0029 / 0015

Mirror-integrated lighting is a fixture capability, not a second lighting circuit record. Building/room lighting controls remain under 0102; networked or connected equipment support remains under 0029 where approved; durable asset and electrical repair work remains under 0015. No connected mirror or camera/microphone capability is implied.

### 4.6 0114 versus 0058

A guest-room scale is an amenity/equipment item, not a medical service. 0114 must not collect readings or create a health profile. Any separate medical assistance is handled under 0058 and its stricter privacy controls.

## 5. Cross-cutting design requirements

These requirements should be preserved consistently across all eight decisions:

1. **Capability-based room records:** record only fixtures, amenities, and equipment actually verified at each physical room. Room-type templates are defaults, not proof of installation.
2. **One source of truth:** asset lifecycle and work orders in 0015; stock in 0017; room cleaning/readiness in 0019; textiles in 0027; building infrastructure in 0026; guest identity/preferences in 0020/0081; room credentials in 0070; financial postings in 0023.
3. **No duplicate ledgers:** feature modules may reference authoritative records and coordinate tasks, but must not maintain shadow stock, asset, laundry, guest, or accounting ledgers.
4. **No invented technical limits:** water temperature/pressure, electrical ratings, calibration tolerances, inspection intervals, and safety requirements must come from manufacturer documentation, qualified engineering, or approved property policy.
5. **Guest privacy by default:** no bathroom cameras, microphones, occupancy surveillance, personal-item inventories, or unnecessary guest profiling. No weight/health readings from scales.
6. **Property variation:** offerings, physical fixtures, room layouts, accessibility features, and service levels are configurable by property and actual room.
7. **Single Web Application:** all staff and guest-facing experiences remain in the same responsive browser-based Web Application; no native mobile app.
8. **Operational confirmation:** a request, dispatch, or task assignment is not proof that an item was delivered, a repair completed, or a room feature is available.
9. **Auditable corrections:** preserve history for room capability changes, equipment status, inspections, and maintenance outcomes.
10. **Human and legal review:** no unverified accessibility, medical, hygiene, product-safety, or regulatory claims.

## 6. Residual gaps and recommended treatment

The audit found several topics that are not fully explicit in the eight decisions. They do **not** currently justify another standalone guest module:

### A. Toilet and flushing-system technical lifecycle
The eight decisions do not establish a complete technical lifecycle for toilet bowls, cisterns, flush mechanisms, seats, bidet seats, or associated plumbing. Treat these as building fixtures/assets and maintenance work orders under 0015, with water/plumbing infrastructure under 0026. 0111 may retain the guest-facing hygiene/privacy experience. If the pilot requires guest-facing toilet functionality or defect workflows not covered by those owners, update the relevant decision only after review and approval.

### B. Bathroom ventilation, humidity, and odor control
Building ventilation, extraction, humidity control, and related infrastructure belong primarily to Facilities & Energy 0026 and Asset & Maintenance 0015. Guest-facing room comfort or service requests may be coordinated through existing Guest Relations/Housekeeping workflows. Do not create a separate guest bathroom ventilation module absent a distinct proven need.

### C. Bathroom cleaning chemicals and sanitation procedures
Housekeeping 0019 and Quality Management 0032 should own approved cleaning SOPs, chemical handling, dilution instructions, PPE, staff training, inspection evidence, and corrective actions. 0107 product safety applies to guest toiletries, not staff chemical-control procedures. No chemical formulas or exposure thresholds should be invented.

### D. Water quality and potable-water assurance
Facilities 0026 and applicable Quality/Compliance owners should govern building water systems, testing evidence, remediation, and approved guest notices. The guest amenity decisions must not claim that water is potable or safe without verified property evidence. This is not a reason to create a separate in-room bathroom module.

### E. Bathroom equipment inventory and room verification
Use the shared asset and room-readiness processes rather than separate duplicate registries. The property must decide which fixtures are tracked as assets, which are simple room capabilities, and which consumables are inventory items. A single physical object with multiple functions must not generate duplicate maintenance records.

## 7. Recommended pilot validation checklist

Before implementation at the pilot property, conduct a physical room survey and validate:

- Actual bathroom layout and fixture set by room type and individual exceptions.
- Installed shower/bath, toilet, bidet/shattaf, sinks, taps, drains, and any special fixtures.
- Verified accessibility features and room-specific limitations.
- Storage, mirror, grooming, electrical, and optional scale availability.
- Amenity and textile plans, including property-specific complimentary/paid rules.
- Cleaning and sanitation SOP ownership, chemical controls, and inspection frequency.
- Water, drainage, ventilation, and humidity issues with qualified engineering.
- Asset versus inventory classification and maintenance ownership.
- Guest-request channels and service fulfilment responsibilities.
- Privacy controls and prohibited data collection, including no bathroom surveillance and no scale readings.
- Emergency, outage, and manual fallback procedures.

The survey must record factual physical observations and evidence. It must not assume that a room complies with accessibility, fire, electrical, plumbing, health, or other legal standards merely because a feature is present.

## 8. Decisions and actions

| Item | Audit disposition |
|---|---|
| Keep decisions 0107–0114 | Retain as approved; no changes made by this audit. |
| Add a new narrow bathroom submodule now | Not recommended. |
| Create a separate toilet/flush module now | Not recommended; first validate 0015/0026 ownership and pilot requirements. |
| Create a separate ventilation/humidity module now | Not recommended; Facilities/Maintenance remain owners. |
| Create a separate bathroom cleaning/chemical module | Not recommended; use Housekeeping and Quality SOP governance. |
| Create a separate water-quality module | Not recommended within guest bathroom scope; use Facilities/Quality/Compliance governance. |
| Conduct physical pilot survey | Required before room-level configuration and implementation. |
| Change existing decisions | Not authorized by this audit; any amendment requires explicit review and approval. |

## 9. Final recommendation

Treat 0107–0114 as the current guest-room and bathroom capability set. Stop creating one-decision-per-fixture extensions unless a documented operational need demonstrates a genuinely independent lifecycle.

The next useful work is not another feature number: it is a pilot-property room and bathroom capability survey, followed by a cross-module ownership map for Housekeeping, Maintenance, Inventory, Laundry, Facilities, Accessibility, and Guest Relations. Only verified gaps should return for a new decision.

## 10. Approval and implementation boundary

This audit documents coverage and recommendations only. It does not amend any approved decision and does not authorize database schema changes, migrations, implementation, procurement, supplier selection, integrations, production changes, or deployment. Those require separately reviewed plans and explicit approval.
