# 0078 — Guest Communication & Messaging Management

- **Status:** Approved product decision
- **Decision area:** Guest-facing communication, messaging, and conversation coordination
- **Scope:** Company-wide communication governance with property-level execution
- **Product surface:** Existing responsive Guest Portal and staff interfaces within the single Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a unified, auditable communication experience between guests and the operating company before arrival, during a stay, and after departure. The module manages conversations, messages, routing, assignment, response expectations, and communication history. It connects guests to the appropriate hotel team while preserving each operational module as the source of truth for the service, transaction, or case being discussed.

## 2. Operating model

- Head Office defines communication policies, approved channels, templates, language standards, escalation rules, and portfolio reporting.
- Each property configures its service queues, working hours, local contact information, and authorized teams.
- Central contact-center agents may handle conversations across assigned properties; property staff handle conversations within their authorized scope.
- Guests use the existing browser-based Guest Portal. Staff use the same responsive Web Application on desktop, tablet, or mobile browsers.
- Conversations may be initiated by guests or authorized staff and may be associated with a reservation, stay, guest profile, service request, complaint, event, or other relevant record.
- A conversation is a communication record, not a replacement for the underlying business record.

## 3. Conversation identity and context

- Link conversations to the authoritative guest identity from CRM and, where applicable, an active or historical reservation/stay from Reservations & Front Office.
- Support pre-arrival enquiries, in-stay communication, post-stay follow-up, and general property enquiries.
- Allow a guest to have more than one conversation when topics or service teams differ.
- Support a conversation involving authorized staff from more than one department while retaining clear ownership and access boundaries.
- Distinguish the guest, reservation holder, payer, corporate contact, and other authorized participants.
- Do not expose one guest's messages or stay information to another guest merely because they share a room, reservation, group, or payment responsibility.
- Where identity is not yet verified, keep the conversation in a limited enquiry state and do not disclose private reservation or folio information.

## 4. Conversation lifecycle

Support configurable states such as:

- New.
- Awaiting verification.
- Open.
- Assigned.
- In progress.
- Waiting for guest.
- Waiting for another department or external party.
- Escalated.
- Resolved.
- Closed.
- Reopened.

Record state changes, actor, timestamp, reason, assignment, and next expected action. A resolved conversation may be reopened under policy when the guest replies or the issue recurs. Closing a conversation does not close the linked operational case, reservation, work order, or financial transaction.

## 5. Messaging and supported content

- Support text messages and approved structured message types.
- Support permitted attachments such as images or documents only under configured file size, type, malware-scanning, privacy, and retention rules.
- Provide message timestamps, sender identity, delivery state where reliably available, and read state where the channel actually supports it.
- Distinguish sent, accepted by channel, delivered, read, failed, and unknown states; do not invent delivery confirmation.
- Preserve the original message content and any approved correction or moderation history.
- Support Arabic and English, including RTL/LTR rendering.
- Avoid collecting payment card data, passwords, bank credentials, identity documents, or unnecessary sensitive information through free-text chat.
- Provide clear guidance when guests attempt to submit sensitive data and route them to an approved secure workflow instead.

## 6. Internal routing and ownership

- Route conversations by property, topic, language, urgency, guest context, and service queue.
- Configurable queues may include Front Office, Reservations, Housekeeping, Maintenance, F&B, Guest Relations, Transportation, Events, Recreation, Finance enquiries, and central Contact Center.
- Support manual assignment, reassignment, queue assignment, skills/language matching, and supervisor takeover.
- Maintain one accountable owner at a time while allowing authorized collaborators to contribute.
- Support internal notes that are never visible to guests and clearly distinguish them from guest-visible replies.
- Record transfer reason, originating queue, receiving queue, and handover context.
- Prevent unauthorized cross-property access through server-side authorization.

## 7. Operational handoff and source-of-truth boundaries

A conversation may link to or request action from another module, but it must not duplicate that module's workflow.

- **Reservations & Front Office:** booking enquiries, reservation changes, room assignment, check-in/out, and folio questions.
- **CRM / Guest Complaint & Service Recovery:** guest profile, complaints, service-recovery case, preferences, and guest relationship history.
- **Housekeeping:** cleaning, linen, amenities, and room-readiness requests.
- **Asset & Maintenance:** defects, repairs, and maintenance work orders.
- **F&B:** dining, room-service, and outlet order enquiries.
- **Transportation & Fleet:** transfer requests and transport coordination.
- **Guest Facilities & Recreation:** facility bookings, spa, wellness, and activities.
- **Events & Conference Management:** event enquiries and event service coordination.
- **Finance & Accounting:** invoice, payment, refund, and accounting enquiries.
- **Security & Safety:** safety concerns and incidents through restricted escalation procedures.
- **Guest Portal & Digital Concierge:** guest self-service content and request entry points.

When an operational request is created, store the authoritative record reference and current status where permitted. Do not mark the conversation resolved merely because a request was forwarded; resolution should reflect the communication outcome and, where relevant, the linked service outcome.

## 8. Response templates and knowledge guidance

- Support centrally approved and property-specific message templates.
- Templates may cover booking acknowledgement, arrival instructions, check-in information, service updates, operating hours, checkout guidance, and follow-up.
- Maintain template owner, language, version, approval state, effective date, and applicable property/channel.
- Allow authorized staff to personalize approved templates without changing mandatory legal or policy text.
- Link staff to approved knowledge articles, policies, and FAQs.
- Retire or update outdated content through controlled publication.
- AI-assisted reply drafting may be considered only under the separately approved AI & Business Automation governance; generated content requires human review and authorization before sending.
- Do not allow untrusted guest message content to override system instructions or trigger privileged actions.

## 9. Working hours, service levels, and escalation

- Configure service hours, holidays, time zones, after-hours handling, and queue coverage by property or central team.
- Define response targets by conversation topic, priority, channel, and service queue.
- Distinguish first response time, subsequent response time, resolution time, waiting time, and time outside service hours.
- Support alerts for unassigned, overdue, or high-priority conversations.
- Escalate to supervisors or responsible departments based on configurable rules.
- Safety or emergency messages must be directed to the property's approved emergency procedure and must not rely on ordinary chat response targets.
- Do not imply that the messaging channel is continuously monitored unless staffing and operating policy guarantee it.
- SLA definitions and official KPI formulas remain governed by Business Intelligence & Executive Reporting.

## 10. Notifications and channel strategy

- Show new guest messages and assignment/escalation events inside the Web Application.
- Guest notifications may appear inside the existing Guest Portal.
- Email, SMS, WhatsApp, voice, social messaging, or other external channels require a separate provider assessment, approval, consent policy, and integration decision.
- No external communication provider or channel is selected by this decision.
- Where an external channel is approved, preserve channel identity, message references, consent/preference state, delivery callbacks, and reconciliation history.
- Do not send sensitive reservation, folio, identity, or health details in insecure notification previews.
- Respect guest communication preferences, unsubscribe/suppression rules, and jurisdictional requirements.
- Prevent duplicate outbound messages through idempotency and channel event reconciliation.

## 11. Attachments and document handling

- Store permitted attachments through the approved private DMS/storage architecture.
- Apply file type and size restrictions, malware scanning, access checks, encryption, and retention controls.
- Do not make attachments publicly accessible or expose predictable permanent URLs.
- Link formal documents, invoices, and signed records to their authoritative DMS or issuing module rather than maintaining uncontrolled copies in chat.
- Restrict sensitive evidence and internal-only attachments to authorized roles.
- Avoid using chat as a repository for identity documents, medical records, payment credentials, or other sensitive material.

## 12. Guest experience and accessibility

- Integrate the conversation inbox into the existing Guest Portal without creating a separate guest application.
- Display clear conversation topics, current status, responsible team where appropriate, and expected next steps.
- Support multiple conversations, unread indicators, message history, and safe attachment previews.
- Provide clear notices when a conversation is outside service hours or is not an emergency channel.
- Support Arabic and English with correct RTL/LTR layout.
- Ensure keyboard navigation, accessible labels, readable contrast, and responsive desktop/tablet/mobile browser layouts.
- Preserve guest privacy when multiple people share a device or browser session.

## 13. Quality, supervision, and staff controls

- Support supervisor views for queue workload, overdue conversations, escalations, and unresolved guest messages.
- Allow authorized quality sampling and review under transparent employee policies.
- Record staff assignments, transfers, replies, internal notes, and supervisory interventions.
- Do not use hidden monitoring or covert employee surveillance.
- Any conversation scoring or performance assessment must follow HR, employee privacy, and Quality governance.
- Avoid automatically disciplining or changing employee status based on message analytics.
- Staff access and role changes follow HR and Information Security & Privacy Management controls.

## 14. Reporting and analytics

Provide authorized reports such as:

- New, open, resolved, closed, and reopened conversations.
- Conversation volume by property, channel, language, topic, and service queue.
- First response, subsequent response, resolution, and waiting times.
- Unassigned and overdue queues.
- Escalation frequency and handoff delays.
- Guest satisfaction feedback linked to communication, where collected through approved CRM/survey workflows.
- Repeat contacts and recurring topics.
- Channel delivery failures and integration health where applicable.
- Staff workload and queue capacity using approved, transparent measures.

Distinguish message counts from unique conversations, guest enquiries from operational requests, and response metrics from actual service resolution. BI owns official KPI definitions and executive reporting.

## 15. Privacy, security, and audit

- Enforce server-side authorization for guest, conversation, message, attachment, property, and linked-record access.
- Verify guest identity before exposing private stay, folio, or profile details.
- Apply rate limits, abuse prevention, secure sessions, attachment scanning, and protection against message/attachment enumeration.
- Record message creation, edits where permitted, deletion/tombstone actions, access, assignment, routing, status changes, and outbound delivery events.
- Preserve evidence required for disputes or legal holds according to approved policy.
- Define message retention, deletion, export, and legal-hold rules with Legal and Information Security.
- Keep secrets, access tokens, payment credentials, and authentication codes out of messages and logs.
- Treat all guest-supplied message text and attachments as untrusted input.
- Do not enable automatic call recording or voice transcription by implication; any voice channel or recording requires separate legal, privacy, and provider decisions.

## 16. Integrations and source-of-truth boundaries

- **CRM / Guest Relations:** guest identity, preferences, communication history, and complaint/case ownership.
- **Reservations & Front Office:** reservation and stay context, booking actions, room assignment, and folio references.
- **Guest Portal & Digital Concierge:** guest messaging interface and authenticated self-service experience.
- **Call Center & Contact Center Management:** agent queues and voice-call coordination where separately approved; this module remains the conversation/message workspace.
- **Housekeeping, Maintenance, F&B, Transportation, Recreation, Events, Finance, and Security:** authoritative operational workflows for routed requests.
- **Central DMS:** approved document and attachment storage.
- **Information Security & Privacy Management:** access control, privacy, security, and audit governance.
- **Integrations & API Management:** approved external messaging providers, webhooks, idempotency, retries, and reconciliation.
- **AI & Business Automation:** optional reviewed drafting and classification only under separate approval.
- **Business Intelligence:** official KPI definitions and reporting.

## 17. Explicit exclusions

This module does not:

- Replace CRM guest records or the Guest Complaint & Service Recovery case lifecycle.
- Replace operational tasks, reservations, work orders, financial transactions, or service fulfilment.
- Guarantee a response outside published and staffed service hours.
- Claim message delivery or reading without reliable channel confirmation.
- Select or authorize WhatsApp, SMS, email, voice, social, or other external providers.
- Automatically send unreviewed AI-generated replies.
- Provide emergency dispatch or replace emergency services.
- Enable covert employee monitoring, default call recording, or unrestricted conversation access.
- Store payment credentials, passwords, or unnecessary sensitive documents in chat.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, external data sharing, or production data access.

## 18. Open decisions for later discovery

- Which communication channels are required for the pilot: in-portal messaging only or selected external channels?
- Which teams and service queues will handle guest conversations?
- What service hours, holiday calendars, and after-hours procedures apply?
- What first-response and resolution targets should apply by topic and priority?
- Which guest verification process is required before showing reservation-specific context?
- What attachment types, size limits, retention periods, and privacy restrictions apply?
- Which templates and knowledge articles are required in Arabic and English?
- Which conversations should create CRM cases versus direct operational requests?
- What is the escalation process for safety, medical, security, and urgent room issues?
- Which external provider integrations should be evaluated, and what delivery/reconciliation capabilities are required?
- What employee quality-review and access policies are approved?
- What reporting definitions and guest satisfaction measures should BI standardize?

## 19. Approval boundary

This decision approves the product scope and intended behavior of Guest Communication & Messaging Management only. It does not approve implementation, schema design, migrations, production integrations, messaging-provider selection, voice/call recording, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
