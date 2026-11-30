# 0087 — Guest Special Occasions & Celebrations Management

- **Status:** Approved product decision
- **Decision area:** Guest occasions, celebration planning, coordination, and fulfilment
- **Scope:** Company-wide governance with property-level execution
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define how the company records, plans, coordinates, and fulfils guest-requested or guest-authorized special occasions across its hotels and accommodation properties.

Examples include birthdays, honeymoons, anniversaries, engagements, graduations, family celebrations, religious or cultural occasions when voluntarily disclosed, and other guest-designated milestones.

The capability coordinates a guest occasion and its requested arrangements. It does not replace reservations, guest identity, F&B, events, housekeeping, procurement, inventory, revenue, finance, or the guest communication channels.

## 2. Product and Operating Model

- Head Office may define company-wide occasion categories, privacy standards, approved service patterns, and reporting.
- Each property configures the arrangements it can actually deliver, its operating hours, lead times, capacity, and responsible departments.
- The pilot may begin with a small catalogue of manually fulfilled arrangements; no particular amenity, package, or service is assumed to exist at every property.
- The module supports hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses where the relevant service is available.
- The capability is internal to the operating company and its portfolio, not a public celebration marketplace.
- All guest and staff interactions remain within the single responsive Web Application and Guest Portal.

## 3. Occasion Catalogue

Support configurable occasion types, such as:
- Birthday.
- Honeymoon.
- Wedding or engagement anniversary.
- Engagement or wedding celebration.
- Graduation or personal milestone.
- Family celebration.
- Guest-requested cultural or religious occasion.
- Other guest-defined occasion.

Each occasion type may define:
- Stable identifier and bilingual display name.
- Description and optional guest-facing wording.
- Available properties and accommodation/service scopes.
- Minimum lead time and request window.
- Required operational details, minimized to what is necessary.
- Available arrangement templates and optional add-ons.
- Responsible department and fulfilment owner.
- Approval requirements, capacity constraints, and cancellation rules.
- Privacy classification and retention requirements.

The catalogue must not assume that every property supports every occasion or service.

## 4. Occasion Record and Guest Relationship

An occasion record may be linked to:
- Canonical guest profile from Guest Identity & Profiles (0079).
- Reservation and stay from Reservations & Front Office (0022).
- Authorized party members or a designated requester.
- Property and accommodation assignment.
- Guest Portal account or secure request context where applicable.
- Relevant service requests, event booking, F&B order, or approved package reference.

Distinguish the person celebrating, the person submitting the request, the person paying, and the person authorized to approve arrangements. They may be different people.

Do not create duplicate guest profiles or treat a reservation companion, payer, or booker as automatically authorized to disclose personal details about another guest.

## 5. Guest Requests and Consent

Guests may submit or review an occasion request through the existing Guest Portal, or staff may record a request received through an approved service channel.

Capture only relevant information, for example:
- Occasion type and requested date/time.
- Whether the occasion is a surprise.
- Preferred language or guest-approved message.
- Requested arrangement or service.
- Relevant delivery/location instructions.
- Accessibility or dietary information only where necessary and appropriately restricted.
- Whether the guest permits staff to contact another named participant, where applicable.

Rules:
- Do not infer or assume an occasion from guest age, relationship, travel dates, booking patterns, or other personal data.
- Do not disclose the occasion to another guest, companion, employer, or payer without an authorized basis.
- Clearly distinguish a guest request from company-confirmed arrangements.
- Obtain explicit confirmation before sharing sensitive details or contacting a third party for a surprise.
- A surprise request must not bypass identity verification, guest safety, privacy, or authorization controls.
- Marketing consent is separate; an occasion request does not authorize promotional messages.

## 6. Planning and Arrangement Catalogue

Properties may define reusable arrangement templates, such as:
- Welcome or celebration note.
- Room decoration, subject to approved materials and safety rules.
- Cake, dessert, or approved food arrangement.
- Flowers or welcome amenities.
- Dining reservation or special meal request.
- Spa, recreation, or experience appointment.
- Event space or private celebration arrangement.
- Photography or external service request, only where approved.
- Guest-defined arrangement requiring manual review.

A template may specify:
- Included components and optional selections.
- Property availability and service hours.
- Preparation lead time and cut-off.
- Required departments, staff, equipment, and stock references.
- Capacity and dependency constraints.
- Price or complimentary status reference from the authoritative commercial process.
- Approval, cancellation, substitution, and refund conditions.
- Guest-facing terms and any exclusions.

Templates are coordination definitions, not a second inventory, pricing, menu, event, or accounting system.

## 7. Workflow and Lifecycle

Support a controlled lifecycle such as:
1. Draft or request received.
2. Awaiting guest clarification, where needed.
3. Operational review and availability check.
4. Awaiting approval or quotation, if applicable.
5. Offered to guest.
6. Guest accepted or declined.
7. Confirmed and scheduled.
8. In preparation.
9. Ready for delivery or service.
10. Partially fulfilled or fulfilled.
11. Cancelled, declined, expired, or unable to fulfil.
12. Closed with outcome and any required follow-up.

The workflow must distinguish:
- Request received from confirmed arrangement.
- Guest acceptance from internal approval.
- Reservation or service booking from actual fulfilment.
- Service fulfilment from payment and folio settlement.

No arrangement becomes confirmed solely because a staff member entered a request or because a guest viewed an offer.

## 8. Cross-Department Coordination

A single occasion may generate linked tasks for multiple departments:
- Front Office: guest coordination, arrival timing, approved room context.
- Housekeeping: room preparation and approved decoration.
- F&B: cake, dining, special meal, dietary handling.
- Events: venue, event setup, celebration schedule.
- Recreation/Facilities: spa, pool, activity, or experience booking.
- Transportation: approved transfer coordination.
- Procurement/Inventory: sourcing and availability of materials or stock.
- Security & Safety: relevant safety restrictions or access coordination.
- Guest Relations/CRM: communication and service recovery.

Each task must have an owning department, responsible person or queue, due time, status, dependencies, and relevant instructions. The occasion record coordinates the work but does not become the authoritative operational record for each service.

## 9. Availability, Capacity, and Dependencies

- Check each service against the authoritative source module before confirming it.
- F&B owns menu items, orders, kitchen production, and outlet capacity.
- Events owns venue availability, event booking, setup, and event execution.
- Recreation/Facilities owns appointments, slots, resources, and service capacity.
- Transportation owns drivers, vehicles, and trip dispatch.
- Housekeeping owns room preparation and room-readiness status.
- Inventory/Procurement owns stock and sourcing availability.
- Reservations owns accommodation inventory and stay state.

Where multiple components must be secured together, use coordinated holds or reservations through the owning modules. Do not promise the whole arrangement until required dependencies are confirmed or clearly disclose what remains pending.

If one component becomes unavailable, route the case for an approved alternative, partial fulfilment, revised offer, or cancellation. Do not silently substitute a materially different service.

## 10. Pricing, Complimentary Arrangements, and Financial Boundaries

- Revenue & Rate Management (0024) owns applicable prices, discounts, and commercial terms.
- Packages & Bundles (0084) owns composition of bundled guest offers.
- Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), and Gift Cards/Vouchers (0083) remain authoritative for their respective entitlements.
- Reservations/Folio owns authorized guest folio charges and references.
- Finance owns invoices, payments, refunds, accounting, cost treatment, and reconciliation.
- Procurement owns purchase commitments and supplier sourcing.

For each component, clearly distinguish:
- Complimentary arrangement approved by an authorized role.
- Included benefit under an existing package, contract, loyalty, or VIP entitlement.
- Paid service with disclosed price and terms.
- Guest-requested item awaiting quotation or approval.

No employee may promise an unapproved complimentary service or price override. The occasion module must not directly post charges, issue refunds, mutate payments, or write ledger entries.

## 11. Guest Communication and Surprise Handling

- Use approved communication channels and guest preferences from Decision 0081.
- Keep guest-facing status accurate: requested, under review, offered, confirmed, scheduled, or completed.
- Do not reveal surprise details in shared reservation views, generic notifications, printed materials, or communications accessible to unintended recipients.
- Restrict surprise instructions to staff who need them to fulfil the request.
- Provide a safe contact and escalation process if the guest changes or withdraws a request.
- External WhatsApp, SMS, email, social, or telephony integrations are not assumed or selected by this decision.

## 12. Changes, Cancellations, and Service Recovery

Support guest changes, date/time changes, scope changes, cancellation, partial cancellation, and operational inability to fulfil.

- Recheck availability and approvals after material changes.
- Preserve the accepted version and terms for audit.
- Apply cancellation fees, refund rules, and payment corrections only through the authoritative commercial and Finance workflows.
- Record substitutions and obtain guest approval where the change is material.
- For missed or poor-quality arrangements, create or link a CRM/Guest Complaint case rather than duplicating complaint records.
- Do not automatically grant compensation, points, discounts, or refunds.

## 13. Safety, Dietary, Accessibility, and Operational Controls

- Follow approved food safety, allergen, hygiene, fire, electrical, room-access, and property safety procedures.
- Dietary or allergy information is sensitive operational information; collect only what is necessary and restrict access to staff involved in fulfilment.
- Do not promise allergen-free or medically safe food unless the responsible outlet has verified and can support the claim.
- Decorations, candles, electrical equipment, balloons, flowers, and other materials must comply with property rules and safety restrictions.
- Accessibility arrangements must follow the guest's stated needs and the relevant operational capability; do not infer a disability.
- Medical or wellness requests must follow Decision 0058 and must not be treated as a celebration service.
- Security & Safety and the relevant operational owners may reject or modify unsafe arrangements with a documented reason.

## 14. Privacy, Retention, and Audit

- Apply data minimization and purpose limitation.
- Treat occasion details, surprise instructions, relationship details, and dietary/accessibility information according to their sensitivity.
- Restrict access by company, property, department, task assignment, and business need.
- Maintain audit history for request creation, disclosure, approvals, changes, guest acceptance, task assignment, fulfilment, cancellation, and overrides.
- Avoid retaining unnecessary personal notes after the operational purpose ends.
- Apply Guest Preferences, Privacy & Consent (0081), Information Security & Privacy (0045), Legal (0035), CRM (0020), and DMS (0014) controls.
- Retention, deletion, legal hold, and any external sharing must follow approved company and jurisdictional policy.

## 15. Reporting and Performance

Potential reports include:
- Occasion requests by property and type.
- Request-to-confirmation and confirmation-to-fulfilment rates.
- On-time preparation and fulfilment.
- Partial fulfilment, cancellation, and unavailability reasons.
- Guest feedback and service recovery references.
- Complimentary and paid arrangement volumes.
- Cost and revenue analysis only from Finance-approved, reconciled sources.
- Demand by season or service category, with privacy and minimum-group safeguards.

BI (0043) owns official KPI definitions. Reports must distinguish requests, accepted offers, confirmed services, completed fulfilment, charges, and collected payments.

## 16. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079), Guest Portal (0053), Guest Accounts (0080), and Preferences/Consent (0081).
- Reservations & Front Office (0022), Guest Communication (0078), CRM (0020), and Guest Complaint (0063).
- Guest Packages (0084), Corporate Benefits (0085), Loyalty (0056), VIP Recognition (0086), Gift Cards/Vouchers (0083), and Upselling (0075).
- Housekeeping, F&B (0018), Events (0031), Recreation (0028), Transportation (0030), Inventory (0017), Procurement (0016), Security & Safety (0021), and Facilities (0026).
- Revenue & Rate Management (0024), Finance & Accounting (0023), BI (0043), DMS (0014), and Integrations/API Management (0041).

Use references and approved APIs; do not duplicate the source records or bypass their authorization, idempotency, approval, and audit requirements.

## 17. Explicit Exclusions

This decision does not:
- Create a public event-planning or celebration marketplace.
- Replace Events & Conference Management or event contracts.
- Replace F&B menus, POS, kitchen operations, or restaurant table reservations.
- Replace packages, loyalty, corporate benefits, VIP recognition, gift cards, or upselling.
- Create a second guest profile, reservation, folio, payment, or accounting ledger.
- Authorize automatic complimentary services, discounts, refunds, or financial postings.
- Assume a specific amenity catalogue, supplier, service provider, payment method, messaging channel, or property capability.
- Introduce a separate native iOS or Android application.
- Authorize production integrations, external data sharing, schema, migrations, implementation, production data access, deployment, or launch.

## 18. Open Decisions for Later Discovery

1. Which occasion types and arrangement templates are included in the pilot property.
2. Which services can be fulfilled in-house and which require approved suppliers.
3. Lead times, cut-off times, capacity rules, and operating hours by property.
4. Which arrangements may be complimentary and their approval/budget rules.
5. Quotation, guest acceptance, cancellation, and refund policies.
6. Surprise-request identity, disclosure, and notification safeguards.
7. Handling of dietary/allergen and accessibility details.
8. Required task coordination and escalation SLAs.
9. Guest-facing catalogue visibility and language/content approval.
10. Evidence, retention, privacy, and reporting requirements.
11. Whether occasion templates may be included in packages or corporate/VIP entitlements without duplicating their commercial rules.

## 19. Approval Boundary

This document records approved product direction only. It does not authorize a public launch, commercial commitments, supplier agreements, complimentary-service budgets, database schema, migrations, application implementation, production guest-data access, external integrations, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 20. Acceptance Principles

Later design and implementation must demonstrate that:
1. Occasion requests are linked to canonical guest and reservation records without duplication.
2. The guest, requester, celebrant, and payer are represented distinctly where needed.
3. A request is not treated as confirmed until required approvals, guest acceptance, and service availability are established.
4. Each department remains authoritative for its service, capacity, and fulfilment.
5. Material substitutions and changes are communicated and approved.
6. Pricing, complimentary treatment, payments, refunds, and accounting remain with their owning modules.
7. Surprise details and sensitive guest information are protected.
8. Safety, dietary, accessibility, and operational controls are respected.
9. All interfaces remain within the single responsive Web Application and Guest Portal.
10. No implementation or production activity occurs without separate approval.
