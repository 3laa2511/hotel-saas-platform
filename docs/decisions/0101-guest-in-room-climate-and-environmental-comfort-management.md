# 0101 — Guest In-Room Climate & Environmental Comfort Management

- **Status:** Approved product decision
- **Decision area:** Guest-facing room climate experience, supported HVAC controls, comfort policies, and operational support
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application and approved in-room/browser interfaces; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group manages guest-facing room climate and environmental comfort services, including temperature display, supported cooling/heating controls, property-defined comfort limits, occupancy-aware energy modes, equipment status, and fault handling.

This module owns the guest-service and operational experience for room climate. It does not replace building-management systems, HVAC controllers, energy management, maintenance, or the broader smart-room device platform. No HVAC brand, control protocol, sensor, automation vendor, or equipment type is selected by this decision.

## 2. Relationship to Existing Modules

- **0071 Guest In-Room Technology & Smart Room Management:** owns the broader room-device capability model and smart-room integration boundaries. This module defines the guest climate service experience and its policy.
- **0026 Facilities & Energy Management:** owns building/floor/zone utility data, meters, energy readings, bills, allocation, and energy performance.
- **0015 Asset & Maintenance Management:** owns physical HVAC assets, maintenance schedules, work orders, repairs, and service history.
- **0029 IT & Communications Management:** owns network infrastructure, connectivity, device-management infrastructure, and technical support.
- **0019 Housekeeping & Room Readiness:** owns room readiness, cleaning status, and housekeeping inspections.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, occupancy context, room moves, and check-out.
- **0020 Guest Relations & CRM:** owns guest profiles and recorded preferences where applicable.
- **0079 Guest Identity & Party Management:** owns canonical guest identity and party roles.
- **0081 Guest Preferences, Privacy & Consent:** governs applicable preferences, privacy notices, consent, and personal-data processing.
- **0021 Security & Safety Management:** owns safety incidents, emergency procedures, and restricted-area/security response.
- **0041 Integrations & API Management:** governs approved HVAC/BMS/device interfaces, credentials, and provider contracts.
- **0045 Information Security & Privacy:** governs access control, audit, security, and retention.
- **0043 BI & Executive Reporting:** owns official KPI definitions and reporting.

This module must not duplicate those authoritative records or workflows.

## 3. Scope

The service may support, only where verified by the installed equipment:
- Displaying current room temperature or controller-reported conditions.
- Guest requests to adjust target temperature.
- Cooling, heating, fan, and supported operating modes.
- Fan speed and airflow direction where supported and approved.
- Guest-visible temperature limits and operating guidance.
- Property-configured occupied, vacant, and housekeeping modes.
- Occupancy-aware energy-saving recommendations or approved automations.
- Environmental comfort fault reporting and maintenance routing.
- Operational status and integration health.
- Room-level and aggregated comfort/energy reporting.

A property may offer only a subset of these capabilities. The application must not display controls that the room's installed equipment cannot support.

## 4. Room Climate Endpoint and Capability Registry

Each managed climate endpoint or controller should be associated with:
- Company and property.
- Building, floor, zone, and room where applicable.
- Unique internal endpoint reference.
- Equipment/controller type and model where known.
- Supported control and telemetry capabilities.
- Linked HVAC asset reference where applicable.
- BMS or provider reference where applicable.
- Current operational and connectivity state.
- Installation, commissioning, and maintenance references.
- Effective room association and configuration history.

A room may have multiple HVAC units, zones, thermostats, or controllers. Some properties may use centralized systems with limited room-level control. The model must support these variations without assuming one thermostat or one independent HVAC unit per room.

## 5. Capability-Based Controls

The system must distinguish among:
- Read-only temperature display.
- Guest-requested setpoint changes.
- Direct device control.
- Controller-reported mode and fan status.
- Automated occupancy-based adjustments.
- Advisory energy recommendations.

A capability must be enabled only when the connected controller confirms support and the property authorizes its use. A displayed temperature reading must identify its source and freshness where practical. The platform must not represent a requested setpoint as the actual measured room temperature.

## 6. Guest Climate Experience

Where supported, an authorized guest experience may provide:
- Current measured or controller-reported temperature.
- Current operating mode and fan state.
- Permitted target temperature range.
- Cooling/heating mode selection.
- Fan speed selection.
- A simple comfort request or service request.
- Clear feedback when a requested adjustment is pending, rejected, or confirmed.

The guest interface must explain unavailable controls and property restrictions in clear language. Do not promise an immediate temperature change when the HVAC system has not confirmed execution.

The interface remains part of the existing responsive Web Application and approved room interface. No native mobile application is introduced.

## 7. Property Comfort Policies and Limits

Each property may configure policies based on:
- Property and room type.
- Equipment capabilities.
- Seasonal operating policy.
- Approved temperature range.
- Supported operating modes.
- Fan speed limits.
- Occupancy and vacancy state.
- Maintenance or safety restrictions.
- Local operational requirements.

Policies must be versioned, auditable, and effective-dated. Do not hard-code universal temperature limits, seasonal dates, or energy thresholds. Changes to comfort limits must be approved by the designated property/engineering authority.

A guest request outside permitted limits should be rejected with a clear explanation or routed to authorized staff for review. Staff overrides must be permission-controlled and audited.

## 8. Occupancy-Aware Modes and Room Lifecycle

The system may support configurable room modes such as:
- Occupied/guest comfort.
- Vacant/energy-saving.
- Housekeeping or service access.
- Maintenance/technician mode.
- Out of service.

Occupancy context comes from Reservations & Front Office (0022) and approved operational signals. The platform must not infer occupancy from continuous audio/video monitoring or unapproved sensors.

Potential lifecycle behavior:
- At check-in or room assignment, apply the property's approved occupied-room policy.
- During an active stay, preserve guest control within configured limits.
- At room move, stop applying the former room's guest-specific settings and apply the approved policy for the new room.
- At check-out, transition the room to the property's approved vacant mode.
- During housekeeping, allow only the approved service mode and duration.
- During maintenance, prevent conflicting guest or automated commands.

Room mode changes must be traceable. If occupancy data is delayed or uncertain, fail safely according to property policy rather than assuming the room is vacant.

## 9. Guest Preferences

A guest may express a climate comfort preference where the company chooses to support it. Preferences should be:
- Optional and purpose-limited.
- Linked to the correct guest/stay context.
- Used only within equipment and property limits.
- Editable or removable under the applicable privacy policy.
- Not treated as a medical or clinical instruction.

Do not infer health conditions, disability, or other sensitive attributes from temperature choices. Do not automatically apply a preference to future stays unless the guest has an appropriate recorded preference and the applicable policy permits it.

## 10. Energy Saving and Environmental Impact

Energy-saving behavior may include:
- Applying an approved vacant-room setpoint or off/standby mode.
- Recommending operational adjustments based on aggregated data.
- Detecting prolonged operation outside approved policy.
- Identifying unusual energy consumption for engineering review.
- Reporting occupancy-adjusted energy indicators where data quality supports them.

This module may send approved room-level control requests, but Facilities & Energy (0026) remains the source of truth for building energy meters, utility consumption, allocation, and energy performance.

Do not claim energy savings or environmental impact without measured and appropriately normalized evidence. Automated energy actions must respect guest comfort policy, equipment limits, safety requirements, and approved exceptions.

## 11. Sensors and Environmental Readings

Where installed and approved, the system may consume relevant readings such as temperature, humidity, or air-quality indicators. Each reading must have:
- Source device or provider reference.
- Measurement type and unit.
- Timestamp and freshness status.
- Room/zone association.
- Quality or fault status where available.

Do not assume all properties have humidity or air-quality sensors. Do not present a stale, missing, or faulty reading as current. This module does not provide medical or clinical interpretation and must not diagnose health conditions.

No camera, microphone, or continuous personal monitoring is authorized by this decision.

## 12. Safety and Protective Controls

- Preserve manufacturer and engineering safety limits.
- Do not allow guest controls to disable required equipment protections.
- Do not override fire, smoke-control, ventilation, or other life-safety systems.
- Keep emergency and life-safety control authority with the approved building systems and responsible personnel.
- Prevent conflicting automated commands during maintenance or safety incidents.
- Route suspected unsafe conditions to Engineering and Security/Safety according to property procedure.
- Do not automatically shut down systems where doing so could create unsafe conditions.

The exact safety interlocks and emergency behavior must be validated against each property's equipment and applicable requirements before integration.

## 13. Fault Reporting and Service Requests

Guests or staff may report:
- Room too hot or too cold.
- Temperature reading unavailable or implausible.
- Controller unresponsive.
- Cooling/heating mode unavailable.
- Unusual noise, odor, leakage, or visible equipment damage.
- Airflow problem.
- Repeated failure to reach the requested setpoint.
- Other property-configured issues.

A support record should include room/endpoint reference, reporter, timestamp, symptom, severity, current reported state, assignment, status, work-order reference, and resolution.

Do not ask guests to inspect, open, or repair HVAC equipment. Safety-related reports must be escalated promptly under property procedures.

## 14. Maintenance and Return to Service

- Physical HVAC assets, preventive maintenance, and repairs belong to Asset & Maintenance (0015).
- Building controls, central plant, and engineering operations remain with the relevant Facilities/Engineering owners and 0026 where appropriate.
- Device connectivity and integration infrastructure belong to IT & Communications (0029).
- Record diagnosis, technician, work performed, parts, tests, and service restoration.
- A faulted endpoint must not be represented as controllable or healthy until required checks pass.
- After maintenance, verify safe operation and restore the approved room policy before returning the endpoint to guest use.
- Keep room readiness (0019) distinct from HVAC service status.

## 15. Integrations and Command Reliability

Potential integration layers include room controllers, BMS, HVAC gateways, and approved device-management platforms. No protocol or provider is selected.

Integration requirements:
- Use approved, authenticated interfaces.
- Keep credentials in an approved secrets manager.
- Validate commands against property policy and device capabilities.
- Include command identifiers and idempotency where supported.
- Track requested, accepted, executed, failed, timed-out, and unknown outcomes separately.
- Do not retry non-idempotent commands blindly.
- Reconcile device-reported state after command execution.
- Preserve timestamps and provider correlation references.
- Detect stale telemetry and integration outages.

A successful API submission is not proof that the physical HVAC system changed state. Report success only when the authoritative controller/provider confirms execution to the level supported by the integration.

## 16. Security, Privacy, and Audit

- Apply least privilege by company, property, role, and operational assignment.
- Separate guest controls, staff overrides, engineering configuration, and integration administration.
- Audit changes to temperature limits, operating policies, room associations, automation rules, and manual overrides.
- Protect device credentials and management endpoints.
- Limit detailed room-level telemetry to staff with a legitimate operational need.
- Do not use climate readings to infer guest identity, health, behavior, or presence beyond approved operational occupancy signals.
- Do not collect audio/video or introduce surveillance through room climate devices.
- Apply approved retention and data minimization policies.

## 17. Outages and Manual Fallback

The property must define fallback procedures for:
- HVAC controller failure.
- BMS or gateway outage.
- Network or power failure.
- Stale or missing telemetry.
- Commands with unknown execution status.
- Room occupancy synchronization failure.
- Safety or maintenance lockout.

The guest and staff interfaces must distinguish unavailable, stale, pending, and confirmed states. Provide a Front Office/Engineering escalation path where remote control is unavailable. Manual operation must follow equipment safety procedures.

## 18. Reporting

Authorized reports may include:
- Climate endpoints and supported capabilities by property.
- Current reported service state and stale telemetry.
- Guest comfort requests and unresolved faults.
- Temperature range compliance at an aggregated level.
- Occupied/vacant mode transitions.
- HVAC faults, downtime, and maintenance backlog.
- Energy use indicators where connected to authoritative meter data.
- Automation actions, exceptions, and overrides.
- Integration health and command failure rates.

BI & Executive Reporting (0043) owns KPI definitions. Facilities & Energy (0026) owns authoritative energy metrics. Avoid employee or guest performance surveillance through room climate data.

## 19. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: policy exceptions and controlled overrides where required.
- 0015 Asset & Maintenance: HVAC assets, preventive maintenance, repairs, and work orders.
- 0019 Housekeeping & Room Readiness: housekeeping state and room readiness.
- 0020 Guest Relations & CRM: guest profile and authorized preferences.
- 0021 Security & Safety: incidents and emergency procedures.
- 0022 Reservations & Front Office: room assignment and stay lifecycle.
- 0026 Facilities & Energy: building systems, meters, energy consumption, and performance.
- 0029 IT & Communications: network, integration infrastructure, and technical ownership.
- 0041 Integrations & API Management: approved BMS/HVAC/controller interfaces.
- 0043 BI & Executive Reporting: official KPI definitions.
- 0045 Information Security & Privacy: access, audit, security, and retention.
- 0071 Guest In-Room Technology: room device capability and smart-room boundaries.
- 0079 Guest Identity & Party Management: canonical guest identity.
- 0081 Guest Preferences, Privacy & Consent: guest preference and privacy rules.

## 20. Explicit Exclusions

This decision does not authorize:
- Selection or purchase of HVAC equipment, thermostats, sensors, BMS, gateways, or control vendors.
- Replacing building-management or energy-management systems.
- Unapproved automatic control of life-safety, fire, smoke, or ventilation systems.
- Medical diagnosis or clinical air-quality advice.
- Audio/video surveillance or personal behavioral monitoring.
- Universal temperature limits or energy-saving thresholds.
- Guaranteed remote control where device capabilities are unverified.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, provider onboarding, production configuration, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, Front Office, Engineering, Facilities, IT, Security, and Privacy must decide:
1. Which room types and HVAC systems are in scope.
2. Installed controller, thermostat, BMS, and gateway models.
3. Which endpoints provide read-only telemetry and which support control.
4. Verified supported modes, setpoint ranges, and fan capabilities.
5. Property comfort limits and who may approve changes.
6. Occupancy signals and exact check-in, room-move, checkout, and housekeeping behavior.
7. Whether guest preferences are supported and how they are applied.
8. Which vacancy/energy-saving actions are allowed and what exceptions apply.
9. Whether temperature, humidity, or air-quality sensors are available and reliable.
10. Safety interlocks, emergency behavior, and manual fallback.
11. Engineering support, escalation, maintenance, and return-to-service tests.
12. Data access, retention, and privacy requirements.
13. Whether integration is necessary for the pilot or a manual/read-only workflow is sufficient.
14. What evidence is required before claiming energy or comfort improvements.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize HVAC/BMS procurement, device installation, automatic control rules, new sensor collection, changes to life-safety systems, vendor onboarding, legal terms, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate engineering, operational, safety, privacy, security, and financial review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Climate endpoints are independently identified and associated with property/room records.
2. The model supports multiple units/zones and read-only properties without assuming one controller per room.
3. Controls are shown only for verified device capabilities and approved property policy.
4. Requested setpoints, measured temperatures, and confirmed device states remain distinct.
5. Room occupancy and stay lifecycle come from authoritative operational sources.
6. Check-in, room move, checkout, housekeeping, and maintenance transitions are controlled and auditable.
7. Guest preferences are optional, purpose-limited, and not treated as medical instructions.
8. Energy actions respect guest comfort, equipment limits, and life-safety requirements.
9. Stale telemetry, pending commands, failures, and unknown outcomes are never represented as confirmed success.
10. Faults route to the correct Engineering, Asset, Facilities, or IT owner.
11. Room climate data is not used for unauthorized surveillance or sensitive inference.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
