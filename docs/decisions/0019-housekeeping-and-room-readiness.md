# Decision 0019 — Housekeeping and Room Readiness Management

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0005 (employee accounts and role assignments), 0007 (attendance and biometric integration), 0008 (flexible shifts and scheduling), 0014 (central document management), 0015 (asset and maintenance management), 0017 (inventory and warehouse management), 0018 (food and beverage operations).

## Context

Housekeeping is responsible for cleaning, inspecting, preparing, and maintaining guest rooms and designated public areas. Its work directly affects room readiness, Front Office operations, guest experience, maintenance coordination, linen and amenity consumption, and the ability to honor reservations and room assignments.

The company needs a consistent portfolio-wide operating model while allowing each property to configure its room types, staffing, checklists, service standards, and local workflows.

## Decision

Adopt an integrated Housekeeping capability for every property. The entire hotel platform, including Housekeeping, will be delivered as one responsive web application. No separate native mobile application will be developed for attendants, supervisors, or other hotel staff.

Employees may access role-appropriate web screens through a browser on desktop computers, tablets, or mobile phones. Mobile-sized browser screens are responsive web interfaces, not a separate mobile app or app-store distribution.

### 1. Web-only product and access model

- All platform capabilities are delivered through the same web application and shared identity, authorization, navigation, and audit model.
- Provide responsive, touch-friendly web interfaces for room attendants, supervisors, inspectors, and managers.
- Staff use a browser on available property devices; no native Android or iOS application is required.
- Do not make app-store publication, mobile-app installation, or a separate mobile codebase a dependency for Housekeeping.
- Apply authentication, role-based access, property scope, session controls, and server-side authorization to all web actions.
- Support camera/photo upload and other browser capabilities only where the browser and device permit them and property policy allows.
- Any future installable PWA enhancement is optional and requires a separate decision; it must not become a prerequisite for the web application.

### 2. Room status and readiness lifecycle

- Maintain an operational housekeeping status for each room, separate from its reservation/occupancy status and maintenance availability.
- Support configurable states including clean / ready for inspection, inspected / ready for guest, dirty / checkout cleaning required, cleaning in progress, waiting for inspection, cleaning rejected / re-clean required, stayover service due or completed, Do Not Disturb / service refused, and out of service / blocked for maintenance.
- The property may configure additional statuses and transition rules while retaining consistent reporting categories.
- Record each status change with actor, timestamp, source, and reason where applicable.
- A room must not be represented as guest-ready merely because cleaning was marked complete when inspection is required by policy.
- Keep housekeeping readiness distinct from reservation availability, room assignment, check-in, and check-out states.

### 3. Task creation and assignment

- Generate housekeeping tasks from events such as check-out, scheduled stayover service, guest requests, room inspections, and supervisor instructions.
- Allow authorized staff to create ad hoc tasks for rooms, floors, public areas, and other configured locations.
- Assign tasks to employees or teams based on property, floor, zone, shift, workload, and qualifications where configured.
- Support task priorities, due times, estimated duration, instructions, and dependencies.
- Allow reassignment and escalation with an auditable history.
- Provide web-based daily task boards and workload views for supervisors.
- Do not assume fixed room-cleaning quotas or durations; properties configure operational targets.

### 4. Attendant and supervisor web workflows

- Room attendants access a browser-based task list showing their assigned work, necessary room context, checklists, priorities, and instructions.
- Attendants can start, pause, complete, and report tasks, with timestamps and optional notes.
- Authorized staff can report missing items, damage, maintenance issues, guest requests, and service exceptions.
- Allow photo attachments through the browser where supported and permitted, using private storage and appropriate access controls.
- Supervisors use web dashboards to monitor progress, inspect rooms, reject work with reasons, and reassign tasks.
- The interface must be usable on desktop, tablet, and mobile browser viewports, with touch-friendly controls and minimal unnecessary navigation.
- Do not imply continuous employee location tracking. Any location-based controls require separate configuration and approval.

### 5. Cleaning checklists and inspections

- Support configurable checklists by room type, service type, property, and task category.
- Checklist items may cover bedroom, bathroom, surfaces, amenities, minibar checks, safety observations, and other property-defined standards.
- Support required and optional checklist items, completion evidence, notes, and exception reasons.
- Provide web-based inspection workflows for supervisors, including pass, fail, re-clean, and escalation outcomes.
- Preserve checklist and inspection versions so historical tasks can be interpreted against the standard that applied at the time.
- Allow targeted inspections, spot checks, and scheduled quality audits.
- A failed inspection reopens or creates the required corrective task without erasing the original work history.

### 6. Guest requests and service preferences

- Receive and track requests such as extra towels, pillows, toiletries, extra bed setup, cleaning time preferences, and other property-defined services.
- Link requests to the relevant in-house stay and room while limiting guest data shown to housekeeping staff.
- Support request priorities, assignment, status, fulfillment time, and service notes.
- Respect Do Not Disturb and service-refused instructions, with an auditable way to record attempted or deferred service.
- Escalate unresolved or urgent requests to the appropriate supervisor or Front Office team.
- Avoid exposing sensitive guest notes unless necessary for safe and appropriate service.

### 7. Linen, laundry, and uniforms

- Track linen and reusable textile categories such as sheets, pillowcases, towels, bathrobes, and other property-defined items.
- Support issue, return, transfer, laundry dispatch, laundry receipt, damaged-item, missing-item, and write-off workflows.
- Track quantities by property, store, laundry location, and responsible party where useful.
- Support internal laundry operations and external laundry suppliers without requiring a specific vendor integration.
- Record outsourced laundry batches, quantities, expected return, received quantities, discrepancies, and supporting documents.
- Track uniforms and other reusable staff-issued items where enabled.
- Use the shared inventory ledger and item catalogue; do not maintain a conflicting independent stock balance.
- Detailed laundry costing and textile depreciation remain subject to finance policy.

### 8. Room amenities and consumables

- Define standard room amenity kits and replenishment rules by room type, guest category, stay type, or property policy.
- Track items such as toiletries, water, tea/coffee supplies, tissue, and other configured consumables.
- Allow attendants to record replenishment and exceptions through assigned web tasks or checklists.
- Link consumption and replenishment to inventory issues, with configurable recording and approval rules.
- Distinguish complimentary room amenities from minibar items that may be chargeable.
- Support stock requests and replenishment from property stores through the procurement and inventory workflows.

### 9. Public-area housekeeping

- Support schedules and tasks for lobbies, corridors, lifts, public restrooms, meeting spaces, recreational areas, and other configured zones.
- Allow periodic, event-driven, and ad hoc cleaning tasks.
- Support inspection checklists and issue reporting for public areas.
- Link discovered defects or hazards to Maintenance and the relevant safety/escalation process.
- Public-area tasks need not be represented as guest-room records.

### 10. Maintenance and room-out-of-service coordination

- Allow housekeeping staff to report defects, damage, missing fixtures, leaks, electrical issues, and other maintenance concerns.
- Create or link a maintenance request/work order using the Asset and Maintenance capability.
- Support configurable severity and escalation.
- Where a room is unsafe or unavailable, authorized staff may request an out-of-service/block status; final room inventory impact follows the designated approval and room-availability workflow.
- Housekeeping staff must not independently clear a maintenance block unless explicitly authorized and required maintenance clearance has been recorded.
- Preserve links between the housekeeping task, maintenance record, room, and resulting room-status change.

### 11. Front Office and reservation integration

- Synchronize housekeeping room readiness with the Front Office room-status view in near real time.
- Notify authorized reception staff when a room becomes inspected and ready for guest assignment/check-in.
- Notify housekeeping when a room checks out or when stayover service becomes due, subject to property rules and guest preferences.
- Allow Front Office to request priority cleaning for an arriving guest, early check-in, room move, or VIP preparation, subject to permissions and workload visibility.
- A housekeeping status alone must not check in a guest, check out a reservation, or change the financial state of a stay.
- Prevent race conditions where room readiness, assignment, and check-in updates occur concurrently; the authoritative room-availability workflow validates the final action.

### 12. Staffing, shifts, and performance

- Assign employees to housekeeping teams, floors, zones, and shifts using the Employee, Scheduling, and Attendance capabilities.
- Provide workload and task-completion views for supervisors through the web application.
- Report task completion times, inspection pass rates, re-clean rates, overdue tasks, and service-request response times.
- Interpret performance metrics in context of room type, task complexity, occupancy, staffing, and approved policies.
- Do not automatically apply disciplinary, payroll, or employment-status changes based on operational metrics.

### 13. Reporting and audit

- Provide reports by property, floor, room type, task type, employee/team, shift, and time period.
- Track room turnaround time, ready-room availability, overdue tasks, inspection outcomes, re-clean rates, linen discrepancies, amenity consumption, and maintenance referrals.
- Audit task assignments, status changes, checklist submissions, inspections, overrides, and room-readiness changes.
- Record actor, timestamp, reason, property, room/location, and linked business references.
- Preserve task and inspection history; do not silently delete completed operational records.

### 14. Initial delivery boundary

The initial implementation should prioritize:
- Responsive web-based housekeeping dashboards and attendant task views.
- Room status board and real-time readiness synchronization with Front Office.
- Task assignment, progress, and supervisor inspection.
- Configurable room-cleaning checklists.
- Guest requests and issue reporting.
- Basic linen, laundry, and amenity inventory workflows.
- Maintenance request integration.
- Operational reports and audit history.

No separate native mobile application is included in the initial release or assumed in the platform architecture.

## Consequences

- The company operates one web platform across departments and properties, avoiding separate mobile-app development and maintenance.
- Housekeeping employees can use existing desktop, tablet, or phone browsers according to device availability.
- Room readiness becomes visible to Front Office through shared operational records.
- Housekeeping, inventory, maintenance, HR, and reservations remain integrated without duplicating sources of truth.
- Responsive design, browser compatibility, and usability on smaller screens become explicit acceptance requirements.

## Open questions for later decisions

- Which room types, cleaning categories, and service standards are required at the pilot property?
- Which room transitions require mandatory supervisor inspection?
- What are the guest-service rules for stayover cleaning, Do Not Disturb, and declined service?
- Which linen/laundry workflows and stock controls are needed initially?
- Which room amenities are complimentary, and which minibar items are chargeable?
- Which devices and browsers are available to attendants and supervisors at each property?
- What level of offline resilience, if any, is needed for temporary network outages? The web-only decision does not itself authorize offline write workflows.
- What are the property-specific staffing targets, task priorities, and escalation rules?
