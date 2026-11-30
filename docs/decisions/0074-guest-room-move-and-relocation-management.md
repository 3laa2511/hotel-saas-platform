# 0074 — Guest Room Move & Relocation Management

- **Status:** Approved product decision
- **Decision area:** Guest room changes and relocation operations
- **Scope:** Company-wide governance with property-level execution
- **Product surface:** One responsive Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Coordinate the end-to-end operational process when an in-house guest must or wishes to move from one room or accommodation unit to another. The module manages the request, eligibility checks, approvals, readiness coordination, guest and staff handovers, access credential updates, and completion evidence while preserving Reservations & Front Office as the authoritative owner of room assignments and stay records.

## 2. Operating model

- Head Office may define portfolio-wide policies, reporting, and approval governance.
- Each property configures local room-move reasons, authorization rules, operational steps, and responsible teams.
- Moves may be guest-requested, staff-initiated, maintenance-driven, safety-driven, or required by an operational change.
- A move may be planned, urgent, or emergency-related; emergency response and safety procedures take precedence where applicable.
- The module supports room moves within a property. Cross-property relocation is coordinated with Reservations, Group & Corporate Booking, and the receiving property's workflows rather than treated as a simple room move.

## 3. Room-move request and reasons

Support a controlled request record containing:

- Guest and active-stay references from Reservations & Front Office.
- Current room and requested/target room references.
- Request source: guest, reception, housekeeping, maintenance, security, management, or another authorized source.
- Reason category and explanatory notes.
- Priority and urgency.
- Requested effective time and any guest constraints.
- Related complaint, maintenance work order, inspection finding, or incident references.
- Requesting employee and responsible coordinator.

Configurable reason categories may include guest comfort, room defect, cleanliness concern, noise, accessibility requirement, room-type mismatch, operational maintenance, safety concern, upgrade approved by policy, or property-initiated relocation. Sensitive reasons must be recorded minimally and access restricted.

## 4. Eligibility and alternative-room search

- Retrieve room availability, accommodation category, occupancy capacity, and sellability from Reservations & Front Office.
- Display candidate rooms that satisfy the active stay and property constraints.
- Consider room readiness from Housekeeping, out-of-order or maintenance status, accessibility features, and any relevant safety restriction.
- Distinguish available, reserved, occupied, dirty, cleaning, inspected, ready, out-of-order, and other configured states.
- Do not present a room as confirmed or assignable merely because it appears in a search result.
- Prevent double allocation through the authoritative reservation/inventory workflow and concurrency-safe confirmation.
- If no suitable room exists, allow the request to remain pending, be escalated, or be declined with a reason.

## 5. Approval and authorization

- Support configurable approvals based on move reason, room category, rate impact, property policy, urgency, and employee authority.
- Separate requester, reviewer, approver, and executor where required.
- Self-approval is prohibited by default, subject to the central approval framework.
- Emergency relocation may use an approved expedited procedure with mandatory reason capture and post-event review.
- A move request or approval does not itself modify room inventory or the reservation.
- Rate changes, upgrades, complimentary moves, compensation, and charge waivers require the relevant Revenue, Reservations, Finance, and approval workflows.
- No monetary thresholds or universal approval hierarchy are invented by this decision.

## 6. Destination-room preparation

- Coordinate cleaning, inspection, linen, amenities, and room preparation with Housekeeping.
- Link defects or technical issues to Asset & Maintenance Management.
- Where a quality inspection is required, link to Guest Room Inspection & Quality Assurance.
- Confirm the target room's readiness through the authoritative Housekeeping/Reservations workflow before final assignment.
- Support special preparation requests only where approved and operationally feasible.
- A preparation task being assigned or marked complete by an individual does not silently override the source room-readiness status.

## 7. Move execution and guest coordination

- Provide a step-by-step move checklist appropriate to the reason and property policy.
- Coordinate guest communication and preferred move timing through authorized reception/guest-relations staff.
- Record when the guest was informed, when the move began, and when the guest confirmed or staff verified completion, where appropriate.
- Coordinate luggage and belongings assistance with authorized staff.
- Record task ownership and handover without collecting unnecessary details about personal belongings.
- Support delayed, interrupted, declined, partially completed, and cancelled moves with clear reasons.
- Where a move is safety-related, restrict sensitive details and coordinate with Security & Safety.
- Do not mark a move complete until the authoritative room assignment and required operational steps are confirmed.

## 8. Reservation and room-assignment update

- Reservations & Front Office remains the single source of truth for the guest's assigned room and stay.
- The move workflow must submit a validated room-change operation to Reservations and record its confirmed result.
- Preserve the original room assignment, new room assignment, effective time, actor, reason, and source transaction.
- Keep a complete history of repeated room moves during the same stay.
- Handle concurrent room allocation and conflicting updates through the reservation system's transactional controls.
- A failed or uncertain update must be reconciled before another conflicting assignment is attempted.
- The module must not directly edit reservation tables or create a parallel room-assignment ledger.

## 9. Key and access credential coordination

- Trigger the authorized credential update workflow in Guest Room Key & Access Management after the room change is confirmed by Reservations.
- Issue access to the new room and revoke old-room access according to approved policy and lock-system confirmation.
- Track requested, accepted, completed, failed, and unknown credential operations distinctly.
- Do not claim old access has been revoked until the access-control system or authorized operator confirms it.
- Preserve the link between the stay, old room, new room, and credential operations.
- Emergency access handling follows Security & Safety and Guest Room Key & Access Management policies.

## 10. Folio, rates, and financial implications

- Preserve all existing folio charges and payment history through the room move.
- Room-rate changes, upgrade charges, discounts, complimentary moves, taxes, and compensation must be handled by Revenue & Rate Management, Reservations & Front Office, and Finance through approved workflows.
- Do not recalculate or rewrite previously posted folio entries merely because the room changed.
- If a move affects a package, rate plan, payer, or billing arrangement, create a review task for the authoritative owner.
- A move does not itself settle a folio, capture payment, issue refund, or alter accounting records.
- Financial adjustments must be traceable to the move request and the appropriate approval.

## 11. Related operational workflows

- **Housekeeping:** release, cleaning, preparation, amenities, and room status.
- **Maintenance:** defects, safety repairs, room equipment, and work orders.
- **Room Inspection & Quality Assurance:** required checks before accepting the destination room.
- **Guest Relations & CRM:** guest preferences, communication, complaint linkage, and service recovery.
- **Transportation & Fleet / Guest Arrival & Departure:** assistance or movement coordination where transport is needed.
- **Security & Safety:** safety-driven relocation, incident response, and restricted evidence.
- **Guest Room Key & Access:** credential issuance, old-room revocation, and access confirmation.
- **Guest Portal:** display approved room/stay information after authoritative confirmation.

Each source module remains authoritative for its own status and actions.

## 12. Exceptions and escalation

Support controlled handling for:

- No suitable destination room.
- Target room not ready at the planned time.
- Guest declines or postpones the move.
- Reservation update fails or returns an uncertain result.
- Access credential cannot be issued or revoked.
- Guest belongings or luggage assistance is delayed.
- Safety or maintenance issue prevents continued occupancy.
- Rate, package, or folio implications require review.
- Conflicting requests or duplicate move attempts.

Escalations must identify an accountable owner, priority, next action, and due time. Emergency cases follow the property's emergency procedures rather than ordinary service-level queues.

## 13. Reporting and audit

Provide operational reporting such as:

- Room moves by property, reason, room category, and period.
- Guest-requested versus property-initiated moves.
- Time from request to approval, destination readiness, and completed relocation.
- Moves delayed by room readiness, maintenance, or access credential issues.
- Repeat moves during a stay.
- Move requests awaiting approval or reconciliation.
- Related complaints, inspection findings, and maintenance incidents.
- Financial review tasks linked to moves, without duplicating Finance reporting.

Record request changes, approvals, room search results where material, reservation confirmation, key operations, handovers, completion, and exceptions. Official KPI definitions and executive reporting remain governed by Business Intelligence & Executive Reporting.

## 14. Privacy, security, and access control

- Enforce server-side authorization by company, property, department, active stay, room, and move record.
- Restrict access to guest details and sensitive move reasons to staff with an operational need.
- Do not expose the guest's new room assignment to unauthorized users or other guests.
- Preserve audit history for room assignment and access-control changes.
- Store any attachments privately with access checks and retention controls.
- Minimize personal and sensitive information in notes and notifications.
- Apply retention, legal hold, and data-subject rules through Information Security & Privacy Management and Legal Affairs.

## 15. Integrations and source-of-truth boundaries

- **Reservations & Front Office:** authoritative stay, room inventory, room assignment, room availability, and confirmed move operation.
- **Housekeeping:** cleaning, preparation, amenities, and room-readiness status.
- **Asset & Maintenance:** room defects, equipment assets, repairs, and work orders.
- **Guest Room Inspection & Quality Assurance:** inspection tasks, findings, and verification evidence.
- **Guest Room Key & Access Management:** room credentials, access updates, and revocation confirmation.
- **CRM / Guest Relations:** guest profile, preferences, complaints, and communication preferences.
- **Revenue & Rate Management:** rate plans, upgrades, restrictions, and commercial rules.
- **Finance:** folio accounting, payments, refunds, and approved financial adjustments.
- **Security & Safety:** incidents, emergency procedures, and restricted safety information.
- **Guest Portal & Digital Concierge:** guest-visible stay and room information after confirmation.
- **Business Intelligence:** official KPIs and portfolio reporting.
- **Integrations & API Management:** approved API/event delivery, idempotency, retries, and reconciliation.

## 16. Explicit exclusions

This module does not:

- Replace Reservations & Front Office or directly own room inventory and assignment.
- Guarantee a target room is available or ready without source-system confirmation.
- Change rates, packages, deposits, folios, payments, refunds, or accounting entries directly.
- Replace Housekeeping, Maintenance, Quality, Security, or Access Management workflows.
- Automatically revoke or issue physical/electronic keys without confirmed execution.
- Authorize entry into an occupied room or movement of guest belongings without approved procedures.
- Treat cross-property relocation as a simple in-property room move.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, or production data access.

## 17. Open decisions for later discovery

- Which move reasons and categories are required for the pilot property?
- Which roles may request, approve, execute, and verify a room move?
- Which moves require supervisor or central approval?
- What is the emergency relocation process and post-event review requirement?
- Which destination-room eligibility constraints must be enforced?
- How should the system handle room moves affecting room type, rate, package, payer, or group allocation?
- What exact sequence is required for destination readiness, reservation update, key re-encoding, and guest handover?
- How should luggage assistance and custody be documented?
- Which guest notifications and acknowledgements are appropriate?
- What reconciliation process is required when reservation or lock-system operations return uncertain results?
- Which reporting metrics and service targets should BI define after pilot observation?

## 18. Approval boundary

This decision approves the product scope and intended behavior of Guest Room Move & Relocation Management only. It does not approve implementation, schema design, migrations, production integrations, vendor selection, external data sharing, or production data access. Those require separate technical, security, legal, operational, and explicit user approvals.
