# Pilot Property Preventive Maintenance Strategy & Scheduling Governance

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property buildings, rooms, facilities, equipment, and maintainable assets  
**Related decisions:** 0004 (approval governance), 0015 (asset and maintenance management), 0016 (procurement and suppliers), 0017 (inventory and warehouses), 0019 (housekeeping and room readiness), 0021 (security and safety), 0022 (reservations and front office), 0023 (finance and accounting), 0026 (facilities and energy), 0038 (government relations and regulatory compliance), 0043 (business intelligence), 0116–0120 (room physical asset classification, verification, condition, refurbishment, and FF&E), and the pilot inspection governance decisions.  
**Product surface:** One responsive browser-based Web Application; no native mobile application.  
**Scope boundary:** Strategy and governance design only. No implementation, schema, migration, production Supabase change, work order creation, field maintenance, deployment, or launch is authorized.

## 1. Purpose

Define how the pilot property plans, schedules, performs, verifies, and improves preventive maintenance (PM) for maintainable assets and building systems.

Preventive maintenance is intended to reduce avoidable failures, protect guests and employees, preserve asset condition, support reliable operations, and provide traceable maintenance history. It complements, but does not replace, reactive maintenance, statutory inspections, specialist certification, condition assessments, or emergency response.

## 2. Core principles

1. **Asset-led maintenance:** PM applies to an identified maintainable asset, system, or defined asset group with a responsible owner and location.
2. **Evidence-based intervals:** Frequency and task requirements come from verified manufacturer guidance, qualified specialist advice, applicable legal/authority requirements, warranty/contract obligations, operating conditions, or formally approved engineering policy.
3. **No invented schedules:** The platform must not invent universal daily, monthly, quarterly, or annual intervals for equipment without a verified basis.
4. **Safety and competence:** Work is assigned only to personnel/providers competent and authorized for the task, with required permits, isolation, and safety controls.
5. **Execution is distinct from verification:** A technician's completion entry is not independent proof that the asset is safe or the maintenance outcome is acceptable.
6. **One authoritative work record:** Maintenance & Asset Management (0015) owns maintenance plans and work orders; linked modules retain their own source-of-truth records.
7. **Operational coordination:** Room restrictions, room availability, and housekeeping readiness remain separately owned decisions.
8. **Financial integrity:** Parts, labor, supplier commitments, invoices, and accounting postings are sourced from Inventory, Procurement, and Finance rather than duplicated in PM.
9. **Auditable history:** Schedule changes, deferrals, skipped tasks, failures, parts usage, completion, verification, and closure remain traceable.
10. **No automation that hides risk:** Overdue work must remain visible and cannot silently self-close, self-defer, or reduce a risk classification.

## 3. Scope and maintenance strategies

The pilot may use a combination of strategies, selected per asset and justified by evidence.

### 3.1 Time-based preventive maintenance
Tasks recur on an approved calendar interval, with the interval and start basis documented. Examples may include inspections or servicing where the manufacturer, specialist, authority, or approved policy specifies a time interval.

### 3.2 Usage-based maintenance
Tasks are triggered by a verified usage measure, such as operating hours, cycles, starts, or another equipment-specific counter. The source, reliability, reset behavior, and responsible person for the reading must be defined.

### 3.3 Condition-based maintenance
A task is triggered by an observed condition, threshold, trend, alarm, or inspection finding. The measurement method, threshold source, calibration needs, and response owner must be documented and approved by competent personnel.

### 3.4 Predictive maintenance
Trend analysis may suggest a likely failure or maintenance need. Predictive outputs are advisory until validated by a competent maintenance role. No model may autonomously certify safety, suppress mandatory maintenance, or close a work order.

### 3.5 Statutory, contractual, and specialist maintenance
Where an applicable authority, law, contract, warranty, or specialist requires a specific inspection or service, its verified requirement and evidence take precedence over generic PM planning. Applicability must be confirmed for the actual property and jurisdiction.

### 3.6 Corrective and emergency maintenance
Reactive repairs and emergency response are not preventive tasks. They remain maintenance work orders but may update the asset condition, trigger a review of the PM plan, or create a follow-up preventive action.

## 4. Asset eligibility and maintenance register

Before a PM plan is activated, the asset or maintainable system must be identified in the authoritative asset register (0015), or be linked to an approved facilities/system register where appropriate.

The maintenance register should capture, where applicable:
- Asset identifier and asset class under Decision 0116.
- Asset name, description, manufacturer, model, serial number, and criticality where known.
- Property, building, floor, room, zone, or plant location.
- System relationship, parent/child asset, and dependencies.
- Installation, commissioning, acquisition, and warranty dates where verified.
- Responsible department and accountable asset owner.
- Operating status and maintenance status, kept distinct from room readiness.
- Maintenance strategy and approved plan references.
- Required skills, permits, tools, consumables, and spare parts.
- Supplier/service contract references and support contacts.
- Manuals, approved procedures, certificates, and inspection evidence.
- Data confidence, verification date, and missing information.

Do not create duplicate asset identities in PM, Inventory, Facilities, or Finance. A stock item is not automatically a maintainable asset; consumables and spare parts remain under Inventory (0017), while durable maintainable assets remain under Asset Management (0015).

## 5. Criticality and maintenance prioritization

Asset criticality should be assessed using documented criteria appropriate to the property, including:
- Life safety and emergency function.
- Guest and employee safety.
- Legal or authority obligation.
- Impact on essential services and business continuity.
- Number of rooms/areas or operations affected.
- Failure consequences, detectability, and available redundancy.
- Environmental or property-damage consequence.
- Availability of competent repair resources and replacement parts.

Criticality is an asset/system planning attribute; it is not the same as the severity of a current defect or the priority of a specific work order. The three must remain separate.

Criticality categories, scoring, and approval authority must be defined by the pilot's competent engineering/safety owners. No universal numeric risk score or threshold is set here.

## 6. Preventive maintenance plan structure

Each approved PM plan should define:
- Plan identifier, title, version, and status.
- Property and asset/system coverage.
- Maintenance strategy and reason for selection.
- Source of interval or trigger, including document/version/reference.
- Recurrence rule, start date, due basis, and time zone where relevant.
- Usage counter or condition measurement source, if applicable.
- Task checklist and approved procedure.
- Competency/authorization requirements.
- Estimated duration and safe work prerequisites, where established.
- Tools, materials, and spare parts.
- Required permits, isolation, access, and guest-protection arrangements.
- Required test, evidence, and verification criteria.
- Responsible department, plan owner, and approver.
- Dependencies, blackout periods, and operational constraints.
- Escalation rules and approved grace/deferral policy, if any.
- Review date and conditions that require plan reassessment.

Plan versions must be retained. Changing a frequency or task does not rewrite prior maintenance history or retroactively change previously issued work orders.

## 7. Scheduling and work order generation

The PM scheduler should translate approved plans into due work. The conceptual lifecycle is:

1. Plan drafted.
2. Technical review and source verification.
3. Approval where required.
4. Plan activated.
5. Upcoming task forecast.
6. Work order generated or scheduled.
7. Resource and access planning.
8. Work assigned.
9. Work performed.
10. Completion evidence submitted.
11. Verification/review performed.
12. Work order closed or returned for further action.

The PM plan is the recurring instruction; each generated work order is a distinct execution record. Work orders must carry a reference to the plan version and due occurrence that created them.

Scheduling must account for:
- Property operating hours and access constraints.
- Guest occupancy, check-in/check-out, and quiet periods.
- Room and facility availability.
- Technician skills, authorization, shifts, and workload.
- Specialist/provider availability.
- Parts and material availability.
- Required permits, shutdown windows, and dependencies.
- Seasonal or operating conditions where relevant.

Do not automatically schedule disruptive work in occupied guest spaces without authorized access and guest-protection arrangements.

## 8. Work order content and execution

A preventive work order should include:
- Linked asset/system and PM plan occurrence.
- Task scope, checklist, procedure, and version.
- Due date or trigger evidence from the approved plan.
- Priority and asset criticality references, kept distinct.
- Assigned technician/team/provider and competence check.
- Estimated duration and required parts/tools.
- Access, permit, isolation, and safety requirements.
- Related work orders and dependencies.
- Completion result, readings, measurements, and units where relevant.
- Parts used and inventory references.
- Labor/time records under approved policy.
- Defects discovered, photos/reports, and follow-up actions.
- Performer declaration and completion time.
- Verification requirement and verifier.

If additional defects are discovered, link or create a separate issue under the approved defect workflow. Do not silently expand the work scope beyond authorization, especially where safety, cost, procurement, or guest impact changes.

## 9. Competence, permits, and safe work

The inspection governance and specialist assessment decision applies to PM work as well.

Before execution, confirm:
- The assigned person/provider is competent and authorized for the task.
- Required training, licenses, permits, and certificates are valid and within scope.
- Safe work method and equipment instructions are available.
- Required isolation, lockout, access control, barriers, and guest protection are planned.
- Tools and test equipment are suitable and calibrated where required.
- Work can be performed without exposing guests, staff, or contractors to uncontrolled hazards.

The platform must not provide hazardous technical instructions or encourage unqualified staff to perform electrical, gas, fire-system, lift, structural, confined-space, working-at-height, or other specialist work.

## 10. Parts, materials, suppliers, and cost boundaries

- Inventory & Warehouse (0017) owns spare-parts stock, reservations, issues, returns, and stock adjustments.
- Procurement & Supplier Management (0016) owns sourcing, purchase orders, supplier selection, and procurement workflow.
- Finance & Accounting (0023) owns commitments, invoice processing, payments, cost allocation, and accounting entries.
- Asset & Maintenance (0015) owns the maintenance requirement, work order, and asset maintenance history.

A work order may request or reference required parts and services, but it must not create duplicate stock balances, purchase ledgers, supplier invoices, or accounting postings.

Substitutions must be approved by the responsible technical owner where specification, warranty, safety, or performance could be affected. Actual parts consumption should be recorded against the authoritative inventory transaction.

## 11. Overdue work, deferrals, and missed maintenance

A PM task becomes overdue according to its approved plan and due basis. The platform should show the original due date/trigger, current status, responsible owner, and time overdue.

Deferral must require:
- A documented reason and risk assessment.
- Proposed revised date/trigger.
- Temporary controls or operating restrictions where needed.
- Approval by the role authorized under the pilot policy.
- Reassessment of legal, warranty, safety, and operational consequences.
- A visible history of original and revised due dates.

No automatic deferral, due-date reset, closure, or deletion is allowed because a task is inconvenient, parts are unavailable, or a provider has not responded.

A missed mandatory or safety-critical maintenance task must be escalated under the approved policy. The platform must not decide by itself whether continued operation is safe; that decision belongs to the competent and authorized technical/safety authority.

## 12. Failure discovered during preventive maintenance

If a PM task discovers a defect or failure:
1. Record the finding and immediate protective actions.
2. Classify severity and priority under the approved issue matrix.
3. Link or create the authoritative corrective maintenance work order.
4. Escalate safety-critical conditions immediately.
5. Consider whether the PM plan, interval, checklist, or asset criticality needs review.
6. Preserve the PM task result even if corrective work is created.
7. Require appropriate verification before declaring the issue resolved.

A completed PM task does not prove that all discovered defects have been corrected.

## 13. Verification and closure

Work completion and work verification must remain distinct.

Verification may include:
- Checklist review and evidence completeness.
- Functional test within the verifier's competence.
- Measurements against an approved source/limit.
- Independent technical inspection where required.
- Specialist report or certificate where required.
- Confirmation that guards, panels, covers, barriers, and affected areas are safely restored by authorized personnel.
- Confirmation that follow-up defects are separately recorded and assigned.

The verifier must record identity, competence/authorization where relevant, time, method, outcome, evidence, and limitations. For high-risk or controlled work, the verifier should be independent of the performer where policy requires.

Closing a work order does not automatically change asset operational status, room availability, housekeeping readiness, or guest reservation state.

## 14. Room access, downtime, and operational coordination

Maintenance scheduling must coordinate with:
- Reservations / Front Office (0022) for room inventory availability and reservation protection.
- Housekeeping (0019) for cleaning, room presentation, and readiness.
- Facilities (0026) for shared utilities and building-system shutdowns.
- Safety/Security (0021) for hazards, access control, and incident response.
- Guest Journey/Communications processes where authorized guest notices are needed.

If work requires a room or area to be restricted, the authorized operational workflow must record scope, reason, start time, review condition, and release authority. Existing reservations and in-progress stays must be protected. PM completion alone cannot reopen the room.

## 15. Schedule governance and change control

A PM plan may be changed only through a controlled process:
- Identify the reason (manufacturer update, specialist recommendation, recurring failure, operating condition, regulation/authority instruction, asset modification, or approved risk review).
- Assess effect on safety, warranty, compliance, cost, resource demand, and operations.
- Obtain technical and other approvals required by policy.
- Version the plan and preserve prior versions.
- Define how already-issued work orders are treated.
- Communicate changes to affected teams and providers.
- Record effective date and next review date.

No user may reduce a mandatory maintenance frequency or remove a required task solely to improve dashboard performance or reduce workload.

## 16. Reporting and performance measures

Business Intelligence (0043) owns KPI definitions, calculations, access, and data freshness. Useful measures may include:
- PM compliance against approved due occurrences.
- Upcoming and overdue work by property, asset class, department, and criticality.
- Deferrals, reasons, approvals, and accumulated overdue duration.
- Planned versus reactive maintenance workload.
- Repeat failures and defects discovered during PM.
- First-time verification pass rate and rework.
- Asset downtime and room/area operational impact, sourced from authoritative modules.
- Parts availability and maintenance-related stock-outs.
- Maintenance cost and supplier cost, sourced from Finance.
- Asset history completeness and missing source documentation.

Metrics must distinguish scheduled, generated, assigned, started, completed, verified, deferred, cancelled, and overdue tasks. No performance targets or thresholds are implied by this document.

## 17. Pilot implementation-readiness prerequisites

Before operational use, the pilot owner should confirm:
- A verified asset and maintainable-system register.
- A list of actual systems present at the property.
- Manufacturer manuals, specialist recommendations, legal/authority obligations, and warranty requirements gathered where applicable.
- A competent technical owner for each maintenance domain.
- Approved PM plans with traceable interval/trigger sources.
- Technician/provider competence and authorization records.
- Inventory, procurement, and Finance linkage procedures.
- Room access, shutdown, restriction, and release coordination.
- Deferral, escalation, verification, and plan-change approvals.
- Training and manual fallback for platform unavailability.

These are readiness conditions, not evidence that a maintenance programme has been implemented or that any asset is safe.

## 18. Explicit exclusions and authorization boundary

This decision does not authorize:
- Creation or activation of live maintenance plans or work orders.
- Physical maintenance, testing, inspection, or repair.
- Invented maintenance intervals, legal schedules, or SLA targets.
- Changes to asset, stock, supplier, financial, room, or reservation records.
- Database schemas, migrations, application code, automations, integrations, or production Supabase changes.
- Production deployment or pilot launch.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, usable on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
