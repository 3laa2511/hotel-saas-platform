# 0102 — Guest In-Room Lighting & Window Controls Management

- **Status:** Approved product decision
- **Decision area:** Guest-facing room lighting, lighting scenes, supported motorized window coverings, and operational support
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application and approved in-room/browser interfaces; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group manages guest-facing lighting and supported window-covering controls within guest rooms. This includes lighting zones and fixtures, approved scenes, dimming and switching capabilities, motorized curtains/blinds where installed, room lifecycle behavior, energy-conscious operation, and fault handling.

This module owns the guest-service and operational experience for room lighting and window controls. It does not replace electrical systems, building-management systems, life-safety controls, energy management, maintenance, or the broader smart-room device platform. No lighting, motor, controller, sensor, or automation vendor or protocol is selected by this decision.

## 2. Relationship to Existing Modules

- **0071 Guest In-Room Technology & Smart Room Management:** owns the broader room-device capability model and smart-room integration boundaries. This module defines the guest lighting/window service experience and its policies.
- **0026 Facilities & Energy Management:** owns building/floor/zone utility data, meters, energy readings, bills, allocation, and energy performance.
- **0015 Asset & Maintenance Management:** owns physical lighting, electrical, and motorized-covering assets, maintenance schedules, work orders, and repairs.
- **0029 IT & Communications Management:** owns network infrastructure, connectivity, device-management infrastructure, and technical support.
- **0019 Housekeeping & Room Readiness:** owns room readiness and housekeeping workflows.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, occupancy context, room moves, and check-out.
- **0020 Guest Relations & CRM:** owns guest profiles and recorded preferences where applicable.
- **0079 Guest Identity & Party Management:** owns canonical guest identity and party roles.
- **0081 Guest Preferences, Privacy & Consent:** governs applicable preferences, privacy notices, consent, and personal-data processing.
- **0021 Security & Safety Management:** owns security incidents, emergency procedures, and life-safety coordination.
- **0041 Integrations & API Management:** governs approved lighting/window controller interfaces, credentials, and provider contracts.
- **0045 Information Security & Privacy:** governs access control, audit, security, and retention.
- **0043 BI & Executive Reporting:** owns official KPI definitions and reporting.

This module must not duplicate those authoritative records or workflows.

## 3. Scope

The service may support, only where verified by installed equipment:
- Switching supported room lighting zones on/off.
- Dimming and brightness adjustment.
- Colour temperature or colour selection where supported and approved.
- Guest-selectable lighting scenes.
- Property-defined default lighting states.
- Motorized curtain, blind, or shade open/close/position controls where installed.
- Room lifecycle and occupancy-aware lighting policies.
- Approved energy-saving behavior.
- Endpoint status and fault reporting.
- Operational reporting and integration health.

A property may offer only a subset of these capabilities. The application must not display controls for functions that the room's installed equipment cannot support.

## 4. Endpoint, Zone, and Capability Registry

Each managed endpoint should be associated with:
- Company and property.
- Building, floor, zone, and room.
- Unique internal endpoint reference.
- Device category and model where known.
- Physical asset reference where applicable.
- Controller or provider reference where applicable.
- Supported functions and capability metadata.
- Operational and connectivity state.
- Installation, commissioning, and maintenance references.
- Effective room/zone association and configuration history.

Support multiple lighting circuits, fixtures, zones, and window coverings within a room. Do not assume one controller, one switch, or one curtain motor per room.

Lighting zones should be named in guest-friendly language where exposed to guests, while retaining stable internal identifiers. Staff-only circuit and controller details must not be exposed in guest interfaces.

## 5. Capability-Based Controls

Keep the following capabilities distinct:
- Simple on/off switching.
- Dimming.
- Tunable white or colour temperature.
- Colour selection.
- Scene activation.
- Curtain/blind open, close, or intermediate position.
- Read-only status.
- Direct controller command.
- Automated policy action.

Enable a control only when the endpoint/controller confirms support and the property authorizes it. A command being submitted is not proof that a fixture or motor physically changed state.

The interface must distinguish requested state, controller-accepted state, confirmed device state, and unknown/unavailable state.

## 6. Guest Lighting Controls

Where supported, guests may be able to:
- Turn approved lighting zones on or off.
- Adjust brightness within property limits.
- Select supported colour temperature or colour.
- Activate approved scenes such as reading, relaxing, working, or night lighting.
- Restore the property's default guest lighting state.

Scene names, available zones, and defaults are property-configurable. Do not hard-code a universal set of scenes or assume every room supports dimming or colour control.

Controls must be simple, accessible, and clearly communicate when a requested change is unavailable or not confirmed.

## 7. Lighting Scenes and Presets

A scene may coordinate multiple approved lighting endpoints to create a named room state.

Each scene should define:
- Stable identifier and guest-facing name.
- Property and room-type applicability.
- Included zones/endpoints.
- Target values only for supported capabilities.
- Guest or staff visibility.
- Approval and version history.
- Optional schedule or lifecycle trigger.
- Fallback behavior if one or more endpoints fail.

Examples may include welcome, reading, work, relaxation, evening, and night scenes. These are examples, not mandatory defaults.

A scene must not override emergency lighting, exit signs, fire/smoke controls, or other regulated life-safety equipment. Scene execution should report partial failure rather than claim full success if one or more required endpoints did not confirm.

## 8. Motorized Curtains, Blinds, and Shades

Where installed and supported, authorized controls may include:
- Open.
- Close.
- Intermediate position.
- Stop movement.
- Read-only position/status where available.

The model must distinguish motorized coverings from manual curtains or blinds. Do not display motor controls for manual equipment.

Property policy may restrict movement during maintenance, safety incidents, or other operational conditions. Avoid assuming that every motor reports accurate position or obstruction state.

Controls must respect manufacturer limits and approved safety requirements. Do not use window controls as a substitute for window locks, access control, or security systems.

## 9. Guest Experience and Room Lifecycle

- Associate guest controls with the current room/stay context.
- At check-in or room assignment, apply only the property's approved initial lighting state.
- During an active stay, preserve guest choices within configured boundaries where appropriate.
- At room move, clear the previous stay's guest-specific settings from the old room and apply the approved state in the new room.
- At check-out, transition to the property's approved vacant-room state.
- During housekeeping, allow the approved service state without exposing engineering controls.
- During maintenance, prevent conflicting guest or automated commands.
- Do not carry a prior guest's personalized scenes or preferences into the next stay unless an approved, privacy-compliant preference policy explicitly permits it.

Reservations & Front Office (0022) remains authoritative for occupancy and stay lifecycle. Room readiness remains with Housekeeping (0019).

## 10. Occupancy-Aware and Energy-Saving Behavior

The property may configure energy-conscious actions such as:
- Switching off selected nonessential lighting when a room is confirmed vacant.
- Applying a vacant-room lighting scene.
- Limiting unnecessary operation of decorative lighting.
- Using approved daylight-related controls where supported.
- Applying a defined state after check-out or during extended vacancy.

Do not infer vacancy from unapproved sensors or continuous audio/video monitoring. Use authoritative stay/room status and approved operational signals.

Guest comfort, safety, accessibility needs, and property policy take precedence over energy optimization. Do not automatically switch off required safety lighting or interfere with emergency systems.

Facilities & Energy (0026) remains the source of truth for building energy meters, utility consumption, allocation, and energy performance. Do not claim measured savings from device command counts alone.

## 11. Guest Preferences and Accessibility

Where the company chooses to support guest lighting preferences:
- Make them optional and purpose-limited.
- Apply them only to compatible rooms and devices.
- Allow the guest to change or remove them where appropriate.
- Keep them separate from medical or disability records.
- Do not infer health conditions or sensitive attributes from lighting choices.
- Do not guarantee that a preference will be available in every room or property.

Provide accessible control labels and interaction patterns. Where a guest cannot use the available interface, staff may assist through an authorized workflow.

## 12. Safety and Protective Controls

- Preserve electrical, fire, smoke-control, emergency-lighting, and other life-safety requirements.
- Do not expose emergency lighting or exit-sign controls as ordinary guest controls.
- Do not permit scenes or automations to disable required safety equipment.
- Prevent conflicting commands during maintenance or emergency conditions.
- Keep emergency override authority with approved building systems and responsible personnel.
- Validate motorized-covering limits and safe operation against the installed equipment.
- Route suspected electrical hazards, overheating, sparks, exposed wiring, or unsafe motor behavior immediately under property procedures.

This decision does not authorize any change to regulated electrical or life-safety systems.

## 13. Fault Reporting and Support

Guests or staff may report:
- Lighting zone not responding.
- Dimmer or colour control unavailable.
- Flickering, unusual noise, or overheating.
- Switch, keypad, or controller fault.
- Curtain/blind motor not responding.
- Covering stuck, moving unexpectedly, or stopping incorrectly.
- Scene partially applied.
- Endpoint unavailable or state inconsistent.
- Other property-configured faults.

A support record should include room/zone/endpoint reference, reporter, timestamp, symptom, severity, reported state, assignment, status, work-order reference, and resolution.

Guests must not be asked to open electrical panels, repair wiring, or manually force a motorized device. Safety-related reports must be escalated promptly.

## 14. Maintenance and Return to Service

- Physical fixtures, switches, wiring, motors, and related assets belong to Asset & Maintenance (0015).
- Building electrical infrastructure and energy systems remain with the relevant Facilities/Engineering owners and 0026 where applicable.
- Network, gateway, and integration faults belong to IT & Communications (0029).
- Record diagnosis, technician, work performed, replacement parts, safety checks, and restoration time.
- A faulted endpoint must not be represented as controllable or healthy until required checks pass.
- After maintenance, verify safe operation and restore the approved room configuration before returning the endpoint to guest use.
- Keep room readiness (0019) distinct from lighting/window service status.

## 15. Integrations and Command Reliability

Potential integration layers include room controllers, lighting gateways, motor controllers, and approved BMS/smart-room platforms. No protocol or provider is selected.

Integration requirements:
- Use approved, authenticated interfaces.
- Keep credentials in an approved secrets manager.
- Validate commands against endpoint capabilities and property policy.
- Include command identifiers and idempotency where supported.
- Track requested, accepted, executed, failed, timed-out, and unknown outcomes separately.
- Do not retry non-idempotent motor commands blindly.
- Reconcile controller-reported state after execution where available.
- Preserve timestamps and provider correlation references.
- Detect stale status and integration outages.

A successful API submission is not proof that the physical light or curtain moved. Report success only when the authoritative controller confirms execution to the level supported by the integration.

## 16. Security, Privacy, and Audit

- Apply least privilege by company, property, role, and operational assignment.
- Separate guest controls, staff assistance, engineering configuration, and integration administration.
- Audit changes to scenes, endpoint associations, property limits, automation rules, and manual overrides.
- Protect device credentials and management endpoints.
- Restrict detailed circuit/controller diagnostics to authorized staff.
- Do not use lighting or curtain state to infer guest behavior or identity beyond approved operational needs.
- Do not introduce cameras, microphones, or surveillance through this module.
- Apply approved data minimization and retention policies.

## 17. Outages and Manual Fallback

The property must define fallback procedures for:
- Lighting controller or gateway failure.
- Network or power failure.
- Motor controller failure.
- Stale or missing endpoint state.
- Commands with unknown execution status.
- Room occupancy synchronization failure.
- Safety or maintenance lockout.

The guest and staff interfaces must distinguish unavailable, stale, pending, and confirmed states. Provide a staff escalation path where remote control is unavailable. Manual operation must follow equipment safety procedures.

## 18. Reporting

Authorized reports may include:
- Lighting/window endpoints and supported capabilities by property.
- Endpoint health and stale status.
- Guest control requests and unresolved faults.
- Scene usage at an aggregated operational level.
- Energy-saving actions and exceptions.
- Device downtime and maintenance backlog.
- Motorized-covering faults and restoration time.
- Integration health and command failure rates.

Facilities & Energy (0026) owns authoritative energy metrics. BI & Executive Reporting (0043) owns KPI definitions. Avoid guest-level behavioral profiling through lighting or curtain activity.

## 19. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: controlled policy exceptions and approvals where required.
- 0015 Asset & Maintenance: physical lighting/window assets and repairs.
- 0019 Housekeeping & Room Readiness: housekeeping state and room readiness.
- 0021 Security & Safety: incidents and emergency procedures.
- 0022 Reservations & Front Office: room assignment and stay lifecycle.
- 0026 Facilities & Energy: building energy systems, meters, and energy performance.
- 0029 IT & Communications: network, gateways, and technical ownership.
- 0041 Integrations & API Management: approved controller/BMS interfaces.
- 0043 BI & Executive Reporting: official KPI definitions.
- 0045 Information Security & Privacy: access, audit, security, and retention.
- 0071 Guest In-Room Technology: smart-room device capability boundaries.
- 0079 Guest Identity & Party Management: canonical guest identity.
- 0081 Guest Preferences, Privacy & Consent: guest preference and privacy rules.

## 20. Explicit Exclusions

This decision does not authorize:
- Selection or purchase of lighting fixtures, dimmers, switches, curtain motors, controllers, gateways, or automation vendors.
- Replacement of electrical distribution, building-management, or life-safety systems.
- Guest control of emergency lighting, exit signs, fire/smoke controls, or regulated safety equipment.
- Universal scene definitions or brightness/colour limits.
- Unapproved occupancy sensing, cameras, microphones, or behavioral surveillance.
- Guaranteed remote control where endpoint capabilities are unverified.
- Replacing the broader smart-room platform, Facilities & Energy, or Asset & Maintenance.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, provider onboarding, production configuration, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, Front Office, Engineering, Facilities, IT, Security, and Privacy must decide:
1. Which room types and lighting/window systems are in scope.
2. Installed fixtures, zones, dimmers, controllers, and motorized-covering models.
3. Which endpoints support on/off, dimming, colour temperature, colour, scenes, and position control.
4. Which guest-facing controls and scenes are approved.
5. Property defaults and who may approve scene/limit changes.
6. Check-in, room move, check-out, housekeeping, and maintenance behavior.
7. Which vacancy/energy-saving actions are allowed and what exceptions apply.
8. Whether guest preferences are supported and how they are applied.
9. Electrical, fire, emergency-lighting, motor, and other safety requirements.
10. Maintenance ownership, testing, and return-to-service criteria.
11. Integration provider/protocol and whether a manual or local-control pilot is sufficient.
12. Data access, audit, and retention requirements.
13. What evidence is required before claiming energy savings or guest comfort improvements.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize electrical or device procurement, installation, changes to life-safety systems, new occupancy sensing, vendor onboarding, legal terms, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate engineering, operational, safety, privacy, security, and financial review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Lighting and window endpoints are independently identified and associated with property/room/zone records.
2. The model supports multiple zones and mixed manual/motorized equipment without assuming identical room hardware.
3. Guest controls are shown only for verified capabilities and approved property policy.
4. Requested, accepted, and confirmed physical states remain distinct.
5. Scenes are versioned, capability-aware, and cannot override life-safety equipment.
6. Check-in, room move, check-out, housekeeping, and maintenance transitions are controlled and auditable.
7. Occupancy-aware energy actions use authoritative signals and respect guest comfort and safety.
8. Stale status, partial scene failure, and unknown command outcomes are never represented as confirmed success.
9. Faults route to the correct Asset, Facilities, Engineering, or IT owner.
10. No guest behavioral profiling, cameras, microphones, or surveillance is introduced.
11. All user-facing workflows remain within the single responsive Web Application.
12. No implementation or production activity occurs without separate approval.
