# Pilot Property Air Quality, Indoor Environmental Quality & Ventilation Management Governance

**Status:** Approved planning decision  
**Scope:** Pilot-property operational design and governance  
**Repository branch:** `docs/phase-0-blueprint-import`  
**Decision type:** Product and operational design only

## 1. Purpose and intended outcomes

Define an evidence-based operating model for indoor air quality (IAQ), ventilation, filtration, humidity, thermal comfort, contaminant-source control, monitoring, maintenance, and response to indoor environmental complaints across the pilot property.

The objectives are to:
- Protect guests, employees, contractors, and visitors from avoidable indoor environmental hazards.
- Maintain ventilation and indoor environmental conditions appropriate to the actual occupancy, activities, building design, and applicable requirements.
- Establish clear ownership for HVAC equipment, ventilation systems, air filters, exhaust systems, monitoring devices, and specialist assessments.
- Identify and control pollutant sources rather than relying on sensors or air cleaning as a substitute for source control and adequate ventilation.
- Investigate moisture, condensation, leaks, dampness, and visible microbial growth through competent building and hygiene processes.
- Preserve test results, inspection evidence, maintenance records, complaints, and corrective actions.
- Coordinate Facilities, Maintenance, Housekeeping, F&B, Health & Safety, Quality, Sustainability, and specialist providers without duplicating their authoritative records.

**Safety principle:** A sensor reading, dashboard status, filter rating, or single spot measurement does not by itself certify that an indoor space is safe or healthy. Results require context, appropriate measurement methods, competent interpretation, and applicable criteria.

## 2. Scope and spaces covered

Assess relevant indoor environments based on actual property layout and use, which may include:
- Guest rooms, suites, serviced apartments, and corridors.
- Lobbies, reception, lounges, meeting rooms, and conference spaces.
- Restaurants, bars, kitchens, food preparation, and service areas.
- Offices, staff rooms, changing rooms, and back-of-house spaces.
- Laundry rooms and linen handling areas.
- Gyms, spas, indoor pools, and recreation areas, subject to specialist requirements.
- Retail, storage, maintenance, and plant rooms.
- Indoor parking or enclosed vehicle areas, if present.
- Other enclosed or semi-enclosed occupied spaces.

Outdoor air quality and external environmental conditions may affect ventilation decisions, but this document focuses on indoor environmental quality and its building-system interfaces. It does not establish a general outdoor pollution monitoring programme.

## 3. System ownership and boundaries

Coordinate with existing source-of-truth domains:
- **Facilities and Energy Management (0026):** building services, HVAC infrastructure, ventilation systems, utility consumption, and facilities records.
- **Asset and Maintenance Management (0015):** equipment asset records, maintenance plans, work orders, repairs, and maintenance history.
- **Housekeeping and Room Readiness (0019):** cleaning operations, room inspection, and room readiness.
- **Food and Beverage (0018):** kitchen operations, food safety, and kitchen production controls.
- **Fire and Life Safety governance:** fire detection, smoke control, pressurization, fire dampers, and emergency ventilation interfaces.
- **IT & Communications (0029):** approved IT/network infrastructure; OT/BMS controls remain under their respective security governance.
- **OT Cybersecurity & Network Segmentation Governance:** protection of building automation and operational technology.
- **Quality Management (0032):** inspections, nonconformities, and corrective actions.
- **Risk and Insurance (0034):** risk treatment and claims.
- **Health & Safety, Legal Affairs (0035), and Regulatory Compliance (0038):** occupational, public-health, and regulatory requirements.
- **Sustainability and Environmental Management (0033):** environmental objectives, methods, and energy/air-quality performance claims.
- **Finance (0023), Procurement (0016), and Inventory (0017):** authoritative financial records, suppliers/contracts, and filters/consumables stock.

This design does not take over room readiness, maintenance, fire safety, kitchen hygiene, occupational health, or building automation ownership.

## 4. Indoor environmental quality dimensions

The property should assess relevant dimensions based on space type and risk:
- Outdoor-air ventilation and air distribution.
- Carbon dioxide (CO2) as a contextual indicator of occupancy-related ventilation, not a universal direct measure of safety.
- Particulate matter such as PM2.5 and PM10 where relevant.
- Temperature and relative humidity.
- Carbon monoxide (CO) where combustion sources or enclosed vehicle areas create a relevant risk.
- Volatile organic compounds (VOCs) and specific chemicals where a source assessment justifies testing.
- Biological contaminants and allergens where competent assessment indicates a need.
- Odours, smoke, cooking emissions, cleaning-product vapours, and other source-related complaints.
- Moisture, dampness, condensation, leaks, and visible mould-like growth.
- Noise and lighting only where they are part of a broader indoor environmental assessment; their authoritative management may reside elsewhere.

Not every parameter is required in every room. A risk-based monitoring plan must identify which indicators are meaningful for each space and why.

## 5. Ventilation system register and design evidence

Maintain an inventory of actual ventilation and air-handling assets, including where present:
- Air handling units (AHUs) and dedicated outdoor-air systems.
- Supply, return, exhaust, and relief fans.
- Ductwork, dampers, grilles, diffusers, and terminals.
- Heat recovery devices and energy recovery systems.
- Local exhaust ventilation and kitchen extraction.
- Toilet, bathroom, laundry, and plant-room extract systems.
- Natural ventilation openings and operable windows.
- Variable air volume or other terminal systems.
- Filters, coils, condensate trays, humidifiers, and dehumidifiers.
- Controls, sensors, actuators, and BMS interfaces.

For each system, record asset identity, served spaces, design intent, verified outdoor-air capacity where available, operating schedule, filtration stages, control strategy, maintenance requirements, commissioning evidence, and known limitations.

Design airflow, occupancy assumptions, pressure relationships, and ventilation rates must be verified from engineering documents, applicable codes, and competent assessment. Do not invent ventilation rates or assume that a fan's presence proves adequate ventilation.

## 6. Outdoor-air intake and pollutant-source separation

Inspect the location and condition of outdoor-air intakes and exhaust discharge points. Consider:
- Separation between fresh-air intakes and exhaust outlets.
- Vehicle exhaust, loading areas, generators, kitchens, smoking areas, waste points, and chemical storage.
- Dust, construction, landscaping, and nearby external sources.
- Water ingress, pest entry, and contamination around intake louvers.
- Intake screens, dampers, and access for inspection and cleaning.

Any relocation or modification of intakes, exhausts, or building openings requires qualified design and approval. Do not assume that outdoor air is always cleaner than indoor air; source conditions and suitable filtration or operational response may need assessment.

## 7. Filtration and air-cleaning equipment

Register installed filtration stages and any portable or fixed air-cleaning devices. Record:
- Manufacturer, model, filter type, dimensions, and compatibility.
- Rated performance and the test standard supporting the claim.
- Installed configuration, bypass risk, sealing, and pressure drop.
- Equipment airflow and suitability for the served space.
- Inspection and replacement criteria from manufacturer and specialist guidance.
- Storage, handling, installation, and disposal requirements.
- Change history, supplier, batch, and evidence of correct installation.

Do not equate a filter's nominal rating with whole-room air quality. Filter performance depends on fit, bypass leakage, airflow, maintenance, and actual operating conditions. Do not select a filter class or replacement interval without system-specific engineering review.

Portable air cleaners, if used, must not obstruct required ventilation, create unacceptable noise or drafts, or be treated as a replacement for source control and properly designed ventilation. No air-cleaning product or technology is selected by this document.

## 8. Carbon dioxide and occupancy-related ventilation indicators

Where CO2 monitoring is appropriate, define:
- The purpose of measurement and the spaces it represents.
- Sensor location, height, calibration, accuracy, and maintenance.
- Occupancy and activity context.
- Outdoor reference conditions where required for interpretation.
- Data freshness, sampling interval, and known limitations.
- Advisory thresholds and escalation logic approved by competent specialists.
- Actions such as checking outdoor-air delivery, occupancy, schedules, or sensor function.

CO2 is an indicator that can help assess occupancy-related ventilation patterns; it is not a direct measurement of all pollutants and does not establish that air is safe. A low CO2 reading does not rule out combustion gases, particles, VOCs, biological contaminants, or other hazards. A high reading should prompt contextual investigation, not an automatic diagnosis.

## 9. Particulate matter, gases, and chemical pollutants

Where source assessment indicates a need, monitor or investigate relevant pollutants such as:
- Fine and coarse particulate matter from cooking, traffic, construction, dust, or combustion.
- Carbon monoxide and other combustion-related gases.
- VOCs and cleaning-product or building-material emissions.
- Refrigerant leaks or other equipment-specific releases, under the appropriate technical and safety procedures.
- Specific pollutants identified by a competent industrial hygiene or environmental assessment.

Select instruments, sampling locations, methods, calibration, and interpretation criteria based on the pollutant and applicable requirements. Consumer-grade sensors may be useful for indicative trends but must not substitute for validated testing where health or regulatory decisions require it.

Combustion equipment, generators, kitchens, and enclosed vehicle areas require their own source-specific safety assessments. Any suspected CO event or acute exposure must be treated as an immediate safety incident and escalated to emergency responders under the property emergency plan.

## 10. Temperature, humidity, and thermal comfort

Monitor thermal conditions in representative spaces where needed, considering:
- Space use, occupancy, clothing/activity, and guest expectations.
- HVAC design and control zones.
- Relative humidity, condensation, and moisture sources.
- Seasonal and outdoor conditions.
- Equipment limitations and local requirements.
- Accessibility and individual comfort needs.

Do not use one universal temperature or humidity target for every room and activity. Establish operating ranges with competent HVAC, health, and building specialists. Guest comfort preferences should not override required ventilation, moisture control, or safety constraints.

## 11. Moisture, condensation, dampness, and mould-like growth

Establish a coordinated response to:
- Plumbing or roof leaks.
- Condensation on windows, walls, ceilings, ducts, and cold surfaces.
- Damp materials, persistent humidity, and water ingress.
- Visible mould-like growth or musty odours.
- Wet insulation, carpets, furniture, and concealed cavities.
- Recurrent moisture after previous repair.

The workflow should:
1. Protect occupants and restrict access where a competent assessment indicates a need.
2. Identify and stop the moisture source safely.
3. Record location, extent, materials affected, and relevant building conditions.
4. Route leaks and building defects to Maintenance/Facilities.
5. Use competent specialists for assessment and remediation where scope or risk warrants it.
6. Prevent disturbance or uncontrolled cleaning of extensive or potentially hazardous contamination.
7. Dry and repair affected materials using an approved method.
8. Verify the moisture source is resolved and the area is suitable for return to service.
9. Track recurrence and complete root-cause analysis.

Do not diagnose health conditions, infer individual sensitivity, or claim that an area is mould-free based solely on appearance or an unvalidated consumer test.

## 12. Kitchen extraction and cooking emissions

Coordinate with F&B and Facilities to manage kitchen ventilation and local exhaust:
- Hood and canopy design and coverage.
- Grease filters and safe cleaning access.
- Ductwork condition, grease accumulation, and cleaning evidence.
- Exhaust fan operation and discharge location.
- Make-up air and pressure balance.
- Heat, smoke, odour, and combustion-source controls.
- Interfaces with fire suppression and kitchen fire-safety systems.

Cleaning, inspection, and maintenance must follow applicable fire requirements, manufacturer instructions, and competent specialist advice. Kitchen exhaust systems must not be modified in a way that compromises fire suppression, fire dampers, smoke control, or safe operation. Fire/life-safety systems remain separately governed.

## 13. Toilets, bathrooms, laundry, and other local exhaust

Assess local exhaust systems serving bathrooms, toilets, laundry, chemical stores, waste rooms, and plant spaces where present.

Controls should consider:
- Correct airflow direction and discharge destination.
- Fan operation, noise, vibration, and maintenance.
- Duct condition, blockage, dampers, and backdraft.
- Moisture removal and condensation prevention.
- Separation from outdoor-air intakes and occupied areas.
- Odour complaints and potential contaminant migration.
- Safe access for inspection and cleaning.

A fan operating indicator does not prove that the required airflow reaches the intended space. Functional testing and airflow verification should be performed by competent personnel when required.

## 14. Indoor pools, spas, gyms, and specialist environments

Where indoor pools, spas, gyms, or similar spaces exist, perform a dedicated specialist assessment. Consider humidity, condensation, chemical by-products, ventilation, corrosion, occupant density, and the interaction of air and water treatment systems.

Pool and spa air quality must be coordinated with the relevant facility and water-quality owners. No generic chemical, humidity, ventilation, or exposure limits are prescribed here. Do not assume that ordinary guest-room HVAC design is suitable for these environments.

## 15. Monitoring plan, sensors, and laboratory/specialist testing

Create a risk-based monitoring plan by space type and source. For every measurement, record:
- Space and exact measurement location.
- Parameter, unit, instrument, serial number, and calibration status.
- Date/time, duration, sampling interval, and occupancy/activity context.
- Method, operator competence, and environmental conditions.
- Result, uncertainty or limitations, and data-quality status.
- Applicable comparison criteria and their source.
- Interpretation, reviewer, decision, and corrective action.

Use qualified laboratories or industrial hygiene specialists when required for specific contaminants or formal compliance decisions. Maintain chain of custody for samples where applicable.

Sensors must be checked for placement, drift, calibration, maintenance, interference, and data freshness. Missing or implausible readings must be marked as unavailable or suspect, not silently replaced with assumed values. Monitoring devices do not independently certify safety.

## 16. Complaints, incidents, and response workflow

Record and investigate complaints or events such as:
- Persistent odours, smoke, dust, or chemical smells.
- Excessive heat, cold, humidity, or stuffiness.
- CO2 or other sensor alarms.
- Suspected combustion-gas exposure.
- Visible dampness, leaks, condensation, or mould-like growth.
- Ventilation or exhaust failure.
- Construction dust or external pollution intrusion.
- Guest or staff reports of irritation or discomfort.

Response priorities:
1. Address any immediate threat and activate emergency procedures where indicated.
2. Protect occupants, relocate or restrict access where justified by competent assessment.
3. Check for obvious source or system failure without exposing staff to hazards.
4. Notify Facilities, Maintenance, Health & Safety, Housekeeping, F&B, and property leadership as relevant.
5. Engage qualified specialists and emergency services for suspected acute exposure.
6. Preserve relevant readings, alarms, maintenance records, and incident evidence.
7. Identify and control the source, not merely suppress the symptom.
8. Verify corrective work and repeat measurements where appropriate.
9. Authorize reopening through the accountable property process.
10. Review recurrence and implement preventive actions.

The platform must not diagnose illness, infer causation from symptoms, or automatically declare a space safe based on a sensor threshold.

## 17. Cleaning products, activities, and indoor pollutant source control

Coordinate with Housekeeping, F&B, Maintenance, and Procurement to manage indoor sources:
- Approved cleaning and disinfection products.
- Safe dilution, storage, ventilation, and application procedures.
- Fragrance and aerosol use where complaints or sensitivities are reported.
- Construction, painting, adhesives, solvents, and refurbishment activities.
- Dust containment and separation of occupied areas.
- Waste storage and chemical handling.
- Smoking and combustion restrictions under property policy and applicable law.

Use safety data, product instructions, and competent risk assessment. Never mix chemicals or improvise ventilation or exposure controls. Cleaning operations must not introduce unsafe chemical concentrations or compromise guest access and fire egress.

## 18. Maintenance, commissioning, and change control

Maintain preventive and corrective plans for AHUs, fans, ducts, filters, coils, condensate systems, dampers, sensors, controls, and local exhaust equipment.

Records should include:
- Asset identity, served area, and maintenance scope.
- Manufacturer and engineering requirements.
- Technician competence and permits.
- Inspection, cleaning, filter change, repair, and calibration evidence.
- Before/after readings and functional tests.
- Defects, temporary restrictions, and follow-up work.
- Commissioning and balancing records after material changes.
- Approval and updated drawings/configuration.

Changes to occupancy, room use, partitions, doors, exhaust hoods, HVAC controls, or building envelope may affect ventilation performance and must be reviewed before approval. No generic maintenance intervals or airflow setpoints are invented here.

## 19. Roles, competence, and contractor governance

Assign responsibilities for:
- Property General Manager or delegated accountable executive.
- Facilities/Engineering HVAC and Indoor Environment Owner.
- Maintenance technicians and approved HVAC contractors.
- Health & Safety and occupational hygiene specialists.
- Housekeeping and F&B coordinators.
- Fire and Life Safety specialists for protected system interfaces.
- Procurement and Inventory.
- Laboratory and commissioning providers where applicable.
- Quality, Sustainability, and Legal/Regulatory representatives.
- Internal Audit and Compliance for independent assurance.

Verify training, qualifications, permits, supervision, and scope of work for contractors performing HVAC balancing, duct cleaning, indoor air sampling, mould assessment/remediation, refrigerant work, or other specialist activities.

## 20. Reporting, KPIs, and environmental claims

A governed KPI catalogue may include:
- Preventive maintenance completion for ventilation assets.
- Filter inspection and replacement evidence completeness.
- Ventilation faults and downtime.
- Indoor environmental complaints by space and category.
- Monitoring coverage and data-quality status.
- Moisture incidents and recurrence.
- Corrective-action completion and verification.
- Energy use associated with ventilation and conditioning.
- Specialist assessment and commissioning evidence status.

Each KPI requires a defined formula, unit, scope, denominator, source, owner, frequency, freshness, and limitations. Sustainability (0033) owns environmental methodology; BI (0043) owns governed KPI definitions and reporting.

Do not claim healthy-air certification, disease prevention, pollutant removal performance, or compliance without validated evidence and an appropriate authority or competent assessor.

## 21. Privacy, security, and data governance

Collect only information necessary for building operation and incident response:
- Avoid routine guest identity, room occupancy histories, or personal health details in environmental monitoring.
- Do not use IAQ sensors for individual tracking, employee productivity surveillance, or guest profiling.
- Apply role-based access and audit trails to sensitive incident and infrastructure records.
- Secure building drawings, equipment configurations, and BMS/OT data.
- Define retention and deletion with Legal and Records Management.
- Avoid cameras, microphones, or audio monitoring as part of this design.

## 22. Digital platform and BMS/OT integration boundaries

All staff and guest-facing surfaces remain within the single responsive Web Application, supporting desktop, tablet, and mobile browsers. No native mobile application is introduced.

Future read-only data integration with approved BMS, HVAC controllers, meters, or sensors may be considered after architecture, safety, OT segmentation, privacy, vendor, and reliability review. This approval does not authorize:
- Live control of fans, dampers, HVAC setpoints, or ventilation modes.
- Modification of fire/smoke control, pressurization, or emergency systems.
- Automatic shutdown or restart based solely on unverified sensor data.
- Remote vendor access or network changes.
- Any control command or operational integration.

Any future control proposal requires a separate engineering safety case, fire/life-safety review, cybersecurity approval, and explicit implementation authorization.

## 23. Pilot-property survey and readiness gates

Before activating operational workflows:
1. Inventory actual occupied spaces, use types, occupancy patterns, and vulnerable areas.
2. Survey ventilation assets, served zones, outdoor-air intakes, exhausts, and available design records.
3. Reconcile HVAC and duct drawings with actual site conditions.
4. Identify relevant pollutant sources and perform a risk-based indoor environmental assessment.
5. Verify filtration stages, equipment condition, bypass risks, and maintenance evidence.
6. Assess kitchen extraction, bathroom/local exhaust, laundry, pools/spas, and enclosed parking where present.
7. Review moisture, leaks, condensation, dampness, and recurring odour complaints.
8. Define representative measurement locations, instruments, calibration, and specialist testing needs.
9. Confirm fire/smoke-control boundaries and ensure no proposed action interferes with life-safety systems.
10. Verify contractor competence, access, permits, and safe work procedures.
11. Test complaint, incident, restriction, and return-to-service workflows.
12. Resolve critical health, safety, legal, and engineering blockers before affected spaces are declared ready.

Readiness approval must be recorded by accountable property management and competent Facilities, Health & Safety, Fire/Life Safety, and other relevant owners. This document is not an indoor air quality certification or site inspection.

## 24. Decisions intentionally left open

The following require actual site evidence and competent review:
- Space classifications, occupancy, and ventilation design basis.
- Existing HVAC types, capacities, controls, and condition.
- Applicable local indoor-air, occupational, and public-health requirements.
- Parameters, instruments, monitoring locations, and sampling frequency.
- Filter specifications, pressure limits, and replacement criteria.
- CO2 advisory thresholds and interpretation protocol.
- Moisture and microbial assessment requirements.
- Kitchen exhaust and specialist-area criteria.
- Laboratory/industrial hygiene providers and test methods.
- BMS data availability and integration feasibility.
- Maintenance intervals, budgets, and KPI baselines.

No provider, technology, standard, compliance status, or indoor environmental performance is assumed by this document.

## 25. Related decisions and source-of-truth map

- **0015 Asset and Maintenance Management:** HVAC assets, work orders, and maintenance history.
- **0016 Procurement and Supplier Management:** supplier sourcing and contracts.
- **0017 Inventory and Warehouse Management:** filters, consumables, and spare parts stock.
- **0018 Food and Beverage Management:** kitchen operations and cooking emissions sources.
- **0019 Housekeeping and Room Readiness:** cleaning operations and room readiness.
- **0023 Finance and Accounting Management:** authoritative costs, invoices, and postings.
- **0026 Facilities and Energy Management:** HVAC, ventilation, building services, and energy.
- **0029 IT & Communications Management:** IT network and communications boundaries.
- **0032 Quality Management and Standards:** inspections and corrective actions.
- **0033 Sustainability and Environmental Management:** environmental methodology and reporting.
- **0034 Risk and Insurance Management:** risk treatment and claims.
- **0035 Legal Affairs and Contract Management:** legal review and contracts.
- **0038 Government Relations and Regulatory Compliance:** regulatory obligations and permits.
- **0043 Business Intelligence and Executive Reporting:** governed KPI definitions and reporting.
- **0044 Backup, Disaster Recovery and Business Continuity:** platform resilience and recovery.
- **0045 Information Security and Privacy Management:** access and data protection.
- **0046 Internal Audit and Compliance Management:** independent assurance.
- **Pilot Property BMS, Smart Facilities & Automation Governance:** building automation boundaries.
- **Pilot Property OT Cybersecurity & Network Segmentation Governance:** OT security and segmentation.
- **Pilot Property Fire, Life Safety & Emergency Systems Governance:** fire/smoke-control interfaces.
- **Pilot Property Water Quality, Treatment, Storage & Distribution Management Governance:** water systems and moisture-source interfaces.
- **Pilot Property Wastewater, Sewage, Drainage & Stormwater Management Governance:** drainage, wastewater, and moisture events.

This document defines the indoor environmental quality and ventilation planning layer without creating a competing owner for HVAC assets, fire systems, room readiness, occupational health, or building automation.

## 26. Explicit exclusions and authorization limits

This approval authorizes the planning document only. It does not authorize:
- Software implementation, code changes, database schema, or migrations.
- Supabase production integration or changes to production resources.
- HVAC redesign, equipment procurement, installation, or modification.
- Changes to BMS/OT networks, controllers, or control setpoints.
- Modification of fire detection, smoke extraction, pressurization, or life-safety systems.
- Indoor air sampling or laboratory testing at the actual pilot property.
- Chemical fogging, disinfection, mould remediation, or other physical treatment.
- Site access, fieldwork, construction, or operational commissioning.
- Certification that any space is safe, healthy, or compliant.
- Production deployment, launch, or operational activation.

Each such activity requires its own technical evidence, competent approvals, and explicit authorization through the appropriate governance process.
