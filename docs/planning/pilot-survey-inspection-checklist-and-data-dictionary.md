# Pilot Survey Inspection Checklist & Standardized Data Dictionary

**Status:** Approved planning decision  
**Date:** 2026-11-30  
**Repository branch:** `docs/phase-0-blueprint-import`  
**Related decisions:** 0116–0130; Pilot Property Room & Physical Environment Survey Pack; Pilot Property Selection & Survey Governance; Pilot Survey Sampling Strategy & Room Coverage

## 1. Purpose

Establish a consistent inspection checklist and controlled vocabulary for recording pilot-property room and physical-environment observations. The standard is intended to make findings comparable across surveyors, rooms, departments, and later properties.

This is a planning-level data dictionary. It does not define a production database schema, prescribe a specific software implementation, or replace specialist inspection forms and legally required records.

## 2. Recording principles

1. Record observed facts separately from assumptions, opinions, recommendations, and approvals.
2. Every observation must identify the property, location, element, survey event, observer, date/time, and verification status.
3. Use the controlled values in this document wherever applicable; use free text only for explanatory detail.
4. Never treat an uninspected, inaccessible, or undocumented element as satisfactory.
5. Distinguish physical condition from operational readiness, safety assessment, compliance status, and repair completion.
6. Keep the original observation and its history. Corrections must be traceable; do not silently overwrite accepted findings.
7. Do not create duplicate asset, inventory, maintenance, financial, or housekeeping records. Link or reference the authoritative record where available.
8. Collect only the information and evidence necessary for the approved survey purpose.

## 3. Inspection checklist structure

Use the following checklist groups as the baseline. Mark each item as applicable, not applicable, not present, or outside the approved scope, with a reason where needed.

### 3.1 Room identity and context
- Property, building, floor, wing/zone, and room identifier.
- Room category and verified physical configuration.
- Room dimensions and layout reference, where authorized and relevant.
- Operational/access status at time of inspection.
- Balcony, terrace, kitchenette, bathroom, accessibility, and special-feature indicators.
- Renovation or fit-out package/phase, if documented.
- Difference between expected records and observed physical reality.

### 3.2 Fixed and movable assets
- Furniture, beds, mattresses, seating, tables, desks, wardrobes, and storage.
- Built-in joinery, cabinetry, shelving, luggage racks, and room dividers.
- Mirrors, artwork, decorative accessories, and styling elements.
- Lighting fixtures, window treatments, and room equipment.
- Asset label or reference, ownership/custody where known, condition, and missing/damaged status.

### 3.3 Building fabric and finishes
- Floors, rugs, skirting, transitions, walls, wall finishes, ceilings, and decorative features.
- Doors, frames, hinges, closers, handles, seals, thresholds, and locks as physical hardware.
- Windows, glazing, frames, sills, seals, opening hardware, and insect screens where present.
- Balconies, terraces, guardrails/barriers, floor surfaces, drainage, and outdoor fixtures.
- Visible cracks, stains, dampness, corrosion, loose finishes, deformation, and other observable conditions.

### 3.4 Bathroom and water-related elements
- Toilet and flushing fixtures.
- Basins, taps, showers, baths, bidets/shattaf, and other sanitary fixtures.
- Drains, visible pipework, seals, and signs of leakage.
- Hot-water availability only where an authorized check is included.
- Bathroom ventilation and visible moisture/odor indicators.
- Toiletries, dispensers, towels, and bathroom accessories, with stock handled by Inventory/Laundry records.

### 3.5 Electrical, lighting, HVAC, and building services
- Outlets, switches, visible faceplates, room controls, and charging points.
- Fixed light fittings and visible damage.
- HVAC terminals, thermostats, grilles, filters/access panels where authorized.
- Ventilation/exhaust outlets and visible obstruction or damage.
- Service panels, wiring, distribution equipment, and protective systems only within qualified and authorized inspection scope.
- Record system identifiers and specialist report references rather than attempting unqualified testing.

### 3.6 Safety and accessibility observations
- Visible emergency signage, egress-related door features, and installed safety equipment.
- Visible accessibility features and clearances relevant to the approved scope.
- Loose fixtures, trip hazards, sharp edges, unstable furniture, water/electrical hazards, and other observed risks.
- Record observations and escalation references; do not claim formal safety or accessibility compliance.

### 3.7 Cleanliness and operational observations
- Visible cleanliness or housekeeping issue, if included in the survey scope.
- Room presentation or readiness observations routed to Housekeeping.
- Missing consumables or linen routed to the relevant stock/laundry process.
- Do not merge cleanliness, asset condition, and room readiness into one status.

## 4. Standard inspection record

Each inspection record should include the following logical fields:

| Field | Meaning | Rule |
|---|---|---|
| Survey record reference | Unique reference for the observation | Must remain stable and unique |
| Survey event reference | Approved survey activity | Links to scope, plan, and survey date |
| Property/location reference | Property, building, floor, zone, room/area | Use approved internal identifiers |
| Element category | Controlled classification of inspected element | Select from approved taxonomy |
| Element description | Plain-language identification | Avoid ambiguous labels |
| Asset/stock/work-order reference | Existing authoritative record, if applicable | Reference only; do not duplicate |
| Expected state/source | What records or standards say should be present | Include source/version/date |
| Observed state | What the surveyor actually observed | Factual and concise |
| Inspection outcome | Controlled condition outcome | Select one value from section 5 |
| Verification status | Whether the inspection was completed | Select one value from section 6 |
| Risk severity | Consequence level of observed issue | Select one value from section 7 |
| Priority | Required response urgency | Select one value from section 8 |
| Evidence reference | Link/reference to controlled evidence | Do not store unrestricted public links |
| Verification method | How the observation was established | Select one value from section 9 |
| Observer | Person and role performing the inspection | Use authorized staff identity |
| Observed date/time | Local date/time of inspection | Preserve timezone context |
| Responsible owner | Department/person accountable for follow-up | May remain unresolved pending assignment |
| Related issue/action | Linked defect, task, work order, or exception | Use source-module reference |
| Reviewer/approval | Required reviewer and decision | Keep review separate from observation |
| Notes and limitations | Context, uncertainty, or access limitation | No unnecessary guest personal data |

## 5. Controlled inspection outcome values

Use one primary outcome per inspected element. If multiple distinct conditions exist, create separate observations.

| Code | Label | Definition |
|---|---|---|
| `SATISFACTORY` | Satisfactory on visual/authorized check | No issue observed within the stated inspection scope |
| `DAMAGED` | Damaged | Physical damage is observed |
| `MISSING` | Missing | Expected item is not present |
| `NOT_PRESENT_BY_DESIGN` | Not present by design | Verified as intentionally absent for this room/configuration |
| `DEFECT_OBSERVED` | Defect observed | A functional or physical defect is observed but needs classification or specialist review |
| `SPECIALIST_REVIEW_REQUIRED` | Specialist review required | The observation cannot be responsibly concluded by the surveyor |
| `NOT_APPLICABLE` | Not applicable | The checklist item does not apply to this room/element |
| `OUT_OF_SCOPE` | Outside approved scope | The item is excluded from this survey |
| `UNKNOWN` | Unknown | Available evidence is insufficient to determine the state |

**Important distinctions:**
- “Not present by design” requires evidence or confirmation; do not infer it from absence.
- “Satisfactory” means only that no issue was observed within the recorded scope and method. It is not a safety or compliance certificate.
- “Unknown” is not equivalent to satisfactory.
- “Missing” must identify the expected source or standard where known.

## 6. Verification status values

Verification status is independent from inspection outcome.

| Code | Label | Definition |
|---|---|---|
| `VERIFIED` | Verified | Inspection or authorized verification was completed and recorded |
| `NOT_INSPECTED` | Not inspected | No inspection was performed |
| `DEFERRED` | Deferred | Inspection was postponed for a recorded reason |
| `INACCESSIBLE` | Inaccessible | Access was not available or authorized |
| `DOCUMENT_ONLY` | Document review only | Evidence was reviewed but physical condition was not verified |
| `PARTIALLY_VERIFIED` | Partially verified | Only part of the intended inspection scope was completed |
| `PENDING_SPECIALIST` | Pending specialist | Specialist inspection or conclusion is outstanding |
| `NOT_REQUIRED` | Not required | No verification is required for this item under the approved scope |

Do not assign `VERIFIED` to a room or element based solely on an inspection of a similar room.

## 7. Risk severity values

Severity describes the potential consequence if the observed condition is real; it does not prescribe response timing.

| Code | Label | Definition |
|---|---|---|
| `CRITICAL` | Critical | Credible immediate threat to life, serious injury, major property damage, or essential safety function |
| `HIGH` | High | Significant harm, damage, or operational impact is reasonably possible |
| `MEDIUM` | Medium | Meaningful but generally containable impact requiring corrective attention |
| `LOW` | Low | Minor impact, cosmetic issue, or limited degradation |
| `UNASSESSED` | Unassessed | Severity cannot yet be responsibly determined |

Only competent authorized personnel should assign or confirm severity where technical judgment is required. A surveyor must escalate a suspected urgent hazard immediately, even if severity is still `UNASSESSED`.

## 8. Priority values

Priority describes the response urgency assigned by the authorized owner, considering severity, exposure, guest impact, operational continuity, and available controls.

| Code | Label | Definition |
|---|---|---|
| `P0_EMERGENCY` | Emergency response | Immediate escalation under property emergency and safety procedures |
| `P1_URGENT` | Urgent | Prompt containment and action under the property's approved escalation rules |
| `P2_HIGH` | High | Planned near-term corrective action |
| `P3_NORMAL` | Normal | Schedule through the responsible department's normal workflow |
| `P4_LOW` | Low | Monitor or address during planned maintenance/refurbishment |
| `UNASSIGNED` | Unassigned | No authorized owner has assigned priority yet |

No universal response-time SLA is created by this dictionary. Response targets must follow approved company policy and applicable specialist requirements. A surveyor must not downgrade an urgent concern to avoid operational disruption.

## 9. Verification method values

| Code | Label | Definition |
|---|---|---|
| `VISUAL` | Visual observation | Non-invasive visual inspection |
| `DOCUMENT_REVIEW` | Document review | Review of plans, manuals, registers, certificates, or prior reports |
| `MEASUREMENT` | Measurement | Measurement using an approved method and suitable instrument |
| `AUTHORIZED_FUNCTIONAL_CHECK` | Authorized functional check | Function checked by a person authorized and competent to do so |
| `SPECIALIST_ASSESSMENT` | Specialist assessment | Assessment performed by an appropriately qualified specialist |
| `OWNER_CONFIRMATION` | Owner confirmation | Confirmation from an accountable property/department owner, not direct physical verification |
| `NOT_ESTABLISHED` | Not established | Method or evidence basis is not yet established |

Record the instrument, method, document version, or specialist report reference when material. Do not operate equipment or conduct tests without authorization and competence.

## 10. Defect and corrective-action lifecycle

Keep the observation, defect, action, and approval as distinct concepts.

Suggested lifecycle:
1. **Observed:** Surveyor records a factual observation.
2. **Triage required:** Owner and severity/priority need review.
3. **Accepted for action:** Authorized department accepts responsibility.
4. **Planned:** Corrective work, owner, and target are recorded.
5. **In progress:** Work is underway in the authoritative workflow.
6. **Awaiting verification:** Work is reported complete but has not been independently checked where required.
7. **Verified complete:** Authorized reviewer confirms the defined corrective outcome.
8. **Closed:** Responsible owner records closure and evidence.
9. **Rejected / duplicate / not a defect:** Authorized reviewer records rationale and retains the original observation.
10. **Reopened:** New evidence or recurrence requires further action.

This is a conceptual lifecycle. Actual work-order and maintenance states remain owned by Asset & Maintenance Management (0015), Housekeeping (0019), Facilities (0026), or another responsible source module. The survey register references those records rather than replacing them.

## 11. Evidence types and minimum metadata

Evidence may include:
- controlled room/element photographs;
- approved drawings and as-built references;
- manufacturer/model/serial references where necessary;
- measurements and instrument records;
- specialist inspection reports;
- existing asset, inventory, maintenance, or housekeeping references;
- authorized owner confirmation.

For each evidence item, record:
- evidence reference;
- evidence type;
- capture/issue date;
- source and responsible person;
- related room/element/observation;
- document version or instrument details where relevant;
- access classification;
- storage location in the approved controlled repository;
- retention/disposition category under approved policy.

Photographs must avoid guests, personal effects, documents, screens, credentials, and unrelated personal data. Do not collect sensitive evidence unless the designated data owner has approved its purpose and handling.

## 12. Department ownership dictionary

Use the following default routing boundaries, subject to the company's approved organization and authority matrix:

| Observation / follow-up domain | Primary owner |
|---|---|
| Asset identity, lifecycle, maintenance defect, work order | Asset & Maintenance Management (0015) |
| Stock quantity, missing consumables, stock movement | Inventory & Warehouse Management (0017) |
| Cleaning, room presentation, housekeeping task | Housekeeping (0019) |
| Financial value, capitalization, depreciation, posting | Finance & Accounting (0023) |
| Building systems, utilities, HVAC infrastructure | Facilities & Energy (0026) |
| Linen and reusable textiles | Laundry & Linen (0027) |
| Guest privacy, access, evidence handling | Designated privacy/data owner and property management |
| Safety/security escalation | Designated Safety/Security authority |
| Design standards and room configuration | Relevant design/standards owner under decisions 0121–0122 |

If ownership is unclear, use `UNRESOLVED_OWNER` and escalate. Do not create parallel records to work around an ownership dispute.

## 13. Data quality and validation rules

- Every observation must reference a valid survey event and location.
- Element category and controlled statuses must use the approved vocabulary.
- A `VERIFIED` observation requires a verification method, observer, date/time, and evidence or documented rationale.
- `NOT_INSPECTED`, `DEFERRED`, and `INACCESSIBLE` require a reason.
- `MISSING` requires an expected-state source where available.
- `NOT_PRESENT_BY_DESIGN` requires documented confirmation.
- `SPECIALIST_REVIEW_REQUIRED` and `PENDING_SPECIALIST` require an assigned follow-up owner or an explicit unresolved-owner exception.
- A critical/high severity or P0/P1 priority concern must include escalation/containment reference where applicable.
- A corrective action cannot be `CLOSED` solely because work was reported complete; required verification must be recorded.
- A sample inspection must not change the verification status of uninspected rooms.
- Conflicting evidence must be retained and marked for reconciliation.
- Corrections must preserve audit history, author, timestamp, reason, and reviewer where required.

## 14. Separation of key status dimensions

Do not collapse the following into one “room condition” field:

- **Inspection outcome:** What was observed about a specific element.
- **Verification status:** Whether and how the element was checked.
- **Risk severity:** Potential consequence of the observed condition.
- **Priority:** Authorized urgency of response.
- **Work status:** Progress of corrective action in its source workflow.
- **Room operational status:** Whether the room is available, occupied, out of service, or otherwise controlled by Reservations/Front Office.
- **Housekeeping readiness:** Whether the room is cleaned/inspected and ready under Housekeeping procedures.
- **Compliance status:** Determined only through the applicable qualified and authorized process.

A defect observation does not automatically close inventory, change a reservation, block a room, or mark a room unready. Such consequential changes remain subject to their authoritative workflows and approvals.

## 15. Review, change control, and versioning

- The survey coordinator maintains the checklist and data dictionary version used for each survey event.
- Material vocabulary changes require review by the relevant process owners and approval by the designated Head Office authority.
- Existing records retain the vocabulary/version under which they were created.
- Retired values must be mapped through an approved migration or interpretation policy before any future technical implementation; historical records must not be silently rewritten.
- Property-specific additions may extend explanatory guidance but must not redefine core controlled values without approval.

## 16. Product and technical constraints

- The checklist, controlled values, review, and evidence references are intended to be supported within the single responsive browser-based Web Application.
- No separate Android or iOS application is introduced.
- This document is a logical data standard, not a database schema or API contract.
- No database migrations, production Supabase changes, implementation, deployment, or launch are authorized.
- Future implementation must enforce server-side authorization, auditability, privacy, retention, and source-of-truth boundaries.

## 17. Explicit non-authorization

This decision does not:
- authorize a real property survey or guest-room entry;
- authorize photography or personal-data collection before applicable controls are approved;
- establish professional inspection methods or certify technical, safety, accessibility, or regulatory compliance;
- create universal response-time SLAs or severity thresholds beyond the definitions above;
- authorize maintenance, procurement, room closure, or operational changes;
- authorize application implementation, schema changes, migrations, production Supabase integration, deployment, or launch.

**Decision outcome:** Adopt a standardized, auditable inspection checklist and data dictionary that separates observation, verification, severity, priority, corrective-action status, room operations, housekeeping readiness, and compliance assessment while preserving authoritative ownership in existing modules.
