# Pilot Property Maintenance Operational Readiness, Handover & Service Continuity

**Status:** Approved product and operational-design decision  
**Scope:** Pilot-property planning; portfolio-compatible  
**Decision date:** 2026-11-30  
**Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define how a property proves that its maintenance function, people, assets, records, suppliers, procedures, and escalation arrangements are ready to operate—and how safe, accountable service continues through staff changes, shift changes, outages, emergencies, and operational handovers.

This decision extends the approved maintenance planning set. It does not authorize implementation, procurement, field execution, production configuration, or launch.

## 2. Design principles

- Readiness is evidence-based, explicitly assessed, and approved by accountable roles; it is not inferred from a completed checklist.
- Safety, legal obligations, and protection of guests and staff take precedence over convenience, speed, or ordinary budget controls.
- Every open task, defect, hazard, restriction, and commitment retains an accountable owner during handover.
- Temporary/manual procedures are controlled, time-bounded where practical, reconciled into authoritative records, and never treated as an undocumented parallel system.
- Continuity arrangements are proportionate to service criticality and the actual capabilities of the property.
- A system outage must not cause duplicate work, lost approvals, fabricated completion, or silent changes to room availability.
- Evidence must be attributable, dated, relevant, protected, and retained under approved policy.

## 3. Operational readiness domains

The pilot readiness assessment covers, at minimum:

1. **People and accountability:** named maintenance lead and deputies, supervisory coverage, technician roster, approved competencies, emergency contacts, escalation authority, and clear role boundaries.
2. **Workforce coverage:** approved shifts, overnight/on-call coverage where required, leave and absence contingencies, shift handover arrangements, and HR/attendance source records.
3. **Assets and critical systems:** verified asset and equipment register, criticality classification, location and responsible owner, maintenance plans, known defects, warranty/contract details where available, and specialist dependencies.
4. **Work control:** approved work-order lifecycle, triage and priority rules, assignment, permits/isolation controls where applicable, completion evidence, independent verification where required, and closure authority.
5. **Parts, tools and access:** essential spares availability, controlled stock issues, tool condition and custody, access arrangements, specialist equipment, and escalation for unavailable items.
6. **Suppliers and contractors:** approved supplier records, contract and insurance evidence where required, competence checks, authorized scope, site access, supervision, and emergency contact routes.
7. **Safety and emergency response:** known hazards, emergency procedures, isolation/escalation arrangements, fire/life-safety dependencies, restricted areas, and competent specialist support.
8. **Records and information:** current SOPs, drawings/manuals where available, asset histories, permits, certificates, contact lists, maintenance logs, and controlled access to records.
9. **Technology and communications:** availability of the web application, user access, devices, connectivity assumptions, support contacts, and tested outage procedures.
10. **Finance and procurement:** approved spending authority, emergency purchasing route, budget ownership, supplier commitments, and correct links to Procurement and Finance.
11. **Guest and room coordination:** coordination with Front Office, Reservations, Housekeeping, Security, and relevant departments for room access, guest privacy, restrictions, and safe return to service.
12. **Performance and assurance:** readiness findings, open risks, corrective actions, overdue items, test evidence, and formal acceptance.

## 4. Readiness gates and outcomes

Readiness is assessed through documented gates rather than a single unqualified pass:

- **Gate A — Governance established:** accountable owner, deputies, authority matrix, escalation paths, and required departmental interfaces are approved.
- **Gate B — People and capability ready:** staffing coverage and competence evidence are checked; gaps have explicit controls and owners.
- **Gate C — Assets and work control ready:** critical assets, known defects, maintenance plans, work-order controls, and specialist dependencies are sufficiently verified for the agreed pilot scope.
- **Gate D — Safety and continuity ready:** emergency procedures, critical-system response, outage fallback, communications, and handover controls have been reviewed and tested to the approved extent.
- **Gate E — Operational acceptance:** evidence is reviewed, critical blockers are resolved or the affected scope is excluded, residual risks are accepted by authorized roles, and the pilot owner records the decision.

Each gate outcome is one of: **Ready**, **Ready with documented conditions**, **Not ready**, or **Not assessed**. A conditional outcome must state its scope, risk, compensating control, accountable owner, due date or review trigger, and approving authority. Critical safety or legal blockers cannot be waived by a routine operational sign-off.

## 5. Handover types and required content

The same controlled handover model applies to:
- shift-to-shift handover;
- technician or supervisor absence, reassignment, or departure;
- maintenance manager or department leadership transition;
- contractor or specialist engagement ending;
- room, building, system, or project transition into normal operations;
- property management or operating-team transition.

A handover record includes, as applicable:

- outgoing and receiving accountable persons, timestamps, and acknowledgement;
- active work orders, current state, priority, next action, and due/target dates only where formally configured;
- unresolved defects, hazards, temporary repairs, restrictions, and room/system impact;
- permits, isolations, lockout/tagout or equivalent controls where applicable, and the authorized person responsible for release;
- parts on order, tools/equipment custody, supplier visits, purchase commitments, and access arrangements;
- inspections, tests, certificates, warranties, specialist recommendations, and outstanding evidence;
- guest access/privacy constraints and coordination commitments;
- emergency contacts, escalation status, and decisions requiring management attention.

The receiving person must acknowledge the handover or record a reason for rejection/clarification. An acknowledgement confirms receipt, not technical acceptance or closure. Unacknowledged critical handovers escalate to the designated supervisor. Responsibility cannot disappear merely because a shift or employment relationship ends.

## 6. Staff continuity and role changes

- Employee identity and employment lifecycle remain owned by HR (0005–0006); the maintenance function does not create duplicate employee records.
- Access and role assignments are changed through the approved identity and authorization process, with effective dates and audit.
- Before a role transfer or departure, open work, approvals, keys/access devices, tools, records, and supplier commitments are inventoried and reassigned.
- Emergency cover must be competent and authorized for the work. Availability alone does not qualify a person to perform specialist or regulated work.
- No employee should be scheduled for unsafe fatigue, unauthorized overtime, or tasks outside documented competence.
- Personal contact information is limited to legitimate operational need and protected by access controls.

## 7. Asset, project and contractor transition into operations

Before a newly installed, refurbished, or transferred asset/system is accepted into operational maintenance, the handover package should include, where applicable:

- unique asset identity and location, classification, owner, and criticality;
- approved scope and as-built information available from the project;
- commissioning and functional test results, inspection evidence, and unresolved exceptions;
- operating, maintenance, cleaning, and safety instructions;
- warranty, service contract, supplier and specialist contact details;
- required statutory or specialist certificates, expiry/review dates, and responsible owner;
- initial spare parts, consumables, special tools, and training;
- preventive maintenance plan and approved schedule;
- known limitations, temporary controls, and outstanding corrective actions.

Project completion, invoice payment, asset registration, and operational acceptance are separate events. The platform must not infer that an asset is safe or ready merely because a project is marked complete. Asset and maintenance ownership remains with Asset & Maintenance Management (0015); Procurement (0016), Inventory (0017), Finance (0023), Legal (0035), and Facilities (0026) remain authoritative for their respective records.

## 8. Service continuity and outage scenarios

Continuity planning must address at least:

- web application or hosting unavailability;
- internet/network outage;
- power outage and generator/backup-power limitations;
- loss of telephony or primary communication channel;
- absence of key personnel;
- critical spare-parts or supplier unavailability;
- failure of a critical building system;
- fire, flood, severe weather, or other property emergency;
- cyber/security incident affecting operational systems or records.

For each relevant scenario, the property documents:
1. trigger and how the issue is detected;
2. incident lead and decision authority;
3. immediate safety actions and affected services;
4. approved alternative communication and record-keeping method;
5. priority order for restoring services;
6. external support and escalation contacts;
7. criteria for returning to normal operation;
8. reconciliation and review after recovery.

No particular recovery-time objective (RTO), recovery-point objective (RPO), or service-level target is invented here. These remain to be set through the enterprise continuity and technology governance process (0044), based on business impact and approved risk appetite.

## 9. Controlled manual fallback

If the application is unavailable, staff may use only a property-approved fallback pack and process. The pack should provide controlled identifiers or a method to avoid duplicate work, capture the minimum necessary information, identify the author and timestamp, record approvals and safety controls, and protect guest and employee data.

Manual fallback must:
- be limited to the approved outage scope and authorized users;
- prioritize safety and critical service restoration;
- record work status, decisions, materials, approvals, and custody changes;
- avoid collecting unnecessary identity, health, payment, or guest information;
- be stored securely with controlled access;
- be entered into the authoritative system after recovery by an authorized person;
- preserve the original event time and the later transcription time;
- be reconciled for duplicates, omissions, conflicting status, and unapproved actions;
- be reviewed and formally closed after reconciliation.

Manual records are not permission to bypass required approvals, specialist competence, safety permits, or financial controls. Where safe operation cannot be assured, the affected equipment/area/service must remain restricted and be escalated.

## 10. Incident command and escalation

For a significant maintenance incident, the property uses its approved incident-management structure. The plan identifies the incident lead, technical lead, safety lead, communications contact, and relevant department coordinators. One person may hold more than one role only where the approved plan permits and separation of duties is not compromised.

The maintenance team coordinates with Security/Safety (0021), Facilities (0026), Front Office/Reservations (0022), Housekeeping (0019), IT (0029), and executive management as appropriate. Emergency services and qualified external specialists are contacted when required by the property's approved procedures. The platform records operational coordination; it does not replace emergency services, competent engineering judgment, or statutory reporting.

## 11. Room and service protection

Maintenance readiness or work completion does not itself:
- mark a room clean or inspected;
- change room readiness or inventory availability;
- reopen a room or remove a booking restriction;
- confirm guest check-in/check-out;
- certify a building system or life-safety installation.

Housekeeping (0019) owns housekeeping readiness, Reservations/Front Office (0022) owns room assignment and availability, and the relevant qualified authority approves technical release where required. Changes affecting guest stays must be coordinated and recorded through the owning workflows.

## 12. Testing, exercises and evidence

Before pilot acceptance, the property defines and records proportionate exercises, which may include:
- a simulated shift handover with open and blocked work;
- a key-person absence and reassignment exercise;
- a web/network outage and controlled manual fallback exercise;
- restoration and reconciliation of manual records;
- an emergency escalation tabletop exercise;
- a critical asset or supplier unavailability scenario;
- a project-to-operations handover review.

Each exercise records scenario, scope, participants, date, expected outcomes, observed results, evidence, failures, corrective actions, owners, and retest outcome. Exercises must not create unsafe conditions or interrupt live life-safety systems. Any live technical test requires competent authorization and an approved method.

## 13. Roles and approvals

- **Property General Manager / authorized property leader:** accepts property-level readiness and residual operational risks within delegated authority.
- **Maintenance Manager:** owns maintenance readiness evidence, staffing coverage, asset/work controls, and handover quality.
- **Maintenance Supervisor:** manages shift coverage, dispatch continuity, open work, and escalation.
- **Qualified technical specialist:** validates technical matters within their competence and authorization.
- **Safety/Security lead:** validates relevant emergency and safety arrangements.
- **IT:** validates application, access, communications, and technology recovery arrangements.
- **HR:** remains authoritative for employee status, attendance, shifts, and employment records.
- **Finance/Procurement:** validates financial authority, commitments, purchasing and accounting boundaries.
- **Internal Audit / Compliance:** independently reviews controls and evidence; it does not own or approve the operation it audits.

Approvals follow configurable workflows under decision 0004. Self-approval is prohibited by default. No automatic approval occurs because a deadline expires.

## 14. Metrics and management review

Useful measures include readiness-gate status, unresolved critical blockers, overdue corrective actions, handover acknowledgement and completeness, open work without an accountable owner, fallback reconciliation time and exceptions, repeat outage causes, exercise pass/fail and retest status, asset handover completeness, and continuity-related service impact.

Metrics must include context, scope, definitions, data freshness, and ownership. They must not encourage hiding incidents, premature closure, unsafe work, or superficial checklist completion. KPI definitions and executive reporting remain governed by BI (0043).

## 15. Data protection and audit

Readiness and continuity records use least-privilege access, data minimization, versioning, attributable approvals, and auditable changes. Sensitive guest or employee information is not copied into maintenance notes unless strictly necessary and authorized. Secrets, passwords, access codes, and cryptographic material must never be stored in handover documents or ordinary work orders. Retention and deletion follow approved records/privacy policy (0014, 0045). Audit history must not be silently overwritten.

## 16. Dependencies and source-of-truth boundaries

- Maintenance assets, work orders and maintenance history: **0015**.
- Employee identity, employment and HR lifecycle: **0005–0006**.
- Attendance, shifts and payroll: **0007–0010**.
- Procurement and suppliers: **0016**, **0051**.
- Inventory and stock movement: **0017**.
- Housekeeping readiness: **0019**.
- Reservations and room availability: **0022**.
- Finance, budgets, commitments and accounting: **0023**.
- Facilities and utilities: **0026**.
- IT and communications: **0029**.
- Legal contracts and obligations: **0035**.
- Internal audit: **0046**.
- Backup, disaster recovery and business continuity: **0044**.
- Security and safety: **0021**.

This decision defines maintenance-specific readiness and continuity requirements; it does not duplicate or replace the enterprise-wide continuity, security, HR, Finance, or audit frameworks.

## 17. Explicit exclusions and unresolved decisions

This decision does not select technology vendors, hosting providers, telephony systems, backup tools, generators, maintenance contractors, or specialist inspection firms. It does not set RTO/RPO, legal compliance claims, technical acceptance criteria, statutory inspection intervals, staffing ratios, budget thresholds, or service-level targets. Those require evidence, jurisdictional review, specialist input, and separate approval.

It does not authorize implementation, database schema changes, migrations, Supabase integration, production changes, procurement, field execution, or pilot launch. All remain subject to separate explicit authorization.

## 18. Approval summary

The pilot property will use evidence-based readiness gates, accountable and acknowledged handovers, controlled transition of assets and projects into operations, scenario-based continuity plans, secure manual fallback with post-recovery reconciliation, and explicit separation of maintenance completion from technical release, housekeeping readiness, and room availability. Safety, competence, privacy, auditability, and source-of-truth boundaries are mandatory.
