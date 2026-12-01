# Decision 0022 — Reservations and Front Office Management

- Status: Approved for product blueprint
- Scope: Central company oversight with property-level reservation and front-office execution
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, payment integrations, or production changes authorized

## Decision

The platform will provide a centralized Reservations and Front Office module for the operating company and all managed properties. Head Office will have authorized portfolio-wide visibility and control over shared policies and reporting. Each property will manage its own inventory, reservations, room assignment, guest arrival/departure, and front-desk operations within its assigned permissions.

The module must support different accommodation models, including conventional hotel rooms, serviced/hotel apartments, chalets/tourist units, and guesthouses. Inventory and workflows must be configurable by property type rather than hard-coded around a conventional hotel room only.

## Functional scope

### 1. Property inventory and accommodation setup
- Configure accommodation types, room/unit categories, individual sellable units, occupancy limits, amenities, accessibility attributes, and operational status.
- Support properties with rooms, apartments, chalets, and other approved unit types.
- Distinguish a category/type from an individual physical room or unit.
- Track units as available, reserved, occupied, dirty, inspected, out of order, out of service, or other configurable operational states.
- Link room readiness to Housekeeping and maintenance status without allowing operational status changes to silently alter historical reservations.
- Support room moves and unit substitutions with authorization and history.

### 2. Availability and inventory control
- Maintain availability by property, accommodation type, date, occupancy, and applicable restrictions.
- Prevent conflicting confirmed reservations for the same sellable unit and date range.
- Support inventory allocation and release on reservation confirmation, cancellation, no-show, check-in, and other approved lifecycle events.
- Support temporary booking holds with configurable expiry, clear ownership, and automatic release only under approved rules.
- Provide availability calendars and room/unit planning boards.
- Support controlled overbooking only if the company explicitly enables a documented policy with limits, approval, and monitoring; default behavior is to prevent overbooking.
- Avoid double-selling when multiple users or channels act concurrently.

### 3. Reservation creation and channels
- Support reservations created by front-desk staff, authorized Head Office users, and approved direct booking interfaces.
- Preserve source/channel attribution, such as direct, phone, walk-in, corporate, travel agent, or future OTA/channel-manager integration.
- External OTA/channel-manager integrations are not assumed and require separate vendor and technical decisions.
- Capture guest/lead details, stay dates, occupancy, requested accommodation, rate/offer, special requests, booking source, and responsible user.
- Support individual and group reservations, linked reservations, room blocks, and group allocation workflows.
- Support corporate/company bookings and authorized payer details without assuming every payer is the staying guest.
- Record reservation notes with appropriate privacy and access controls.

### 4. Reservation lifecycle
- Provide configurable lifecycle states such as inquiry, hold, pending confirmation, confirmed, modified, checked-in, checked-out, cancelled, no-show, and rejected/expired where applicable.
- Record all changes to dates, guests, accommodation, rate, discounts, payer, and status with actor, timestamp, reason, and approval where required.
- Support cancellation policies, deadlines, fees, deposits, and refunds as configurable property/rate rules once approved.
- No-show processing must be policy-driven and must not silently charge a guest or erase inventory history.
- Preserve reservation history and financial references after cancellation or modification.
- A reservation's status is distinct from payment status, folio balance, and room operational status.

### 5. Rates, offers, and restrictions
- Support configurable rate plans, seasonal/date-based rates, occupancy-based pricing, packages, corporate rates, negotiated rates, promotions, and authorized manual overrides.
- Allow property-specific and accommodation-type-specific configuration with Head Office governance.
- Preserve the agreed rate and applicable terms on the reservation; later rate-plan edits must not silently rewrite existing confirmed reservations.
- Support minimum/maximum stay, closed-to-arrival/departure, booking windows, and other restrictions when configured.
- Discounts and price overrides must use approval rules, reason codes, and audit history.
- No prices, tax rates, service charges, currencies, or cancellation penalties are assumed in this decision.

### 6. Front desk and guest stay operations
- Provide arrival, in-house, departure, expected departure, and room-status worklists.
- Support guest registration, identity/document checks only to the extent approved by applicable law and company policy; no default identity-document image collection.
- Support check-in, check-out, early arrival, late departure, extensions, room changes, shared occupancy, and authorized walk-ins.
- Track actual check-in/out timestamps separately from scheduled dates.
- Support configurable guest/occupant records for each reservation and room/unit.
- Provide handover notes and operational alerts with appropriate privacy controls.
- Keep the room/unit unavailable for new stays while occupied or otherwise blocked under approved inventory rules.

### 7. Guest folio and financial handoff
- Each reservation/stay can have a guest folio that consolidates room charges, food and beverage, room service, minibar, services, early/late fees, taxes, discounts, and other approved charges.
- Support partial payments and multiple payment methods, including cash, bank card/POS, bank transfer, and locally approved payment methods, subject to later payment-policy decisions.
- Support split tender across methods and payment by a different person or company when authorized.
- Distinguish charges posted to the folio, payments received, deposits/prepayments, refunds, adjustments, and outstanding balance.
- Link F&B, room service, minibar, and other department charges to the correct guest folio with source references and duplicate-posting protection.
- A folio balance being zero does not itself prove a payment was captured; payment status and reconciliation remain distinct.
- Split bills among multiple guests, tax invoice rules, fiscalization, tax rounding, chargebacks, and final payer-allocation behavior remain subject to separate decisions.
- Financial posting and payment execution must respect the approved accounting, approval, and audit workflows.

### 8. Guest communication and documents
- Generate reservation confirmations, modification notices, cancellation notices, registration forms, invoices/receipts, and other approved documents from controlled templates.
- Support email/SMS/other notification providers only after separate provider and consent decisions.
- Keep delivery attempts, failures, and communication history linked to the reservation where appropriate.
- Do not expose sensitive guest information in notifications or public links.

### 9. Central and property operations
- Head Office dashboards: occupancy, arrivals/departures, room nights, booking pace, cancellations, no-shows, channel mix, revenue summaries, and property comparisons.
- Property dashboards: availability, arrivals, departures, in-house guests, room assignment, housekeeping readiness, maintenance blocks, and front-desk tasks.
- Restrict cross-property guest and reservation detail access by role and business need; portfolio-level reporting does not automatically grant unrestricted access to personal guest records.
- Allow authorized central users to manage shared configuration while preserving property-specific operational autonomy and audit history.

### 10. Web-only delivery
All reservation, front-desk, and management functions will be delivered in the same responsive web application. Staff may use desktop, tablet, or mobile browsers. No native iOS/Android application is part of the product scope.

## Core lifecycle and consistency rules

- Reservation status, payment status, folio balance, and accommodation operational status are separate state dimensions.
- Confirmed inventory allocation must be concurrency-safe and auditable.
- Every modification to a confirmed reservation must preserve before/after values and the actor/reason.
- Check-in must validate that the reservation and assigned unit are eligible under configured rules; exceptions require authorized override.
- Check-out must coordinate with folio review, payment/settlement policy, and housekeeping turnover without destroying the stay record.
- Cancellation and no-show workflows must release or retain inventory and apply fees only according to approved policy.
- Department charges must be idempotently posted to the intended folio and traceable to their source transaction.
- Historical reservations, folios, and payments must remain available for audit and reporting.

## Roles, approvals, and audit

- Reuse the company/property/department role and permission model.
- Separate reservation creation, rate override, cancellation-fee waiver, check-in exception, folio adjustment, refund approval, and payment reconciliation where required.
- Scope guest personal data and documents to authorized users.
- Record access to sensitive guest records and all financially or operationally significant changes.
- Temporary central access and emergency overrides must be justified, scoped, and audited.

## Integrations and boundaries

- Integrate with Housekeeping for room readiness, Maintenance for out-of-order blocks, Guest Relations/CRM for guest history and service requests, F&B for folio charges, and Finance for accounting handoff.
- OTA/channel manager, payment gateway, identity verification, door locks, and messaging providers are optional future integrations, not assumed in this decision.
- No production integration or payment processing is authorized by this blueprint decision.

## Open decisions before implementation

1. Applicable legal jurisdictions, guest registration requirements, and data retention rules.
2. Property/unit inventory model details for each property type.
3. Reservation hold durations, deposit requirements, and confirmation rules.
4. Rate plans, currencies, taxes, service charges, packages, and pricing authority.
5. Cancellation, modification, no-show, refund, and deposit policies.
6. Group reservations, room blocks, corporate accounts, travel agents, and channel integrations.
7. Guest identity/document collection and privacy controls.
8. Check-in/out exception policies, room moves, shared occupancy, and early/late fees.
9. Folio split among multiple guests, payer allocation, invoice recipient, and tax treatment.
10. Payment methods, settlement/reconciliation workflow, and payment provider selection.
11. Overbooking policy, if any, and authorized exception limits.
12. Operational KPIs and precise definitions for central and property dashboards.

## Consequences

This decision establishes product scope and business boundaries only. It does not authorize implementation, schema changes, database migrations, payment processing, external integrations, production changes, or legal compliance claims. Those require subsequent detailed decisions and explicit approval.
