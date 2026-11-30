# 0068 — Guest Check-out & Post-Stay Experience

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application. Guest and staff experiences are browser-based on desktop, tablet, and mobile. No separate native mobile application.

## 1. Purpose and scope

Coordinate the guest departure journey from pre-checkout preparation through front-desk checkout and post-stay follow-up.

The module helps property teams prepare departure lists, identify outstanding operational and financial items, coordinate room inspection and guest assistance, and provide a consistent departure experience. It does not replace Reservations & Front Office as the owner of checkout and stay status, or Finance & Accounting as the owner of folios, payments, and settlement.

## 2. Operating model

- Head Office defines common departure experience standards, checklists, exception rules, and portfolio reporting.
- Each property configures its checkout instructions, departure workflow, local service options, and operating procedures within company policy.
- Front Office owns the operational execution of guest departure and the authoritative checkout transaction.
- Housekeeping owns room inspection, cleaning, and readiness updates.
- Finance owns financial balances, payment capture, refunds, settlement, and accounting records.
- Central teams may oversee overdue departures, unresolved financial/operational exceptions, and service quality within authorized scopes.
- Workflows must support hotels, serviced apartments, chalets/tourist units, and guesthouses.

## 3. Expected departure and pre-checkout preparation

- Provide a property-level dashboard of expected departures by date, time, accommodation, and reservation status.
- Show expected checkout time, room, guest count, special arrangements, and relevant stay references according to permissions.
- Allow authorized staff to record an expected departure-time update and its source.
- Provide configurable pre-checkout reminders and instructions through approved guest communication channels.
- Support guest requests for departure assistance, luggage, transport, parking/valet retrieval, or other approved services.
- Identify unresolved tasks, room charges awaiting review, and financial balance references without changing authoritative records.
- Distinguish expected departure, guest physically departed, and completed checkout transaction.
- Do not infer that a guest has left solely because the expected checkout time has passed.

## 4. Guest-facing checkout information

- Through the existing Guest Portal & Digital Concierge, allow guests to review approved checkout instructions, expected departure time, relevant stay information, and available departure services.
- Provide clear instructions for key/card return, luggage assistance, transport, parking/valet, and property-specific procedures where applicable.
- Allow guests to submit a checkout-time update or service request where policy permits.
- Display folio or payment summaries only from authorized source records and with suitable privacy controls.
- A guest's request or portal confirmation does not itself complete checkout, settle a folio, or authorize a room release.
- Support Arabic and English and accessible responsive browser experiences.
- Do not require a native mobile app.

## 5. Folio review and financial readiness

- Present authorized staff with a read-only view of the guest folio status, balance, recent postings, pending charges, and payment status from Reservations & Front Office and Finance.
- Highlight charges that may require verification, such as room charges, F&B, minibar, laundry, transport, facilities, events, or other approved services.
- Allow staff to request clarification or correction from the module that owns the charge.
- Distinguish unposted expected charges, posted charges, disputed items, invoices, payments, deposits, refunds, and outstanding balances.
- Do not invent or post charges from this module.
- Do not treat a payment initiation, payment authorization, or pending transfer as settled funds unless the authoritative payment workflow confirms it.
- Partial payments, split tender, third-party payer arrangements, credits, refunds, and invoice issuance remain governed by Reservations & Front Office and Finance & Accounting.
- Do not automatically close a financial folio merely because the guest has checked out.

## 6. Checkout and payment separation

- The operational checkout status and financial settlement status must remain separate.
- A guest may complete operational checkout while a permitted balance remains outstanding, subject to company policy and required authorization.
- A guest may settle an account before physically departing; payment completion does not itself mark the guest checked out.
- Display any outstanding balance or unresolved payment status to authorized staff and route it to Finance for handling.
- Any exception to normal settlement requirements must follow the configured approval matrix.
- Final checkout confirmation and reservation/stay status transition remain in Reservations & Front Office.
- Financial posting, payment capture, refunds, reconciliation, and folio closure remain with their authoritative workflows.
- Record references to the relevant checkout and financial events for traceability.

## 7. Late checkout and departure exceptions

- Allow guests or staff to submit late-checkout requests.
- Eligibility, availability, extra fees, complimentary extensions, and approval rules remain governed by Reservations, Revenue & Rate Management, Housekeeping, and the configured approval matrix.
- Distinguish requested, reviewed, approved, declined, and actually completed late checkout.
- Support exceptions such as delayed departure, room extension, disputed folio, missing payment confirmation, room damage report, lost property, transport delay, and unresolved guest complaint.
- Route each exception to the authoritative operational or financial module.
- Do not automatically extend reservations, change rates, waive charges, or promise late checkout based solely on a request.

## 8. Room inspection and housekeeping handover

- Notify Housekeeping of expected and actual departures through the authoritative integration.
- Display inspection, cleaning, maintenance, and readiness status from Housekeeping & Room Readiness.
- Support configurable departure inspection checklists and property-specific handover notes where owned by the relevant operational workflow.
- Allow staff to report suspected damage, missing items, minibar discrepancies, or maintenance issues with supporting references.
- Do not treat an unverified observation as a confirmed charge or guest liability.
- Route lost property to Guest Lost & Found Management.
- Route defects to Asset & Maintenance Management.
- Room cleaning and readiness transitions remain in Housekeeping; room inventory and availability remain in Reservations.
- A room must not become sellable merely because checkout has been recorded.

## 9. Departure services and coordination

- Coordinate luggage assistance, transport, valet vehicle retrieval, parking exit, accessibility assistance, and other approved departure services.
- Route transfer requests to Transportation & Fleet and parking/valet requests to Parking & Valet.
- Route accessibility-related assistance to Guest Accessibility & Special Assistance Management.
- Route guest service requests to their owning operational modules.
- Display confirmed arrangements and request statuses only from reliable source workflows.
- Do not create duplicate vehicle, trip, parking, equipment, or service records.

## 10. Guest documents and checkout summary

- Allow authorized staff or systems to provide approved folio summaries, invoices, receipts, and other departure documents through secure channels.
- Documents must originate from the authoritative Finance or Reservations workflow.
- Distinguish a folio preview, statement, tax invoice, receipt, and payment confirmation; do not label one as another.
- Document format, tax content, legal invoice requirements, and delivery rules must be jurisdictionally validated.
- Use secure access controls and avoid exposing financial documents to unauthorized recipients.
- Document storage and retention follow Central Document & Records Management and Finance policies.
- Do not generate or alter accounting or tax documents independently in this module.

## 11. Post-stay communication and follow-up

- Support approved post-stay messages, thank-you communication, survey invitations, and follow-up tasks.
- Guest feedback surveys and responses belong to Guest Feedback Surveys & Voice of the Guest.
- Complaints and unresolved service failures belong to Guest Complaint & Service Recovery Management and CRM.
- Guest relationship history and communication preferences remain in CRM.
- Loyalty points and benefits remain in Loyalty & Guest Rewards Management.
- Marketing campaigns and promotional eligibility remain in Sales & Marketing and Revenue & Rate Management.
- Use only approved channels and guest preferences; do not assume a messaging provider.
- Do not automatically add guests to marketing lists or infer marketing consent from completion of a stay.

## 12. Reporting and dashboards

Provide permission-aware reports for:
- Expected and actual departures by property and period.
- Departure preparation status and outstanding tasks.
- On-time, early, and late departures using approved definitions.
- Late-checkout requests, approvals, and outcomes.
- Folio readiness and unresolved balance references.
- Operational checkout completion versus financial settlement status.
- Room inspection and cleaning handover status.
- Departure assistance and transport request fulfilment.
- Checkout exceptions and reasons.
- Post-stay survey invitations and responses from the authoritative survey module.

Business Intelligence & Executive Reporting owns official KPI definitions and portfolio reporting. Reports must not conflate operational checkout, room readiness, folio closure, and payment settlement.

## 13. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Reservation, stay status, checkout, and room inventory | Reservations & Front Office |
| Folios, payments, refunds, invoices, and accounting | Finance & Accounting and Reservations & Front Office |
| Rates, late-checkout fees, and commercial terms | Revenue & Rate Management |
| Guest portal and stay access | Guest Portal & Digital Concierge |
| Guest identity and communication preferences | Guest Relations & CRM |
| Room inspection, cleaning, and readiness | Housekeeping & Room Readiness |
| Room defects and damage maintenance | Asset & Maintenance Management |
| Lost property and custody | Guest Lost & Found Management |
| Transfers and vehicles | Transportation & Fleet Management |
| Parking and valet | Parking & Valet Management |
| Accessibility assistance | Guest Accessibility & Special Assistance Management |
| Guest surveys and post-stay feedback | Guest Feedback Surveys & Voice of the Guest |
| Complaints and service recovery | Guest Complaint & Service Recovery Management |
| Loyalty points and benefits | Loyalty & Guest Rewards Management |
| Private documents and retention | Central Document & Records Management |
| Official KPI definitions and reports | Business Intelligence & Executive Reporting |

This module owns departure preparation, guest-facing departure guidance, coordination tasks, and the consolidated departure experience. It must not duplicate or mutate authoritative reservation, folio, payment, room, or service records.

## 14. Permissions, privacy, and audit

- Enforce authorization server-side for every guest and staff view, action, export, and integration.
- Apply least privilege and property-scoped access.
- Restrict financial summaries and guest documents to authorized recipients and roles.
- Collect only information needed to coordinate departure.
- Protect documents and attachments using private storage and approved access controls.
- Record changes to expected departure, exception decisions, approvals, and material handovers.
- Apply approved retention, deletion, legal-hold, and data-subject request procedures.
- Do not expose one guest's folio, documents, or departure information to another guest or unauthorized payer.
- Treat guest-submitted content as untrusted input.

## 15. User experience and delivery

- All departure preparation, staff checkout coordination, and guest-facing post-stay experiences are part of the same responsive Web Application.
- Guests use the existing Guest Portal & Digital Concierge through desktop, tablet, or mobile browsers.
- Staff use role-based interfaces in the same application.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide Arabic/English, RTL/LTR, accessible forms, clear status indicators, and mobile-friendly interactions.

## 16. Explicit exclusions

- A replacement for Reservations & Front Office checkout and stay-status transactions.
- A replacement for Finance folios, payment processing, settlement, reconciliation, refunds, or invoice issuance.
- Automatic folio closure or payment settlement based on guest departure.
- Automatic damage charges, minibar charges, or guest-liability determinations.
- Independent late-checkout pricing, reservation extensions, or fee waivers.
- A duplicate housekeeping, lost-property, transport, parking, CRM, complaint, or survey workflow.
- Unapproved messaging, payment, or document-delivery provider integrations.
- A separate native mobile application.

## 17. Open decisions for later validation

- What pre-checkout reminder timing and guest communication rules should apply?
- Which folio checks are mandatory before operational checkout?
- Under what approved conditions may checkout complete with an outstanding balance?
- Which roles may approve late checkout, fee waivers, and exceptions?
- What are the property-specific key/card return and room inspection procedures?
- Which room inspection findings require immediate escalation?
- How should disputed charges and pending bank transfers be handled at departure?
- Which document types may be delivered digitally and to whom?
- Which post-stay messages and surveys are approved, and through which channels?
- What operational SLAs and departure KPIs should be adopted?

These remain open; this decision does not invent settlement rules, legal invoice requirements, late-checkout fees, response targets, or provider choices.

## 18. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production guest/financial data access, payment or messaging integrations, invoice generation, or deployment. Those require separate planning, finance/legal/privacy/security review, and explicit approval.
