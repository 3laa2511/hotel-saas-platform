# 0098 — Guest In-Room Telephone & Calling Services Management

- **Status:** Approved product decision
- **Decision area:** In-room telephone service, guest calling permissions, operational call records, faults, and approved charge handoff
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application and Guest Portal where appropriate; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group manages guest-facing telephone services installed in guest rooms. The module covers room telephone inventory and assignment, permitted calling capabilities, internal and external call policies, guest assistance, technical faults, operational call metadata, and approved billing handoff.

The module is a hotel operations layer. It does not replace the property PBX, carrier, telephony platform, contact centre, or IT network management. No telephony vendor, carrier, tariff, or hardware platform is selected by this decision.

## 2. Relationship to Existing Modules

- **0029 IT & Communications Management:** owns telephony infrastructure references, PBX/network topology, provider and circuit inventory, technical monitoring, and IT support operations.
- **0054 Call Center & Contact Center Management:** owns contact-centre queues, agent call handling, PBX abstraction, and contact-centre workflows.
- **0078 Guest Communication & Messaging:** owns unified guest communications, channel preferences, and guest messaging history.
- **0022 Reservations & Front Office:** owns room assignment, guest stay lifecycle, folios, and check-out.
- **0023 Finance & Accounting:** owns approved call charges, taxes, posting, reconciliation, and financial corrections.
- **0015 Asset & Maintenance:** owns physical device asset records and repair work orders where applicable.
- **0019 Housekeeping & Room Readiness:** owns room readiness; telephone presence or status alone does not establish room readiness.
- **0079 Guest Identity & Party Management:** owns canonical guest identity and party roles.
- **0081 Guest Preferences, Privacy & Consent:** governs applicable guest communications and personal-data processing.
- **0041 Integrations & API Management:** governs approved telephony interfaces, credentials, webhooks, and provider integration contracts.
- **0045 Information Security & Privacy:** governs access, audit, data classification, and retention.
- **0043 BI & Executive Reporting:** owns official reporting and KPI definitions.

This module must not duplicate the authoritative records or functions of those modules.

## 3. Scope

The service may support:
- A room telephone or approved room calling endpoint associated with a room.
- Internal calls between rooms and authorized hotel extensions.
- Calls to approved external destinations according to property policy.
- Guest-facing dialing instructions and support requests.
- Property-configured restrictions, permissions, and call classes.
- Operational call detail records where lawfully and technically available.
- Optional approved charge calculation handoff to the guest folio and Finance.
- Fault reporting, diagnosis, maintenance, and return-to-service controls.

Properties may have different equipment, numbering plans, calling rules, and provider capabilities. The platform must represent those differences through configuration rather than hard-coded assumptions.

## 4. Room Telephone Inventory and Association

Each managed room telephone endpoint should have:
- Unique internal device or endpoint reference.
- Property, building, floor, and room association.
- Device type and model where known.
- Extension or dialable identifier, subject to restricted visibility.
- PBX/provider reference where applicable.
- Operational status.
- Installation, inspection, and maintenance references.
- Supported calling capabilities.
- Current room association and effective dates.

A room may have multiple telephone endpoints or no physical telephone. The data model must not assume exactly one telephone per room.

Changing a device's room association must be controlled and audited. Reassignment must not transfer a previous guest's personal data, voicemail, or access settings to a new guest.

## 5. Endpoint and Service States

Support property-configurable states such as:
- Installed and available.
- Active for current room use.
- Restricted.
- Temporarily disabled.
- Fault reported.
- Under maintenance.
- Awaiting testing.
- Out of service.
- Removed or decommissioned.

Distinguish physical device state, telephony registration/connectivity state, guest calling permission, and room occupancy. A device being online does not mean external calling is permitted; a room being occupied does not mean the phone is functional.

## 6. Calling Categories and Permissions

The property may configure calling classes, such as:
- Internal hotel extensions.
- Other guest rooms, if allowed.
- Front desk, operator, or approved service departments.
- Local external calls.
- National long-distance calls.
- International calls.
- Premium-rate or otherwise restricted destinations.
- Emergency numbers, subject to jurisdictional and technical requirements.

These are configurable examples, not a universal dialing plan. The property must approve the categories, destination rules, restrictions, and guest instructions.

Permission may depend on property policy, room status, guest request, deposit/credit policy, or other approved operational conditions. The system must not assume that all rooms can make every call type.

Emergency calling must follow local law, carrier/PBX capabilities, and property emergency procedures. The platform must not block legally required emergency access through an ordinary guest calling restriction.

## 7. Guest Access and Room Lifecycle

- Associate calling permissions with the room/stay context, not merely a guest name.
- Apply the property's approved activation process at check-in or room assignment.
- On room move, reconcile the old and new endpoints and permissions.
- At check-out, revoke or reset guest-specific access and prevent further charge attribution to the departed stay.
- Do not automatically transfer voicemail, speed-dial entries, caller identity preferences, or other personal settings to the next guest.
- Where the property uses room-level calling without personal credentials, ensure the prior stay's billing and permissions are closed before the next stay becomes active.
- A room extension must not be exposed in public guest directories unless the property explicitly approves that disclosure.

Reservations & Front Office (0022) remains authoritative for occupancy, room assignment, and stay state.

## 8. Internal Calling

The property may enable internal calling between:
- Guest rooms.
- Front desk and operator.
- Housekeeping, maintenance, and other approved departments.
- Other approved hotel extensions.

Internal directory visibility and dialing permissions are property-configured. Avoid exposing staff personal numbers or restricted extensions to guests.

Internal calls may be free or chargeable only according to an explicitly approved property policy. No charge model is assumed.

## 9. External Calling and Restrictions

External calls must be governed by the property's approved policy and configured PBX/carrier capabilities.

Potential controls include:
- Destination class allow/deny rules.
- International and premium-rate restrictions.
- Guest opt-in or front-desk authorization.
- Credit or deposit prerequisites, if approved.
- Per-room or per-stay limits, if approved.
- Blocking of fraudulent or abusive call patterns.
- Special handling for emergency numbers.

The system must not invent tariff rates, country-code mappings, regulatory requirements, or authorization thresholds. A failed or blocked call must not be billed as a completed billable call unless the approved tariff and provider contract explicitly define a chargeable event.

## 10. Call Detail Records and Privacy

Where the PBX/provider lawfully supplies call detail records, the system may receive minimum operational metadata such as:
- Room endpoint or extension reference.
- Called destination category; full destination number only where necessary and legally approved.
- Call start and end timestamps.
- Duration and provider-reported outcome.
- Internal/external classification.
- Provider correlation reference.
- Billable units and tariff reference, if supplied and validated.
- Ingestion and reconciliation status.

Call detail records are not call content. The system must not record, monitor, transcribe, or store audio as part of this decision.

Full dialed numbers, called-party identities, and detailed call histories are sensitive. Restrict visibility to authorized roles with a legitimate operational, support, security, or financial need. Guest-facing folio details should show only the information needed to understand an approved charge.

## 11. Call Charges and Guest Folio

If the company chooses to charge for some calls, the property must approve:
- Which call classes are chargeable.
- Applicable rates, increments, rounding, taxes, and effective dates.
- Whether charges apply to answered, connected, or another provider-defined event.
- How incomplete, dropped, disputed, or duplicate records are handled.
- Whether guest authorization, a deposit, or credit limit is required.
- How charges are presented to the guest.
- How disputes and corrections are approved.

Source-of-truth boundaries:
- PBX/carrier provides the underlying call event and any authoritative usage data available under contract.
- This module validates and routes eligible call records; it does not invent provider usage.
- Revenue & Rate Management (0024) may own approved rate configuration where applicable.
- Reservations & Front Office (0022) owns the guest folio workflow.
- Finance (0023) owns posting, tax treatment, invoices, payment, reconciliation, refunds, and financial corrections.
- Approval Workflows (0004) govern exceptions and adjustments.

Never create a posted financial entry solely from an unvalidated call event. Use idempotency and reconciliation to prevent duplicate folio charges. Preserve the source record and use approved correction/reversal workflows rather than silently overwriting posted financial history.

## 12. Voicemail and Personal Telephone Features

Voicemail, call forwarding, caller ID preferences, speed dial, and guest-specific telephone settings are optional capabilities dependent on the installed PBX and property policy.

If enabled later:
- Define ownership and lifecycle for each guest setting.
- Reset or securely isolate guest-specific settings at check-out.
- Restrict voicemail access to the authorized guest.
- Apply privacy, retention, and consent rules.
- Do not assume voicemail is available or that voicemail content is part of this platform.

This decision does not authorize recording or transcription of calls.

## 13. Guest Support and Fault Reporting

Guests and staff may report:
- No dial tone or no registration.
- Device not powering on.
- Keypad, handset, speaker, or cord fault.
- Incorrect extension or directory information.
- Unable to call an allowed destination.
- Unexpected restriction or suspected misuse.
- Incorrect or disputed call charge.
- Other property-configured fault categories.

A support record should capture the room/device reference, reporter, time, symptom, severity, assignment, status, work-order reference, and resolution. Do not ask guests to disclose passwords, access codes, or unrelated personal information.

Route equipment faults to IT & Communications (0029) and/or Asset & Maintenance (0015) according to ownership. Route charge disputes to Front Office/Finance. Security concerns go to Security & Safety (0021).

## 14. Maintenance and Return to Service

- Link physical equipment repair to the asset/work-order source of truth in 0015.
- Link PBX, network, extension, and provider faults to IT & Communications (0029).
- Record diagnosis, technician, work performed, parts, test results, and service restoration time.
- Do not mark a phone available until required operational tests are complete.
- If a fault affects emergency calling, follow the property emergency procedure immediately and provide an approved alternative.
- Keep room readiness (0019) separate from telephone service status.

## 15. Guest Instructions and Communication

Provide concise, property-specific instructions for:
- Internal dialing.
- Reaching front desk/operator.
- Supported external calling.
- Any required authorization or restrictions.
- Reporting a fault.
- Understanding possible call charges.

Use Guest Communication (0078) for applicable communications and Guest Portal (0053) for authenticated self-service information where supported. Do not send sensitive call records or full dialed numbers in insecure notifications.

## 16. Security and Fraud Controls

- Apply least-privilege permissions by company, property, role, and operational assignment.
- Restrict extension plans, routing rules, detailed call records, and provider diagnostics to authorized roles.
- Protect telephony credentials and integration secrets using an approved secrets-management approach.
- Audit changes to calling permissions, destination rules, tariffs, endpoint associations, and call-record adjustments.
- Detect and route unusual usage patterns for human review; alerts must not automatically accuse a guest or employee of fraud.
- Separate duties for configuring rates, approving adjustments, and posting financial entries.
- Do not expose staff-only extensions or infrastructure details to guests.
- Do not use call metadata for unrelated employee surveillance or guest profiling.

## 17. Outages and Operational Continuity

The property must define fallback procedures for:
- PBX or carrier outage.
- Local network or power failure.
- A room phone being unavailable.
- Provider record delays or incomplete call records.
- Billing-feed interruption or reconciliation backlog.

The platform should expose service health and unresolved operational queues where supported. Do not claim a call was completed or a charge is final when provider status is unknown. Emergency communication must follow the property's approved alternative procedures.

## 18. Reporting

Authorized reports may include:
- Room endpoints by property and operational state.
- Calling permissions by room or room class.
- Internal and external call volumes by approved category.
- Failed, blocked, or incomplete call events.
- Billable call usage and pending folio handoff.
- Duplicate, disputed, or unreconciled call records.
- Device faults, maintenance backlog, and restoration time.
- Configuration changes and privileged access audit.

Apply data minimization and role-based access. BI & Executive Reporting (0043) owns KPI definitions. Reports should prefer aggregated usage and avoid exposing full destination numbers unless specifically authorized.

## 19. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: rate/charge exceptions and independent approvals.
- 0015 Asset & Maintenance: physical telephone assets, repair, and maintenance.
- 0019 Housekeeping & Room Readiness: room readiness only.
- 0021 Security & Safety: incidents and emergency procedures.
- 0022 Reservations & Front Office: room assignment, stay lifecycle, and folio handoff.
- 0023 Finance & Accounting: financial posting, taxes, payment, reconciliation, and corrections.
- 0024 Revenue & Rate: approved rate configuration where applicable.
- 0029 IT & Communications: PBX, network, telephony infrastructure, and technical ownership.
- 0035 Legal Affairs: applicable law, guest terms, and privacy review.
- 0041 Integrations & API Management: approved PBX/carrier interfaces and webhooks.
- 0043 BI & Executive Reporting: official KPI definitions.
- 0045 Information Security & Privacy: access, audit, retention, and secrets.
- 0053 Guest Portal: guest instructions and support requests.
- 0054 Call Center & Contact Center: agent workflows and contact-centre telephony.
- 0078 Guest Communication: guest communication preferences and channel orchestration.
- 0079 Guest Identity & Party Management: canonical guest identity.
- 0081 Guest Preferences, Privacy & Consent: communication and personal-data rules.

## 20. Explicit Exclusions

This decision does not authorize:
- A new PBX, carrier, SIP trunk, telephone hardware, or telephony vendor selection.
- Call recording, audio monitoring, transcription, or voice biometrics.
- A public phone directory exposing guest or staff private details.
- Guaranteed emergency-call delivery by the platform.
- Unapproved call tariffs, taxes, surcharges, or automatic financial posting.
- Automatic fraud accusations or punitive restrictions based solely on analytics.
- Replacing the contact centre, messaging platform, or IT communications management.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, production integration, deployment, or launch.

## 21. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, Front Office, IT, Finance, Legal, and Security must decide:
1. Which room types have telephones and which endpoint models are installed.
2. The PBX, carrier, numbering plan, and supported interface, if integration is required.
3. Which internal extensions guests may call.
4. Which external call classes are permitted, restricted, or chargeable.
5. Whether guest authorization, deposit, or credit rules apply.
6. Whether call detail records are available, lawful, and sufficient for billing.
7. Approved tariffs, increments, rounding, taxes, and effective-date controls.
8. How check-in, room move, and check-out activate or revoke calling permissions.
9. Whether voicemail or other personal telephone features are enabled.
10. Support ownership, after-hours escalation, and emergency fallback.
11. Retention and access rules for detailed call metadata.
12. Guest instructions, disclosures, and dispute procedures.
13. Whether any PBX/Finance/Front Office integration is required for the pilot.

## 22. Approval Boundary

This document records approved product direction only. It does not authorize telephony procurement, provider onboarding, call recording, legal terms, new data sharing, financial charges, tariffs, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate operational, technical, legal, privacy, security, and financial review as applicable, followed by explicit approval.

## 23. Acceptance Principles

Later design and implementation must demonstrate that:
1. Room telephone endpoints are independently identified and associated with property/room records.
2. Device status, telephony connectivity, guest permission, and room occupancy remain distinct.
3. Internal and external calling policies are property-configurable and auditable.
4. Emergency calling follows applicable law and approved property procedures.
5. No call audio is recorded, monitored, or transcribed by this module.
6. Call metadata is minimized, access-controlled, and retained under approved policy.
7. Check-in, room move, and check-out reconcile guest calling permissions and endpoint associations.
8. Only validated, idempotent provider usage records can enter an approved billing workflow.
9. Folio posting, taxes, payment, reconciliation, and corrections remain with Reservations/Finance.
10. Faults and maintenance route to IT/Asset owners and require testing before return to service.
11. Provider uncertainty and outages are visible and never represented as successful completion.
12. No guest or staff private contact details are exposed without explicit authorization.
13. All user-facing workflows remain within the single responsive Web Application.
14. No implementation or production activity occurs without separate approval.
