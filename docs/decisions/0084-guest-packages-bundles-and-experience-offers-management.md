# 0084 — Guest Packages, Bundles & Experience Offers Management

- **Status:** Approved product decision
- **Decision area:** Multi-service guest packages, bundled offers, and curated experiences
- **Scope:** Company-wide package governance with property-level configuration and fulfilment
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the company creates, publishes, sells, books, coordinates, and fulfils packages that combine accommodation with one or more services, experiences, benefits, or entitlements.

Examples may include:
- Honeymoon packages combining accommodation, dining, spa, and decorations.
- Family packages combining accommodation, meals, recreation, and activities.
- Weekend or seasonal stays with selected experiences.
- Business or conference packages combining accommodation, meeting space, catering, and transportation.
- Wellness or leisure packages combining accommodation with scheduled services.
- Stay packages with airport transfers or other approved transport services.

This module is the orchestration and commercial-definition layer for a package. It does not replace the systems that own room inventory, prices, service catalogues, capacity, fulfilment, payments, or accounting.

## 2. Product and Organizational Model

- Packages are offered by the operating company across its own brands and properties.
- Head Office governs package standards, templates, cross-property eligibility, commercial approval, and portfolio reporting.
- Property teams configure local availability and fulfilment details within approved commercial and operational rules.
- Packages may be company-wide, brand-specific, property-specific, seasonal, event-related, or limited to selected guest segments.
- Support all approved accommodation types: hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses.
- Packages may include services from multiple departments or properties, but each source module retains ownership of its service.
- No public marketplace for unrelated hotels or third-party package sellers is assumed.

## 3. Package Catalogue and Structure

A package definition may contain:
- Unique package identifier and version.
- Name, description, images, and translated content.
- Package category and intended guest experience.
- Owning company, brand, and eligible property scope.
- Effective dates and sales/booking window.
- Stay dates, blackout dates, and eligible days.
- Included accommodation category or rate-plan reference, if applicable.
- Included services, experiences, quantities, and entitlement rules.
- Optional add-ons and selectable variants.
- Guest count, age, occupancy, and eligibility restrictions.
- Capacity and scheduling requirements.
- Cancellation, modification, and substitution conditions.
- Price presentation and commercial terms.
- Applicable taxes, fees, service charges, and exclusions as defined by approved policy.
- Fulfilment instructions and operational owners.
- Terms version and approval history.

Packages must be versioned. Changes to a package definition must not silently rewrite the terms of an already confirmed booking.

## 4. Package Components and Service Ownership

A package may combine components such as:
- Accommodation and room category.
- Meals, breakfast, dining credits, or selected restaurant experiences.
- Spa, wellness, recreation, sports, or kids' activities.
- Airport transfers and other approved transport.
- Events, meeting rooms, banquets, or entertainment.
- Guest amenities, welcome gifts, room decorations, or special arrangements.
- Laundry, parking, or other property services.
- Third-party partner services where separately approved.

Each component must reference its authoritative catalogue and fulfilment module.

Examples:
- Accommodation availability and assignment remain owned by Reservations & Front Office (0022).
- Room prices, rate plans, discounts, and commercial restrictions remain owned by Revenue & Rate Management (0024).
- Restaurant menus, orders, kitchen execution, and outlet fulfilment remain owned by Food & Beverage (0018).
- Spa, recreation, and facility bookings remain owned by Guest Facilities & Recreation (0028).
- Transportation dispatch and trip execution remain owned by Transportation & Fleet (0030).
- Events and venue operations remain owned by Events & Conference Management (0031).
- Payment, tax, revenue recognition, and accounting remain owned by Finance & Accounting (0023).

The package module stores references and orchestration state, not duplicate copies of authoritative service records.

## 5. Package Types and Commercial Models

Support configurable commercial models without hard-coding a single approach:
- Fixed package price.
- Accommodation rate plus separately priced inclusions.
- Discounted bundle with an approved package discount.
- Complimentary inclusions funded by an approved budget.
- Package with selectable paid add-ons.
- Package with optional components and guest choices.
- Dynamic component pricing where authorized by Revenue rules.
- Corporate or negotiated packages under approved contracts.

The commercial model must explicitly state:
- Which components are included in the package price.
- Which components are charged separately.
- Which components are optional.
- Whether an included component has a quantity or usage limit.
- Whether unused components have any cash or credit value.
- Whether a component can be substituted.
- Whether package benefits are transferable or guest-specific.

No price, discount, tax treatment, currency, or revenue allocation method is assumed by this decision.

## 6. Availability, Capacity, and Booking Feasibility

Package availability depends on the availability of every required component.

- Reservations remains authoritative for accommodation inventory, room holds, and confirmed bookings.
- Each service module remains authoritative for its own capacity, schedule, staff, venue, equipment, or resource availability.
- The package engine must request or validate component availability through approved interfaces.
- A package must not be shown as bookable merely because accommodation is available if a mandatory component cannot be fulfilled.
- Optional components may be offered independently where the package rules permit.
- Define whether a component is required at booking time or can be scheduled later.
- Support date-specific, time-specific, quantity-specific, and guest-count-specific constraints.
- Respect setup/teardown buffers, service duration, blackout dates, operating hours, and capacity limits owned by the source module.
- Do not create double-bookings by relying on stale cached availability.

## 7. Holds, Confirmation, and Atomic Booking Coordination

- A package booking may require coordinated holds across accommodation and multiple service components.
- Reservations owns the accommodation hold and confirmation lifecycle.
- Other service modules own their own capacity reservations and confirmation.
- The orchestration workflow must track each component's hold, confirmation, rejection, expiry, and release state.
- Define a safe sequence and compensation strategy for partial failures.
- If one mandatory component cannot be secured, do not report the entire package as confirmed.
- If a partial booking is permitted by explicit package rules, disclose exactly which components are confirmed and which remain pending.
- Use idempotency keys and durable event handling to prevent duplicate component reservations or charges.
- Hold expiry and retry behavior must be configured and tested; no assumed duration is introduced.
- Avoid long-running distributed transactions. Use an approved orchestration/saga approach with compensating actions where appropriate.
- Reconciliation must identify orphaned holds, duplicate component records, and partially completed bookings.

## 8. Guest Selection and Customization

Where package rules allow, guests may:
- Select eligible dates and accommodation categories.
- Choose among approved service variants.
- Select meal options, activity slots, or transfer preferences.
- Add optional services at clearly displayed prices.
- Select preferred times within actual availability.
- Provide relevant guest counts and operational notes.
- Review included, optional, and excluded components before confirmation.

Guest choices must be validated by the authoritative component module. A selection is not confirmed until the owning module accepts it.

Do not collect unnecessary sensitive information. Accessibility or health-related service requests must follow the applicable restricted-data policies and modules.

## 9. Guest Eligibility and Entitlements

Each component must define who may use it and under what conditions:
- Lead guest, named occupant, accompanying guest, child, or group participant.
- Eligible age or occupancy category where legally and operationally appropriate.
- Number of uses, sessions, meals, nights, or service units.
- Validity date/time and redemption window.
- Required reservation or stay association.
- Whether advance scheduling is required.
- Whether unused entitlements expire or may be rescheduled.
- Whether one guest may transfer an entitlement to another eligible participant.

Package entitlements must be distinct from gift cards, vouchers, certificates, loyalty points, and general payment balances. A package inclusion does not automatically become cash or stored value.

## 10. Pricing, Discounts, and Commercial Governance

- Revenue & Rate Management (0024) remains the authoritative owner of accommodation rates, rate plans, restrictions, discounts, promotions, and commercial pricing rules.
- Package Management defines the composition and commercial presentation of a bundle and references approved price components.
- Any bundle price, discount, or inclusion valuation must be approved under the configured commercial authority.
- Show a clear price breakdown or transparent package total, including mandatory charges and exclusions as required by law.
- Prevent double discounting and unapproved stacking with corporate rates, loyalty benefits, referral rewards, gift vouchers, and other campaigns.
- Preserve the price and package terms accepted at confirmation.
- Later rate changes must not retroactively change a confirmed package.
- Optional upgrades or add-ons require explicit guest acceptance before any price change.
- Do not infer a component's accounting allocation from its displayed retail price.

## 11. Changes, Cancellations, and Substitutions

- Package-level changes must be coordinated with all affected component owners.
- Support date changes, guest-count changes, component changes, add-on changes, and cancellation only within approved terms.
- A change is not complete until all affected authoritative modules confirm their updates.
- Preserve the original package version and confirmed component terms.
- Define cancellation consequences separately for accommodation, services, partner commitments, and payments.
- If one component becomes unavailable, offer a substitution only where the package terms and guest acceptance allow it.
- Do not silently replace a named service with a materially different one.
- Refunds, credits, and payment adjustments are handled by Finance through approved workflows.
- Cancellation of a package must not directly delete service records or financial entries.
- Record partial cancellation and partial fulfilment distinctly.

## 12. Fulfilment and Operational Coordination

Provide an operational view of package fulfilment across departments:
- Package itinerary and component schedule.
- Guest and reservation association.
- Component owner and assigned department.
- Preparation requirements and deadlines.
- Confirmation, readiness, in-progress, completed, failed, or cancelled status as appropriate.
- Guest preferences and approved special arrangements.
- Cross-property coordination where a package spans multiple properties.
- Exception queue for missed, delayed, rejected, or partially delivered components.

Each department continues to execute its own workflow. Package orchestration must not replace restaurant tickets, housekeeping tasks, spa appointments, transport dispatch, event run sheets, or maintenance work orders.

## 13. Package Delivery and Guest Communication

- Present package details in the official website and Guest Portal.
- Provide a clear itinerary or summary of confirmed components.
- Distinguish confirmed bookings from pending requests and optional suggestions.
- Communicate changes, schedules, preparation instructions, and fulfilment updates through approved channels.
- Communication preferences and consent follow decision 0081.
- Guest messaging (0078) remains the conversation channel; the package record remains the source of bundle composition and fulfilment status.
- Do not expose other guests' personal details in shared or group package views.
- All content must support Arabic and English, RTL/LTR, and responsive browser layouts.

## 14. Partner and Cross-Property Components

Packages may include services delivered by an approved external partner or another company property.

- Partner & Vendor Relationship Management (0051) governs partner relationship and qualification.
- Legal Affairs (0035) governs contracts and approved obligations.
- Procurement (0016) governs purchasing and supplier commitments.
- Risk (0034) and Security & Privacy (0045) govern relevant risk and data-sharing controls.
- The package must identify the responsible fulfiller and fallback path.
- External partner availability must be confirmed through an approved interface or documented manual process.
- No partner is authorized to receive guest data merely because a package includes its service.
- Cross-property fulfilment must respect each property's capacity, operating policy, and financial allocation rules.

## 15. Refunds, Payment, and Accounting Boundaries

- Finance & Accounting (0023) owns payment collection, refunds, credits, tax, revenue recognition, liabilities, and general-ledger posting.
- Guest Billing & Payment Experience (0076) provides guest-facing billing and payment journeys.
- Package Management supplies the component and package references needed for financial allocation and reconciliation.
- Payment status, reservation status, package fulfilment status, and component completion are distinct dimensions.
- A confirmed package does not prove that payment has settled.
- A paid package does not prove that every included service has been delivered.
- Do not close a folio or issue a refund directly from package orchestration.
- Finance must approve how bundled revenue, discounts, taxes, commissions, and refunds are allocated across components and properties.
- No accounting standard, tax jurisdiction, payment provider, or revenue allocation formula is selected by this decision.

## 16. Reporting and Performance

Potential reporting includes:
- Packages created, published, paused, and retired.
- Views, enquiries, selections, and conversion where measurable.
- Package bookings and completed stays.
- Component attachment, fulfilment, and failure rates.
- Optional add-on uptake.
- Capacity constraints and lost sales due to unavailable components.
- Cancellation, modification, substitution, and refund patterns.
- Package contribution and profitability only using Finance-approved allocation and reconciled data.
- Performance by property, brand, package, season, channel, and guest segment where lawful.

Distinguish package booking value, component booked value, earned revenue, collected cash, outstanding payment, and forecast. BI (0043) owns official KPI definitions. Do not claim incremental revenue or profitability without an approved methodology.

## 17. Security, Audit, and Governance

- Apply server-side authorization to package creation, pricing, publication, booking, and exception actions.
- Restrict company-wide templates and commercial changes to authorized roles.
- Preserve package versions, terms, approvals, and guest-accepted snapshots.
- Audit manual overrides, substitutions, cancellations, price changes, and component corrections.
- Protect guest data and avoid exposing one participant's information to another.
- Apply separation of duties and approval workflows from decisions 0004 and 0045.
- Use idempotent commands and auditable event references for cross-module orchestration.
- Ensure package configuration changes cannot alter historical confirmed bookings without an authorized correction process.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Website & Direct Booking Engine (0052) for discovery and package purchase/booking presentation.
- Reservations & Front Office (0022) for accommodation inventory, reservation, stay, and folio references.
- Revenue & Rate Management (0024) for pricing, restrictions, promotions, and package commercial rules.
- F&B (0018), Guest Facilities & Recreation (0028), Events (0031), Transportation & Fleet (0030), Housekeeping (0019), Laundry & Linen (0027), Parking & Valet (0060), and other relevant service modules for component fulfilment.
- Guest Portal (0053) and Guest Experience (0066) for guest-facing discovery and itinerary.
- Guest Billing & Payment Experience (0076) and Finance (0023) for payment and accounting workflows.
- Loyalty (0056), Referral (0082), and Gift Cards/Vouchers/Certificates (0083) for compatible benefits under approved stacking rules.
- CRM/Guest Identity (0079), Guest Accounts (0080), Preferences/Consent (0081), and Guest Messaging (0078) for identity, access, choices, and communication.
- Partner Management (0051), Legal (0035), Procurement (0016), Integrations (0041), BI (0043), Risk (0034), and Security & Privacy (0045) for governance and external fulfilment.

Package Management owns package definitions, versioned terms, component references, orchestration state, and package-level fulfilment visibility. Source modules remain authoritative for their own resources, prices, transactions, and service completion.

## 19. Explicit Exclusions

This decision does not authorize or establish:
- A public marketplace for unrelated hotels or third-party package sellers.
- A replacement booking engine, rate manager, POS, service scheduler, or accounting system.
- Duplicate accommodation or service inventory.
- Automatic confirmation of component services without source-module acceptance.
- Automatic dynamic pricing or AI-driven price changes.
- Unapproved discount stacking or financial allocation.
- A new loyalty, gift-card, voucher, or referral ledger.
- A specific booking, payment, channel-manager, partner, or orchestration provider.
- A separate native iOS or Android application.
- Database schema, migrations, application implementation, production payment processing, provider configuration, production data access, or deployment.

## 20. Open Decisions for Later Discovery

1. Initial package categories and pilot property scope.
2. Fixed-price, component-priced, and configurable bundle commercial models.
3. Mandatory versus optional components and guest customization rules.
4. Package inventory and cross-module availability strategy.
5. Hold, confirmation, timeout, retry, and compensation behavior for partial failures.
6. Capacity and scheduling ownership for each component category.
7. Package pricing, discount, tax, and revenue allocation rules.
8. Cancellation, modification, substitution, and refund policies.
9. Guest eligibility, age/occupancy rules, and participant assignment.
10. Cross-property and partner fulfilment arrangements.
11. Package itinerary and guest notification requirements.
12. Interaction with loyalty, referrals, vouchers, certificates, corporate rates, and campaigns.
13. Operational exception handling and service recovery.
14. Pilot KPIs, package profitability methodology, and reconciliation controls.

## 21. Approval Boundary

This is an approved product-scope decision only. It does not authorize package publication or sale, commercial pricing, financial commitments, partner data sharing, legal terms, provider selection, database schema design, migrations, application implementation, production payment processing, production data access, external integrations, or deployment. Those require separate commercial, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.
