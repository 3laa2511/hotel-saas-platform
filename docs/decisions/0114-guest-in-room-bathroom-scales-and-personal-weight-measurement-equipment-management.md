# 0114 — Guest In-Room Bathroom Scales & Personal Weight Measurement Equipment Management

- Status: Approved product decision
- Decision: 0114
- Scope: Guest-facing management of bathroom scales and personal weight-measurement equipment physically provided in guest rooms.
- Product surface: One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.
- Related decisions: 0015 Asset and Maintenance Management; 0029 IT & Communications Management; 0058 Guest Medical & Wellness Services; 0107 Guest In-Room Bathroom Amenities & Toiletries; 0109 Guest In-Room Bathroom Comfort & Bathing Experience.

## 1. Purpose

Provide a controlled way to register, configure, inspect, maintain, replace, and respond to guest requests concerning bathroom scales and other approved personal weight-measurement equipment supplied by a property.

The module records the equipment and its operational condition—not the guest's body measurements, weight history, or health profile.

## 2. Scope

In scope, where actually provided by a property:
- Conventional mechanical bathroom scales.
- Digital bathroom scales.
- Approved smart-capable scales, limited to the equipment's operational capabilities and only after a separate privacy and security review.
- Accessories and replaceable components such as batteries, power adapters, protective feet, and manufacturer-approved parts.
- Room-level equipment presence, model/type, asset or inventory reference, installation/location, operational status, inspection history, and maintenance requests.
- Guest requests for a scale, instructions for ordinary use, temporary provision, removal, or replacement.
- Equipment checks, cleaning coordination, damage reporting, fault isolation, and return to service.

The existence of any device or capability is recorded only after property verification. No room is assumed to contain a scale.

## 3. Explicit data-minimization rule

The platform must not collect, store, infer, or display a guest's measured weight, BMI, body composition, measurement history, or other personal readings from this equipment.

- Do not create guest measurement profiles, measurement timelines, health scores, or weight-based recommendations.
- Do not transmit readings to guest accounts, CRM, wellness, loyalty, or analytics systems.
- Do not use a scale's Bluetooth, Wi-Fi, cloud, or companion-app capabilities to identify or track a guest.
- Do not capture a reading in a photograph, support ticket, housekeeping note, or free-text field.
- Staff records may describe equipment condition (for example, "display is blank" or "unstable reading during equipment test") without recording any guest measurement.
- If a device cannot be configured to prevent collection or transfer of personal readings, it must not be connected to the platform; property use requires a separate privacy/security decision.

## 4. Equipment register and room association

The module may maintain:
- Equipment category and manufacturer/model where known.
- Property, room, and physical placement.
- Asset/inventory identifier where assigned by the owning system.
- Power type and approved replaceable accessories.
- Operational state: available, assigned to room, requested, under inspection, out of service, removed, or retired.
- Last inspection and next due date where a policy exists.
- Manufacturer instructions and safety notices as controlled reference documents.

The module is not a general asset ledger or stock ledger. Asset ownership and lifecycle remain with 0015; consumable and spare-part stock remains with 0017 Inventory and Warehouse Management.

## 5. Guest-facing experience

Authorized staff may:
- Confirm whether a scale is available in a particular room.
- Respond to a guest request for a temporary or replacement scale.
- Provide approved, plain-language instructions supplied or validated by the manufacturer/property.
- Explain that availability is subject to property confirmation.
- Record fulfilment, collection, or an unresolved request.

Do not promise availability before checking the room/property register. Do not provide medical, nutritional, weight-loss, or diagnostic advice through this module. Requests for clinical or wellness assistance follow the separately governed 0058 process.

## 6. Inspection, cleaning, and maintenance

Operational checks may cover:
- Physical stability, level placement, feet, casing, and visible damage.
- Display, buttons, power, battery compartment, and approved power accessories.
- Manufacturer-prescribed functional checks using a controlled test procedure.
- Cleaning suitability and any restrictions specified by the manufacturer.
- Calibration or accuracy verification only where required by the equipment type, manufacturer, or an approved property policy.

Never invent a tolerance, calibration interval, test weight, electrical rating, or safety threshold. Such values must come from manufacturer documentation or a qualified property-approved procedure.

Maintenance work orders, technical diagnosis, repair, and return-to-service authorization belong to 0015. Electrical/network infrastructure issues may be referred to 0029 or 0026 as appropriate. Housekeeping 0019 owns room cleaning and readiness coordination; this module does not replace its checklists.

## 7. Safety and suitability

- Equipment must be placed on a stable, dry, suitable surface in accordance with manufacturer instructions.
- Damaged, unstable, wet, exposed-battery, or otherwise unsafe equipment must be removed from guest use and marked out of service.
- Battery replacement and disposal follow manufacturer and property safety procedures.
- Do not make claims that a device is medically certified, clinically accurate, or suitable for diagnosis unless independently documented and approved.
- Do not imply that a scale is a medical device or that a property provides clinical monitoring.
- Any incident or injury is handled through Security and Safety 0021 and the applicable property incident procedure.

## 8. Roles and permissions

- Front Office / Guest Relations: view verified availability and coordinate guest requests.
- Housekeeping: confirm room presence, visual condition, cleaning coordination, and removal from room when instructed.
- Engineering / Maintenance: inspect, repair, verify, and authorize return to service.
- Inventory / Asset custodians: maintain references through the authoritative inventory and asset modules.
- Privacy / Security: review any proposed connected or smart equipment and its data flows.
- Platform administrators: configure the module; no implicit access to guest medical or measurement data is created because such data is out of scope.

All actions are permission-checked server-side and auditable. Access is limited by company/property/department scope. No role receives broader access merely because it can view another department's operational status.

## 9. Privacy, connectivity, and integrations

Default operation is equipment-register and service-request management only. No device pairing, guest-account integration, cloud telemetry, or reading ingestion is assumed.

Any future smart-device integration requires a separate documented approval covering:
- Exact device capabilities and data fields.
- Whether personal readings can be disabled at device level.
- Network and vendor data flows, hosting locations, retention, and deletion.
- Authentication, authorization, encryption, update lifecycle, and incident handling.
- A privacy impact assessment and security review under 0045.

A vendor or integration provider is not selected by this decision.

## 10. Reporting

Permitted operational reports include:
- Equipment counts by property and room category.
- Availability and out-of-service status.
- Inspection due dates and overdue inspections.
- Fault frequency, repair turnaround, and replacement history.
- Guest requests and fulfilment times.

Reports must not contain guest weight, BMI, body composition, or inferred health metrics.

## 11. Boundaries and non-goals

- 0058 Guest Medical & Wellness Services coordinates approved medical/wellness assistance; this module is not a clinical record or monitoring system.
- 0015 Asset and Maintenance Management owns asset lifecycle and maintenance work orders.
- 0017 Inventory and Warehouse Management owns stock and spare parts.
- 0019 Housekeeping and Room Readiness owns room cleaning and readiness.
- 0029 IT & Communications Management owns approved IT/network infrastructure.
- 0045 Information Security & Privacy Management governs security and privacy controls.
- 0107 owns bathroom toiletries and consumable amenities, not scales.
- This module does not manage gym or spa equipment, staff health screening, medical weighing, or public fitness services.
- No guest measurement data, medical diagnosis, native mobile application, or unapproved third-party device integration is included.

## 12. Pilot questions to resolve before implementation

1. Which pilot room types, if any, will actually provide bathroom scales?
2. Are scales property-owned, centrally procured, or supplied only on request?
3. Which manufacturer-approved inspection and cleaning instructions apply?
4. Is any smart-connected model being considered? If so, it requires a separate privacy/security decision before procurement or integration.
5. Who is authorized at each pilot property to approve removal, replacement, and return to service?

## 13. Acceptance principles

The decision is considered faithfully implemented only if:
- The register reflects verified equipment and actual room assignment.
- Staff can check availability and coordinate requests without promising unverified stock.
- Faulty equipment can be taken out of service and routed to the owning maintenance workflow.
- Inspection and calibration requirements are based on authoritative instructions, not invented defaults.
- No guest measurement or health metric is collected, stored, transmitted, or reported.
- Property-scoped server-side permissions and audit trails apply.
- All user-facing functions remain within the single responsive Web Application.

## 14. Approval boundary

This document records an approved product/design decision only. It does not authorize database schema changes, migrations, implementation, device procurement, vendor contracts, external integrations, production changes, or deployment. Each requires its own reviewed plan and explicit approval.
