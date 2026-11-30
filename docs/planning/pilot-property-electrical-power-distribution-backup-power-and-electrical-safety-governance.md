# Pilot Property Electrical Power Distribution, Backup Power & Electrical Safety Governance

**Status:** Approved planning decision  
**Scope:** Pilot-property operational design and governance  
**Repository branch:** `docs/phase-0-blueprint-import`  
**Decision type:** Product and operational design only

## 1. Purpose and intended outcomes

Define the governance model for electrical power supply, distribution, backup generation, UPS systems, electrical protection, earthing, lightning protection, electrical safety, maintenance, incidents, and continuity of essential property operations.

The objectives are to:
- Maintain safe, reliable, and documented electrical infrastructure.
- Establish an accurate register of electrical assets, distribution paths, critical loads, and backup systems.
- Clarify accountability for inspections, testing, maintenance, switching, isolation, and emergency response.
- Protect guests, employees, contractors, visitors, and emergency responders from electrical hazards.
- Coordinate power continuity for essential building and guest services without assuming every load requires backup.
- Preserve engineering drawings, test certificates, maintenance evidence, incidents, and approved changes.
- Integrate energy and cost information with Facilities, Sustainability, Procurement, Inventory, Finance, and Business Continuity.

**Safety principle:** Electrical installations and switching operations are high-risk activities. The platform is a governance and evidence system; it is not a substitute for qualified electrical engineering, statutory inspection, safe isolation, or emergency procedures.

## 2. Scope and electrical infrastructure covered

Assess only systems actually present at the pilot property, which may include:
- Utility service connection, incoming supply, metering, and service equipment.
- Main low-voltage switchboards and distribution boards.
- Medium-voltage equipment and substations, if present.
- Transformers, busbars, feeders, cables, and containment.
- Protective devices, circuit breakers, fuses, relays, and coordination systems.
- Earthing and bonding networks.
- Lightning protection systems and surge protective devices.
- Standby generators and associated fuel systems.
- Automatic or manual transfer switching equipment.
- Uninterruptible power supply (UPS) systems and battery banks.
- Essential and life-safety electrical circuits.
- Power distribution to guest rooms, kitchens, laundry, HVAC, lifts, IT, water systems, and other facilities.
- Electrical metering, power-quality monitoring, and approved energy-management interfaces.
- Temporary power arrangements and contractor distribution equipment.

The design covers governance and operational readiness. It does not specify the electrical design, capacity, wiring, protection settings, or construction scope.

## 3. System ownership and boundaries

Coordinate with existing source-of-truth domains:
- **Facilities and Energy Management (0026):** electrical infrastructure, utilities, meters, energy use, and building services.
- **Asset and Maintenance Management (0015):** electrical asset register, preventive maintenance, work orders, inspections, and repair history.
- **Procurement and Supplier Management (0016):** electrical contractors, generators, batteries, spare parts, service contracts, and supplier qualification.
- **Inventory and Warehouse Management (0017):** approved electrical spares and consumables.
- **Finance and Accounting Management (0023):** utility bills, fuel costs, capital expenditure, maintenance costs, and accounting records.
- **Sustainability and Environmental Management (0033):** energy and emissions methodology and reporting.
- **Risk and Insurance Management (0034):** electrical risk register, incidents, insurance, and treatment plans.
- **Quality Management (0032):** inspections, nonconformities, corrective actions, and assurance.
- **Legal Affairs (0035) and Government Relations & Regulatory Compliance (0038):** applicable permits, statutory inspections, and obligations.
- **IT & Communications (0029):** IT power requirements, network equipment, and communications continuity.
- **OT Cybersecurity & Network Segmentation Governance:** security of BMS, meters, generators, switchgear monitoring, and other operational technology.
- **Fire, Life Safety & Emergency Systems Governance:** emergency lighting, fire alarm power, fire pumps, smoke control, emergency systems, and protected circuits.
- **Backup, Disaster Recovery & Business Continuity (0044):** business continuity and recovery governance.
- **Internal Audit and Compliance (0046):** independent assurance.

The electrical governance layer must not become a competing ledger, asset register, maintenance system, or source of regulatory interpretation.

## 4. Electrical supply architecture and single-line diagrams

Maintain current, controlled engineering evidence for:
- Utility supply arrangement and point of connection.
- Incoming service rating and known supply constraints.
- Transformer and substation arrangement, where present.
- Main switchboard and downstream distribution hierarchy.
- Feeder identification and served areas.
- Normal, essential, emergency, and UPS-backed distribution where defined.
- Generator and transfer-switch topology.
- Earthing and bonding arrangement.
- Metering and monitoring points.
- Electrical interfaces with fire, lift, HVAC, water, IT, kitchen, and other critical systems.

Store approved single-line diagrams, panel schedules, cable schedules, protection studies, commissioning documents, and as-built drawings in the controlled document repository.

Drawings must show revision, date, author/approver, site applicability, and verification status. Mark unverified or outdated drawings clearly. No one may rely on an unverified diagram as authority for switching or isolation.

## 5. Electrical asset register and criticality

Register relevant assets with:
- Unique asset identity and location.
- Manufacturer, model, serial number, rating, and installation date where known.
- Function and served areas/equipment.
- Upstream/downstream relationship.
- Design documents and technical data.
- Criticality classification and consequence of failure.
- Inspection, testing, maintenance, and replacement requirements.
- Responsible owner and approved service provider.
- Operating status, defects, restrictions, and change history.

Criticality should consider life safety, guest welfare, business continuity, environmental impact, equipment damage, and recovery time. Do not classify an asset as life-safety equipment without confirmation by the responsible fire/life-safety and engineering owners.

## 6. Load inventory, demand, and electrical capacity

Build a verified load inventory for significant electrical consumers, including where relevant:
- HVAC, chillers, pumps, and ventilation.
- Lifts and escalators.
- Kitchen and laundry equipment.
- Water treatment and pumping.
- IT, communications, security, and access systems.
- Guest-room and public-area circuits.
- Refrigeration and cold storage.
- Fire alarm, emergency lighting, fire pumps, and smoke-control systems.
- Outdoor lighting, parking, and external facilities.

Record available design ratings, measured demand, operating patterns, starting currents, diversity assumptions, and criticality only when supported by engineering evidence.

Capacity planning, demand management, load balancing, and any load-shedding sequence require a qualified electrical engineer and appropriate system studies. Do not infer spare capacity from a single meter reading or assume that nameplate totals equal actual coincident demand.

## 7. Main switchboards, distribution boards, and circuits

For each switchboard and distribution board, record:
- Board identity, location, supply source, rating, and drawing reference.
- Circuit schedule and served loads.
- Protective device type and documented ratings/settings.
- Panel condition, enclosure integrity, access clearance, and labeling.
- Thermal inspection or other condition evidence where justified.
- Known defects, restrictions, and open work orders.
- Inspection and maintenance history.

Maintain safe access and prevent unauthorized opening or operation. Panel schedules and labels must be reconciled with actual site conditions by qualified personnel. Do not instruct unqualified users to open panels, reset protective devices, or carry out electrical troubleshooting.

## 8. Protection, coordination, and electrical fault management

Maintain engineering evidence for protection against:
- Overcurrent and overload.
- Short circuit and earth fault.
- Electric shock and indirect contact.
- Arc-flash and arc-fault hazards where relevant.
- Surge and transient overvoltage.
- Phase loss, imbalance, and abnormal supply conditions.
- Over/under-voltage and frequency variation where relevant.

Protective device selection, settings, discrimination/coordination, and fault-current ratings require competent design and study. Do not invent trip settings, fault levels, arc-flash boundaries, or PPE categories.

Protection changes must be controlled, documented, independently reviewed where required, and tested before return to service. Never bypass, bridge, disable, or defeat protective devices as an operational workaround.

## 9. Earthing, bonding, and lightning protection

Maintain verified documentation and inspection evidence for:
- Earthing electrode and network arrangement.
- Main and supplementary bonding.
- Protective conductors and continuity.
- Equipotential bonding in wet and special locations.
- Lightning protection air terminals, down conductors, and earth termination.
- Surge protective devices and their status.
- Interfaces with generators, transformers, UPS, and other electrical sources.

Testing methods, intervals, and acceptance criteria must be based on applicable standards, installation design, and competent electrical assessment. A visual check alone does not prove the effectiveness of an earthing or lightning protection system.

## 10. Generator and standby power governance

Where standby generators exist, register:
- Generator set, alternator, engine, controller, and rating.
- Fuel type, storage, supply, and safe containment.
- Starting batteries, charger, cooling, exhaust, ventilation, and acoustic enclosure.
- Connected transfer equipment and intended loads.
- Operating modes and approved test procedures.
- Maintenance, service, fuel quality, and test history.
- Emissions, noise, fire, and environmental interfaces.
- Defects, restrictions, and emergency contact arrangements.

Define which loads are intended to receive backup and the verified operating duration, subject to actual fuel capacity, load, environmental conditions, maintenance state, and engineering assessment.

Generator tests and operations must be performed by trained, authorized personnel under approved procedures. Consider exhaust discharge, carbon monoxide, fuel handling, fire protection, noise, vibration, and safe access. Do not operate a generator in an enclosed or inadequately ventilated area.

No generator size, fuel reserve duration, emissions compliance, or automatic start reliability is assumed here.

## 11. Automatic and manual transfer switching

Where transfer equipment exists, document:
- Equipment identity and location.
- Normal and alternate sources.
- Transfer logic and operating modes.
- Loads served and any priority arrangements.
- Interlocks, protection, bypass/isolation provisions, and alarms.
- Approved test and maintenance procedures.
- Evidence of transfer performance and failure response.

Transfer logic and switching sequences must be verified by qualified engineers. No live switching instruction or control action is authorized by this document. Changes must not create unsafe paralleling, backfeed, loss of protection, or interruption of life-safety systems.

## 12. UPS systems and battery energy storage

Where UPS or battery systems exist, register:
- UPS topology, rated capacity, and served loads.
- Battery chemistry, configuration, age, and condition.
- Battery management, chargers, ventilation, and environmental needs.
- Bypass arrangements and maintenance modes.
- Runtime assumptions and verified load profile.
- Alarm, event, inspection, and replacement history.
- Fire detection/suppression and emergency response arrangements as applicable.
- Battery handling, recycling, and disposal evidence.

Battery-specific hazards must be assessed according to the actual chemistry and installation. Do not assume all battery types have identical fire, ventilation, electrolyte, or thermal-runaway risks. Do not define runtime from rated capacity alone; verify against actual load, age, condition, and test evidence.

## 13. Essential loads and life-safety power interfaces

Identify essential loads through a coordinated, documented criticality process. Potential examples include:
- Fire detection and alarm.
- Emergency lighting and exit signs.
- Fire pumps and smoke-control equipment.
- Emergency communications and designated security systems.
- Critical IT and communications services.
- Selected water, sewage, refrigeration, or medical-support services if present and formally designated.
- Other systems required for safe evacuation or essential operations.

Fire and life-safety engineering owners determine applicable life-safety requirements and system classifications. This document does not redefine required backup supplies, independence, survivability, transfer times, or emergency power design.

No load shedding, generator test, UPS bypass, switching, or maintenance activity may impair a protected life-safety function. Any work affecting such circuits requires explicit coordination and approval under the relevant life-safety process.

## 14. Power quality and electrical monitoring

Where justified, assess:
- Voltage and frequency variation.
- Phase imbalance and phase loss.
- Harmonics and waveform distortion.
- Power factor and reactive power.
- Transients, surges, and interruptions.
- Demand peaks and load profiles.
- Generator output and transfer events.
- Metering accuracy and data quality.

Measurement equipment, locations, duration, sampling, calibration, and interpretation must match the engineering question. Consumer or dashboard readings may support trend awareness but do not replace power-quality analysis or statutory testing.

Record source, timestamp, units, instrument, calibration, operating conditions, data gaps, reviewer, and corrective action. Do not make compliance claims without a valid measurement method and applicable criterion.

## 15. Electrical inspections, testing, and preventive maintenance

Develop asset-specific inspection and maintenance plans based on:
- Manufacturer instructions.
- Applicable electrical codes and statutory requirements.
- Installation design and risk assessment.
- Operating environment and duty.
- Failure history and condition evidence.
- Competent engineer recommendations.

Activities may include inspection, cleaning, torque checks, thermography, insulation resistance, continuity, protective-device testing, relay testing, earthing tests, generator exercise, transfer testing, UPS/battery testing, and power-quality surveys, as appropriate.

Only authorized, competent personnel may conduct electrical tests. Define safe isolation, permits, test boundaries, calibrated instruments, acceptance criteria, test records, and return-to-service approval before work begins.

Do not prescribe generic intervals or testing procedures that conflict with manufacturer or statutory requirements.

## 16. Electrical safety, access, and work authorization

Establish a formal electrical safe-work governance process covering:
- Authorized persons and defined switching authority.
- Competence, training, and role authorization.
- Permit-to-work and task risk assessment.
- Safe isolation and verification of absence of voltage.
- Lockout/tagout (LOTO) and control of stored energy.
- Temporary earths and other specialist controls where required.
- Arc-flash and shock risk assessment.
- Suitable PPE and insulated tools based on the assessed task.
- Barriers, warning signs, and restricted electrical rooms.
- Emergency rescue arrangements and first-aid readiness.
- Contractor supervision and handback.

Only qualified and formally authorized personnel may perform switching, isolation, testing, or repairs. Never assume that a circuit is de-energized because a switch is off, an indicator is dark, or a remote dashboard shows no supply.

The platform may track permits, approvals, isolation references, and evidence; it must not replace approved site procedures or direct workers through hazardous live operations.

## 17. Electrical rooms and environmental conditions

Inspect electrical rooms and enclosures for:
- Controlled access and clear working space.
- Water ingress, leaks, condensation, and flooding risk.
- Ventilation and temperature conditions.
- Dust, pests, corrosion, and contamination.
- Fire separation, housekeeping, and storage restrictions.
- Cable entry sealing and enclosure integrity.
- Lighting, emergency lighting, and safe egress.
- Signage, labels, and current drawings.
- Evidence of overheating, smell, noise, or unusual vibration.

Electrical rooms must not become general storage areas. Water, combustible materials, chemicals, and unauthorized equipment must be controlled in accordance with engineering and fire-safety requirements.

## 18. Electrical incidents, faults, and emergency response

Record and respond to:
- Electric shock or suspected electrocution.
- Arc flash, electrical fire, smoke, or burning smell.
- Repeated breaker trips or protection operation.
- Cable, switchboard, transformer, generator, or UPS failure.
- Utility outage, abnormal voltage, or unstable supply.
- Battery overheating, swelling, leakage, or abnormal alarms.
- Flooding or water ingress into electrical areas.
- Earthing, bonding, or lightning protection defects.
- Unexpected loss of essential or life-safety power.

Response priorities:
1. Protect people and activate emergency services and site emergency procedures as needed.
2. Keep unqualified personnel away; do not touch a casualty or energized equipment until safe rescue is directed by trained responders.
3. Isolate the affected area only through authorized procedures and personnel.
4. Protect essential services and follow approved continuity plans.
5. Notify property leadership, Facilities, Maintenance, Health & Safety, Fire/Life Safety, and utility/provider contacts as relevant.
6. Preserve alarms, event logs, inspection records, and incident evidence.
7. Arrange competent technical investigation and repair.
8. Verify protection, test results, and safe return to service.
9. Record root cause, corrective actions, and lessons learned.

Do not use the platform to provide emergency electrical repair instructions or to declare equipment safe without competent verification.

## 19. Outage management and operational continuity

Create property-specific continuity plans for planned and unplanned power loss:
- Utility outage detection and confirmation.
- Essential-load priorities approved by engineering and operations.
- Generator and UPS availability and limitations.
- Safe response to partial supply, unstable supply, or repeated transfer failure.
- Guest communications and service disruption coordination.
- Lift entrapment response through approved rescue procedures.
- Refrigeration, food safety, water, sewage, and HVAC impacts.
- IT, communications, access control, and security continuity.
- Fuel replenishment and generator endurance.
- Safe restoration and staged return to normal supply.

Do not assume every property function can continue on backup power. Any load prioritization or shedding sequence must be engineered, documented, tested, and approved, with life-safety loads protected.

## 20. Energy management, utility, and cost interfaces

Coordinate electrical data with Facilities, Sustainability, and Finance:
- Utility consumption and billing.
- Main and submeter readings.
- Generator fuel use and operating hours.
- UPS losses and battery lifecycle.
- Peak demand and power factor where billed or relevant.
- Energy performance and efficiency opportunities.
- Maintenance, replacement, and outage costs.

Meter readings and energy analytics must preserve source, unit, period, meter identity, calibration/status, estimated versus actual status, and data quality. Finance remains authoritative for invoices and accounting; Sustainability owns methodology for environmental claims.

## 21. Procurement, spare parts, and contractor governance

Procurement and Inventory should control approved suppliers and parts for relevant equipment:
- Breakers, fuses, relays, contactors, and protection components.
- Cables, terminations, connectors, and accessories.
- Generator service parts and filters.
- UPS modules and compatible battery replacements.
- Surge protection and earthing components.
- Metering and monitoring equipment.
- PPE, insulated tools, and test equipment.

Compatibility, ratings, manufacturer approvals, and technical substitutions require qualified review. Do not permit unverified substitutions or counterfeit electrical parts.

Contractor governance should verify competence, authorization, permits, insurance, method statements, test equipment calibration, work records, and handback evidence.

## 22. OT, BMS, remote monitoring, and cybersecurity boundaries

Electrical meters, generator controllers, UPS management interfaces, switchgear monitoring, and power-management systems may connect to operational technology networks.

Any future integration must be subject to:
- OT asset inventory and network segmentation.
- Approved architecture and threat/risk assessment.
- Identity, least privilege, authentication, and audit logging.
- Secure remote access and vendor controls.
- Data integrity, time synchronization, and monitoring reliability.
- Change management, backup, recovery, and incident response.
- Separation of read-only monitoring from control capability.

This approval does not authorize remote switching, generator start/stop, breaker operation, transfer logic changes, load shedding, protection setting changes, or new network connections. Control functionality requires a separate safety case, cybersecurity approval, engineering validation, and explicit implementation authorization.

## 23. Reporting, KPIs, and assurance

A governed KPI catalogue may include:
- Electrical preventive maintenance completion.
- Statutory inspection and test evidence status.
- Critical electrical asset availability.
- Unplanned outages and outage duration.
- Generator and UPS readiness evidence.
- Electrical incidents and near misses.
- Repeated protection trips and unresolved defects.
- Corrective-action completion and recurrence.
- Power-quality event trends.
- Utility consumption, demand, and energy cost.
- Contractor performance and overdue actions.

Each KPI must define formula, unit, scope, denominator, source, owner, frequency, freshness, and limitations. BI (0043) owns governed KPI definitions and reporting; Facilities and Finance retain authoritative operational and financial records.

Independent assurance should verify records, approvals, maintenance evidence, and corrective actions without performing self-review of the activity being audited.

## 24. Privacy, records, and information security

Collect only information necessary for electrical safety, asset management, continuity, and assurance:
- Restrict electrical drawings, room locations, access details, and control configurations.
- Apply role-based access, audit trails, and approved retention.
- Protect employee and contractor permit records and personal details.
- Do not use electrical meters or building-system data for individual surveillance.
- Avoid storing unnecessary identity or health information in electrical incident records.
- Secure backup copies of approved engineering drawings and maintenance records.

## 25. Pilot-property survey and readiness gates

Before activating operational workflows:
1. Identify the utility provider, service connection, and actual supply arrangement.
2. Obtain and verify current single-line diagrams and as-built electrical drawings.
3. Survey substations, transformers, switchboards, distribution boards, and electrical rooms where present.
4. Reconcile panel schedules, circuit labels, protective devices, and served loads.
5. Inventory generators, ATS equipment, UPS systems, batteries, and their connected loads.
6. Identify essential and life-safety circuits with the relevant engineering and fire-safety owners.
7. Review earthing, bonding, lightning protection, and surge protection evidence.
8. Review statutory inspection, test, commissioning, and maintenance records.
9. Assess electrical room condition, access, water ingress, ventilation, fire separation, and signage.
10. Determine whether power-quality, thermographic, insulation, protection, or other specialist assessments are required.
11. Verify electrical contractor competence, authorization, permits, and safe-work procedures.
12. Review outage scenarios, generator endurance, fuel supply, UPS limitations, and continuity arrangements.
13. Confirm OT/BMS monitoring boundaries and cybersecurity controls.
14. Resolve critical life-safety, electrical, regulatory, and engineering blockers before declaring affected systems ready.

Readiness approval must be documented by accountable property management and qualified electrical engineering, Facilities, Health & Safety, Fire/Life Safety, and other relevant owners. This document is not an electrical inspection, test certificate, commissioning record, or certification of compliance.

## 26. Decisions intentionally left open

The following require verified site evidence and competent engineering/legal review:
- Actual supply voltage, capacity, phase arrangement, and utility constraints.
- Medium-voltage/substation presence and ownership.
- Applicable electrical standards, codes, and inspection obligations.
- Earthing system type and test requirements.
- Protective device types, ratings, settings, and coordination studies.
- Arc-flash assessment and safe-work requirements.
- Generator capacity, fuel type, endurance, and load allocation.
- ATS arrangement, interlocks, and transfer performance.
- UPS topology, battery chemistry, autonomy, and replacement criteria.
- Essential and life-safety load classification.
- Power-quality monitoring requirements and acceptance criteria.
- Maintenance intervals, test methods, and specialist providers.
- Metering architecture, BMS interfaces, and OT connectivity.
- Capital/operating budgets, spare-parts strategy, and KPI baselines.

No capacity, voltage, protection setting, test threshold, maintenance interval, legal interpretation, technology, or vendor is assumed by this document.

## 27. Related decisions and source-of-truth map

- **0015 Asset and Maintenance Management:** electrical assets, inspections, work orders, and maintenance history.
- **0016 Procurement and Supplier Management:** electrical contractors, suppliers, and service contracts.
- **0017 Inventory and Warehouse Management:** electrical spares and consumables.
- **0023 Finance and Accounting Management:** utility invoices, fuel costs, and accounting.
- **0026 Facilities and Energy Management:** electrical infrastructure, utilities, meters, and energy.
- **0029 IT & Communications Management:** IT power and communications continuity.
- **0032 Quality Management and Standards:** inspections and corrective actions.
- **0033 Sustainability and Environmental Management:** energy and emissions methodology.
- **0034 Risk and Insurance Management:** risk treatment and incidents.
- **0035 Legal Affairs and Contract Management:** legal and contractual review.
- **0038 Government Relations and Regulatory Compliance:** statutory obligations and permits.
- **0043 Business Intelligence and Executive Reporting:** KPI definitions and reporting.
- **0044 Backup, Disaster Recovery and Business Continuity:** continuity governance.
- **0045 Information Security and Privacy Management:** information security and privacy.
- **0046 Internal Audit and Compliance Management:** independent assurance.
- **Pilot Property OT Cybersecurity & Network Segmentation Governance:** OT security.
- **Pilot Property Fire, Life Safety & Emergency Systems Governance:** protected circuits and emergency systems.
- **Pilot Property Energy, Water, Utilities & Resource Efficiency Governance:** utility and resource efficiency.
- **Pilot Property Water Quality, Treatment, Storage & Distribution Management Governance:** water-system electrical dependencies.
- **Pilot Property Wastewater, Sewage, Drainage & Stormwater Management Governance:** pumping and drainage dependencies.
- **Pilot Property Transportation, Shuttle, Fleet Dispatch & Mobility Operations Governance:** lift/vehicle and fleet interfaces where applicable.
- **Pilot Property Physical Security, Access Control & Surveillance Governance:** access and security infrastructure.

This document defines electrical power and safety governance while preserving the ownership of related operational, financial, life-safety, and OT domains.

## 28. Explicit exclusions and authorization limits

This approval authorizes the planning document only. It does not authorize:
- Software implementation, code changes, database schema, or migrations.
- Supabase production integration or changes to production resources.
- Electrical design, rewiring, construction, equipment procurement, or installation.
- Opening, operating, switching, or isolating live electrical equipment.
- Protection setting changes, relay configuration, or bypassing safety devices.
- Generator or ATS operation/testing at the actual property.
- UPS bypass, battery replacement, or battery handling.
- Electrical inspections, testing, thermography, commissioning, or certification at the pilot property.
- Changes to fire alarm, emergency lighting, fire pumps, smoke control, or other life-safety circuits.
- BMS/OT integrations, remote switching, control commands, or network changes.
- Production deployment, launch, or operational activation.

Each activity requires site-specific evidence, qualified personnel, competent technical and legal review, relevant permits and approvals, and explicit authorization through the appropriate governance process.
