# 0083 — Guest Gift Cards, Vouchers & Certificates Management

- **Status:** Approved product decision
- **Decision area:** Gift cards, promotional and service vouchers, and experience certificates
- **Scope:** Company-wide issuance and redemption governance with property-level fulfilment
- **Product surface:** Existing responsive Guest Portal and Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the company creates, issues, sells where authorized, distributes, activates, redeems, partially redeems, expires, cancels, and reports gift cards, vouchers, and certificates across its properties.

The module must distinguish three different instruments:

- **Gift cards:** instruments that may represent a purchased or otherwise authorized monetary value, subject to approved legal and financial treatment.
- **Vouchers:** instruments granting a defined discount, benefit, entitlement, or service under explicit conditions. A voucher is not automatically stored value.
- **Certificates:** evidence of entitlement to a defined stay, experience, package, or service, with conditions such as eligible property, dates, capacity, and guest category.

These instruments must not be treated as interchangeable. Each instrument type has its own lifecycle, liability, redemption, expiry, refund, and accounting rules.

## 2. Product and Organizational Model

- The programme serves the operating company's own portfolio and approved brands/properties.
- Head Office governs instrument types, templates, eligibility, terms, financial controls, campaign rules, and portfolio reporting.
- Properties fulfil eligible stays, services, experiences, or benefits within their delegated authority.
- Instruments may be company-wide, brand-specific, property-specific, outlet-specific, or restricted to an approved service catalogue.
- The platform supports hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses.
- The system is not a public multi-merchant gift-card marketplace.
- All guest-facing purchase, issue, delivery, storage, and redemption journeys remain in the existing responsive Web Application and Guest Portal.
- Participation in optional promotional voucher campaigns must not be required to make an ordinary reservation.

## 3. Instrument Catalogue and Classification

Maintain a centrally governed catalogue of instrument types and templates.

### 3.1 Gift card categories

Potential categories include:
- Fixed-value gift card.
- Variable-value gift card, if legally and financially approved.
- Property- or brand-restricted gift card.
- Experience-specific gift card.
- Purchased gift card.
- Company-issued complimentary gift card.
- Promotional gift card, if the financial and legal classification permits.

### 3.2 Voucher categories

Potential categories include:
- Percentage discount.
- Fixed-amount discount.
- Complimentary service.
- Room or accommodation benefit.
- Food and beverage entitlement.
- Recreation, spa, or other facility entitlement.
- Package inclusion.
- Upgrade or add-on benefit.
- Recovery or goodwill voucher issued through an authorized service-recovery workflow.

### 3.3 Certificate categories

Potential categories include:
- One-night stay certificate.
- Multi-night stay certificate.
- Defined accommodation category certificate.
- Dining or meal certificate.
- Recreation or wellness experience certificate.
- Event or experience certificate.
- Package or bundled experience certificate.

Each category must define whether it represents monetary value, a discount, a specific entitlement, or a promise of fulfilment. No legal or accounting classification is assumed by this decision.

## 4. Issuance and Purchase Lifecycle

Support controlled issuance workflows appropriate to the instrument category:

- Draft instrument or batch.
- Review and approval.
- Authorized sale or issuance.
- Payment verification where a purchase is involved.
- Activation.
- Delivery to purchaser or recipient.
- Redemption and partial redemption where permitted.
- Expiry, cancellation, suspension, or closure.
- Refund, reversal, or replacement only under approved policy.

Separate the purchaser, recipient, named beneficiary, current holder, and person presenting the instrument. These may be different people.

For paid gift cards:
- The purchase order/request, payment status, activation status, and instrument balance/status are distinct.
- Do not activate a paid instrument solely because the browser reports successful payment.
- Finance/payment services must provide authoritative confirmation according to the approved payment workflow.
- Failed, pending, reversed, refunded, or disputed payments must be handled without creating spendable value prematurely.

For complimentary or promotional issuance:
- Record the issuing authority, purpose, campaign or service-recovery reference, value/entitlement, expiry, and approval evidence.
- Apply the configured approval matrix and budget controls.
- Do not use complimentary issuance to bypass financial approvals.

## 5. Instrument Identity, Codes, and Security

- Assign each instrument a unique, sufficiently unpredictable identifier or redemption code.
- Do not encode guest personal data, reservation references, or sensitive information in a public code.
- Store protected code representations where technically appropriate; do not expose raw codes in logs or ordinary reports.
- Provide secure delivery and reveal controls for digital instruments.
- Support revocation, suspension, replacement, and fraud investigation.
- Prevent guessing, enumeration, brute force, and automated redemption attempts through rate limits and monitoring.
- A code alone must not grant access to a guest profile, reservation, folio, or private document.
- Optional PIN or recipient verification may be evaluated later based on risk and usability.
- No physical card printer, QR/barcode vendor, or payment provider is selected here.

## 6. Recipient and Ownership Model

- Purchaser, recipient, beneficiary, holder, and redeemer must be represented as distinct roles where relevant.
- A gift card may be transferable only if its approved terms and applicable law permit transfer.
- A voucher or certificate may be personal, transferable, or bearer-based only according to its configured rules.
- Do not infer ownership from possession of a code if the instrument requires identity or recipient verification.
- Guest Identity and Profiles (0079) remains the source of truth for guest identity.
- Guest Accounts (0080) governs account authentication and access.
- An instrument may exist without a linked guest profile when anonymous or gift issuance is explicitly allowed.
- Linking an instrument to a guest profile must not automatically grant access to unrelated reservations or financial records.
- Account closure does not automatically cancel an instrument or transfer its ownership.

## 7. Value, Entitlement, and Conditions

Every instrument must define its commercial meaning and constraints.

For value-bearing instruments, configurable attributes may include:
- Currency.
- Face value.
- Current available value.
- Reserved or pending redemption amount, if used.
- Minimum/maximum purchase value.
- Permitted increments.
- Eligible property or brand.
- Eligible products/services.
- Effective and expiry dates.
- Partial redemption permission.
- Reload/top-up permission, if legally and operationally approved.
- Transferability.
- Refundability and cancellation conditions.

For vouchers and certificates, configurable attributes may include:
- Specific service or benefit.
- Eligible accommodation category, outlet, facility, or experience.
- Quantity or number of uses.
- Valid dates, blackout dates, and booking windows.
- Capacity and availability requirements.
- Advance reservation requirements.
- Guest count or occupancy conditions.
- Upgrade, add-on, and package restrictions.
- Combinability with rates, discounts, loyalty benefits, or other vouchers.
- Substitution and fulfilment rules.
- Taxes, service charges, gratuities, and excluded items as approved.

Do not assume that the face value of a certificate equals its accounting value or that a discount voucher creates a cash balance.

## 8. Redemption and Reservation Integration

Redemption must be an explicit, authorized business transaction.

- Support redemption through approved staff workflows and guest-facing booking/checkout journeys where appropriate.
- Validate instrument state, validity dates, scope, remaining value or uses, eligibility, and any required recipient verification.
- Reservations remains authoritative for accommodation availability, booking holds, confirmation, stay status, and folios.
- Revenue & Rate Management owns rates, discounts, packages, and pricing rules.
- F&B, Guest Facilities & Recreation, Events, Transportation, and other service modules own their fulfilment and capacity.
- Finance owns payment capture, accounting, refunds, and reconciliation.
- A voucher or certificate must not directly create or confirm a reservation unless the Reservations workflow accepts and confirms the relevant booking.
- A redemption request must not be treated as completed until the owning service confirms the entitlement has been applied or fulfilled.
- Do not silently apply a voucher to an ineligible service or property.
- Provide clear feedback if an instrument is expired, suspended, already used, out of scope, or unavailable for the selected dates.

## 9. Partial Redemption and Remaining Value

Where the instrument type and approved terms permit partial redemption:
- Track original value, redeemed value, remaining value, pending reservations, reversals, and adjustments separately.
- Use an immutable or auditable transaction ledger rather than directly overwriting a balance.
- Prevent concurrent redemption from spending the same remaining value twice.
- Reserve value atomically when required by the booking/payment workflow.
- Release a reservation hold or redemption reservation only through an authorized expiry/cancellation workflow.
- Support multiple redemptions until the permitted value or use count is exhausted.
- Define whether unused value remains valid until expiry, is forfeited, or is treated differently under applicable law.
- Never assume partial redemption is allowed for every certificate or voucher.

For non-monetary certificates, track remaining uses, nights, guests, sessions, or service units according to the entitlement definition rather than inventing a monetary balance.

## 10. Cancellation, Expiry, Refunds, and Reversals

- Define lifecycle states independently from payment states and reservation states.
- Support expiry according to approved terms and applicable law.
- Expiry must not erase historical issuance or redemption evidence.
- Cancellation before use, partial use, and after use may have different outcomes.
- Refunds for purchased gift cards must follow Finance and Legal policy; no automatic refund assumption is made.
- A refunded purchase must trigger a controlled review of any unused or already redeemed value.
- If a booking or service is cancelled after an instrument was redeemed, determine whether the redemption is restored, forfeited, or adjusted under the approved cancellation policy.
- Reversal and correction must reference the original transaction and preserve the audit trail.
- Do not automatically create a cash refund when a voucher or certificate is cancelled.
- Do not silently restore value after a chargeback, fraud case, or disputed transaction.
- Replacement instruments must link to the original and prevent duplicate value or duplicate entitlement.

## 11. Financial, Accounting, and Tax Boundaries

Finance & Accounting (0023) is authoritative for:
- Cash/bank receipt and payment settlement.
- Gift-card liability and revenue recognition treatment.
- Voucher discount and promotional cost treatment.
- Certificate and package accounting treatment.
- Refunds, credits, chargebacks, and reconciliations.
- Tax, invoicing, and statutory reporting.
- Period-end balances and adjustments.

This module records instrument issuance, value/entitlement movements, redemption references, and operational status. It does not post directly to the general ledger.

Important distinctions:
- A gift-card sale may create a financial liability rather than immediate earned revenue, depending on approved accounting policy and law.
- A discount voucher may reduce the selling price rather than represent a liability.
- A complimentary service certificate may create an operational obligation or promotional cost rather than stored value.
- A service delivered in exchange for an instrument must be recognized by the owning operational and financial workflows.
- Breakage, expiry, unredeemed balances, refunds, and unclaimed value require explicit accounting and legal review.

No accounting framework, tax jurisdiction, treatment of unredeemed balances, or legal classification is selected by this decision.

## 12. Pricing, Promotions, and Stacking Rules

- Revenue & Rate Management (0024) owns prices, rate plans, promotions, and commercial discount rules.
- Instrument Management owns the issued entitlement and its eligibility conditions.
- Define whether an instrument can be combined with a rate promotion, corporate rate, package, loyalty benefit, or another instrument.
- Prevent accidental double discounting or applying a benefit twice.
- Display applicable exclusions and final price impact before guest confirmation.
- Changes to a campaign or template must not retroactively rewrite already-issued instruments unless an approved correction or legal requirement applies.
- Preserve the terms version applicable at issuance.
- Any repricing or substitution must follow approved guest acceptance and authorization workflows.

## 13. Gift Purchase and Delivery Experience

Where online purchase is approved:
- Display instrument type, value or entitlement, eligible properties/services, terms, validity, and exclusions.
- Allow purchaser details and recipient details to be handled separately.
- Support optional gift message content with safe length and content controls.
- Provide a clear purchase summary and applicable tax/fee disclosure.
- Activate only after authoritative payment confirmation.
- Deliver securely through approved channels.
- Provide a receipt or purchase reference through Finance-authorized workflows.
- Avoid revealing recipient details to unauthorized purchasers or other guests.
- Do not assume email, SMS, WhatsApp, or any particular delivery provider.

## 14. Guest Portal Experience

Within the existing Guest Portal, authorized guests may:
- View instruments linked to their account or securely claimed by them.
- View value or remaining entitlement, terms, eligible properties/services, and expiry.
- View redemption history at an appropriate level of detail.
- Present a secure code or digital instrument for redemption.
- Transfer or gift an instrument only if its rules allow.
- Report a lost or compromised code.
- Request help with an instrument or dispute a redemption.
- View replacement or cancellation status.

The portal must not reveal another person's identity, booking, payment details, or private information merely because an instrument was purchased for them.

## 15. Staff Operations and Controls

Provide authorized staff with:
- Instrument lookup using approved secure identifiers.
- Eligibility and status validation.
- Redemption initiation and confirmation through the owning service.
- Suspension or cancellation request workflows.
- Replacement and lost-code support.
- Exception and dispute handling.
- Campaign/batch issue visibility.
- Reconciliation and audit reporting.

Controls:
- Separate instrument creation, approval, issuance, redemption, refund/adjustment, and reconciliation responsibilities as appropriate.
- Self-approval is prohibited by default.
- Manual issuance or adjustment requires a reason and authorized approval.
- Staff must not reveal raw codes or sensitive recipient information unnecessarily.
- All privileged actions must be scoped to company/property/department and recorded.
- A staff override must not bypass Finance, Reservations, Revenue, or service-owner controls.

## 16. Fraud and Abuse Prevention

Protect against:
- Code guessing and enumeration.
- Duplicate issuance.
- Duplicate or concurrent redemption.
- Stolen or shared codes.
- Refund and chargeback abuse.
- Self-purchase and redemption manipulation.
- Unauthorized staff issuance or adjustment.
- Repeated replacement requests.
- Voucher stacking abuse.
- Resale or transfer contrary to terms.
- Use across excluded properties or services.
- Forged screenshots or altered certificate images.

Use human review for ambiguous risk signals. Do not automatically accuse guests or confiscate value based on one signal. Maintain evidence, reason codes, dispute routes, and audit trails. Coordinate with Risk (0034), Security & Privacy (0045), Legal (0035), and Internal Audit (0046).

## 17. Reporting and Reconciliation

Potential reports include:
- Issued instruments by type, campaign, property, and period.
- Purchased versus complimentary issuance.
- Face value and outstanding value, where applicable.
- Redemption counts and value.
- Partial redemption and remaining entitlement.
- Expired, cancelled, suspended, refunded, and replaced instruments.
- Unredeemed balances and ageing.
- Redemption by property, outlet, service, and channel.
- Fraud flags, disputes, manual overrides, and exception rates.
- Reconciliation between instrument ledger and Finance records.

Distinguish operational instrument balances from accounting liabilities, booked revenue, earned revenue, collected cash, and forecast amounts. Finance owns official financial balances and treatment; BI (0043) owns official KPI definitions. No instrument report should present an operational estimate as a reconciled accounting figure.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079) and Guest Accounts (0080) for identity and authenticated access.
- Guest Portal (0053) for guest-facing instrument display and redemption.
- Website & Direct Booking Engine (0052) for optional purchase and booking application.
- Reservations & Front Office (0022) for reservation/folio application and stay fulfilment.
- Revenue & Rate Management (0024) for prices, promotions, packages, and eligibility.
- Loyalty & Guest Rewards (0056) for loyalty points or benefits where a campaign explicitly uses them.
- Finance & Accounting (0023) for payments, liabilities, refunds, tax, and ledger posting.
- F&B, Guest Facilities & Recreation, Events, Transportation, and other service modules for entitlement fulfilment.
- Guest Communication (0078) and Preferences/Consent (0081) for approved delivery and communications.
- Integrations (0041), Security & Privacy (0045), Risk (0034), and BI (0043) for provider, control, and reporting governance.

Instrument Management owns instrument definitions, issued instruments, entitlement/value movement evidence, and redemption orchestration. It does not own guest profiles, reservations, pricing, service fulfilment, payment settlement, or general-ledger accounting.

## 19. Explicit Exclusions

This decision does not authorize or establish:
- A public gift-card marketplace for unrelated businesses.
- A stored-value wallet or general-purpose payment account.
- Cash withdrawal or peer-to-peer transfer of gift-card value.
- Reloadable cards or transferable balances by default.
- Automatic cash refunds or guaranteed cash value for vouchers/certificates.
- A specific payment gateway, card processor, wallet, email/SMS, QR, or physical card vendor.
- Automatic reservation confirmation or service fulfilment outside the authoritative module.
- A new loyalty points ledger or general discount engine.
- A specific accounting or tax treatment.
- A separate native iOS or Android application.
- Database schema, migrations, application implementation, production payment processing, external provider configuration, production data access, or deployment.

## 20. Open Decisions for Later Discovery

1. Which instrument types are required for the pilot and which are future options.
2. Whether gift cards can be sold online, at reception, through corporate sales, or all approved channels.
3. Applicable legal classification and restrictions for prepaid value, gift cards, vouchers, and certificates.
4. Currency, denomination, value limits, and any top-up policy.
5. Transferability, named recipient, bearer use, and identity verification rules.
6. Expiry and unredeemed-balance treatment under applicable law.
7. Partial redemption, reservation holds, release, and concurrent redemption behavior.
8. Refund, cancellation, chargeback, and already-redeemed value policy.
9. Financial liability, revenue recognition, tax, invoicing, and breakage treatment.
10. Property, brand, service, blackout-date, and capacity restrictions.
11. Promotion stacking and loyalty interaction rules.
12. Complimentary issuance authority, budgets, and approval thresholds.
13. Delivery channels, physical cards, QR/barcodes, and provider requirements.
14. Lost/stolen instrument recovery, replacement, and dispute evidence.
15. Fraud review, redemption limits, and staff separation of duties.
16. Retention and privacy requirements for purchasers, recipients, and redemption history.

## 21. Approval Boundary

This is an approved product-scope decision only. It does not authorize the sale or launch of gift cards, stored-value products, vouchers, or certificates; financial or legal commitments; accounting or tax treatment; provider selection; payment processing; database schema design; migrations; application implementation; production data access; external integrations; or deployment. Those require separate legal, financial, tax, security, operational, and technical review where applicable, followed by explicit approval.
