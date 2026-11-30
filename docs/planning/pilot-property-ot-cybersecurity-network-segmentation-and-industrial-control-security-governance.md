# Pilot Property OT Cybersecurity, Network Segmentation & Industrial Control Security Governance

**Status:** Approved product and operational design decision  
**Scope:** Pilot-property operational technology (OT), building automation and industrial control security governance  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet and mobile  
**Implementation status:** Planning only; no network, controller, production, or application changes are authorized

## 1. Purpose and security objectives

Establish the security governance required before the hotel operating company connects, monitors, supports, or administers building operational technology (OT) through or alongside the hotel platform. The objective is to protect guest and staff safety, building availability, equipment integrity, operational continuity, and the confidentiality of credentials and operational information.

OT includes the systems that monitor or control physical processes, such as BMS installations, HVAC controllers, lighting control, pumps, generators, meters, lift monitoring interfaces, sensors, gateways, and associated engineering workstations. The actual scope must be established by a property survey; no equipment or connectivity is assumed.

The hotel platform is not an OT safety controller, engineering workstation, network firewall, or replacement for manufacturer-approved control systems. Cybersecurity controls must account for OT's distinct safety, deterministic operation, availability, and vendor-support constraints.

## 2. Governing principles

1. **Safety and availability first:** security actions must not create unsafe physical conditions or unplanned building outages.
2. **Segment by trust and function:** OT must not be treated as an extension of the ordinary corporate or guest network.
3. **Deny by default:** only documented, approved, necessary network flows and identities are permitted.
4. **Read-only integration by default:** monitoring access does not imply engineering or command privileges.
5. **Local autonomy:** physical systems must retain their designed local control and safe behavior if business IT or the platform is unavailable.
6. **Least privilege and separation of duties:** access is limited by role, property, system, task, time, and approved purpose.
7. **No unapproved remote access:** vendor and contractor access is disabled unless a specific, time-limited exception is approved.
8. **No unsupported security claims:** control effectiveness must be evidenced and periodically verified.
9. **Recoverability:** configurations, dependencies, and restoration procedures must be documented and tested by qualified personnel.
10. **Traceability:** access, changes, exceptions, incidents, and recovery actions must be attributable and auditable.

## 3. OT asset and dependency inventory

Before designing controls, establish a verified register of OT assets and dependencies. The register should reference the canonical Asset Management (0015) records and include:

- Property, building, floor, zone and physical location.
- System function and operational process supported.
- Asset, controller, panel, gateway, workstation, server, network device and field-device identities where present.
- Manufacturer, model, serial/reference, firmware/software version and support status when known.
- Business/operational owner, technical owner, support provider and emergency contact.
- Criticality, safety impact, availability impact and dependencies.
- Network zone, interface, connection path and approved data flows.
- Supported protocols and services, only after validation.
- Authentication method and identity ownership, without recording passwords or secrets.
- Backup/configuration status, recovery method and last verified date.
- Maintenance window, patch constraints and vendor support requirements.
- Lifecycle state, known vulnerabilities, exceptions and compensating controls.

Inventory must include dependencies such as engineering laptops, jump hosts, time sources, DNS or directory dependencies where applicable, remote support services, cellular links, cloud relays, backup media, and third-party maintenance connections. Unknown or unverified assets must be explicitly marked unknown and investigated; they must not silently be treated as safe.

## 4. Network segmentation and trust zones

A future property network design should establish separate trust zones based on operational function and risk. The following is a logical target model, not an approved physical network topology:

- **Guest network:** guest-owned devices and guest internet access; no route to OT or corporate management networks.
- **Corporate IT network:** ordinary business systems and managed staff endpoints.
- **OT supervisory zone:** BMS supervisory servers and approved monitoring services, where present.
- **OT control zones:** controllers, panels, engineering workstations and field-device networks grouped by system and risk.
- **Integration/DMZ zone:** controlled boundary services for approved exchange between OT and business applications.
- **Security management zone:** approved logging, monitoring, identity and administrative services, where technically suitable.
- **Vendor access boundary:** isolated, brokered and time-limited remote support path when specifically approved.

Segmentation requirements:

- Deny inter-zone traffic by default.
- Document each permitted source, destination, protocol, port, direction, purpose, owner and expiry/review date.
- Avoid flat OT networks and broad any-to-any rules.
- Do not bridge guest Wi-Fi, public networks, or unmanaged devices into OT.
- Restrict routing between OT zones; segment systems with different criticality or safety impact.
- Place integration components at a controlled boundary; do not expose controllers directly to the internet.
- Use firewalls or equivalent enforcement points managed by authorized network/security personnel.
- Review rules after system changes and remove obsolete access.
- Validate segmentation through an approved test plan that does not disrupt live control processes.

Specific IP ranges, VLAN IDs, firewall products, port lists, physical topology, and routing configuration remain subject to the property survey and separate network engineering approval.

## 5. Secure integration and data exchange

Any future BMS-to-platform connection must use a documented, bounded integration design.

- Prefer an intermediary gateway, broker, or DMZ service over direct application access to controllers.
- Define a minimum point/data allowlist and a clear business purpose for each field.
- Separate telemetry ingestion from administrative and command paths.
- Use authenticated, integrity-protected connections and supported secure protocols after compatibility and safety review.
- Avoid legacy cleartext protocols across trust boundaries; where legacy equipment cannot support modern protections, isolate it and document compensating controls.
- Restrict service identities to the required assets, points, operations and properties.
- Rate-limit and validate incoming data; treat device payloads as untrusted input.
- Use durable event identifiers, replay protection where supported, bounded retries and reconciliation.
- Ensure platform or integration compromise cannot provide unrestricted access to control networks.
- Record the data-flow diagram, endpoints, owners, protocol versions, trust assumptions and failure modes.

No vendor, gateway, protocol, cloud service, or integration provider is selected by this decision.

## 6. Identity, authentication and privileged access

Access must be uniquely attributable. Shared administrator accounts are prohibited except for a documented technical exception with compensating controls and explicit ownership.

Required governance:

- Unique named identities for staff, engineers, administrators and contractors wherever supported.
- Separate ordinary user, maintenance, engineering and administrative accounts.
- MFA for remote and privileged access where supported; stronger controls for high-impact systems.
- Role- and property-scoped authorization, with system-level restrictions for sensitive equipment.
- Just-in-time or time-bounded elevation for exceptional tasks where feasible.
- Approval before granting privileged access; periodic access recertification.
- Immediate revocation when employment, contract, role or approved support window ends.
- Controlled emergency/break-glass accounts, with secure custody, alerting, post-use review and rotation.
- No secrets in source code, ordinary documents, tickets, chat messages, screenshots, logs or application database fields.
- Credentials stored in an approved managed secret vault or equivalent protected mechanism, subject to separate selection and approval.
- Session timeouts, endpoint controls and access logging appropriate to the equipment and operational constraints.

Platform Super Admin privileges do not automatically confer rights to administer OT, alter building configurations, or operate physical equipment.

## 7. Engineering workstations and endpoint security

Engineering workstations and laptops can provide a path into critical control environments and require explicit governance.

- Maintain an approved device inventory and named custodian.
- Use dedicated, managed engineering endpoints for OT administration where feasible.
- Do not use guest devices or ordinary unmanaged personal laptops for OT access.
- Restrict removable media and file transfer; scan and validate approved media before use.
- Control software installation, engineering tools, licenses and configuration utilities.
- Apply endpoint protection compatible with vendor requirements and OT performance constraints.
- Disable unused interfaces and services where safe and technically approved.
- Maintain secure screen locking, physical custody and session records.
- Use a controlled process for transferring vendor updates, firmware, project files and configuration backups.
- Test endpoint security changes before applying them to systems where compatibility or availability may be affected.

No specific endpoint-security product or device-management vendor is selected.

## 8. Vulnerability, patch and firmware management

OT patching must be risk-based and coordinated with qualified engineering owners. Applying IT patch schedules blindly to controllers or supervisory systems may create operational or safety risks.

The process should include:

1. Identify affected asset, version, exposure, exploitability and operational role.
2. Review manufacturer advisories and support status.
3. Assess safety, availability, compatibility and dependency impact.
4. Determine whether patching, configuration change, isolation, monitoring or another mitigation is appropriate.
5. Obtain approval from system owner, OT engineering and IT/Security as required.
6. Test in a representative non-production environment or approved test window when possible.
7. Back up relevant configurations and establish rollback/recovery steps.
8. Schedule a controlled maintenance window and notify affected teams.
9. Verify function, safety interlocks, alarms and monitoring after the change.
10. Record evidence, residual risk, deferrals and next review date.

Unsupported or end-of-life equipment must be recorded as a risk with an owner, compensating controls and a remediation or replacement plan. No automatic patching, firmware deployment, vulnerability scanning that may destabilize equipment, or production change is authorized by this decision.

## 9. Secure vendor and contractor access

Third-party support is a high-risk trust relationship and must be exceptional, not permanently open.

Every approved session requires:

- Named vendor organization and individual.
- Verified business need, affected systems and property.
- Named internal sponsor and accountable system owner.
- Scope-limited account and minimum permissions.
- Approval by OT owner and IT/Security; Safety/Engineering review where the work could affect safety or physical operation.
- Defined start and expiry time.
- Approved access route through a controlled boundary or supervised jump environment.
- Session logging and, where legally and operationally appropriate, session recording under an approved policy.
- Supervision for high-impact activities.
- Prohibition on unapproved subcontractor access or credential sharing.
- Revocation immediately after the approved work window.
- Post-session review, change evidence and confirmation that temporary accounts, tunnels and rules are closed.

Vendor access must not bypass local safety procedures or permit unapproved commands. Emergency vendor access must follow a documented break-glass process and retrospective review. No standing vendor tunnel or default persistent remote access is authorized.

## 10. Monitoring, logging and threat detection

Monitoring should provide security visibility without imposing unsafe load or intrusive inspection on fragile OT devices.

Collect, where supported and proportionate:

- Network boundary allow/deny events.
- Remote access requests, approvals, session starts/ends and identity.
- Privileged logins and failed authentication.
- Configuration and access-control changes.
- New or unexpected assets, connections and services.
- Integration gateway health, telemetry freshness and failures.
- Security events from supported controllers and supervisory systems.
- Vendor sessions and file-transfer records.
- Backup job outcomes and restoration-test evidence.
- Incident and exception records.

Use passive or low-impact monitoring approaches where active scanning could disrupt equipment. Any active discovery or vulnerability assessment must be planned, approved, scoped, and validated as safe for the specific environment.

Logs should use consistent time sources where feasible, be protected from unauthorized alteration, have documented retention and access rules, and avoid recording credentials or unnecessary guest/staff personal data. Detection rules must distinguish security alerts from ordinary process alarms; the BMS alarm lifecycle remains governed by the BMS/Facilities capability.

## 11. Backup, configuration integrity and recovery

Identify what must be recoverable for each OT system, including controller logic or project files where export is supported, supervisory configurations, network/firewall rules, gateway settings, point mappings, certificates, licenses, engineering files and documentation.

- Establish an owner, approved backup method, frequency and retention for each configuration class.
- Protect backups from unauthorized modification and ransomware; maintain appropriately isolated or immutable copies where feasible.
- Encrypt backups and control access to keys and restore media.
- Record versions, timestamps, source equipment and validation status.
- Test restoration using a safe test environment or manufacturer-approved procedure.
- Define recovery dependencies, required tools, licenses, vendor support and replacement hardware.
- Preserve known-good configurations before approved changes.
- Verify safety and operational function after restoration.
- Do not assume a database backup alone can restore a physical control system.
- Do not restore or overwrite live controller configurations without qualified authorization and an approved recovery plan.

Detailed backup targets, retention periods, RTO/RPO and recovery priorities remain to be determined through the wider continuity design and property-specific assessment.

## 12. Change management and configuration integrity

All changes affecting OT network paths, firewall rules, accounts, firmware, software, controller configuration, integration mappings, alarms or remote access must follow a controlled process.

A change record should include:

- Request, business reason and affected assets/zones.
- Technical owner and operational owner.
- Risk assessment, safety impact and dependency review.
- Security review and required approvals.
- Planned maintenance window and communications.
- Baseline configuration and verified backup.
- Test and acceptance criteria.
- Rollback or safe fallback procedure.
- Execution evidence, observed result and post-change verification.
- Updated diagrams, asset records, point lists and vendor documentation.
- Closure, residual risk and lessons learned.

Emergency changes must be limited to what is necessary to address the incident, documented as soon as practicable, and reviewed afterward. No unapproved remote or automated configuration changes are permitted.

## 13. Incident response and OT-specific coordination

Security incidents involving OT may affect physical safety, guest services, building availability, and business continuity. Response must be coordinated among IT/Security, Facilities/Engineering, Maintenance, Safety, property management, and qualified vendors.

Potential scenarios include ransomware, unauthorized remote access, compromised engineering workstation, malicious or accidental configuration change, loss of monitoring, gateway compromise, unexpected network connection, credential theft, vendor compromise, and suspected manipulation of telemetry or control logic.

Incident procedure should define:

- Detection, reporting and severity assessment.
- Named incident lead and OT technical lead.
- Safety-first triage and escalation.
- Evidence preservation that does not delay immediate safety actions.
- Containment decisions approved by qualified OT personnel.
- Safe isolation of affected IT/integration paths without blindly disconnecting equipment needed for safe operation.
- Manual/local operating fallback and communication to affected departments.
- Vendor/manufacturer escalation and evidence handling.
- Recovery from known-good configurations and validation before return to service.
- Guest/staff communications and privacy/legal escalation where applicable.
- Post-incident review, root-cause analysis, corrective actions and control improvements.

Do not automatically shut down, reboot, isolate, or change a physical controller in response to a cyber alert. Such actions require a system-specific safe procedure and authorized qualified decision-maker.

## 14. Physical security and environmental protection

OT panels, control rooms, network cabinets, engineering workstations, server rooms and backup media require physical access controls proportionate to criticality.

- Maintain an access-authorized list and review it periodically.
- Restrict keys, cards and cabinet access to approved roles.
- Record visitor and contractor access to sensitive areas.
- Protect panels and network ports from casual or unauthorized connection.
- Secure equipment against environmental hazards, power interruption and tampering as appropriate.
- Protect removable backup media and engineering tools.
- Coordinate physical access with Security and Safety procedures.
- Do not obstruct emergency exits, fire equipment, service access or safe working clearances.

CCTV or other surveillance is not introduced by this decision; any existing surveillance remains subject to separate policy and privacy governance.

## 15. Roles and accountability

- **Property management:** accountable for property-level operational risk acceptance within delegated authority and resourcing.
- **Facilities/Engineering system owner:** owns equipment function, operating limits, technical inventory, maintenance and safe operating procedures.
- **IT/Security:** owns IT/OT boundary security, identity controls, network policy, security monitoring, vulnerability coordination and cyber incident leadership.
- **Maintenance:** supports approved field work, defect handling, work orders and verification; does not gain engineering privileges by default.
- **Safety function:** reviews safety implications, emergency arrangements and changes that could affect life-safety or egress.
- **Platform team:** secures the application and approved integration services; does not administer physical controllers by virtue of platform access.
- **Platform Super Admin:** manages platform-level configuration and support, not property OT authorization.
- **Vendor/contractor:** operates only within the approved scope, identity, time window and supervision conditions.
- **Internal Audit/Compliance:** independently reviews evidence, exceptions, access and control effectiveness.

The same individual should not request, approve, execute and independently verify a high-impact change where separation is practicable. Exceptions require documented rationale and compensating review.

## 16. Risk register, exceptions and assurance

Maintain a property-specific OT security risk register linked to assets and remediation actions. Record risk description, affected assets, threat scenario, likelihood/impact assessment method, existing controls, evidence, residual risk, owner, treatment, due date and review.

Exceptions must specify:

- Exact asset, zone, flow, account or control affected.
- Reason and business necessity.
- Risk and compensating controls.
- Approver and accountable owner.
- Start date, expiry date and review frequency.
- Exit/remediation plan.
- Evidence of closure.

Exceptions must not silently become permanent. High-risk residual exposure must be escalated to the appropriate management and safety authority. No universal risk score, compliance certification, or regulatory status is assumed.

Assurance activities may include access reviews, firewall-rule reviews, vendor-access reviews, backup restoration tests, incident exercises, configuration-baseline checks, and evidence-based audits. Testing must be planned to avoid disruption to live OT operations.

## 17. Pilot readiness gates

Before any OT network or platform integration is considered for the pilot:

1. Complete and validate the OT asset and dependency inventory.
2. Identify accountable property, engineering, IT/Security and Safety owners.
3. Document the current network and data-flow topology, including unknowns.
4. Classify assets by criticality, safety impact and support status.
5. Approve a target segmentation and boundary design through qualified network/OT review.
6. Approve a minimum data-flow and point allowlist for the specific use case.
7. Verify identity, privileged access, secret management and vendor-access procedures.
8. Establish logging, incident escalation and safe local fallback.
9. Establish backup/configuration recovery evidence and test approach.
10. Complete vulnerability and end-of-life review with documented treatments.
11. Test security controls in a safe environment or approved window.
12. Record residual risks and obtain formal property acceptance.

A readiness review is not permission to connect to production. Any live connection requires separate written authorization, an approved implementation plan, change window, rollback procedure and post-connection verification.

## 18. Dependencies and ownership boundaries

This governance complements the following approved domains:

- **0015 Asset & Maintenance Management:** canonical asset identities, maintenance plans and work orders.
- **0021 Security & Safety Management:** physical security, safety incidents and emergency procedures.
- **0026 Facilities & Energy Management:** facilities, utility systems, meters and operational performance.
- **0029 IT & Communications Management:** network topology, endpoints, identity, IT operations and security support.
- **0041 Integrations & API Management:** application integration contracts, service identities, API scopes and integration reliability.
- **0044 Backup, Disaster Recovery & Business Continuity:** enterprise recovery and continuity governance.
- **0045 Information Security & Privacy Management:** enterprise security policies, privacy, risk and incident governance.
- **BMS and Smart Facilities Governance:** system inventory, monitoring, command boundaries, local autonomy and commissioning controls.

Each source domain remains authoritative for its own records. This document does not create a second asset, maintenance, finance, safety-incident, or identity ledger.

## 19. Explicit exclusions and authorization boundary

This decision does not:

- Select or procure firewalls, switches, gateways, endpoint tools, SIEM, vaults, remote-access products, or other vendors.
- Define actual IP addresses, VLANs, firewall rules, port lists, credentials, network diagrams or production configurations.
- Assert that any particular OT system, protocol, asset or security control exists at the pilot property.
- Authorize active scanning, penetration testing, vulnerability exploitation, red-team activity or disruptive testing on live OT.
- Authorize vendor remote access, persistent tunnels, or third-party accounts.
- Authorize controller, PLC, BMS, elevator, generator, pump, lighting, HVAC or other physical-system commands.
- Authorize connection to a live OT network or production BMS.
- Authorize procurement, installation, field changes, patching, firmware updates, account creation, firewall changes or configuration changes.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

Each operational activity requires a separate scoped plan, qualified accountable owners, safety/security review, change approval, and explicit authorization.

## 20. Decision summary

The pilot-property OT security posture must be based on verified asset and dependency inventory, segmented trust zones, deny-by-default network flows, tightly governed identities and privileged access, controlled vendor support, safe vulnerability and patch management, passive/low-impact monitoring, recoverable configurations, coordinated incident response, and documented assurance.

Read-only monitoring remains the default integration posture. Local safe operation must remain independent of the hotel platform. No live OT connection, remote access, active testing, physical command, or production change is authorized by this decision.