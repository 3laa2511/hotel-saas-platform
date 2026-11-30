# 0071 — Guest In-Room Technology & Smart Room Management

- **Status:** Approved product decision
- **Decision area:** Guest room technology and smart-room operations
- **Scope:** Company-wide governance with property-level configuration and operation
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a portfolio-aware workspace to catalogue, monitor, coordinate, and—only where an approved compatible integration exists—control guest-room technology and smart-room functions. The module supports both conventional rooms and technology-enabled rooms without assuming that every property has the same devices, vendors, protocols, or automation capability.

## 2. Operating model

- Head Office may define technology standards, approved device categories, security baselines, and reporting.
- Each property configures the devices and capabilities actually installed in its rooms and shared guest areas.
- Capabilities are discovered and represented explicitly; the interface must not show controls for functions that a room or integration does not support.
- A room may contain devices from multiple vendors and may have only partial smart-room coverage.
- The platform acts as an operational management and integration layer, not a replacement for certified building-management, fire/life-safety, or vendor control systems.

## 3. Room technology inventory

Maintain a catalogue and room-level registry for supported technology, such as:

- Lighting controllers, switches, dimmers, and scenes.
- HVAC thermostats, fan-coil interfaces, and temperature sensors.
- Smart curtains, blinds, and window coverings.
- Televisions, displays, casting systems, and in-room entertainment devices.
- Guest room tablets or control panels, where present.
- Smart plugs and other approved low-risk connected appliances.
- Occupancy, door, window, environmental, and energy sensors where approved.
- Network gateways, room controllers, and integration hubs.

Each device record may include property, building, floor, room, category, vendor/model, serial or asset reference, integration reference, installation date, warranty, capabilities, operational status, and maintenance links. Asset Management remains the authoritative asset register; avoid creating duplicate asset masters.

## 4. Capability model and room profiles

- Define capabilities by device model and verified integration support.
- Support room profiles such as conventional, partially connected, and smart-enabled, but derive them from installed/available capabilities rather than marketing labels.
- Configure room-specific device mappings and supported actions.
- Support templates for room types while allowing documented room-level exceptions.
- Version configuration changes and retain who changed what, when, and why.
- A profile or desired setting is not proof that a device successfully applied the setting.

## 5. Guest comfort controls

Where supported by the approved integration and property policy, authorized users may request actions such as:

- Set lighting levels or approved lighting scenes.
- Adjust guest-room temperature within property-approved limits.
- Open or close curtains/blinds.
- Control supported television or entertainment functions.
- Activate approved comfort or welcome scenes.

Controls must:
- Be limited to the room and guest/staff context the user is authorized to access.
- Respect occupancy, maintenance, safety, and property operating policies.
- Display the capability and last-known state with freshness information.
- Distinguish requested, queued, accepted, applied, failed, and unknown outcomes.
- Never claim success solely because a command was sent or accepted by an intermediary.
- Provide a safe manual fallback when device control is unavailable.

## 6. Guest-facing control experience

- Any guest-facing controls may be exposed through the existing Guest Portal or approved in-room browser interface.
- No separate native mobile application is introduced.
- Guest controls are limited to the guest's currently authorized room and stay period.
- Do not expose device administration, network configuration, other rooms, security settings, or staff-only controls to guests.
- Access must expire or be revoked when the guest's eligibility ends, subject to property policy and confirmed stay events.
- Provide accessible controls and clear feedback when a function is unavailable or has not been confirmed.
- Guest preferences may be stored only where necessary, disclosed, and governed by CRM/privacy policies.

## 7. Room readiness and stay lifecycle coordination

- Support approved room preparation profiles, such as welcome lighting or a comfort setting, when the property chooses to configure them.
- Trigger automation only from confirmed events and explicitly approved policies.
- Housekeeping remains authoritative for cleaning and room-readiness status.
- Reservations & Front Office remains authoritative for reservation, room assignment, check-in, check-out, and stay extensions.
- A smart-room command must not independently mark a room clean, ready, occupied, or vacant.
- Room moves and stay extensions must be reconciled with guest access to room controls.
- Any automation that could affect guest comfort must be configurable, observable, and reversible where technically possible.

## 8. Device health and monitoring

Where devices or gateways provide reliable telemetry, display:

- Online/offline or connected/disconnected state.
- Last communication time and telemetry freshness.
- Reported faults, warnings, and device health.
- Battery level or power state where supported.
- Sensor readings such as temperature or occupancy only where necessary and approved.
- Integration gateway health and communication errors.

Clearly distinguish device-reported telemetry, platform inference, and manually entered observations. Do not imply continuous monitoring or guaranteed real-time status when the device or network does not support it.

## 9. Faults, incidents, and maintenance

- Allow authorized staff to report a device or room-control problem.
- Create or link a work order in Asset & Maintenance Management.
- Record affected room, device, operational impact, urgency, troubleshooting history, and resolution.
- Notify the appropriate property team according to configured routing rules.
- Track repeated faults and device reliability for maintenance planning.
- Security-related device events must be routed to Security & Safety and IT as appropriate.
- A reported fault must not be represented as a confirmed hardware diagnosis unless verified by an authorized source.

## 10. Energy and sustainability coordination

- Share approved energy-related telemetry and device metadata with Facilities & Energy Management.
- Facilities & Energy remains authoritative for utility meters, readings, bills, consumption calculations, tariffs, and energy reporting.
- Sustainability & Environmental Management owns environmental targets, methodology, and emissions reporting.
- Smart-room energy suggestions may be advisory; automatic control requires explicit property policy and safety review.
- Never disable essential services, safety systems, or guest-required equipment solely to optimize energy use.
- Do not double-count device-level estimates as metered consumption.

## 11. Integrations and device command architecture

- Use vendor-neutral adapters for supported room controllers, gateways, and device ecosystems.
- Maintain explicit mapping between platform properties/rooms/devices and vendor identifiers.
- Record command intent, requesting actor or approved automation, authorization context, correlation/idempotency reference, timestamps, result, and reconciliation state.
- Handle retries carefully to avoid duplicate or conflicting commands.
- Treat timeouts and missing acknowledgements as unknown until reconciled.
- Separate read telemetry permissions from command/control permissions.
- Protect API keys, certificates, signing secrets, and vendor credentials in an approved secret manager.
- Do not expose raw device credentials or sensitive network configuration in tickets, logs, exports, or ordinary records.
- Do not assume a protocol, cloud service, network topology, vendor SDK, or permanent internet connection.

## 12. Safety, security, and privacy boundaries

- Apply server-side authorization by company, property, room, device, function, and operation.
- Apply least privilege and separate device administration from ordinary guest-service operations.
- Require enhanced authorization for high-impact configuration and administrative commands.
- Smart-room controls must never override fire alarms, emergency egress, life-safety controls, or certified building safety systems.
- Do not provide remote control of locks or access credentials through this module; those belong to Guest Room Key & Access Management and approved access-control systems.
- Do not implement cameras, microphones, audio capture, facial recognition, or covert monitoring as a default smart-room feature.
- Occupancy and environmental sensors must have a defined purpose, minimal collection, approved retention, and transparent privacy handling.
- Guest presence inference must not be treated as proof of identity or permission.
- Audit sensitive commands, configuration changes, access, and integration administration.

## 13. Availability and fallback

- Display when a device, gateway, or integration is unavailable.
- Provide approved physical/manual control procedures for essential guest comfort functions.
- Do not make room operations dependent on a single cloud connection where local controls are needed for safe operation.
- Preserve command and telemetry history during transient outages where technically feasible.
- Reconcile queued/unknown commands after restoration; stale commands must not be blindly replayed if room occupancy or guest context has changed.
- Emergency and life-safety response remains with certified systems and property emergency procedures.

## 14. Reporting

Provide operational views and reports such as:

- Rooms and devices by property, category, vendor, model, and capability.
- Connected, disconnected, stale, and fault-reported devices.
- Command success, failure, unknown, and reconciliation rates.
- Repeated faults, maintenance response, downtime, and warranty exposure.
- Smart-enabled room coverage and capability adoption.
- Approved energy-related observations linked to Facilities & Energy.
- Guest-reported comfort issues and service recovery links from CRM.

Reports must show data freshness and distinguish observed telemetry from inferred or manually entered data. Official KPI definitions and portfolio reporting remain governed by Business Intelligence & Executive Reporting.

## 15. Integrations and source-of-truth boundaries

- **Reservations & Front Office:** confirmed stay, guest-to-room assignment, room moves, extensions, check-in/out events.
- **Guest Portal & Digital Concierge:** approved guest-facing room controls and status information.
- **Housekeeping:** cleaning workflow and room readiness.
- **Guest Room Key & Access Management:** door credentials and access permissions; no duplicated lock-control authority.
- **Asset & Maintenance:** authoritative asset records, maintenance requests, work orders, warranties, and lifecycle.
- **IT & Communications:** room network, gateways, connectivity, cybersecurity, and device support.
- **Facilities & Energy:** meters, energy readings, consumption, tariffs, and utility reporting.
- **Sustainability & Environmental:** environmental targets and emissions methodology.
- **Security & Safety:** incidents, emergency procedures, safety requirements, and restricted systems.
- **CRM:** guest identity, preferences, complaints, and service history.
- **Integrations & API Management:** vendor adapter lifecycle, credentials, API monitoring, retries, and reconciliation.
- **Business Intelligence:** KPI definitions and portfolio reports.

## 16. Explicit exclusions

This module does not:

- Assume all rooms are smart-enabled or require a minimum device set.
- Select a hardware vendor, protocol, network architecture, or cloud provider.
- Replace building-management systems, certified fire/life-safety systems, or physical device controls.
- Replace Guest Room Key & Access Management or operate door-lock credentials.
- Replace Asset & Maintenance, Facilities & Energy, or IT asset/network records.
- Provide CCTV, microphones, recording, facial recognition, or covert guest/staff monitoring.
- Guarantee real-time telemetry or successful device control where unsupported.
- Automatically change guest reservations, room readiness, folios, or payments.
- Create a separate native mobile app.
- Authorize production device integrations, external data sharing, implementation, schema, migrations, or production access.

## 17. Open decisions for later discovery

- Which room technology is installed at the pilot property, by vendor and model?
- Which room types have smart controls and which functions are actually supported?
- Are there existing room controllers, gateways, BMS, or hotel-system integrations?
- Which controls should be available to guests versus staff?
- Which automation scenes are desirable and safe for the pilot?
- What temperature and comfort limits apply by property?
- What device telemetry is available and at what frequency?
- What network segmentation and cybersecurity requirements apply?
- Which sensor data is necessary, lawful, and proportionate to retain?
- What local/manual fallback procedures are required?
- Which integration vendor contracts, APIs, and support arrangements are available?
- What are the acceptance tests for command acknowledgement, actual state confirmation, and recovery after outages?

## 18. Approval boundary

This decision approves the product scope and intended behavior of Guest In-Room Technology & Smart Room Management only. It does not approve implementation, schema design, migrations, production device integration, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, facilities, operational, and explicit user approvals.
