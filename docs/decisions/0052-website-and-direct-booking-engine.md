# 0052 — Website & Direct Booking Engine

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of hotels and accommodation properties  
**Experience:** Public-facing, responsive Web Application; no separate native mobile application.

## 1. Purpose and scope

Provide the official public digital presence for the hotel group and a direct booking experience through which guests can discover properties, explore accommodation and services, check availability, review rates and conditions, and submit reservations.

The website and booking engine are an external-facing channel of the company's internal hotel platform. They must use the internal Reservations and Front Office capability as the authoritative source for availability, inventory allocation, reservation lifecycle, and confirmed booking records.

## 2. Group website and property pages

- Provide an official group-level website with configurable branding, navigation, content, and calls to action.
- Provide dedicated pages for each participating hotel or accommodation property.
- Support different property types already in scope, including traditional hotels, serviced/hotel apartments, chalets/tourist units, and guesthouses.
- Display approved property descriptions, location information, facilities, accommodation categories, policies, accessibility details, contact channels, and approved media.
- Support property-specific content while preserving group brand governance.
- Allow selected properties or accommodation categories to be hidden from public booking while remaining available for internal operations.
- Provide clear content ownership, review, approval, publication, and expiry workflows.
- Do not publish internal-only operational details, security-sensitive information, private guest data, or unapproved claims.

## 3. Accommodation catalogue and presentation

- Present accommodation categories and sellable inventory descriptions, not internal room-control records or sensitive unit identifiers.
- Show approved photos, descriptions, occupancy limits, bed configurations, amenities, accessibility information, and relevant policies.
- Display the actual bookable accommodation category and conditions returned by the internal availability service.
- Support property-specific layouts and content templates without hard-coding a single hotel structure.
- Show indicative pricing only when clearly labelled; final price and conditions must be calculated and confirmed by the authoritative Revenue and Reservations services.
- Do not promise a specific physical room/unit unless the reservation workflow explicitly allocates and confirms it.

## 4. Search and discovery

- Search by destination/property, arrival and departure dates, guest counts, accommodation needs, and supported filters.
- Support discovery across the company's own portfolio only; this is not a public marketplace for unrelated hotels.
- Show only properties and inventory configured as publicly bookable.
- Respect occupancy rules, minimum/maximum stay, arrival/departure restrictions, closed dates, and other active restrictions from the internal system.
- Show a clear unavailable state and suggest alternative dates or properties only when the authoritative services return valid alternatives.
- Search results must not reserve inventory by themselves.

## 5. Availability, rates, and price transparency

- The internal Reservations service is the single source of truth for sellable inventory and availability.
- Revenue & Rate Management is the authoritative source for applicable public rates, rate plans, promotions, restrictions, and price conditions.
- Availability checks must be concurrency-safe and must never rely solely on cached website data to confirm a booking.
- Display a transparent price breakdown, including applicable taxes, fees, service charges, inclusions, and cancellation/deposit terms when those values are configured and legally validated.
- Clearly identify the currency, stay dates, occupancy, rate plan, and important conditions.
- Preserve the quoted price and applicable terms through the approved temporary-hold/booking flow; do not silently change a confirmed reservation's price.
- Do not invent tax, fee, cancellation, deposit, or refund policies.
- Any cached search response is informational only and must be revalidated before a hold or reservation confirmation.

## 6. Direct booking journey

Support a guided browser-based journey:
1. Select property or destination, stay dates, and guest composition.
2. Search and view eligible accommodation categories.
3. Select a rate plan and review its inclusions and restrictions.
4. Enter the minimum guest and contact information required for the booking.
5. Review the complete price and policy summary.
6. Create a temporary inventory hold where supported by the internal reservation workflow.
7. Complete any configured payment or deposit step through an approved payment integration.
8. Submit the booking and receive the authoritative booking outcome.
9. Present the reservation reference and confirmation details only after successful confirmation.
10. Provide a secure way to retrieve or request assistance with the booking, subject to identity verification and permissions.

If payment is pending, declined, interrupted, or requires manual verification, the website must display the correct pending/failed state and must not falsely claim that the reservation is paid or fully confirmed. Reservation state, payment state, and inventory state remain separate.

## 7. Guest information and privacy

- Collect only information necessary for the requested booking and legally required guest processes.
- Explain why information is collected, how it will be used, and applicable retention/privacy terms.
- Separate booking-required information from optional marketing consent.
- Do not preselect optional marketing consent.
- Protect personal information in transit and at rest through approved application and infrastructure controls.
- Do not expose guest data in public URLs, analytics events, logs, or browser error messages.
- Restrict access to booking details through secure, expiring access mechanisms or authenticated guest workflows as separately designed.
- Identity-document collection, images, and legal guest-registration requirements remain subject to jurisdictional and privacy review; no unnecessary document upload is assumed.
- Provide appropriate privacy notices, cookie controls, and consent records where legally required.

## 8. Payments and deposits

- Payment and deposit options are displayed only when enabled and approved for the relevant property, rate, and booking context.
- The booking engine must integrate with the internal payment lifecycle and approved payment provider through a separately authorized integration.
- Do not store card security codes or raw payment credentials.
- Treat payment authorization, capture, settlement, refund, and reconciliation as distinct states.
- Support payment outcomes such as pending, successful, failed, cancelled, and requiring manual verification according to the internal payment contract.
- A successful payment callback must be verified server-side and handled idempotently.
- The website must not independently mark a folio settled or alter accounting records.
- No payment provider, wallet, bank, or payment method is selected or authorized by this decision.

## 9. Reservation management and guest communication

- Create and update reservations only through authorized internal APIs/workflows.
- Avoid duplicate reservations on repeated submissions, refreshes, retries, or delayed payment callbacks by using idempotency and booking-session controls.
- Provide confirmation, modification, cancellation, and assistance information according to the applicable reservation policy and guest verification.
- Display cancellation deadlines, fees, deposit rules, and modification restrictions from the authoritative reservation record.
- Link confirmation and transactional messages to the approved communications capability.
- Do not assume a particular email, SMS, WhatsApp, or messaging provider.
- A guest-facing booking request or enquiry must remain distinct from a confirmed reservation.

## 10. Content management and publishing

- Provide controlled content management for group pages, property pages, accommodation descriptions, images, facilities, FAQs, policies, and promotional landing pages.
- Support draft, review, approved, published, scheduled, expired, and archived states as appropriate.
- Maintain content version history and identify the approver and publication date.
- Brand Management & Standards owns brand rules and approved identity assets.
- Sales & Marketing owns campaigns and marketing content governance.
- Revenue & Rate Management owns pricing, promotional eligibility, and commercial rate rules.
- Property teams may maintain permitted local content within delegated authority.
- Use private media storage and controlled delivery; no public access to internal documents.

## 11. Search engine optimization and analytics

- Support search-engine-friendly page structure, metadata, canonical URLs, sitemap generation, and language-specific page metadata.
- Support Arabic and English content, including appropriate RTL/LTR rendering and language alternates.
- Track consent-aware website usage, search activity, booking funnel progress, and completed direct bookings using approved analytics practices.
- Attribute direct bookings to permitted campaign/source information without exposing guest personal data.
- Distinguish visits, searches, booking starts, holds, confirmed reservations, cancellations, and collected payments.
- Marketing attribution must not be treated as proof of revenue collection.
- No analytics, advertising, tag-management, or consent-management vendor is selected.

## 12. Languages, accessibility, and responsive experience

- Provide Arabic and English as initial supported languages, with the architecture allowing additional languages later.
- Support RTL and LTR layouts and localized dates, numbers, currencies, and time display.
- Ensure the booking journey works on desktop, tablet, and mobile browsers.
- Follow accessible interaction, form, contrast, keyboard, and screen-reader practices.
- No separate iOS or Android application, app-store distribution, or native-app requirement is included.

## 13. Security, reliability, and operational controls

- Use server-side authorization and validation for all booking, guest, and content operations.
- Apply rate limiting, abuse prevention, bot protection, secure session handling, CSRF protections where applicable, and safe input/output handling.
- Protect booking and payment endpoints against replay, duplicate submissions, enumeration, and unauthorized changes.
- Keep secrets and provider credentials in an approved secret-management system.
- Monitor search, availability, booking, payment handoff, and confirmation failures without logging sensitive guest/payment data.
- Provide clear operational alerts and reconciliation paths for ambiguous booking/payment outcomes.
- Public website availability must not bypass internal inventory locks or reservation controls.
- Define performance, uptime, recovery, and incident objectives in later infrastructure and operations decisions.

## 14. Integrations and ownership boundaries

- Reservations & Front Office: availability, inventory holds, booking creation, modification, cancellation, guest/reservation references.
- Revenue & Rate Management: rates, restrictions, promotions, packages, cancellation/deposit terms.
- Finance & Accounting: financial posting and reconciliation through authorized internal services.
- Payments/Integrations: provider connection and verified payment events only after separate approval.
- Brand Management & Standards: identity and brand rules.
- Sales & Marketing: campaigns, content, attribution, and marketing consent governance.
- Guest Relations & CRM: authorized guest profile and service history links.
- Document Management: controlled storage of approved content assets and records.
- BI & Executive Reporting: governed booking funnel and channel reporting.

No external provider, channel manager, OTA connection, or third-party data-sharing agreement is authorized here.

## 15. Explicit exclusions

- No marketplace for unrelated hotels or third-party accommodation providers.
- No independent inventory or reservation database that competes with the internal source of truth.
- No separate native mobile app.
- No unapproved payment gateway, wallet, bank, OTA, channel manager, or marketing platform.
- No automatic overbooking or bypass of inventory controls.
- No invented tax, legal, identity-document, refund, or cancellation policy.
- No public exposure of internal room/unit identifiers or operational dashboards.
- No guest account requirement unless a later design demonstrates a clear need; guest booking without a permanent account may be supported subject to secure verification.
- No production deployment or external data processing authorized by this decision.

## 16. Open questions for later design

1. Official group domain, property domains, and URL strategy.
2. Brand architecture and whether properties have distinct sub-brands.
3. Which properties and room categories are enabled for direct booking in the pilot.
4. Publicly supported languages beyond Arabic and English.
5. Guest account versus guest checkout and secure booking retrieval.
6. Required guest fields by property type and applicable jurisdiction.
7. Temporary hold duration and expiry behavior.
8. Payment/deposit methods and provider selection.
9. Cancellation, modification, no-show, refund, and deposit policies by rate plan.
10. Tax, service charge, fee display, and invoice requirements.
11. Content approval roles and property-level publishing rights.
12. Analytics, cookie consent, privacy notices, and retention requirements.
13. Accessibility target and website performance objectives.
14. SEO strategy, domain ownership, and redirect governance.
15. Guest communication channels and templates.
16. Pilot acceptance criteria, load expectations, and operational support model.

## 17. Approval boundary

This decision approves the website and direct booking capability and its product boundaries only. It does **not** authorize implementation, schema changes, migrations, production deployment, external payment processing, third-party analytics, channel-manager/OTA integrations, or changes to the existing Supabase project. Those require separate technical, security, privacy, legal, commercial, and operational review and explicit approval.
