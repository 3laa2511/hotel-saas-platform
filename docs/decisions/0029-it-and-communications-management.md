# Decision 0029 — IT and Communications Management

- Status: Approved for product blueprint
- Scope: Central IT governance with property-level IT operations
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, network changes, account provisioning, external integrations, or production changes authorized

## Decision

The platform will include an IT and Communications Management module to govern, inventory, support, and report on the technology and communications environment across the company's managed properties. Head Office IT will oversee standards, architecture, security baselines, shared services, vendors, licenses, and portfolio-wide reporting. Property-level IT staff or designated service providers will handle local support, equipment, connectivity, and operational requests within assigned permissions.

The module will cover IT assets and services such as computers, servers, printers, network equipment, internet circuits, Wi-Fi, telephony, approved software, business systems, and technical support. It will complement, not replace, the platform's identity/access controls, Asset Management, Security & Safety, and Finance modules.

## Functional scope

### 1. IT asset and configuration register
- Maintain records for computers, laptops, tablets, printers, scanners, servers, network switches, routers, firewalls, wireless access points, telephony equipment, UPS devices, and other approved IT equipment.
- Track asset identifier, serial number, model, manufacturer, property, building/location, assigned department or custodian, owner, warranty, purchase reference, lifecycle status, and support details.
- Link physical assets to the central Asset & Maintenance module rather than creating duplicate asset records.
- Maintain configuration items and relationships such as device-to-user, device-to-network, access point-to-switch, service-to-provider, and application-to-hosting environment where appropriate.
- Support assignment, handover, return, repair, loan, replacement, retirement, and secure disposal workflows.
- Restrict sensitive infrastructure details, network diagrams, credentials, and security configurations to authorized IT roles.

### 2. Network, internet, and Wi-Fi management
- Maintain an inventory of internet circuits, service providers, bandwidth/service commitments, account references, contract dates, support contacts, and property locations.
- Record network sites, equipment, logical segments, VLAN references, subnets, Wi-Fi networks/SSIDs, access points, and high-level topology documentation where appropriate.
- Track guest Wi-Fi and staff/corporate Wi-Fi as separate service categories with distinct security and access policies.
- Record availability incidents, outages, degraded performance, provider tickets, maintenance windows, and restoration details.
- Support periodic connectivity checks and manually recorded performance observations; automated monitoring requires separate integration and security decisions.
- Do not store Wi-Fi passwords, shared secrets, private keys, or other reusable credentials in ordinary inventory fields or broadly accessible documents.

### 3. IT services and service catalogue
- Maintain a catalogue of IT services provided centrally or by each property, including connectivity, Wi-Fi, endpoint support, printing, business application access, telephony, meeting-room technology, and approved hosted services.
- Define service owner, supported properties/departments, support hours, request channels, priority definitions, and service expectations.
- Record planned maintenance and service interruptions and communicate them to affected teams through approved channels.
- Distinguish an IT service from its supporting asset, vendor contract, support ticket, and financial expense.

### 4. Help Desk and technical support
- Provide a centralized IT Help Desk with property-aware ticket queues and local assignment.
- Support incidents, service requests, access requests, problems, and approved change requests as distinct ticket types.
- Capture requester, affected user/property/department, service or asset, impact, urgency, priority, description, attachments, assignment, status, timestamps, and resolution.
- Support configurable workflows such as new, acknowledged, assigned, in progress, waiting for user/vendor, resolved, closed, and reopened.
- Provide comments, internal notes, work logs, linked incidents, related tickets, escalation, and knowledge articles.
- Track response and resolution targets, SLA breaches, backlog, reopen rates, recurring faults, and user feedback.
- Allow authorized staff to raise requests through the same responsive web application; no separate support mobile app is included.
- Do not expose internal troubleshooting notes or sensitive security details to ordinary requesters.

### 5. Problem, change, and release management
- Link recurring incidents to problem records for root-cause analysis and preventive action.
- Maintain controlled changes for network, endpoint, server, software, and business-system configurations.
- Record change owner, scope, risk/impact assessment, affected properties/services, implementation plan, rollback plan, approvals, maintenance window, test evidence, and outcome.
- Support emergency changes with documented justification and retrospective review.
- Track software releases and configuration changes where useful.
- Changes to production infrastructure require appropriate authorization and must not be executed merely because a ticket is approved.

### 6. User accounts and access coordination
- Provide workflows for requesting, approving, provisioning, changing, suspending, and deprovisioning access to approved business systems.
- Link requests to the employee lifecycle and role assignments managed by HR and the platform's central identity/access model.
- Support joiner, mover, and leaver checklists, temporary access with expiry, periodic access reviews, and confirmation of returned equipment.
- Distinguish an employee record, platform user account, third-party application account, and technical service account.
- Keep authentication secrets, passwords, MFA recovery codes, API keys, and tokens out of tickets and general-purpose records.
- Actual account provisioning or identity-provider integrations require separate approval and secure implementation design.
- IT support staff do not automatically receive permission to read business data or bypass application authorization.

### 7. Software, licenses, and subscriptions
- Maintain an inventory of approved software, license types, quantities, assigned users/devices, renewal dates, support contracts, and vendor references.
- Track entitlement allocation and reclaim licenses when users leave or no longer require access.
- Flag expired, unused, over-allocated, or soon-to-renew licenses for review.
- Link purchase orders, invoices, renewals, and costs to Procurement and Finance.
- Do not store license keys or credentials in broadly accessible records.
- License compliance status must be based on verified entitlement and usage evidence, not assumptions.

### 8. Telephony and internal communications
- Maintain records for PBX/IP-PBX systems, extensions, desk phones, approved softphone services, call queues, conference-room devices, and provider contracts.
- Map extensions to authorized staff, departments, properties, or service desks with effective dates.
- Track faults, availability, maintenance, provider incidents, and approved configuration requests.
- Support high-level call-service reporting only where lawful, authorized, and supported by the provider.
- Do not assume call recording, message-content capture, employee surveillance, or detailed call analytics are enabled.
- Any call recording or monitoring requires a separate legal, privacy, retention, and access-control decision.

### 9. Security operations coordination
- Track IT security incidents and coordinate response with the designated security/engineering roles.
- Record incident classification, affected systems, timeline, impact, containment actions, evidence references, recovery, lessons learned, and approvals.
- Link physical security incidents to Security & Safety Management where relevant.
- Support asset patching, vulnerability remediation, endpoint protection status, and backup review as controlled operational records when reliable evidence is available.
- Avoid storing exploit details, credentials, sensitive forensic evidence, or secrets in broadly accessible tickets.
- This module is not itself an endpoint detection, SIEM, vulnerability scanner, firewall manager, or security operations platform.

### 10. Backup, recovery, and continuity tracking
- Maintain an inventory of systems and data services requiring backup, responsible owners, backup schedule references, retention policy references, and recovery priorities.
- Record backup job outcomes or verified reports where an approved monitoring source exists.
- Track restore tests, recovery exercises, failures, corrective actions, and evidence.
- Link critical services to documented continuity and disaster-recovery plans.
- Define recovery objectives and retention only through approved business and technical continuity decisions.
- A recorded successful backup job must not be treated as proof of recoverability without restore testing.
- Do not expose backup locations, recovery secrets, or security-sensitive topology to unauthorized users.

### 11. Vendors, warranties, and IT contracts
- Maintain IT vendor and service-provider references, contacts, supported properties, contract scope, support entitlements, warranty details, renewal dates, and escalation paths.
- Track provider tickets and service-performance reviews.
- Link contracts and supporting documents to Document Management.
- Link procurement, invoices, payment status, and cost allocation to Procurement and Finance.
- Support vendor performance reporting without duplicating the supplier master or accounts payable records.

### 12. Monitoring, reporting, and dashboards
- Head Office dashboards: property IT service health, incident volume, SLA performance, recurring problems, asset lifecycle, license renewals, internet outages, backup evidence, and vendor performance.
- Property dashboards: open tickets, local assets, connectivity issues, upcoming maintenance, assigned tasks, and service availability.
- IT operations dashboards: change calendar, problem backlog, security incident references, access requests, and recovery-test status.
- Distinguish manually entered observations, provider-reported status, imported data, and live monitoring data.
- Show freshness and source of monitoring information; stale or missing telemetry must not appear as healthy.
- Restrict sensitive infrastructure and security reporting to authorized roles.

### 13. Documentation and knowledge base
- Maintain approved network diagrams, operating procedures, troubleshooting guides, device manuals, service runbooks, recovery instructions, and vendor support references.
- Use the central Document Management module for file storage, permissions, versioning, retention, and audit.
- Provide searchable knowledge articles with owner, audience, review date, and version.
- Keep secrets and privileged recovery material in an appropriately approved secrets-management solution, not in ordinary knowledge articles.

### 14. Web-only delivery
All IT and Communications Management functions will be delivered in the same responsive web application. Head Office and property teams may use desktop, tablet, or mobile browsers to submit and manage tickets, inspect assigned assets, review service status, and complete authorized workflows. No native iOS/Android application is part of the product scope.

## Core data and workflow rules

- Physical IT assets remain owned by Asset Management; ITSM configuration records may reference those assets but must not create duplicate asset identities or stock balances.
- Employee identities and platform roles remain owned by HR and the central identity/access model; this module coordinates requests and evidence rather than creating a parallel authorization engine.
- Vendor master, purchase orders, invoices, payments, and accounting entries remain owned by Procurement and Finance.
- A support ticket, security incident, change request, problem record, and asset record are distinct records with explicit links.
- Access requests require authorized approval and auditable provisioning evidence; ticket ownership alone does not grant access.
- Production changes require risk review, approval, implementation evidence, and rollback planning as appropriate.
- Monitoring data must identify its source, timestamp, and freshness; missing data is not proof of normal operation.
- Secrets, credentials, and sensitive security evidence must never be placed in ordinary ticket fields or broadly accessible documents.
- All assignment, status, configuration, access, and approval changes must preserve an audit trail.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Define central IT administrators, property IT/support staff, service desk agents, system owners, security reviewers, approvers, and ordinary requesters.
- Separate request, approval, provisioning, review, and verification responsibilities for sensitive access and production changes.
- Restrict network diagrams, security incidents, privileged system details, backup recovery information, and vendor credentials to authorized roles.
- Record actor, timestamp, affected property/service/asset, request or change reference, reason, approval, implementation result, and evidence reference.
- Support periodic access reviews and time-limited privileged access with explicit expiry and audit.

## Integrations and boundaries

- Integrate with HR for employee lifecycle, department assignments, and authorized role context.
- Integrate with Asset & Maintenance for IT equipment identity, custody, warranty, maintenance, and retirement.
- Integrate with Procurement and Finance for vendors, contracts, licenses, purchases, invoices, and costs.
- Integrate with Document Management for protected technical documentation and version history.
- Coordinate with Security & Safety Management for relevant incidents and physical security dependencies.
- Future connections to identity providers, endpoint management, network monitoring, Wi-Fi controllers, PBX systems, backup platforms, ticketing tools, and security monitoring services require separate vendor, API, security, privacy, and operational assessment.
- This module does not replace specialist monitoring, identity, endpoint management, backup, telephony, firewall, or cybersecurity platforms.

## Open decisions before implementation

1. Central IT organization, property support model, staffing, and outsourced support boundaries.
2. IT asset categories, inventory fields, discovery process, and asset lifecycle policy.
3. Network documentation scope, Wi-Fi security model, guest access, and connectivity standards.
4. Service catalogue, ticket types, priorities, escalation rules, support hours, and SLA definitions.
5. Problem, change, release, emergency-change, and maintenance-window policies.
6. Identity providers, account provisioning methods, MFA, access reviews, and privileged-access controls.
7. Approved software catalogue, license evidence, renewal workflow, and cost allocation.
8. Telephony architecture, extension policies, call-data scope, and any recording/monitoring requirements.
9. Security incident classification, response ownership, evidence handling, and retention.
10. Backup coverage, retention, restore testing, continuity priorities, and recovery objectives.
11. Monitoring sources, freshness requirements, alert thresholds, and provider integrations.
12. Vendor contracts, support entitlements, warranties, and escalation paths.
13. Technical documentation classification, secrets management, and access controls.
14. Applicable privacy, employment, telecommunications, cybersecurity, and data-retention requirements.

## Consequences

This decision establishes IT and Communications product scope only. It does not authorize implementation, schema changes, database migrations, network reconfiguration, account provisioning, production infrastructure changes, monitoring agent deployment, security tooling deployment, external integrations, or employee communications surveillance. Those require subsequent detailed decisions and explicit approval.
