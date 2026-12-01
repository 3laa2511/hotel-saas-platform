# 0056 — Loyalty & Guest Rewards Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a company-wide guest loyalty and rewards capability that encourages repeat stays and engagement across the managed property portfolio.

The module governs membership, tiers, eligibility, points, benefits, reward catalogues, redemption, expiry, adjustments, and programme performance. It complements Guest Relations & CRM, Reservations, Revenue & Rate Management, F&B, Guest Facilities, Events, and Finance without replacing their authoritative records.

## 2. Programme structure

- Support one company-wide programme with configurable property participation.
- Allow programme rules, membership tiers, earning policies, reward catalogues, and campaigns to be configured centrally.
- Permit property-specific benefits or exclusions where approved by programme governance.
- Support effective dates and versioned programme rules.
- Keep programme participation, suspension, closure, and reactivation auditable.
- Do not assume the programme name, currency, launch date, participating properties, or commercial terms.

## 3. Membership and guest identity

- Link membership to the authoritative guest profile in Guest Relations & CRM.
- Support membership enrolment through authorized staff and approved browser-based guest journeys.
- Allow a guest to have one programme identity across participating properties, subject to identity verification and duplicate-resolution rules.
- Support membership identifiers and secure lookup without exposing unnecessary personal data.
- Distinguish the member, the person staying, the booking contact, and the payer.
- Support family or company-sponsored arrangements only if separately defined and approved.
- Preserve membership history, status changes, consent/preferences, and merge/correction audit.
- Do not create duplicate guest master records or assume that every reservation guest is automatically enrolled.

## 4. Membership tiers and qualification

- Support configurable tiers such as entry, mid-level, premium, and elite without hard-coding tier names or a fixed number of levels.
- Define qualification and retention criteria using approved measures such as eligible stays, room nights, or qualifying spend.
- Configure evaluation windows, thresholds, exclusions, upgrade timing, downgrade rules, and grace periods.
- Define which qualifying activities count and how cancellations, refunds, complimentary stays, corporate-paid stays, and group bookings are treated.
- Support effective-dated tier changes with a reason and rule-version reference.
- Allow authorized manual tier adjustments only through an approval workflow with justification and audit.
- Tier status must not silently alter a confirmed reservation's price or terms.

## 5. Points earning rules

- Provide configurable earning rules by eligible transaction/activity, property, accommodation category, rate plan, channel, member tier, and campaign where appropriate.
- Potential qualifying activities may include completed eligible stays, eligible F&B purchases, recreation/facility services, events, or approved promotions.
- Calculate points only from validated source transactions and approved earning rules.
- Define the earning basis explicitly, such as eligible room revenue or eligible net spend; taxes, fees, tips, discounts, complimentary items, and excluded charges must not be assumed eligible.
- Support delayed earning until checkout, payment, reconciliation, or another approved qualifying event.
- Handle partial payments, split folios, refunds, cancellations, chargebacks, and corrections through linked reversal or adjustment entries.
- Prevent duplicate points through source references and idempotent processing.
- Store the rule version and source transaction reference used for every earning entry.
- Do not award points merely because a reservation was created or a quotation was issued.

## 6. Points ledger and balance

- Maintain an append-only points ledger recording earning, redemption, expiry, reversal, adjustment, transfer (only if later approved), and correction events.
- Derive available and pending balances from ledger entries rather than directly overwriting a balance.
- Record member, event type, points quantity, effective/expiry date, source reference, rule version, actor, and reason.
- Distinguish pending, available, reserved for redemption, redeemed, expired, reversed, and otherwise restricted points.
- Prevent negative balances unless a separately approved policy explicitly allows a controlled debt/recovery state.
- Corrections must be traceable and must not erase historical ledger entries.
- Reconcile ledger events against their originating business transactions and surface exceptions for review.

## 7. Points expiry and programme validity

- Support configurable expiry policies, including fixed validity from earning date or programme-defined expiry dates.
- Display expiry dates and expiring balances to authorized staff and, where enabled, members.
- Apply expiry as an explicit ledger event with policy version and traceability.
- Support approved grace periods or reinstatement workflows without deleting expiry history.
- Define treatment of points when membership is suspended, closed, merged, or deceased according to approved policy and applicable law.
- Do not invent a default expiry period.

## 8. Rewards catalogue and benefits

- Maintain a configurable catalogue of rewards and member benefits, potentially including:
  - Room upgrades subject to availability and authorization.
  - Late checkout or early check-in subject to operational availability.
  - Eligible complimentary services or F&B benefits.
  - Recreation, spa, or facility access.
  - Vouchers, discounts, packages, or approved experiences.
  - Partner-provided rewards if separately contracted and approved.
- Each reward must define eligibility, participating properties, applicable dates, inventory/capacity constraints, point cost if applicable, restrictions, expiry, and redemption conditions.
- Benefits that affect room inventory, prices, taxes, or operational capacity must be validated by the owning module.
- Do not promise a benefit that cannot be fulfilled by the relevant property or service.
- Catalogue availability must be distinct from a member's eligibility and from a confirmed redemption.

## 9. Redemption and fulfilment

- Support reward discovery, eligibility checks, redemption requests, approval where required, reservation/fulfilment, and completion.
- Reserve points while a redemption is pending only under a defined reservation/expiry policy.
- Confirm point deduction only at the approved redemption commitment or fulfilment stage.
- Release reserved points when a request expires, is rejected, or is cancelled under policy.
- Link room upgrades and stay-related benefits to Reservations and Front Office.
- Link F&B and recreation benefits to their source orders or service bookings.
- Prevent duplicate fulfilment and duplicate point deductions through idempotency and unique source references.
- Record fulfilment status, property, responsible team, date, and evidence/reference where appropriate.
- Handle failed fulfilment, partial fulfilment, cancellation, and reversal through auditable compensating events.

## 10. Promotions and loyalty campaigns

- Support time-limited earning bonuses, tier accelerators, targeted benefits, and seasonal campaigns.
- Define audience eligibility using permitted CRM segments and programme attributes.
- Version campaign rules, budgets or caps where relevant, effective dates, exclusions, and approval status.
- Coordinate campaign messaging through Sales & Marketing and approved communications channels.
- Avoid duplicate or conflicting promotions unless an explicit stacking policy allows them.
- Do not assume email, SMS, WhatsApp, advertising, or push-notification providers.
- Campaigns must not silently alter Revenue rate plans or confirmed reservation terms.

## 11. Guest-facing membership experience

- Provide an optional browser-based member experience within the same Web Application or approved Guest Portal.
- Display membership identifier, tier, points summary, pending/available/expiring points, eligible benefits, and redemption history.
- Provide clear explanations of earning, expiry, redemption, and exclusions.
- Support Arabic and English, RTL/LTR, and responsive mobile-browser layouts.
- Require secure authentication or verified access before exposing member-specific data.
- Do not build a separate native iOS or Android application.
- Any public enrolment or self-service account feature requires a separate identity, consent, and abuse-prevention design.

## 12. Fraud prevention and programme controls

- Detect duplicate earning requests, repeated redemption attempts, suspicious adjustments, unusual activity, and source transaction reversals.
- Apply configurable limits and approval requirements to manual adjustments, redemptions, and exceptional benefits.
- Separate the person requesting, approving, and executing sensitive adjustments where appropriate.
- Provide member dispute and correction workflows.
- Keep investigation notes and fraud indicators restricted to authorized roles.
- Do not automatically accuse, suspend, or penalize a member based solely on an automated risk signal.
- Preserve audit evidence for programme disputes and financial reconciliation.

## 13. Finance, liability, and accounting boundaries

- Points are programme units, not cash, deposits, stored value, or legal tender by default.
- The points ledger is an operational loyalty ledger and is not the company's general ledger.
- Finance & Accounting must determine whether and how points, discounts, complimentary services, partner reimbursements, or unredeemed rewards create accounting liabilities, revenue adjustments, or disclosures.
- If an accounting obligation is approved, post it through Finance's controlled integration with source references and reconciliation.
- Redemption must not directly write journal entries or change invoice/payment status.
- Reward cost, discount impact, breakage, and liability reporting must use Finance-approved methodology.
- No accounting treatment, tax treatment, currency valuation, or statutory programme obligation is assumed by this decision.

## 14. Reporting and analytics

Provide permission-aware reporting such as:
- Enrolled members and active membership by property and tier.
- New enrolments, repeat-stay rates, retention, and member activity.
- Points earned, pending, available, redeemed, expired, reversed, and adjusted.
- Outstanding points by ageing and expiry period.
- Reward catalogue usage, redemption conversion, and fulfilment rates.
- Campaign participation and incremental booking/guest activity where measurable.
- Member booking frequency, eligible spend, and revenue contribution using approved definitions.
- Redemption failures, disputes, unusual activity, and reconciliation exceptions.
- Programme cost and financial liability only under Finance-approved methodology.

BI & Executive Reporting owns official KPI definitions and executive scorecards. Booked, stayed/earned, invoiced, and collected values must remain distinct.

## 15. Privacy, security, and governance

- Enforce server-side access by company, property, role, and programme responsibility.
- Restrict member profile, transaction, dispute, and fraud-related information to authorized users.
- Define transparent programme terms, privacy notices, consent/preference handling, and member communications.
- Apply data minimization, retention, correction, deletion, and legal-hold controls.
- Protect membership identifiers and prevent enumeration or unauthorized balance lookup.
- Audit enrolment, tier changes, rule changes, earning, redemption, manual adjustments, exports, and administrative access.
- Obtain legal, tax, and privacy review for the operating jurisdiction and programme terms before launch.
- Do not use sensitive personal attributes to determine eligibility unless explicitly lawful, necessary, and separately approved.

## 16. Integrations and ownership boundaries

- Guest Relations & CRM: guest identity, contact preferences, service history, and approved segmentation.
- Guest Portal: optional member-facing browser experience.
- Reservations & Front Office: stays, room upgrades, booking references, and stay fulfilment.
- Revenue & Rate Management: rates, discounts, packages, and price governance.
- F&B Management: eligible outlet transactions and reward fulfilment.
- Guest Facilities & Recreation: eligible services, bookings, and fulfilment.
- Events & Conference Management: approved event-related benefits where applicable.
- Sales & Marketing: campaigns, audience coordination, and communications governance.
- Finance & Accounting: approved accounting treatment, reconciliation, and financial reporting.
- BI & Executive Reporting: official programme KPIs and consolidated analysis.
- Integrations & API Management: future partner reward exchanges or external loyalty connections only after separate approval.

The loyalty module owns programme rules and points/reward records, not guest master data, reservations, operational orders, payment records, or the general ledger.

## 17. Application experience

- All administration and member-facing capabilities are browser-based within the same responsive Web Application.
- Support Arabic and English, RTL/LTR, accessible interfaces, and clear points/benefit explanations.
- Provide central programme administration and scoped property-level fulfilment views.
- No separate native mobile application or app-store distribution is included.

## 18. Explicit exclusions

- No points treated as cash or a payment instrument by default.
- No assumed points-to-currency exchange rate or accounting liability policy.
- No automatic room upgrade or service fulfilment without source-module validation.
- No transfer, sale, gifting, pooling, or inheritance of points unless separately approved.
- No external loyalty network, airline programme, card issuer, or reward partner integration selected or authorized.
- No automatic marketing messages or external communications provider.
- No separate native mobile application.
- No implementation, schema changes, migrations, production data access, financial postings, or external data sharing authorized by this decision.

## 19. Open questions for later design

1. What is the programme name, launch scope, and participating property list?
2. Is membership individual only, or should family/corporate arrangements be supported?
3. What are the tier names, number of tiers, qualification metrics, and review windows?
4. Which transactions and revenue components qualify for earning points?
5. At what stage do points become pending and then available?
6. What earning formula, rounding method, caps, and exclusions apply?
7. What is the expiry policy and any grace/reinstatement process?
8. Which rewards and benefits should be available at launch?
9. How are reward inventory, blackout dates, and fulfilment capacity controlled?
10. Which redemptions require approval and what are the limits?
11. Can points be shared or transferred, and under what safeguards?
12. How should refunds, cancellations, chargebacks, and split folios reverse points?
13. What are the member identity verification and duplicate-merge rules?
14. What programme terms, privacy notices, tax and accounting treatment apply?
15. Which campaigns and communication channels are approved?
16. What reporting, fraud review, dispute, and customer-support processes are required?

## 20. Approval boundary

This decision approves the Loyalty & Guest Rewards Management capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, programme launch, external partner integrations, member-facing enrolment, financial postings, or external communications. Those require separate technical, legal, privacy, security, accounting, commercial, and operational review and explicit approval.
