# 0075 — Guest Room Upgrade & Upselling Management

- **Status:** Approved product decision
- **Decision area:** Guest room upgrades and ancillary offer management
- **Scope:** Company-wide commercial governance with property-level execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Manage relevant, transparent offers that allow a guest to upgrade accommodation or purchase eligible additional services before arrival or during a stay. The module coordinates offer creation, eligibility, presentation, guest response, approval, and execution while preserving Reservations & Front Office as the authority for inventory and confirmed bookings, Revenue & Rate Management as the authority for prices and commercial rules, and Finance as the authority for financial records.

## 2. Operating model

- Head Office may define portfolio-wide offer governance, approved campaign frameworks, reporting, and control policies.
- Properties may configure eligible room categories, local service offers, availability windows, and approved operational procedures.
- Offers may be initiated by approved campaigns, staff recommendations, guest self-service requests, or defined reservation/stay events.
- Support pre-arrival, check-in, and in-stay offer contexts where the underlying service is operationally available.
- The module supports the company's own properties only; it is not a public marketplace or third-party advertising platform.
- No offer is considered confirmed until the authoritative source modules accept and confirm the relevant reservation, capacity, and commercial changes.

## 3. Offer catalogue and types

Support configurable offer types such as:

- Room-category upgrade.
- View, floor, location, or room-feature upgrade where these are represented in approved room inventory attributes.
- Larger room or accommodation category.
- Extended stay or late checkout request, subject to Reservations and Housekeeping policies.
- Meal-plan or dining add-ons.
- Recreation, spa, wellness, or facility packages.
- Transportation or airport-transfer add-ons.
- Event, meeting, or other property services.
- Bundled packages composed of services owned by their respective modules.

Each offer should define its description, target property, eligible guest/stay segment, offer window, channel, terms, capacity constraints, exclusions, required approvals, and authoritative fulfilment owner. The catalogue must not duplicate the service or inventory records owned by other modules.

## 4. Eligibility and offer targeting

- Evaluate eligibility using approved reservation and stay data, property, dates, accommodation category, occupancy, rate plan restrictions, guest preferences where legitimately available, and configured campaign rules.
- Use Revenue & Rate Management for commercial eligibility, rates, restrictions, and promotion stacking.
- Use Reservations & Front Office for current and prospective room availability and assignment constraints.
- Use the relevant service module for capacity and operational availability of add-ons.
- Support manually selected eligible audiences and rule-based segments.
- Keep targeting criteria explainable to authorized staff.
- Do not infer sensitive personal traits or use protected/sensitive data to target guests.
- Do not expose one guest's booking or profile information to another guest.
- A candidate match is not a reservation, inventory hold, or confirmed offer.

## 5. Pricing, value presentation, and terms

- Retrieve authoritative prices and applicable commercial rules from Revenue & Rate Management and relevant service owners.
- Clearly show the original arrangement, proposed upgrade/add-on, price difference, currency, charging basis, applicable dates, taxes/fees where confirmed, and material terms before the guest accepts.
- Distinguish one-time charges, per-night charges, per-person charges, and package prices.
- Display whether an offer is complimentary, discounted, or chargeable, based on an authorized price record.
- Support effective-dated price and offer versions.
- Do not calculate or invent taxes, fees, exchange rates, or legal disclosures outside approved rules.
- Do not silently change a confirmed reservation's price or terms.
- Preserve the exact offer and price version presented to the guest and accepted by them.

## 6. Complimentary upgrades, discounts, and approvals

- Support complimentary upgrades and discounted offers only when authorized by configured company policy.
- Record the reason, authorizing role, scope, effective period, and any applicable approval.
- Apply the configurable approval workflow for price overrides, waivers, complimentary benefits, or offers outside normal policy.
- Separate offer creation, commercial approval, guest acceptance, reservation modification, and financial posting.
- Self-approval is prohibited by default where the approval framework requires separation of duties.
- No monetary approval thresholds or universal staff entitlements are invented by this decision.
- A complimentary offer must not be treated as a cash payment, refund, or ledger entry.

## 7. Offer presentation and guest response

- Present approved offers through authorized staff interfaces and the existing Guest Portal or other approved browser-based guest touchpoints.
- Support offer states such as draft, pending approval, scheduled, available, presented, viewed where reliably measured, accepted, declined, expired, withdrawn, pending fulfilment, fulfilled, and failed.
- Record who presented the offer, when, through which approved channel, and which terms/version were shown.
- Capture explicit guest acceptance for chargeable changes and any additional acknowledgement required by policy.
- Allow the guest to decline without affecting the existing confirmed reservation or service entitlement.
- Do not interpret a view, click, silence, or expired offer as acceptance.
- Do not send communications through unapproved providers or channels.
- Respect guest communication preferences and consent requirements.

## 8. Inventory and capacity protection

- Room upgrades must use a concurrency-safe availability check and confirmation through Reservations & Front Office.
- Do not oversell, double-assign, or reserve an upgrade merely because an offer was generated or accepted in the user interface.
- Where temporary holds are supported by Reservations, use their authoritative hold lifecycle and expiry rules.
- If availability changes before confirmation, withdraw or revise the offer and explain that the requested option can no longer be confirmed.
- Non-room add-ons must check capacity and eligibility through their source module, such as F&B, Guest Facilities & Recreation, Events, or Transportation.
- Do not create duplicate capacity counters or independent room inventory in this module.

## 9. Acceptance and fulfilment workflow

For a room upgrade:

1. Generate an eligible offer from current reservation and rate data.
2. Present the exact room category, price difference, terms, and validity period.
3. Capture the guest's explicit response.
4. Obtain required commercial and operational approvals.
5. Revalidate availability and restrictions through Reservations & Front Office.
6. Submit the authorized reservation modification.
7. Record the authoritative confirmation or failure response.
8. Coordinate room readiness with Housekeeping and inspection where required.
9. Coordinate room assignment and access credential updates through their owning modules.
10. Link any resulting charges to the appropriate folio and Finance workflow.

For non-room add-ons, submit the accepted offer to the owning service module and record its confirmation, capacity allocation, fulfilment status, and financial reference as applicable.

An accepted offer is not necessarily a fulfilled service. Track acceptance and fulfilment as separate states.

## 10. Cancellations, changes, and failures

- Apply the cancellation, amendment, refund, and no-show terms owned by the relevant service and commercial modules.
- Preserve the accepted offer and its original terms when later changes occur.
- Support partial fulfilment for bundles where individual services have independent fulfilment states.
- If a room upgrade cannot be fulfilled after acceptance, route the case to authorized staff for an alternative, cancellation, or service recovery decision.
- Do not automatically substitute a different room, charge a different price, or promise compensation.
- Failed or uncertain reservation, payment, or capacity operations must be reconciled with their source systems before retrying conflicting actions.
- Use idempotent requests and traceable source references to prevent duplicate upgrades or charges.

## 11. Bundles and package coordination

- Allow a commercial offer to group several independently owned services into a single guest-facing proposal.
- Each component retains its own price authority, capacity, fulfilment workflow, cancellation conditions, and operational owner.
- Revenue & Rate Management governs package commercial construction and price rules.
- Reservations & Front Office owns accommodation booking and inventory.
- F&B, Recreation, Events, Transportation, and other service modules own operational fulfilment.
- Finance owns accounting treatment and financial posting.
- Clearly identify included, optional, chargeable, and complimentary components.
- A bundle must not be marked fully fulfilled while required components remain unresolved.

## 12. Sales performance and reporting

Provide reports such as:

- Offers created, approved, presented, accepted, declined, expired, and withdrawn.
- Acceptance and conversion rates by property, offer type, channel, and period.
- Incremental booked value and realized/earned revenue, with clear definitions.
- Room upgrade take-up by original and upgraded accommodation category.
- Complimentary versus paid upgrades.
- Offer fulfilment, cancellation, failure, and guest complaint rates.
- Performance by campaign, staff team, and eligible segment where access is authorized.
- Capacity-related lost offers and reasons.
- Bundle performance by component and source service.

Distinguish proposed value, accepted value, confirmed booking value, fulfilled service value, invoiced/posted revenue, and cash collected. Do not report accepted offers as earned or collected revenue. Official KPI definitions and executive reporting remain governed by Business Intelligence & Executive Reporting.

## 13. Privacy, security, and audit

- Enforce server-side authorization by company, property, role, department, reservation/stay, campaign, and offer scope.
- Limit guest profile and stay data to the minimum required for eligibility and fulfilment.
- Record offer creation, edits, approval, version presented, guest response, price snapshot, source confirmation, cancellation, and fulfilment.
- Preserve immutable or attributable history for accepted terms and financial references.
- Protect guest-facing offer links and sessions against unauthorized access, replay, and enumeration.
- Apply communication consent, suppression, retention, and privacy rules.
- Do not use sensitive guest attributes for discriminatory or inappropriate targeting.
- Follow Information Security & Privacy Management and Legal Affairs policies for data handling and audit.

## 14. Integrations and source-of-truth boundaries

- **Reservations & Front Office:** reservation, stay, room inventory, availability, room assignment, and confirmed booking changes.
- **Revenue & Rate Management:** room rates, packages, restrictions, discounts, eligibility, and commercial terms.
- **Finance & Accounting:** folio posting, invoices, payment records, refunds, tax treatment, and recognized financial reporting.
- **Guest Portal & Digital Concierge:** approved browser-based offer presentation and guest response.
- **CRM / Guest Relations:** guest identity, preferences, consent, communication history, and service recovery.
- **Housekeeping:** destination-room preparation and readiness.
- **Guest Room Inspection & Quality Assurance:** inspection and verification where required.
- **Guest Room Key & Access Management:** access credential updates after a confirmed room change.
- **F&B Management:** dining and meal-plan add-on fulfilment.
- **Guest Facilities & Recreation:** facility, spa, wellness, and activity capacity and fulfilment.
- **Events & Conference Management:** event and meeting add-ons.
- **Transportation & Fleet:** transfer and transport service fulfilment.
- **Loyalty & Guest Rewards:** approved loyalty benefits or redemption references; points accounting remains with the loyalty ledger and Finance policy.
- **Sales & Marketing:** campaign governance, audience strategy, and attribution.
- **Approvals:** configured authorization and separation-of-duties framework.
- **Integrations & API Management:** approved interfaces, idempotency, retries, and reconciliation.
- **Business Intelligence:** official KPI definitions and executive reporting.

## 15. Explicit exclusions

This module does not:

- Own room inventory, availability, reservations, room assignments, or rate plans.
- Independently set authoritative prices, taxes, fees, discounts, or accounting treatment.
- Guarantee an upgrade or service before source-module confirmation.
- Capture payments, issue refunds, or post directly to the general ledger.
- Automatically change a confirmed reservation without required guest acceptance and authorization.
- Treat a viewed or expired offer as acceptance.
- Automatically publish offers through unapproved third-party channels.
- Use sensitive personal data for targeting.
- Replace the operational systems for F&B, recreation, events, transport, or other add-on services.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, vendor selection, or production data access.

## 16. Open decisions for later discovery

- Which room-upgrade categories and ancillary offers are included in the pilot?
- Which offer channels are approved, and which require explicit guest consent?
- Which roles may create, approve, present, or withdraw offers?
- What approval rules apply to complimentary upgrades, discounts, and exceptions?
- How long should offers remain valid, and when may temporary inventory holds be used?
- Which guest segments and eligibility rules are permitted?
- How should package components, partial fulfilment, and cancellation be presented?
- Which payment/deposit steps, if any, are supported by approved providers?
- What commercial and tax disclosures must be shown in each operating jurisdiction?
- Which KPIs and attribution methodology should BI standardize after pilot observation?

## 17. Approval boundary

This decision approves the product scope and intended behavior of Guest Room Upgrade & Upselling Management only. It does not approve implementation, schema design, migrations, production integrations, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
