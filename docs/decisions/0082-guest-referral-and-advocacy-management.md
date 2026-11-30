# 0082 — Guest Referral & Advocacy Management

- **Status:** Approved product decision
- **Decision area:** Guest referrals, recommendations, advocacy, and referral attribution
- **Scope:** Company-wide referral programme with property-aware campaigns and reporting
- **Product surface:** Existing responsive Guest Portal and Web Application; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how the company can invite existing guests to recommend its properties to friends, family, colleagues, and other prospective guests, then measure referrals and determine whether approved referral benefits are earned.

The capability covers:
- Referral programme and campaign configuration.
- Referral links, codes, and attribution.
- Referred prospect and booking conversion tracking.
- Eligibility, validation, fraud prevention, and disputes.
- Referral reward qualification and handoff to Loyalty and Finance.
- Guest-facing referral history and programme terms.
- Portfolio and property reporting.

This module is an acquisition and attribution workflow. It is not a general loyalty programme, a public affiliate network, a guest identity master, or a replacement for Sales & Marketing.

## 2. Product and Organizational Model

- The programme is operated for the company's own properties and brands.
- Head Office governs programme policy, eligible properties, campaign rules, reward budgets, fraud controls, and reporting.
- Property-level teams may support approved campaigns and resolve operational questions within delegated authority.
- Campaigns may be company-wide, brand-specific, property-specific, or limited to selected accommodation/services.
- The programme must support different property types, including hotels, serviced/hotel apartments, chalets/tourist accommodation, and guesthouses.
- No unrelated hotel or public marketplace participation is assumed.
- Participation is optional and must not be required to make a reservation or use a guest service.

## 3. Referral Programme and Campaign Configuration

Support configurable programmes and time-bounded campaigns with:
- Programme name, description, terms, and language versions.
- Campaign owner and approving authority.
- Eligible properties, brands, booking channels, stay types, and dates.
- Referrer eligibility and referred-guest eligibility.
- Referral attribution window and qualification conditions.
- Reward type, value, currency, cap, and funding owner where approved.
- Maximum referrals, reward limits, and campaign budget controls.
- Stacking rules with discounts, promotions, corporate rates, and loyalty benefits.
- Exclusions, cancellation rules, and fraud controls.
- Effective dates, pause, suspension, closure, and version history.

Do not hard-code reward values, currencies, minimum stays, attribution windows, or eligibility rules. No reward budget or financial threshold is assumed.

A campaign must be reviewed and approved under the company's configured approval matrix before publication. Changes apply prospectively unless an explicitly approved correction policy says otherwise.

## 4. Referrer Eligibility and Identity

- A referrer must be associated with a verified guest profile or another explicitly approved participant category.
- CRM / Guest Identity (0079) remains the authoritative source for guest identity.
- Account access and authentication are governed by Guest Membership and Self-Service Access (0080).
- Referral participation must not automatically create a duplicate guest profile.
- A guest may be ineligible because of programme rules, account status, legal restrictions, or confirmed abuse; the reason must be recorded appropriately.
- Staff, suppliers, corporate bookers, travel agents, and other non-guest referrers must not be assumed eligible. Any such category requires a separate approved programme rule.
- Referrer identity must not be exposed to a referred guest unless the programme terms and applicable privacy rules explicitly permit it.

## 5. Referral Creation and Distribution

Provide controlled ways for an eligible referrer to create or access a referral invitation, such as:
- Unique referral code.
- Secure referral URL.
- Copyable invitation text.
- Approved share action supported by the browser/device.

The referral invitation should identify the company/property brand and provide a clear route to the official website or booking journey.

- Referral links must not contain direct personal data or guessable guest identifiers.
- Codes must be sufficiently unpredictable and protected against enumeration.
- Links may be campaign-scoped, time-limited, revocable, or usage-limited according to policy.
- A referral invitation is not a booking confirmation, discount guarantee, or reward guarantee.
- Guests must be able to participate without granting access to their contacts or address book.
- Do not upload or scrape a guest's contact list.
- Do not send invitations on behalf of a guest without an explicit action and an approved communication channel.

## 6. Referred Guest Journey and Attribution

- A referred guest may arrive through a referral link or enter a valid referral code during an eligible booking journey.
- The booking website and Reservations remain authoritative for availability, rates, holds, and confirmed reservations.
- Revenue & Rate Management owns rates, promotions, and commercial conditions.
- Referral attribution must be recorded as a source/marketing attribution reference, not as a second reservation record.
- The system must define how attribution behaves when multiple referrals, campaigns, channels, or devices are involved.
- Attribution rules must be transparent, versioned, and consistently applied.
- A referral code must be validated before any promised benefit is displayed or applied.
- Do not reveal whether a referred person already has an account, profile, or reservation.
- A guest may decline referral tracking where required by law or applicable privacy choices; the booking journey must not be unfairly blocked.

## 7. Attribution Model and Conflict Resolution

Potential attribution approaches may include first eligible referral, last eligible referral, or another explicitly approved model. No model is selected by this decision.

The detailed design must define:
- Attribution window and start event.
- Whether a code or link takes precedence over other sources.
- Handling of multiple codes or invitations.
- Cross-device and returning-guest behavior.
- Existing guest and existing customer exclusions.
- Group bookings and bookings made by someone other than the occupant.
- Corporate, agency, OTA, direct, and call-center booking source precedence.
- Attribution changes, corrections, disputes, and audit evidence.
- Whether a referred guest can be attributed to more than one referrer for different eligible bookings.

The system must never silently overwrite an established attribution. Corrections require an authorized reason and preserve the previous value and evidence.

## 8. Referral Qualification Lifecycle

Track referral progress separately from reservation and payment states. Candidate referral states include:
- Created.
- Shared or distributed, where evidence is available.
- Visited or code entered, where tracking is permitted.
- Attributed.
- Booking created.
- Booking confirmed.
- Stay in progress.
- Stay completed.
- Qualification pending review.
- Qualified.
- Reward pending.
- Reward issued.
- Rejected or disqualified.
- Cancelled or reversed.

A click, visit, code entry, inquiry, or confirmed booking does not automatically mean a reward has been earned.

Qualification conditions may include an approved combination of:
- Eligible new guest or customer status.
- Valid confirmed reservation.
- Eligible property and stay dates.
- Minimum qualifying stay or spend, if approved.
- Completed stay or another approved milestone.
- Required settlement or payment state, if relevant.
- Expiry of cancellation/refund or dispute conditions, where required.

Reservations remains the source of truth for booking and stay status. Finance remains authoritative for payment and refund status. Referral qualification must consume verified events or references from those systems.

## 9. Reward Models and Ownership

Potential reward types may include:
- Loyalty points.
- Approved stay credit or benefit.
- A discount or promotional entitlement for a future booking.
- A non-cash experience or service benefit.
- Another explicitly approved reward.

No reward type, value, or financial treatment is selected here.

Ownership boundaries:
- Loyalty & Guest Rewards (0056) owns points accounts, points ledger, expiry, redemption, and loyalty benefit fulfilment.
- Revenue & Rate Management owns rates, discounts, packages, and commercial pricing rules.
- Finance & Accounting (0023) owns monetary liabilities, credits, revenue/expense treatment, payment, tax, and accounting entries.
- Referral Management owns the referral attribution, qualification decision, reward eligibility evidence, and handoff status.
- Fulfilment teams own delivery of non-financial operational benefits.

A referral reward must not be represented as cash, stored value, a deposit, or a financial balance unless separately approved and legally/accountingly designed.

## 10. Reward Issuance, Reversal, and Disputes

- Qualification and reward issuance are separate steps.
- Apply idempotency so duplicate booking events, payment notifications, or retries cannot issue duplicate rewards.
- Maintain an auditable referral reward lifecycle with source references and policy version.
- Reward issuance must be authorized and recorded.
- If the underlying booking is cancelled, refunded, charged back, reversed, or otherwise becomes ineligible, evaluate the reward under the campaign's approved terms.
- Do not silently delete or overwrite an issued reward.
- Correct loyalty rewards through the Loyalty module's append-only ledger and reversal/correction controls.
- Monetary corrections must be handled by Finance using its approved accounting and adjustment workflows.
- Where a reward has already been redeemed, use an approved dispute/recovery policy; do not create negative balances or debt automatically.
- Provide a guest-facing explanation and a review route for disputed or rejected referrals.

## 11. Fraud, Abuse, and Programme Integrity

Implement proportionate controls against:
- Self-referrals and duplicate identities.
- Repeated account creation to obtain rewards.
- Fabricated or collusive bookings.
- Referral code sharing or resale contrary to terms.
- Automated code guessing and bot activity.
- Staff manipulation or unauthorized attribution changes.
- Duplicate reward issuance.
- Cancel-and-rebook abuse.
- Refund, chargeback, and payment manipulation.
- Misleading claims about rewards or eligibility.

Potential risk signals may include repeated use of the same payment instrument, account/contact overlap, unusual referral velocity, repeated device or network patterns, and suspicious booking/cancellation behavior. These signals are indicators for review, not proof of fraud.

Safeguards:
- Do not automatically accuse a guest based on a single signal.
- Do not use sensitive attributes for fraud scoring.
- Restrict detailed fraud signals to authorized staff.
- Provide human review, reason codes, evidence, and appeal/dispute paths.
- Avoid invasive device fingerprinting or continuous location tracking.
- Follow Information Security & Privacy Management (0045), Risk (0034), and Legal Affairs (0035).

## 12. Guest Experience and Transparency

Within the existing Guest Portal, eligible guests may:
- View programme terms and campaign eligibility.
- Access their referral code or link.
- Copy or explicitly share an invitation.
- See referral progress at an appropriate level of detail.
- See rewards earned, pending, rejected, or reversed, with clear explanations.
- Review applicable reward conditions and expiry.
- Raise a question or dispute through an approved support route.
- Opt out of optional referral communications.

Do not expose the referred guest's private booking details, contact details, stay dates, folio, or payment information to the referrer. Progress labels should disclose only the minimum information necessary, such as "invitation used" or "qualification pending", where privacy rules permit.

The referred guest must see clear terms before a referral benefit is relied upon. Do not use hidden conditions or misleading urgency.

## 13. Communication, Consent, and Privacy

- Referral invitations are initiated by the guest or through another explicitly authorized process.
- The company must not send marketing messages to a referred person solely because another guest entered their contact details.
- Where a guest shares an invitation link themselves, the recipient's later visit and booking must be handled under the applicable privacy notice and tracking choices.
- Marketing consent and communication preferences remain governed by decision 0081.
- CRM owns guest identity and contact preferences.
- Collect only referral data required for attribution, qualification, fraud review, and reward fulfilment.
- Define retention for unused codes, referral events, rejected referrals, disputes, and reward evidence.
- Avoid storing address-book contents or unnecessary third-party contact data.
- Apply privacy controls to shared family/group reservations and corporate bookings.
- Cross-border sharing, analytics, and external referral networks are not authorized.

## 14. Campaign Administration and Operational Controls

Provide authorized administrators with:
- Campaign drafting, review, approval, publication, pause, and closure.
- Property/brand scope and eligibility configuration.
- Terms and wording version management.
- Reward budget and cap visibility where Finance has approved the figures.
- Referral exception and dispute queues.
- Fraud-review work queues.
- Reward issuance and reversal handoff status.
- Campaign performance and reconciliation reports.
- Audit history of rule changes and manual decisions.

Separate requester, approver, campaign administrator, fraud reviewer, and reward issuer where required by the approval matrix. Self-approval is prohibited by default. A manual override requires an authorized reason and audit record.

## 15. Reporting and Performance Measurement

Potential measures include:
- Referral invitations created and shared where measurable.
- Referral visits or code entries where tracking is permitted.
- Eligible referred prospects.
- Attributed bookings and completed stays.
- Referral conversion rate using an approved denominator.
- Qualified referrals and issued rewards.
- Cost per acquired guest and campaign reward cost.
- Incremental revenue or contribution only where a defensible methodology exists.
- Cancellation, refund, dispute, and suspected abuse rates.
- Performance by campaign, property, brand, channel, and period.

Distinguish:
- Referral activity from attributed bookings.
- Booked revenue from stayed/earned revenue.
- Earned revenue from collected cash.
- Reward eligibility from reward issuance and redemption.
- Attributed conversions from proven incremental conversions.

BI (0043) owns official KPI definitions. Referral reporting must not claim causal incrementality merely because a referral code was present. Apply privacy aggregation and small-group suppression.

## 16. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Guest Identity & Profiles (0079) for canonical referrer and referred-guest identity.
- Guest Accounts & Self-Service Access (0080) for authenticated referral participation.
- Website & Direct Booking Engine (0052) for referral entry and transparent booking journey.
- Reservations & Front Office (0022) for authoritative booking and stay events.
- Revenue & Rate Management (0024) for eligible promotions, rates, and pricing conditions.
- Sales & Marketing (0025) for campaign governance and acquisition attribution.
- Loyalty & Guest Rewards (0056) for points and loyalty benefits.
- Finance & Accounting (0023) for approved monetary reward treatment and reconciliation.
- Guest Preferences, Privacy & Consent (0081) for consent and communication choices.
- Guest Communication (0078) for approved invitation/support channels.
- BI (0043), Risk (0034), Legal (0035), Security & Privacy (0045), and Integrations (0041) for oversight and reporting.

Referral Management must not duplicate guest profiles, reservations, loyalty ledgers, financial ledgers, campaign execution records, or communication histories.

## 17. Explicit Exclusions

This decision does not authorize or establish:
- A public affiliate network or third-party hotel referral marketplace.
- A general loyalty programme or points ledger.
- Cash rewards, stored value, deposits, or payment accounts.
- Automatic discounts or price changes outside approved Revenue rules.
- Reward issuance solely on a click, visit, code entry, or unconfirmed booking.
- Automatic access to a referred guest's profile, reservation, or stay details.
- Uploading or scraping guest contact lists.
- Sending unsolicited messages to referred people.
- Fake referrals, fake reviews, or manipulation of booking attribution.
- Invasive tracking, continuous location monitoring, or sensitive-attribute fraud scoring.
- A new native mobile application.
- A specific analytics, affiliate, attribution, messaging, payment, or loyalty provider.
- Database schema, migrations, application implementation, production data access, provider configuration, or deployment.

## 18. Open Decisions for Later Discovery

1. Whether referral participation is available to all guests, loyalty members only, or selected segments.
2. Eligible referrer categories and existing-guest rules.
3. Whether referrals are company-wide, brand-specific, property-specific, or campaign-specific.
4. Attribution model, attribution window, and conflict resolution.
5. Qualifying booking and completed-stay conditions.
6. Whether group, corporate, agent, OTA, and call-center bookings can qualify.
7. Reward types, values, currency, budget owner, caps, and tax/accounting treatment.
8. Reward expiry, redemption, reversal, and already-redeemed reward disputes.
9. Promotion stacking and interaction with loyalty benefits.
10. Fraud indicators, human review, appeal, and staff separation of duties.
11. Guest-visible referral progress and privacy boundaries.
12. Tracking, analytics, cookies, and applicable consent/legal requirements.
13. Campaign terms, retention periods, and jurisdiction-specific consumer protection rules.
14. Pilot campaign scope and success measures.

## 19. Approval Boundary

This is an approved product-scope decision only. It does not authorize campaign launch, reward budgets, financial commitments, legal terms, provider selection, third-party tracking, database schema design, migrations, application implementation, production data access, external integrations, or deployment. Those require separate commercial, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.
