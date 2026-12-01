# Pilot Property Fire, Life Safety & Emergency Systems Governance

**Status:** Approved product and operational design decision  
**Scope:** Pilot-property fire protection, life-safety systems, emergency readiness and assurance governance  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet and mobile  
**Implementation status:** Planning only; no live system connection, safety-system operation, field work, or production change is authorized

## 1. Purpose

Define how the hotel operating company inventories, governs, maintains, tests, monitors and coordinates fire protection and life-safety systems at a pilot property. The objective is to protect guests, employees, contractors and visitors; maintain safe means of escape; ensure equipment is maintained by competent parties; and coordinate emergency response with clear accountability and evidence.

The platform is an administrative and coordination layer. It is not a fire alarm control panel, fire suppression controller, emergency voice/alarm system, smoke-control controller, elevator safety controller, emergency lighting controller, or substitute for approved emergency procedures, qualified specialists, or authority requirements.

## 2. Scope and system families

The property survey must identify which systems exist, their actual design, coverage, condition, interfaces, ownership and applicable approval evidence. Do not assume that every property has every system.

Potential system families include:

- Fire detection and alarm panels, detectors, manual call points, sounders, beacons and annunciators.
- Automatic and manual fire suppression systems, including sprinklers, standpipes, hydrants, hose reels, extinguishers and special suppression systems where installed.
- Fire pumps, water supplies, tanks, valves and associated monitoring.
- Smoke detection, smoke extraction, pressurization, dampers and other engineered smoke-control systems.
- Emergency lighting, illuminated exit signs and emergency power arrangements.
- Emergency voice communication, public-address or evacuation announcement systems where designed for that purpose.
- Fire doors, fire-rated compartmentation, shutters and associated release/hold-open devices.
- Emergency exits, escape routes, assembly points and evacuation signage.
- Emergency power, generator and transfer arrangements where required for life-safety functions.
- Refuge areas, evacuation assistance equipment and accessible alarm/communication provisions where present.
- Emergency communication, responder access, fire service connections and designated control/command locations.

Ordinary BMS and smart-facilities systems remain separate. A monitoring interface does not make the hotel platform an approved life-safety controller.

## 3. Governing safety principles

1. **Life safety is paramount:** guest experience, energy optimization and operational convenience must never override life-safety requirements.
2. **Independent safety function:** life-safety systems retain their designed independence, local operation, safety logic and approved control paths.
3. **No platform control:** the hotel application must not issue commands that activate, silence, reset, isolate, bypass, disable, or alter life-safety equipment.
4. **Qualified responsibility:** design, inspection, testing, certification, repair and commissioning are performed or validated by appropriately competent and authorized specialists.
5. **Evidence-based status:** the platform must not label a system compliant, certified, healthy or available without current, appropriate evidence.
6. **Immediate local response:** staff follow the property's approved emergency plan and local panel instructions; they do not wait for an application notification.
7. **No unsafe assumptions:** system design, evacuation strategy, occupancy limits, inspection frequency and statutory obligations must be confirmed for the actual property and jurisdiction.
8. **Traceability:** defects, impairments, tests, corrective actions, approvals and return-to-service evidence are recorded.
9. **Accessibility and inclusion:** emergency arrangements account for guests and staff who may need assistance, without exposing unnecessary sensitive information.
10. **Continuity:** outages of the hotel platform must not impair independent life-safety equipment or emergency procedures.

## 4. Property fire and life-safety register

Maintain a property-specific register referencing canonical assets in Asset & Maintenance Management (0015). It should include, where relevant:

- Property, building, floor, zone, room/area and protected compartment.
- System family, subsystem, equipment and unique asset identifier.
- Manufacturer, model, serial number, installation date and approved design reference where available.
- System purpose, coverage area, protected hazard/zone and operational dependencies.
- Responsible system owner, competent service provider and emergency contact.
- Criticality, impairment impact and affected population/area.
- Applicable drawings, cause-and-effect documentation, manuals and operating instructions.
- Commissioning, inspection, test, maintenance and certification records.
- Expiry or review dates for relevant certificates, service records and components.
- Interface points and approved monitoring scope, if any.
- Known limitations, defects, impairments, temporary measures and residual risks.
- Current lifecycle state: proposed, installed, commissioned, operational, impaired, isolated under approved procedure, under maintenance, decommissioned or unknown.

A record must distinguish physical equipment, a protected zone, a control panel, a detector, an alarm point, a suppression component, a document and an integration representation. Do not create duplicate asset or maintenance ledgers.

## 5. Fire detection and alarm systems

Where installed, the register and maintenance workflow may cover control panels, loop/zone architecture, detectors, manual call points, sounders, beacons, annunciators, interfaces and monitored faults.

Governance requirements:

- Preserve the approved design, coverage, cause-and-effect logic and panel operating instructions.
- Record panel/system identity, protected areas, zones, device inventory and service-provider ownership.
- Track fault, disablement, isolation, test and alarm events from authoritative records where available.
- Distinguish an actual fire alarm, supervisory condition, fault, test, isolation and communication failure according to the system's own terminology.
- Ensure staff know the property's approved alarm response and escalation process.
- Treat any suspected fire or life-threatening alarm according to the emergency plan; the platform must not delay evacuation or response.
- Any alarm verification, reset, silence, isolation or re-enable operation remains at the approved local panel and under the authorized procedure, never through the hotel application.
- Record cause, affected area, start time, authorizing person, compensating measures, specialist involvement and return-to-service verification for approved impairments.

The application may display a read-only event or system-status feed only after technical, safety and security approval. A missing or stale feed must be visibly identified as unavailable, not interpreted as “no alarm”.

## 6. Fire suppression and firefighting equipment

Where present, govern the inventory and service lifecycle of sprinklers, valves, risers, hydrants, hose reels, extinguishers, fire pumps, water supplies and special suppression installations.

Track, as applicable:

- Equipment identity, location, type, rating and protected area.
- Inspection and service evidence, due dates and defects.
- Access, signage, obstruction and physical condition observations.
- Water supply, pump and valve inspection references.
- Tamper/seal status where applicable and verified by authorized personnel.
- Discharge, activation, accidental release, damage or impairment events.
- Refill, replacement, repair and return-to-service evidence.
- Specialist provider and emergency escalation contacts.

The platform must not operate valves, pumps, suppression releases, extinguishers or other firefighting equipment. It must not infer system readiness from the mere presence of an asset record or a recent service entry.

## 7. Smoke control, compartmentation and fire doors

Where designed, smoke management may include smoke extraction, stair/lobby pressurization, dampers, controls and associated power supplies. Fire compartmentation may include fire doors, rated walls/floors, shutters, seals and penetration protection.

Governance requirements:

- Maintain approved drawings, system boundaries, cause-and-effect references and specialist test evidence.
- Record inspections and defects affecting doors, closers, latches, seals, dampers, actuators or compartment boundaries.
- Ensure fire doors and escape routes are not obstructed or improperly wedged open.
- Route building fabric and equipment defects to Maintenance (0015), Facilities (0026), Housekeeping (0019) or Safety (0021) according to source ownership.
- Do not modify, prop open, disable or override fire doors, dampers, smoke-control equipment or compartmentation without approved specialist procedure.
- Do not treat ordinary HVAC automation or BMS scheduling as a substitute for engineered smoke-control logic.

No platform command or general automation rule may override or disable fire/smoke safety functions.

## 8. Emergency lighting, exit signs and means of escape

Maintain an accurate register and inspection workflow for emergency luminaires, illuminated exit signs, escape-route lighting, emergency power supplies and related equipment where installed.

The property survey and specialist review should verify:

- Actual escape routes, exits, travel paths and protected stairways.
- Exit signage visibility, direction and placement.
- Emergency lighting coverage and functional test evidence.
- Battery/backup arrangements and relevant test records.
- Obstructions, locked or restricted exits, damaged doors and route hazards.
- Accessible evacuation arrangements and any designated refuge provisions.
- Assembly points and route maps used in the approved emergency plan.

The application must not control, dim, switch off, reprogram or otherwise interfere with emergency lighting or exit signage. Emergency exits and egress hardware must not be locked or restricted by application logic. Life-safety lighting remains independent of guest-room lighting and smart-lighting controls.

## 9. Emergency communications and evacuation coordination

Where installed and approved, register emergency voice communication, evacuation announcements, public-address interfaces used for emergency purposes, call points and designated emergency communication equipment.

The platform may support administrative readiness information such as:

- Approved emergency contact directories and escalation ownership.
- Current evacuation plan versions and controlled distribution.
- Staff training and drill records.
- Assembly point and responder access information.
- Role assignments for wardens, floor coordinators and assistance teams.
- Post-incident accountability and follow-up records.

The application must not originate, suppress, replace, delay or modify emergency evacuation announcements. Actual emergency instructions are delivered through the approved on-site systems and trained personnel under the property emergency plan.

## 10. Emergency power and safety-related dependencies

Identify power sources and dependencies required for life-safety functions, including emergency generator, batteries, UPS, transfer arrangements, protected circuits and equipment rooms where relevant.

- Record the approved design references and equipment dependencies.
- Coordinate service and test evidence with qualified electrical and fire-system specialists.
- Track defects, failed tests, fuel or battery concerns, and corrective actions.
- Document operational impact and compensating measures for any approved impairment.
- Coordinate with Maintenance (0015), Facilities & Energy (0026), and continuity governance (0044).

The platform must not start/stop generators, switch transfer equipment, operate breakers, isolate emergency circuits or change power priorities. No ordinary energy-optimization policy may compromise power required by life-safety systems.

## 11. Inspection, testing, maintenance and specialist assurance

Create a controlled schedule and evidence record based on the actual system design, manufacturer requirements, competent-person advice, applicable authority requirements and approved property procedures. Do not invent universal inspection intervals or claim legal compliance.

The workflow should support:

- Asset-specific inspection and test plans.
- Responsible competent person or approved specialist organization.
- Planned dates, scope, method, prerequisites and affected areas.
- Notifications and operational coordination.
- Test outcome: passed, failed, partial, deferred, not tested, inaccessible or not applicable.
- Defects, impairments, corrective actions and retest requirements.
- Evidence attachments and document version.
- Approval and verification by the designated accountable role.
- Next due date sourced from the approved plan or specialist evidence.
- Overdue and missing-evidence escalation.

A completed checklist does not equal a statutory certificate or specialist approval. The platform must preserve the distinction between internal observation, maintenance completion, specialist test, independent verification and authority acceptance.

## 12. Impairments, isolations and temporary compensating measures

Any impairment or approved isolation of a fire/life-safety function is a high-risk operational event. The platform may coordinate the record and approvals, but it does not execute or authorize a physical isolation by itself.

An impairment record should include:

- Affected system, equipment, zone, building and population at risk.
- Reason, discovery time, known condition and technical evidence.
- Risk assessment by the competent system owner and Safety function.
- Person authorized under the property's procedure.
- Start time, expected duration and review/expiry time.
- Approved compensating measures, such as enhanced patrols or temporary restrictions, where directed by qualified authorities.
- Guest, staff, contractor and responder communication requirements.
- Specialist/vendor involvement and repair plan.
- Escalation if duration or risk changes.
- Reinstatement, testing, verification and formal closure evidence.

No universal compensating measure is prescribed here. Measures must be property-specific, approved by competent and accountable personnel, and consistent with the emergency plan and applicable authority direction. The application must not silently extend an impairment or automatically declare a system restored.

## 13. Emergency plans, evacuation and staff readiness

Maintain controlled versions of property emergency plans, evacuation maps, emergency contacts, role assignments, assembly points and relevant responder instructions.

Plans should address, as applicable:

- Fire discovery, alarm response and emergency call procedure.
- Evacuation routes, exit use and assembly locations.
- Guest rooms, public areas, restaurants, event spaces, back-of-house and external areas.
- Guests or staff requiring assistance, with privacy-preserving arrangements.
- Children, groups, events and visitors.
- Night shifts, low staffing, contractors and temporary employees.
- Persons with mobility, sensory or communication support needs.
- Accountability/headcount process and unresolved persons.
- Fire service/responder access, site information and handover.
- Re-entry authorization and all-clear authority.
- Alternative arrangements during construction, renovation or system impairment.

The emergency plan and its command authority must be established by qualified property leadership and relevant specialists. A platform checklist or notification cannot substitute for training, competent emergency leadership, or real-time judgment.

## 14. Drills, training and competency

Track role-based training, induction, refreshers, specialist qualifications and drill participation. The property determines frequency and format based on applicable requirements and risk assessment; no universal interval is asserted.

Records may include:

- Employee/role and training subject.
- Trainer/provider and qualification evidence where relevant.
- Date, version of material and assessment result.
- Drill scenario, participating areas and shift coverage.
- Observations, evacuation timing evidence where valid, accountability gaps and accessibility issues.
- Corrective actions, owners and verification.
- Missed training, overdue competency and follow-up.

Drills must be planned and communicated safely. Do not trigger actual alarm or suppression equipment for a drill unless the approved test procedure, system owner and relevant stakeholders authorize it. Training records are not a substitute for verified system readiness.

## 15. Incident management and post-event review

Coordinate life-safety incidents with Security & Safety Management (0021), Guest Relations (0020), Reservations/Front Office (0022), Maintenance (0015), Facilities (0026), HR (0005/0006) and relevant authorities or responders.

Incident records may include:

- Event reference, time, location and reported facts.
- Alarm/system events and source evidence.
- Emergency response roles and key decisions.
- Evacuation/accountability status and unresolved issues.
- Responder attendance and handover details.
- Guest/staff support and communication, with data minimization.
- Injuries or sensitive personal information handled under restricted procedures and applicable policy.
- Property/equipment damage and service disruption.
- Impairment, corrective action and recovery dependencies.
- Evidence preservation, review, root-cause analysis and lessons learned.

The platform must not diagnose the cause of a fire, determine legal liability, or replace authority investigation. Emergency response must never be delayed to complete application records.

## 16. Guest, staff and contractor safety information

Guest-facing information may provide approved emergency instructions, exit guidance and accessible formats relevant to the property and location. Content must be property-specific, reviewed and version-controlled.

- Keep evacuation instructions available without requiring guest registration or application installation.
- Use the responsive browser-based guest web surface where a digital display is appropriate, but preserve physical signs and independent emergency systems.
- Do not assume a guest has a smartphone, network access, language proficiency, or ability to use a digital interface during an emergency.
- Do not expose room occupancy lists, individual assistance needs, or sensitive guest data to broadly accessible dashboards.
- Share only the minimum necessary information with authorized responders and staff under approved procedures.
- Provide translated and accessible material where required and verified.

Digital guidance supplements, never replaces, physical signage, alarms, trained staff and approved emergency instructions.

## 17. System interfaces and cybersecurity boundaries

Any future read-only status integration with BMS, fire panels or other safety systems requires manufacturer-supported capability, qualified specialist review, explicit safety/security approval and a documented data-flow design.

- Monitoring interfaces must be isolated from safety-critical control paths.
- No application write access, command channel, reset, silence, bypass, disable, isolation or configuration capability is permitted.
- No direct public-internet exposure of panels or controllers.
- OT/IT segmentation and access governance follow the approved OT cybersecurity decision.
- Integration loss must not affect local panel operation or alarm transmission.
- Stale or missing data must be displayed as unavailable/unknown, never as a normal state.
- The source panel and approved local procedure remain authoritative.
- All interface scope, points, owners, credentials and security evidence must be reviewed before any connection.

No live connection, monitoring feed, vendor or protocol is selected or authorized by this document.

## 18. Roles, permissions and separation of duties

- **Property management:** accountable for property readiness, resourcing, emergency governance and escalation within delegated authority.
- **Safety function:** coordinates emergency plans, risk reviews, drills, incident governance and impairment oversight.
- **Facilities/Engineering:** owns system technical records, specialist coordination, asset condition and safe operating dependencies.
- **Maintenance:** coordinates approved work orders and physical defect rectification within competence; does not independently certify specialist systems.
- **Security:** supports access control, patrols, incident reporting and emergency coordination.
- **Front Office/Guest Relations:** supports guest communication, evacuation assistance coordination and service recovery under the emergency plan.
- **HR/Training:** maintains training and competency records.
- **IT/Security:** protects approved information and integration boundaries; does not operate life-safety panels.
- **Qualified service provider/specialist:** performs work and tests within verified competence and approved scope.
- **Platform Super Admin:** platform administration only; no implied authority over physical safety systems.
- **Internal Audit/Compliance:** independently reviews governance, evidence, exceptions and corrective action.

Permissions for viewing records, scheduling inspections, recording observations, approving impairment plans, confirming specialist evidence and closing corrective actions must be separate and property-scoped. The application cannot grant a person legal or technical competence.

## 19. Reporting and readiness indicators

Dashboards may report evidence-based operational indicators, such as:

- Registered systems and assets by building/zone.
- Unknown or unverified system coverage.
- Inspections/tests due, overdue, deferred and completed.
- Open defects by severity and affected area.
- Active impairments and their review/expiry status.
- Corrective actions awaiting specialist verification.
- Missing, expired or incomplete evidence.
- Training and drill coverage by role/shift.
- Repeated defects and unresolved high-risk issues.
- System feed availability and telemetry freshness, if an approved read-only feed exists.

Indicators must clearly distinguish missing data from a failed test, and administrative completion from specialist certification. Do not create a single “compliant” score that hides unresolved critical defects or missing evidence.

## 20. Dependencies and ownership boundaries

This capability coordinates with, but does not replace:

- **0015 Asset & Maintenance Management:** canonical assets, maintenance plans and work orders.
- **0019 Housekeeping & Room Readiness:** room access, readiness and housekeeping coordination.
- **0020 Guest Relations & CRM:** guest identity and guest-facing service coordination.
- **0021 Security & Safety Management:** incident, emergency, visitor and safety governance.
- **0022 Reservations & Front Office:** room occupancy, reservation protection and guest movement coordination.
- **0026 Facilities & Energy Management:** buildings, utilities, plant and facilities performance.
- **0029 IT & Communications Management:** networks, endpoints and IT support.
- **0041 Integrations & API Management:** approved integration contracts and service identities.
- **0044 Backup, Disaster Recovery & Business Continuity:** continuity and recovery governance.
- **0045 Information Security & Privacy Management:** security, privacy, risk and incident controls.
- **BMS and Smart Facilities Governance:** ordinary building monitoring and automation boundaries.
- **OT Cybersecurity Governance:** OT segmentation, privileged access, vendor access and cyber response.

The authoritative owner of each asset, work order, guest record, reservation, incident, training record and financial entry remains its existing source module.

## 21. Pilot readiness gates

Before the property can claim operational readiness for this domain:

1. Complete a physical survey of buildings, protected areas, exits and installed systems.
2. Obtain and review available approved drawings, design documents, cause-and-effect records and manuals.
3. Identify competent system owners, service providers and emergency contacts.
4. Verify system inventory, coverage, condition, support status and known limitations.
5. Confirm inspection, testing and maintenance obligations with qualified specialists and relevant authorities.
6. Review emergency plans, evacuation routes, assembly points and assistance arrangements.
7. Verify staff roles, training, drills and shift coverage.
8. Establish impairment approval, compensating measures, escalation and reinstatement procedures.
9. Resolve or formally manage critical defects and missing evidence before making readiness claims.
10. Validate that ordinary BMS/IT integrations cannot control or disable life-safety functions.
11. Complete a documented readiness review and property management acceptance, subject to specialist and authority requirements.

Passing this planning gate does not establish legal compliance, certification, or permission to operate, modify, connect or test a live safety system.

## 22. Explicit exclusions and authorization boundary

This decision does not:

- Select or procure fire alarm, suppression, smoke-control, emergency lighting, evacuation communication or other life-safety equipment.
- Assert that any specific system exists or is compliant at the pilot property.
- Define jurisdiction-specific legal requirements, inspection intervals, evacuation design, occupancy limits or certification.
- Authorize design, installation, commissioning, inspection, testing, repair, isolation, reset, silence, bypass or operation of physical life-safety equipment.
- Authorize platform commands to fire panels, suppression systems, smoke-control systems, emergency lighting, emergency power, fire doors or exit systems.
- Authorize a live BMS/fire-system integration or read-only monitoring connection.
- Authorize field surveys, procurement, construction, contractor appointment or property access by itself.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

All physical work and specialist activities require their own scope, competent personnel, approved method, safety review, applicable permissions and explicit authorization.

## 23. Decision summary

The pilot property must govern fire protection and life-safety through a verified system register, competent specialist maintenance and testing, controlled emergency plans, documented staff readiness, strict impairment management, evidence-based assurance, and clear incident coordination.

Life-safety systems remain independent and authoritative. The hotel platform may coordinate records and approved administrative workflows only. It must never control, disable, reset, silence, bypass or replace the approved on-site safety systems and emergency procedures.