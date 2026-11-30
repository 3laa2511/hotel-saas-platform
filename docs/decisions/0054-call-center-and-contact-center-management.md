# 0054 — Call Center & Contact Center Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a centralized and property-aware capability to manage guest and prospective-customer interactions handled by reservation agents, reception teams, guest relations, and designated contact-center staff.

The module organizes interaction records, enquiries, call handling, follow-ups, routing, service quality, and operational reporting. It connects each interaction to the authoritative business workflow without becoming a competing reservation, CRM, complaint, or finance system.

## 2. Supported interaction channels

Support a configurable channel catalogue, potentially including:
- Inbound telephone calls.
- Outbound calls and scheduled callbacks.
- Missed-call follow-up.
- Website contact and booking enquiries.
- Guest portal assistance requests.
- Approved email, messaging, or social channels in future phases.
- Internal transfers and department referrals.

Only channels actually enabled and supported by an approved integration may be represented as live-connected. Manual interaction logging must remain possible where no telephony or messaging integration exists.

## 3. Contact and interaction records

- Create an interaction record with channel, direction, timestamp, responsible agent, contact reference, property context, reason/category, outcome, and follow-up requirement.
- Link to an existing guest, prospect, company, reservation, or service case where authorized.
- Avoid duplicate guest and prospect master records; Guest Relations & CRM remains the authoritative customer/guest profile source.
- Support an unknown or unverified caller without automatically merging their identity with an existing guest.
- Record contact preferences and communication restrictions from the authoritative consent/preference source.
- Preserve a chronological interaction history with controlled visibility and correction audit.
- Distinguish a new enquiry, service request, complaint, booking request, and confirmed reservation.

## 4. Inbound call handling

Where telephony integration is separately approved:
- Receive call events and present relevant caller/context information to authorized agents.
- Support configurable queues, skills, property routing, business hours, overflow, and escalation.
- Support call assignment, transfer, hold, wrap-up, and disposition tracking where the provider supports them.
- Display relevant existing guest or reservation context only after appropriate matching and access checks.
- Avoid exposing sensitive guest details based solely on caller ID.
- Handle abandoned calls, missed calls, unavailable queues, and provider outages with clear operational states.

Without an integration, agents may manually create and update interaction records; the platform must not claim to control a phone call it cannot actually observe.

## 5. Outbound calls and callback management

- Allow authorized agents to create callbacks with a reason, due date/time, priority, property, and assigned owner.
- Provide callback queues, reminders, reassignment, completion outcomes, and overdue escalation.
- Record outbound interaction attempts and outcomes.
- Respect communication preferences, consent, permitted calling hours, and applicable do-not-contact restrictions.
- Support approved campaign-related follow-ups through Sales & Marketing governance.
- Do not implement automated dialing or bulk calling without a separate legal, privacy, and provider review.

## 6. Reservation enquiries and booking handoff

- Allow agents to search authoritative availability and rates using approved Reservations and Revenue services.
- Capture booking enquiries and customer preferences before a reservation is created.
- Create or modify reservations only through the authorized Reservations workflow.
- Preserve rate conditions, guest composition, price confirmation, temporary holds, and idempotency rules from the source system.
- Distinguish an enquiry, quotation, temporary hold, pending booking, and confirmed reservation.
- Do not promise availability or a price based on stale or unverified information.
- Link the interaction to the reservation reference after successful creation or update.
- Record the source channel as call center/telephone where appropriate for revenue and channel reporting.

## 7. Service requests, complaints, and escalation

- Allow agents to log and route guest service requests to the responsible department.
- Route complaints and guest-experience cases to Guest Relations & CRM.
- Route room cleaning and amenities requests to Housekeeping.
- Route restaurant and room-service requests to F&B.
- Route maintenance, transport, recreation, and event requests to their authoritative modules.
- Track acknowledgement, owner, due time, status, and guest-safe follow-up reference.
- Support escalation rules based on severity, urgency, property, and service category.
- Do not create duplicate complaint, incident, quality, legal, or safety case records where a source module owns the case.
- Urgent safety or medical emergencies must follow approved property emergency procedures and applicable emergency services; this module is not an emergency dispatch replacement.

## 8. Agent workspace and workforce operations

- Provide an agent workspace with assigned interactions, callback tasks, queues, customer context, and approved scripts/knowledge.
- Support role-based skills, team, property, shift, and supervisor assignment.
- Provide supervisor views for queue workload, agent availability/status where supported, unresolved interactions, and escalations.
- Link agent employment, shifts, and attendance to HR and scheduling sources without creating duplicate employee records.
- Support approved quality reviews, coaching notes, and training referrals.
- Do not use unvalidated call counts or sentiment scores as automatic grounds for disciplinary or compensation decisions.

## 9. Scripts, knowledge, and service standards

- Maintain versioned call guides, FAQs, booking explanations, escalation procedures, and approved service scripts.
- Content ownership belongs to the relevant business function, with central governance where appropriate.
- Display current policy and rate information from authoritative sources rather than embedding stale values in scripts.
- Support Arabic and English scripts initially, with future languages configurable.
- Link training material to Learning & Training.
- Record the script/knowledge version used where required for quality review.

## 10. Telephony, PBX, and recording boundaries

- A future PBX/VoIP integration may provide call events, queue status, agent extension mapping, and call metadata.
- No telephony provider, PBX, VoIP platform, or hardware is selected by this decision.
- Call recording is disabled by assumption; no audio recording, transcription, voice biometrics, or automated emotion analysis is authorized.
- Any later recording capability requires explicit legal/privacy approval, clear notices, lawful basis, access controls, retention policy, and provider security review.
- Do not store call audio or transcripts in ordinary interaction notes.
- Store only the minimum metadata necessary for operational handling unless a separately approved purpose exists.
- Provider credentials and secrets must be stored in an approved secret-management system, not in interaction records.

## 11. Quality assurance and performance

- Support configurable quality-review forms and sampled interaction reviews.
- Record reviewer, review date, criteria version, evidence reference, findings, and coaching actions.
- Distinguish service quality, customer outcome, and agent productivity measures.
- Possible measures include answer time, abandonment, callback completion, first-contact resolution, booking conversion, complaint routing, and guest feedback.
- Define formulas, exclusions, time windows, and data quality before using metrics for comparisons.
- Avoid unfair comparisons across teams with different channel mix, opening hours, call complexity, or property demand.
- BI & Executive Reporting remains the owner of official KPI definitions and executive reporting.

## 12. Reporting and analytics

Provide permission-aware reports for:
- Interaction volumes by channel, property, category, and period.
- Inbound, outbound, missed, abandoned, and callback interactions where measurable.
- Queue workload and service-level performance.
- Enquiries, booking conversion, and confirmed reservations attributed to contact-center interactions.
- Complaint and service-request routing and resolution references.
- Agent and team workload with appropriate safeguards.
- Quality-review trends and coaching actions.
- Unresolved interactions and overdue callbacks.
- Data coverage and integration health.

Booked revenue, earned revenue, invoiced amounts, and collected cash must remain distinct and sourced from their authoritative modules.

## 13. Privacy, security, and compliance

- Enforce server-side access by company, property, team, role, and interaction sensitivity.
- Restrict access to personal contact details and sensitive interaction notes.
- Provide clear purpose and retention controls for interaction records.
- Respect guest communication preferences and applicable consent/do-not-contact rules.
- Avoid collecting unnecessary sensitive personal data.
- Protect interactions and integration events from unauthorized export or enumeration.
- Audit access, edits, exports, assignment changes, and sensitive escalations.
- Define data-subject access, correction, deletion, and legal-hold handling with Legal and Privacy governance.
- No covert monitoring, call recording, voiceprint identification, or employee surveillance is authorized.

## 14. Integrations and ownership boundaries

- Reservations & Front Office: availability, rate/booking handoff, reservation references, and status.
- Revenue & Rate Management: current rate plans, restrictions, promotions, and approved terms.
- Guest Relations & CRM: guest/prospect profiles, complaints, preferences, and service history.
- Housekeeping, F&B, Maintenance, Transportation, Guest Facilities, and Events: operational request handoff.
- HR, Scheduling, and Employee Self-Service: authorized employee and shift context.
- Learning & Training: scripts, knowledge, and agent development.
- Sales & Marketing: campaign source and approved follow-up.
- Integrations & API Management: telephony, PBX, VoIP, email, or messaging integrations after separate approval.
- BI & Executive Reporting: governed contact-center performance metrics.

The contact-center module owns interaction coordination and agent workflow, not the underlying business transactions or source records.

## 15. Application experience

- All agent and supervisor functionality is provided within the same responsive Web Application.
- Support Arabic and English, RTL/LTR, keyboard-oriented agent workflows, and accessible layouts.
- Optimize desktop/tablet workspace layouts while retaining usable mobile-browser access for authorized supervisors.
- No separate native mobile application or app-store distribution is included.

## 16. Explicit exclusions

- No unapproved PBX, VoIP, call-routing, email, messaging, or social-channel provider.
- No call recording, audio storage, transcription, voice biometrics, or emotion analysis by default.
- No automatic dialing or bulk contact campaigns.
- No separate CRM, reservation, complaint, or financial ledger.
- No authority to confirm a booking outside the Reservations workflow.
- No promise of live call monitoring or routing where a provider integration does not exist.
- No emergency dispatch replacement.
- No implementation, production deployment, or external data sharing authorized by this decision.

## 17. Open questions for later design

1. Which properties and teams will use a centralized contact center versus local reception/reservations?
2. Which channels are required in the pilot?
3. What PBX/VoIP/telephony equipment and provider are currently available?
4. Are call queues, IVR, extensions, and skill-based routing required?
5. What are the operating hours, languages, service targets, and escalation coverage?
6. Which interaction categories, dispositions, and scripts are needed?
7. Which roles may see guest identity and reservation context?
8. What callback and missed-call follow-up rules apply?
9. What consent and do-not-contact rules apply by channel and jurisdiction?
10. Is call recording ever required, and what legal/privacy safeguards would apply?
11. Which agent quality criteria and performance metrics are fair and useful?
12. What integration and outage fallback procedures are required?
13. Which communications providers, if any, should be evaluated in a later phase?
14. What retention and access rules apply to interaction notes and metadata?

## 18. Approval boundary

This decision approves the Call Center & Contact Center capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, telephony procurement, call recording, transcription, external messaging integrations, or changes to the existing Supabase project. Those require separate technical, legal, privacy, security, commercial, and operational review and explicit approval.
