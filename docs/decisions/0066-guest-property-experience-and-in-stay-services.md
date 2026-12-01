# 0066 — Guest Property Experience & In-Stay Services

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application. Guest and staff experiences are browser-based on desktop, tablet, and mobile. No separate native mobile application.

## 1. Purpose and scope

Provide a unified, property-specific digital experience through which guests can discover available hotel services, facilities, activities, practical information, and approved in-stay options, then submit and track service requests.

This module is the guest-facing discovery and orchestration layer for the stay experience. It does not replace the Guest Portal & Digital Concierge, which owns the broader guest portal and authenticated stay access, nor does it replace the operational modules that own service availability, fulfilment, pricing, reservations, and accounting.

## 2. Operating model

- Head Office defines common experience standards, content governance, accessibility requirements, and portfolio-level oversight.
- Each property maintains its own service catalogue, facility information, operating hours, instructions, and guest-facing content within approved brand and policy rules.
- Properties may enable or disable catalogue entries according to their actual facilities, seasons, operating status, and available services.
- Central teams may publish approved group-wide content and templates while allowing property-specific descriptions and practical details.
- Every guest-facing listing must identify the relevant property and must reflect verified current information.
- The experience must not advertise a service as available when the owning operational module or property has marked it unavailable.

## 3. Guest service and experience catalogue

- Provide a structured catalogue of property services, facilities, outlets, activities, amenities, and guest experiences.
- Catalogue entries may include restaurants and cafes, room service, housekeeping requests, recreation, spa and wellness, pools, gyms, beaches, events, transport, parking, laundry, accessibility assistance, and other configured services.
- Each entry may include a description, images, location, operating hours, contact/help instructions, eligibility, booking/request method, availability notice, and applicable restrictions.
- Support categories, tags, featured items, seasonal visibility, language variants, and property-specific presentation.
- Allow staff to preview content as a guest would see it before publication.
- Distinguish informational listings from services that can be requested, booked, or purchased.
- Show whether a service is included, paid, complimentary, subject to availability, or requires confirmation only when the owning module provides reliable information.
- Do not invent prices, opening hours, service guarantees, or availability.

## 4. Property information and wayfinding

- Provide guest-friendly information about property facilities, locations, operating hours, access instructions, and relevant house rules.
- Support building, floor, zone, outlet, and facility location references where configured.
- Allow approved maps, floor plans, directions, and location illustrations to be attached to catalogue entries.
- Display accessibility information based on verified records from Guest Accessibility & Special Assistance Management and property facilities data.
- Show temporary closures, maintenance notices, seasonal restrictions, and service interruptions when supplied by the responsible module or authorized property staff.
- Do not imply indoor live positioning, navigation tracking, or real-time location awareness.
- Emergency instructions and safety notices must be approved by the responsible property and Security & Safety function.

## 5. In-stay service discovery and requests

- Allow guests to discover a service and initiate the request or booking flow supported by its authoritative module.
- Provide request forms with only the information needed to fulfil the service, such as requested time, quantity, location, guest instructions, and relevant reservation reference.
- Display a clear confirmation that a request has been submitted, received, accepted, scheduled, fulfilled, declined, or cancelled according to the owning module's actual status.
- Do not represent submission as acceptance or fulfilment.
- Prevent duplicate submissions for the same guest action through idempotency and clear confirmation.
- Support staff-assisted requests where guests contact reception or another authorized department.
- Route requests to the correct operational module and property team rather than creating parallel operational work records.
- If a service cannot be requested digitally, provide the approved contact or instruction for arranging it.

## 6. Guest request status and history

- Present a consolidated guest-facing view of relevant in-stay requests initiated through the portal.
- Show only status information safe and meaningful for the guest.
- Display request time, service, property, expected timing where confirmed, current status, and next action where applicable.
- Provide cancellation or modification only when the owning module allows it and the request remains eligible.
- Keep guest-facing summaries synchronized with the authoritative request status.
- Do not create a duplicate operational status lifecycle in this module.
- Preserve a reference to the source request for support and audit purposes.

## 7. Offers, packages, and entitlements

- Display approved offers, packages, inclusions, and guest entitlements relevant to the guest's reservation or stay.
- Eligibility and included services must come from Reservations, Revenue & Rate Management, Loyalty, or the relevant owning module.
- Display conditions, validity periods, restrictions, and applicable property scope clearly.
- Do not independently calculate or alter rates, taxes, discounts, package entitlements, or loyalty balances.
- Promotions and negotiated commercial terms remain governed by Revenue & Rate Management and applicable approval workflows.
- Any purchase or charge must be processed through an approved operational and financial workflow.
- Avoid misleading urgency, unavailable offers, or claims unsupported by current source data.

## 8. Personalization and guest preferences

- Support relevant presentation based on property, reservation context, language preference, and explicitly recorded guest preferences where permitted.
- Show accessibility-related information and assistance options without exposing sensitive details to unauthorized users.
- Use CRM as the source of truth for guest identity, communication preferences, and relationship history.
- Keep personalization proportionate to the guest's current stay and stated preferences.
- Do not infer sensitive traits or use protected characteristics for pricing, service denial, or unrelated profiling.
- Guests should be able to access essential property information without being forced to accept unnecessary marketing or personalization.

## 9. Content management and publishing

- Provide authorized staff with tools to create, edit, preview, schedule, publish, unpublish, and retire guest-facing content.
- Support company-wide templates and property-specific variants.
- Maintain content versions, author, reviewer, approval, publication time, effective dates, and change history.
- Require review for safety instructions, legal notices, prices, accessibility claims, and other sensitive content by the appropriate responsible function.
- Support Arabic and English content at minimum, with RTL/LTR display and configurable additional languages.
- Identify missing translations and expired or stale content.
- Allow content to be temporarily hidden when a service is closed or information is under review.
- Do not allow content editors to override authoritative availability, prices, booking rules, or service states.

## 10. Guest assistance and escalation

- Provide clear routes to request assistance or contact the relevant property team.
- Link accessibility and special-assistance requests to Guest Accessibility & Special Assistance Management.
- Route complaints and service failures to Guest Complaint & Service Recovery Management and CRM.
- Route urgent safety concerns to the property's approved emergency instructions and Security & Safety procedures.
- Avoid creating a general-purpose duplicate messaging, complaint, or incident system.
- Display realistic contact expectations only when approved by the property.

## 11. Reporting and analytics

Provide permission-aware reports for:
- Catalogue views and engagement by property and category.
- Service discovery and request initiation.
- Request conversion from viewed listing to submitted request, where measurable.
- Guest request status and fulfilment outcomes sourced from owning modules.
- Content freshness, missing translations, and expired entries.
- Service availability notices and guest-facing closures.
- Use of property facilities, activities, and in-stay offers where source data supports it.
- Guest feedback linked to relevant experience areas.

Business Intelligence & Executive Reporting owns official KPI definitions and portfolio reporting. Analytics must distinguish content views, submitted requests, accepted bookings, completed services, and collected revenue; one must not be inferred from another.

## 12. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest portal shell, authentication, and stay access | Guest Portal & Digital Concierge |
| Guest identity, preferences, and relationship history | Guest Relations & CRM |
| Reservations, stay context, and room allocation | Reservations & Front Office |
| Service catalogue presentation and guest discovery | Guest Property Experience & In-Stay Services |
| Rates, promotions, packages, and commercial eligibility | Revenue & Rate Management |
| Restaurant, cafe, room-service, and outlet operations | Food & Beverage Management |
| Recreation, spa, and guest facility operations | Guest Facilities & Recreation Management |
| Events and conference service operations | Events & Conference Management |
| Housekeeping service requests and room readiness | Housekeeping & Room Readiness |
| Accessibility capabilities and assistance requests | Guest Accessibility & Special Assistance Management |
| Transportation, parking, and valet operations | Transportation & Fleet; Parking & Valet |
| Laundry service operations | Laundry & Linen Management |
| Guest requests and complaints | Owning operational module; CRM and Complaint Management for relationship/case context |
| Loyalty points and benefits | Loyalty & Guest Rewards Management |
| Payments, folios, and accounting | Finance & Accounting and Reservations & Front Office |
| Official KPI definitions and reporting | Business Intelligence & Executive Reporting |
| Approved external APIs and integrations | Integrations & API Management |

This module owns guest-facing catalogue presentation, property experience content, discovery, and navigation to supported request flows. It must not duplicate operational service records, booking inventory, prices, payment records, guest identity, or case-management lifecycles.

## 13. Permissions, privacy, and security

- Enforce server-side authorization for all guest and staff actions.
- Guests may access only their own authorized portal context and eligible property information.
- Apply least privilege to content creation, approvals, publication, and property-level administration.
- Do not expose internal notes, staff-only instructions, other guests' requests, or sensitive operational data.
- Protect guest request references and portal access with secure authentication or approved verification.
- Collect only information needed to present or fulfil the requested service.
- Apply approved retention, consent, communication preference, and data-subject request procedures.
- Audit material content changes, approvals, publication, administrative overrides, and sensitive access where required.
- Prevent untrusted guest-submitted text or uploaded content from being treated as privileged instructions.

## 14. User experience and delivery

- The experience is delivered through the existing Guest Portal & Digital Concierge as part of the same responsive Web Application.
- Guests access it through desktop, tablet, or mobile browsers; no native mobile application or app-store distribution is planned.
- Provide fast, accessible, mobile-friendly pages, clear navigation, Arabic/English support, RTL/LTR layouts, readable typography, and accessible controls.
- Keep the most relevant in-stay information easy to discover without requiring a separate app installation.
- Support low-bandwidth-friendly content and appropriately optimized images; do not assume offline request submission.

## 15. Explicit exclusions

- A separate guest portal, native app, or app-store application.
- A duplicate reservation, booking, inventory, rate, payment, folio, CRM, or operational service system.
- A general-purpose chat or call-center replacement.
- Unverified claims about service availability, accessibility, opening hours, prices, or entitlements.
- Direct financial transactions or price changes outside approved owning workflows.
- Unapproved marketing automation, tracking, or third-party analytics.
- Indoor positioning, continuous guest tracking, or unapproved location collection.
- Unapproved external messaging, booking, or payment provider integrations.

## 16. Open decisions for later validation

- Which catalogue categories and guest journeys are essential for the first pilot?
- Which services should support direct digital requests versus information-only listings?
- Which property content is managed centrally and which locally?
- What approval rules apply to prices, offers, safety information, and accessibility claims?
- Which languages beyond Arabic and English are required?
- Which guest authentication or reservation-verification method will the portal use?
- Which owning modules can expose reliable request status and availability in the first release?
- What content freshness and review intervals should apply?
- Which guest analytics are appropriate and privacy-preserving?
- What performance and accessibility targets should be adopted?
- Which guest communications channels are approved for request updates?

These remain open; this decision does not select providers, invent service guarantees, authorize marketing tracking, or approve production integrations.

## 17. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production guest-data access, external provider integrations, payments, or deployment. Those require separate planning, review, and explicit approval.
