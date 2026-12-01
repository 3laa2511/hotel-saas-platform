# 0097 — Guest Safe Deposit Boxes & In-Room Safes Management

- **Status:** Approved product decision
- **Decision area:** Operational lifecycle and control of guest-use in-room safes and property-operated safe-deposit facilities
- **Scope:** Company-wide policy with property-level configuration and execution
- **Product surface:** Existing responsive Web Application and Guest Portal where appropriate; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group registers, configures, assigns, monitors, supports, maintains, and closes guest-use safes. This includes:
- In-room safes installed in guest rooms and operated by the guest.
- Central safe-deposit boxes or lockers operated by the property and allocated to a guest under an approved procedure.

The system manages the operational record, availability, assignment, service requests, authorized maintenance, and audit trail. It does not itself operate a lock, guarantee the contents, appraise valuables, or establish insurance or legal liability.

## 2. Relationship to Existing Decisions

- **0095 Guest Personal Belongings & Valuables Custody:** hotel staff physically accept and hold a guest's property. A guest-use safe is not the same custody arrangement.
- **0021 Security & Safety:** physical security, incidents, emergency procedures, and restricted access.
- **0015 Asset & Maintenance:** safe equipment asset records, maintenance work orders, repair, and lifecycle.
- **0070 Guest Room Key & Access:** room access credentials and lock lifecycle; safe credentials are separate.
- **0022 Reservations & Front Office:** room assignment, guest stay, check-in, room moves, and check-out.
- **0079 Guest Identity & Party Management:** canonical guest identity and party roles.
- **0078 Guest Communication:** guest notices and service communications.
- **0053 Guest Portal:** authenticated guest-facing instructions and support requests where enabled.
- **0035 Legal Affairs:** policy, disputes, liability, and applicable legal requirements.
- **0045 Information Security & Privacy:** access controls, audit, data minimization, and retention.
- **0043 BI & Executive Reporting:** official KPI definitions and portfolio reporting.

No duplicate guest identity, room inventory, maintenance, incident, or accounting source of truth is created.

## 3. Safe Types and Operating Models

### 3.1 In-room safes

A safe is physically installed in a room and is intended for the current authorized occupant's use. The property records its equipment identity, room association, operational state, inspection state, and service history.

### 3.2 Central safe-deposit facilities

A property-operated facility may contain individual boxes or lockers allocated to a guest for a defined period. The property must define:
- Whether the guest receives exclusive access, shared dual-key access, or another approved model.
- Whether staff presence or dual control is required.
- What item categories and value limits, if any, are accepted.
- How guest identity and authority are verified.
- How the box is sealed, released, inspected, and returned to service.

A central safe-deposit box may involve a formal custody relationship and must be reviewed against 0095 and approved legal terms. The platform must not assume that all properties provide this service.

## 4. Property Configuration and Eligibility

Each property must configure:
- Safe types and supported use cases.
- Inventory of safes, boxes, and lockers.
- Physical location and room/zone association.
- Accepted and prohibited categories for central deposit, if offered.
- Operating hours and staff roles.
- Guest eligibility and assignment rules.
- Access and emergency procedures approved by Security and Legal.
- Maintenance and inspection requirements.
- Fault, outage, and manual fallback procedures.
- Whether the property offers guest self-service, staff-assisted use, or both.
- Applicable guest terms, notices, and acknowledgement process.

The system must not enable a service at a property until its equipment, staffing, operating procedures, and legal/security review are in place.

## 5. Safe Inventory and Equipment Record

Each physical safe or deposit box should have:
- Unique internal asset/equipment identifier.
- Property and physical location.
- Safe type, manufacturer, model, and serial number where available.
- Room or facility association.
- Installation and commissioning date, if known.
- Operational state and inspection status.
- Maintenance history and linked work orders.
- Approved access/control model.
- Vendor documentation references stored through approved IT/Document Management controls.
- Current assignment state, without exposing guest details to unauthorized users.

Do not store master keys, combinations, override codes, electronic credentials, recovery secrets, or alarm codes in ordinary asset notes or guest-facing records.

## 6. Availability and Operational States

Support explicit states such as:
- Available.
- Reserved for an upcoming stay (where property policy requires).
- Assigned / active guest use.
- Guest assistance requested.
- Temporarily unavailable.
- Fault reported.
- Under inspection.
- Under maintenance.
- Disabled / out of service.
- Awaiting secure reset or recommissioning.
- Decommissioned.

A safe must not be shown as available while assigned, faulted, under maintenance, awaiting reset, or otherwise restricted. State transitions require an authorized actor or verified system event and a reason where appropriate.

## 7. In-Room Safe Assignment

For an in-room safe:
1. Link the safe to the room asset record.
2. Validate that the room is assigned to the intended stay using Reservations (0022).
3. Confirm the safe has passed required operational inspection.
4. Record that the safe is available for guest use.
5. Provide approved guest instructions without exposing staff-only override procedures.
6. Record any guest acknowledgement required by property policy.
7. On room move or stay change, reconcile the safe assignment and guest access according to the property's approved procedure.

The platform must not infer that a guest has used or secured the safe merely because the room is occupied.

## 8. Central Safe-Deposit Assignment

For a central safe-deposit box:
- Verify the guest and intended user through the approved identity process.
- Record the box identifier, property, assignment start, expected end, and authorized users.
- Capture the approved terms and guest acknowledgement.
- Record the agreed access model and required staff/witness controls.
- Keep a distinct assignment record for each guest or authorized party.
- Do not treat a room number, surname, booking lead, payer, or family relationship as sufficient authority.
- Do not assign the same box to overlapping guests unless the approved model explicitly supports shared access and records all authorized parties.

Any accepted contents or valuables custody process must be aligned with Legal-approved policy and 0095. The system must not silently convert an equipment assignment into a staff custody record.

## 9. Guest Instructions and Support

The Guest Portal (0053) may provide:
- Basic safe-use instructions approved by the property.
- A way to report a malfunction or request assistance.
- The status of a support request.
- Central safe-deposit opening hours and the approved request procedure.

Instructions must be specific to the installed safe model and must not disclose master override procedures, emergency codes, restricted locations, or security weaknesses.

A support request is not authorization for staff to open a safe or access its contents.

## 10. Access and Credential Security

- Guest-use credentials must be controlled by the safe's approved physical/electronic mechanism, not copied into ordinary application records.
- Do not store guest PINs, combinations, master codes, recovery codes, override credentials, or physical key secrets in plaintext, logs, analytics, support notes, or notifications.
- If a vendor integration is later approved, credentials must be handled through an appropriately secured secrets architecture and least-privilege service identity.
- Do not expose access secrets to front-desk users merely because they can view a room or assignment.
- Restrict access to sensitive safe configuration and emergency procedures to designated Security/Engineering roles.
- Require MFA and strong audit for privileged configuration where supported.
- Access to a guest-use safe and access to the guest room are distinct permissions; neither implies the other.

## 11. Guest Assistance and Safe Opening Requests

When a guest reports being unable to open or operate a safe:
1. Verify the guest and their authority over the room or assigned deposit box.
2. Record the reported issue without asking the guest to disclose their PIN or combination.
3. Determine whether the issue is instructional, mechanical, electronic, battery-related, or unknown.
4. Route the request to an authorized trained employee or approved maintenance/security team.
5. Explain any required staff presence or dual-control process.
6. Record the actions taken and outcome without recording the secret credential or contents.

A request to open a safe must not trigger automatic unlocking. Staff must follow the property's approved procedure and obtain required independent authorization. For a central deposit box, preserve the approved guest/staff control model.

## 12. Emergency Opening and Exceptional Access

Emergency or override access is a high-risk physical operation. Before enabling any workflow, Legal and Security must approve:
- Valid reasons and triggering conditions.
- Roles permitted to authorize and perform the operation.
- Whether two-person control or an independent witness is mandatory.
- Identity and guest notification requirements.
- Evidence and incident documentation.
- Post-event review and escalation.

Every exceptional opening must record the requestor, approver, operator, witness where required, time, reason, authority, safe identifier, condition before/after, and outcome. Where the guest is present, obtain their participation or acknowledgement when practicable and lawful.

Do not expose override secrets in the application. Do not treat checkout, a missed guest response, a room move, or a support ticket alone as authority to open a safe. If a suspected threat or emergency exists, follow Security and emergency procedures rather than improvising through the software.

## 13. Guest Checkout, Room Move, and Unresolved Safe State

At checkout or room move:
- Reconcile the safe's assignment against the authoritative stay and room records.
- Where operationally appropriate, ask the guest to confirm that the safe is empty and closed; do not represent this as verified contents inventory.
- Do not assume a safe is empty because the reservation has ended.
- If a guest reports leaving property in a safe, open a controlled case under approved policy and Security/Legal review.
- Do not automatically unlock or inspect an in-room safe after checkout.
- A central deposit box remains assigned until its contents and access are resolved under the approved release process.
- Prevent room reassignment or box reallocation while an unresolved safe condition or active hold exists, unless a separately approved safe procedure permits it.
- Record all status changes, guest communications, and approvals.

The safe record must distinguish room readiness from safe status. Housekeeping room readiness (0019) does not imply that a safe has been emptied or cleared.

## 14. Faults, Maintenance, and Inspection

Support fault categories such as:
- Door or latch malfunction.
- Keypad or electronic control fault.
- Low battery or power issue.
- Mechanical jam.
- Damaged lock or housing.
- Suspected tampering.
- Lost physical key (where applicable).
- Unknown fault.

Link repairs and preventive maintenance to Asset & Maintenance (0015). Record:
- Fault report and reporter.
- Safe identifier and current assignment state.
- Severity and service impact.
- Technician or authorized service provider.
- Work order and parts reference.
- Before/after condition.
- Test and recommissioning result.
- Whether access-control reset or secure credential rotation was required.
- Approval to return the safe to service.

A safe must not return to Available until required tests and security checks are complete. A repair vendor must be authorized and supervised under property policy; no vendor or integration is selected here.

## 15. Incidents, Tampering, and Disputes

Create or link a Security incident for:
- Suspected tampering or forced entry.
- Missing or damaged safe.
- Unauthorized opening or access attempt.
- Disputed access or contents.
- Lost key or compromised credential.
- Safe left open or in an unknown state.
- Alleged theft, loss, or damage.

Preserve original records and restrict unsafe operation. Security (0021) leads incident handling; Legal (0035) reviews claims and obligations. Do not promise reimbursement, determine liability, or modify financial records in this module.

## 16. Notifications and Guest Communication

Use Guest Communication (0078) for appropriate notices such as:
- Safe availability or temporary outage.
- Confirmed central box assignment.
- Guest assistance request status.
- Required action before release or reassignment, where policy permits.

Do not send PINs, combinations, override instructions, safe location details, or other access secrets in any notification. Apply guest preferences and privacy controls from 0081. Guest Portal displays only information appropriate to the authenticated guest.

## 17. Roles, Permissions, and Audit

Separate permissions for:
- Safe inventory administration.
- Assignment and release.
- Guest assistance intake.
- Routine troubleshooting.
- Maintenance.
- Emergency/override authorization.
- Emergency/override operation.
- Security incident review.
- Audit and reporting.

Apply least privilege, property scope, effective-dated staff roles (0005), approval workflows (0004), MFA and information-security controls (0045), and append-only audit events.

Where policy requires independent authorization, no employee may approve their own exceptional opening. Central oversight or reporting access does not automatically confer physical access to property safes.

## 18. Reporting

Authorized reports may include:
- Safe inventory and location by property.
- Availability and assignment status.
- Safes under maintenance or awaiting inspection.
- Guest assistance and fault queues.
- Unresolved safe status at checkout or room move.
- Central safe-deposit assignments and overdue release.
- Emergency/override events and approvals.
- Maintenance, inspection, and recommissioning history.
- Incidents and recurring fault patterns.

Do not include credentials, contents, or sensitive physical-security details in ordinary reports. BI (0043) owns KPI definitions.

## 19. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: independent approvals and exceptions.
- 0005 Employee Records and Role Assignments: staff identity and permissions.
- 0015 Asset & Maintenance: equipment, work orders, repair, and inspections.
- 0019 Housekeeping & Room Readiness: room operational readiness only.
- 0021 Security & Safety: physical security, incidents, and emergency policy.
- 0022 Reservations & Front Office: room/stay assignment and checkout.
- 0035 Legal Affairs: legal terms, disputes, and liability review.
- 0041 Integrations & API Management: approved hardware/provider interfaces.
- 0043 BI & Executive Reporting: reporting definitions.
- 0045 Information Security & Privacy: secrets, access, audit, and retention.
- 0053 Guest Portal: guest instructions and support requests.
- 0070 Guest Room Key & Access: room lock credentials, separate from safe credentials.
- 0078 Guest Communication: guest notices.
- 0079 Guest Identity: canonical guest identity and party roles.
- 0081 Guest Preferences, Privacy & Consent: communication and data-use rules.
- 0095 Guest Personal Belongings & Valuables Custody: staff-held property and valuables.

Use references and approved interfaces; do not duplicate these modules' source records.

## 20. Explicit Exclusions

This decision does not authorize:
- A guarantee that a safe is invulnerable, insured, or suitable for every valuable.
- Automatic unlocking or remote opening.
- Storing PINs, combinations, master codes, recovery secrets, or override keys in ordinary application records.
- Staff inspection or inventory of safe contents by default.
- Automatic opening at checkout, after room move, or after missed guest response.
- Facial recognition, biometric guest identification, or surveillance.
- A specific safe manufacturer, lock vendor, hardware purchase, or device integration.
- Replacing the valuables custody process in 0095.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, production configuration, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling the service at a pilot property, management, Security, Legal, and Operations must decide:
1. Which safe types exist and which are in pilot scope.
2. Which rooms and facilities have verified operational safes.
3. Whether central safe-deposit boxes are offered at all.
4. Guest terms, acknowledgement, accepted item categories, and value limits for central deposit.
5. The access model for each safe type.
6. Who may assist, troubleshoot, maintain, and authorize exceptional access.
7. Whether dual control and witnesses are mandatory for any operation.
8. Exact checkout and room-move procedures for unresolved safe states.
9. Emergency opening policy and evidence requirements.
10. Maintenance, inspection, battery, and recommissioning standards.
11. Whether hardware integrations are necessary and supported.
12. Credential and secret-management architecture if any integration is later approved.
13. Retention periods for safe events, incidents, and maintenance records.
14. Applicable legal requirements, liability wording, and insurance position.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize safe opening, acceptance of guest valuables, new legal terms, insurance coverage, hardware procurement, vendor onboarding, physical security changes, schema or migration work, implementation, production integration, deployment, or launch. Those require separate operational, legal, financial, privacy, security, and technical review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. In-room safes and central safe-deposit boxes are modelled as distinct service types.
2. Each physical safe has a unique equipment identity and authoritative property/room association.
3. Availability, assignment, fault, maintenance, and release states are distinct and auditable.
4. Guest identity and authority are verified before assignment, assistance, or release.
5. Safe credentials and override secrets are never stored in ordinary application records or notifications.
6. A support request never causes automatic opening.
7. Exceptional access follows approved authorization, dual-control, and audit requirements.
8. Checkout and room moves do not automatically prove that a safe is empty.
9. Maintenance and recommissioning are linked to the equipment source of truth.
10. Security incidents and legal claims remain with their owning modules.
11. Guest communications disclose no access secrets or sensitive physical-security details.
12. The platform does not imply insurance, appraisal, or guaranteed liability.
13. All user-facing workflows remain within the single responsive Web Application.
14. No implementation or production activity occurs without separate approval.
