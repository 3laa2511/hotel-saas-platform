# 0085 — Guest Corporate Benefits & Privileges Management

- **Status:** Approved product decision
- **Decision area:** Corporate guest benefits, negotiated privileges, and eligibility enforcement
- **Scope:** Company-wide governance with property-level delivery
- **Product surface:** Existing responsive Website, Guest Portal, and internal Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the company configures, validates, communicates, and fulfils benefits and privileges available to guests through an approved corporate, institutional, negotiated, or other authorized relationship.

Examples may include:
- Corporate accommodation rates and negotiated inclusions.
- Approved meal, parking, transport, or facility benefits.
- Priority handling or designated service arrangements.
- Complimentary amenities or welcome services.
- Flexible booking or cancellation conditions where contractually approved.
- Executive, VIP, or designated traveller privileges.
- Benefits tied to an employer, institution, travel programme, or approved partner relationship.

This module governs eligibility and delivery coordination for privileges. It does not own corporate contracts, negotiated prices, guest identity, reservations, service catalogues, or financial accounting.

## 2. Product and Organizational Model

- Benefits apply within the operating company's own portfolio and approved brands/properties.
- Head Office governs the benefit catalogue, eligibility policy, standard controls, and cross-property reporting.
- Properties deliver benefits within their approved operational capability and delegated authority.
- Benefits may be company-wide, brand-specific, property-specific, outlet-specific, or limited to an approved service.
- The system must support hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses.
- Corporate and institutional relationships may include employers, government or educational institutions, event organizers, travel management companies, and other approved account categories.
- No public marketplace or automatic privilege entitlement for unrelated third parties is assumed.

## 3. Benefit and Privilege Catalogue

Maintain a configurable catalogue of benefit definitions. Examples include:

### 3.1 Commercial benefits
- Negotiated corporate rates.
- Approved discount or package eligibility.
- Waived or reduced fees where contractually authorized.
- Defined meal or service inclusions.
- Approved billing or payment terms, subject to Finance and contract controls.

### 3.2 Operational privileges
- Priority check-in or designated arrival handling.
- Flexible arrival/departure consideration, subject to availability and policy.
- Room preference handling.
- Priority service queues where operationally supported.
- Dedicated contact or escalation route.
- Approved meeting or business facilities access.

### 3.3 Guest experience benefits
- Welcome amenities.
- Complimentary or included dining/service entitlements.
- Approved recreation or wellness access.
- Transportation or parking privileges.
- Room upgrade eligibility, subject to inventory and approval.
- Special arrangements for authorized executive or VIP guests.

Each benefit definition should specify:
- Unique ID, name, description, and version.
- Benefit category and owner.
- Eligible company/account categories.
- Eligible properties, brands, outlets, and service types.
- Eligibility conditions and required evidence.
- Effective dates and expiry.
- Quantity, frequency, or usage limits.
- Availability and capacity dependencies.
- Whether the benefit is complimentary, discounted, included, priority-based, or informational.
- Whether it requires advance booking or approval.
- Applicable contract or policy reference.
- Fulfilment owner and exception route.

No benefit, discount, priority guarantee, or complimentary entitlement is assumed by this decision.

## 4. Corporate Account and Contract Eligibility

- Corporate account records and relationship ownership remain governed by Sales & Marketing (0025), Partner Management (0051), and Group & Corporate Booking (0055), according to account type.
- Contract terms and authorized signatories remain governed by Legal Affairs & Contract Management (0035).
- Negotiated rates and pricing conditions remain owned by Revenue & Rate Management (0024).
- Finance owns credit terms, invoicing arrangements, payment conditions, and financial exposure.
- A guest must be linked to an eligible corporate account or programme through an approved verification method before restricted benefits are granted.
- A guest's claim of employment or affiliation is not sufficient proof by itself.
- Verification may use an approved corporate booking reference, authorized company contact, verified account domain, approved traveller list, or other policy-defined evidence.
- Do not assume email domain alone proves current employment, authority, or benefit eligibility.
- Eligibility must respect contract effective dates, expiry, property scope, traveller category, booking channel, and any contractual exclusions.
- Expired, suspended, disputed, or terminated contracts must not silently continue granting new benefits.
- Existing confirmed reservations must be handled according to their accepted terms and applicable contract rules; do not retroactively remove a confirmed entitlement without an authorized legal/commercial process.

## 5. Guest Identity and Beneficiary Roles

Distinguish:
- Corporate account owner.
- Corporate booker or travel coordinator.
- Employer or sponsoring organization.
- Named traveller.
- Reservation holder.
- Registered occupant.
- Accompanying guest.
- Authorized representative.
- Payer and invoice recipient.

Guest Identity & Profiles (0079) remains the source of truth for the person. Reservations owns party roles for each booking. Corporate affiliation must not merge guest profiles or grant access to another person's reservation.

A company may book for a guest or pay for a stay without becoming the guest or occupant. Corporate payer status does not automatically authorize access to private guest preferences, messages, or personal documents.

## 6. Eligibility Rules and Entitlement Evaluation

For each benefit, evaluate relevant conditions such as:
- Corporate account and contract status.
- Guest or traveller relationship to the account.
- Reservation source and booking channel.
- Property, brand, and service eligibility.
- Stay dates and benefit effective dates.
- Accommodation category or rate plan.
- Guest category, authorized role, or approved tier.
- Booking value, length of stay, or other contract criteria where applicable.
- Quantity, frequency, and remaining usage.
- Capacity, operating hours, and service availability.
- Prior use, cancellation, or revocation state.
- Required approvals or supporting evidence.

Eligibility evaluation must be explainable to authorized staff and should return a reason when a benefit is unavailable or denied. Avoid exposing sensitive contract details or internal risk signals to guests.

Do not grant a benefit solely because a guest name, email, phone number, or company name resembles an eligible record.

## 7. Benefit Lifecycle and Usage Tracking

Track benefit definition and each guest entitlement separately.

Potential entitlement states include:
- Not eligible.
- Eligible.
- Available.
- Requested.
- Pending verification.
- Pending approval.
- Reserved or allocated.
- Confirmed.
- Partially used.
- Fulfilled.
- Expired.
- Revoked.
- Cancelled.
- Disputed.

A benefit definition may be active while an individual guest entitlement is expired or revoked. These states must not be conflated.

- Record the source contract/policy, guest, reservation or stay reference, property, benefit version, and applicable period.
- Track quantity or use count where relevant.
- Prevent duplicate fulfilment.
- Preserve the reason and actor for manual changes.
- A benefit request is not a confirmed service booking until the owning module accepts it.
- A fulfilled benefit must not be silently reissued after cancellation or correction.

## 8. Reservation and Booking Integration

- Reservations & Front Office (0022) remains authoritative for reservations, room inventory, guest assignment, stay status, and folio.
- Group & Corporate Booking (0055) owns specialized group/corporate booking workflows and room blocks.
- Revenue & Rate Management (0024) owns negotiated rates, rate restrictions, and pricing.
- Corporate benefits may influence eligibility or provide an approved reference to commercial terms, but must not directly alter a confirmed reservation.
- Benefits requiring room upgrades, early check-in, late checkout, or room moves must be executed through the relevant Reservations and operational workflows.
- A corporate booking reference must be validated against its account and contract scope.
- A benefit attached to a booking must preserve the accepted policy/contract version and any required approval evidence.
- Do not infer a guest's corporate entitlement from the payer alone.

## 9. Service Fulfilment and Operational Ownership

Each benefit must route to its authoritative fulfilment owner.

Examples:
- Housekeeping and room readiness: Housekeeping (0019).
- Food, beverage, and dining inclusion: F&B (0018).
- Spa, recreation, and facilities: Guest Facilities & Recreation (0028).
- Transport and airport transfers: Transportation & Fleet (0030).
- Parking and valet: Parking & Valet (0060).
- Events and meeting spaces: Events & Conference Management (0031).
- Guest communication: Guest Communication (0078).
- Room upgrades and upselling: Guest Room Upgrade & Upselling (0075).
- Guest service coordination: Guest Portal and relevant operational service modules.

The benefits module records entitlement and fulfilment references, but it does not create duplicate restaurant orders, spa appointments, transport trips, housekeeping tasks, or event bookings.

## 10. Pricing, Discounts, and Financial Boundaries

- Revenue & Rate Management (0024) owns rates, discounts, packages, and commercial eligibility.
- Finance & Accounting (0023) owns payment, invoicing, receivables, credits, tax, revenue recognition, and accounting.
- Legal Affairs (0035) owns contract interpretation and approved contractual terms.
- A benefit may be complimentary, discounted, included in a negotiated rate, or charged separately; its financial meaning must be explicit.
- Do not treat a waived fee as a cash payment or a complimentary service as a monetary balance.
- Do not create a direct ledger entry from this module.
- Any financial adjustment, credit, refund, or invoice treatment must follow Finance workflows and approval rules.
- A benefit's retail value, if displayed, is not automatically its accounting value or recognized saving.
- Do not promise credit terms or payment deferral merely because a corporate account exists.
- Any package, voucher, loyalty, or referral stacking must follow the owning commercial rules and approved contract.

## 11. Corporate Guest Experience and Transparency

Within the existing Guest Portal and booking journey, authorized guests may:
- View benefits for which they are eligible.
- See the conditions, valid period, and applicable property/service.
- Request a benefit or select an eligible option.
- See whether a request is pending, approved, confirmed, fulfilled, or unavailable.
- Review relevant terms without seeing confidential corporate contract details.
- Contact the approved support route about a disputed or missing benefit.

The interface must not imply that a benefit is guaranteed where it depends on availability, staff approval, or operational conditions.

For shared or group reservations, each participant should see only the benefits and information authorized for their role.

## 12. Staff and Administrative Operations

Authorized staff should be able to:
- Search and verify corporate eligibility.
- View applicable benefit definitions and contract references.
- Confirm the scope and remaining entitlement.
- Route a request to the fulfilment department.
- Record fulfilment evidence or exception.
- Request an authorized exception or override.
- Review expired, disputed, or suspended entitlements.
- Produce property and portfolio reports.

Controls:
- Separate benefit creation, commercial approval, eligibility override, fulfilment, and financial adjustment where appropriate.
- Self-approval is prohibited by default.
- Manual override requires a reason, evidence, actor, timestamp, and approval where required.
- Staff must not expose confidential corporate rates or contract details beyond their role.
- Central oversight does not automatically grant unrestricted access to all guest or corporate account data.

## 13. Exceptions, Substitution, and Disputes

Handle scenarios such as:
- Contract expired after a booking was confirmed.
- Guest affiliation cannot be verified.
- Benefit unavailable at the selected property.
- Service capacity is exhausted.
- A benefit was mistakenly denied or applied twice.
- Guest and corporate booker disagree about eligibility.
- Contract amendment changes future benefit conditions.
- Property cannot fulfil a confirmed operational inclusion.

For each exception:
- Preserve the original entitlement and source evidence.
- Identify the responsible owner.
- Apply the relevant contract and reservation terms.
- Offer a substitute only if authorized and acceptable under the applicable terms.
- Record guest communication and resolution.
- Route financial compensation to Finance and service recovery to CRM/Guest Complaint workflows.
- Do not automatically change a confirmed rate, reservation, folio, or contract.

## 14. Privacy, Confidentiality, and Security

- Corporate affiliation and traveller lists must be treated as protected business and personal data.
- Collect only the minimum evidence needed to verify eligibility.
- Restrict corporate account contacts, contract rates, traveller lists, and benefit usage by role and scope.
- Do not disclose an employee's booking or stay details to an employer merely because the employer negotiated the rate or paid the invoice.
- Any corporate reporting about traveller activity must have a lawful basis, clear purpose, and appropriate access controls.
- Do not use corporate affiliation to infer sensitive personal attributes.
- Apply Guest Preferences, Privacy & Consent (0081), Information Security & Privacy (0045), Legal (0035), and DMS controls for data handling and evidence.
- Record access to sensitive contract or guest information as appropriate.
- Do not expose internal fraud indicators or confidential commercial terms in guest-facing error messages.

## 15. Reporting and Performance

Potential reports include:
- Benefits configured by corporate account, contract, property, and category.
- Eligible guests and entitlements issued.
- Benefit requests, approvals, denials, and fulfilment.
- Usage and unused entitlement.
- Exceptions, substitutions, disputes, and manual overrides.
- Corporate account production and benefit utilization.
- Cost of complimentary services where Finance-approved costing exists.
- Contract compliance and renewal exposure.
- Guest satisfaction and operational impact where measured through approved methods.

Distinguish benefit eligibility, request, confirmation, fulfilment, booked value, earned revenue, and collected cash. BI (0043) owns official KPI definitions. Do not report estimated retail benefit value as actual financial cost or savings without an approved methodology.

## 16. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Sales & Marketing (0025), Partner Management (0051), and Group & Corporate Booking (0055) for corporate account and relationship references.
- Legal Affairs & Contract Management (0035) for contract terms and approved amendments.
- Revenue & Rate Management (0024) for negotiated rates and commercial conditions.
- Guest Identity & Profiles (0079) and Guest Accounts (0080) for guest identity and authenticated access.
- Reservations & Front Office (0022) for booking and stay records.
- Relevant service modules for benefit fulfilment.
- Finance & Accounting (0023) for financial treatment and reconciliation.
- Guest Portal (0053), Guest Messaging (0078), and Preferences/Consent (0081) for guest access and communication.
- Integrations (0041), BI (0043), Risk (0034), and Information Security & Privacy (0045) for governance and reporting.

This module owns benefit definitions, entitlement evaluation, and benefit-use coordination. It does not own corporate account master records, contracts, rates, reservations, guest profiles, payment ledgers, or service execution.

## 17. Explicit Exclusions

This decision does not authorize or establish:
- A new corporate CRM, account master, contract repository, rate engine, or reservation system.
- Automatic benefit eligibility based solely on guest-declared employer or payer.
- Guaranteed upgrades, early check-in, late checkout, or priority where availability and policy do not permit them.
- Automatic changes to confirmed reservation prices or terms.
- Employer access to all employee guest records or stay details.
- Unapproved corporate credit, deferred payment, discounts, or financial commitments.
- A new loyalty tier or public membership programme.
- A public marketplace for corporate privileges.
- A separate native iOS or Android application.
- A specific corporate identity, HR, booking, payment, or partner provider.
- Database schema, migrations, application implementation, production data access, external provider configuration, or deployment.

## 18. Open Decisions for Later Discovery

1. Corporate account categories and eligible relationship types.
2. Approved verification evidence for employees, executives, contractors, and accompanying guests.
3. Contract and traveller eligibility model, including group bookings.
4. Benefit catalogue and pilot benefits.
5. Company-wide versus property-specific benefit governance.
6. Benefit usage limits, effective dates, and expiry.
7. Contract amendment behavior for existing confirmed reservations.
8. Commercial and financial treatment of complimentary and discounted benefits.
9. Priority-service definitions and operational service-level commitments.
10. Privacy rules for employer visibility and corporate reporting.
11. Benefit stacking with loyalty, packages, vouchers, and negotiated rates.
12. Manual exception and approval matrix.
13. Dispute ownership and guest service recovery.
14. Reporting definitions and cost methodology.

## 19. Approval Boundary

This is an approved product-scope decision only. It does not authorize benefit publication, commercial commitments, contract changes, negotiated pricing, corporate credit, external data sharing, provider selection, database schema design, migrations, application implementation, production data access, external integrations, or deployment. Those require separate commercial, legal, financial, privacy, security, operational, and technical review where applicable, followed by explicit approval.
