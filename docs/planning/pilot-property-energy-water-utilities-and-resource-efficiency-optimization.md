# Pilot Property Energy, Water, Utilities & Resource Efficiency Optimization

**Status:** Approved product and operational-design decision  
**Scope:** Pilot-property planning; portfolio-compatible  
**Decision date:** 2026-11-30  
**Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the pilot property measures, understands, and improves energy, water, fuel, and other utility/resource consumption while protecting guest comfort, health, safety, service quality, and asset reliability.

The platform will provide a trustworthy operational view of meters, readings, consumption, cost, anomalies, maintenance actions, and improvement opportunities. It will distinguish measured facts from estimates and recommendations. It will not claim savings or environmental performance without a defensible baseline and verified evidence.

This decision is product and operational design only. It does not authorize hardware procurement, meter installation, building-control changes, production integrations, capital works, or implementation.

## 2. Principles and boundaries

- Facilities & Energy Management (0026) remains the authoritative operational owner for facilities, utilities, meters, readings, and energy metrics.
- Maintenance & Asset Management (0015) owns asset records, work orders, maintenance history, and technical interventions.
- Finance (0023) owns invoices, posted costs, budgets, accruals, and accounting treatment.
- Procurement (0016) owns purchasing and supplier procurement records.
- Reservations/Front Office (0022) owns room availability and assignment; Housekeeping (0019) owns housekeeping readiness.
- Measurement boundaries, meter hierarchy, units, timestamps, tariff assumptions, and data quality must be explicit.
- No energy or water optimization may override safety, statutory requirements, indoor environmental quality, accessibility, or guest-approved comfort controls.
- The system must not infer individual guest behavior or create room-level occupancy surveillance from utility readings.
- No meter, IoT, building-management, utility-provider, or analytics vendor is assumed or selected.

## 3. Resource domains

The design may cover the following resources where they exist at the property:

1. **Electricity:** grid import/export where applicable, generators, sub-metered circuits, HVAC, lighting, lifts, kitchens, laundry, pumps, IT, and other significant loads.
2. **Water:** potable, hot, cold, irrigation, pools/spas, laundry, kitchens, cooling systems, and other separately measurable uses.
3. **Fuel:** natural gas, LPG, diesel, petrol, or other site fuels used for boilers, kitchens, generators, fleet, or equipment.
4. **Thermal energy:** heating/cooling energy or thermal meters where installed and technically supported.
5. **Other utilities:** district cooling/heating, steam, compressed air, or other contracted resources where relevant.
6. **Waste and consumables:** optional resource-efficiency indicators when reliable quantities and boundaries exist; detailed waste governance remains with Sustainability (0033) and relevant operational owners.

The platform must not assume that every property uses every resource or has sub-metering at room level.

## 4. Meter and measurement register

Each meter or measurement point should have:
- unique identifier and property/building/zone association;
- resource type, measurement unit, direction (import/export/supply/return), and measurement purpose;
- physical location and equipment/system served;
- parent meter or upstream relationship where known;
- meter type, manufacturer/model and serial reference where available;
- ownership, utility account or supplier reference where applicable;
- multiplier, pulse constant, CT/PT ratio, scaling, and conversion configuration where relevant and verified;
- installation/commissioning date and operational status;
- calibration, verification, replacement, and maintenance history where applicable;
- reading method, source, timestamp and time zone;
- data-quality status, known limitations, and accountable owner.

Meter replacement, rollover, reset, multiplier changes, and unit conversion must preserve continuity and audit history. The platform must not silently combine incompatible readings or assume that a meter reset represents zero consumption.

## 5. Meter hierarchy and allocation

The property may define a measurement hierarchy such as utility main meter → building meter → floor/zone meter → system/equipment meter. A room or outlet may be separately measured only where actual infrastructure supports it.

The platform must:
- distinguish direct measurement from calculated allocation;
- identify gaps between parent and child meters as unallocated or unexplained consumption, not automatically as waste;
- prevent double counting when aggregating nested meters;
- record allocation methods, source readings, assumptions, and effective dates;
- allow shared/common-area consumption to remain separately classified;
- avoid assigning utility use to individual guests or employees.

Where room-level estimates are necessary, they must be clearly labelled as estimates, use an approved method, and not be presented as meter readings.

## 6. Readings, telemetry and data quality

Readings may be captured through authorized manual entry, approved file import, utility bills, meter interfaces, or future integrations after separate approval. Every reading should retain source, author/device or integration identity, timestamp, unit, raw value where available, normalized value, and validation status.

Quality controls should detect:
- missing, delayed, duplicated, or out-of-order readings;
- impossible negative or implausible values;
- sudden spikes or drops;
- flatlined values or suspected meter failure;
- rollover/reset or multiplier changes;
- time-zone and daylight-saving ambiguity;
- unit mismatch and conversion errors;
- disagreement between parent and child meters;
- estimated or substituted readings from a utility provider.

Data states should distinguish verified, provisional, estimated, invalid, corrected, and unavailable. Corrections must preserve original values, reason, actor, timestamp, and approval where required. Automated telemetry is not presumed to be accurate merely because it arrived through an integration.

## 7. Consumption calculations and normalization

Consumption is calculated from valid readings using the configured meter behavior, units, multiplier, and direction. The platform must retain calculation method and input references so a result can be reproduced.

Useful normalized indicators may include:
- electricity or water per occupied room-night;
- consumption per available room-night, with availability definition;
- consumption per guest-night only where a reliable, privacy-appropriate count exists;
- kitchen/laundry/pool consumption per relevant operational unit;
- energy per conditioned area or operating hour;
- fuel per generator runtime or fleet distance where source data is reliable.

Each indicator must state numerator, denominator, scope, time window, exclusions, and data completeness. Comparisons must account for occupancy, season, weather, property type, building age, operating hours, service level, and equipment mix where relevant. Raw consumption and normalized intensity should both be available; normalization must not hide rising total consumption.

## 8. Cost, tariffs and invoice reconciliation

The system may estimate utility cost from consumption and configured tariff components, but actual financial cost remains sourced from Finance and supplier invoices. Tariffs may include fixed charges, time-of-use rates, demand charges, taxes, fuel adjustments, tiered rates, and export credits where applicable.

The platform must:
- store tariff source, effective dates, currency, unit, tax treatment, and version;
- distinguish actual invoice cost, calculated estimate, forecast, and allocated cost;
- reconcile billing-period invoices to meter consumption and billing adjustments;
- record estimated/actual utility bills and meter-reading adjustments;
- flag unexplained variances for review rather than silently forcing a match;
- avoid double counting costs or postings in Finance;
- preserve invoice and accounting references without creating duplicate financial records.

No jurisdiction-specific tariff, tax, or billing rule is assumed. Finance validates the accounting and tax treatment.

## 9. Electricity efficiency and demand management

Potential analysis includes base load, peak demand, load profile, power factor where measured, generator contribution, unusual overnight consumption, and significant loads such as HVAC, lifts, pumps, kitchens, laundry, lighting, and IT.

Recommendations may include maintenance review, equipment scheduling, setpoint review within approved comfort limits, lighting improvements, insulation, equipment replacement, or load-shifting. The system must not automatically switch off essential systems, safety equipment, guest-selected controls, medical/accessibility-related services, or critical IT. Demand-response participation and export arrangements require separate technical, contractual, and financial approval.

## 10. Water efficiency, leakage and quality boundaries

Water analysis may include total and sub-metered consumption, continuous-flow patterns, abnormal overnight use, pressure/flow anomalies where instrumented, irrigation use, pool make-up, and water balance.

Potential anomaly alerts may identify suspected leaks, burst pipes, stuck valves, abnormal refill cycles, or meter faults. Such alerts are hypotheses requiring inspection; they must not assert a confirmed leak without evidence.

Water efficiency measures must preserve hygiene, sanitation, potable-water safety, hot-water temperature controls, legionella or other applicable risk-management requirements, and guest access. The platform does not certify water quality. Sampling, treatment, disinfection, and compliance evidence require qualified personnel and applicable procedures.

## 11. Fuel and generator efficiency

Where fuel is used, the platform may track deliveries, storage/tank readings, consumption, generator runtime, equipment usage, refuelling events, and supplier invoices by reference to authoritative source records.

It may calculate fuel consumption per runtime hour or operational unit when data quality permits. Tank reconciliation, leakage suspicion, delivery variance, and abnormal consumption should be flagged for investigation. Fuel inventory and accounting remain with their owning modules; this module does not create duplicate stock or finance ledgers.

Generator readiness, transfer testing, electrical safety, fuel storage safety, and emissions compliance remain subject to qualified maintenance and safety procedures. No remote generator-control capability is assumed.

## 12. HVAC, thermal comfort and indoor environmental quality

Analysis may include HVAC energy consumption, equipment runtime, maintenance condition, temperature/humidity readings where approved, and building/zone trends. It should help identify inefficient operation, simultaneous heating/cooling, abnormal runtime, dirty filters, refrigerant or control issues, and maintenance opportunities when supported by evidence.

Guest comfort settings and controls remain governed by the approved guest-room climate design (0101) and property operating policy. Optimization must respect approved safe limits, accessibility needs, ventilation and indoor-air-quality requirements, and the ability of guests or authorized staff to use manual controls. No individual guest profiling or inference from temperature adjustments is allowed.

## 13. Anomaly detection, alerts and response

Alerts may be rule-based or statistical and should include:
- affected meter/resource and measurement boundary;
- observation window and baseline used;
- measured value, expected range, and magnitude of deviation;
- data-quality confidence and possible alternative explanations;
- urgency/priority, accountable recipient, and suggested verification steps;
- acknowledgement, investigation, resolution, and false-positive outcome.

Alert severity and operational priority remain distinct. A high deviation is not automatically an emergency. Escalation depends on verified risk, safety, property procedures, and authorized roles. Alerts must be deduplicated, rate-limited, auditable, and assigned to an owner. Automated alerts must not directly change building controls, shut off utilities, create financial postings, or declare an incident closed.

## 14. Improvement opportunities and measurement & verification

An improvement proposal should document:
- identified problem or opportunity;
- baseline period, boundary, and data quality;
- proposed intervention and affected systems;
- expected consumption/cost change and assumptions;
- capital and operating cost estimates;
- guest comfort, safety, service, and maintenance impacts;
- dependencies, approvals, and responsible owner;
- measurement method and post-intervention verification period.

Savings must be measured against an approved baseline and adjusted for relevant conditions such as occupancy, weather, operating hours, and service changes. The platform must distinguish forecast savings, engineering estimates, measured reduction, and verified financial savings. It must not claim that a reduction was caused by an intervention without appropriate evidence.

## 15. Carbon and sustainability reporting

Where the company elects to report emissions, the platform may retain resource quantities, applicable emission factors, factor source/version, geographic and temporal scope, calculation method, and uncertainty. Emissions calculations are derived metrics, not direct meter readings. Sustainability (0033) owns methodology and reporting governance; no particular emissions standard, certification, or carbon-neutral claim is assumed.

## 16. Dashboards and management reporting

Role-appropriate views may include:
- electricity, water, fuel, and other resource consumption trends;
- cost by property, building, system, and approved measurement boundary;
- consumption intensity and occupancy/weather context;
- peak demand and base-load patterns;
- meter health, missing data, and parent/child reconciliation gaps;
- suspected leak or abnormal-use alerts and their investigation status;
- HVAC and generator efficiency indicators where supported;
- improvement projects, estimated versus verified savings, and payback assumptions;
- portfolio comparison normalized for property and operating context.

Each view must show unit, period, scope, source freshness, quality status, denominator, and whether figures are measured, estimated, or actual invoice values. BI (0043) owns enterprise KPI definitions and reporting governance.

## 17. Access, privacy and cybersecurity

Meter and building data access is role- and property-scoped. Integrations use least privilege, authenticated channels, managed secrets, logging, and controlled change processes. Networked building systems must be segmented and reviewed by IT/Security before integration. The platform must not expose building-control credentials or allow guest-facing interfaces to issue control commands.

Utility data should not be used to infer individual guest presence, habits, health, or personal behavior. No occupancy analytics, room surveillance, or guest-level energy billing is authorized by this decision. Data retention and access follow approved security and privacy policies (0045).

## 18. Roles and ownership

- **Facilities & Energy Manager:** owns utility/meter register, measurement boundaries, readings, operational analysis, and improvement proposals.
- **Maintenance Manager:** investigates equipment-related anomalies and coordinates approved interventions.
- **Property management:** approves operational priorities and resource-efficiency initiatives within delegated authority.
- **Finance:** validates bills, tariffs' financial treatment, actual costs, budgets, and savings claims.
- **Procurement:** manages sourcing and purchasing records for approved projects.
- **IT/Security:** reviews network, telemetry, integration, identity, and cyber-risk controls.
- **Sustainability:** defines any environmental/emissions methodology and evidence requirements.
- **Housekeeping/Front Office:** coordinate guest-facing operational impacts without transferring ownership of room readiness or availability.
- **Internal Audit:** independently reviews controls where planned; it does not operate the measurement process.

Approvals follow configurable workflows (0004). No automatic approval occurs through silence or timeout.

## 19. Dependencies and source-of-truth boundaries

- Facilities, utility assets, meters, readings and energy metrics: **0026**.
- Maintainable assets, work orders and interventions: **0015**.
- Procurement and suppliers: **0016**, **0051**.
- Inventory and fuel/spare stock where applicable: **0017**.
- Utility invoices, costs, budgets and accounting: **0023**.
- Guest-room HVAC capabilities and controls: **0101**.
- Housekeeping readiness: **0019**.
- Reservations and room availability: **0022**.
- IT, networks and integration security: **0029**, **0041**, **0045**.
- Sustainability and environmental reporting: **0033**.
- BI and enterprise KPI definitions: **0043**.
- Independent assurance: **0046**.

## 20. Unresolved matters requiring separate approval

The following remain open until the pilot survey and evidence justify a decision:
- which resources and meters exist at the selected property;
- meter hierarchy, sub-meter coverage, and measurement boundaries;
- manual versus automated reading sources;
- data granularity, sampling intervals, and retention;
- local tariffs, billing rules, and utility supplier interfaces;
- acceptable anomaly thresholds and escalation targets;
- approved comfort and HVAC operating limits;
- water-quality and specialist inspection requirements;
- baseline periods, normalization factors, and savings verification methods;
- emissions methodology and reporting standards;
- building-management/IoT vendors and network architecture;
- capital thresholds and approval authority for efficiency projects.

## 21. Explicit exclusions

This decision does not authorize meter or sensor procurement/installation, building automation, remote control of equipment, changes to HVAC/lighting/water systems, utility contract changes, capital expenditure, financial postings, production integrations, software implementation, database/schema changes, migrations, Supabase integration, or pilot launch. It does not establish legal compliance, water quality, emissions certification, numerical energy targets, or guaranteed savings.

## 22. Approval summary

The pilot property will maintain an auditable utility and meter register, capture readings with explicit quality status, calculate consumption using documented boundaries and units, reconcile estimates with Finance-owned invoices, analyze electricity/water/fuel/HVAC efficiency, investigate anomalies through accountable workflows, and verify improvement outcomes against an approved baseline. Guest comfort, privacy, safety, source-of-truth ownership, and human approval remain mandatory.
