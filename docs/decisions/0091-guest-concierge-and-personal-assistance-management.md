# 0091 — Guest Concierge & Personal Assistance Management

- **Status:** Approved product decision
- **Decision area:** Concierge operations and personalized guest assistance
- **Scope:** Company-wide service standards with property-level execution
- **Product surface:** Existing responsive internal Web Application and Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Establish a coordinated concierge capability for receiving, understanding, arranging, tracking, and closing guest requests that require personalized assistance or coordination across hotel departments and approved external providers.

The concierge acts as a guest-facing service coordinator. It does not replace the specialist systems that own the actual booking, operational fulfilment, dispatch, pricing, payment, or compliance process.

## 2. Operating Model

- Head Office defines group-wide service standards, approved service categories, escalation principles, and reporting expectations.
- Each property configures available concierge services, operating hours, staffing, local providers, and service levels.
- Services may be delivered by concierge staff, front office, another authorized property department, or an approved external provider.
- The capability supports the company's property types where concierge assistance is offered.
- The internal workflow is part of the existing responsive Web Application and works on desktop, tablet, and mobile browsers.
- Guests may submit and follow eligible requests through the existing Guest Portal.
- No separate native iOS or Android application is included.

## 3. Concierge Service Catalogue

Provide a configurable catalogue of assistance categories, which may include:
- Local information and recommendations.
- Restaurant discovery and reservation assistance.
- Shopping and personal errand coordination.
- Local activity, attraction, and experience enquiries.
- Special occasion and celebration coordination.
- Guest-specific requests requiring coordination across departments.
- Appointment and service-provider assistance.
- Accessibility-related coordination.
- Guest arrival, departure, and transfer assistance.
- Other property-approved personal assistance.

Each service definition may specify:
- Stable service identifier and bilingual display name.
- Description, category, and property availability.
- Request channels and operating hours.
- Required information and optional preferences.
- Responsible department or queue.
- Expected response and fulfilment targets.
- Whether the service is complimentary, chargeable, entitlement-based, or subject to confirmation.
- Approval, safety, privacy, and escalation requirements.
- Whether fulfilment is internal or depends on an external provider.

A catalogue entry is not a promise that a provider has availability. Availability and confirmation must come from the authoritative provider or specialist module.

## 4. Request Intake and Case Management

Accept requests from authorized channels:
- Guest Portal.
- Front Office and authorized staff.
- Contact Center (0054).
- Approved internal channels and integrations.

A concierge request should capture only information needed to coordinate the task:
- Unique request reference.
- Guest and stay reference, where applicable.
- Request category and concise description.
- Desired date/time and flexibility.
- Number of participants or relevant party details, where necessary.
- Guest preferences and accessibility instructions voluntarily supplied for this request.
- Preferred contact channel.
- Internal owner, assigned team, and priority.
- Linked specialist service references.
- Estimated cost or quotation reference when supplied by an authoritative source.
- Status, timestamps, communications, and outcome.

Requests made before check-in or after check-out may be supported according to property policy, without falsely creating an active stay.

## 5. Request Lifecycle

Support configurable statuses such as:
1. Draft or received.
2. Awaiting clarification.
3. Under review.
4. Awaiting availability or provider response.
5. Awaiting quotation.
6. Awaiting guest approval.
7. Awaiting internal approval.
8. Accepted for coordination.
9. Referred to a specialist department or provider.
10. Confirmed by the authoritative service owner.
11. In progress.
12. Fulfilled.
13. Partially fulfilled.
14. Unable to fulfil.
15. Cancelled.
16. Closed.

The request status is distinct from a restaurant reservation, transport booking, excursion booking, event booking, payment, or service-delivery status. A concierge case must not be marked confirmed merely because it was forwarded to another department or provider.

## 6. Coordination and Task Assignment

- Assign a request to an individual, team, department, or approved provider queue.
- Support task ownership, due times, priorities, internal notes, and escalation.
- Allow a single concierge case to coordinate multiple linked tasks where a guest request spans several services.
- Each linked task retains its own specialist owner and authoritative status.
- Record acceptance, reassignment, escalation, and handover history.
- Support shift handover and continuity for open guest requests.
- Prevent unauthorized users from viewing or changing requests outside their property and role scope.
- Supervisors may reassign or escalate according to configured permissions.

## 7. Specialist Ownership and No-Duplication Rules

The concierge coordinates the guest request but does not become the system of record for the following:

- Restaurant reservations and dining inventory: Reservations & Front Office (0022) and the relevant Food & Beverage operation (0018), using an approved reservation source where applicable.
- Guest travel, excursions, and local experiences: module 0088.
- Airport and station transfers: module 0089; actual fleet dispatch belongs to Transportation & Fleet (0030).
- Guest arrival/departure journey coordination: module 0059.
- Special occasions and celebrations: module 0087.
- Events and conference services: module 0031.
- Room service and in-room dining: module 0072 and Food & Beverage (0018).
- Guest facilities and recreation: module 0028.
- Guest packages and bundles: module 0084.
- Guest corporate benefits: module 0085.
- VIP recognition and playbooks: module 0086.
- Guest special assistance and accessibility needs: module 0065, with relevant operational departments.
- Guest service requests and in-stay service catalogue: module 0066.
- Guest communications and messaging: module 0078.
- Complaints and service recovery: module 0063.
- Payments, refunds, folios, and accounting: Finance (0023) and Guest Billing (0076).

Where a specialist module exists, create a linked request or task through an approved interface. Do not create a parallel booking, availability calendar, price list, dispatch board, guest identity, or financial ledger.

## 8. Recommendations and Local Information

Concierge staff may provide curated recommendations based on:
- Property-approved local information.
- Guest-stated interests and preferences.
- Accessibility and practical suitability.
- Verified provider details and current information where available.
- Company and property standards.

Requirements:
- Clearly distinguish a recommendation from a confirmed booking or guaranteed service.
- Record the source and last verification date for managed local information where appropriate.
- Do not claim real-time opening hours, availability, prices, safety, or quality without a reliable current source.
- Disclose relevant limitations, provider terms, and uncertainty to the guest.
- Do not accept undisclosed commissions or manipulate recommendations contrary to company policy.
- Any sponsored placement or commercial relationship must be disclosed according to approved policy.
- Do not scrape third-party services or bypass their terms.

## 9. Quotations, Guest Approval, and Commitments

- A concierge may request a quotation from an authorized internal department or external provider.
- The quoted amount, currency, validity, inclusions, exclusions, cancellation terms, and source must be retained when provided.
- The guest must explicitly approve chargeable services before the company makes a non-reversible commitment on their behalf, except where a documented authorization already applies.
- Internal approval requirements remain governed by Approval Workflows (0004).
- Do not infer consent from a guest enquiry or recommendation request.
- Do not guarantee a provider's service until the authoritative provider confirms it.
- Changes to price, scope, timing, or cancellation terms require renewed guest approval where materially relevant.
- Do not make payments, accept financial liability, sign contracts, or place orders outside approved delegated authority.

## 10. Guest Communication

- Use Guest Communication & Messaging (0078) as the unified communication owner.
- Use Guest Portal (0053) for secure request submission and status updates where appropriate.
- Contact Center (0054) may create or update a concierge request for an authorized guest interaction.
- Keep communication history linked to the request without duplicating the canonical message store.
- Record guest-visible updates separately from staff-only notes.
- Do not expose internal deliberations, provider credentials, staff personal contact details, or restricted operational information.
- Respect guest channel preferences and consent requirements under module 0081.
- Do not send marketing messages under the guise of service updates.

## 11. Guest Identity, Preferences, and Privacy

- CRM and Guest Identity (0079) remain authoritative for guest identity.
- Guest Accounts (0080) govern authenticated self-service access.
- Preferences, privacy notices, and consent (0081) remain authoritative.
- Use the minimum guest information necessary to fulfil the request.
- Treat travel plans, shopping requests, personal appointments, room details, and contact details as confidential.
- Do not infer sensitive personal traits or use them to personalize recommendations.
- Do not record payment credentials, identity-document copies, or unnecessary medical details in concierge notes.
- Restrict access by property, role, request assignment, and legitimate operational need.
- Apply retention and deletion rules to request details, attachments, and communication references.
- For accessibility or special assistance, use only the operational details necessary and restrict access appropriately.

## 12. External Providers and Third-Party Services

- Use approved suppliers and partners managed through Partner & Vendor Relationship Management (0051), Procurement (0016), and Legal (0035), as applicable.
- Record provider identity, service scope, contact route, quote/confirmation reference, and relevant terms.
- Do not treat a provider as approved merely because a staff member has used them before.
- Provider onboarding, due diligence, insurance, licensing, contracts, and service standards remain with their owning functions.
- External provider confirmation must be distinguishable from an internal concierge status.
- Define responsibility for guest data sharing and obtain the required legal/privacy approvals before any integration or disclosure.
- No specific restaurant booking platform, marketplace, travel provider, payment gateway, or messaging vendor is selected by this decision.

## 13. Safety, Suitability, and Escalation

- Staff must follow approved company and property safety policies when recommending or arranging services.
- Escalate suspected fraud, unsafe providers, harassment, emergencies, or threats through Security & Safety (0021) and the relevant emergency procedure.
- Medical requests must be routed through the approved Guest Medical & Wellness coordination process (0058); concierge staff must not diagnose, prescribe, or provide clinical advice.
- Legal questions must be referred to Legal Affairs (0035), not answered as legal advice by concierge staff.
- Transport safety and dispatch remain with Transportation & Fleet (0030) and the approved operator.
- Staff must not promise services that conflict with law, property policy, capacity, or safety restrictions.
- Record a factual escalation and outcome without unsupported allegations.

## 14. Service Recovery and Exceptions

Support cases where:
- The requested service is unavailable.
- A provider does not respond or cancels.
- A guest changes or withdraws the request.
- A booking or linked service is delayed.
- The delivered service differs materially from what was agreed.
- A charge or quotation is disputed.
- A request cannot be fulfilled safely or lawfully.

The concierge may coordinate alternatives and keep the guest informed, but:
- The specialist service owner controls changes to its booking or fulfilment record.
- Complaints and formal service recovery follow module 0063.
- Refunds and financial adjustments follow Finance (0023) and Guest Billing (0076).
- Incident investigation follows Security, Quality, Legal, or other relevant owners.
- Do not silently close unresolved or disputed requests.

## 15. Charges and Financial Boundaries

- The concierge may display or communicate an authoritative quotation or approved price.
- Revenue & Rate Management (0024) owns applicable company pricing and commercial rules.
- The specialist service module or approved provider owns its service availability and fulfilment terms.
- Reservations/Folio (0022) and Finance (0023) own authorized charges, invoices, payments, refunds, and accounting.
- Guest Billing & Payment Experience (0076) owns guest-facing billing/payment interactions.
- Corporate benefits, packages, loyalty, vouchers, and VIP entitlements remain with their owning modules.
- Concierge staff cannot create ledger entries, change payment states, issue refunds, or waive charges without the required authorization.
- A completed concierge coordination task does not prove that the underlying service was delivered or paid.

## 16. Reporting and Performance

Potential operational reports:
- Requests received by property, service category, channel, and period.
- Response and resolution times.
- Requests awaiting guest, internal, or provider action.
- Confirmed, fulfilled, partially fulfilled, declined, and cancelled requests.
- Provider response and fulfilment performance where evidence exists.
- Escalations, complaints, and recurring service failures.
- Guest satisfaction feedback linked through the appropriate survey/feedback module.
- Workload by team and shift.
- Charge and financial summaries sourced from Finance, not manually duplicated.

BI & Executive Reporting (0043) owns official KPI definitions. Distinguish request receipt, provider confirmation, actual fulfilment, and guest satisfaction. Do not count an unconfirmed referral as a successful booking.

## 17. Access Control and Audit

- Enforce server-side authorization for every request, task, attachment, and linked reference.
- Scope access by company, property, department, role, assignment, and approved purpose.
- Apply separation of duties for approvals, commitments, and financial actions.
- Log creation, edits, reassignment, approval, guest approval, provider confirmation, cancellation, closure, and access to restricted data as appropriate.
- Preserve an auditable history of important status and ownership changes.
- Support time-limited, audited support access under Information Security (0045).
- Do not rely on hidden UI controls as the authorization boundary.

## 18. Explicit Exclusions

This decision does not:
- Create a public concierge marketplace or independent travel agency.
- Replace restaurant, excursion, event, transport, recreation, room-service, or other specialist booking systems.
- Guarantee availability, opening hours, prices, quality, or provider performance.
- Authorize staff to make unapproved purchases, commitments, or payments.
- Create a new guest identity, communication store, reservation, or financial ledger.
- Authorize clinical, legal, or other regulated professional advice by concierge staff.
- Select or contract any external provider or technology vendor.
- Introduce a separate native iOS or Android application.
- Authorize schema, migrations, implementation, production integrations, data sharing, deployment, or launch.

## 19. Open Decisions for Later Discovery

1. Which concierge services will be available at the pilot property?
2. Which requests can be handled around the clock, and what are the service hours?
3. Which departments and roles may accept, approve, and commit to requests?
4. Which local providers are approved, and who maintains their verification?
5. What guest approval and delegated purchasing limits will apply?
6. Which request categories require deposits, prepayment, or cancellation terms?
7. What service-level targets and escalation paths should apply?
8. What guest-facing status detail should be shown in the Guest Portal?
9. What provider evidence and guest acknowledgement are required to close a request?
10. What request notes, attachments, and communication references are retained, and for how long?
11. Which integrations are justified for the pilot versus manual staff coordination?
12. What disclosures are required for commissions, sponsored recommendations, and provider relationships?

## 20. Approval Boundary

This document records approved product direction only. It does not authorize launch, provider onboarding, supplier contracts, financial commitments, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 21. Acceptance Principles

Later design and implementation must demonstrate that:
1. Guests and authorized staff can submit and track concierge requests through the approved web surfaces.
2. Each request has an accountable owner, status, and auditable history.
3. Linked specialist tasks retain their authoritative source-of-truth records.
4. Concierge referral is not misrepresented as provider confirmation or service fulfilment.
5. Chargeable commitments require appropriate guest and internal approval.
6. Guest data and communications are access-controlled and minimized.
7. Safety, complaints, and service-recovery cases are routed to their authoritative workflows.
8. Pricing, payments, refunds, and accounting remain with their owning modules.
9. Reporting distinguishes request handling from actual fulfilment.
10. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
11. No implementation or production activity occurs without separate approval.
