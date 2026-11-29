# Decision 0020 — Guest Relations, Guest Profiles, and CRM

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Product delivery: One responsive web application; no separate native mobile application.
- Related decisions: 0001 (product scope and trial), 0002 (central and property departments), 0005 (employee accounts and role assignments), 0014 (central document management), 0018 (food and beverage operations), 0019 (housekeeping and room readiness).

## Context

The company needs a consistent way to understand and serve guests across its managed properties while preserving each property's ability to handle day-to-day guest relations. Guest information, stay history, service requests, preferences, complaints, feedback, and follow-up actions should be connected to the operational systems without exposing unnecessary personal information or creating uncontrolled duplicate guest records.

## Decision

Adopt an integrated Guest Relations and CRM capability across the company portfolio. It will provide a controlled guest profile, stay-linked service history, guest requests and cases, complaint handling, feedback, VIP service coordination, and lost-and-found tracking. The capability will be delivered within the platform's single responsive web application.

### 1. Guest profile and identity matching

- Maintain a guest profile with the minimum information needed for reservations, check-in, service delivery, communication, and lawful recordkeeping.
- Support names, contact details, preferred language, and other configurable profile fields where justified by an approved business purpose.
- Support duplicate detection and controlled profile merging; preserve references and audit history when records are merged.
- Do not assume that matching names or phone numbers alone prove two records belong to the same person.
- Distinguish a guest profile from a reservation, a stay, a payer, a company account, and an accompanying guest.
- Allow authorized staff to create or update guest records from permitted operational workflows.
- Preserve source references and record provenance when guest details originate from a reservation, booking channel, or authorized import.
- Do not require collection of identity-document images or sensitive personal details unless separately approved under applicable legal and privacy requirements.

### 2. Stay history and portfolio recognition

- Link guest profiles to reservations, stays, room assignments, folios, F&B orders, service requests, complaints, and feedback where access is authorized.
- Provide an authorized view of previous stays across the company's portfolio to support guest recognition and service continuity.
- Show relevant stay history without granting every property unrestricted access to all guest data.
- Distinguish confirmed facts from staff-entered notes and guest-provided preferences.
- Preserve historical reservation and folio records if a guest profile is corrected or merged.
- Do not infer sensitive attributes or create hidden guest classifications from behavior.

### 3. Guest preferences and service notes

- Support structured preferences such as preferred language, room preferences, housekeeping timing, pillow preferences, and other service-related choices.
- Allow property-specific operational notes when there is a legitimate service need and suitable access restriction.
- Record the source, author, timestamp, and applicable scope for material preferences and notes.
- Allow guests or authorized staff to correct outdated or inaccurate preferences.
- Provide configurable expiry or review dates for notes that should not be retained indefinitely.
- Do not store subjective, discriminatory, speculative, or unnecessary sensitive commentary about guests.
- Separate service preferences from medical, accessibility, or other sensitive information; any such information requires a defined purpose, restricted access, and approved handling policy.

### 4. Guest requests and service coordination

- Provide a unified request register for requests received through authorized hotel channels and entered by staff.
- Support request categories such as housekeeping, maintenance, F&B, transport coordination, front desk, concierge, and other property-defined services.
- Link requests to the relevant guest, reservation/stay, room, property, and originating department where applicable.
- Track priority, status, assigned team/person, timestamps, due time, resolution, and guest communication.
- Support assignment, reassignment, escalation, and handoff between departments with a full activity history.
- Allow authorized staff to record completion and, where appropriate, guest confirmation.
- Provide dashboards for open, overdue, urgent, and recently resolved requests.
- A service request does not itself authorize a charge, room move, reservation change, or other financial/operational action; those actions follow their owning workflows.

### 5. Complaints, incidents, and service recovery

- Manage complaints and service incidents as structured cases with category, severity, property, related stay, description, owner, status, and resolution.
- Support configurable workflows such as received, acknowledged, assigned, investigating, action required, resolved, closed, and reopened.
- Allow escalation to department heads, property management, or central management according to policy.
- Record investigation notes, actions, response commitments, root cause where known, and resolution outcome.
- Support service-recovery actions such as apology, replacement service, amenity, discount request, or refund request, subject to approval workflows and financial permissions.
- Do not automatically grant discounts, refunds, compensation, or free services merely because a complaint is recorded.
- Keep sensitive complaint details visible only to roles with a legitimate need.
- Preserve an auditable history; closed cases are corrected or reopened through controlled actions rather than silently overwritten.

### 6. Guest communication history

- Record relevant guest communications and contact attempts associated with a guest, case, request, reservation, or stay.
- Support communication channels as configured by the company, such as in-person, telephone, email, and approved messaging channels.
- Record channel, timestamp, responsible employee, purpose, outcome, and relevant message content or a restricted reference where retention is not appropriate.
- Support reusable message templates subject to company approval and property localization.
- Track communication preferences and applicable consent or opt-out status before sending promotional communications.
- Distinguish operational messages about an active reservation or service request from marketing communications.
- Do not assume any specific messaging provider, email service, or automated marketing integration.

### 7. VIP and special-service coordination

- Support configurable VIP or service-priority designations based on explicit company policy and authorized business criteria.
- Allow approved arrival preparation tasks, room-readiness coordination, welcome amenities, and service handoffs.
- Link VIP preparation to reservations, Front Office, Housekeeping, F&B, and other responsible departments.
- Restrict who can assign, view, or change VIP designations.
- Record the reason, author, effective period, and review/expiry where appropriate.
- VIP status does not bypass payment, safety, room availability, or approval controls.

### 8. Guest feedback, surveys, and reputation follow-up

- Support configurable post-stay surveys and in-stay feedback capture.
- Record rating scales, structured questions, free-text feedback, submission time, property, and linked stay where available.
- Support survey templates and versions so historical responses retain the question context used.
- Provide reporting by property, department, service category, and time period.
- Allow authorized teams to create follow-up cases from negative or actionable feedback.
- Distinguish internal survey responses from public reviews on external platforms.
- External review monitoring, response publishing, and reputation-platform integrations are optional future capabilities and are not assumed in the initial scope.
- Do not treat a survey score alone as proof of an employee's performance or misconduct.

### 9. Lost and found

- Provide a lost-and-found register for items found in guest rooms and public areas or reported missing by guests.
- Record item description, category, found location, date/time, finder, secure storage location, status, and related room/stay/case where known.
- Support statuses such as reported, found, stored, matched, guest contacted, collection arranged, returned, transferred, donated, or disposed according to policy.
- Record claimant verification and handover details before marking an item as returned.
- Support private notes and attachments where permitted.
- Apply configurable retention, storage, disposal, and unclaimed-property procedures based on applicable law and company policy.
- Do not expose identifying details of claimants or found items to unauthorized users.

### 10. Guest data access, privacy, and retention

- Apply role-based and property-aware access to guest profiles, stay history, contact details, notes, complaints, and attachments.
- Central access to portfolio-level guest information must be explicitly assigned and auditable.
- Frontline employees see only the information needed for their duties and current property/service context.
- Mask or restrict sensitive contact and personal data in lists, exports, and operational screens where full details are not required.
- Audit profile viewing or sensitive-data access where appropriate, as well as creation, modification, merge, export, and deletion/restriction actions.
- Support configurable retention, correction, access restriction, and deletion/anonymization workflows where legally permitted.
- Legal basis, guest notices, consent language, data-subject request handling, retention periods, cross-border transfers, and applicable jurisdictional obligations must be confirmed before production use.
- Do not use guest data for unrelated profiling, advertising, or external sharing without an approved lawful basis and policy.

### 11. Web application and operational access

- Deliver all Guest Relations and CRM screens within the same responsive web application used by the rest of the hotel platform.
- Support desktop, tablet, and mobile browser layouts for authorized reception, guest-relations, and management staff.
- Do not build a separate native mobile app for guests or employees as part of this decision.
- Any future guest self-service portal, web check-in experience, or installable PWA is a separately scoped capability and does not imply a native application.

### 12. Reporting and management oversight

- Provide dashboards for guest requests, response and resolution times, complaint categories, escalation rates, feedback trends, repeat stays, and service-recovery actions.
- Support filtering by property, department, case owner, service category, and time period.
- Provide portfolio-level reporting to authorized central roles and property-level views to authorized local roles.
- Define KPI calculations centrally and preserve metric definitions over time.
- Avoid rankings or performance conclusions that ignore case complexity, staffing, occupancy, or data completeness.

### 13. Audit and integration boundaries

- Maintain traceable links between guest records and the owning operational records in Reservations, Front Office, Folios/Finance, F&B, Housekeeping, Maintenance, and Lost and Found.
- The Guest Relations module is not the source of truth for reservation availability, room status, inventory, payment settlement, or accounting entries.
- Financial compensation requests must pass through the applicable approval and finance workflows.
- Record actor, timestamp, property, action, reason, and linked record for material changes.
- Preserve closed cases and historical guest interactions according to approved retention policy.

### 14. Initial delivery boundary

The initial implementation should prioritize:
- Guest profile creation, lookup, duplicate detection, and controlled correction.
- Authorized stay history and links to reservations and folios.
- Guest request register with assignment, status, escalation, and departmental handoff.
- Complaint and service-recovery case workflows.
- Basic guest preferences with restricted notes and audit.
- Lost-and-found register and handover tracking.
- Basic feedback capture and operational reporting.
- Role- and property-scoped access within the responsive web application.

Advanced marketing automation, loyalty points, public review-platform integrations, guest mobile apps, AI sentiment scoring, and automated guest profiling are not prerequisites for the initial release.

## Consequences

- Staff can provide more consistent service across the company's managed properties using a shared, permission-controlled guest record.
- Requests and complaints become trackable work items with clear ownership, deadlines, escalation, and resolution history.
- Guest feedback and lost-and-found operations become auditable and reportable.
- The company gains portfolio-level service visibility without giving every employee unrestricted access to guest information.
- Privacy, data minimization, and retention controls are foundational requirements rather than later add-ons.

## Open questions for later decisions

- Which guest identity fields are required at each stage of reservation, check-in, and service?
- What guest data may be shared across properties, and which roles may access it?
- Which preferences and operational notes are permitted, and when must they expire?
- What are the complaint severity levels, escalation times, and service-recovery approval limits?
- Which communication channels and providers will be used, and what consent/opt-out rules apply?
- Which VIP criteria and approval roles are appropriate?
- What survey questions, rating scales, and KPI definitions should be standardized?
- What lost-and-found retention, claimant verification, and disposal rules apply?
- Which jurisdiction's privacy, hospitality, consumer, and record-retention requirements apply, and where will guest data be hosted?
