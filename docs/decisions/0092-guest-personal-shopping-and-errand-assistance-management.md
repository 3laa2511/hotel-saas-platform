# 0092 — Guest Personal Shopping & Errand Assistance Management

- **Status:** Approved product decision
- **Decision area:** Guest-requested shopping, item procurement, collection, and personal errands
- **Scope:** Company-wide service standards with property-level execution
- **Product surface:** Existing responsive internal Web Application and Guest Portal; no separate native mobile application
- **Branch:** `docs/phase-0-blueprint-import`
- **Decision date:** 2026-11-30

## 1. Purpose

Define how a property receives, evaluates, authorizes, executes, tracks, and closes guest-requested personal shopping and errands. Examples include purchasing permitted everyday items, collecting a pre-paid order, arranging delivery of a guest-approved purchase, or coordinating a simple local errand.

This capability is a controlled hotel guest service. It is not a public shopping marketplace, general courier service, logistics network, payment wallet, or unrestricted purchasing authority.

## 2. Relationship to Concierge and Other Modules

- Guest Concierge & Personal Assistance (0091) is the guest-facing coordination and intake point where appropriate.
- This module owns the operational workflow for eligible shopping and errand tasks.
- Concierge may create or coordinate a request, but must not duplicate this module's task execution record.
- Transportation & Fleet (0030) owns company fleet and dispatch operations.
- Airport and station transfer bookings (0089), excursions and local experiences (0088), and other specialist service modules retain their own workflows.
- Procurement (0016), Partner & Vendor Management (0051), Legal (0035), and Finance (0023) retain their respective supplier, contracting, and financial authority.
- All user-facing workflows remain in the existing responsive Web Application and Guest Portal. No separate native mobile application is included.

## 3. Eligible Request Categories

A property may enable permitted categories such as:
- Purchase of ordinary daily necessities.
- Purchase or collection of guest-approved food or non-alcoholic refreshments, subject to property policy and food-safety rules.
- Toiletries and personal-care essentials.
- Collection of a guest order from an approved shop or service provider.
- Delivery of a guest-owned or guest-purchased item to the property.
- Simple local errands that can be performed safely and lawfully by authorized staff or approved providers.
- Other explicitly approved low-risk guest assistance.

The catalogue must identify unavailable, restricted, or prohibited categories. A request is not accepted merely because a guest can enter it.

## 4. Request Intake and Eligibility Review

Requests may originate from:
- Guest Portal (0053).
- Concierge (0091).
- Front Office (0022).
- Contact Center (0054).
- An authorized staff member acting on a guest's behalf.

Each request should record:
- Unique request reference.
- Guest and relevant stay reference.
- Request category and description.
- Requested items, quantities, acceptable alternatives, and relevant specifications.
- Preferred shop/provider, if any.
- Pickup and delivery instructions.
- Required-by time and flexibility.
- Estimated budget or spending limit supplied by the guest.
- Whether the guest expects to pay the supplier directly or requests an approved hotel-arranged purchase.
- Assigned property, team, and responsible staff.
- Relevant approvals, quotations, receipts, delivery evidence, and exception references.

Staff must review whether the request is within the property's permitted service scope, safe, lawful, practical, and possible within the requested time.

## 5. Request Lifecycle

Support configurable statuses such as:
1. Received.
2. Awaiting clarification.
3. Eligibility review.
4. Declined with reason.
5. Awaiting provider availability.
6. Awaiting quotation or cost estimate.
7. Awaiting guest approval.
8. Awaiting internal spending approval.
9. Approved for execution.
10. Assigned.
11. Purchase or collection in progress.
12. Awaiting delivery or handover.
13. Delivered to guest or authorized recipient.
14. Partially fulfilled.
15. Unavailable or unable to fulfil.
16. Cancelled.
17. Disputed or exception raised.
18. Closed.

The request lifecycle must distinguish guest approval, internal authorization, purchase completion, custody, delivery, and financial settlement. A request must not be marked fulfilled solely because a staff member placed an order or left the property.

## 6. Item Specification and Substitutions

- Capture product or item descriptions sufficiently to avoid purchasing the wrong item.
- Record quantity, size, variant, brand preference, and other relevant attributes only when necessary.
- Ask the guest before making a material substitution.
- Define whether the guest permits equivalent alternatives within a stated budget.
- Record the proposed substitute, price difference, and guest decision.
- Do not assume that a similar product is acceptable.
- Do not purchase additional items or increase quantities without authorization.
- Where the requested item is unavailable, offer a revised option or close the request as unable to fulfil.

## 7. Quotes, Budgets, and Guest Authorization

Before any purchase or paid commitment:
- Obtain a current quotation or reliable cost estimate from the relevant shop/provider.
- Record the currency, item prices, quantities, taxes or fees where stated, delivery charges, quote time, and validity where available.
- Present the expected total and material conditions to the guest.
- Obtain explicit guest approval for the purchase and any permitted spending limit.
- Obtain any required internal approval under Approval Workflows (0004).
- Record who approved, what was approved, when, and through which authorized channel.

Rules:
- A guest's general request is not permission to spend an unlimited amount.
- A spending limit is a maximum authorization, not permission to purchase unrelated items.
- Any material increase above the approved amount requires renewed guest approval and any required internal approval.
- A substitution outside the approved range requires new authorization.
- No staff member may split a purchase to evade approval thresholds.
- Do not represent an estimate as a guaranteed final price.
- Do not place a non-reversible order before required approvals are complete.

## 8. Purchase and Payment Models

The property may support separately configured models after Finance and Legal approval:
- Guest pays the supplier directly; hotel staff only coordinate the request.
- Hotel pays an approved supplier under an authorized company purchasing process, then charges the guest through an approved folio process where permitted.
- An approved provider collects payment directly from the guest.

This decision does not select or authorize a payment model for the pilot.

Financial boundaries:
- Finance (0023) owns payment methods, accounting, supplier settlement, refunds, reconciliation, and financial controls.
- Reservations & Front Office (0022) owns authorized guest folio charges.
- Guest Billing & Payment Experience (0076) owns guest-facing billing/payment interactions.
- Procurement (0016) owns company purchasing and purchase-order controls where applicable.
- Concierge and errand staff must not use personal funds, personal payment accounts, or informal cash handling unless a separately approved company policy explicitly permits a controlled process.
- Never store full payment card credentials or security codes in request notes.
- Do not mark a request paid based only on a staff assertion; use approved financial evidence and source records.

## 9. Assignment and Execution

- Assign tasks only to authorized property staff or approved providers.
- Record assignee, assignment time, expected completion time, and handover.
- Support task queues, reassignment, shift handover, escalation, and workload visibility.
- Staff may record progress, supplier responses, purchase references, and factual exceptions.
- Keep the operational request separate from any supplier purchase order or accounting document.
- Where an external provider performs the task, record its confirmation and completion evidence distinctly from the hotel's internal status.
- Do not create a public driver or courier dispatch system here.

## 10. Collection, Custody, and Delivery

For purchased or collected items:
- Record what was collected, quantity, and collection time.
- Record the collecting staff member or approved provider.
- Record relevant condition or packaging concerns where necessary.
- Track movement and handover using approved custody procedures.
- Verify the guest or authorized recipient before delivery.
- Record delivered item count, recipient, timestamp, and acknowledgement where policy requires it.
- Do not leave purchases unattended in public or unsecured areas.
- If an item is delivered to a room, follow property room-entry and privacy rules.
- Where the item must be stored temporarily, use the approved luggage/custody process (0090) or another authorized storage workflow as appropriate.
- A delivery confirmation must not be fabricated if the guest or authorized recipient did not receive the item.

## 11. Guest Portal and Communication

Guests may where enabled:
- Submit a shopping or errand request.
- Specify items, quantities, preferences, and a budget.
- Review quotations and approve or reject proposed costs.
- Approve or reject substitutions.
- View request progress and expected delivery information.
- Receive exception notices and provide revised instructions.
- Confirm receipt or report a discrepancy.

Use Guest Portal (0053) for the guest interface and Guest Communication (0078) for canonical messaging. Do not expose internal notes, staff personal details, supplier credentials, or other guests' requests.

## 12. Restricted and Prohibited Requests

The company must maintain a reviewed policy for restricted categories. This module must not be used to procure, carry, store, or deliver:
- Illegal goods or items prohibited by applicable law.
- Weapons, ammunition, explosives, or hazardous materials.
- Recreational drugs or controlled substances outside a lawful, explicitly approved professional process.
- Alcohol, tobacco, nicotine products, or other age-restricted goods unless a separate legal and company policy explicitly authorizes a compliant service; this decision does not grant such authorization.
- Prescription medicines or medical products requiring professional authorization, except through an approved lawful process owned by the relevant qualified provider.
- Items that create unacceptable safety, hygiene, privacy, or security risks.
- Goods or services that violate sanctions, supplier rules, property rules, or applicable law.

For medication or health-related requests, route guests to the approved Guest Medical & Wellness coordination process (0058) or an appropriate licensed provider. Staff must not select, recommend, prescribe, or substitute medication.

Where staff encounter a potentially dangerous or unlawful request, stop execution and escalate through Security & Safety (0021), Legal (0035), or the approved emergency procedure. Do not make unsupported accusations.

## 13. External Shops and Providers

- Use approved suppliers and partners governed by Partner & Vendor Relationship Management (0051), Procurement (0016), and Legal (0035), as applicable.
- Record provider identity, contact route, quotation or order reference, and relevant terms.
- Provider approval and due diligence must not be bypassed because a guest requested a particular provider.
- A guest may nominate a provider, but the property may decline coordination where the provider is unverified or unsafe.
- Distinguish supplier confirmation, purchase completion, collection, and guest delivery.
- Define responsibility for guest data sharing before disclosing guest names, room numbers, contact details, or delivery instructions.
- No marketplace, retail platform, delivery company, or payment provider is selected by this decision.

## 14. Cancellation, Returns, and Disputes

Support:
- Guest cancellation before execution.
- Cancellation after an order has been placed, subject to supplier terms.
- Partial fulfilment where only some items are available.
- Incorrect, damaged, or missing items.
- Price differences or unauthorized substitutions.
- Supplier refusal, delay, or cancellation.
- Guest refusal to accept an item.
- Return or exchange requests where permitted by supplier policy and applicable law.

Rules:
- Record the event, timeline, evidence, and guest communication.
- Do not promise a refund or return outcome before the supplier and Finance confirm the applicable terms.
- Supplier return authorization and financial refund are separate facts.
- Finance owns refunds, credits, and accounting adjustments.
- Formal guest complaints and service recovery follow module (0063).
- Security incidents follow module (0021).
- Do not erase the original purchase, approval, or delivery history when resolving a dispute.

## 15. Privacy, Security, and Guest Authorization

- CRM and Guest Identity (0079) remain authoritative for guest identity.
- Guest Accounts (0080) govern authenticated self-service access.
- Preferences, privacy notices, and consent (0081) remain authoritative.
- Collect only information required to fulfil the specific request.
- Do not retain unnecessary shopping histories, sensitive product details, or personal errands after the approved retention period.
- Treat room numbers, schedules, shopping preferences, and delivery instructions as confidential.
- Verify authorization before accepting requests from representatives or delivering items to them.
- Restrict request visibility by property, role, assignment, and operational need.
- Do not expose one guest's purchases to another guest in a shared party unless explicitly authorized.
- Apply Information Security & Privacy (0045), Security & Safety (0021), and Legal (0035).

## 16. Service Quality and Escalation

Track and escalate:
- Missed deadlines.
- Supplier unavailability.
- Cost changes.
- Guest approval delays.
- Failed collection or delivery.
- Quantity or condition discrepancies.
- Suspected fraud, theft, or unsafe handling.
- Repeated supplier failures.

The responsible supervisor may reassign, pause, or stop a request. Safety and legal issues take precedence over service-level targets. The property must not pressure staff to complete an unsafe or unauthorized errand to meet a KPI.

## 17. Reporting and Performance

Potential reports:
- Requests by category, property, channel, and period.
- Approval turnaround time.
- Time from authorization to purchase, collection, and delivery.
- Requests fulfilled, partially fulfilled, declined, cancelled, or unresolved.
- Supplier response and completion performance where evidence exists.
- Substitutions, price changes, and guest disputes.
- Delivery discrepancies and service incidents.
- Staff workload and shift handover.
- Financial summaries sourced from Finance and Procurement, not duplicated manually.

BI & Executive Reporting (0043) owns official KPI definitions. Distinguish a request accepted, a purchase authorized, an item purchased, an item collected, and an item received by the guest.

## 18. Integrations and Source-of-Truth Boundaries

Expected integrations include:
- Concierge (0091), Guest Portal (0053), Guest Communication (0078), Contact Center (0054).
- Guest Identity (0079), Accounts (0080), Preferences & Consent (0081), CRM (0020).
- Reservations & Front Office (0022), Guest Billing (0076), Finance (0023), Revenue & Rate (0024).
- Procurement (0016), Partner & Vendor (0051), Legal (0035), Approval Workflows (0004).
- Luggage & Baggage Services (0090) where temporary custody is required.
- Transportation & Fleet (0030) only where an approved internal transport task is required.
- Security & Safety (0021), Guest Complaints (0063), Guest Medical & Wellness (0058), and BI (0043).

Use stable references and approved interfaces. Do not duplicate guest profiles, reservations, supplier masters, purchase orders, payment records, folios, or fleet dispatch records.

## 19. Explicit Exclusions

This decision does not:
- Create a public shopping marketplace, general courier network, or delivery startup.
- Authorize unrestricted purchasing or use of staff personal money.
- Authorize payment processing, stored payment credentials, refunds, or direct ledger postings.
- Replace procurement, supplier management, transport dispatch, luggage custody, or concierge coordination.
- Authorize purchase of restricted, illegal, hazardous, age-restricted, or professionally regulated goods.
- Authorize medical advice, prescription handling, or medication substitution by hotel staff.
- Guarantee supplier stock, prices, opening hours, or delivery times.
- Select or contract an external provider or technology vendor.
- Introduce a separate native iOS or Android application.
- Authorize schema, migrations, implementation, production integrations, data sharing, deployment, or launch.

## 20. Open Decisions for Later Discovery

1. Which shopping and errand categories will the pilot property permit?
2. Which categories are always prohibited or require special legal review?
3. Will the pilot allow hotel-paid purchases, guest-direct payment, or coordination only?
4. What guest spending limits and internal approval thresholds will apply?
5. Which providers are approved, and how will their details and terms be maintained?
6. Which substitutions may be pre-authorized by the guest?
7. What evidence is required for collection, custody, and final delivery?
8. What rules apply to returns, cancellations, and supplier refunds?
9. Which staff roles may leave the property to perform errands, and under what safety controls?
10. What service hours, delivery areas, and service-level targets apply?
11. What request details and receipts must be retained, and for how long?
12. Which integrations are justified for the pilot versus manual coordination?

## 21. Approval Boundary

This document records approved product direction only. It does not authorize launch, purchasing, supplier onboarding, contracts, financial commitments, external integrations, data sharing, schema, migrations, application implementation, production data access, deployment, or operational policy publication. Those require separate business, operational, financial, legal, privacy, security, and technical review where applicable, followed by explicit approval.

## 22. Acceptance Principles

Later design and implementation must demonstrate that:
1. Requests are limited to property-approved categories and pass eligibility review.
2. Item specifications, quantities, budgets, and substitutions are clearly recorded.
3. Guest and internal approvals are explicit and auditable before commitments.
4. Purchase, collection, custody, delivery, and financial settlement remain distinct states.
5. Only authorized staff and approved providers can execute tasks.
6. Recipient authorization and delivery evidence are recorded.
7. Restricted and prohibited goods are blocked or escalated according to approved policy.
8. Supplier, procurement, transport, luggage, concierge, and finance records remain with their owning modules.
9. Guest information is minimized and protected.
10. All user-facing interfaces remain within the single responsive Web Application and Guest Portal.
11. No implementation or production activity occurs without separate approval.
