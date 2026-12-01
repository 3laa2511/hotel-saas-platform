# 0053 — Guest Portal & Digital Concierge

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Guest experience:** A secure, responsive Web Application accessible from desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide guests with a convenient digital space to access relevant reservation and stay information, request hotel services, communicate with authorized teams, and discover eligible property facilities before, during, and after a stay.

The portal is a guest-facing interaction layer over the company's internal systems. It must not create competing reservation, folio, housekeeping, F&B, maintenance, or guest-service records where authoritative workflows already exist.

## 2. Access and identity

- Support secure access using a verified booking reference plus an appropriate verification factor, or an authenticated guest account if a later decision approves accounts.
- Secure guest access links must be unguessable, scoped, revocable, and time-limited where appropriate.
- Avoid exposing personal data or booking details in URLs, analytics events, logs, or browser error messages.
- Apply rate limits, abuse detection, session expiry, and protection against booking-reference enumeration.
- Support multiple authorized guests associated with a reservation only where the reservation and privacy model permits.
- Distinguish the lead guest, accompanying guests, payer, and person requesting a service; they are not necessarily the same person.
- Provide controlled procedures for access recovery and identity verification.
- Guest access must never grant access to another reservation, room, folio, or guest profile.

## 3. Reservation and stay information

- Display authorized reservation details, property contact information, stay dates, accommodation category, guest composition, and confirmed booking policies.
- Show reservation status and payment status as separate concepts.
- Display changes only after they are confirmed by the internal Reservations service.
- Allow a guest to submit a modification or extension request; approval and availability validation remain within Reservations.
- Present cancellation and no-show terms from the applicable confirmed reservation/rate plan.
- Do not reveal internal room/unit identifiers or operational notes unless explicitly approved for guest display.
- Support pre-arrival information and departure guidance configured by each property.

## 4. Pre-arrival and digital check-in requests

- Allow guests to submit permitted pre-arrival information and check-in preferences.
- Collect only information required for the relevant legal and operational process.
- Clearly distinguish submitted information from a completed check-in or verified identity.
- Route pre-check-in submissions to Front Office for review and completion.
- Do not bypass mandatory in-person identity checks, registration, payment verification, or legal guest-registration steps.
- Support arrival-time estimates and special requests as requests, not guarantees.
- Any identity-document upload or processing requires separate legal, privacy, and security approval.

## 5. Digital concierge and service catalogue

- Present a property-configurable catalogue of guest-facing services, amenities, operating hours, eligibility, prices where approved, and booking/request rules.
- Categories may include housekeeping, extra amenities, maintenance assistance, room service, restaurant reservations, spa/wellness, recreation, transport, events, and other approved facilities.
- Display only services enabled for the guest's property, stay dates, and eligibility.
- Service descriptions, availability, prices, taxes, and package entitlements must come from their authoritative modules.
- Clearly label complimentary, paid, package-included, request-only, and subject-to-confirmation services.
- A service catalogue entry does not itself create capacity or guarantee fulfillment.

## 6. Guest service requests

- Allow guests to submit requests such as extra towels, room cleaning, amenities, maintenance assistance, or other enabled services.
- Route each request to its authoritative operational module and responsible property team.
- Show a request reference, submission time, current status, and guest-safe updates.
- Support request statuses such as submitted, acknowledged, in progress, waiting for guest, completed, declined, or cancelled as appropriate to the underlying workflow.
- Preserve the internal source record identifier and status synchronization.
- Prevent duplicate requests caused by repeated taps, refreshes, or network retries through idempotency.
- Allow guest cancellation only while permitted by the source workflow.
- Staff must be able to communicate that a request is delayed, unavailable, or requires clarification without exposing internal-only notes.

## 7. Housekeeping and room readiness interactions

- Guests may request cleaning, linen changes, amenities, or a preferred service window where supported.
- Requests create or update work in Housekeeping; the portal does not directly alter room-cleaning or readiness status.
- Do not show internal room inspection details, staff notes, or other guests' information.
- Any do-not-disturb or privacy preference must respect the property's approved operating procedures and safety requirements.
- Service completion is reported from Housekeeping, not assumed from guest submission.

## 8. Food, beverage, and restaurant interactions

- Display eligible outlets, menus, service hours, and approved prices from F&B.
- Support table or restaurant booking requests where the outlet workflow supports them.
- Support room-service ordering only where enabled and linked to the correct stay/guest context.
- Show order acknowledgement and fulfillment status from the F&B system.
- A guest order and its folio charge are distinct events; charge posting must follow the authorized F&B-to-folio workflow.
- Clearly show when an order is pending confirmation, unavailable, or subject to additional charges.
- Do not assume online payment, tipping, or tax rules.

## 9. Facilities, activities, events, and transportation

- Display property facilities, recreation activities, spa/wellness services, events, and transport options enabled for the guest.
- Allow booking or request submission only through the relevant capacity and scheduling workflow.
- Show confirmed booking details only after the source module confirms them.
- Present safety restrictions, age/eligibility conditions, operating hours, and cancellation rules when configured and approved.
- Transportation requests must route to Transportation & Fleet Management; the portal is not a public ride-hailing service.
- Event participation or venue booking must route to Events & Conference Management where applicable.

## 10. Guest folio and payment visibility

- Display permitted folio summaries, charges, payments, deposits, refunds, and outstanding balances from the authoritative folio/finance services.
- Clearly distinguish posted charges, pending items, payment attempts, settled payments, and refundable balances.
- A guest may raise a billing question or request an explanation without directly editing financial records.
- Support payment actions only if a separate approved payment integration and guest-verification flow exist.
- Never mark a folio paid, settle a balance, or post an adjustment based only on a client-side action.
- Split bills, third-party payer allocations, and corrections remain governed by Reservations and Finance workflows.
- Do not expose internal accounting codes, private notes, or other guests' financial details.

## 11. Guest communication and assistance

- Provide a secure channel for guest questions and service follow-up where enabled.
- Route messages to Guest Relations & CRM or the relevant operational team.
- Preserve communication history in the authoritative guest-service record.
- Support property contact details and emergency instructions approved by the company.
- Do not imply that portal messaging replaces emergency services or urgent in-person assistance.
- No email, SMS, WhatsApp, voice, or chat provider is selected by this decision.
- Notifications must not reveal sensitive booking or personal details on a shared device or lock screen.

## 12. Guest feedback and post-stay experience

- Allow guests to submit feedback, ratings, and service comments at appropriate stages.
- Route feedback to Guest Relations & CRM and Quality Management as governed; do not duplicate complaint or non-conformity records.
- Distinguish public reviews from private internal feedback.
- Do not publish guest comments externally without an approved consent and moderation process.
- Support follow-up requests with clear privacy notices and authorized access.
- Avoid collecting unnecessary sensitive personal information.

## 13. Languages, accessibility, and responsive experience

- Support Arabic and English initially, with RTL/LTR layouts.
- Localize dates, times, numbers, and currencies consistently with property settings.
- Ensure guest journeys work on mobile, tablet, and desktop browsers.
- Provide accessible forms, readable status indicators, keyboard support, and clear validation/error messages.
- No separate iOS or Android application, app-store distribution, or native-app feature is included.

## 14. Privacy, security, and audit

- Enforce server-side authorization on every reservation, guest, request, message, folio, and document operation.
- Apply data minimization, purpose limitation, encryption, secure session handling, rate limiting, and abuse prevention.
- Keep guest and payment secrets out of logs, URLs, analytics, and client-side storage.
- Restrict staff access to guest conversations and service details by property, role, and operational need.
- Audit sensitive access, guest-data changes, service requests, cancellations, and payment-related actions.
- Define retention, deletion, access, and legal-hold rules with Privacy and Legal governance.
- Do not enable continuous guest location tracking, facial recognition, or covert monitoring.
- No sensitive identity-document processing is authorized by this decision.

## 15. Integrations and source-of-truth boundaries

- Reservations & Front Office: booking, stay, room assignment visibility, modification requests, check-in/out status.
- Guest Relations & CRM: guest profile, conversations, complaints, feedback, and follow-up.
- Housekeeping: cleaning and amenity requests and completion status.
- F&B: menus, restaurant requests, room-service orders, and order status.
- Guest Facilities & Recreation: facility schedules, appointments, capacity, and bookings.
- Events & Conference Management: guest event participation and relevant requests.
- Transportation & Fleet: guest transport requests and trip status.
- Finance & Accounting: authorized folio and payment summaries.
- Revenue & Rate Management: approved service prices, packages, and commercial conditions.
- Document Management: only approved guest-facing documents where needed.
- Integrations & API Management: separately approved external messaging or service integrations.

The portal is not the source of truth for these operational or financial domains.

## 16. Explicit exclusions

- No separate native mobile application.
- No public marketplace or ride-hailing platform.
- No independent reservation, inventory, folio, or payment ledger.
- No automatic check-in completion or bypass of required identity/legal controls.
- No unapproved payment gateway or external messaging provider.
- No direct client-side changes to room status, service fulfillment, financial postings, or confirmed reservations.
- No default guest account requirement; secure booking-linked access may be used subject to the approved identity design.
- No external publication of reviews or personal information without separate consent and governance.
- No production deployment, schema change, or sensitive-data processing authorized by this decision.

## 17. Open questions for later design

1. Guest access model: verified booking link, one-time code, guest account, or a combination.
2. Rules for multiple guests and third-party payers accessing shared reservation information.
3. Which guest services are enabled in the pilot property.
4. Which service requests require staff confirmation, deposits, or approvals.
5. Pre-check-in fields and jurisdiction-specific guest registration obligations.
6. Guest folio visibility and handling of shared or split bills.
7. Payment actions and provider selection, if required.
8. Guest messaging channels, notification preferences, and escalation coverage.
9. Retention and deletion rules for guest conversations and requests.
10. Languages and accessibility acceptance criteria.
11. Guest identity verification and secure access recovery.
12. Property-specific service hours, capacity, cancellation, and fulfillment policies.
13. Guest feedback publication and moderation rules.
14. Pilot acceptance criteria and support ownership.

## 18. Approval boundary

This decision approves the guest portal and digital concierge capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, identity-document processing, payment integration, external messaging providers, or changes to the existing Supabase project. Those require separate technical, legal, privacy, security, and operational review and explicit approval.
