# 0055 — Group & Corporate Booking Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a specialized business workflow for negotiating, contracting, coordinating, and servicing group and corporate accommodation business across the company's property portfolio.

This capability complements, but does not replace, Reservations & Front Office, Revenue & Rate Management, Sales & Marketing, Finance & Accounting, or Partner & Vendor Relationship Management.

## 2. Supported business segments

The module may support configurable segments such as:
- Corporate companies and their authorized travel coordinators.
- Tour operators and travel agencies.
- Tourism groups and organized tours.
- Conference, event, and wedding room blocks.
- Project teams, contractors, and long-stay corporate guests.
- Governmental or institutional accommodation arrangements where approved.
- Other negotiated group business defined by the company.

A segment is a business classification, not a separate legal or tenant boundary.

## 3. Corporate account and group relationship references

- Link corporate customers, agencies, tour operators, and partner organizations to the authoritative CRM/partner records.
- Record authorized contacts and booking coordinators with scoped access.
- Capture account ownership, responsible sales representative, servicing property, and central oversight.
- Maintain relationship history and commercial notes with restricted visibility.
- Avoid duplicate organization, contact, supplier, or guest master records.
- Distinguish the contracting organization, booking coordinator, payer, and individual guests.

## 4. Group enquiries and proposals

- Capture group enquiries with requested properties, dates, room categories, room-night estimates, occupancy mix, meal/package needs, and special requirements.
- Record expected arrival/departure patterns, event links, transport needs, and service requirements where relevant.
- Track qualification, feasibility, quotation, negotiation, approval, and outcome.
- Produce versioned proposals with validity periods and clearly stated assumptions, inclusions, exclusions, taxes/fees where confirmed, and cancellation/deposit terms.
- Recheck availability and rates through Reservations and Revenue services before issuing or revising a proposal.
- Do not represent an enquiry or proposal as a confirmed booking.

## 5. Group room blocks and inventory handoff

- Coordinate room blocks for a group, corporate account, event, or agency.
- Specify property, accommodation category, dates, room quantities, occupancy assumptions, release dates, and applicable conditions.
- Support staged block changes and documented release of unused inventory.
- Create or amend actual inventory holds/blocks only through the authoritative Reservations workflow.
- Apply concurrency-safe availability checks and prevent double allocation.
- Distinguish requested allocation, proposed block, approved block, active reservation hold, confirmed bookings, released inventory, and consumed room nights.
- Do not silently convert an expired block into confirmed reservations.
- Any overbooking or inventory exception must follow the separately approved Reservations policy and approval workflow.
- Keep a traceable reference between the commercial group record and the Reservations-owned block.

## 6. Guest rooming lists and participant coordination

- Capture rooming lists for named guests, including arrival/departure, room sharing, room preferences, and approved special requirements.
- Support templates and controlled spreadsheet import/export with preview, validation, duplicate detection, and row-level error feedback.
- Track list versions and changes, who supplied them, and when they were accepted.
- Match named guests to existing guest profiles only with appropriate verification and permissions.
- Create or update individual reservations through Reservations workflows; never treat a rooming-list row alone as a confirmed reservation.
- Protect guest personal data and limit visibility to staff who need it.
- Support authorized coordinator access to submit lists or changes only through a controlled browser portal/workflow if later enabled.

## 7. Corporate contracts and negotiated terms

- Link commercial arrangements to Legal Affairs & Contract Management as the authoritative contract repository and lifecycle.
- Record operational references to contract version, effective dates, expiry, renewal, property scope, eligible room categories, blackout dates, allotments, release rules, minimum commitments, and negotiated service inclusions.
- Support rate schedules or references to Revenue & Rate Management rather than maintaining competing price logic.
- Capture agreed billing arrangements, credit terms, deposits, cancellation rules, and authorized booking channels as approved contract terms.
- Record exceptions and amendments through the applicable approval and legal workflows.
- Do not infer that a commercial proposal is a legally binding contract.
- Do not permit an agent to override contract terms or rates without the configured authority.

## 8. Pricing, availability, and commercial controls

- Revenue & Rate Management remains the authoritative source for rate plans, negotiated rates, restrictions, packages, promotions, and price governance.
- Reservations remains the authoritative source for availability, inventory, room blocks, reservations, and stay lifecycle.
- Group and Corporate Booking Management coordinates account-specific commercial context and requests.
- Confirmed reservation pricing must retain the applicable rate snapshot and terms; later contract or rate changes must not rewrite confirmed bookings retroactively.
- Support quote versioning, approval status, validity, and comparison against actual booking outcomes.
- Require authorized approval for discounts, complimentary rooms, special concessions, or deviations from agreed terms.
- Never invent default discount levels, minimum room quantities, release periods, or credit limits.

## 9. Deposits, guarantees, invoicing, and payment coordination

- Capture agreed deposit and guarantee requirements as commercial obligations and link them to Finance records.
- Support references to deposits, payment milestones, credit arrangements, invoices, credit notes, and outstanding balances.
- Finance & Accounting remains the source of truth for receivables, payables, invoices, payments, refunds, cash, and ledger postings.
- Distinguish the organization responsible for payment from the guests who stay.
- Support consolidated or individually allocated billing requests only through approved folio and Finance workflows.
- Do not mark an invoice or balance paid based solely on a coordinator's statement or a group record update.
- Do not create duplicate financial transactions or a parallel ledger.
- Payment providers, bank rails, tax rules, credit limits, and payment terms are not selected or authorized by this decision.

## 10. Group changes, cancellations, and operational servicing

- Track changes to dates, quantities, room categories, guest lists, occupancy, meal/package requirements, and special services.
- Record requestor, reason, requested effective date, approval, and downstream impact.
- Coordinate changes with Reservations, Revenue, Housekeeping, F&B, Events, Transportation, and other relevant property departments.
- Support partial release, partial cancellation, no-show handling, and group-level cancellation references.
- Apply cancellation fees, deposit forfeiture, and refunds only according to approved contract terms and authoritative Finance/Reservations workflows.
- Preserve the history of prior versions and accepted changes.

## 11. Sales ownership and account servicing

- Assign a central or property account owner and servicing team.
- Track follow-ups, meetings, site visits, proposals, negotiation milestones, renewal opportunities, and lost-business reasons.
- Link pipeline and campaign attribution to Sales & Marketing.
- Support handover from sales to reservations/front office and property operations after confirmation.
- Track service issues and relationship actions through Guest Relations & CRM or the appropriate source module.
- Do not duplicate the general sales pipeline or partner due-diligence processes.

## 12. Reporting and analytics

Provide permission-aware reporting such as:
- Group and corporate enquiry pipeline.
- Proposal volume, win/loss rate, and conversion.
- Contracted versus requested versus blocked versus booked room nights.
- Room-block pickup, utilization, release, and wash.
- Production by corporate account, agency, group, property, and sales owner.
- Average rate, ADR, revenue mix, and length of stay where source data supports them.
- Deposits, invoiced balances, aging, and collection status from Finance.
- Cancellation, no-show, and change patterns.
- Contract expiry and renewal exposure.
- Data completeness and reconciliation exceptions.

BI & Executive Reporting owns official KPI definitions, formulas, and executive scorecards. Booked, stayed/earned, invoiced, and collected values must remain distinct.

## 13. Security, privacy, and audit

- Enforce server-side access by company, property, department, account ownership, and assigned responsibility.
- Apply least privilege to corporate contacts, guest rooming lists, contract terms, and financial information.
- External coordinator access, if later approved, must be scoped to their organization and permitted groups only.
- Protect exports and downloads containing guest personal data.
- Record audit events for proposal changes, rate exceptions, block changes, rooming-list imports, approvals, contract references, and financial handoffs.
- Apply retention, privacy notices, lawful basis, data-subject rights, and legal holds under company policy and applicable law.
- Do not expose one corporate account's information to another account or unrelated partner.

## 14. Integrations and ownership boundaries

- Reservations & Front Office: availability, room blocks, individual reservations, guest stay lifecycle, and folios.
- Revenue & Rate Management: negotiated rates, rate conditions, restrictions, packages, and approvals.
- Sales & Marketing: corporate accounts, agencies, leads, pipeline, account ownership, and campaign attribution.
- Partner & Vendor Relationship Management: agency and partner relationship qualification and performance where applicable.
- Legal Affairs & Contract Management: contract drafting, approvals, versions, signatories, obligations, and legal notices.
- Finance & Accounting: deposits, invoices, receivables, payments, refunds, credit notes, and ledger.
- Events & Conference Management: event-linked room blocks and accommodation packages.
- Guest Relations & CRM: guest profiles, preferences, and service issues.
- BI & Executive Reporting: governed metrics and consolidated reporting.
- Integrations & API Management: any future external agency, GDS, OTA, or corporate booking-system connections after separate approval.

This module owns group/corporate commercial coordination records, not the source transactions owned by connected modules.

## 15. Application experience

- All internal workflows are provided through the same responsive Web Application.
- Support Arabic and English, RTL/LTR, accessible forms, and efficient spreadsheet-based rooming-list workflows.
- Optimize detailed contract, group, and rooming-list operations for desktop/tablet while retaining mobile-browser access for authorized users.
- No separate native mobile application or app-store distribution is included.
- Any future external corporate coordinator portal remains browser-based and requires a separate access and privacy design.

## 16. Explicit exclusions

- No replacement reservation or inventory engine.
- No duplicate CRM, partner master, contract repository, or finance ledger.
- No unapproved credit facility, payment integration, tax treatment, or automatic collections.
- No automatic discounting or rate changes.
- No assumption that a rooming-list entry is a confirmed reservation.
- No public marketplace for unrelated hotels or accommodation providers.
- No OTA, GDS, or agency integration selected or authorized.
- No native mobile application.
- No implementation, schema changes, migrations, production data access, or external data sharing authorized by this decision.

## 17. Open questions for later design

1. Which group and corporate segments are required in the pilot?
2. What minimum information qualifies a group enquiry?
3. Which roles may create, quote, approve, and confirm group business?
4. What are the rules for room-block size, expiry, release dates, and pickup monitoring?
5. Which negotiated-rate structures and contract clauses are used today?
6. What discount, complimentary-room, and exception approval matrix should apply?
7. What rooming-list file formats and required fields are common?
8. Which guest data may be shared with corporate coordinators or agencies?
9. What deposit, guarantee, credit, and billing arrangements are permitted?
10. How should group folios and third-party payer allocations be handled?
11. What cancellation, partial release, no-show, and amendment terms apply?
12. Which properties and departments participate in group servicing?
13. Are external coordinator portals or agency integrations required later?
14. What reports and KPI definitions are required by Sales, Revenue, Operations, and Finance?
15. What retention and privacy requirements apply to guest lists and corporate contacts?

## 18. Approval boundary

This decision approves the Group & Corporate Booking Management capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production data access, external booking integrations, credit facilities, payment processing changes, or external coordinator access. Those require separate technical, legal, privacy, security, commercial, and operational review and explicit approval.
