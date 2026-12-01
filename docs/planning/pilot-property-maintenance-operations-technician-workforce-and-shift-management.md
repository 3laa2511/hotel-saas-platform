# Pilot Property Maintenance Operations, Technician Workforce & Shift Management

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property maintenance operations, internal technicians, supervisors, on-call coverage, and external service providers  
**Related decisions:** 0004 (approval governance), 0005 (employee records and role assignments), 0006 (employee lifecycle), 0007 (attendance), 0008 (shifts and scheduling), 0009 (payroll), 0015 (asset and maintenance), 0016 (procurement and suppliers), 0017 (inventory), 0019 (housekeeping and readiness), 0021 (safety/security), 0022 (reservations/front office), 0023 (finance), 0026 (facilities), 0039 (employee self-service), 0043 (BI), 0045 (security/privacy), and the pilot defect, inspection, and preventive maintenance decisions.  
**Product surface:** One responsive browser-based Web Application; no native mobile application.  
**Scope boundary:** Operating model and governance design only. No implementation, schema, migration, production Supabase change, live work assignment, employee schedule modification, deployment, or launch is authorized.

## 1. Purpose

Define how the pilot property organizes maintenance personnel, receives and dispatches work, plans shifts and on-call coverage, manages handovers, coordinates external providers, and measures operational performance.

The model must provide reliable coverage without confusing attendance with competence, assignment with authorization, work completion with verification, or maintenance urgency with financial approval.

## 2. Operating principles

1. **One accountable work owner:** Every active maintenance work order has an accountable owner/team and a clear next action.
2. **Competence-based assignment:** A person is assigned only work within their verified skills, training, authorization, and availability.
3. **Safety before speed:** Emergency response and safe-work requirements override productivity targets and routine queue order.
4. **Shift-aware planning:** Work allocation respects approved shifts, rest rules, working-time policy, handover, and on-call arrangements.
5. **No invisible work:** Calls, walk-ups, emergency interventions, and external-provider jobs must be recorded or reconciled into the authoritative maintenance record.
6. **Source-of-truth discipline:** Maintenance (0015) owns work orders and maintenance history; HR owns employee records and attendance; Finance owns payroll and financial posting; Inventory owns parts transactions.
7. **Separation of duties:** Request, approval, execution, verification, and financial authorization remain distinct where policy requires.
8. **Human accountability:** Automated recommendations may assist dispatch but cannot approve hazardous work, certify competence, authorize spending, or close safety-critical work without required human action.
9. **Privacy and proportionality:** Workforce monitoring is limited to legitimate operational needs; no covert tracking or continuous personal location surveillance is assumed.
10. **No native app:** Staff, supervisors, and providers use the same responsive browser-based Web Application on desktop, tablet, or mobile browsers.

## 3. Maintenance workforce model

The pilot property should define the required roles according to its actual scale and systems. Suggested functional roles include:

- **Maintenance Manager / Head:** accountable for the maintenance service, resource plan, escalations, and operational performance.
- **Maintenance Supervisor / Dispatcher:** reviews incoming work, triages, assigns work, monitors queues, coordinates shifts, and manages handovers.
- **Discipline Lead:** provides technical oversight within a domain such as electrical, HVAC, plumbing, carpentry, or general building maintenance.
- **Technician:** performs authorized work within documented competence.
- **Facilities Operator:** monitors and operates assigned building systems within approved procedures and authorization.
- **Safety Officer / Safety Representative:** coordinates safety controls and incident escalation within the role's authority.
- **Storekeeper / Parts Coordinator:** manages spare-part availability and issues through Inventory (0017), not a duplicate maintenance stock ledger.
- **External Specialist / Contractor:** performs contracted tasks within verified qualifications, approved scope, and access conditions.
- **Independent Verifier / Inspector:** checks work outcomes where risk, policy, or specialist requirements demand independence.

One employee may hold multiple functional assignments only when permitted by the approved role and separation-of-duties policy. The platform must not infer technical competence from a job title.

## 4. Workforce and competence register

Employee identity and employment status remain owned by HR (0005/0006). Maintenance should reference the employee record and maintain the operational competence information required for task assignment, including:

- Functional discipline and skill categories.
- Verified qualifications, licenses, and authorizations where applicable.
- Training and competency assessment references.
- Permitted task/equipment scope and explicit exclusions.
- Valid-from and expiry dates where relevant.
- Required supervision level.
- Permit-to-work authorization where applicable.
- Tool/equipment authorization where applicable.
- Emergency response training where relevant.
- Last verification date and verifying authority.
- Restrictions, suspension, or expired authorization status.

Evidence should be verified by an authorized role. A certificate upload alone does not prove validity, authenticity, or scope. Expired, suspended, unverified, or out-of-scope competency must prevent assignment to tasks that require it, subject to approved emergency procedures.

Sensitive employee records and qualification documents are access-controlled and retained under approved HR and privacy policies.

## 5. Work intake and dispatch queue

Maintenance requests may originate from:
- Guest-room or public-area defects.
- Housekeeping reports.
- Preventive maintenance plans.
- Facilities monitoring and inspections.
- Safety/security incidents.
- Staff requests and supervisor rounds.
- Supplier or specialist recommendations.
- Management-approved projects or refurbishment work.

All requests should enter a controlled intake path and be converted to, or linked with, an authoritative Maintenance (0015) work order. Capture:
- Source and request reference.
- Property and precise work location/asset.
- Description and supporting evidence.
- Guest/employee safety implications.
- Severity and priority references from the approved matrix.
- Room occupancy/access constraints where authorized.
- Service interruption or operational impact.
- Required discipline and competence.
- Dependencies, parts, permits, and specialist needs.
- Requester and time received.

The dispatcher checks completeness, duplicates, existing work orders, and whether immediate escalation is required. Emergency reports must be acted on immediately under property procedures; they must not wait in a routine queue.

## 6. Dispatch and assignment rules

Assignment should consider:
1. Safety severity and approved work priority.
2. Required skill, license, authorization, and supervision.
3. Technician availability and current workload.
4. Shift coverage, rest periods, and on-call commitments.
5. Location and travel between work areas, where operationally relevant.
6. Required parts, tools, permits, and access arrangements.
7. Guest occupancy, room access, quiet hours, and business interruption.
8. Dependencies, specialist attendance, and work sequencing.
9. Continuity and the value of assigning the same technician for complex work, where appropriate.

The system may recommend a technician or team, but a designated dispatcher/supervisor remains accountable for assignment and exceptions. Do not use a simplistic “nearest technician” rule as a substitute for competence, safety, and workload checks.

Assignment records should include owner/team, assigned person, assignment time, expected response window if formally configured, acceptance status, and reassignment history. Declined or unaccepted assignments must remain visible with a reason and next owner.

## 7. Shift planning and coverage

Shift planning follows the approved workforce and HR rules in Decision 0008. The maintenance schedule should support:
- Fixed, rotating, split, overnight, and variable shifts where used by the property.
- Discipline-based coverage requirements.
- Supervisor/dispatcher coverage.
- Planned leave, training, rest days, and approved absences.
- Handover overlap where the operation requires it.
- Weekends, public holidays, seasonal demand, and special events.
- Minimum coverage determined by an approved operational assessment, not an invented platform default.

The pilot must define who is responsible for maintenance coverage during each operating period and how unresolved issues transfer to the next shift.

A published shift is not proof that an employee attended. Attendance is recorded through HR's approved attendance process; payroll uses HR/Finance source records rather than inferred maintenance task timestamps.

## 8. On-call and after-hours response

If the pilot requires after-hours coverage, approve a documented on-call rota with:
- Primary and backup contact/role.
- Covered disciplines and escalation scope.
- Start/end times and handover.
- Contact and acknowledgement method.
- Escalation if the primary person is unavailable.
- Authority to initiate emergency response and call specialist services.
- Rules for call-out recording and compensation through HR/Payroll policy.
- Clear distinction between being on call, being contacted, responding, and attending site.

Do not assume an individual technician is qualified for every emergency. Where a required specialist is unavailable, the on-call person follows the emergency escalation and protective-action procedure rather than attempting work outside their competence.

No personal phone number or private contact detail should be exposed beyond authorized operational roles.

## 9. Work execution and status management

A work order should support clear execution states such as:
- New / awaiting triage.
- Triaged.
- Awaiting assignment.
- Assigned.
- Accepted.
- Scheduled.
- In progress.
- Paused / blocked.
- Awaiting parts.
- Awaiting guest access or room release.
- Awaiting specialist/provider.
- Awaiting approval.
- Awaiting verification.
- Completed pending closure.
- Closed.
- Cancelled with reason.
- Reopened.

The exact state model must align with the authoritative Maintenance module and must not create a competing work-order lifecycle in workforce scheduling.

For each work session, record only operationally necessary details: performer, start/stop or time entry as policy requires, task performed, result, measurements, parts references, blockers, evidence, and handover notes. Time entries are not automatically payroll-approved hours.

Pauses and blockers must have a reason, responsible party, and next action. Work cannot be marked completed merely because the shift ended or the technician was reassigned.

## 10. Shift handover and continuity

Every shift handover should identify:
- Open emergency and high-priority work.
- Work in progress and current safe state.
- Rooms/areas under restriction or awaiting authorized release.
- Outstanding permits, isolations, barriers, and safety controls.
- Work awaiting parts, access, approvals, or specialists.
- Due/overdue PM tasks and missed inspections.
- External providers expected on site.
- Equipment shutdowns or operational dependencies.
- Guest-impacting work and authorized communication status.
- Named receiving owner and acknowledgement.

The outgoing team remains responsible for handing over known hazards and unfinished work until the receiving role acknowledges transfer under the property procedure. Handover does not erase the prior team's actions or transfer technical authorization automatically.

## 11. External service providers and contractors

External providers are managed through Procurement/Supplier Management (0016), Legal (0035), and the relevant technical owner. Before work begins, verify as applicable:
- Provider identity and approved supplier status.
- Individual technician identity.
- Competence, license, qualification, and scope.
- Contract, purchase order, and approved work scope.
- Insurance, permits, and site induction where required.
- Access window, escort, guest privacy, and security conditions.
- Tools, equipment, calibration evidence, and materials.
- Subcontractor approval and responsibility.
- Completion report, test evidence, and warranty details.

An external provider's completion report does not automatically satisfy internal verification, independent inspection, or statutory certification requirements. The responsible technical owner decides what further acceptance evidence is needed.

Provider attendance and invoice submission must not automatically create payment or accounting entries. Finance remains authoritative.

## 12. Parts and tools coordination

Maintenance personnel may request parts/tools against a work order. Inventory (0017) owns stock reservation, issue, return, and adjustment. Procurement (0016) owns sourcing and purchase workflow. Finance (0023) owns financial commitments, invoice, and posting.

Record parts shortages, substitutions, returns, and unserviceable tools through the appropriate source module. Critical work must not be falsely marked complete because a part was unavailable. Substitutions that could affect safety, performance, warranty, or compliance require technical approval.

## 13. Room access, guest protection, and coordination

Maintenance dispatch must coordinate with:
- Reservations / Front Office (0022) for availability, occupancy, and reservation protection.
- Housekeeping (0019) for cleaning, room readiness, and access coordination.
- Guest Communications / Guest Relations for authorized guest notices.
- Safety/Security (0021) for access control, hazards, and incident response.
- Facilities (0026) for building-system outages and shared-area impacts.

Access to occupied rooms must follow approved property policy, guest notice/consent rules, emergency exceptions, and privacy safeguards. Work orders must not expose unrelated guest details.

Any room/area restriction and release is a separate authorized operational decision. Existing reservations and in-progress stays must be protected. Technician completion does not automatically mark a room clean, ready, available, or safe for occupancy.

## 14. Performance, response, and workload management

The pilot may measure:
- Time from request received to triage.
- Time to assignment acceptance.
- Response and restoration times against approved service levels.
- Workload by discipline, shift, property area, and priority.
- Work orders completed, verified, reopened, blocked, or overdue.
- PM completion and deferral.
- First-time fix rate, repeat callouts, and rework.
- Specialist/provider attendance and quality.
- Parts-related delay and downtime.
- Handover completeness and unresolved work transferred.
- Safety incidents and near misses through the authoritative safety process.

Definitions and reporting rules belong to Business Intelligence (0043). Targets must be approved separately and must account for work complexity, shift coverage, provider dependency, and risk.

Do not rank technicians solely by number of closed tickets or speed. Such metrics can reward premature closure, unsafe shortcuts, or avoidance of complex work. Performance assessment should balance quality, safety, verification, reliability, teamwork, and appropriate documentation.

## 15. Attendance, time recording, and payroll boundaries

- HR (0005–0010) owns employee records, shifts, attendance, leave, and payroll inputs.
- Maintenance owns work assignment, work execution history, and operational task records.
- A maintenance task's timestamps or self-reported effort are not, by themselves, proof of attendance or approved payable hours.
- Overtime, call-out allowance, travel, standby, and compensation follow approved HR/Payroll policy and authorization.
- Payroll and accounting postings remain in their authoritative modules.

Avoid duplicate timekeeping or a shadow payroll process inside Maintenance.

## 16. Permissions, audit, and privacy

Use server-side, property-scoped permissions and effective-dated role assignments. Record who created, triaged, assigned, accepted, reassigned, paused, resumed, completed, verified, closed, cancelled, and reopened work, with time and reason where relevant.

Do not:
- Give a technician permission to approve their own restricted expenditure by default.
- Let a dispatcher certify technical competence.
- Let a supervisor bypass mandatory specialist evidence.
- Permit silent deletion or rewriting of work history.
- Introduce continuous GPS tracking, covert monitoring, or audio recording as a default workforce feature.

Any future location-aware dispatch must be separately justified, proportionate, transparent, privacy-reviewed, and explicitly approved.

## 17. Operational exceptions and escalation

The pilot must define procedures for:
- No qualified technician available.
- Multiple simultaneous emergencies.
- Primary on-call person unreachable.
- Parts unavailable for safety-critical work.
- Provider cancellation or failed attendance.
- Work blocked by occupied-room access.
- Shift ending while hazardous work is in progress.
- Failed verification or repeated failure.
- Work discovered outside the approved scope.
- Platform outage and manual work-order reconciliation.

In each case, the issue remains visible with an accountable owner, safe interim state, next action, and escalation route. No workflow timeout may auto-approve, auto-close, or downgrade risk.

## 18. Pilot governance prerequisites

Before operational adoption, approve:
- Actual maintenance team structure and role assignments.
- Required disciplines and competence matrix.
- Shift coverage and handover responsibilities.
- On-call requirements and compensation policy, if applicable.
- Dispatch rules and escalation contacts.
- Work-order status model aligned with Maintenance (0015).
- External provider onboarding and site-access rules.
- Room-access and restriction/release coordination.
- Attendance and payroll boundaries.
- Service-level definitions and balanced performance indicators.
- Training and manual fallback procedures.

These are governance prerequisites, not evidence that a staffing model or maintenance operation has been implemented.

## 19. Explicit exclusions and authorization boundary

This decision does not authorize:
- Hiring, termination, employee reassignment, or changes to live staff shifts.
- Creation or assignment of live work orders.
- Changes to attendance, payroll, compensation, or supplier contracts.
- Technical work, inspections, repairs, or emergency dispatch.
- Numeric staffing ratios, SLA targets, or compensation rates.
- Database schemas, migrations, application code, automations, integrations, or production Supabase changes.
- Production deployment or pilot launch.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, usable on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
