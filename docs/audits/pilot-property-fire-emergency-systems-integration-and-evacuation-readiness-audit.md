# Pilot Property Fire, Emergency Systems Integration & Evacuation Readiness Audit

**Status:** Approved planning decision  
**Scope:** Desktop review framework and pilot-property readiness audit planning  
**Repository branch:** `docs/phase-0-blueprint-import`  
**Decision type:** Governance and coverage audit only

## 1. Purpose

Establish a structured audit to determine whether the pilot property's fire protection, emergency response, electrical resilience, building systems, evacuation arrangements, and operational responsibilities form a coherent and adequately evidenced life-safety system.

This audit is intended to:
- Identify interfaces and dependencies among systems already covered by approved governance documents.
- Detect missing ownership, unclear handoffs, duplicated records, inconsistent assumptions, and unresolved hazards.
- Establish the evidence needed before a competent fire/life-safety professional can assess readiness.
- Separate document review from physical inspection, functional testing, engineering certification, and authority approval.
- Ensure that no operational change, test, isolation, or system modification is initiated merely because an audit item is recorded.

**Non-negotiable principle:** Life-safety systems must remain under competent specialist ownership. This audit framework does not establish compliance, certify a property, replace an approved fire risk assessment, or authorize any test or intervention.

## 2. Audit scope

Review the systems and arrangements that are actually installed or required at the property, including as applicable:
- Fire risk assessment, fire strategy, fire plans, and emergency procedures.
- Fire detection and alarm systems, control panels, zones, devices, and interfaces.
- Voice alarm, public-address, and emergency communication systems.
- Portable and fixed firefighting equipment.
- Fire pumps, tanks, hydrants, hose reels, sprinklers, and other suppression systems where present.
- Smoke control, smoke extraction, stairwell pressurization, and fire/smoke dampers.
- Fire doors, compartmentation, penetrations, and protected escape routes.
- Emergency lighting, exit signs, and backup power.
- Generator, ATS, UPS, and electrical supply dependencies.
- Lift and escalator emergency modes and rescue arrangements.
- HVAC shutdown, smoke mode, and other approved fire interfaces.
- Kitchen suppression and commercial cooking fire protection.
- Guest rooms, public areas, staff areas, plant rooms, parking, outdoor spaces, and other relevant zones.
- Evacuation strategy, assistance arrangements, assembly points, headcounts, and responder access.
- Staff training, drills, contractor controls, impairment management, maintenance, and records.

Applicability must be determined from actual site configuration, occupancy, building use, applicable law, and approved engineering documentation. Do not assume every listed system exists or is required.

## 3. Existing governance documents and source-of-truth boundaries

Use approved planning documents as the initial governance map, not as evidence that equipment is installed or compliant.

Relevant decisions and planning documents include:
- **0021 Security and Safety Management:** incidents, emergency plans, visitors, restricted areas, and safety coordination.
- **0026 Facilities and Energy Management:** building services and facilities infrastructure.
- **0029 IT & Communications Management:** communications and IT service dependencies.
- **0030 Transportation & Fleet Management:** vehicle access, emergency vehicle routes, and transport coordination where applicable.
- **0032 Quality Management & Standards:** inspections, findings, corrective actions, and assurance.
- **0034 Risk & Insurance Management:** risk register and treatment.
- **0038 Government Relations & Regulatory Compliance:** authority requirements, permits, inspections, and notices.
- **0044 Backup, Disaster Recovery & Business Continuity:** continuity planning and recovery governance.
- **0045 Information Security & Privacy Management:** security and personal-data governance.
- **0046 Internal Audit & Compliance Management:** independent assurance.
- **0060 Parking & Valet Management:** parking, vehicle access, and valet operations.
- **0063 Guest Complaint & Service Recovery Management:** guest complaint lifecycle.
- **0065 Guest Accessibility & Special Assistance Management:** accessibility and assistance requirements.
- **0067 Guest Check-in & Pre-Arrival Experience:** guest-facing safety information where approved.
- **0078 Guest Communication & Messaging Management:** approved guest communication channels.
- **0015 Asset and Maintenance Management:** equipment assets, work orders, and maintenance records.
- **0016 Procurement and Supplier Management:** specialist contractors, equipment, and service contracts.
- **0017 Inventory and Warehouse Management:** controlled spare parts and consumables.
- **0023 Finance and Accounting Management:** costs and financial records.
- **Pilot Property Fire, Life Safety & Emergency Systems Governance:** primary fire/life-safety governance.
- **Pilot Property Electrical Power Distribution, Backup Power & Electrical Safety Governance:** supply, backup, protected circuits, and electrical work controls.
- **Pilot Property OT Cybersecurity & Network Segmentation Governance:** BMS and operational technology security.
- **Pilot Property Air Quality, Indoor Environmental Quality & Ventilation Management Governance:** ventilation and HVAC interfaces.
- **Pilot Property Water Quality, Treatment, Storage & Distribution Management Governance:** water supply and storage interfaces.
- **Pilot Property Wastewater, Sewage, Drainage & Stormwater Management Governance:** drainage and pumping interfaces.
- **Pilot Property Transportation, Shuttle, Fleet Dispatch & Mobility Operations Governance:** transport and fleet interfaces.
- **Pilot Property Parking, Vehicle Access, Traffic & Valet Operations Governance:** parking and access routes.
- **Pilot Property Physical Security, Access Control & Surveillance Governance:** access, security response, and surveillance boundaries.
- **Pilot Property Maintenance Operations Technician Workforce & Shift Management:** staffing and shift coverage.
- **Pilot Property Preventive Maintenance Strategy & Scheduling Governance:** maintenance planning and execution boundaries.

The fire/life-safety owner remains authoritative for fire strategy, fire-system requirements, impairment decisions, evacuation procedures, and specialist acceptance. Other domains own their respective assets and records while complying with fire/life-safety constraints.

## 4. Audit method and evidence hierarchy

Use a controlled evidence-based review with the following evidence classes:

1. **Approved legal and authority evidence:** applicable permits, approvals, inspection records, notices, and statutory documents.
2. **Approved engineering evidence:** fire strategy, design calculations, cause-and-effect matrices, drawings, specifications, commissioning records, and specialist reports.
3. **Asset and maintenance evidence:** equipment register, service history, inspection reports, defects, impairment logs, and corrective work.
4. **Operational evidence:** emergency plans, staff roles, training, drill records, shift coverage, contractor arrangements, and communication procedures.
5. **Site-verification evidence:** observations and tests carried out only by authorized competent personnel under separately approved arrangements.
6. **Interview and walkthrough evidence:** role-owner interviews and controlled walkthroughs, clearly distinguished from engineering verification.

For each finding, record:
- Unique finding ID.
- System, location, and interface.
- Requirement or design basis and its authoritative source.
- Evidence reviewed and revision/date.
- What is verified, unverified, missing, or contradictory.
- Potential consequence and affected occupants/systems.
- Immediate protective action, if directed by competent authority.
- Accountable owner and required specialist.
- Corrective action, due date, and approval requirements.
- Closure evidence and independent verification where appropriate.

Absence of a document is an evidence gap; it is not automatically proof that equipment is absent. Conversely, a document alone does not prove the system is installed, functional, maintained, or suitable for current use.

## 5. Fire strategy, occupancy, and regulatory basis

Review whether the property has a current, approved, site-specific fire strategy and risk assessment that accurately reflects:
- Actual building layout, use, and occupancy.
- Property type and guest accommodation arrangement.
- Guest rooms, public areas, kitchens, plant rooms, storage, parking, and external areas.
- Building height, number of floors, escape arrangements, and compartmentation.
- Persons who may need assistance during evacuation.
- Staff coverage across operating hours and overnight periods.
- Construction, renovation, temporary works, and changes in use.
- Applicable local requirements and authority conditions.

Confirm that the responsible competent professional has identified the applicable legal and technical basis. Do not infer code applicability, occupancy classification, required system type, or compliance from generic hotel practices.

## 6. Fire detection and alarm coverage

Review the documented design and installed configuration, where present:
- Control and indicating equipment and its location.
- Detection zones, device types, and coverage drawings.
- Manual call points, audible/visual alarms, and interfaces.
- Power supply, standby batteries, and fault monitoring.
- Device identification, accessibility, and environmental suitability.
- Monitoring, alarm transmission, and responder notification arrangements.
- Maintenance, inspection, fault, false-alarm, and impairment history.
- Interfaces with lifts, doors, HVAC, smoke control, kitchen suppression, and other systems.

Check that zone plans, device schedules, cause-and-effect documentation, and as-built drawings are current and consistent. Any functional testing must be separately planned and performed by authorized specialists; this audit does not instruct staff to activate devices or panels.

## 7. Voice alarm, public address, and emergency communications

Review whether emergency messages and communication arrangements are suitable for the approved evacuation strategy:
- Voice alarm or public-address coverage where required.
- Message content, language, clarity, and intelligibility.
- Control authority and authorized message initiation.
- Backup power and fault monitoring.
- Communication with staff, security, reception, and responders.
- Alternative arrangements for hearing, visual, language, or communication needs.
- Procedures if the primary communication system fails.

Ordinary background music or general PA capability must not be assumed to be an approved emergency voice alarm. Do not test live emergency messages without a separately approved exercise plan and appropriate notification.

## 8. Fire suppression and firefighting provisions

Review the applicability, design evidence, condition, access, and maintenance records for systems present, such as:
- Portable extinguishers and fire blankets.
- Hose reels, hydrants, and fire-water storage.
- Fire pumps and associated power supplies.
- Sprinkler, water-mist, gaseous, foam, or other fixed suppression systems.
- Kitchen hood suppression and associated fuel/equipment shutdown interfaces.
- Special hazard protection for electrical, IT, generator, fuel, or chemical areas where designed.

Verify that equipment type and location match approved risk assessment and design evidence. Confirm inspection, service, obstruction, pressure/availability, and defect records through qualified providers. No discharge, activation, isolation, or impairment is authorized by this audit.

## 9. Smoke control, extraction, and pressurization interfaces

Review approved design and cause-and-effect evidence for:
- Smoke extraction and smoke ventilation.
- Stairwell and lobby pressurization.
- Smoke reservoirs, vents, and automatic openings where present.
- Fire/smoke dampers and their inspection/access arrangements.
- HVAC shutdown or designated fire modes.
- Interfaces between fire alarm, fans, dampers, doors, and controls.
- Backup power and control cabling.
- Manual controls and responder access.

Confirm that the fire strategy and specialist design define intended operation. Ordinary comfort ventilation and kitchen extract must not be confused with engineered smoke-control systems. No change to fans, dampers, controls, or HVAC sequences is permitted through this audit.

## 10. Compartmentation, fire doors, and escape route integrity

Review evidence and condition records for:
- Fire-resisting walls, floors, ceilings, and compartment boundaries.
- Fire doors, frames, seals, closers, and approved hold-open devices.
- Service penetrations, risers, ducts, and fire stopping.
- Protected stairs, lobbies, corridors, and exit routes.
- Doors on escape routes and approved release arrangements.
- Temporary openings, construction work, and unauthorized alterations.
- Storage, furniture, decorations, and equipment that may obstruct egress.

A visual observation is not a fire-resistance certification. Defects affecting compartmentation or escape routes require competent assessment and controlled remediation. Acoustic sealing, maintenance work, cabling, or other modifications must not compromise fire-rated assemblies.

## 11. Emergency lighting, exit signs, and backup supply

Review:
- Emergency lighting design and coverage.
- Exit signs, directional signs, and visibility.
- Battery or central backup supply arrangements.
- Test, inspection, fault, and duration evidence.
- Coverage of stairs, changes of level, exits, plant rooms, and relevant external routes.
- Interfaces with generator, ATS, UPS, and essential electrical distribution.

Confirm design criteria and test requirements from approved engineering and applicable local requirements. Electrical power governance owns the supply infrastructure; the fire/life-safety owner defines the protected function and required performance. Do not assume that general lighting on a generator is equivalent to compliant emergency lighting.

## 12. Electrical resilience and protected life-safety loads

Reconcile the fire/life-safety design with the electrical distribution and backup-power documentation:
- Identify each protected life-safety load and its source.
- Verify normal and alternate supply paths from approved diagrams.
- Review independence, separation, routing, protection, and survivability requirements where applicable.
- Confirm generator, ATS, UPS, battery, and fuel dependencies.
- Review monitoring, fault alarms, maintenance, and test evidence.
- Identify shared dependencies or single points of failure.
- Review planned electrical work and maintenance isolation controls.

Only the competent fire and electrical engineers may determine required power arrangements. Do not change circuit priorities, load shedding, switching sequences, protective settings, or backup configurations based on this audit.

## 13. Lifts, escalators, and vertical transportation

Review documented emergency interfaces and procedures:
- Fire alarm recall or designated lift operating modes.
- Firefighter lifts or evacuation lifts, if present and specifically designed.
- Lift power and backup dependencies.
- Emergency communication and trapped-passenger response.
- Escalator shutdown and safe-use procedures.
- Rescue responsibilities and specialist contractor contacts.
- Clear distinction between ordinary passenger lifts and any lift approved for emergency use.

Do not assume a passenger lift is suitable for evacuation or firefighting. The approved fire strategy and competent lift/fire engineers determine permitted use. No live recall, shutdown, or rescue test is authorized here.

## 14. HVAC, ventilation, and indoor environmental interfaces

Review whether HVAC and ventilation interfaces align with the approved fire strategy:
- Normal versus fire-mode operating states.
- Fan shutdown, smoke extraction, or pressurization functions.
- Fire/smoke damper locations and control.
- Outdoor-air and exhaust interactions.
- Kitchen exhaust and make-up air interfaces.
- Generator and plant-room ventilation.
- BMS monitoring and command boundaries.
- Maintenance access and evidence for fire-related components.

The Air Quality and Ventilation governance document covers ordinary indoor environmental quality; the fire/life-safety owner governs smoke-control and fire-mode requirements. No comfort setting or energy optimization may override an approved life-safety sequence.

## 15. Kitchen and commercial cooking fire interfaces

Where commercial kitchens exist, review:
- Cooking equipment hazards and documented fire risk assessment.
- Hood and duct grease-management records.
- Fixed hood suppression design and service evidence where installed.
- Fuel and electrical shutdown interfaces.
- Fire alarm and suppression cause-and-effect.
- Extinguisher and fire blanket provision where specified.
- Staff training, cleaning, and emergency response.
- Coordination between F&B, Facilities, and fire specialists.

Do not treat ordinary kitchen extraction as smoke control. No suppression discharge, fuel isolation, or operational change is authorized through this audit.

## 16. Guest, employee, and visitor evacuation strategy

Review whether the approved evacuation plan addresses:
- Total and phased evacuation, defend-in-place, or other strategy as formally approved.
- Primary and alternative escape routes.
- Guest rooms and sleeping occupants.
- Staff, contractors, visitors, and event attendees.
- Children and persons who may need assistance.
- Mobility, hearing, visual, language, and cognitive accessibility.
- Assembly points and safe routes to them.
- Headcount, missing-person escalation, and responder handover.
- Adverse weather, darkness, and external-area conditions.
- Overnight and low-staffing periods.
- Guests who are absent from their rooms or not registered in the expected way.

Do not assume one evacuation model is suitable for every property. The strategy must be site-specific and approved by competent professionals and relevant authorities.

## 17. Personal emergency assistance and accessibility

Review arrangements for people who may need assistance without creating unnecessary sensitive-data collection:
- Accessible emergency information and communication.
- Voluntary, proportionate guest assistance requests where appropriate.
- Staff roles and trained assistance teams.
- Approved refuge or evacuation-assistance arrangements, if part of the design.
- Evacuation equipment and trained users where required.
- Safe communication and handover to emergency responders.
- Privacy, retention, and access control for assistance records.

Do not assume a refuge, evacuation chair, assisted lift, or special procedure is available unless verified and approved. Do not rely on untrained staff or improvised carrying methods.

## 18. Emergency response roles, staffing, and escalation

Review assigned roles and coverage for:
- Incident commander or property emergency lead.
- Fire wardens/marshals and deputies.
- Reception and guest-accountability coordination.
- Security and access/traffic control.
- Facilities and technical response.
- Housekeeping and room-status coordination.
- F&B and event response.
- First aid and emergency-service liaison.
- Overnight and absence coverage.
- Contractor and visitor accountability.

Role descriptions must identify authority, limits, deputies, communication, training, and escalation. Functional reporting lines do not automatically confer incident-command authority. No staff member should be assigned a hazardous intervention outside their competence.

## 19. Drills, training, and emergency readiness evidence

Review:
- Training matrix by role and shift.
- New-starter and contractor induction.
- Fire alarm recognition and reporting.
- Evacuation routes and assembly arrangements.
- Assistance procedures and accessibility.
- Drill scenarios, objectives, attendance, and debriefs.
- Lessons learned, corrective actions, and closure evidence.
- Coordination with authorities or emergency services where appropriate.

Drills must be planned, risk-assessed, approved, communicated as appropriate, and designed not to create unnecessary danger or confusion. Do not conduct unannounced live-system tests or drills solely to satisfy an audit checklist.

## 20. Fire-system impairment and change management

Review the formal process for any defect, isolation, impairment, construction activity, or change affecting life-safety systems:
- Identification and risk assessment.
- Immediate notification to accountable fire/life-safety owner.
- Competent approval and permitted duration.
- Temporary compensating measures determined by competent authority.
- Required authority, insurer, occupant, or responder notifications.
- Monitoring and restrictions during impairment.
- Restoration, testing, verification, and formal handback.
- Closure of the impairment record and review of recurrence.

No system may be isolated, bypassed, disabled, or left impaired based on a maintenance ticket alone. Temporary measures do not automatically make an impaired system acceptable; the competent authority must decide.

## 21. Fire-system maintenance, inspection, and contractor governance

Review asset registers and service evidence for each installed life-safety system:
- Manufacturer, model, location, and design reference.
- Inspection and maintenance scope and frequency source.
- Contractor competence, authorization, and service scope.
- Test records, defects, false alarms, and unresolved faults.
- Spare parts and consumables availability.
- Service reports and recommendations.
- Corrective work, retesting, and return-to-service approvals.
- Document and drawing revision control.

Maintenance frequencies and test methods must derive from applicable law, approved design, manufacturer requirements, and competent specialist advice. No generic intervals are created by this audit.

## 22. Emergency access, site circulation, and external interfaces

Review:
- Fire appliance access and hardstanding where required.
- Gates, barriers, security controls, and emergency override arrangements.
- Hydrant access and visibility.
- Loading, parking, valet, and vehicle congestion.
- Assembly points and routes away from hazards.
- External stairs, balconies, terraces, gardens, and recreation areas.
- Emergency access during events and construction.
- Responder entry information and site plans.

Parking, traffic, and physical security procedures must not obstruct emergency access or delay responders. Any access-control override must be designed, approved, and tested by the responsible specialists.

## 23. Incident records, reporting, and assurance

Review how the property records:
- Fire alarms, activations, false alarms, and faults.
- Fires, smoke events, overheating, and near misses.
- Evacuations and partial evacuations.
- System impairments and service interruptions.
- Emergency-service attendance and authority notices.
- Injuries or assistance events, with privacy controls.
- Drill outcomes and corrective actions.
- Repeat defects and systemic risks.

Each record should identify verified facts, source evidence, times, responsible owner, decisions, notifications, and closure status. Avoid unsupported causal or compliance conclusions. Independent audit should verify the adequacy of evidence and corrective-action closure.

## 24. Audit finding classification and escalation

Classify findings using the existing approved risk and corrective-action governance, not an invented standalone legal severity scale.

For each finding, consider:
- Potential for loss of life or serious injury.
- Whether a required life-safety function is absent, impaired, inaccessible, or unverified.
- Number and vulnerability of people affected.
- Exposure duration and occupancy conditions.
- Dependence on a single system or common power/control path.
- Potential for rapid deterioration or inability to evacuate.
- Legal, authority, insurer, and engineering implications.
- Adequacy of temporary measures, if any, as determined by competent authority.

Any suspected immediate danger, active fire-system impairment, blocked required escape route, or other potentially critical condition must be escalated immediately to property leadership and competent fire/life-safety authorities. The audit team must not independently authorize continued occupancy or reopening.

## 25. Integrated interface and dependency review

Create an interface register covering at least:

| Interface | Audit question | Accountable technical owner |
|---|---|---|
| Fire alarm ↔ voice alarm/PA | Are approved alarm and message sequences consistent? | Fire/Life Safety |
| Fire alarm ↔ lifts | Are recall and emergency modes aligned with approved strategy? | Fire/Life Safety + Lift specialist |
| Fire alarm ↔ HVAC/smoke control | Are cause-and-effect sequences documented and verified? | Fire/Life Safety + HVAC specialist |
| Fire protection ↔ electrical supply | Are protected circuits and backup dependencies evidenced? | Electrical + Fire/Life Safety |
| Fire pumps ↔ water storage/supply | Are capacity, availability, and power dependencies verified? | Fire/Life Safety + Water/Facilities |
| Kitchen suppression ↔ fuel/electrical shutdown | Are interfaces designed and tested by competent specialists? | Fire/Life Safety + F&B/Engineering |
| Fire doors ↔ access control | Do access controls preserve approved egress and release behavior? | Fire/Life Safety + Security/OT |
| Smoke control ↔ BMS/OT | Are control boundaries, priority, and cybersecurity documented? | Fire/Life Safety + OT owner |
| Emergency lighting ↔ backup power | Is the emergency lighting supply and test evidence valid? | Electrical + Fire/Life Safety |
| Evacuation ↔ guest assistance | Are assistance roles and accessible arrangements workable? | Property Operations + Accessibility owner |
| Evacuation ↔ parking/traffic | Are responder routes and assembly areas protected? | Security + Parking/Transportation |
| Emergency response ↔ communications | Are reliable primary and fallback channels defined? | Incident lead + IT/Communications |
| System impairment ↔ operations | Are restrictions, compensating measures, and restoration controlled? | Fire/Life Safety + Property leadership |

For each interface, record design source, system owner, dependency, failure mode, evidence, unresolved question, and required approval. A listed interface is not proof that the relevant equipment exists.

## 26. Pilot-property audit execution sequence

Use the following gated sequence:

1. **Document collection:** collect approved fire strategy, drawings, risk assessments, asset lists, authority records, service reports, emergency plans, and training/drill evidence.
2. **Applicability mapping:** identify which systems and requirements apply to the actual property.
3. **Ownership confirmation:** assign accountable owners and specialist reviewers for each system and interface.
4. **Desktop consistency review:** compare drawings, cause-and-effect matrices, electrical diagrams, asset registers, and maintenance evidence.
5. **Gap and contradiction register:** record missing, obsolete, conflicting, or unverified information.
6. **Specialist site survey planning:** define any required physical inspection, measurements, functional tests, and access controls.
7. **Separate test authorization:** obtain method statements, risk assessments, permits, notifications, and approvals before any test or system interaction.
8. **Corrective-action planning:** assign actions, dependencies, responsible specialists, and evidence requirements.
9. **Readiness review:** competent owners evaluate unresolved risks and the evidence supporting safe operation.
10. **Formal acceptance:** obtain required property, engineering, authority, and insurer acceptance where applicable.

The audit must not skip from document review directly to a declaration of operational readiness.

## 27. Required audit deliverables

The audit package should produce:
- Applicability and system inventory.
- Controlled document and drawing register.
- Fire-system asset/evidence register or links to authoritative records.
- Interface and dependency matrix.
- Cause-and-effect document review log.
- Emergency power dependency map.
- Evacuation strategy and role-coverage review.
- Training and drill evidence review.
- Impairment and maintenance process review.
- Findings and corrective-action register.
- Specialist inspection/testing scope where required.
- Unresolved assumptions and decisions register.
- Readiness recommendation with explicit limitations.
- Formal sign-off record from accountable competent parties.

A readiness recommendation must distinguish between verified, conditionally verified, unverified, and not applicable items. It must identify all conditions and evidence gaps.

## 28. Decisions intentionally left open

The audit must establish from actual site evidence:
- Applicable jurisdiction, authority, codes, and approved fire strategy.
- Building occupancy, use, height, layout, and evacuation approach.
- Which fire detection, suppression, smoke-control, and communication systems exist and are required.
- Required system coverage, ratings, capacities, and performance criteria.
- Fire-water source, storage, pumps, and supply adequacy.
- Electrical protection, independence, and backup requirements for life-safety loads.
- Lift emergency functions and permitted use.
- Fire door and compartmentation ratings and condition.
- Emergency lighting design and test criteria.
- Staff coverage, assistance arrangements, and drill programme.
- Contractor qualifications and authority inspection requirements.
- Any required third-party testing, certification, or remediation.

No local legal requirement, system design, certification, authority acceptance, or property readiness status is assumed.

## 29. Privacy, security, and information handling

Apply data minimization and role-based access:
- Limit personal details in evacuation assistance and incident records to what is necessary.
- Protect guest, employee, and visitor information.
- Restrict fire strategy, system drawings, panel locations, access arrangements, and security-sensitive details.
- Do not introduce facial recognition, biometric identity checks, or continuous location tracking as part of this audit.
- Do not record guest conversations or introduce audio/video surveillance through emergency communications.
- Preserve audit trails and retention controls for sensitive documents.
- Share emergency information with responders only through approved procedures and lawful authority.

## 30. Explicit exclusions and authorization limits

This approval authorizes the audit framework and planning document only. It does not authorize:
- Software implementation, code changes, database schema, or migrations.
- Supabase production integration or changes to production resources.
- Physical site inspection or access by an audit team.
- Fire alarm activation, detector testing, sounder testing, or live PA messages.
- Sprinkler, suppression, hydrant, hose reel, or fire pump operation/testing.
- Smoke extraction, damper, pressurization, or HVAC fire-mode testing.
- Generator, ATS, UPS, emergency lighting, or protected-circuit testing.
- Lift recall, shutdown, evacuation, or rescue testing.
- Fire door alteration, compartmentation works, or penetration sealing.
- Isolation, bypass, impairment, or modification of any life-safety system.
- Drills, evacuation exercises, or changes to evacuation procedures at the property.
- Certification, authority acceptance, or declaration that the property is safe or compliant.
- Production deployment, launch, or operational activation.

Any physical inspection, test, drill, modification, or acceptance activity requires a separate site-specific plan, competent specialists, risk assessment, permits, notifications, relevant authority approvals, and explicit authorization.

## 31. Audit conclusion standard

The audit may conclude only on the adequacy and completeness of the evidence reviewed and the status of identified gaps. It must not state that the property is safe, compliant, certified, or ready for occupancy unless that conclusion is made by the legally and technically competent authorities through the required formal process.

A finding may be closed only when the required corrective evidence has been reviewed and accepted by the accountable owner and any required independent specialist. Administrative closure alone is not proof of restored life-safety performance.
