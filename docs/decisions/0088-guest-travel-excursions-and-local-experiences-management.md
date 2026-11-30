# 0088 — Guest Travel, Excursions & Local Experiences Management

- **Status:** Approved product decision
- **Decision area:** Guest excursions, tours, local experiences, and activity bookings
- **Scope:** Company-wide governance with property-level execution and approved external partners
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the company discovers, curates, offers, coordinates, books, and tracks excursions and local experiences for its guests. Examples include guided city tours, cultural visits, nature excursions, boat trips, local attractions, outdoor activities, and other experiences approved for a property or destination.

The capability covers guest-facing discovery and the operational coordination of an experience from enquiry through booking, attendance, completion, cancellation, and feedback.

It is not a public tour marketplace, travel agency, ride-hailing service, event-management replacement, or general transportation dispatch system.

## 2. Product and Operating Model

- Head Office governs experience standards, approved partner policies, risk controls, and portfolio reporting.
- Properties curate and offer experiences relevant to their destination and guest needs.
- Experiences may be operated directly by the company or delivered by approved external providers.
- An experience may be available to one property, several properties, a destination, or the wider portfolio.
- Each experience must identify the actual operator and the party responsible for guest fulfilment.
- Support hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses where the destination and service make the experience relevant.
- No unrelated public marketplace or open supplier listing is assumed.
- All user-facing discovery, booking, and staff management remain in the existing responsive Web Application and Guest Portal.

## 3. Experience Catalogue

Support configurable experience categories, such as:
- Guided city, heritage, and cultural tours.
- Nature, desert, mountain, and outdoor excursions.
- Boat, water, and beach activities.
- Local attractions and sightseeing.
- Sports, recreation, and adventure activities.
- Food, culinary, and local craft experiences.
- Family and children-oriented activities.
- Seasonal, festival, and destination experiences.
- Other approved local experiences.

Each catalogue record may include:
- Stable identifier, name, description, category, and translations.
- Destination, meeting point, service area, and route summary where relevant.
- Operator identity and delivery model.
- Duration, available dates, departure times, and seasonal schedule.
- Minimum/maximum participant capacity and age restrictions where justified.
- Physical difficulty, accessibility information, and required equipment.
- Languages supported by the guide or operator.
- Inclusions, exclusions, guest preparation instructions, and cancellation terms.
- Required approvals, safety classification, and evidence of supplier qualification.
- Guest-facing imagery and content subject to brand and content approval.

Do not publish an experience until its operator, availability method, safety review, terms, and responsible property owner are defined.

## 4. Operator and Supplier Governance

Experiences may be delivered by:
- The company's own trained staff and resources.
- A property-operated department.
- An approved external tour operator, guide, transport provider, attraction, or activity supplier.
- A coordinated combination of internal and external providers.

Partner & Vendor Relationship Management (0051), Procurement (0016), Legal & Contract Management (0035), Risk & Insurance (0034), and Government Relations & Regulatory Compliance (0038) remain authoritative for supplier qualification, contracts, sourcing, risk, insurance evidence, permits, and regulatory obligations.

For each operator, maintain references to:
- Approved supplier/partner record.
- Service scope and authorized destination/property.
- Contract and validity period.
- Required licences, permits, insurance, and guide credentials where applicable.
- Emergency contact and escalation process.
- Service standards, performance review, and suspension status.

Do not treat a catalogue listing or a guest's request as proof that an operator is approved. Do not independently store duplicate supplier master records.

## 5. Experience Schedules and Capacity

Support:
- Fixed scheduled departures.
- Recurring schedules and seasonal availability.
- Private or custom bookings subject to operator confirmation.
- Capacity per departure, vehicle, guide, venue, or activity resource.
- Minimum participant requirements where applicable.
- Booking cut-off times, preparation windows, and buffers.
- Waitlists and availability enquiries.
- Temporary holds with expiry where supported by the authoritative capacity owner.

The source of capacity must be explicit. It may be maintained by the experience module for a simple internally operated activity, or by an authoritative linked module/provider for transport, recreation facilities, events, or another resource.

Prevent concurrent bookings from exceeding confirmed capacity. Where an external operator controls availability and no reliable real-time integration exists, display availability as subject to confirmation rather than implying live inventory.

## 6. Guest Discovery and Booking Journey

Within the Guest Portal, authorized guests may:
- Browse experiences available to their property or destination.
- Filter by date, category, duration, language, suitability, and availability.
- View inclusions, exclusions, meeting point, operator, terms, safety notes, and price where approved.
- Submit an enquiry or request a booking.
- Select participants and relevant options.
- Review the booking summary and applicable cancellation terms.
- Accept the offer and receive a confirmed status only after required capacity, approvals, and payment/guarantee conditions are satisfied.
- View instructions, schedule, meeting point, and booking status.
- Request a change or cancellation subject to the applicable policy.

A guest may request an experience without having a full guest account, where the Guest Portal's approved reservation-access and identity-verification rules permit it. Do not force account registration solely to enquire.

## 7. Booking Lifecycle

A configurable lifecycle may include:
1. Draft or unpublished catalogue item.
2. Published and bookable/enquiry-only.
3. Guest enquiry or booking request.
4. Awaiting availability/operator confirmation.
5. Temporary hold, where supported.
6. Awaiting guest acceptance or required payment/guarantee.
7. Confirmed.
8. Participant details pending, where required.
9. Ready for departure or activity.
10. Checked in / attended.
11. In progress.
12. Completed.
13. Partially completed, missed, or no-show.
14. Cancellation requested, cancelled, or provider-cancelled.
15. Refund or service-recovery process pending, if applicable.
16. Closed.

Booking status, attendance status, payment status, and refund status must remain separate dimensions.

A booking is not confirmed merely because a guest clicked a button or because a request was sent to a provider. Confirmation must come from the authoritative capacity and booking process.

## 8. Participants and Group Management

Support:
- Individual and family bookings.
- Multiple participants under one booking.
- Group or private tours.
- Participant-level attendance and eligibility where necessary.
- Children and guardian/representative relationships using approved guest-party rules.
- Rooming/reservation references without duplicating reservation guest records.
- Participant lists and operational manifests with restricted access.

Collect only participant information required by the operator, safety requirements, or law. Do not expose one participant's personal or booking details to unrelated participants.

Where a provider requires identity or travel documentation, the requirement must be reviewed by Legal and Privacy before collection or transfer. No identity-document image collection or external sharing is authorized by this decision.

## 9. Itinerary, Meeting Points, and Guest Instructions

Provide guest-facing details such as:
- Meeting point and arrival time.
- Expected duration and return arrangement.
- What to bring or wear.
- Physical requirements and accessibility limitations.
- Weather or seasonal dependencies.
- Guide/operator contact route approved by the company.
- Late-arrival and missed-departure procedure.
- Emergency instructions and property contact.

Where an itinerary has multiple stops, display the approved itinerary and timing supplied by the operator. Do not invent route durations, live traffic, or real-time vehicle positions.

Maps may be used to help guests understand meeting points and destinations where reliable location data exists. Live tracking is not assumed.

## 10. Transportation and Transfer Coordination

Transportation & Fleet Management (0030) remains authoritative for company-owned, leased, or contracted vehicles, drivers, dispatch, trip execution, and fleet records.

For experiences that require transport:
- Create a linked transport request or trip through the Transportation workflow.
- Define pickup location, time, participant count, accessibility needs, and luggage/equipment requirements as necessary.
- Confirm transport capacity and the experience booking as coordinated dependencies.
- Distinguish transport included in the experience price from separately chargeable transfer services.
- Use approved partner transport providers where the company does not operate the transport itself.

Do not create a duplicate driver, vehicle, trip, or fleet ledger in this module. No public ride-hailing or passenger transport marketplace is introduced.

## 11. Pricing, Packages, and Financial Boundaries

- Revenue & Rate Management (0024) owns approved commercial pricing, rates, discounts, and price rules where configured.
- Packages & Bundles (0084) owns bundled offers combining accommodation and other components.
- Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), Gift Cards/Vouchers (0083), and Referral (0082) remain authoritative for their respective benefits or entitlements.
- The experience booking records the accepted price/terms snapshot and component references, not a second pricing engine.
- Reservations/Folio owns authorized guest folio charges and reservation-linked posting.
- Finance (0023) owns invoices, payments, refunds, commissions where applicable, accounting, and reconciliation.
- Procurement (0016) owns supplier purchase commitments and invoice matching.

Clearly distinguish:
- Complimentary experience authorized under an approved entitlement.
- Experience included in a package or corporate agreement.
- Paid experience charged to the guest.
- Experience paid directly to an external operator, if that commercial arrangement is explicitly approved.
- Enquiry awaiting quotation or operator confirmation.

No direct general-ledger posting, payment mutation, refund, or unauthorized complimentary service is permitted from this module. Payment and booking confirmation must follow the owning financial and booking workflows.

## 12. Safety, Risk, and Operational Readiness

Before an experience is published or made bookable, the responsible property must confirm appropriate review of:
- Operator qualification and authorization.
- Relevant permits, insurance, guide qualifications, and local requirements.
- Activity hazards, participant suitability, and safety instructions.
- Emergency response, incident reporting, and escalation.
- Weather, water, terrain, equipment, and seasonal operating constraints as relevant.
- Child safeguarding and supervision requirements where children may participate.
- Accessibility information and any limitations.
- Food safety and allergen controls for culinary experiences.
- Participant capacity and safe operating limits.

Risk & Insurance (0034), Security & Safety (0021), Legal (0035), Quality (0032), and Government Relations (0038) retain their respective governance responsibilities.

The platform does not certify an operator, replace professional risk assessment, guarantee safety, or replace emergency services. An experience may be suspended when required evidence expires or a safety concern is raised, following an authorized review process.

## 13. Weather, Disruption, and Provider Cancellation

Support controlled handling of:
- Adverse weather or unsafe conditions.
- Provider cancellation or unavailability.
- Minimum group size not reached.
- Attraction closure or schedule changes.
- Transport disruption.
- Guest late arrival or no-show.
- Force majeure or emergency.

The system should record the source and time of the disruption, affected bookings, responsible decision-maker, guest notification, alternatives offered, and financial follow-up reference.

No live weather, flight, traffic, or provider-status feed is assumed. Manual updates or approved integrations may be used. Do not automatically cancel, rebook, or refund unless a separately approved policy and authoritative workflow permit it.

## 14. Changes, Cancellations, and Guest Service Recovery

- Allow change and cancellation requests according to published terms.
- Recheck capacity and supplier acceptance for changes.
- Preserve the accepted booking terms and history.
- Record who initiated and authorized each change.
- Route refunds, credits, and payment reversals to Finance and the relevant booking/folio workflow.
- Route complaints and service failures to CRM and Guest Complaint (0063) rather than creating duplicate complaint cases.
- Record partial fulfilment and the components not delivered.
- Do not automatically award compensation, loyalty points, or discounts.

## 15. Guest Communication and Feedback

- Guest Portal is the default in-platform channel for discovery, booking details, itinerary, and status.
- Use approved Guest Communication (0078) and consent/preferences (0081) for notifications.
- Do not assume WhatsApp, SMS, email, social messaging, or telephony integrations.
- Provide clear booking confirmation, preparation instructions, changes, cancellations, and disruption notices.
- Collect post-experience feedback through Guest Feedback Surveys (0062) or CRM workflows where appropriate.
- Public reviews remain under Guest Reviews & Online Reputation Management (0061).
- Do not send promotional messages merely because a guest booked an excursion.

## 16. Privacy and Data Protection

- CRM (0020) and Guest Identity & Profiles (0079) remain authoritative for guest identity.
- Collect only details necessary to arrange and safely deliver the experience.
- Restrict participant manifests, child details, accessibility requirements, and emergency contact information.
- Do not expose one guest's details to other guests or suppliers beyond the minimum authorized scope.
- Apply consent, lawful-basis, retention, deletion, and data-sharing rules from Decision 0081 and Security & Privacy (0045).
- External provider sharing must be contractually and legally reviewed and limited to the necessary data.
- No biometric, continuous location tracking, or identity-document image collection is authorized by this decision.
- Maintain audit records for access, booking changes, participant data sharing, approvals, and cancellations.

## 17. Reporting and Performance

Potential reports include:
- Experience catalogue and publication status by property/destination.
- Enquiries, conversion, confirmed bookings, and booking lead time.
- Capacity, utilization, attendance, no-show, and cancellation.
- Operator performance, service quality, and disruption rates.
- Guest feedback and complaint references.
- Revenue, commission, and cost only from Finance-approved reconciled data.
- Demand by experience, season, property, and guest segment where privacy rules permit.

BI (0043) owns official KPI definitions. Distinguish enquiries, confirmed bookings, attended participants, completed experiences, billed revenue, and collected payments. Do not claim that an experience caused incremental room revenue without an approved methodology.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Portal (0053), Guest Accounts (0080), and Preferences/Consent (0081).
- Reservations & Front Office (0022), CRM (0020), Guest Communication (0078), and Guest Surveys (0062).
- Partner & Vendor Management (0051), Procurement (0016), Legal (0035), Risk (0034), Security & Safety (0021), Quality (0032), and Regulatory Compliance (0038).
- Transportation & Fleet (0030), Guest Facilities & Recreation (0028), Events & Conference (0031), F&B (0018), and Facilities (0026).
- Packages (0084), Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), Gift Cards/Vouchers (0083), and Upselling (0075).
- Revenue & Rate (0024), Finance (0023), Guest Reviews (0061), Guest Feedback (0062), BI (0043), and Integrations/API Management (0041).

Use approved APIs and references. Do not duplicate supplier, vehicle, trip, reservation, payment, folio, or guest records.

## 19. Explicit Exclusions

This decision does not:
- Create a public tour marketplace, travel agency, booking aggregator, or open supplier directory.
- Replace Events & Conference Management, Guest Facilities & Recreation, or Transportation & Fleet.
- Introduce a ride-hailing or public passenger transport service.
- Assume OTA, GDS, tour-operator, attraction, map, weather, or payment integrations.
- Assume live vehicle tracking, live weather, dynamic route optimization, or real-time external inventory.
- Authorize collection of identity-document images, biometric information, or continuous location data.
- Authorize direct payment, refund, ledger, reservation, or loyalty-ledger mutations.
- Authorize supplier onboarding without due diligence, contracts, and approvals.
- Introduce a separate native iOS or Android application.
- Authorize schema, migrations, implementation, production data access, external data sharing, deployment, or launch.

## 20. Open Decisions for Later Discovery

1. Pilot property and destination experience catalogue.
2. Experiences operated internally versus externally.
3. Approved supplier categories and qualification evidence.
4. Capacity ownership and confirmation method for each experience type.
5. Guest eligibility, age restrictions, guardian requirements, and participant fields.
6. Cancellation, no-show, weather, disruption, and refund terms.
7. Pricing, commissions, taxes, currency, and payment arrangements.
8. Transportation inclusion and pickup coordination.
9. Safety review, insurance, permits, and emergency processes by activity type.
10. Guest-facing content, languages, maps, and accessibility information.
11. Supplier data-sharing and retention rules.
12. Reporting and pilot success measures.

## 21. Approval Boundary

This document records approved product direction only. It does not authorize launch, supplier contracts, commercial commitments, provider selection, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational safety certification. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Experience catalogue entries identify an accountable operator and property owner.
2. Availability and capacity are confirmed by the authoritative source, or clearly marked as subject to confirmation.
3. Guest request, hold, confirmation, attendance, payment, and refund are distinct states.
4. Participant data is minimized and protected.
5. Transport, suppliers, venues, and activity resources remain owned by their source modules.
6. Safety and regulatory reviews precede publication and operation.
7. Cancellations and disruptions are handled with auditable guest communication and financial handoff.
8. Guest-facing terms, inclusions, exclusions, and restrictions are transparent.
9. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
10. No implementation or production activity occurs without separate approval.
