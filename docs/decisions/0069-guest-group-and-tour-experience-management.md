# 0069 — Guest Group & Tour Experience Management

- **Status:** Approved product decision
- **Decision area:** Guest experience and property operations
- **Scope:** Company-wide governance with property-level planning and execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide a coordinated operational workspace for the on-property experience of tour groups, leisure groups, and other organized guest parties. The module helps properties prepare for group arrivals, coordinate itineraries and shared services, respond to group-specific needs, and hand off operational changes to the authoritative hotel modules.

This is an experience and operations module. It is not a replacement for group sales, contracts, pricing, room inventory, or the reservation system.

## 2. Operating model

- Head Office may define shared standards, templates, reporting, and oversight across the portfolio.
- Each property plans and executes its own group experience according to its facilities, staffing, local operating procedures, and approved permissions.
- A group may span multiple properties or dates, but each property's operational responsibilities and guest access remain explicitly scoped.
- Authorized central staff may coordinate cross-property activity without receiving unrestricted access to every guest record or transaction.
- The module supports tour groups, leisure groups, corporate/incentive groups, educational groups, and other configurable categories without hard-coding a single tour operator model.

## 3. Group experience workspace

For each operational group experience, provide a coordinated workspace containing, as permitted:

- Group reference and display name, category, organizer and authorized contact references.
- Linked corporate account, agency, partner, event, group booking, reservation, and property references.
- Planned arrival/departure windows and operational milestones.
- Participating properties, date ranges, group size estimates, and confirmed participant counts.
- Assigned property coordinator and responsible departments.
- Current operational status, outstanding tasks, exceptions, and handover notes.
- A timeline of significant changes and accountable actions.

The module must reference authoritative records rather than creating duplicate guest, company, contract, reservation, or financial masters.

## 4. Participant and rooming coordination

- Display approved participant lists and rooming-list references from Group & Corporate Booking and Reservations.
- Support controlled operational annotations such as arrival sequence, group sub-team, accessibility coordination flag, or itinerary assignment when there is a legitimate operational need.
- Support bulk operational views and imports only through approved, validated interfaces.
- A rooming-list row is not itself a confirmed reservation, room assignment, identity verification, or check-in.
- Participant changes must be handed to the owning booking/reservation workflow and confirmed there before being treated as authoritative.
- Restrict participant-level personal data to staff who need it for their assigned duties.
- Do not collect passport, identity-document, health, or other sensitive details in this module merely for convenience.

## 5. Arrival and departure coordination

- Coordinate expected group arrival and departure windows, arrival waves, meeting points, luggage handling requests, and welcome arrangements.
- Provide operational checklists for reception, housekeeping, transportation, security, and other assigned teams.
- Track readiness and exceptions without overriding the actual room-readiness or reservation state.
- Early arrival, late departure, room allocation, check-in, check-out, and folio settlement remain governed by Reservations & Front Office and the relevant source modules.
- Actual vehicle, driver, and trip assignments remain owned by Transportation & Fleet Management.
- Changes to arrival plans must be timestamped, attributed, and communicated to affected operational teams through approved workflows.

## 6. Itineraries, tours, and activities

- Create and maintain group itineraries with date, time window, location, description, responsible coordinator, participant scope, and operational status.
- Support scheduled visits, on-property activities, recreation, dining sessions, meetings, excursions, and transfer milestones.
- Allow itinerary templates and property-specific variations with version history.
- Track planned, confirmed, changed, completed, cancelled, and missed activities as distinct states where applicable.
- Record participant attendance only where operationally necessary and authorized.
- Communicate schedule changes to authorized coordinators and relevant teams.
- Do not imply live location tracking of guests, tour guides, or staff.
- External tours and providers must be linked to approved Partner & Vendor records and applicable contracts/insurance/compliance checks.

## 7. Meals and shared services

- Coordinate group meal schedules, expected covers, service windows, seating requests, dietary/allergen information where necessary, and special service arrangements.
- Food preparation, menus, pricing, recipes, food safety, POS orders, and outlet operations remain owned by Food & Beverage Management.
- A meal plan or itinerary entry does not itself create a POS sale, consume inventory, or post a charge to a guest folio.
- Coordinate shared services such as luggage handling, housekeeping priorities, recreation slots, conference spaces, and guest assistance through their respective source modules.
- Capacity and availability must be confirmed by the module that owns the relevant resource.

## 8. Transport and movement coordination

- Coordinate requested group transfers, pickup windows, passenger estimates, meeting points, and itinerary dependencies.
- Transportation & Fleet Management remains authoritative for vehicles, drivers, dispatch, trip execution, mileage, and transport costs.
- External transport operators are managed through Partner & Vendor Relationship Management and relevant Legal/Procurement controls.
- Do not create a parallel dispatch system or claim a transfer is confirmed until the responsible transport workflow confirms it.

## 9. Group communications and coordination

- Provide operational communication notes, announcements, task handoffs, and change notifications for authorized internal teams and designated group coordinators.
- Guest-facing communications must use approved channels and respect CRM communication preferences, consent, and privacy notices.
- Do not assume an email, SMS, WhatsApp, voice, or messaging provider.
- Do not expose internal notes, other guests' information, commercial terms, or staff-only operational details to group participants.
- Message delivery status must not be represented as read or acknowledged unless the channel reliably provides that evidence.

## 10. Group requests, issues, and service recovery

- Record and route group-level requests to the appropriate operational owner.
- Where an issue concerns an identifiable guest, create or link the authoritative CRM complaint/service case rather than duplicating it.
- Group-level incidents and safety matters must be routed to Security & Safety and other responsible modules.
- Track owner, priority, due time, current status, dependencies, and resolution handoff.
- Compensation, refunds, discounts, complimentary services, and financial adjustments require the relevant Revenue, Reservations, Finance, and approval workflows.
- The group experience module cannot approve or post financial adjustments by itself.

## 11. Operational tasks and handovers

- Support reusable checklists and task templates by group type, property, and journey stage.
- Assign tasks to authorized employees, departments, or service teams with due windows and escalation rules.
- Record completion evidence and exceptions without treating a checkbox as proof of a regulated inspection or financial approval.
- Support shift handovers and a concise operational briefing for the next responsible team.
- Preserve who changed the plan, what changed, when it changed, and why when a reason is required.
- Approval workflows and authority thresholds are governed by the central approval framework; no thresholds are invented here.

## 12. Guest privacy and access control

- Apply server-side authorization at company, property, department, group, and record scope.
- Show only the minimum participant information needed for the user's task.
- Keep organizer access separate from guest access and internal staff access.
- Do not reveal one participant's booking, folio, contact details, preferences, or complaints to another participant.
- Apply retention, deletion, legal-hold, and data-subject request rules through Information Security & Privacy Management and Legal Affairs.
- Sensitive dietary, accessibility, or health-related notes require necessity, restricted access, and appropriate handling; avoid detailed medical records.
- Audit access to sensitive group and participant information and important operational changes.

## 13. Reporting and performance

Provide operational reporting such as:

- Groups arriving, in-house, departing, and completed by property and period.
- Planned versus actual group size and itinerary completion.
- Task readiness, overdue tasks, and operational exceptions.
- Group service requests and resolution handoffs.
- Meal, activity, venue, and transport coordination status using source-module data.
- Guest feedback and complaint trends linked from CRM and Guest Feedback Surveys.
- Partner/service performance linked from Partner & Vendor Management.

Official KPI formulas, targets, aggregation, and executive reporting are governed by Business Intelligence & Executive Reporting. Reports must distinguish estimates, plans, confirmed records, and actual outcomes.

## 14. Integrations and source-of-truth boundaries

- **Group & Corporate Booking:** group enquiries, room blocks, rooming lists, negotiated booking arrangements.
- **Reservations & Front Office:** confirmed reservations, room inventory, room assignments, check-in/out, guest folios.
- **Revenue & Rate Management:** rates, packages, discounts, restrictions, and commercial terms.
- **CRM:** guest identity, contact preferences, service cases, complaints, and guest relationship history.
- **Transportation & Fleet:** dispatch, vehicles, drivers, trips, and transport execution.
- **Food & Beverage:** menus, outlets, meal orders, dietary/allergen operational controls, and food service execution.
- **Events & Conference:** event enquiries, venue bookings, event run sheets, and conference operations.
- **Guest Facilities & Recreation:** activity catalogue, facility schedules, capacity, and activity bookings.
- **Guest Portal & Digital Concierge:** approved guest-facing itinerary and service information.
- **Partner & Vendor Management / Legal / Procurement:** external operator relationships, qualification, contracts, and procurement.
- **Finance:** authoritative charges, invoices, deposits, payments, refunds, and accounting.
- **Security & Safety:** incidents, safety plans, and security operations.
- **Business Intelligence:** official KPI definitions and portfolio reporting.

Integrations must use documented APIs/events, scoped authorization, idempotency, audit, and reconciliation where relevant.

## 15. Explicit exclusions

This module does not:

- Replace Group & Corporate Booking, Reservations, Revenue, CRM, or Finance.
- Create or confirm room reservations, allocate sellable inventory, or modify confirmed rates.
- Operate a public tour marketplace or sell third-party tours independently.
- Replace transportation dispatch or external tour-operator systems.
- Automatically charge guests, settle folios, issue refunds, or approve compensation.
- Perform continuous guest/staff location tracking.
- Create a separate mobile application.
- Assume a messaging, tour, ticketing, mapping, payment, or channel provider.
- Authorize external sharing of guest data or production integrations.
- Authorize database schema, migrations, implementation, or production data access.

## 16. Open decisions for later discovery

- Which group categories and operational templates are required for the pilot property?
- Which roles may view participant lists and group-level contact details?
- What minimum participant fields are required for day-to-day operations?
- How should rooming-list changes be synchronized and reconciled with Reservations?
- Which itinerary and attendance workflows are in initial scope?
- What group coordinator access, if any, should be provided through the existing Guest Portal?
- Which guest communication channels are approved, and what consent/opt-out rules apply?
- How should group meal and activity capacity be confirmed across source modules?
- Which operational KPIs and service-level targets should BI define?
- What are the retention periods for group operational records and participant lists?
- Which partner and regulatory checks apply to external tour operators and transport providers?

## 17. Approval boundary

This decision approves the product scope and intended behavior of Guest Group & Tour Experience Management only. It does not approve implementation, schema design, migrations, production integrations, external data sharing, vendor selection, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
