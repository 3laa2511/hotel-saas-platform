# Pilot Property Room & Physical Environment Survey Pack

- **Status:** Approved planning deliverable
- **Date:** 2026-11-30
- **Repository:** `3laa2511/hotel-saas-platform`
- **Branch:** `docs/phase-0-blueprint-import`
- **Related decisions:** 0015–0019, 0021–0023, 0026, 0029, 0032, 0038, 0045, 0049, 0065, 0070, 0101–0118, 0120–0130
- **Related audit:** [Guest Room Physical Environment Coverage & Overlap Audit (0116–0130)](../audits/guest-room-physical-environment-coverage-and-overlap-audit-2026-11-30.md)
- **Purpose:** A reusable, evidence-led planning pack for authorized personnel to survey one pilot property before room-level configuration and technical design.
- **Boundary:** This document is a survey framework, not an inspection certificate, engineering specification, implementation authorization, or statement that any particular property has been surveyed.

## 1. Objectives and expected outputs

The pilot survey should establish, with traceable evidence:

1. Which buildings, floors, accommodation types, room types, individual rooms, and private/shared outdoor spaces exist at the pilot property.
2. What physical elements are actually present in representative rooms and known exceptions.
3. How each element is classified: fixed building fabric, durable movable FF&E, consumable stock, reusable textile, room capability/configuration, or guest-owned property.
4. Which records already exist in asset, inventory, maintenance, procurement, finance, facilities, housekeeping, safety, IT, and document-management processes.
5. What condition or discrepancy is visibly observed and which authorized department owns its assessment or resolution.
6. Which claims require specialist inspection, manufacturer documentation, statutory records, or other qualified evidence.
7. Which room features can truthfully be represented to guests and used by reservations, housekeeping, maintenance, and front office.
8. Which gaps are real product/workflow gaps versus missing property data, missing evidence, or an operational policy decision.

Expected outputs:
- Property and room-type register.
- Room-by-room survey register.
- Room physical inventory and classification worksheet.
- Room layout and physical-feature evidence index.
- Condition/defect and discrepancy register.
- Specialist review and approval register.
- Department ownership and escalation matrix.
- Pilot findings and decision log, including unresolved questions and proposed follow-up actions.

## 2. Survey principles

- **One responsive Web Application:** any future survey workflow is browser-based and responsive on desktop, tablet, and mobile. No separate native Android or iOS application is in scope.
- **One canonical identity:** link to existing asset, stock, work-order, document, or system identifiers where available. Do not create duplicate authoritative records.
- **Observe, do not assume:** a room template, drawing, purchase record, or verbal statement is not proof of current installed condition.
- **Separate states:** specified, ordered, received, installed, verified, inspected, accepted, operational, unavailable, under maintenance, and retired are distinct.
- **Separate capability from certification:** a recorded feature does not prove regulatory compliance, safety, accessibility, or engineering performance.
- **Minimum necessary data:** do not photograph, catalogue, or otherwise collect guest belongings, identity documents, personal data, or occupied-room contents unless a documented lawful operational need and approved procedure require it.
- **Respect occupancy and access:** survey only with property authorization and appropriate guest/staff coordination. Do not enter occupied rooms without the property's approved process.
- **No unqualified testing:** surveyors record observations and evidence; technical tests and acceptance are performed by qualified personnel.
- **Preserve history:** do not overwrite existing asset, room, defect, or maintenance history to make a survey appear consistent.
- **Property variation is expected:** never assume every room has a balcony, kitchenette, safe, bathtub, accessible features, or the same finish specification.

## 3. Survey scope and sampling plan

### 3.1 Property-level scope

Capture:
- Operating property name and internal property identifier.
- Accommodation/property type and operating status.
- Buildings, wings, floors, blocks, and zones.
- Room-numbering convention and any duplicate/legacy identifiers.
- Public, staff-only, service, restricted, and guest areas relevant to room access.
- Property timezone and the source of room/floor plans.
- Departments and responsible managers participating in the survey.
- Existing room, asset, maintenance, inventory, and document systems or registers.

### 3.2 Room-type coverage

List every active room type and variant, including where applicable:
- Standard/single/double/twin rooms.
- Superior/deluxe/executive/premium variants.
- Suites and multi-room accommodation.
- Accessible or specially configured rooms.
- Family, connecting, or adjoining-room arrangements.
- Serviced/hotel apartments and units with kitchenettes.
- Chalets, tourist units, guesthouses, or other non-standard accommodation.
- Rooms temporarily out of service or under refurbishment.

These are examples, not a mandatory taxonomy. Use the actual property catalogue.

### 3.3 Sampling approach

- Build a complete room list before sampling.
- Survey at least one representative room for each materially distinct room type and physical configuration.
- Include every known outlier, renovated room, accessible room, room with private outdoor space, room with a kitchenette, and room with known defects where authorized.
- Expand sampling when rooms within one type differ in layout, finishes, equipment, age, or condition.
- Record the sampling rationale and explicitly identify rooms not inspected.
- Do not claim full-property verification if only a sample was inspected.
- Where feasible and authorized, perform a complete inventory verification for the selected pilot rooms and a controlled exception-based survey for the remaining rooms.

## 4. Survey roles and accountability

| Role | Responsibility |
|---|---|
| Property sponsor / General Manager | Authorizes scope, access, resources, and final property-level acknowledgement. |
| Survey coordinator | Maintains room list, schedule, survey assignments, evidence index, and open issues. |
| Front Office / Reservations representative | Confirms room identity, room type, operational restrictions, and guest-facing feature accuracy. |
| Housekeeping representative | Verifies room presentation, linen/textile context, room checklist, and readiness-related observations. |
| Engineering / Maintenance representative | Reviews maintainable assets, defects, service interfaces, and technical referrals. |
| Facilities representative | Reviews building systems, utilities, electrical, plumbing, HVAC, ventilation, and related records. |
| Safety representative | Determines life-safety review requirements and qualified inspection ownership. |
| IT representative | Identifies approved room technology, network endpoints, and supported integrations without exposing credentials. |
| Asset / Inventory representative | Reconciles asset classification, existing identifiers, stock, and controlled-item records. |
| Finance representative | Advises on asset/expense classification and financial-record references; does not infer accounting treatment from appearance. |
| Quality / Compliance representative | Reviews controlled evidence, SOPs, inspection records, and compliance-related sign-off requirements. |
| Qualified specialist / external provider | Performs technical inspection, testing, certification, or professional assessment within their competence. |

A person may hold more than one role in a small property, but conflicting duties and required independent approvals must be recorded. Survey completion does not itself grant authority to approve technical work or declare a room safe.

## 5. Master property and room register

Create one row per property, building, floor, room, and separately identifiable outdoor space as appropriate.

| Field | Required guidance |
|---|---|
| Property ID | Existing authoritative property identifier; do not invent a replacement if one exists. |
| Building / wing | Property-approved name or code. |
| Floor / level | Use the property's convention, including mezzanine/basement where applicable. |
| Room ID | Canonical room identifier used by Reservations/Front Office. |
| Display room number | Guest-facing number if different from internal ID. |
| Room type ID / name | Existing room-type catalogue reference. |
| Accommodation category | Hotel room, suite, serviced apartment, chalet, guesthouse unit, or actual configured category. |
| Occupancy configuration | Approved capacity/configuration reference; do not infer legal occupancy. |
| Layout variant | Link to approved layout/version if one exists. |
| Accessibility features | Record only observed and verified features with evidence and reviewer; do not claim certification. |
| Outdoor-space ID | Link to separately classified balcony, terrace, patio, or other space when applicable. |
| Operational status | Current status from the authorized property system; do not change it during survey. |
| Survey status | Not scheduled, scheduled, in progress, observed, awaiting specialist review, reconciled, or closed. |
| Survey date / surveyor | Actual date and responsible person. |
| Verification reviewer | Named authorized reviewer and review date. |
| Evidence references | Links/IDs in the approved document store; avoid public links. |
| Exceptions | Open discrepancy IDs and explanation. |

## 6. Room-by-room survey worksheet

Use one worksheet per inspected room. Duplicate the worksheet for each room; preserve a stable room identifier and survey version.

### 6.1 Room identity and context

- Property / building / floor / room ID:
- Display room number:
- Room type and variant:
- Survey date and local time:
- Surveyor and participating departments:
- Occupancy/access authorization reference:
- Room occupied or vacant at time of survey:
- Survey scope: full room / selected domains / follow-up:
- Existing layout drawing/version:
- Existing room inventory reference:
- Known renovations, defects, or restrictions:
- Areas not inspected and reason:

### 6.2 Physical inventory and classification

For every relevant element, record:

| Field | Description |
|---|---|
| Survey line ID | Unique identifier within this survey; not a new asset ID. |
| Element / common name | Plain-language name used by property staff. |
| Domain | Furniture, fixture, equipment, surface, opening, bathroom, electrical, plumbing, technology, outdoor, safety, or other. |
| Physical description | Observable type, material, model, dimensions, or distinguishing feature where relevant. |
| Classification | Fixed building fabric / durable movable FF&E / consumable stock / reusable textile / room capability / guest-owned (do not catalogue). |
| Existing canonical ID | Asset, inventory, system, or other existing identifier if one exists. |
| Existing owner | Authoritative department/system. |
| Room/zone location | Actual position or room zone. |
| Quantity / unit | Count only where meaningful and authorized. |
| Manufacturer / model / serial | Record only where operationally necessary and available. |
| Installed/present status | Present / absent / not applicable / not verified. |
| Operational observation | Observed working / visibly damaged / not tested / specialist test required. |
| Condition reference | Link to shared condition/defect record where required. |
| Evidence reference | Controlled photo/document ID, if authorized. |
| Confidence | Verified / observed only / reported / inferred / unknown. |
| Follow-up owner | Responsible department/person. |

Do not assign a new canonical asset ID during a survey. Record a proposed identity/reconciliation issue for the authorized asset owner.

### 6.3 Room layout and circulation

Record:
- Approved plan/drawing reference and version.
- Actual furniture placement and notable deviations.
- Room dimensions only when measured by an authorized person using an appropriate method.
- Door swings, connecting doors, and access routes.
- Clearances and circulation observations requiring accessibility or safety review.
- Bed, desk, seating, storage, luggage, and service-equipment locations.
- Fixed joinery versus movable furniture.
- Differences from room-type standard.
- Measurement method, date, surveyor, and limitations.

Do not treat a sketch or approximate measurement as a certified architectural/as-built drawing.

### 6.4 Surfaces and finishes

Inspect and record only visible, accessible conditions:
- Floor material, finish, rugs, mats, transitions, skirting, and visible damage.
- Wall finish, paint, wallpaper, cladding, decorative treatment, and visible damage.
- Ceiling type/finish, access panels, visible staining, cracks, sagging, or loose elements.
- Junctions, trims, thresholds, window sills, and other transition details.
- Material/product references and approved standard where available.
- Moisture, water ingress, mould-like appearance, or other concerns as observations requiring appropriate assessment.

Do not diagnose structural, microbial, fire, acoustic, or material performance from appearance alone.

### 6.5 Doors, windows, and openings

Record:
- Door/window identifier and room/zone location.
- Door leaf/frame or window/frame type.
- Visible glazing type only when documented or identifiable from reliable evidence.
- Hinges, handles, closers, seals, thresholds, viewers, and physical lock hardware.
- Opening restrictions and visible safety devices.
- Curtains, blinds, tracks, and window treatments as separately classified elements.
- Visible damage, sticking, gaps, water ingress, or hardware faults.
- Relationship to access-control system 0070 without recording credentials, keys secrets, or access codes.
- Specialist review needed for fire doors, glazing, fall protection, egress, or security.

### 6.6 Bathroom, sanitary, and water-related features

Record actual presence and visible condition of:
- Toilet/WC, seat, cistern/flush mechanism, and accessible service panels where appropriate.
- Basin, taps/mixers, waste, traps where visible, and storage.
- Shower, bath, screens, fittings, and controls.
- Bidet/shattaf and personal hygiene fixtures.
- Mirrors, cabinets, shelves, holders, and bathroom accessories.
- Hot/cold water availability only as reported or tested by authorized personnel.
- Drainage, leaks, water pressure/temperature concerns as reported observations.
- Ventilation/extraction grilles and visible controls.
- Dispensers, filters, and drinking-water equipment where present.
- Grab bars, shower seats, emergency cords, slip-resistant surfaces, and other accessibility/safety features where present.

Do not open concealed plumbing, operate unsafe equipment, test water quality, or certify sanitation or accessibility unless performed by qualified authorized personnel.

### 6.7 Electrical, lighting, and room power

Record visible guest-facing elements:
- Outlet/socket type and location.
- Switches, dimmers, and lighting controls.
- Bedside charging points and USB/power interfaces where present.
- Fixed lighting fixtures and lamps.
- Visible condition, labels, and reported faults.
- Room technology power interfaces where relevant.

Do not remove covers, expose wiring, test circuits, infer electrical ratings, or undertake electrical work. Refer technical checks to qualified Facilities personnel. Never record Wi-Fi passwords, admin credentials, access tokens, or other secrets in survey evidence.

### 6.8 HVAC, ventilation, and environmental comfort

Record:
- Guest-facing thermostat/control presence and type.
- Observable HVAC outlet/return/grille locations.
- Bathroom extraction and visible ventilation controls.
- Reported comfort or noise issues.
- Visible leaks, condensation, unusual odours, or damage as observations.
- Filter/service record reference if available through authorized Facilities records.
- Whether the system was observed, reported, or technically tested.

No continuous occupancy monitoring, camera/microphone use, or unapproved environmental sensor deployment is implied.

### 6.9 Technology and in-room equipment

Record actual supported devices and equipment:
- Television/display and remote-control presence.
- Telephone/extension endpoint where present.
- Safe, minibar, kettle, coffee equipment, refrigerator, kitchenette appliances, or other installed equipment.
- Approved network/IT endpoint references.
- Guest-facing controls and instructions.
- Reset/cleaning requirements between stays where applicable.
- Device model/serial and warranty only where useful and authorized.
- Vendor/integration status as known; do not assume connectivity or compatibility.

Do not collect guest account credentials, streaming profiles, personal device identifiers, or personal data.

### 6.10 Furniture, built-in joinery, and storage

Record:
- Beds, mattresses, headboards, bedside units, desks, chairs, sofas, and tables.
- Wardrobes, closets, drawers, shelves, luggage racks, and built-in cabinetry.
- Fixed joinery versus movable FF&E classification.
- Condition, stability concerns, missing components, and finish damage.
- Approved layout relationship and room-type standard.
- Existing asset ID or maintenance reference.

Do not move heavy items or inspect concealed fixings unless authorized and safe.

### 6.11 Balcony, terrace, and private outdoor space

Where present, create a linked outdoor-space worksheet:
- Outdoor-space ID and linked room.
- Private/shared/restricted/public classification as verified.
- Access door and threshold.
- Floor finish, drainage points, visible water ingress, and weather exposure.
- Guardrails/barriers and visible condition.
- Outdoor furniture, lighting, fixtures, planters, and removable equipment.
- Privacy screening and neighboring sightlines as observations.
- Visible hazards, restrictions, and closure notices.
- Accessibility route and threshold observations.
- Specialist evidence needed for structural integrity, waterproofing, fall protection, glazing, or code requirements.

Do not lean over barriers, perform load tests, climb, dismantle fixtures, or make structural safety declarations.

### 6.12 Safety and emergency interfaces

Record presence and visible location only where permitted:
- Smoke/heat detection devices and sounders.
- Sprinkler heads and visible fire protection interfaces.
- Emergency lighting and exit/evacuation instructions.
- Fire doors and relevant door hardware.
- Emergency call/pull devices where installed.
- Other property-approved safety equipment.

Record the responsible safety system, last inspection evidence reference, and specialist reviewer. Do not test, disable, cover, move, or alter life-safety devices as part of the general room survey.

## 7. Room physical inventory classification guide

| Classification | Typical examples | Primary ownership guidance |
|---|---|---|
| Fixed building fabric | Fixed floors, walls, ceilings, built-in structural elements, fixed doors/windows, permanent plumbing/electrical infrastructure | Facilities 0026 and Asset & Maintenance 0015 as configured by the property. |
| Durable movable FF&E | Beds, desks, chairs, movable wardrobes, lamps, televisions, portable appliances | 0120 lifecycle; canonical asset owner 0015 where tracked. |
| Consumable stock | Toiletries, bottled water, replacement bulbs, cleaning supplies, disposable guest supplies | Inventory 0017; replenishment/Housekeeping 0019. |
| Reusable textile | Sheets, towels, robes, curtains where managed as textile stock | Laundry 0027 and Inventory 0017 according to property policy; fixed tracks/rods remain physical assets. |
| Room capability/configuration | Balcony present, bathtub, kitchenette, accessible feature, room layout variant | Room/property configuration and relevant domain owner; not automatically an asset. |
| Guest-owned property | Luggage, clothing, toiletries, devices, personal documents | Do not catalogue as room inventory; apply guest property/custody policies only when relevant. |

Classification must follow approved policy and actual property ownership. An object can have multiple capabilities but only one canonical physical identity where it is individually tracked.

## 8. Condition, defect, and discrepancy workflow

### 8.1 Distinguish the record types

- **Survey observation:** what the surveyor directly saw or was authorized to verify.
- **Inventory discrepancy:** expected item missing, unexpected item found, count mismatch, or unclassified item.
- **Condition observation:** visible wear, damage, stain, corrosion, moisture, looseness, or other observed state.
- **Defect/maintenance case:** authorized record created by the responsible team for investigation or repair.
- **Safety incident/hazard:** escalated through the property safety process where required.
- **Room restriction:** an operational decision made only by the authorized role/process; surveyors do not independently change room availability.

### 8.2 Required issue fields

- Issue ID and related survey/room/element IDs.
- Issue type: discrepancy / condition / suspected defect / safety concern / evidence gap / classification dispute.
- Observation, date, observer, and evidence reference.
- Severity and urgency assigned under approved property policy; do not invent thresholds.
- Guest/room operational impact, separately assessed.
- Immediate precaution taken by authorized personnel, if any.
- Responsible department and named assignee.
- Specialist review requirement.
- Related asset/work-order/safety/inventory/procurement reference.
- Resolution, verification evidence, reviewer, and closure date.
- Whether room feature data or room readiness requires authorized reassessment.

### 8.3 Routing guidance

| Observation | Route first to | Notes |
|---|---|---|
| Missing or unrecognized physical item | Asset / Inventory owner | Reconcile against existing records before creating identities or stock adjustments. |
| Routine furniture/equipment damage | Asset & Maintenance 0015 | Use canonical asset and work-order records. |
| Building fabric, plumbing, electrical, HVAC, drainage | Facilities 0026 / qualified maintenance | Technical assessment by qualified personnel. |
| Housekeeping presentation, linen, replenishment | Housekeeping 0019 / Laundry 0027 / Inventory 0017 | Do not use this route to certify technical safety. |
| Fire, egress, barrier, or immediate safety concern | Safety 0021 and authorized property response | Follow emergency and escalation policy. |
| Room feature incorrectly advertised or configured | Reservations 0022 / Front Office / authorized configuration owner | Correct only after verification and approval. |
| Layout/finish standard deviation | Design/Brand/Quality owner as applicable | Distinguish approved local variation from unapproved deviation. |
| Financial capitalization or expense question | Finance 0023 | Finance decides accounting treatment. |
| Missing certificate, drawing, warranty, or inspection record | DMS 0014 and relevant specialist owner | Missing evidence is not proof of compliance or non-compliance. |

## 9. Evidence capture and records management

### 9.1 Acceptable evidence types

- Authorized room/property photographs of unoccupied spaces or physical elements.
- Existing approved floor plans, as-built drawings, and layout revisions.
- Manufacturer datasheets, manuals, product identifiers, and warranty documents.
- Asset register, maintenance history, stock records, and work orders.
- Specialist inspection/testing reports and certificates where applicable.
- Approved cleaning, maintenance, and operating procedures.
- Room-type standards and approved design/material schedules.
- Controlled interview notes or written confirmation from responsible departments.

### 9.2 Evidence metadata

For each evidence item, capture:
- Evidence ID and document-store reference.
- Evidence type and description.
- Property, building, floor, room, and element association.
- Capture/issue date and author/source.
- Version, issuer, and approval status where applicable.
- Scope and exact product/assembly/room to which it applies.
- Validity/expiry/review date if stated by the issuer or policy.
- Reviewer and review outcome.
- Limitations, missing pages, illegibility, or mismatch.
- Access classification and retention policy.
- Related issue, asset, work order, or survey ID.

Use the central DMS 0014 and approved access controls. Do not place sensitive evidence in public URLs or uncontrolled personal storage.

### 9.3 Photography rules

- Obtain property authorization and respect guest privacy.
- Prefer vacant rooms and close-up photographs of the relevant physical element.
- Exclude people, guest belongings, documents, screens, access credentials, and identifying personal details.
- Do not photograph keys, access codes, safe combinations, network credentials, or security-sensitive control panels in a way that exposes secrets.
- Label images with evidence IDs and room/element references rather than embedding unnecessary personal data.
- Apply approved retention and deletion rules.

## 10. Specialist review and sign-off matrix

| Domain / claim | Required reviewer | Surveyor may record | Surveyor must not certify |
|---|---|---|---|
| Asset identity and classification | Asset owner / Finance where financial treatment applies | Visible item, existing tag, apparent category | Capitalization, depreciation, legal ownership, or final accounting treatment. |
| Room layout and dimensions | Authorized property/design/technical reviewer | Observed layout and measured dimensions with method | Certified as-built status, structural design, or code compliance. |
| Accessibility features | Qualified accessibility/design/compliance reviewer as required | Visible features and measured observations if trained/authorized | Legal accessibility compliance or suitability for every guest. |
| Electrical installations | Qualified electrical personnel | Visible outlet/switch/fixture presence and reported issue | Circuit safety, wiring condition, load, grounding, or electrical compliance. |
| Plumbing/water systems | Qualified plumbing/Facilities personnel | Visible fixtures and reported leak/flow concern | Water potability, pressure/temperature compliance, concealed pipe condition, or sanitation certification. |
| HVAC/ventilation | Qualified Facilities/HVAC personnel | Visible grilles/controls and reported comfort issue | Air quality, ventilation adequacy, or technical performance. |
| Fire/life-safety | Authorized Safety personnel and qualified providers | Visible device presence and document references | Fire-system functionality, certification, or permission to impair a device. |
| Doors/windows/glazing | Qualified building/safety specialist as required | Visible type, hardware, damage, and restrictions | Fire rating, glazing safety, fall protection, forced-entry resistance, or compliance. |
| Balcony/terrace structure and barriers | Qualified structural/building specialist | Visible condition and access observations | Load capacity, structural integrity, barrier adequacy, or waterproofing certification. |
| Surface/material performance | Qualified specialist or approved product evidence | Visible material and condition | Fire, acoustic, slip, chemical, durability, or health-performance claims. |
| IT/network/connected devices | Authorized IT/security owner | Device model and approved endpoint reference | Security approval, network credentials, or integration compatibility without testing. |

## 11. Department ownership and source-of-truth map

| Information / workflow | Authoritative owner | Survey pack relationship |
|---|---|---|
| Property and room identity, room types, reservation availability | Reservations / Front Office 0022 | Uses existing IDs and reports discrepancies; does not independently create availability or booking changes. |
| Physical classification and asset identity | 0116 and Asset & Maintenance 0015 | Proposes classification and links existing canonical IDs. |
| Physical inventory and room verification | 0117 | Provides common survey record and evidence. |
| Condition and defect assessment | 0118; Asset & Maintenance 0015; Facilities 0026; Safety 0021 | Captures observations and routes issues. |
| FF&E lifecycle | 0120 and Asset & Maintenance 0015 | Records room context and links canonical assets. |
| Room layout and design standards | 0121 and 0122; Brand 0049 | Links approved layout/standard versions. |
| Surface, opening, and outdoor-space domain specifications | 0123–0130 | Supplies domain-specific checklist sections and references. |
| Housekeeping presentation and room readiness | Housekeeping 0019 | Uses survey evidence as one input; readiness remains a separate authorized decision. |
| Stock and consumables | Inventory 0017; Laundry 0027 where relevant | Links stock/textile references; no survey-driven stock mutation. |
| Building systems and utilities | Facilities 0026 | Owns technical infrastructure and qualified work. |
| IT devices, network, and integration endpoints | IT 0029; Integrations 0041 | Owns approved technology records and integrations. |
| Safety and emergency controls | Security & Safety 0021 | Owns hazards, safety response, and specialist sign-off. |
| Procurement and supplier records | Procurement 0016 | Owns sourcing and purchase lifecycle. |
| Financial records and treatment | Finance 0023 | Owns accounting and financial decisions. |
| Controlled documents and evidence | DMS 0014; Quality 0032; Compliance 0038 | Stores controlled evidence and review status. |
| Privacy, access, and security governance | Information Security & Privacy 0045 | Controls evidence access, minimization, and retention. |

## 12. Pilot survey completion checklist

Use this checklist for each surveyed room or survey batch.

- [ ] Room identity reconciled to the authorized property register.
- [ ] Access and occupancy requirements followed.
- [ ] Survey scope and limitations recorded.
- [ ] Actual room type and variant confirmed or flagged.
- [ ] Relevant physical elements inventoried and classified.
- [ ] Existing asset/stock/work-order identifiers linked where available.
- [ ] Layout and material/finish deviations recorded.
- [ ] Bathroom, plumbing, electrical, ventilation, and technology presence recorded where applicable.
- [ ] Door/window and outdoor-space features recorded where applicable.
- [ ] Safety interfaces recorded and routed to authorized Safety personnel.
- [ ] Evidence stored in approved controlled document location.
- [ ] Guest privacy and photography rules followed.
- [ ] Discrepancies and condition observations assigned to responsible owners.
- [ ] Specialist inspections requested where needed.
- [ ] Room feature and readiness implications referred to authorized owners.
- [ ] Survey reviewer has checked completeness and traceability.
- [ ] Unresolved items remain visibly open; none are silently treated as accepted.

## 13. Batch-level reconciliation and pilot findings report

At the end of each survey batch, prepare a summary with:

1. Rooms in scope, surveyed, sampled, not accessed, and deferred.
2. Coverage by room type and physical configuration.
3. Count of verified, absent, not applicable, and unverified features.
4. Inventory classification exceptions and duplicate/unmatched identifiers.
5. Condition observations by responsible department and approved priority.
6. Specialist reviews required, received, pending, or rejected.
7. Evidence gaps and documents requiring controlled retrieval.
8. Room feature data discrepancies that may affect direct booking or guest expectations.
9. Potential impact on room readiness, reservations, maintenance, housekeeping, and safety processes.
10. Repeated patterns suggesting a property standard or procurement issue.
11. Product/workflow gaps that cannot be resolved through existing modules.
12. Recommendations, owner, due date, approval authority, and decision status.

Do not convert survey counts into performance KPIs until the KPI definitions and data-quality rules are approved by BI 0043.

## 14. Decision log template

| Field | Entry |
|---|---|
| Decision / issue ID | |
| Related property / room / domain | |
| Evidence references | |
| Observed fact | |
| Existing decision/module involved | |
| Is this a data gap, evidence gap, policy gap, training gap, or product gap? | |
| Existing owner consulted | |
| Options considered | |
| Recommended resolution | |
| Risk / operational impact | |
| Approver | |
| Approval date | |
| Follow-up action / owner | |
| Status | Open / approved / rejected / deferred / completed |

A new product decision should be proposed only where the gap represents a distinct, reusable workflow or ownership boundary that cannot be handled by the existing authoritative modules. Do not create new decisions merely because a physical object has a unique name.

## 15. Exit criteria before room-level technical design

The pilot survey is ready to inform technical design only when:
- The property and room identity registers are reconciled or all exceptions are explicitly documented.
- Representative room types and meaningful variants have been surveyed with sampling limitations stated.
- The physical classification policy has been applied consistently or disputed cases are recorded.
- Existing asset, stock, maintenance, facilities, and document references have been reconciled by their owners.
- Safety-critical and specialist technical questions have named qualified reviewers.
- Guest-facing room features are supported by verified evidence and approved by Reservations/Front Office.
- Data ownership, permissions, evidence retention, and audit requirements have been reviewed.
- Open issues have owners and do not disappear into an assumed completion state.
- Product gaps have been separated from property-specific data and operational-policy gaps.
- The pilot sponsor and relevant department owners have acknowledged the findings.

Passing these criteria does not itself authorize implementation, migration, production use, or launch.

## 16. Explicit exclusions and authorization boundary

This pack does not authorize:
- Database schema design finalization, schema creation, or migrations.
- Application code, UI, API, automation, or integration implementation.
- Production Supabase changes, data import, or bulk asset tagging.
- Changes to room inventory, room availability, reservations, guest records, or financial records.
- Procurement, vendor selection, construction, refurbishment, or physical modification.
- Electrical, plumbing, fire, structural, accessibility, water-quality, or other specialist testing by unqualified personnel.
- Collection of guest personal data or guest belongings beyond an approved lawful operational requirement.
- Production deployment, pilot launch, or operational go-live.

All future implementation and physical work require separate scoped plans, appropriate professional review, and explicit approval.
