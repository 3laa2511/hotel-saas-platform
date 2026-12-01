# Pilot Survey Defect Severity, Risk & Priority Matrix

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property room and physical-environment surveys  
**Related decisions:** 0004 (approval governance), 0015 (asset and maintenance), 0019 (housekeeping and room readiness), 0021 (security and safety), 0022 (reservations and front office), 0026 (facilities), 0043 (business intelligence), and the Pilot Survey Issue Management & Corrective Action Workflow.  
**Product surface:** One responsive browser-based Web Application; no native mobile application.  
**Scope boundary:** Classification and governance design only. No implementation, schema, migration, production Supabase change, deployment, or launch is authorized.

## 1. Purpose

Define a consistent, explainable way to classify the **risk severity** of a survey defect separately from the **priority** assigned to corrective work. The matrix supports triage and escalation while preserving the authority of qualified property staff, safety personnel, engineers, and specialists.

The matrix is a decision aid, not a substitute for emergency procedures, professional inspection, engineering assessment, applicable law, or property-specific safety policy.

## 2. Core distinctions

These dimensions must remain separate:

- **Observed condition:** What was actually seen, measured, tested, or reported.
- **Risk severity:** The credible consequence if the condition is present and remains unaddressed, considering exposure and context.
- **Priority:** How urgently the organization should respond or schedule work, considering severity, exposure, active occupancy, operational impact, dependencies, and approved policy.
- **Operational impact:** Whether a room, asset, facility, or service is unavailable, restricted, degraded, or unaffected.
- **Verification confidence:** Whether the condition has been directly verified, partially verified, reported, or requires specialist assessment.

A severe defect does not automatically mean the entire room must be blocked; that decision depends on the hazard, affected area, competent assessment, and authorized operational process. Conversely, an uncertain finding must not be treated as harmless simply because it has not yet been fully verified.

## 3. Risk severity scale

Use four severity levels, plus an unassessed state. Definitions describe potential consequences, not an automated diagnosis.

| Severity | Meaning | General interpretation |
|---|---|---|
| Critical | Credible immediate threat of death, serious injury, major fire/electrical event, structural failure, or similarly catastrophic harm. | Immediate protective action and emergency escalation under property procedures. |
| High | Credible risk of significant injury, serious health impact, major property damage, or substantial loss of an essential safety function. | Prompt competent assessment and controlled mitigation; restrict affected use where authorized and necessary. |
| Medium | Limited or localized harm, deterioration, service disruption, or damage is reasonably possible, but no immediate critical/high threat is identified. | Planned corrective response with documented owner and review. |
| Low | Minor cosmetic, convenience, or non-critical functional issue with negligible foreseeable harm under current conditions. | Routine maintenance or improvement scheduling. |
| Unassessed | Available evidence is insufficient to make a defensible severity classification. | Keep visible, seek clarification or specialist assessment, and apply precautionary controls where warranted. |

Severity must not be lowered solely because:
- The defect has existed for a long time.
- No incident has occurred yet.
- A guest has not complained.
- Repair is expensive or inconvenient.
- The affected room is currently vacant.
- A target date has passed.

## 4. Priority scale

Priority is a work-management instruction, not a replacement for risk severity.

| Priority | Meaning | Expected handling |
|---|---|---|
| P0 — Emergency | Immediate response is required to protect people or prevent imminent serious harm. | Activate property emergency/safety procedures immediately; do not wait for routine workflow or approval. |
| P1 — Urgent | Prompt intervention is required because significant risk, active exposure, essential-service impact, or rapid deterioration is present. | Immediate accountable escalation and earliest safe response under approved property policy. |
| P2 — High | Important corrective work requiring expedited planning because of meaningful risk or operational impact. | Assign a responsible owner and schedule according to approved service levels. |
| P3 — Normal | Routine defect with manageable risk and no urgent exposure. | Place in the normal planned-work queue. |
| P4 — Low / Improvement | Minor cosmetic, enhancement, or low-impact work. | Schedule with routine maintenance or refurbishment planning. |
| Unassigned | Priority has not yet been determined. | Triage must remain open; no silent default to P3/P4. |

This document does not set numeric response or resolution times. Targets, operating hours, escalation intervals, and holiday coverage must be approved separately and configured by property and issue category.

## 5. Severity and priority assignment

The triage owner should consider, and record where relevant:

1. **Potential consequence:** injury, illness, fire, electric shock, entrapment, flooding, property damage, or service failure.
2. **Likelihood and exposure:** whether the condition is active, intermittent, worsening, or accessible to guests/staff.
3. **People affected:** guests, employees, contractors, children, or people requiring accessibility assistance, without inferring sensitive characteristics.
4. **Location and use:** occupied room, public area, back-of-house, wet area, balcony, kitchen, plant room, or restricted space.
5. **Extent:** one fixture, one room, multiple rooms, a shared system, or a property-wide dependency.
6. **Existing controls:** barriers, isolation, warnings, supervised access, temporary shutdown, or other verified protective measures.
7. **Operational consequences:** loss of essential services, room usability, accessibility, hygiene, or guest service.
8. **Confidence and specialist need:** direct observation, test result, documentary evidence, report, or unresolved uncertainty.

Assign severity based on credible consequence and context. Assign priority based on the need and urgency of action. Document the rationale rather than relying on a single score or opaque automated calculation.

## 6. Escalation and immediate protective action

- A suspected immediate threat must be escalated through established emergency and safety procedures at once.
- Staff should stop or avoid the unsafe activity, warn affected people, isolate the hazard, or arrange safe alternative access only where they are trained and authorized to do so.
- Do not ask unqualified surveyors to test live electrical systems, enter unsafe spaces, dismantle equipment, access roofs/ceilings, or perform structural diagnosis.
- Record immediate action, time, person notified, affected area, and any handover as soon as it is safe.
- If the issue is uncertain but could plausibly be critical/high, retain **Unassessed** or provisional severity and apply precautionary escalation pending competent assessment. Uncertainty is not a reason to downgrade.
- Emergency action is never delayed while waiting for a workflow state transition, budget approval, supplier quote, or routine manager response.

## 7. Room and area restriction decisions

Severity and priority do not automatically change room inventory, reservation, housekeeping, or access status.

A room or area restriction should be considered by an authorized operational decision-maker when:
- The hazard cannot be reliably isolated from guests or staff.
- Safe use of the affected room/area cannot be established.
- An essential service or required safety function is unavailable.
- A qualified specialist or approved property policy requires closure pending inspection or repair.

The restriction decision must identify its scope (whole room, specific facility, balcony, bathroom, circuit, or other defined area), reason, decision-maker, effective time, review condition, and release authority.

Ownership boundaries:
- Reservations / Front Office (0022) owns room inventory availability and reservation protection.
- Housekeeping (0019) owns housekeeping status and readiness.
- Maintenance (0015), Facilities (0026), and Security & Safety (0021) own their technical and safety assessments and records.
- Only authorized roles may apply or remove operational restrictions through the appropriate workflow.

Protect existing reservations and in-progress stays. A survey classification must never silently cancel, relocate, check out, or reassign a guest.

## 8. Illustrative examples

These examples are guidance only. Actual classification depends on observed facts, exposure, building design, equipment, competent assessment, and approved property procedures.

| Observation | Possible severity | Possible priority | Triage considerations |
|---|---|---|---|
| Exposed live electrical conductor accessible to a person | Critical | P0 | Do not touch; keep people away and activate electrical/emergency response. |
| Burning smell, smoke, sparking, or overheating electrical equipment | Critical or High | P0 or P1 | Immediate safety response; competent electrical/fire assessment. |
| Loose electrical outlet cover with no exposed conductor or other hazard identified | Medium or Unassessed | P2/P3 or Unassigned | Keep access controlled if uncertainty remains; qualified inspection determines condition. |
| Active water leak near electrical equipment | Critical or High | P0/P1 | Combined electrical and water hazard; isolate only through authorized procedures. |
| Significant ceiling sagging, falling material, or suspected structural instability | Critical or High | P0/P1 | Keep people clear; specialist assessment; no surveyor structural diagnosis. |
| Minor paint scuff or superficial wall mark | Low | P4 | Cosmetic treatment; no safety implication identified. |
| Broken glass in a guest-accessible area | High or Critical | P0/P1 | Exposure, extent, and risk of cuts determine controls; secure area and arrange safe removal. |
| Balcony guardrail visibly loose or damaged | Critical or High | P0/P1 | Prevent access pending competent assessment; do not infer compliance from appearance. |
| Bathroom floor persistently slippery or water pooling | Medium to High | P1/P2 | Consider exposure, drainage, slip controls, and accessibility needs. |
| Toilet not flushing in an occupied room | Medium | P2 | Hygiene and room usability; route to Maintenance/Housekeeping as appropriate. |
| Exhaust fan not operating in a bathroom | Low to High or Unassessed | P2/P3 or Unassigned | Consider humidity, ventilation design, mould evidence, and specialist requirements. |
| Missing non-critical decorative accessory | Low | P4 | Confirm whether it is present by design and whether inventory reconciliation is required. |
| Mattress visibly damaged but no immediate hazard | Low to Medium | P2/P3 | Assess hygiene, support, guest impact, and replacement/asset process. |
| Room drinking-water dispenser with overdue or missing filter evidence | Unassessed or High | P1/P2 pending assessment | Do not claim water is unsafe or safe without evidence; follow approved water-quality controls and competent testing. |
| Door closer or lock hardware malfunction | Medium to Critical | P1/P2 or P0 depending on function | Distinguish convenience, security, fire-door, and emergency-egress consequences; refer to competent owner. |

The examples intentionally allow ranges where the observation alone is insufficient. The triage record must explain the actual assigned level and why.

## 9. Assignment, changes, and approvals

- The initial reporter may provide a suggested severity/priority, but an authorized triage role confirms the classification.
- Critical/high severity classifications and any proposed downgrade should receive review by the designated safety/technical authority under the property's approved responsibility matrix.
- A severity downgrade requires a recorded rationale and supporting evidence; where policy requires, a second authorized reviewer must approve it.
- Priority may change as exposure, controls, occupancy, dependencies, or work conditions change. Preserve the old value, new value, actor, time, and reason.
- A work-priority change does not alter risk severity unless the risk assessment itself is formally reassessed.
- Financial or procurement approval follows Decision 0004 and the relevant source modules; a priority label is not spending authorization.
- No timeout-based auto-approval or automatic severity downgrade is permitted.

Exact role names and review requirements must be mapped to the pilot property's approved responsibility matrix before operational use.

## 10. Reassessment triggers

Reassess severity and priority when:
- New evidence changes the understanding of the defect.
- A specialist report or test result becomes available.
- Occupancy or exposure changes materially.
- Temporary controls fail, are removed, or become unreliable.
- The condition worsens, spreads, or recurs.
- A repair is blocked or delayed and residual risk changes.
- A room/area restriction is proposed, changed, or released.
- An incident or near miss occurs.

Reassessment must not erase the original classification or rationale. Keep a dated history of all changes.

## 11. Reporting and governance

Business Intelligence (0043) owns KPI definitions and reporting logic. Reports may include:
- Open issues by severity, priority, property, location, and accountable department.
- Unassessed issues and age awaiting specialist review.
- P0/P1 issues, time to escalation, and unresolved protective actions.
- Severity downgrades and priority changes with reasons.
- Issues affecting occupied rooms or existing reservations.
- Overdue work against formally approved service levels.
- Recurrence, failed verification, and reopening.
- Distribution of severity/priority by defect category and source module.

Do not treat a high number of P0/P1 classifications as a performance success or failure without context. Do not use closure speed to incentivize unsafe downgrades or premature closure.

## 12. Pilot governance prerequisites

Before using the matrix operationally, the pilot owner must approve:
- Named safety, technical, front-office, housekeeping, and escalation contacts.
- Which staff roles may assign or change severity and priority.
- Which categories require mandatory specialist assessment.
- The local emergency escalation procedure and out-of-hours coverage.
- The authority and procedure for room/area restriction and release.
- Service-level targets and notification channels, if any.
- How uncertainty is handled for each high-risk system.
- Training and examples appropriate to the actual property and its equipment.

A physical survey of the pilot property and review by competent specialists are required to validate applicability. This document does not assert that any particular building system is safe, compliant, or present.

## 13. Explicit exclusions and authorization boundary

This decision does not authorize:
- Numeric SLAs, financial approval thresholds, or automatic scoring rules.
- Legal, fire, electrical, structural, accessibility, water-quality, or other compliance certification.
- Database schemas, migrations, application code, automations, integrations, or production Supabase changes.
- Changes to live room inventory, reservations, guest assignments, maintenance records, payments, or accounting.
- Fieldwork, production deployment, or pilot launch.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, usable on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
