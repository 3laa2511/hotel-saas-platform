# 0099 — Guest Television & In-Room Entertainment Management

- **Status:** Approved product decision
- **Decision area:** Guest-room television endpoints, entertainment content, guest-facing information, and operational support
- **Scope:** Company-wide standards with property-level configuration and execution
- **Product surface:** Existing responsive Web Application for authorized staff and guest-facing browser experiences where supported; no separate native mobile application
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the hotel group manages television and in-room entertainment experiences for guests. This includes room endpoint inventory and association, channel and content configuration, guest welcome and property information screens, access controls, guest-session privacy, faults, and approved integrations.

The module provides the guest-facing service and operational management layer. It does not select or replace television hardware, content distributors, streaming providers, property networks, room-control platforms, or content licensing arrangements.

## 2. Relationship to Existing Modules

- **0029 IT & Communications Management:** owns network topology, connectivity, infrastructure, IT asset references, technical monitoring, and infrastructure support.
- **0071 Guest In-Room Technology & Smart Room Management:** owns the broader room-device capability model and smart-room control boundaries. This module owns the television and entertainment service experience, not general smart-room automation.
- **0015 Asset & Maintenance Management:** owns physical asset records and repair work orders where applicable.
- **0019 Housekeeping & Room Readiness:** owns room readiness and housekeeping workflows; television status does not establish room readiness.
- **0022 Reservations & Front Office:** owns room assignment, stay lifecycle, room moves, and check-out.
- **0020 Guest Relations & CRM:** owns guest profile, preferences, and service history.
- **0053 Guest Portal & Digital Concierge:** owns authenticated browser-based guest self-service and digital concierge.
- **0066 Guest Property Experience & In-Stay Services:** owns the guest-facing property service catalogue and discovery experience.
- **0078 Guest Communication & Messaging:** owns communication preferences and cross-channel guest messaging.
- **0081 Guest Preferences, Privacy & Consent:** governs applicable guest preferences, notices, consent, and personal-data handling.
- **0018 Food & Beverage:** owns restaurant, menu, room-service, and F&B service information.
- **0028 Guest Facilities & Recreation:** owns facility and activity information, schedules, and reservations.
- **0024 Revenue & Rate Management:** owns approved pricing and rate information.
- **0023 Finance & Accounting:** owns financial records, charges, taxes, and payment.
- **0041 Integrations & API Management:** governs approved content, device, and provider integrations.
- **0045 Information Security & Privacy:** governs access, audit, data classification, and retention.
- **0049 Brand Management & Standards:** owns approved group and property brand standards.
- **0043 BI & Executive Reporting:** owns official KPI definitions and reporting.

This module must not duplicate the authoritative records or workflows of these modules.

## 3. Scope

The service may support:
- Television and entertainment endpoint inventory associated with rooms.
- Channel line-ups and property-specific channel availability.
- Approved information and entertainment content.
- Guest welcome screens and stay-relevant information.
- Guest discovery of hotel services, facilities, dining, and activities.
- Supported language and accessibility settings.
- Content scheduling and publication controls.
- Device/service health and fault reporting.
- Guest-session reset and privacy controls.
- Approved provider integrations and operational reporting.

Properties may use different television types, signal sources, content agreements, network designs, and capabilities. The platform must represent those differences through configuration and capability discovery rather than hard-coded assumptions.

## 4. Television Endpoint Inventory

Each managed endpoint should have:
- Unique internal endpoint or asset reference.
- Company, property, building, floor, and room association.
- Device category and model where known.
- Manufacturer and serial number where operationally appropriate.
- Installation and commissioning status.
- Supported capabilities, such as channel tuning, welcome screen, casting, or supported applications, only when verified.
- Provider or management-system reference where applicable.
- Software/firmware version where available and appropriate.
- Operational status and last known health.
- Maintenance and replacement history.

A room may contain more than one television or display, or none. The platform must not assume one television per room.

Physical device inventory and lifecycle remain aligned with Asset Management (0015) and IT & Communications (0029). This module maintains the guest-service association and experience configuration.

## 5. Endpoint and Service States

Keep distinct:
- Physical device condition.
- Network connectivity.
- Content source/provider availability.
- Guest-facing service availability.
- Room assignment and stay context.
- Content publication status.

Possible operational states include installed, configured, available, restricted, temporarily unavailable, fault reported, under maintenance, awaiting testing, decommissioned, or removed.

A device being online does not prove that every channel or application is available. A content provider outage must not be misreported as a room hardware failure.

## 6. Channel Line-Up and Television Services

Where supported by the property equipment and contracts, authorized staff may manage:
- Channel catalogue and channel identifiers.
- Channel names and logos where licensed.
- Channel categories and ordering.
- Property-specific availability.
- Language and accessibility metadata.
- Effective dates and schedule changes.
- Guest-visible channel guides.
- Restricted or unavailable channel notices.

The platform must not assume that every television endpoint supports centralized channel configuration. Where the provider or hardware does not expose that capability, staff may maintain informational channel guides without claiming to control the endpoint.

No channel package, subscription, provider, or licensing right is selected by this decision.

## 7. Entertainment Content and Sources

Potential content types include:
- Licensed television channels.
- Property-approved information and promotional screens.
- Hotel-produced videos and welcome messages.
- Approved third-party streaming services, where supported.
- Guest-accessible casting or personal-device streaming, only if explicitly approved and supported.
- Property-specific entertainment guides and event information.

Each content item should have, where applicable:
- Content owner and source.
- Rights/licensing status and evidence reference.
- Permitted properties and display contexts.
- Languages and accessibility metadata.
- Publication window and expiry.
- Approval status and approver.
- Version and change history.
- Provider or endpoint compatibility.

Do not upload, redistribute, or publicly display copyrighted content without appropriate rights. The platform must not infer that a guest's personal streaming subscription grants the hotel rights to redistribute that content.

## 8. Guest Welcome Screen and Stay Information

Where supported, a welcome screen may display limited stay-relevant information, such as:
- Approved welcome message.
- Guest display name only where authorized and appropriate.
- Property name and contact instructions.
- Check-out time and relevant property guidance.
- Wi-Fi connection instructions, subject to security review.
- Service discovery links or QR codes.
- Dining, facility, and activity information.
- Emergency and safety information approved by the property.

Personalized content must use the correct current room/stay association. Avoid exposing a guest's full legal name, booking reference, contact details, payment information, or other sensitive information on a screen visible from outside the room.

Welcome-screen content is informational and does not replace official guest notices, legal terms, emergency signage, or Front Office communications.

## 9. Guest Privacy and Session Lifecycle

- Bind personalized television content to the active room/stay context, not merely to the physical device.
- On check-in or room assignment, activate only the approved guest experience for that stay.
- On room move, remove the previous room's guest context and apply the new context through a controlled process.
- At check-out, clear guest-specific names, session tokens, account links, casting associations, application sessions, search history, and other personal settings where the platform or endpoint can manage them.
- Where endpoint capabilities do not support remote reset, provide a controlled manual reset task and track its completion.
- Do not expose prior guest activity to the next guest.
- Do not claim that a reset occurred when the endpoint/provider has not confirmed it.
- Do not collect guest viewing history or infer personal interests by default.

Reservations & Front Office (0022) remains authoritative for stay and room assignment. Privacy and retention follow 0045 and 0081.

## 10. Streaming, Casting, and Guest Accounts

Streaming applications, casting, and guest-owned accounts are optional and depend on verified endpoint capabilities and approved provider terms.

If enabled:
- Document supported devices, protocols, and service limitations.
- Require secure isolation between guest sessions.
- Do not store guest passwords or reusable account credentials in ordinary platform records.
- Prefer provider-supported temporary pairing or sign-out mechanisms.
- Reset or revoke temporary access at check-out and room move.
- Do not promise that a personal streaming service is available unless verified for that room and property.
- Provide a manual recovery procedure when remote sign-out is unsupported.
- Do not access a guest's personal account or content beyond the approved integration capability.

No streaming platform or casting protocol is selected by this decision.

## 11. Property Services and Information

The television experience may display approved links or information for:
- Restaurants, menus, and room service from F&B (0018).
- Facilities, recreation, and activities from 0028.
- Guest services and concierge from 0091 and 0066.
- Guest portal and digital concierge from 0053.
- Property notices and approved announcements from the relevant owners.
- Current rates or offers from Revenue (0024), subject to approval and effective dates.

This module is a presentation and discovery surface. It does not own service availability, restaurant inventory, activity capacity, booking acceptance, prices, or service fulfilment. Information should link to the authoritative workflow or clearly state when it is informational only.

## 12. Content Governance and Publication

- Maintain group-level brand and content standards with property-level approved variation.
- Support drafts, review, approval, scheduling, publication, expiry, withdrawal, and version history.
- Require appropriate rights and approvals before publication.
- Keep emergency/safety content under controlled ownership and approval.
- Prevent expired promotions, incorrect rates, and stale operational notices from remaining visible.
- Provide preview by property, room class, language, and endpoint capability where supported.
- Record who changed, approved, and published content.
- Do not allow AI-generated material to publish consequential, legal, safety, pricing, or policy statements without authorized human approval.

Brand Management (0049) owns brand standards; each operational department remains authoritative for its service content.

## 13. Languages and Accessibility

Support the platform's approved Arabic and English experience and allow additional property languages where configured. RTL/LTR presentation should be used where relevant and technically supported.

Content should use readable typography, sufficient contrast, clear navigation, captions or subtitles where available, and accessible alternatives where endpoint capabilities allow. Do not claim accessibility features that the actual device or content source does not support.

## 14. Guest Controls and Content Restrictions

Property policy may configure:
- Guest-visible channel categories.
- Age-appropriate content controls where legally and contractually supported.
- Content restrictions and PIN handling through approved endpoint/provider capabilities.
- Default language and subtitle options.
- Whether casting or personal streaming is enabled.
- Whether promotional content is displayed and in which contexts.

Do not store device PINs, provider passwords, or other secrets in ordinary application records. No universal parental-control behavior is assumed; legal, technical, and property policy review is required before enabling such controls.

## 15. Fault Reporting and Support

Guests or staff may report:
- No picture or no sound.
- Remote control missing or faulty.
- Incorrect channel guide or unavailable channel.
- Welcome screen not updated.
- Streaming/casting unavailable.
- Device not powering on.
- Network or content-source issue.
- Guest session not cleared.
- Other property-configured fault categories.

A support record should capture endpoint/room reference, reporter, timestamp, symptom, severity, assignment, status, provider reference, work-order reference, and resolution. Avoid collecting guest account credentials or unnecessary personal details.

Route physical equipment faults to Asset & Maintenance (0015), connectivity and configuration faults to IT & Communications (0029), and content/provider faults to the designated content or provider owner. Security or privacy incidents follow 0021 and 0045.

## 16. Maintenance and Return to Service

- Link physical repairs to the asset/work-order source of truth in 0015.
- Link network, device-management, and infrastructure faults to 0029.
- Record diagnosis, technician, work performed, replacement parts, testing, and restoration time.
- Validate basic guest-facing functionality before marking the service available.
- If a television or display is used for approved emergency/safety information, maintain the property's required alternative communication and signage procedures during outages.
- Keep room readiness (0019) separate from television service status.

## 17. Security and Access Controls

- Apply least privilege by company, property, role, and operational assignment.
- Restrict device management, provider configuration, content publication, and guest-session diagnostics to authorized roles.
- Protect integration credentials and tokens using an approved secrets-management approach.
- Audit changes to room associations, guest-session actions, channel configuration, content rights, publication, and provider settings.
- Separate content authoring from approval where appropriate.
- Do not expose internal network details, device administration interfaces, or provider credentials to guests.
- Do not use the television as a camera, microphone, or guest surveillance device under this decision.
- Do not activate microphones, cameras, voice assistants, or behavioral tracking by default.

## 18. Outages and Operational Continuity

The property must define fallback procedures for:
- Television hardware failure.
- Local network or power failure.
- Channel distributor or streaming provider outage.
- Content-management integration failure.
- Guest-session reset failure.
- Stale or unavailable property information.

The platform must distinguish confirmed endpoint status from last-known status and provider-reported status. It must not claim that a remote action succeeded without confirmation. Critical property and emergency information must have an approved alternative delivery method.

## 19. Reporting

Authorized reports may include:
- Television endpoints by property, room, capability, and state.
- Guest-facing service availability and provider outages.
- Channel/content configuration by property.
- Content publication and expiry status.
- Guest-session reset completion and exceptions.
- Fault volume, maintenance backlog, and restoration time.
- Content-rights and approval exceptions.
- Integration health and unresolved synchronization queues.

Minimize guest-level viewing or usage data. BI & Executive Reporting (0043) owns KPI definitions. Do not create guest viewing profiles by default.

## 20. Integrations and Source-of-Truth Boundaries

- 0004 Approval Workflows: controlled exceptions and publication approvals where required.
- 0015 Asset & Maintenance: physical endpoint assets and repairs.
- 0018 Food & Beverage: dining, menus, and room-service information.
- 0019 Housekeeping & Room Readiness: room readiness only.
- 0020 Guest Relations & CRM: canonical guest profile and service history.
- 0021 Security & Safety: incidents and emergency procedures.
- 0022 Reservations & Front Office: room assignment and stay lifecycle.
- 0023 Finance & Accounting: financial records and approved charges.
- 0024 Revenue & Rate: approved pricing and offers.
- 0028 Guest Facilities & Recreation: facility and activity information.
- 0029 IT & Communications: network, infrastructure, and technical ownership.
- 0041 Integrations & API Management: approved provider and device interfaces.
- 0043 BI & Executive Reporting: official KPI definitions.
- 0045 Information Security & Privacy: security, audit, and retention.
- 0049 Brand Management & Standards: group and property brand standards.
- 0053 Guest Portal: guest-facing browser self-service.
- 0066 Guest Property Experience: service discovery and in-stay service catalogue.
- 0071 Guest In-Room Technology: smart-room device capability boundaries.
- 0078 Guest Communication: guest communications and preferences.
- 0081 Guest Preferences, Privacy & Consent: guest privacy and consent requirements.
- 0091 Guest Concierge: personalized service coordination.

## 21. Explicit Exclusions

This decision does not authorize:
- Purchase or selection of televisions, displays, remotes, set-top boxes, networks, or device-management systems.
- Selection of channel distributors, streaming providers, casting protocols, or content licensing contracts.
- Redistribution of copyrighted content without appropriate rights.
- Collection of guest viewing history or behavioral profiling by default.
- Cameras, microphones, voice assistants, or room surveillance.
- Storage of guest passwords, provider secrets, or reusable account credentials in ordinary records.
- Replacing the smart-room platform, IT network management, or guest portal.
- Direct ownership of restaurant/activity availability, pricing, or booking fulfilment.
- A separate native iOS/Android application.
- Implementation, schema changes, migrations, provider onboarding, production configuration, deployment, or launch.

## 22. Pilot Decisions for Later Discovery

Before enabling this module at the pilot property, management, Front Office, IT, Legal, Security, Housekeeping, and relevant content owners must decide:
1. Which room types and physical endpoints are in scope.
2. Existing television models, set-top boxes, and verified capabilities.
3. Current channel sources, content agreements, and licensing evidence.
4. Whether centralized channel configuration is technically available.
5. Whether welcome screens and guest personalization are desired and what fields may be shown.
6. Which property services and information should appear and who owns each item.
7. Whether streaming or casting is permitted and which session-reset mechanism is supported.
8. How guest-specific settings are reset at room move and check-out, including manual fallback.
9. Content approval, publication, expiry, and emergency-notice ownership.
10. Required languages and accessibility capabilities.
11. Support ownership, provider escalation, and outage fallback.
12. Privacy, security, audit, and retention requirements.
13. Whether any integration is necessary for the pilot or whether a controlled manual content workflow is sufficient.

## 23. Approval Boundary

This document records approved product direction only. It does not authorize hardware or provider procurement, content licensing, new personal-data collection, streaming account integration, legal terms, schema or migration work, implementation, production configuration, deployment, or launch. Those require separate technical, operational, legal, privacy, security, and commercial review as applicable, followed by explicit approval.

## 24. Acceptance Principles

Later design and implementation must demonstrate that:
1. Television endpoints are independently identified and associated with property/room records.
2. Physical device condition, network connectivity, content-provider availability, guest-service state, and room occupancy remain distinct.
3. Channel and content configuration is property-aware and capability-based.
4. Content rights, ownership, approval, publication, and expiry are traceable.
5. Guest welcome content exposes only approved, minimal stay information.
6. Guest-specific settings and sessions are cleared at room move and check-out, with tracked fallback when remote reset is unsupported.
7. Guest accounts and credentials are not stored insecurely or transferred between stays.
8. Service discovery presents authoritative information from the owning modules and does not fabricate availability or prices.
9. Faults route to the correct IT, Asset, provider, or content owner.
10. Remote actions and reset operations are not reported as successful without confirmation.
11. No viewing-history profiling, recording, cameras, microphones, or surveillance is introduced by default.
12. All user-facing workflows remain within the single responsive Web Application.
13. No implementation or production activity occurs without separate approval.
