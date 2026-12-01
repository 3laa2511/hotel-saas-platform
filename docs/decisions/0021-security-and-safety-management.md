# Decision 0021 — Security and Safety Management

- Status: Approved for product blueprint
- Scope: Company-wide, with property-level execution
- Delivery: Web application only; responsive browser interfaces, no separate mobile application
- Implementation status: Design decision only; no schema, migrations, integrations, or production changes authorized

## Decision

The platform will include a centralized Security and Safety Management module for the operating company and its properties. Head Office can define policies, oversee incidents and compliance, and review cross-property reports. Each property manages its local security and safety operations within assigned permissions.

The module is an operational system of record and workflow layer. It is not, by default, a video surveillance platform, access-control hardware replacement, emergency dispatch service, or certified life-safety system.

## Functional scope

### 1. Incidents, reports, and investigations
- Record security, safety, injury, damage, theft, disturbance, near-miss, and other configurable incident types.
- Capture time, property, location, people involved where appropriate, reporter, severity, description, evidence/attachments, immediate actions, and follow-up.
- Support draft, submitted, triaged, under investigation, action required, resolved, and closed states, configurable by incident type.
- Assign owners, due dates, escalation paths, corrective/preventive actions, and review/closure authority.
- Preserve a complete, append-only audit history of status changes, edits, assignments, and access to restricted records.
- Restrict sensitive incident details to authorized roles; do not expose all reports to all property staff.

### 2. Emergency and response coordination
- Maintain property-specific emergency contacts, escalation trees, response roles, assembly points, and emergency procedures.
- Record emergency drills, attendance, outcomes, observations, and corrective actions.
- Provide quick access to approved procedures and contact information from the relevant web workspace.
- The platform does not replace calling local emergency services or approved on-site emergency procedures.

### 3. Visitor, contractor, and supplier access records
- Register visitors and external personnel where the property policy requires it.
- Record host, purpose, organization, arrival/departure, permitted area, approval, and relevant notes.
- Support temporary access requests and approval workflows for restricted areas.
- Collect only the minimum personal information needed for the stated operational purpose, with configurable retention and restricted access.
- No assumption of national-ID scanning, biometric capture, or automated identity verification.

### 4. Restricted areas, keys, and access credentials
- Maintain a configurable list of restricted areas and authorized roles/persons.
- Record key/card/device issuance, return, loss, replacement, and custody handovers.
- Record access exceptions and approvals where the underlying access system does not provide an integration.
- Integrations with door locks, card systems, turnstiles, or access-control vendors are optional future integrations; no hardware brand or protocol is assumed.
- Do not treat a manual register as proof that a physical door was electronically secured.

### 5. CCTV and security equipment register
- Maintain an inventory of cameras, recorders, alarms, radios, emergency lighting, fire extinguishers, and other security/safety equipment as applicable.
- Track asset location, ownership/custody, status, maintenance, inspection dates, faults, and supporting documents.
- Link to existing CCTV/access-control systems only where a supported and approved integration exists.
- No default live video streaming, video storage, facial recognition, audio surveillance, or automated person tracking in this module.
- Any future video integration must undergo separate privacy, legal, security, vendor, and data-residency review.

### 6. Fire and life-safety inspections
- Maintain registers and inspection schedules for fire extinguishers, alarms, detectors, emergency exits, evacuation signage, emergency lighting, and other property-specific equipment.
- Support configurable checklists, results, defects, photographs/documents, responsible persons, corrective actions, and re-inspection.
- Track due, overdue, failed, and completed inspections.
- Inspection templates and intervals must be validated against the applicable jurisdiction, qualified safety professionals, and property requirements; the platform will not invent compliance rules or certify compliance.

### 7. Patrols and security rounds
- Support configurable patrol routes/checkpoints, schedules, assigned staff, completion logs, exceptions, and supervisor review.
- Checkpoint confirmation may use a browser-based QR/code or manual confirmation where appropriate.
- No continuous employee location tracking is implied. Any location-based feature requires a separate, explicit policy and legal/privacy review.

### 8. Safety observations and corrective actions
- Allow authorized staff to report hazards, unsafe conditions, near misses, and suggestions.
- Assign risk/severity, responsible owner, target date, mitigation, and verification.
- Link corrective actions to incidents, inspections, assets, maintenance work orders, and training records where relevant.

### 9. Training and readiness
- Track required security/safety training, drills, acknowledgements, certifications, and expiry dates where applicable.
- Link to the HR learning and training module without duplicating employee master records.
- Training requirements and validity periods remain configurable and jurisdiction-dependent.

### 10. Reporting and oversight
- Dashboards and reports by company, property, incident category, severity, status, location, response time, overdue actions, inspection compliance, equipment faults, and drill outcomes.
- Cross-property comparison for authorized Head Office users.
- Export and print reports according to permission and data-classification rules.
- Metrics must have documented definitions; avoid using raw incident counts alone as a performance measure that could discourage reporting.

## Roles, approvals, and audit

- Use the platform's existing company/property/department scope and role-permission model.
- Separate reporting, investigation, approval, corrective-action execution, and closure where risk warrants.
- Sensitive records (including injuries, allegations, investigations, and visitor details) require narrower permissions and access auditing.
- Emergency access, if provided, must be narrowly scoped, justified, time-limited where possible, and audited.
- Retention, legal holds, deletion, and disclosure must follow approved company policy and applicable law.
- Evidence files must use private storage and authorized access; no public or guessable file URLs.

## Web-only delivery

All functions will be delivered inside the same responsive web application. Security staff, supervisors, and Head Office users will use role-specific browser workspaces on desktop, tablet, or mobile browser. No native iOS/Android application is part of the product scope.

## Integrations and boundaries

- Reuse the central Document Management, Asset & Maintenance, HR, and approval workflow modules.
- External CCTV, alarm, door-access, visitor kiosk, and emergency notification integrations are not assumed and require separate technical and security assessment.
- The platform is not a substitute for certified fire systems, emergency services, statutory inspections, or trained on-site personnel.

## Open decisions before implementation

1. Applicable operating jurisdictions and legal requirements for each property.
2. Which incident categories and severity/escalation matrix the company will use.
3. Visitor registration policy and the minimum data collected.
4. Restricted-area definitions, key/card custody rules, and approval authority.
5. Existing CCTV, alarm, fire-safety, and door-access vendors and whether integrations are required.
6. Patrol/checkpoint workflow and whether QR confirmation is acceptable.
7. Inspection checklists, schedules, competent reviewers, and evidence requirements.
8. Incident evidence retention, privacy, legal hold, and disclosure policy.
9. Emergency contacts, response plans, drill cadence, and responsibility matrix.
10. Which security/safety KPIs are meaningful and how they should be interpreted.

## Consequences

This decision establishes the module's product boundaries and functional direction. It does not authorize implementation, vendor procurement, hardware changes, production integrations, legal compliance claims, or database migrations. Those require later design decisions and explicit approval.
