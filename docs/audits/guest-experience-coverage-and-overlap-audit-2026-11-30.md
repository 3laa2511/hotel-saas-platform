# Guest Experience Coverage & Overlap Audit — 2026-11-30

**Repository:** `3laa2511/hotel-saas-platform`  
**Branch:** `docs/phase-0-blueprint-import`  
**Review scope:** Decisions 0052–0078  
**Review type:** Product-scope coverage, ownership-boundary, and overlap audit  
**Status:** Review completed; recommendations are not implementation authorization.

## 1. Executive Summary

The approved decisions provide broad coverage of the guest-facing journey, from public discovery and direct booking through pre-arrival, in-stay services, departure, billing, documents, communication, feedback, and post-stay reputation.

No additional standalone guest-experience module is recommended at this stage. The primary risk is not a major missing feature; it is overlapping presentation and workflow layers that could accidentally create duplicate guest records, duplicate requests, conflicting statuses, or competing sources of truth.

The platform should treat the Guest Portal as the shared authenticated guest entry point, while specialist capabilities own their respective workflows and records. Guest-facing capabilities should be composed into that portal rather than implemented as separate portals or applications.

## 2. Coverage Map

| Guest journey / capability | Approved decision(s) | Coverage assessment |
|---|---|---|
| Public group website, property pages, discovery, direct booking | 0052 Website & Direct Booking Engine | Covered; Reservations owns availability and bookings, Revenue owns rates and terms. |
| Secure guest access and general guest self-service | 0053 Guest Portal & Digital Concierge | Covered as the shared guest-facing access layer. |
| Guest contact center and telephone operations | 0054 Call Center & Contact Center Management | Covered; telephony remains distinct from text messaging. |
| Group and corporate booking journey | 0055 Group & Corporate Booking Management | Covered; operational guest experience is separate from commercial group booking. |
| Loyalty membership and rewards | 0056 Loyalty & Guest Rewards Management | Covered; CRM identity and Finance accounting boundaries are explicit. |
| Owner/investor financial visibility | 0057 Owner Financial Portal & Statements | Not a guest capability; correctly adjacent but outside this guest-journey audit. |
| Guest medical and wellness assistance | 0058 Guest Medical & Wellness Services | Covered with strong sensitive-data and non-clinical boundaries. |
| Arrival, departure, and transfer coordination | 0059 Guest Arrival, Departure & Transfer Experience | Covered; Fleet/Transportation and Reservations retain source ownership. |
| Parking and valet | 0060 Parking & Valet Management | Covered; physical access and vehicle surveillance are not assumed. |
| External public reviews and reputation | 0061 Guest Reviews & Online Reputation Management | Covered; external review sources are distinct from direct surveys. |
| Direct guest surveys and voice of guest | 0062 Guest Feedback Surveys & Voice of the Guest | Covered; survey response is not a public review or CRM case. |
| Complaints and service recovery | 0063 Guest Complaint & Service Recovery Management | Covered; CRM identity/history should not be duplicated. |
| Lost property | 0064 Guest Lost & Found Management | Covered, including custody and release controls. |
| Accessibility and special assistance | 0065 Guest Accessibility & Special Assistance Management | Covered; minimize sensitive details and avoid medical profiling. |
| Property information, service discovery, and in-stay experience | 0066 Guest Property Experience & In-Stay Services | Covered, but must remain a presentation/discovery layer over the portal and operational modules. |
| Pre-arrival and check-in journey | 0067 Guest Check-in & Pre-Arrival Experience | Covered; Reservations remains authoritative for check-in and stay status. |
| Checkout and post-stay journey | 0068 Guest Check-out & Post-Stay Experience | Covered; checkout, folio closure, and payment settlement remain separate. |
| Group/tour on-property experience | 0069 Guest Group & Tour Experience Management | Covered; does not replace group booking or individual reservation records. |
| Guest room keys and access | 0070 Guest Room Key & Access Management | Covered; lock/access-control system remains authoritative for actual credential behavior. |
| Smart-room and in-room technology | 0071 Guest In-Room Technology & Smart Room Management | Covered with device and life-safety boundaries. |
| In-room dining and room-delivered services | 0072 Guest Room Service & In-Room Dining Experience | Covered; F&B/POS and specialist departments own fulfilment. |
| Room inspection and quality checks | 0073 Guest Room Inspection & Quality Assurance | Covered; inspection does not silently set room readiness. |
| Room moves and relocation | 0074 Guest Room Move & Relocation Management | Covered; Reservations owns room assignment. |
| Room upgrades and ancillary upselling | 0075 Guest Room Upgrade & Upselling Management | Covered; guest acceptance, availability, pricing, and fulfilment remain distinct. |
| Guest billing and payment experience | 0076 Guest Billing & Payment Experience | Covered; folio and Finance remain authoritative. |
| Guest forms, documents, acknowledgement, and e-signature | 0077 Guest Digital Documents & E-Signature Management | Covered; DMS and Legal remain authoritative. |
| Guest messaging and conversations | 0078 Guest Communication & Messaging Management | Covered; conversation is not an operational case or transaction. |

## 3. Main Overlap Areas and Required Boundaries

### A. 0053 Guest Portal vs 0066 Guest Property Experience vs 0072 Room Service vs 0078 Messaging

These decisions are complementary but can look similar if implemented as separate guest-facing products.

**Recommended boundary:**
- **0053 Guest Portal:** authentication, guest access, reservation/stay context, and the shared guest shell.
- **0066 Guest Property Experience:** discovery and presentation of property services, facilities, information, and eligible experiences.
- **0072 Guest Room Service:** structured room-delivered service requests and fulfilment coordination.
- **0078 Guest Communication:** conversations, messages, routing, and communication history.

All four should appear as connected sections within the same Guest Portal. Do not create separate logins, duplicate guest profiles, duplicate service catalogues, or competing request histories.

### B. 0059 Arrival/Departure vs 0067 Check-in vs 0068 Check-out

These capabilities describe adjacent stages of one journey.

**Recommended boundary:**
- **0059:** journey coordination, expected arrival/departure, transfers, luggage, and assistance.
- **0067:** pre-arrival preparation and check-in readiness experience.
- **0068:** checkout preparation, departure handover, and post-stay coordination.
- **Reservations & Front Office:** authoritative reservation, room assignment, check-in/out transaction, and stay state.
- **Finance:** folio, payments, refunds, and settlement.
- **Housekeeping:** room readiness and cleaning.

The guest interface should show one coherent timeline, not competing arrival/departure status systems.

### C. 0061 Reviews vs 0062 Surveys vs 0063 Complaints vs 0078 Messaging

All may contain guest text, but their records and purposes differ.

**Recommended boundary:**
- **0061:** reviews published on external public platforms.
- **0062:** structured survey programmes and direct feedback responses.
- **0063:** formal complaint and service-recovery case lifecycle.
- **0078:** communication threads and messages.
- **CRM:** authoritative guest identity, preferences, and relationship history.

A message can trigger a complaint case; a low survey score can trigger follow-up; a public review can be escalated. These should be linked by references, not copied into multiple independent records. Closing a conversation must not automatically close a complaint.

### D. 0070 Room Access vs 0071 Smart Room vs 0073 Inspection vs 0074 Room Move

These capabilities touch the same physical room but own different concerns.

**Recommended boundary:**
- **0070:** key/card/credential lifecycle and access coordination.
- **0071:** room devices, supported guest controls, and device health.
- **0073:** inspection checklist, findings, evidence, and verification.
- **0074:** move coordination and handover.
- **Reservations:** room assignment and inventory.
- **Housekeeping:** cleaning/readiness.
- **Maintenance:** diagnosis and work orders.
- **Security:** access policy and security incidents.

A room move may initiate key changes, inspection, and housekeeping tasks, but must not duplicate those specialist records.

### E. 0075 Upselling vs 0052 Booking vs 0076 Billing

Offers, booking changes, and payment are related but not interchangeable.

**Recommended boundary:**
- **0075:** offer presentation, eligibility, guest response, and fulfilment coordination.
- **0052 / Reservations:** confirmed reservation and inventory changes.
- **Revenue:** prices, discounts, rate rules, and commercial conditions.
- **0076 / Finance:** billing and payment experience and authoritative financial records.

Viewing an offer is not acceptance; accepting an offer is not proof that inventory changed or payment succeeded.

## 4. Coverage Gaps to Validate — Not Yet New Modules

The review found several cross-cutting requirements that should be validated in the owning decisions or detailed design. They do not justify separate modules by themselves.

1. **Guest identity and party model:** ensure the platform can distinguish lead guest, accompanying guest, child/minor, reservation holder, payer, invoice recipient, and authorized representative. Define what each role may view or change.
2. **Guest profile and preference ownership:** establish one authoritative CRM model for language, accessibility preferences, communication preferences, consent, VIP indicators, and guest relationship history. Avoid creating separate preference stores in the Portal, Messaging, Loyalty, and Marketing modules.
3. **Guest data lifecycle:** define retention, correction, deletion, legal hold, and access-request handling consistently across CRM, reservations, messages, documents, surveys, and attachments.
4. **Guest-facing notification policy:** define transactional vs promotional communications, quiet hours, channel preferences, opt-out, delivery failure, and consent. External channel providers remain unapproved until separately assessed.
5. **Guest account and access recovery:** finalize whether pilot access uses booking-reference verification, expiring secure links, or accounts; define recovery, revocation, shared-device, and multi-guest access behavior.
6. **Cross-module guest journey timeline:** design a unified, permission-aware timeline from booking through post-stay without making it a new source of truth.
7. **Service catalogue and fulfilment contract:** standardize how the Portal/0066/0072 display availability and submit requests to F&B, Housekeeping, Maintenance, Recreation, Transport, and other owning modules.
8. **Property-type variation:** validate that guest workflows support hotels, serviced apartments, chalets/tourist units, and guesthouses without assuming every property has identical check-in, housekeeping, F&B, parking, or recreation services.
9. **Guest-facing accessibility and localization:** validate end-to-end keyboard/screen-reader support, Arabic RTL/English LTR, translated templates, localized dates/numbers/currency, and accessible content—not merely layout tokens.
10. **Operational fallback:** define what staff tell guests and how they record essential requests during an outage, then reconcile them after recovery under the approved continuity process.

## 5. Decisions That Should Not Be Added as Separate Modules Yet

The following should remain capabilities or shared services within existing ownership unless future evidence demonstrates a genuinely distinct workflow:

- Guest communication preferences and consent: CRM / Information Security & Privacy / Sales & Marketing by purpose.
- Guest identity, profiles, and household/party relationships: CRM with Reservations references.
- Guest notifications: shared notification capability governed by consent and channel policy.
- Guest journey timeline: composed read model / experience layer, not another transactional source.
- Guest service catalogue: 0066 presentation plus authoritative service catalogues in the owning operational modules.
- Guest requests: structured request records in the relevant specialist modules; 0072 coordinates room-delivered requests.
- Guest chat: 0078, not a separate chat product.
- Guest complaints: 0063 linked to CRM, not a second CRM.
- Guest feedback: 0062; public reputation remains 0061.
- Guest documents: 0077 guest workflow over central DMS, not another document repository.

## 6. Recommended Product Composition

The guest-facing product should be one coherent experience composed as follows:

1. **Public website:** discover the company's properties and start a direct booking (0052).
2. **Guest access layer:** verify the guest and expose only authorized booking/stay context (0053).
3. **Stay home / journey timeline:** summarize relevant arrival, in-stay, and departure information using data from the authoritative modules.
4. **Discover:** property information, facilities, services, and offers (0066; 0075).
5. **My stay:** reservation details, arrival/check-in, room and access information, checkout (Reservations; 0067; 0068; 0070).
6. **Requests:** room service and other authorized service requests, with status from the owning operational modules (0072 and specialist modules).
7. **Messages:** guest conversations and staff replies (0078).
8. **Billing:** folio view and approved payment journey (0076).
9. **Documents:** forms, acknowledgements, and legally approved signatures (0077).
10. **Feedback:** surveys, service recovery follow-up, and post-stay review prompts through the appropriate modules (0062/0063/0061).
11. **Loyalty:** membership and rewards where enabled (0056).
12. **Special assistance:** accessibility, medical/wellness, transport, parking, and group/tour services when offered by the property (0058–0065, 0069).

This is a composition recommendation, not approval to implement or expose every feature in the pilot.

## 7. Prioritized Follow-up Actions

### Priority 1 — Resolve before detailed architecture and data design
- Confirm guest identity/party/authorization model.
- Confirm CRM ownership of guest preferences and consent.
- Define one Guest Portal shell and the boundaries of 0053, 0066, 0072, and 0078.
- Define cross-module request/event contracts and authoritative status ownership.
- Define guest access verification and account recovery.

### Priority 2 — Resolve before pilot workflow sign-off
- Select pilot guest journey features and property-specific services.
- Define transactional notification and communication policy.
- Define guest timeline fields and permission rules.
- Confirm Arabic/English content ownership and accessibility acceptance criteria.
- Define outage communication and manual reconciliation procedures.

### Priority 3 — Defer until business/provider/legal needs are confirmed
- External messaging channels and providers.
- External review-platform integrations.
- E-signature provider and jurisdiction-specific signature validity.
- Smart-room, lock, parking, flight-status, and other physical/provider integrations.
- Advanced personalization and AI-assisted guest communications.

## 8. Final Audit Conclusion

**Coverage:** Broad and coherent across the guest journey.  
**Critical missing standalone guest module:** None identified from this review.  
**Primary risk:** Duplicate guest-facing surfaces and duplicate workflow/status ownership.  
**Recommended action:** Preserve the approved module set, do not add another guest-facing module now, and resolve the Priority 1 cross-cutting decisions before architecture/schema design.

The audit is a product-design review only. It does not authorize implementation, schema design, migrations, provider selection, production data access, or deployment.
