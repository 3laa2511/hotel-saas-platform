# Pilot Property Integrated MEP & Building Infrastructure Coverage Audit

**Status:** Approved planning decision  
**Scope:** Cross-domain coverage, dependency, and ownership audit for the pilot property  
**Repository branch:** `docs/phase-0-blueprint-import`  
**Decision type:** Audit and planning only

## 1. Purpose

Establish one integrated review of the pilot property's mechanical, electrical, plumbing, public-health, building-services, and related operational technology infrastructure.

The audit will determine:
- Which systems exist, are applicable, and are within the pilot property's actual scope.
- Whether each system has an accountable owner and authoritative record.
- Whether engineering drawings, asset records, maintenance evidence, operating procedures, and emergency interfaces are consistent.
- Whether cross-system dependencies and common failure points are understood.
- Which gaps require specialist assessment, additional planning, or corrective action.
- Which items are not applicable, not verified, or deliberately deferred.

This is a coverage and governance audit. It is not a physical condition survey, engineering design, statutory inspection, commissioning exercise, compliance certificate, or authorization to operate or modify equipment.

## 2. Audit principles and boundaries

1. Actual property evidence takes precedence over assumptions and generic hotel templates.
2. A system is not presumed present because it appears in a checklist or previous planning document.
3. A missing record is an evidence gap, not proof that equipment is absent.
4. A drawing or asset record does not prove current installation condition or safe operation.
5. Each technical discipline retains its competent specialist authority and source-of-truth records.
6. Cross-domain integration must not create duplicate asset registers, work orders, financial ledgers, or approval authorities.
7. Life-safety requirements and approved fire strategies take precedence over convenience, energy optimization, and routine operations.
8. No control system, electrical installation, plant, or life-safety system may be tested, isolated, modified, or operated solely under this audit approval.
9. No legal standard, design threshold, capacity, service interval, or certification is assumed without site-specific competent validation.
10. All eventual staff and guest interfaces remain within the approved responsive browser-based Web Application; no native mobile application is introduced by this audit.

## 3. Systems included in the coverage review

Applicability is determined per property.

### 3.1 Mechanical systems
- HVAC plant and distribution, including chillers, boilers, heat pumps, cooling towers, air-handling units, fan-coil units, pumps, fans, ducts, dampers, and controls where present.
- Ventilation and fresh-air systems for rooms, public spaces, kitchens, plant rooms, and other relevant areas.
- Domestic hot-water generation, circulation, storage, and temperature management.
- Lifts, escalators, and other vertical transportation.
- Mechanical plant, pressure systems, compressors, and specialist equipment where present.
- Kitchen extraction, grease exhaust, make-up air, and associated mechanical interfaces.
- Laundry and other specialist mechanical equipment where present.

### 3.2 Electrical systems
- Incoming utility supply, metering, transformers, switchgear, distribution boards, feeders, and circuits.
- Protective devices, earthing, bonding, lightning protection, and surge protection.
- Generators, ATS, UPS, battery systems, and backup distribution.
- Power quality and energy monitoring.
- Essential and life-safety power interfaces.
- Electrical rooms and safe-work governance.

### 3.3 Plumbing and public-health systems
- Potable, non-potable, and process water sources and distribution.
- Water storage, treatment, filtration, disinfection, and pumping where present.
- Hot-water systems and associated microbial risk controls.
- Guest-room sanitary plumbing and fixtures.
- Swimming pool, spa, irrigation, kitchen, laundry, and specialist water systems where present.
- Sewage, wastewater, grease management, drainage, stormwater, sump pumps, and lift stations.
- Backflow prevention and cross-connection control where required.

### 3.4 Fire and life-safety interfaces
- Fire detection, alarm, voice alarm, and emergency communications.
- Fire suppression, fire pumps, water supply, and related dependencies.
- Smoke extraction, pressurization, fire/smoke dampers, and HVAC fire modes.
- Emergency lighting, protected electrical supplies, and exit systems.
- Fire doors, compartmentation, lifts, evacuation, and responder access.

The approved Fire, Life Safety & Emergency Systems governance and its integration audit remain authoritative for fire strategy, system requirements, impairments, and evacuation decisions.

### 3.5 Building controls, OT, and monitoring
- BMS and building automation.
- HVAC, energy, water, generator, UPS, and meter monitoring.
- OT networks, gateways, field controllers, sensors, and approved remote access.
- Alarm/event routing, time synchronization, data quality, and monitoring continuity.
- Separation between read-only monitoring and control functions.

No new integration or remote-control capability is authorized by this audit.

### 3.6 External and site infrastructure
- Utility connections and external distribution.
- Site drainage, irrigation, external lighting, and landscape-related services.
- Parking and traffic infrastructure interfaces.
- Fuel storage and delivery arrangements where present.
- Waste handling areas and specialist waste interfaces.
- External plant, service yards, access routes, and emergency responder access.

## 4. Governance and source-of-truth map

Use existing approved decisions and planning documents as the initial map:

- **0015 Asset and Maintenance Management:** authoritative asset and maintenance lifecycle.
- **0016 Procurement and Supplier Management:** contractors, suppliers, technical procurement, and contracts.
- **0017 Inventory and Warehouse Management:** spare parts, consumables, and stock movements.
- **0018 Food and Beverage Management:** kitchen and outlet operational ownership.
- **0019 Housekeeping and Room Readiness:** room readiness and housekeeping coordination.
- **0021 Security and Safety Management:** incidents and safety coordination.
- **0023 Finance and Accounting Management:** invoices, costs, budgets, and accounting.
- **0026 Facilities and Energy Management:** building services, utilities, meters, and facilities infrastructure.
- **0029 IT & Communications Management:** IT and communications services.
- **0032 Quality Management & Standards:** inspections, findings, CAPA, and assurance.
- **0033 Sustainability & Environmental Management:** resource and environmental reporting methodology.
- **0034 Risk & Insurance Management:** risk register, treatment, and claims.
- **0035 Legal Affairs & Contract Management:** legal and contract review.
- **0038 Government Relations & Regulatory Compliance:** permits, authority interactions, and statutory obligations.
- **0041 Integrations & API Management:** approved system integration governance.
- **0043 Business Intelligence & Executive Reporting:** KPI definitions and reporting.
- **0044 Backup, Disaster Recovery & Business Continuity:** continuity and recovery governance.
- **0045 Information Security & Privacy Management:** information security and privacy.
- **0046 Internal Audit & Compliance Management:** independent assurance.
- **0047 Shared Services Management:** central/property service ownership and SLAs.
- **0048 Strategic Planning & Performance Management:** portfolio objectives and initiatives.

Relevant pilot-specific planning documents:
- Room physical inventory, condition, refurbishment, FF&E, layout, finishes, doors, windows, balconies, and outdoor areas.
- Preventive maintenance, technician workforce, cost control, governance, readiness, and asset reliability.
- Energy, water, utilities, and resource efficiency.
- OT cybersecurity and network segmentation.
- Fire, life safety, and emergency systems.
- Physical security, access control, and surveillance.
- Parking, vehicle access, traffic, and valet.
- Transportation, shuttle, fleet dispatch, and mobility.
- Outdoor areas, landscaping, and external environment.
- Waste management, recycling, and environmental hygiene.
- Water quality, treatment, storage, and distribution.
- Wastewater, sewage, drainage, and stormwater.
- Air quality, indoor environmental quality, and ventilation.
- Electrical power distribution, backup power, and electrical safety.
- Fire/emergency integration and evacuation readiness.
- Noise, acoustic comfort, and vibration management.

Each domain remains accountable for its own technical decisions and authoritative records. This audit creates a cross-domain index and dependency view, not a new competing operational module.

## 5. Audit dimensions

Assess every applicable system across the same dimensions:

1. **Existence and applicability:** installed, planned, absent, unknown, or not applicable.
2. **Asset identity:** equipment, location, tag, manufacturer, model, rating, and lifecycle status where available.
3. **Design basis:** approved drawings, specifications, calculations, schedules, and design assumptions.
4. **As-built accuracy:** drawing revision, site verification status, undocumented changes, and unresolved discrepancies.
5. **Ownership:** accountable department, technical owner, operator, maintenance owner, and specialist authority.
6. **Operational process:** SOPs, normal modes, abnormal modes, handover, and escalation.
7. **Maintenance:** preventive/corrective plans, contractor scope, inspections, service evidence, and overdue defects.
8. **Safety and compliance:** risk assessments, permits, statutory evidence, access controls, and competence.
9. **Resilience:** failure modes, backup, redundancy, common dependencies, and recovery arrangements.
10. **Interfaces:** upstream/downstream systems, signals, services, and operational handoffs.
11. **Monitoring and data:** alarms, meters, sensors, calibration, data quality, and alert ownership.
12. **Cybersecurity:** OT exposure, identity, segmentation, remote access, change control, and recovery.
13. **Cost and resources:** energy, water, fuel, maintenance, spare parts, lifecycle costs, and financial ownership.
14. **Records and evidence:** document control, revisions, approvals, retention, and auditability.
15. **Readiness:** open critical findings, accepted limitations, training, and formal sign-off.

## 6. Cross-system dependency map

Create a dependency register for actual system relationships. Review at least these patterns where relevant:

| Upstream/service | Dependent system or operation | Questions to resolve |
|---|---|---|
| Utility electricity | HVAC, lifts, pumps, kitchens, IT, guest rooms | What fails on total or partial outage? |
| Generator/ATS/UPS | Essential and life-safety loads | Are intended loads and transfer dependencies verified? |
| Potable water supply | Guest rooms, kitchens, laundry, pools/spas | What are the quality, storage, and outage dependencies? |
| Hot-water plant | Guest rooms, kitchens, laundry | Are temperature, circulation, energy, and hygiene responsibilities clear? |
| Sewage/drainage pumps | Basements, plant rooms, kitchens, external areas | What is the overflow/flood consequence and fallback? |
| HVAC/BMS | Indoor air quality, guest comfort, plant protection | Are fire modes and OT control boundaries protected? |
| Fire alarm | HVAC, lifts, access control, voice alarm, power | Are cause-and-effect responsibilities documented? |
| Fire-water system | Pumps, tanks, electrical supply | Are water and power dependencies evidenced? |
| OT network/time services | BMS, meters, controllers, alarms | What happens during network, time, or cyber failure? |
| Cooling/refrigeration | Food storage, kitchens, guest services | What is the safe continuity and response process? |
| Fuel supply | Generator and other fuel-dependent plant | Are availability, storage, access, and safety controls understood? |
| External drainage | Site access, parking, plant rooms | Can rainfall or blockage disable critical services? |
| Maintenance access | All plant and life-safety equipment | Can authorized technicians reach assets safely? |
| Spare parts/suppliers | Critical plant availability | Are lead times and compatible replacements known? |
| Communications | Incident response and technical escalation | Are fallback channels and contacts defined? |

For each dependency, record the actual equipment and location, design reference, owner of each side, failure mode, consequence, evidence, fallback, and unresolved approval.

## 7. Common-cause failure and resilience review

Review whether multiple systems depend on a shared:
- Electrical board, feeder, generator, ATS, UPS, or battery bank.
- Water source, tank, treatment plant, pump, or distribution header.
- Plant room, shaft, riser, duct, or single service route.
- BMS controller, OT network, gateway, time source, or cloud service.
- Fuel source, delivery route, supplier, or storage location.
- Contractor, specialist, spare part, or maintenance window.
- Drainage route, sump, lift station, or external discharge point.
- Communications channel, control room, or staff role.

Do not assume redundancy merely because two devices or sources are listed. Verify independence, separation, capacity, common dependencies, and actual operating evidence through qualified review.

## 8. Engineering drawings and document consistency

Build a controlled drawing/document index including, where applicable:
- Site utility plans and points of connection.
- Electrical single-line diagrams and panel schedules.
- Mechanical schematics, HVAC layouts, and ventilation diagrams.
- Water distribution, hot-water, treatment, and drainage drawings.
- Fire strategy, fire alarm zones, cause-and-effect, and suppression drawings.
- Smoke-control and HVAC fire-mode diagrams.
- BMS/OT architecture, network zones, and interface schedules.
- Lift technical and emergency-interface documentation.
- Plant room layouts, equipment schedules, and access plans.
- Commissioning, test, inspection, and maintenance evidence.

For every document record owner, revision, date, approval, site applicability, as-built status, source, and confidence. Compare cross-discipline interfaces and flag conflicting equipment IDs, circuit references, valve tags, signal names, setpoints, and sequence descriptions.

## 9. Asset and maintenance record reconciliation

Reconcile domain asset registers with the central maintenance/asset authority:
- Unique asset identity and hierarchy.
- Physical location and served area.
- Manufacturer/model/rating and lifecycle state.
- Criticality and consequence of failure.
- Maintenance strategy and evidence.
- Open defects and restrictions.
- Spare parts and supplier dependencies.
- Warranty and service contract.
- Replacement/obsolescence risk.
- Approved change and handback history.

Do not duplicate asset master records in each domain. Use stable asset references and domain-specific technical attributes.

## 10. Control systems, BMS, OT, and cybersecurity review

Review:
- OT asset inventory and system owner.
- Network segmentation and conduits.
- Remote access and vendor support.
- User identity, privilege, and audit logging.
- Controller, gateway, and firmware lifecycle.
- Backup, restore, and configuration management.
- Time synchronization and alarm/event integrity.
- Monitoring availability and loss-of-communications behavior.
- Separation of read-only telemetry from control commands.
- Change approval and incident response.

No scanning, penetration testing, connection, configuration change, or remote control action is authorized by this audit. Any security testing requires a separately approved scope and safety-aware OT plan.

## 11. Safety, permits, and specialist competence

Review the existence and adequacy of governance for:
- Electrical safe work, isolation, and LOTO.
- Work at height and roof access.
- Confined spaces and tanks.
- Hot work and fire watch.
- Pressure systems and stored energy.
- Chemical handling and water treatment.
- Refrigerants and plant-room hazards.
- Lifting operations and contractor work.
- Construction, renovation, and temporary services.
- Fire-system impairments and emergency access.
- Legionella or other water hygiene risks where applicable.

Confirm that risk assessment, permits, competence, supervision, rescue arrangements, and handback are defined by the responsible specialists. Do not use this audit as a generic work instruction.

## 12. Operational continuity and failure scenarios

Review documented response arrangements for:
- Total and partial electrical outage.
- Generator or ATS failure.
- UPS failure or battery incident.
- Potable water outage or nonconforming water result.
- Hot-water plant failure.
- Sewage overflow, drainage blockage, or flooding.
- HVAC failure during extreme indoor/outdoor conditions.
- Refrigeration or cold-storage failure.
- Fire alarm or suppression impairment.
- BMS/OT network or control failure.
- Lift outage or passenger entrapment.
- Fuel supply interruption.
- Critical contractor or spare-parts unavailability.

For each scenario, record detection, safe response, responsible incident owner, guest/staff impact, fallback, communications, restoration criteria, and evidence. Emergency decisions remain with the approved incident-command and specialist authorities.

## 13. Audit finding and risk management

Use the approved pilot-property defect severity, risk, priority, and corrective-action governance. Do not create a competing severity scale.

Each finding should include:
- Unique finding ID and audit domain.
- System, asset, location, and affected operation.
- Requirement/design source.
- Evidence reviewed and date.
- Status: verified, partially verified, unverified, missing, conflicting, or not applicable.
- Potential consequence and affected people/services.
- Existing controls and their evidence.
- Required specialist assessment.
- Immediate escalation if a credible imminent hazard is suspected.
- Accountable owner, corrective action, dependencies, due date, and approval.
- Closure evidence and independent verification where required.

Potential immediate danger or suspected life-safety impairment must be escalated promptly to property leadership and competent specialists. The audit team must not independently authorize continued occupancy, system operation, or return to service.

## 14. Coverage matrix and status vocabulary

Produce one consolidated coverage matrix with one row per system or material subsystem.

Required fields:
- Domain and subsystem.
- Applicable property area.
- Present/absent/unknown status.
- Asset reference or evidence pointer.
- Technical owner and operational owner.
- Design/as-built document status.
- Maintenance and inspection evidence status.
- Safety/regulatory evidence status.
- Dependencies and interfaces.
- Monitoring/OT status.
- Continuity/fallback status.
- Open findings.
- Specialist review required.
- Readiness status and sign-off.

Use only these controlled statuses:
- **Verified:** adequate evidence reviewed for the limited claim stated.
- **Partially verified:** some evidence exists, but material gaps remain.
- **Unverified:** not sufficiently evidenced.
- **Missing:** required information or control is confirmed absent.
- **Conflicting:** sources disagree and require resolution.
- **Not applicable:** documented rationale confirms the item does not apply.
- **Deferred:** deliberately outside the current pilot scope with accountable approval.

Do not use a green status or “complete” label to imply statutory compliance or safe operation.

## 15. Pilot-property execution sequence

1. Confirm property identity, type, occupancy, boundaries, and responsible management.
2. Collect all approved engineering drawings, surveys, asset registers, service reports, and authority records.
3. Create a system applicability inventory.
4. Assign domain owners and competent specialist reviewers.
5. Build the controlled drawing and evidence register.
6. Reconcile assets, locations, tags, and maintenance records.
7. Map upstream/downstream dependencies and common-cause failures.
8. Review BMS/OT architecture and cybersecurity boundaries.
9. Review safety, permits, contractor competence, and statutory evidence.
10. Review continuity scenarios and operating fallback documentation.
11. Produce the coverage matrix and consolidated gap register.
12. Commission specialist site inspections or tests only through separate approvals.
13. Review critical findings with property leadership and competent authorities.
14. Obtain documented domain-owner acceptance and independent assurance where required.

A desktop review must not be represented as a physical survey. Any later site visit must have its own scope, competent personnel, safety arrangements, and approvals.

## 16. Required deliverables

The audit should produce:
- Property system applicability inventory.
- Integrated MEP/building-services coverage matrix.
- Cross-domain ownership and source-of-truth matrix.
- Controlled engineering drawing and document register.
- Asset and maintenance reconciliation report.
- Cross-system dependency map.
- Common-cause failure and resilience register.
- BMS/OT integration and cybersecurity boundary map.
- Safety, permit, and specialist competence evidence review.
- Operational continuity scenario matrix.
- Consolidated gap and corrective-action register.
- Deferred-scope and not-applicable register with rationale.
- Specialist survey/testing recommendations.
- Readiness evidence summary and explicit limitations.

## 17. Readiness gates

The pilot property must not be declared ready merely because all checklist rows have been populated.

Before any affected system is accepted for operational use, confirm:
- Applicable legal and authority obligations are identified by competent parties.
- Required design and as-built documentation is available and current.
- Critical assets and responsible owners are identified.
- Required inspections, tests, and commissioning evidence are valid.
- Critical defects and impairments are resolved or formally managed by competent authority.
- Safe operating procedures, permits, and competent staffing exist.
- Required continuity and emergency interfaces are verified.
- OT security boundaries and approved access are in place.
- Corrective actions have evidence-based closure.
- Required property, engineering, fire/life-safety, and authority approvals are documented.

Readiness is domain-specific and must be signed by the accountable competent owners. No blanket certification is created by this audit.

## 18. Decisions intentionally left open

The audit must not guess:
- Which plant, systems, and utilities are installed at the pilot property.
- Building size, occupancy, room count, plant capacity, or service ratings.
- Applicable local engineering standards and authority requirements.
- Equipment design thresholds, operating setpoints, and alarm limits.
- Maintenance and statutory testing intervals.
- Required redundancy, backup duration, and essential-load priorities.
- Water quality limits, treatment methods, and chemical regimes.
- HVAC ventilation rates, filtration class, and indoor environmental thresholds.
- Fire system coverage and cause-and-effect requirements.
- BMS/OT vendors, protocols, network architecture, and cloud dependencies.
- Contractor qualifications or third-party certification requirements.
- Capital budgets, replacement priorities, and lifecycle-cost assumptions.

All such decisions require verified site evidence and competent specialist/legal review.

## 19. Privacy, security, and records

- Restrict engineering drawings, plant locations, network maps, and control-system details to authorized roles.
- Apply least privilege, audit trails, controlled revisions, and approved retention.
- Minimize personal data in incident, access, and assistance records.
- Do not introduce guest or employee surveillance through building sensors, meters, or BMS telemetry.
- Do not collect unnecessary health or identity data in engineering records.
- Share sensitive system information with contractors only under approved access and confidentiality controls.

## 20. Explicit exclusions and authorization limits

This approval authorizes the integrated coverage audit framework only. It does not authorize:
- Software implementation, code changes, database schema, or migrations.
- Supabase production integration or changes to production resources.
- Physical inspection, intrusive survey, sampling, or testing at the pilot property.
- Electrical switching, isolation, protection changes, or live electrical work.
- Generator, ATS, UPS, battery, or life-safety power testing.
- HVAC, smoke-control, lift, pump, boiler, pressure-system, or plant operation/testing.
- Water treatment changes, chemical dosing, discharge, or reuse decisions.
- Fire alarm, suppression, evacuation, or emergency-system activation.
- OT scanning, penetration testing, new connections, configuration changes, or remote control.
- Procurement, installation, construction, repair, or operational changes.
- Legal certification, authority acceptance, or declaration of property safety/compliance.
- Production deployment, launch, or operational activation.

Each physical or operational activity requires a separate site-specific scope, qualified specialists, risk assessment, permits, notifications, relevant authority approvals, and explicit authorization.

## 21. Audit conclusion standard

The audit may conclude only on coverage, ownership, consistency, and adequacy of the evidence reviewed. It must distinguish verified facts from assumptions, unknowns, and recommendations.

A system may be marked ready only by its accountable competent owner, supported by required specialist evidence and formal approvals. The integrated audit cannot override any domain authority or certify the property as a whole.
