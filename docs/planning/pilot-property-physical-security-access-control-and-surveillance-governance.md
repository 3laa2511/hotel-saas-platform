# Pilot Property Physical Security, Access Control & Surveillance Governance

**Status:** Approved product and operational design decision  
**Scope:** Pilot-property physical security, identity-mediated access, keys, visitor management, guarding, CCTV governance and security incident coordination  
**Platform surface:** One responsive browser-based Web Application for desktop, tablet and mobile  
**Implementation status:** Planning only; no physical access-system connection, surveillance deployment, credential issuance, field change or production modification is authorized

## 1. Purpose

Define how the hotel operating company governs physical security across its properties while protecting guests, employees, contractors, visitors, property, information and operational continuity. The platform coordinates records, approvals, assignments, incidents and evidence. It is not a replacement for physical security staff, access-control panels, lock controllers, CCTV recorders, emergency procedures, or qualified security and privacy oversight.

The design must support different property types and layouts without assuming that every property has the same gates, entrances, cameras, guards, locks, restricted zones or security technology.

## 2. Scope and core principles

The capability may cover, where present and verified:

- Property perimeter, entrances, exits, reception and loading/service access.
- Public, guest-only, staff-only, restricted and high-security areas.
- Employee, contractor, supplier, visitor and authorized guest access processes.
- Physical keys, key cabinets, cards, mobile credentials where separately approved, and electronic lock systems.
- Visitor registration, host approval, temporary passes, escort requirements and check-out.
- Guard posts, patrol plans, checkpoints, handovers and incident reporting.
- CCTV inventory, camera coverage maps, recording systems, access to footage and export governance.
- Security incidents, investigations, evidence custody and corrective actions.
- Lost, stolen, compromised or unreturned keys and credentials.
- Security system availability, maintenance and vendor coordination.

Principles:

1. **Safety and lawful access first:** security restrictions must not obstruct emergency exits, evacuation, fire-service access or legally required accessibility.
2. **Least privilege:** access is limited to the minimum areas, time window and purpose.
3. **Identity and credential are distinct:** a person, their authorization, and the physical credential used are separate records.
4. **Human accountability:** access approvals, exceptions, footage viewing, exports and incident decisions are attributable.
5. **Privacy by design:** collect and retain only what is necessary for a defined, approved security purpose.
6. **No covert or excessive surveillance:** no facial recognition, emotion inference, audio surveillance or continuous personal tracking by default.
7. **Local resilience:** physical security and emergency egress must not depend solely on the hotel platform or internet connectivity.
8. **Evidence integrity:** records and exported footage must preserve provenance, access history and chain of custody.
9. **Property-specific configuration:** zones, access rules, retention and guard coverage must be verified for each property.
10. **No unverified compliance claims:** legal basis, signage, retention and access rules require jurisdiction-specific review.

## 3. Physical security zone model

Each property should maintain a versioned physical security zone register, aligned with approved site plans and actual conditions. Example zone categories include:

- Public areas: lobby, reception, public restaurants, event spaces and other publicly accessible facilities.
- Guest areas: accommodation floors, guest corridors and guest-only facilities.
- Staff operational areas: offices, housekeeping areas, kitchens, laundry and back-of-house circulation.
- Restricted operational areas: stores, workshops, loading areas, plant rooms and maintenance spaces.
- Sensitive areas: server/network rooms, finance records, HR records, key cabinets, control rooms and security offices.
- External/perimeter areas: vehicle gates, service yards, parking, boundary access and designated assembly areas.

For each zone, record:

- Stable zone identifier, name, building/floor/location and map reference.
- Classification and reason for restriction.
- Operational owner and approving authority.
- Authorized user groups and access conditions.
- Access points, doors, gates and associated devices.
- Escort, sign-in, PPE or other conditions where applicable.
- Hours or time windows, where justified.
- Emergency egress and fire/life-safety constraints.
- Review date, exception status and supporting evidence.

Zone classification is an access-governance concept; it must not override fire compartmentation, building design, accessibility or emergency egress requirements.

## 4. Person, authorization and credential lifecycle

Maintain distinct records for:

- **Person:** employee, contractor, supplier representative, visitor or other recognized individual, with minimum identity information required for the purpose.
- **Affiliation:** employer, department, host, supplier or contract relationship, where relevant.
- **Access authorization:** approved zones, permitted actions, schedule, purpose, sponsor and expiry.
- **Credential:** key, card, pass, token or other physical means used to present authorization.
- **Access event:** source-reported grant/deny event or manual security record, with timestamp and provenance.

Lifecycle states should support requested, pending approval, approved, active, suspended, expired, revoked, returned and disputed. The system must not equate an active employee account with physical access entitlement.

Controls include:

- Access granted only after appropriate approval and identity checks under approved policy.
- Role- and property-scoped entitlements, with explicit zone restrictions.
- Effective start/end times and periodic recertification.
- Immediate review and revocation following termination, contract end, role change, lost credential or security incident.
- Temporary and emergency access with explicit scope, reason, approver and expiry.
- Separate authorization for sensitive areas and high-impact access.
- No automatic access based solely on job title, shared email, or a platform administrator role.
- No credential secrets, PINs, cryptographic keys or master-key codes stored in ordinary profile fields or logs.

Access provisioning and revocation must be performed through the approved physical access system and its authorized operators; a platform record alone does not prove a door configuration changed.

## 5. Employee and contractor access

Employee access should follow HR employment and role lifecycle records, but physical access remains a separately approved entitlement.

- HR remains the source of truth for employment status and organizational assignment.
- Department/property management proposes required access based on job duties.
- Security or the designated access authority reviews and approves zone permissions.
- Sensitive areas require additional approval and may require dual authorization.
- Temporary duty changes and cross-property assignments have explicit dates and scope.
- Termination, suspension, transfer, leave or contract end trigger a review, not an unverified assumption that credentials have been disabled.
- Contractor access is linked to an active contract, sponsor, work order or approved visit where applicable.
- Contractor access is restricted to work areas and approved hours, with escort requirements determined by risk.
- Vendor remote access to OT/IT remains governed by the separate cybersecurity decisions and is not granted by a physical access pass.

The system should surface discrepancies between HR/contract status and access records for review, without silently altering a live access controller.

## 6. Visitor, supplier and delivery access

Support a controlled visitor lifecycle:

1. Visit request or arrival registration.
2. Host, purpose, destination and expected duration.
3. Identity verification according to approved policy and legal requirements.
4. Risk-based approval and escort decision.
5. Temporary pass issuance and recorded handover.
6. Entry and, where available, exit confirmation.
7. Pass return, expiry or revocation.
8. Exception handling for no-show, overstaying, denied entry or lost pass.

Additional controls:

- Supplier and delivery visits should identify the receiving department and delivery/work purpose.
- Restricted-zone visits require the relevant zone owner’s approval.
- Visitors must receive approved site safety and emergency information.
- Escort responsibilities and handover must be clear.
- Group/event visitor processing must minimize collected data and prevent uncontrolled access to guest or staff areas.
- Do not collect or retain copies of identity documents by default; any such processing requires a separate legal basis, necessity assessment, security controls and retention approval.
- Avoid recording sensitive details unrelated to access purpose.
- Visitor logs are restricted records, not a general staff directory.

The platform may coordinate requests and records; physical entry decisions and pass activation remain with authorized on-site security staff and the approved access system.

## 7. Keys, cards, locks and credential custody

Maintain a controlled register for physical keys and electronic credentials, referencing the authoritative lock/access system and asset register as appropriate.

Track, where applicable:

- Key or credential identifier (not secret content).
- Key type, lock/door group and zone scope.
- Custodian, issuer, approver and issue/return timestamps.
- Temporary assignment, expiry and reason.
- Spare/master-key classification and custody location.
- Status: available, issued, returned, lost, stolen, damaged, disabled, replaced or unknown.
- Reconciliation and periodic inventory evidence.
- Related incident, maintenance or lock-change record.

Controls:

- Master keys and high-impact credentials require strict custody, restricted access and independent checks.
- Key cabinet access and withdrawals are attributable.
- Lost or stolen credentials trigger prompt risk assessment, revocation or rekeying decision by authorized personnel, and incident tracking.
- Never display PINs, combinations, encryption keys or master-key secrets in the application.
- Do not automatically mark a key returned based only on a user assertion without the required handover evidence.
- Electronic lock credentials and guest room keys remain governed by Guest Room Key & Access Management (0070), with this domain owning wider property physical-security policy and oversight.
- Lock hardware and maintenance records remain with the relevant asset/maintenance source.

## 8. Electronic access control and door monitoring

Where access-control systems exist and a supported integration is later approved, the platform may coordinate authorization records and receive limited, read-only event/status information.

The design must distinguish:

- Access request.
- Authorization decision.
- Credential presentation.
- Controller-reported grant or denial.
- Door contact state, if available.
- Door held/open/forced event, if supported.
- Manual security observation.
- Confirmed physical resolution.

Controls:

- Access rules are enforced by the approved local access-control system, not inferred by the hotel platform.
- Use documented, least-privilege zones and schedules.
- Review anti-passback, tailgating detection or other features only where supported and appropriate; do not assume their availability.
- Monitor door-held/forced events where supported, with clear source and freshness.
- Local operation and approved emergency behavior must continue during platform or network outage.
- Never lock, block, delay or restrict emergency egress through application logic.
- Fire alarm release interfaces and emergency door behavior remain designed, tested and controlled by qualified life-safety specialists.
- Any change to access-controller configuration requires an approved change process, system owner and competent operator.

No live access-control connection or remote door command is authorized by this decision.

## 9. CCTV and video surveillance governance

CCTV is a sensitive security capability. Each camera and recording system must have a documented, proportionate purpose and approved placement.

Maintain a camera register with:

- Camera identifier, location, direction/coverage zone and owner.
- Purpose and documented security necessity.
- Areas intentionally excluded or masked, where applicable.
- Device/recorder identity, retention configuration and support owner.
- Recording availability and known blind spots.
- Signage and privacy-notice references.
- Authorized viewing roles and export approval route.
- Maintenance, outage and configuration-change records.

Privacy and proportionality requirements:

- Do not place cameras in guest rooms, bathrooms, changing rooms, staff changing areas or other locations where a high expectation of privacy applies.
- Avoid capturing private areas beyond property boundaries or unrelated neighboring premises; apply masking where technically available and appropriate.
- Do not enable audio recording by default.
- No facial recognition, biometric identification, emotion recognition, demographic inference or behavioral profiling is authorized.
- No continuous tracking of a named guest or employee across cameras as a default feature.
- Camera placement, field of view, signage, purpose and retention require documented privacy/legal review under applicable jurisdiction.
- Avoid using CCTV for routine employee performance monitoring unless separately justified, legally reviewed and explicitly governed.
- Access to live views and recordings is restricted, logged and reviewed.

The platform may maintain the camera inventory, policy, access requests and evidence metadata. It must not become an unrestricted live-video wall or provide broad video browsing to ordinary staff.

## 10. Footage access, export and chain of custody

Every request to view or export recorded footage must be linked to a defined, legitimate security purpose and handled by authorized personnel.

The workflow should capture:

- Requester identity, department and authority.
- Incident/reference, location, date/time window and reason.
- Legal/privacy or management review where required.
- Approver and authorized operator.
- Specific cameras and footage interval accessed.
- Viewing time, export format and destination/custodian.
- Hash or integrity evidence where supported by the recording system and export process.
- Disclosure recipient, transfer method and receipt confirmation.
- Retention/deletion decision and legal hold status.
- Audit trail for every view, playback, copy, export and disclosure.

Controls:

- No bulk export or unrestricted download by default.
- No footage sent through personal email, messaging accounts or unapproved storage.
- Preserve original evidence and record any working copy.
- Apply secure transfer and restricted access.
- Record law-enforcement or authority requests and disclosures under approved legal process.
- Preserve footage under an authorized legal hold when required; do not silently extend routine retention.
- Do not alter or edit original evidence; any redaction or derivative copy must be separately documented.

The platform must not claim that a file is authentic or forensically sound without the appropriate source-system evidence and handling process.

## 11. Guarding, patrols and security post management

Support security staffing and operational coordination, including:

- Guard posts, zones, shift assignments and supervisor.
- Post orders, approved procedures and handover checklist.
- Patrol routes and checkpoints where justified.
- Incident observations, hazards and follow-up.
- Visitor assistance and access-denial escalation.
- Lost property/security custody handover.
- Shift handover, equipment issue/return and open incident transfer.
- Supervisor review and coverage exceptions.

Patrol monitoring must be proportionate. QR or checkpoint confirmation may be used where appropriate, but continuous GPS tracking of guards is not enabled by default. Any location-based workforce monitoring requires a separate necessity, privacy and labor-policy review.

A missed checkpoint is an operational exception to investigate, not proof that a guard failed to perform a duty. The platform must not fabricate patrol completion from scheduled assignments.

## 12. Security incidents and investigations

Coordinate physical security incidents with Security & Safety Management (0021), Guest Relations & CRM (0020), HR, Facilities, Maintenance, IT/Security and relevant authorities as appropriate.

Incident categories may include unauthorized entry, lost/stolen key or card, forced or held door, suspicious activity, theft, property damage, visitor dispute, perimeter breach, missing person concern, CCTV outage, credential misuse, contractor non-compliance and security-system tampering.

Record:

- Incident reference, time, location and reporter.
- Factual description separated from allegation, inference and confirmed finding.
- People involved using minimum necessary identity data.
- Immediate safety actions and responsible decision-maker.
- Relevant access events, footage references and witness statements.
- Evidence custody and disclosure history.
- Notifications and escalation.
- Investigation tasks, findings, confidence and unresolved questions.
- Corrective actions, approvals and closure review.

Do not treat an allegation as an established fact. Restrict sensitive investigations to authorized personnel, preserve evidence, prevent retaliation and coordinate with HR/Legal where appropriate. The platform does not determine criminal liability or replace law-enforcement processes.

## 13. Security system maintenance, outages and resilience

Physical security systems must have identified owners, maintenance providers and fallback procedures.

Track:

- Preventive maintenance and inspections.
- Door, lock, reader, controller, camera, recorder and network equipment defects.
- Power and network dependencies.
- Firmware/software support and approved change windows.
- Backup and configuration recovery evidence.
- Outage start, affected areas, risk assessment and temporary controls.
- Manual guard/access procedures approved by property management and Security.
- Restoration test and verification by authorized personnel.

Loss of the hotel application must not disable local locks, emergency egress, alarms or approved security operations. During outages, staff use documented manual procedures and reconcile records afterward. No automatic fail-open or fail-secure behavior is prescribed here; the correct behavior is system-, door- and life-safety-specific and must be established by qualified designers and authorities.

## 14. Privacy, retention and information governance

Physical security records may include personal data and sensitive incident information. Establish purpose limitation, lawful basis, transparency, minimization, access restrictions, retention, secure disposal and rights-handling procedures in accordance with the applicable jurisdiction.

Separate retention schedules for:

- Visitor and contractor logs.
- Access-control events.
- Key/credential custody records.
- CCTV recordings and exported evidence.
- Patrol records.
- Security incidents and investigations.
- Access approvals and audit logs.

Do not invent a universal retention period. Each schedule requires documented necessity, legal review, operational purpose, system capability and approval. Legal holds and investigations require controlled exceptions with an owner and review date.

Apply role-based access, encryption in transit and at rest where supported, secure backups, access logging and controlled exports. Avoid unnecessary collection of identity-document images, biometrics, personal-device data, audio, or location histories.

## 15. Roles, approvals and separation of duties

- **Property management:** accountable for property security policy, resourcing and risk acceptance within delegated authority.
- **Security manager/supervisor:** owns access operations, guard deployment, visitor control, key custody, incident coordination and footage-request review.
- **Department/zone owner:** requests and validates access needed for legitimate duties.
- **HR:** authoritative employment status and employee lifecycle; does not independently authorize every restricted zone.
- **Contract/procurement owner:** validates supplier and contractor engagement.
- **IT/Security:** owns information security and approved network/integration boundaries; does not automatically own physical access decisions.
- **Facilities/Maintenance:** maintains physical assets and systems within competence.
- **Safety function:** ensures emergency egress, fire-system interfaces and safety constraints are protected.
- **Privacy/Legal function:** reviews surveillance purpose, notices, retention, disclosure and applicable legal obligations.
- **Platform Super Admin:** platform administration only; no automatic access to footage, keys, restricted zones or physical controllers.
- **External security provider:** operates only under approved contract, scope, training and supervision.
- **Internal Audit/Compliance:** independently reviews access, evidence, exceptions and control effectiveness.

Separate request, approval, issuance, administration and review roles where practicable. High-risk access and footage disclosure require additional approval. Emergency exceptions must be attributable, time-limited and reviewed afterward.

## 16. Reporting and assurance

Dashboards and reports may include:

- Access requests pending, approved, denied, expiring and overdue for review.
- Active temporary credentials and contractor/visitor passes.
- Lost, stolen, overdue or unreturned keys/cards.
- Sensitive-zone access reviews and exceptions.
- Door forced/held events and unresolved alarms where supported.
- CCTV system availability, recording gaps and maintenance status.
- Footage requests, views, exports and disclosures.
- Guard post coverage, handover completion and patrol exceptions.
- Security incidents by category, status, location and verified outcome.
- Corrective actions, repeat incidents and outstanding risks.

Reports must distinguish source-system events from manually entered observations and distinguish missing data from confirmed normal operation. Do not create employee or guest risk scores based on speculative behavior patterns.

## 17. Dependencies and ownership boundaries

This capability coordinates with, but does not replace:

- **0005 Employee Records, User Accounts & Role Assignments:** identity and organizational role records.
- **0015 Asset & Maintenance Management:** physical asset identity, work orders and maintenance.
- **0019 Housekeeping & Room Readiness:** room access coordination and room operational processes.
- **0020 Guest Relations & CRM:** guest identity and service coordination.
- **0021 Security & Safety Management:** security incidents, emergency plans and safety governance.
- **0022 Reservations & Front Office:** guest stays, room assignments and front-office coordination.
- **0029 IT & Communications Management:** network, endpoint and IT infrastructure security.
- **0045 Information Security & Privacy Management:** data protection, access governance and security incidents.
- **0070 Guest Room Key & Access Management:** guest-room key/card lifecycle and room-lock experience.
- **0128 Guest Room Doors, Frames, Hardware & Locking Systems:** physical door and lock assets.
- **Fire, Life Safety & Emergency Systems Governance:** emergency egress and fire-system boundaries.
- **OT Cybersecurity Governance:** OT network segmentation and secure vendor access.

The source module remains authoritative for its own records. This capability must not create duplicate HR, guest, asset, maintenance, reservation, finance or life-safety ledgers.

## 18. Pilot readiness gates

Before activating any physical-security workflow or integration at the pilot property:

1. Complete a property survey of entrances, zones, restricted areas, exits, locks, keys, cameras and security posts.
2. Verify property maps, zone ownership and emergency egress constraints.
3. Establish the access policy, approval matrix, role scopes and revocation process.
4. Review employee, contractor and visitor identity/record requirements with HR, Legal and Privacy.
5. Inventory keys, master keys, cards, locks, access controllers and CCTV systems.
6. Approve CCTV purposes, placements, notices, viewing roles, retention and export procedures.
7. Establish footage evidence handling and chain-of-custody procedures.
8. Establish guard post orders, patrol scope, shift handovers and outage fallback.
9. Validate fire alarm interfaces, emergency release behavior and life-safety independence with qualified specialists.
10. Test local operation and emergency egress without dependence on the hotel platform.
11. Record unresolved defects, risks, exceptions and owners.
12. Obtain formal property management, Security, Safety, IT and Privacy acceptance as applicable.

A completed readiness review does not itself authorize procurement, installation, live integration, surveillance, credential issuance or physical access changes.

## 19. Explicit exclusions and authorization boundary

This decision does not:

- Select or procure cameras, recorders, access controllers, locks, readers, guard technology or security vendors.
- Assert that any particular camera, access-control system, zone or security device exists at the pilot property.
- Approve a jurisdiction-specific legal basis, retention period, surveillance notice or employee-monitoring policy.
- Authorize facial recognition, biometric identification, audio recording, emotion recognition, behavioral profiling or continuous personal tracking.
- Authorize unrestricted live CCTV viewing, bulk footage export or disclosure.
- Authorize access to guest rooms or private areas for surveillance.
- Authorize live connection to access-control, lock, CCTV or OT systems.
- Authorize remote door locking/unlocking, credential programming, controller configuration, or changes to physical security devices.
- Authorize changes that block emergency exits, interfere with evacuation, or alter fire/life-safety interfaces.
- Authorize field survey, procurement, installation, contractor appointment or property access by itself.
- Authorize application implementation, schema design, database migrations, Supabase changes, production configuration, deployment or launch.

Any operational activity requires its own approved scope, legal/privacy and safety review, competent personnel, change plan and explicit authorization.

## 20. Decision summary

The pilot property will govern physical security through verified zones and assets, least-privilege access approvals, separate person/authorization/credential records, controlled visitor and contractor processes, strict key custody, proportionate CCTV governance, auditable footage access, accountable guard operations, incident evidence handling, privacy controls and resilient local procedures.

The hotel platform is a coordination and records layer only. Physical access systems, locks, emergency egress and CCTV recording remain under their approved local systems and authorized operators. No live integration, surveillance deployment, credential issuance or physical control is authorized by this decision.