# Decision 0024 — Revenue and Rate Management

- Status: Approved for product blueprint
- Scope: Central revenue governance with property-level rate configuration and performance
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, pricing automation, channel integrations, or production changes authorized

## Decision

The platform will include a Revenue and Rate Management module to govern accommodation pricing, offers, distribution costs, and commercial performance across the company's managed properties. Head Office will define shared pricing principles, review portfolio performance, and manage authorized central rate structures. Each property may configure approved local rates, seasons, restrictions, and offers within its assigned authority.

The module will support different accommodation types and property models. Pricing rules must be configurable and effective-dated rather than hard-coded. Revenue management recommendations may assist authorized users, but automated price changes are not enabled by default.

## Functional scope

### 1. Rate plans and price calendars
- Create centrally governed and property-specific rate plans.
- Configure rates by property, accommodation type/unit category, date, day of week, season, occupancy, length of stay, and other approved dimensions.
- Support date-based price calendars, seasonal periods, special dates, weekends, holidays, and event periods.
- Support occupancy-based pricing and extra-person/extra-bed supplements where policy permits.
- Support minimum/maximum stay, closed-to-arrival/departure, booking window, and other inventory restrictions.
- Allow different pricing structures for rooms, serviced apartments, chalets, and other supported unit types.
- Preserve effective dates, versions, and audit history for all rate changes.

### 2. Rate plan conditions and packages
- Support configurable refundable/non-refundable conditions, cancellation deadlines, deposit requirements, payment terms, and included services.
- Support meal plans, breakfast inclusion, F&B entitlements, parking, transfers, and other package components where applicable.
- Identify which package elements are included, separately chargeable, or subject to usage limits.
- Link package entitlements to Reservations/Folios and F&B without duplicating charge records.
- Preserve the terms and inclusions accepted on a confirmed reservation.
- No default cancellation penalty, deposit percentage, or package value is assumed.

### 3. Promotions, discounts, and negotiated rates
- Support public promotions, date-limited campaigns, early-booking/last-minute offers, length-of-stay offers, corporate negotiated rates, loyalty/member rates if later approved, and authorized manual discounts.
- Define eligibility, validity dates, booking/stay windows, eligible properties/unit types, usage limits, and combinability.
- Support discount reason codes, approval workflows, and audit trails for manual overrides.
- Prevent unauthorized stacking or combining of promotions.
- Keep the final applied rate and discount details attached to the reservation.
- Do not assume a loyalty programme or public customer membership portal.

### 4. Corporate accounts and contracted pricing
- Support negotiated rates and terms for approved companies, agencies, and partners.
- Track contract validity, eligible properties, room categories, blackout dates, allotments if approved, billing terms, and authorized contacts.
- Support review/renewal reminders and contract document links.
- Ensure contract rates are available only to eligible bookings and authorized users.
- Link receivables and invoicing to Finance and Accounts Receivable.
- Contract approvals and credit limits remain governed by the company approval matrix.

### 5. Distribution channels and commissions
- Attribute bookings and revenue to direct, walk-in, phone, corporate, travel agent, OTA, and other configurable channels.
- Maintain channel-specific commission/fee rules and effective dates for analysis and reconciliation.
- Report gross room revenue, discounts, commissions/distribution costs, and net revenue using clearly documented definitions.
- External OTA/channel-manager connectivity is not assumed; integrations require separate vendor, mapping, inventory synchronization, and failure-handling decisions.
- Avoid double-counting reservations or revenue imported from external channels.

### 6. Revenue performance and analytics
- Provide dashboards by company, property, accommodation type, rate plan, channel, segment, and date range.
- Include occupancy, ADR (Average Daily Rate), RevPAR (Revenue per Available Room), room nights, booking pace, pickup, cancellations, no-shows, average length of stay, and revenue mix.
- Support comparisons against prior periods, budget, forecast, and approved targets.
- Distinguish booked revenue, stayed/earned revenue, invoiced revenue, collected cash, deposits, refunds, and net revenue.
- Define calculation rules for out-of-order inventory, complimentary rooms, house use, day use, and non-revenue units before KPI implementation.
- Provide drill-down from KPI summaries to authorized reservation and financial source records.

### 7. Forecasting and demand analysis
- Support demand and occupancy forecasts using on-the-books reservations, historical patterns, seasonality, events, cancellations, and approved external inputs.
- Display forecast assumptions, data coverage, confidence/limitations, and last refresh time.
- Allow authorized users to create and compare forecast scenarios.
- Recommendations may suggest rate or inventory adjustments, but users must review and approve changes.
- No claim of guaranteed forecast accuracy or automatic yield optimization.

### 8. Competitor and market inputs
- Allow authorized users to record market/competitor observations and manually supplied reference rates.
- Store source, observation date, accommodation comparability, and notes so stale or non-comparable values are not mistaken for current market truth.
- External rate shopping, web scraping, and market-data subscriptions are not assumed and require separate legal, vendor, and technical review.

### 9. Budget and target alignment
- Link revenue targets and forecasts to Finance budgets by property, period, accommodation category, and approved dimensions.
- Compare actual performance, reservations on the books, forecast, and budget.
- Maintain versioned assumptions and approval history for forecast/budget changes.
- Do not silently modify the official Finance budget from a revenue forecast.

### 10. Price governance and approvals
- Configure who may create, edit, approve, publish, and retire rate plans and promotions.
- Support approval thresholds and rules by property, rate plan, discount, duration, and deviation from approved pricing guidance.
- Separate rate preparation from approval/publication where appropriate.
- Provide effective-dated publishing, scheduled activation, rollback to a prior approved version, and audit records.
- Emergency overrides require a reason and are visible to authorized central reviewers.
- Never rewrite the price or conditions of an existing confirmed reservation merely because a rate plan changes.

### 11. Web-only delivery
All revenue and rate functions will be delivered inside the same responsive web application, with role-specific workspaces for Head Office Revenue, property management, reservations, and authorized finance users. Staff may use desktop, tablet, or mobile browsers. No native iOS/Android application is part of the product scope.

## Core commercial and data rules

- Rate plans and promotions are versioned and effective-dated.
- Confirmed reservations retain a snapshot of the accepted price, currency, conditions, and package inclusions.
- Future rate changes affect only eligible future bookings unless a separately approved contract amendment or reservation modification applies.
- A reservation's booked value, recognized revenue, folio charges, invoice value, and cash collected are distinct measures.
- Discounts, commissions, taxes, and fees must be separately represented and calculated using approved policies.
- Revenue events must be traceable to reservation, stay, folio, invoice, and accounting records without duplicate posting.
- Automated recommendations do not publish or apply prices without explicit authorized approval.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Separate rate authoring, approval, publication, promotion creation, discount override, and contract approval where required.
- Restrict corporate contract terms and sensitive commercial data to authorized roles.
- Record actor, timestamp, reason, prior/new values, approval chain, effective dates, and affected properties/rate plans.
- Portfolio analytics access does not automatically grant access to all guest personal data or confidential contract documents.

## Integrations and boundaries

- Integrate with Reservations/Front Office for rate lookup and reservation price snapshots.
- Integrate with Finance for budgets, revenue reporting, commissions, and approved accounting references.
- Integrate with F&B and package entitlements for included services and charge handling.
- Channel managers, OTAs, revenue intelligence vendors, competitor-rate feeds, and market-data services are optional future integrations.
- This decision does not authorize external integrations, automated repricing, production changes, or commercial publication.

## Open decisions before implementation

1. Base and transactional currencies and any multi-currency pricing rules.
2. Rate plan catalogue and pricing authority at Head Office versus property level.
3. Season definitions, special-event calendars, and holiday treatment.
4. Occupancy, extra-person, extra-bed, child, and unit-capacity pricing rules.
5. Refundability, deposits, cancellation deadlines, and package conditions.
6. Discount types, stacking rules, approval thresholds, and promotion eligibility.
7. Corporate/agency contracts, allotments, credit terms, and commission policies.
8. Channel taxonomy and any required OTA/channel-manager providers.
9. Definitions for ADR, RevPAR, available inventory, complimentary/house-use rooms, and net revenue.
10. Forecast methods, input data, review cadence, and acceptable limitations.
11. Market/competitor data sources and legal/contractual permissions.
12. Budget/forecast ownership, target-setting, and reporting calendar.
13. Tax, service charge, and fee treatment in displayed rates and revenue metrics.
14. Required reports, exports, and access boundaries for commercial information.

## Consequences

This decision establishes the revenue and rate management product scope only. It does not authorize implementation, schema changes, database migrations, automated price changes, channel connectivity, external data subscriptions, production changes, or statutory/commercial compliance claims. Those require subsequent detailed decisions and explicit approval.
