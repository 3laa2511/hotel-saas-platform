# 0031 — Events and Conference Management

**Status:** Approved  
**Decision date:** 2026-11-30  
**Project:** Hotel SaaS Platform  
**Scope:** One operating company managing multiple properties  
**Interface model:** One responsive Web Application; no separate native mobile app

## 1. Decision

The platform will include a centralized **Events & Conference Management** module. Head Office provides governance, shared standards, portfolio visibility, and cross-property reporting. Each property manages the day-to-day planning and delivery of its own events, venues, teams, and services within its assigned authority.

The module supports conferences, meetings, weddings, celebrations, exhibitions, corporate functions, banquets, and other configurable event types. The catalogue must be configurable rather than hard-coded to a fixed list of event formats.

## 2. Venue and space management

- Maintain a property-aware catalogue of venues: conference halls, meeting rooms, ballrooms, outdoor spaces, gardens, terraces, and other bookable event spaces.
- Record venue dimensions, layouts, capacity by setup style, facilities, accessibility information, operating restrictions, and relevant equipment.
- Support configurable layouts such as theatre, classroom, boardroom, U-shape, banquet, reception, and custom arrangements.
- Model availability by date/time, setup and teardown buffers, maintenance closures, and temporary restrictions.
- Prevent conflicting confirmed bookings for the same venue/time, with concurrency-safe availability checks.
- Support combined or subdivided spaces only where the property defines valid configurations and rules.
- Keep venue operational readiness distinct from event booking status.

## 3. Event lifecycle and booking

- Support enquiries, leads, tentative holds, proposals/quotations, option deadlines, confirmed bookings, planning, in progress, completed, cancelled, and closed states as configured.
- A venue hold is temporary and must have an expiry or review deadline; it does not itself confirm an event.
- Confirmation requires the configured approvals and contractual/deposit conditions, where applicable.
- Support individual and multi-day events, recurring sessions, multiple venues, setup/teardown windows, and linked event schedules.
- Record the organizer/client, contracting party, event owner, contacts, expected and actual attendance, event purpose, and source.
- Support corporate clients, agencies, and third-party organizers without assuming that the organizer, contracting party, attendee, and payer are the same person.
- Preserve the agreed commercial terms and event version; later catalogue or price changes must not silently rewrite a confirmed quotation or contract.
- Manage amendments, cancellations, postponements, no-shows, deposits, refunds, and cancellation charges through configurable policy and approval workflows.
- Maintain a complete timeline and audit history of changes, approvals, communications, and operational milestones.

## 4. Proposals, quotations, contracts, and packages

- Prepare itemized proposals for venue rental, setup, equipment, catering, accommodation packages, staffing, production, and additional services.
- Support configurable event packages, inclusions, optional add-ons, and negotiated corporate terms.
- Record quotation versions, validity periods, exclusions, service conditions, payment schedules, and approval status.
- Generate or attach contracts and supporting documents through the central Document Management module.
- Track client acceptance, signatures or external signature evidence, amendments, deposits, and outstanding obligations.
- Pricing, discounts, taxes, service charges, and accounting treatment remain governed by Revenue & Rate Management and Finance; this module must not introduce competing financial rules.
- Do not assume a specific tax regime, e-signature provider, payment gateway, or legally binding electronic-signature process.

## 5. Event planning and execution

- Provide an event workspace with run sheets, schedules, milestones, task lists, owners, deadlines, dependencies, and status.
- Plan venue setup, furniture, staging, audiovisual equipment, lighting, signage, décor, internet access, and other event requirements.
- Record room layouts and setup instructions, including approved diagrams or attachments.
- Coordinate internal departments and external suppliers, including Housekeeping, F&B, Security, IT, Facilities, Transportation, and Procurement.
- Track rehearsals, setup checks, readiness inspections, handover, live-event issues, teardown, and post-event closeout.
- Support event-day operational notes and controlled change requests.
- Provide role-appropriate views for event coordinators, venue teams, department leads, and central management.

## 6. Catering, hospitality, and guest accommodation

- Coordinate menus, meal sessions, coffee breaks, buffet service, banquet orders, dietary requirements, and agreed guest counts with Food & Beverage Management.
- Use F&B's menu, recipe, inventory, outlet, order, and production records as the source of truth; do not duplicate those operational ledgers here.
- Record dietary and allergen-related requirements with appropriate access controls and confirmation workflows; never imply that a note alone guarantees allergen safety.
- Link accommodation blocks, room allocations, and guest reservations to the Reservations module where needed.
- Distinguish included package entitlements from separately chargeable services.
- Support attendee lists and registration/check-in workflows with data minimization and controlled access.

## 7. Equipment, staffing, and supplier coordination

- Reserve equipment and resources with availability checks, allocation, return, and condition records.
- Reuse Asset Management records for owned equipment and Facilities records for spaces; do not create duplicate asset registers.
- Coordinate internal staff assignments, roles, shifts, contractors, and external service providers.
- Validate required staff qualifications or permissions where applicable.
- Link external supplier requests, quotations, purchase orders, and receipts to Procurement & Supplier Management.
- Record delivery, setup, service completion, damage, missing items, and supplier performance evidence.
- Track event-specific operational costs and commitments while Finance remains the accounting source of truth.

## 8. Attendee registration and access

- Support configurable registration lists, invitations, RSVP status, check-in, attendance, badges, and authorized guest lists.
- Allow controlled imports and exports with validation and audit history.
- Support QR or barcode check-in as an optional browser-based capability; no dedicated mobile app is required.
- Coordinate restricted-area access and event security with Security & Safety Management.
- Collect only the personal data needed for the event, define access and retention rules, and avoid exposing attendee lists to unauthorized staff or other clients.
- Do not assume public ticket sales, a public event marketplace, or third-party ticketing integrations.

## 9. Event finances and closeout

- Track quotations, approved budgets, deposits, payment milestones, additional charges, discounts, refunds, supplier commitments, and event cost estimates.
- Distinguish quoted value, contracted value, invoiced amount, revenue recognized, cash received, deposits held, refunds, and outstanding balance.
- Link invoices, receipts, payments, and ledger postings to Finance; do not treat an event status or a zero displayed balance as proof that funds have been captured or reconciled.
- Support post-event reconciliation of agreed services against actual delivery and approved additional charges.
- Provide event-level profitability views only from reconciled, properly classified financial data and documented allocation methods.
- Require configured approvals for discounts, complimentary services, write-offs, refunds, and commercial amendments.

## 10. Reporting and portfolio oversight

Provide property and central reporting for:
- Enquiries, conversion, tentative holds, confirmed events, cancellations, and lost business.
- Venue utilization, capacity utilization, booking conflicts, and downtime.
- Event calendar, pipeline, upcoming operational workload, and readiness.
- Attendance: expected versus actual.
- Revenue and financial measures with clear definitions and source-system links.
- Catering and service mix, resource utilization, supplier performance, and event feedback.
- Event profitability where Finance data and allocation methodology support it.

Central dashboards must respect property, department, and role-based access boundaries.

## 11. Integrations and ownership boundaries

- **Reservations & Front Office:** accommodation blocks, guest reservations, room allocations, and folio links where applicable.
- **Revenue & Rate Management:** approved venue/service pricing, packages, promotions, and commercial terms.
- **Finance & Accounting:** deposits, invoices, payments, refunds, receivables, supplier costs, and accounting entries.
- **Food & Beverage:** menus, banquet orders, production, service, and consumption.
- **Procurement & Supplier Management:** supplier sourcing, quotations, purchase orders, and receipts.
- **Inventory & Warehouse:** consumables and stock movements through the existing inventory ledger.
- **Asset & Maintenance:** equipment register, availability, maintenance, and condition.
- **Housekeeping & Laundry:** room/venue readiness, cleaning, linen, and event turnover.
- **Security & Safety:** event risk planning, access, incidents, and emergency arrangements.
- **IT & Communications:** connectivity, audiovisual/network support, and event technology.
- **Transportation & Fleet:** guest, staff, and equipment transport where relevant.
- **Guest Relations & CRM / Sales & Marketing:** client history, leads, communications, campaigns, and feedback.
- **Document Management:** proposals, contracts, floor plans, permits, and event records.

Each connected module remains the source of truth for its own records. Integrations must use stable references and idempotent operations where financial or inventory effects are involved.

## 12. Access, approvals, and audit

- Apply central and property-level scopes consistently with the approved authorization model.
- Separate event coordination, quotation preparation, commercial approval, contract approval, payment handling, and financial posting according to configured separation-of-duties rules.
- Apply approval workflows and thresholds from the central approval framework; no monetary thresholds are invented in this decision.
- Preserve event, quotation, contract, schedule, attendee-list, and operational change history.
- Restrict sensitive attendee, client, contract, and financial information to authorized roles.
- Temporary access and overrides must be scoped, time-limited where appropriate, and audited.

## 13. Application and device model

All event management functionality will be delivered through the same responsive Web Application used by the rest of the platform. Staff may use desktop computers, tablets, or mobile browsers. There will be no separate iOS or Android application and no app-store distribution requirement.

## 14. Explicit exclusions and assumptions not approved

This decision does not authorize or assume:
- A public event marketplace or self-service ticketing business.
- A dedicated mobile application.
- A specific payment gateway, e-signature vendor, ticketing provider, email/SMS provider, or badge-printing hardware.
- Automatic pricing, automatic discounts, or unapproved financial postings.
- A particular tax, licensing, safety, or legal regime.
- Production system access, integrations, deployments, schema changes, or database migrations.

## 15. Open questions for later design

- Which properties have event venues, and what are their current capacities and layouts?
- Which event types and package structures are required in the pilot property?
- What are the rules for venue holds, expiry, deposits, cancellation, postponement, and confirmation?
- Which roles approve quotations, contracts, discounts, complimentary services, and refunds?
- Which equipment is owned, leased, or supplied by vendors?
- Are registration, QR check-in, badges, and attendee self-service required in the first release?
- What attendee/client data is necessary, and what are the retention and consent requirements?
- Which local legal, fire-safety, food-safety, accessibility, and licensing requirements apply?
- How should event budgets, shared costs, revenue recognition, and profitability be defined with Finance?
- Are external ticketing, signature, communication, payment, or event-production integrations needed later?

## 16. Implementation boundary

This is a product and domain decision only. It does not authorize implementation, database schema or migration changes, production data access, provider selection, or deployment. Those require separate design, explicit approval, and controlled implementation planning.
