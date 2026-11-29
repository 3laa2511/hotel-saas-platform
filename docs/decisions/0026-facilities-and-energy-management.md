# Decision 0026 — Facilities and Energy Management

- Status: Approved for product blueprint
- Scope: Central facilities oversight with property-level operations
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, IoT integrations, automation, or production changes authorized

## Decision

The platform will include a Facilities and Energy Management module for the operating company and its managed properties. Head Office will oversee portfolio-wide utility consumption, facilities performance, standards, and reporting. Each property will manage its own buildings, utility meters, readings, equipment, inspections, work requests, and operational follow-up within assigned permissions.

The module will support manual data entry as the baseline and allow future integration with meters, building-management systems (BMS), IoT sensors, and utility providers after separate technical, security, privacy, and commercial review. No specific device, protocol, or vendor is assumed.

## Functional scope

### 1. Property, building, and facility register
- Maintain a structured hierarchy of property, building, floor, zone, room/space, and facility area as appropriate.
- Register major facility systems and equipment such as HVAC, elevators, pumps, generators, boilers, lighting, water systems, and other property-specific assets.
- Link equipment to the central Asset & Maintenance module rather than creating duplicate asset records.
- Track location, operational status, capacity/specification, supplier, warranty, manuals, inspection requirements, and related documents.
- Support shared facilities and equipment serving multiple buildings or departments with configurable allocation references.

### 2. Utility accounts and meters
- Register electricity, water, gas, fuel, district cooling/heating, and other configurable utility types.
- Track provider/account reference, meter identifier, meter location, unit of measure, multiplier, tariff reference, billing cycle, and responsible property.
- Support main meters and submeters for buildings, floors, departments, outlets, or other approved cost centers.
- Record meter installation, replacement, rollover, calibration, and inactive periods with effective dates and history.
- Do not assume a particular utility provider, meter brand, or communication protocol.

### 3. Meter readings and consumption
- Support manual readings through responsive web forms, including reading date/time, value, unit, meter, source, staff member, and notes.
- Support controlled bulk import from approved spreadsheet/CSV templates, with preview, validation, duplicate detection, rejected-row feedback, and import history.
- Preserve original submitted readings and corrections with actor, reason, timestamp, and audit history.
- Calculate consumption from consecutive valid readings while handling meter rollover, replacement, multipliers, estimated readings, missing periods, and anomalous values through configurable rules.
- Distinguish actual, estimated, imported, and device-sourced readings.
- Flag negative, implausible, unusually high, stale, or out-of-sequence readings for review rather than silently accepting them.
- Support meter-reading schedules, overdue reminders, and supervisor verification.

### 4. Utility bills, tariffs, and cost tracking
- Record utility invoices, billing periods, provider, meter/account references, consumption, tariff components, taxes/fees, total amount, due date, payment status reference, and supporting documents.
- Link invoices and payments to Finance/AP; this module must not duplicate supplier balances or payment ledgers.
- Maintain effective-dated tariff references for analysis, subject to finance validation.
- Compare billed consumption and amount with meter readings and flag material discrepancies.
- Support estimated cost calculations where tariff data is available, clearly labeling estimates and assumptions.
- Do not assume currency, tariff, tax treatment, utility contract, or payment integration.

### 5. Consumption allocation and cost centers
- Analyze usage by property, building, meter, floor, department, outlet, and cost center where submetering or an approved allocation method supports it.
- Support documented allocation methods for shared meters, such as floor area, occupancy, operating hours, or another approved basis.
- Record allocation method, source data, effective period, and approval; never present allocated estimates as direct meter readings.
- Send approved cost allocations to Finance through traceable references.
- Avoid double-counting main-meter consumption and its submeter breakdown.

### 6. Energy and resource performance
- Provide dashboards for electricity, water, gas, and other tracked resources.
- Report consumption trends, cost trends, peak periods, consumption per occupied room/night, per guest, per area, and other approved normalized metrics.
- Allow comparisons across properties and periods with context for occupancy, weather, operating hours, property size, and data completeness where available.
- Track energy/resource targets and compare actual performance against approved targets.
- Distinguish measured values from estimates, allocations, and forecasts.
- Avoid ranking properties without accounting for differences in size, occupancy, climate, service level, and meter coverage.

### 7. Alerts and anomaly review
- Configure thresholds and anomaly rules for unusual consumption, suspected leaks, excessive overnight usage, meter inactivity, missed readings, and bill/read discrepancies.
- Create review tasks and assign owners with due dates, evidence, resolution notes, and escalation.
- Alerts are advisory and require human validation; they must not automatically shut down equipment or alter building controls.
- Keep rule versions, notification history, acknowledgements, and false-positive outcomes.

### 8. Facilities inspections and operational checks
- Configure recurring inspections for plant rooms, generators, HVAC, elevators, pumps, water tanks, lighting, and other facility systems.
- Provide checklists, schedules, results, defects, photographs/documents, responsible staff, supervisor review, and corrective actions.
- Link failed inspections to Asset & Maintenance work orders where appropriate.
- Track due, overdue, failed, completed, and deferred inspections with reasons.
- Inspection requirements and intervals must be validated against applicable law, manufacturer guidance, and qualified professionals; the platform does not certify regulatory compliance.

### 9. Facilities requests and maintenance coordination
- Allow authorized staff to report facility issues and service requests with location, category, urgency, description, and attachments.
- Route requests to property engineering/facilities teams and link them to the central Maintenance module.
- Track acknowledgement, assignment, work status, downtime, resolution, verification, and closure.
- Coordinate planned maintenance windows and service interruptions with affected departments.
- Preserve operational impact notes, such as rooms or areas unavailable, and link to Reservations/Housekeeping where relevant.
- Do not create a separate maintenance work-order source of truth.

### 10. Sustainability and resource initiatives
- Track approved initiatives such as lighting upgrades, HVAC optimization, water-saving measures, waste reduction, and renewable energy projects.
- Record baseline, target, expected savings, cost, implementation status, measured outcome, and evidence.
- Support emissions or sustainability metrics only when calculation factors, boundaries, and data sources are documented and approved.
- Do not claim verified environmental impact or certification without appropriate evidence and assurance.

### 11. Central and property dashboards
- Head Office dashboards: portfolio utility consumption/cost, property comparisons, high-usage alerts, overdue readings, facility availability, recurring faults, and target performance.
- Property dashboards: meter-reading tasks, bills, consumption trends, equipment inspections, open facility requests, and planned maintenance.
- Provide drill-down to source readings, invoices, equipment, inspections, and maintenance records for authorized users.
- Portfolio-level analytics do not automatically grant unrestricted access to supplier, financial, or staff personal data.

### 12. Web-only delivery
All facilities and energy functions will be delivered in the same responsive web application. Property teams may use desktop, tablet, or mobile browsers for meter readings, inspections, and issue reporting. No native iOS/Android application is part of the product scope.

## Core data and workflow rules

- Asset identity remains owned by Asset Management; maintenance work orders remain owned by Asset & Maintenance; supplier invoices and payments remain owned by Finance.
- Meter readings are immutable source events; corrections are appended with reasons and audit references rather than silently overwriting original submissions.
- Consumption calculations must retain the readings, units, multipliers, meter configuration, and calculation version used.
- Actual readings, estimates, allocations, and forecasts must be visibly distinguished.
- Shared-meter allocation must not double-count consumption.
- Alerts and anomaly detection create review workflows; they do not automatically control physical equipment.
- Historical readings, tariffs, bills, and calculation results must remain reproducible for audit.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Separate reading submission, verification, tariff changes, bill review, allocation approval, and facilities work closure where appropriate.
- Restrict utility account details, bills, equipment documents, and sensitive facility information to authorized users.
- Record actor, timestamp, source, reason, prior/new values, approval chain, and import batch where relevant.
- Require approval for changes to meter configuration, allocation methodology, and official reporting targets.

## Integrations and boundaries

- Integrate with Asset & Maintenance for equipment records, inspections, and work orders.
- Integrate with Finance for utility invoices, supplier balances, cost allocations, and payment references.
- Integrate with Reservations/Front Office for occupancy context and Housekeeping for room/area readiness where useful.
- Future integrations may include smart meters, BMS, IoT gateways, utility provider feeds, and building automation platforms, but require separate vendor/protocol assessment, authentication, network-security, data-quality, and failure-handling decisions.
- This module does not replace certified building controls, fire/life-safety systems, utility billing systems, or qualified engineering services.

## Open decisions before implementation

1. Property/building/floor/zone hierarchy and facility register requirements.
2. Utility types, meter ownership, meter inventory, units, multipliers, and reading cadence.
3. Meter-reading import formats and sample files from existing systems.
4. Rules for estimates, meter rollover/replacement, validation, and supervisor verification.
5. Utility providers, account structure, tariff components, billing periods, and currencies.
6. Submeter coverage and approved shared-meter allocation methods.
7. Energy/resource KPIs, normalization rules, baselines, and targets.
8. Alert thresholds, escalation paths, and responsible teams.
9. Facility inspection checklists, intervals, evidence, and qualified reviewers.
10. Maintenance coordination, downtime planning, and affected-room handling.
11. Required smart-meter/BMS/IoT integrations, vendors, protocols, and network architecture.
12. Sustainability/emissions methodology and evidence requirements, if required.
13. Data retention, security classification, export needs, and access boundaries.

## Consequences

This decision establishes Facilities and Energy product scope only. It does not authorize implementation, schema changes, database migrations, hardware procurement, building automation, IoT connectivity, utility-provider connections, production changes, or regulatory/environmental compliance claims. Those require subsequent detailed decisions and explicit approval.
