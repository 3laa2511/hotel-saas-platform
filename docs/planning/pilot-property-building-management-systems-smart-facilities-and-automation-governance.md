# Pilot Property Building Management Systems (BMS), Smart Facilities & Automation Governance

**Status:** Approved product and operational design decision  
**Decision scope:** Pilot-property planning and portfolio-ready governance  
**Implementation status:** Not implemented; this document does not authorize integration or control of live building systems  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet, and mobile

## 1. Purpose

Define how the hotel operating company may catalogue, monitor, govern, and—only where separately approved—integrate building management systems (BMS), smart facilities, and building automation at the pilot property. The design must improve operational visibility and reliability without weakening physical safety, guest privacy, local operator control, or the security boundary between operational technology (OT) and business IT.

The platform is an operational coordination and visibility layer. It is not a replacement for a BMS, building controller, fire alarm panel, elevator controller, generator controller, or other certified/specialist control equipment.

## 2. Scope and principles

The capability may cover, where present and verified at the property:

- BMS installations and supervisory control systems.
- HVAC plant, zones, room-level equipment and environmental controls.
- Lighting systems and lighting-control panels.
- Pumps, tanks, water systems and associated monitoring.
- Elevators/lifts and their operational status interfaces.
- Generators, automatic transfer equipment and backup-power monitoring.
- Electrical distribution and utility meters where approved for monitoring.
- Environmental and condition sensors, gateways, controllers and field devices.
- Device health, alarms, telemetry freshness, maintenance coordination and controlled change records.

The design is vendor-neutral. No specific equipment, protocol, vendor, integration provider, or connected capability is assumed. The property survey and technical evidence determine what exists.

Core principles:

1. **Safety before convenience:** life-safety and emergency-egress functions remain independent of ordinary business automation.
2. **Read-only by default:** initial integration, if later approved, is limited to approved monitoring and telemetry.
3. **Control is a separate privilege:** the ability to request a command is not implied by the ability to view a device or alarm.
4. **Local control remains authoritative:** authorized local operators retain the ability to operate equipment through its designed local controls.
5. **No false state claims:** a command request, controller acceptance, execution, and independently confirmed resulting state are distinct events.
6. **Capability-based configuration:** unavailable, unsupported, unverified, or disconnected features must not appear as operationally available.
7. **Human accountability:** consequential actions, alarm acknowledgement, overrides, and configuration changes are attributable and auditable.

## 3. Building and device inventory model

Maintain a structured, versioned inventory that can represent the actual property hierarchy without assuming a particular building layout:

- Operating company and property.
- Site, building, block, floor, and functional zone.
- System or subsystem (for example HVAC, lighting, water, power, or lift monitoring).
- Equipment/asset and controller or panel.
- Gateway, network endpoint, field device, sensor, and monitored/control point where applicable.

Each record should support, as relevant:

- Stable identifier and human-readable name.
- Physical location and parent relationship.
- System category, manufacturer, model, serial/reference, and installed version when known.
- Asset owner and operational owner.
- Criticality and operational impact classification.
- Supported capabilities: monitoring, alarm, command, schedule, or none.
- Connection/integration status and last verified date.
- Related asset, maintenance plan, work order, drawings, manuals, warranty and commissioning evidence.
- Lifecycle state: proposed, surveyed, installed, commissioned, active, isolated, under maintenance, retired, or unknown.
- Source and confidence of each material inventory assertion.

The inventory must distinguish a physical asset from a controller, gateway, sensor, point, software representation, and integration connection. Avoid duplicate asset identities and duplicate maintenance or financial ledgers. Asset Management (0015) remains the authoritative asset register; this capability references it and maintains only integration-specific metadata.

## 4. Monitoring, telemetry and alarms

Where approved interfaces exist, the platform may receive a defined subset of telemetry and alarm events. Every point must have a documented meaning, unit, source, expected update behavior, and responsible owner.

Monitoring controls should include:

- Timestamp of source observation and platform receipt, with timezone handling.
- Data quality and freshness indicators.
- Explicit states for unavailable, stale, invalid, out-of-range, disconnected, and unknown data.
- Device/gateway heartbeat and connection health where supported.
- Alarm severity, source, occurrence time, acknowledgement, assignment, escalation, resolution, and closure.
- Suppression/maintenance-window records with owner, reason, start/end and audit.
- Duplicate-event correlation and safe retry handling.
- Clock synchronization and time-source health where relevant.
- Sensor calibration or verification evidence where required by the equipment or operating procedure.

A stale or missing reading must never be displayed as a current normal reading. Alarm acknowledgement means only that a person has acknowledged the notification; it does not mean the physical condition has been corrected. Alarm closure requires the defined operational verification.

## 5. System-specific coverage

### 5.1 HVAC and environmental comfort

Support inventory and, where approved, monitoring of plant, air-handling equipment, pumps, zones, thermostats, temperature/humidity sensors, and related equipment. Coordinate with Guest In-Room Climate & Environmental Comfort (0101) and Facilities & Energy Management (0026).

Guest-facing room controls and preferences remain governed by 0101. A BMS integration must not silently override a guest's permitted setting or misrepresent a room's comfort state. Any energy-saving or occupancy-related policy must be documented, bounded, and subject to local safety and comfort requirements. No occupancy surveillance or sensitive guest inference is authorized.

### 5.2 Lighting

Support inventory and monitoring of lighting circuits, control panels, zones, scenes and emergency lighting references where appropriate. Guest room lighting and window-control experience remains governed by 0102.

Ordinary smart-lighting commands must not disable, interfere with, or substitute for independently designed emergency lighting, exit signage, or other life-safety provisions.

### 5.3 Pumps and water systems

Support approved monitoring of pump availability, operating state, tank levels, pressure/flow points and leak-related signals where those points are present and technically validated. Coordinate with Facilities (0026), Maintenance (0015), and Energy/Water monitoring.

The platform must not issue unapproved pump start/stop, valve, dosing, or water-treatment commands. Leak alerts are indications requiring verification, not proof of cause or extent.

### 5.4 Elevators and lifts

Where a supported interface exists, monitoring may include service/availability state, fault notifications, maintenance status, and vendor service references. The platform is not an elevator dispatch or safety controller.

No command may bypass elevator safety circuits, doors, interlocks, inspection requirements, rescue procedures, or authorized technician controls. Entrapment and other safety events follow the property's approved emergency procedure and qualified service-provider escalation.

### 5.5 Generators and backup power

Where present and approved, monitor generator availability, alarms, runtime, fuel-related telemetry, transfer-system status and maintenance references. Coordinate with Maintenance (0015), Facilities (0026), and IT continuity (0044).

No remote start, stop, transfer, load-shed, breaker, or fuel-system command is enabled by this design. Such capabilities require a separately assessed use case, manufacturer-supported interface, qualified engineering approval, safe operating procedure, and explicit authorization.

### 5.6 Sensors and other smart devices

Sensors may report environmental or equipment conditions only for documented operational purposes. Each sensor requires an owner, purpose, location, data classification, retention rule, calibration/verification expectation, and failure behavior.

Cameras, microphones, facial recognition, guest behavior profiling, and continuous personal tracking are outside scope. Do not repurpose a building sensor to infer an individual guest's identity, health, or behavior.

## 6. Monitoring versus command and control

The system must represent these as separate capability and event types:

1. **Observation:** a value or status received from a source.
2. **Alarm/event:** a condition reported by a source or derived by an approved rule.
3. **Command proposal:** an authorized user requests an action, if that command use case has separately been enabled.
4. **Authorization:** the platform verifies role, property scope, equipment capability, policy, approval and operating conditions.
5. **Dispatch:** the approved command is sent through a controlled integration boundary.
6. **Source acknowledgement:** the controller reports receipt or acceptance, if supported.
7. **Execution evidence:** the source reports execution, if supported.
8. **State confirmation:** a subsequent observation confirms the resulting state.
9. **Reconciliation:** discrepancies, timeouts, duplicate requests or uncertain outcomes are investigated.

The user interface must not label a command “successful” merely because it was submitted or accepted. If execution or state cannot be confirmed, display that uncertainty explicitly and route it for review. Use idempotency/correlation identifiers and bounded retries; never blindly repeat a potentially consequential physical command after an uncertain response.

**Default pilot posture:** read-only telemetry and alarm visibility only, subject to a later approved integration plan. No live control commands are authorized by this decision.

## 7. Modes, local override and emergency operation

Where a connected system exposes modes, represent the source-reported mode without assuming every system supports the same modes. Possible examples include local/manual, automatic, scheduled, maintenance, isolated, and emergency; exact semantics must be validated per vendor and system.

- Local controls and manufacturer-defined safety behavior remain authoritative.
- A local override must be visible when reported and must not be silently cleared by the platform.
- Any later-approved remote mode change requires a documented use case, equipment-specific risk assessment, permitted roles, approval requirements, confirmation behavior, and rollback/fallback procedure.
- Emergency operation follows property emergency plans and qualified operator instructions, not a generic platform-wide “emergency” switch.
- Do not create a single global action that shuts down or changes multiple critical systems.
- No platform command may disable fire detection, alarms, sprinklers, smoke control, emergency lighting, emergency power, emergency communications, fire doors, elevator safety functions, or means of egress.
- No remote isolation of critical services is authorized without a specific engineered safe process and explicit separate approval.

## 8. OT/IT cybersecurity and integration boundary

Building controllers and OT networks have different availability and safety requirements from ordinary business IT. Any future integration must be designed and reviewed with qualified OT engineering and information-security personnel.

Minimum design expectations:

- Do not expose controllers, panels, or OT endpoints directly to the public internet.
- Prefer a segmented OT network and a controlled integration zone/DMZ or gateway boundary.
- Permit only documented, necessary network flows between named endpoints and services.
- Use supported secure protocols and authenticated connections; protocol suitability must be reviewed per device and vendor.
- Apply least privilege, separate service identities, scoped credentials, and managed secret storage.
- Never place controller passwords, API secrets, keys, or recovery codes in application source, logs, user-visible records, or ordinary configuration exports.
- Separate read-only service identities from any future command-capable identities.
- Restrict administrative access to approved personnel and managed devices, with MFA where supported.
- Vendor remote access is disabled by default; any exception must be time-limited, approved, supervised, logged, and revoked after the support window.
- Record integration endpoints, data flows, ownership, permitted ports/protocols, dependencies, and security review evidence.
- Assess patching, vulnerability handling, backup, restore, and maintenance windows against equipment safety and availability requirements.
- Log security-relevant access, configuration changes, command attempts, approvals, integration failures and vendor sessions.
- Do not allow an application outage or compromised business account to become an unrestricted path into OT.

No specific protocol, vendor, cloud connection, network design, or remote-access product is selected by this decision.

## 9. Roles, permissions and separation of duties

Access is property-scoped and server-authorized. A central role does not automatically grant a person permission to execute local engineering actions.

Expected responsibilities:

- **Facilities/Engineering:** system ownership, technical classification, operating limits, point validation, engineering approval and safe procedures.
- **Maintenance:** defect handling, work orders, planned maintenance, service records and field verification.
- **IT/Security:** network boundary, identity, integration security, logging, vulnerability coordination and incident response.
- **Safety/Security function:** life-safety boundary, emergency procedures, hazard escalation and review of safety-impacting changes.
- **Property management:** operational prioritization, staffing, service continuity and approval within delegated authority.
- **Platform Super Admin:** platform configuration and technical support only; no implied authority to operate physical equipment.
- **External vendor/contractor:** narrowly scoped, time-limited access only when approved and supervised.

Viewing telemetry, acknowledging an alarm, changing an integration configuration, approving a command, and executing an action are distinct permissions. Self-approval is prohibited by default for consequential changes. All access grants and exceptions must be auditable and periodically reviewed.

## 10. Configuration, change and lifecycle management

Changes to devices, controllers, points, schedules, integration mappings, alarm rules, network paths, firmware, or operating parameters require a controlled change record containing:

- Reason, scope, affected assets/zones and risk assessment.
- Requester, technical owner, reviewer and required approver.
- Planned window, guest/operational impact and communications.
- Pre-change state and verified backup/configuration export where supported.
- Test plan, acceptance criteria and rollback/fallback plan.
- Execution evidence, observed results and post-change verification.
- Updated drawings, point lists, manuals, asset references and configuration version.
- Closure and lessons learned.

Emergency changes must be documented retrospectively within the approved governance process and reviewed. Do not automatically apply vendor updates or configuration changes to live OT systems.

## 11. Commissioning, acceptance and handover

Before any system is represented as operationally integrated, the property must have evidence appropriate to that system, including where applicable:

- Physical inventory and asset/point mapping.
- Approved drawings, network/data-flow diagrams and interface documentation.
- Manufacturer manuals, warranties, certificates and service contacts.
- Commissioning and functional-test records from qualified parties.
- Confirmed point names, units, ranges, alarm meanings and timestamps.
- Security assessment and approved connectivity rules.
- Defined owner, support route, maintenance plan and escalation contacts.
- Backup/configuration recovery approach and tested rollback where feasible.
- Known limitations, unsupported points and outstanding defects.
- Formal handover and acceptance by the designated property owner.

A system with incomplete or unverified evidence must be marked accordingly and must not be treated as fully commissioned or safe merely because data is visible.

## 12. Outages, degraded operation and incident response

The building must remain operable through its designed local controls and approved manual procedures if the platform, network, gateway, cloud service, or integration is unavailable.

- Loss of platform connectivity must not stop a local controller's safe autonomous operation.
- The platform must distinguish integration outage from equipment failure.
- Stale telemetry must be visibly stale; alarm delivery failures must be detectable.
- Provide a documented manual contact/escalation route for critical alarms.
- Reconcile missed events and operational records after recovery where source evidence exists.
- Do not replay stale commands after an outage.
- Cyber incidents involving OT are coordinated between IT/Security, Facilities/Engineering, Safety, property management and qualified vendors.
- Isolation or shutdown decisions for physical equipment remain with authorized qualified personnel under the property's safe procedure.

Recovery targets, service levels and property-specific emergency arrangements remain to be established through the wider continuity and operational-readiness work; this decision invents no RTO, RPO or alarm-response SLA.

## 13. Data governance and audit

Collect only operational data necessary for defined facilities purposes. Document point-level purpose, classification, access, retention and source. Avoid storing guest-identifiable data in BMS telemetry. Where a room or zone identifier could be associated with a guest stay, access and retention must be assessed and minimized.

Maintain an append-only audit history for access grants, configuration changes, alarm acknowledgement and closure, approved command lifecycle events (if ever enabled), vendor access, and security-relevant integration events. Audit records should identify actor/service identity, property, target, timestamp, reason, approval, outcome and correlation reference without exposing secrets.

## 14. Dependencies and ownership boundaries

This capability coordinates with, but does not replace, the following approved domains:

- **0015 Asset & Maintenance Management:** canonical physical asset register, work orders and maintenance lifecycle.
- **0021 Security & Safety Management:** incidents, emergency plans, restricted areas and safety governance.
- **0026 Facilities & Energy Management:** buildings, utilities, meters, readings and resource performance.
- **0029 IT & Communications Management:** IT infrastructure, network topology, support and security operations.
- **0041 Integrations & API Management:** integration catalogue, API scopes, credentials, webhooks, retries and monitoring.
- **0044 Backup, Disaster Recovery & Business Continuity:** backup, recovery and continuity governance.
- **0045 Information Security & Privacy Management:** security controls, privacy, risk and incident governance.
- **0101 Guest In-Room Climate & Environmental Comfort:** guest-facing HVAC comfort controls and preferences.
- **0102 Guest In-Room Lighting & Window Controls:** guest-facing room lighting and window-control experience.
- **0116 Guest Room Physical Asset Classification:** classification of physical assets, equipment and room capabilities.

The authoritative owner of each underlying asset, work order, energy reading, safety incident, guest preference, or financial record remains its existing source module. BMS integration metadata must not create competing records of truth.

## 15. Pilot rollout gates

A future pilot integration may be considered only after:

1. The candidate property and systems are physically surveyed.
2. The system owner, criticality, capabilities and interfaces are verified.
3. The property Facilities/Engineering and IT/Security owners approve the proposed data flows.
4. Safety and life-safety boundaries are documented and reviewed.
5. Read-only scope, point list, data quality, retention and access are approved.
6. Outage behavior, local fallback, support and incident escalation are tested.
7. Vendor documentation, commissioning evidence and acceptance criteria are available.
8. A controlled test environment or safe test window and rollback plan are approved.
9. The pilot owner formally accepts the integration and its known limitations.

Expansion from read-only monitoring to any command capability requires a separate decision for each equipment class and use case, supported by a specialist risk assessment and explicit authorization. Passing a gate does not itself authorize production connection or operation.

## 16. Explicit exclusions and authorization boundary

This decision does not:

- Select a BMS, vendor, controller, gateway, protocol, network, cloud region or integration provider.
- Assert that any particular system or device exists at the pilot property.
- Authorize connection to a live BMS or OT network.
- Authorize remote commands, mode changes, schedules, start/stop, switching, isolation or other physical control.
- Authorize changes to fire/life-safety systems, emergency power, elevator safety, emergency lighting, access/egress or safety interlocks.
- Authorize vendor remote access.
- Approve a property survey, field inspection, procurement, installation, commissioning or operational change by itself.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

All such activities require their own approved scope, qualified owners, safety/security review and explicit authorization.

## 17. Decision summary

The hotel platform may plan for a vendor-neutral BMS and smart-facilities capability centered on verified inventory, read-only telemetry, alarms, operational coordination, secure OT/IT boundaries, local autonomy, strict life-safety separation, and auditable change governance. Monitoring is the default; command and control are disabled by design until separately assessed and explicitly approved.