# Pilot Property Maintenance Performance, Reliability & Asset Lifecycle Optimization

**Status:** Approved product and operational-design decision  
**Scope:** Pilot-property planning; portfolio-compatible  
**Decision date:** 2026-11-30  
**Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Define a consistent, evidence-based approach to measuring asset reliability, understanding failures, reducing repeat defects and avoidable downtime, and supporting repair, refurbishment, or replacement decisions across the pilot property.

The platform should help management understand not only how many maintenance jobs are closed, but whether building systems and equipment are dependable, safe, available when needed, and economical over their useful life. Metrics and analytical forecasts support qualified human decisions; they do not certify safety, predict failures with certainty, or authorize capital spending.

This is a product and operational-design decision only. It does not authorize implementation, schema changes, migrations, production integrations, procurement, asset replacement, or launch.

## 2. Principles

- The canonical asset register, maintenance history, work orders, and asset lifecycle remain owned by Asset & Maintenance Management (0015).
- A metric must have a documented definition, population, time window, exclusions, data-quality requirements, and accountable owner.
- Unknown, missing, estimated, and verified data must be distinguishable.
- Safety and statutory requirements take precedence over financial optimization or availability targets.
- Reliability metrics must not reward delayed reporting, premature work-order closure, unsafe temporary repairs, or deferred preventive maintenance.
- Failure analysis must distinguish equipment failure from external utility interruption, misuse, operating conditions, planned shutdown, and data gaps.
- Comparisons must account for asset type, duty, age, environment, criticality, and operating context; simplistic league tables are misleading.
- AI and statistical forecasts are advisory, explain uncertainty and evidence, and require human review.

## 3. Asset criticality and performance context

Each asset or maintainable system should have an approved criticality classification, based on documented factors such as:
- life-safety and regulatory significance;
- guest and staff safety;
- impact on room habitability and essential guest services;
- operational dependency and availability of redundancy;
- potential property-wide or cascading service impact;
- environmental, water, energy, and property-damage consequences;
- repair complexity, specialist dependency, and spare-parts lead time;
- financial exposure and business interruption.

Criticality is not the same as failure severity, work priority, or financial value. These classifications remain separately defined and linked to the existing risk and maintenance controls. No universal criticality score or threshold is imposed by this decision; the property must approve a method appropriate to its assets and applicable obligations.

## 4. Reliability and maintenance metrics

The system may report the following where source data is sufficiently complete:

### 4.1 Mean Time Between Failures (MTBF)

For a defined population of repairable assets and a defined observation period, MTBF is calculated from valid operating time divided by the number of qualifying failures. The calculation must state whether it uses calendar time, actual operating hours, or another approved exposure measure. It must exclude or separately classify planned shutdowns and periods when the asset was not in service. MTBF is not meaningful where failure events or exposure data are incomplete, or where assets are not comparable.

### 4.2 Mean Time To Repair (MTTR)

MTTR measures repair duration for a clearly defined repair population. The report must state the selected start and end events—for example, confirmed repair start to restoration after functional test—and how waiting for parts, vendor attendance, permits, access, or guest availability is treated. Active hands-on repair time and total elapsed restoration time should be distinguishable where data allows. Neither metric should be manipulated by pausing a work order without a valid reason.

### 4.3 Availability

Availability is the proportion of the defined required service period during which an asset or system is capable of performing its required function. The definition must specify scheduled service time, planned maintenance treatment, partial capacity, redundancy, and outage attribution. A system's availability must not be inferred solely from the absence of work orders.

### 4.4 Additional measures

Useful supporting measures include:
- failure frequency and repeat-failure rate;
- planned versus unplanned maintenance share;
- preventive maintenance completion and overdue exposure;
- first-time fix rate, with clear quality and verification rules;
- repeat work within a defined and approved observation window;
- restoration time and service interruption duration;
- backlog by criticality, age, and operational impact;
- parts waiting time and supplier response;
- cost per asset, system, room, operating hour, or service unit where denominator data is reliable;
- energy or utility consumption and abnormal variance where validated meters exist;
- warranty recovery and contractor rework where evidence is available.

No numerical target, SLA, or statutory interval is invented. Targets require separate approval and must reflect asset type, contracts, risk, and jurisdiction.

## 5. Failure and downtime event model

A failure event should be attributable to a specific asset or system where possible and linked to:
- event identifier and asset identity;
- detection and report timestamps;
- location and affected service;
- observed symptoms, not an unsupported diagnosis;
- operating state and relevant conditions;
- severity, priority, criticality, and confidence as separate fields;
- temporary controls and safety restrictions;
- downtime start/end and restoration evidence;
- linked work orders, parts, suppliers, costs, and inspections;
- cause classification and analysis status;
- recurrence link and corrective/preventive action.

Event categories should distinguish at least equipment/component failure, utility or upstream supply interruption, control/software fault, environmental condition, external damage, operating or maintenance error, consumable/parts issue, planned outage, and unknown/unconfirmed cause. Categories may be refined by asset class; an unknown cause must remain valid rather than being guessed.

## 6. Root-cause analysis and repeat-defect control

The platform supports structured investigation proportionate to consequence and recurrence. The process may include:
1. preserve the event facts and immediate response record;
2. make the area/system safe and protect guests and staff;
3. identify the failure mode and affected components;
4. examine contributing conditions, maintenance history, operating context, supplier or installation factors, and similar events;
5. distinguish confirmed cause, probable cause, contributing factor, and unresolved hypothesis;
6. define corrective actions, owners, due dates, approvals, and evidence;
7. verify effectiveness after implementation;
8. link subsequent events to the original investigation where appropriate.

Methods such as 5 Whys, fault-tree analysis, or FMEA may be used when appropriate and performed by competent personnel. They are tools, not substitutes for engineering judgment. Serious incidents, safety hazards, and repeated failures require escalation under the property's approved incident and safety procedures. An action is not effective merely because it is marked complete; verification is required.

## 7. Preventive, condition-based and predictive maintenance feedback

Reliability analysis may inform maintenance plans (existing preventive maintenance strategy) by identifying:
- tasks that are ineffective or not detecting relevant degradation;
- recurring failures that justify revised inspection or maintenance scope;
- excessive interventions or premature component replacement;
- asset-specific operating conditions requiring specialist review;
- opportunities for condition monitoring where technically and economically justified.

Changes to maintenance intervals or methods require documented technical review, consideration of manufacturer guidance, contractual/statutory requirements, risk assessment, and approval by the authorized competent role. Analytics must never automatically lengthen or cancel required maintenance or statutory inspections.

Condition-based or predictive methods require suitable sensor/instrument data, validated measurement quality, known asset context, maintenance expertise, and ongoing model validation. No IoT, vibration, thermal, or other monitoring provider is selected or assumed.

## 8. Asset lifecycle and repair-versus-replace analysis

For a repair, refurbishment, upgrade, or replacement decision, the analysis may consider:
- current condition and verified defect history;
- age and expected remaining useful life, with uncertainty stated;
- safety, compliance, reliability, and obsolescence risks;
- frequency and severity of failures;
- direct repair and recurring maintenance costs;
- downtime, guest impact, room/service loss, and business interruption;
- energy, water, consumables, and operating efficiency;
- parts availability, lead time, and specialist support;
- warranty, service contracts, and vendor support;
- replacement acquisition, installation, commissioning, training, and disposal costs;
- compatibility, capacity, resilience, and future property plans;
- environmental and waste implications where evidence is available.

The system may present scenario comparisons, assumptions, sensitivity ranges, and a recommendation for review. It must not make an automatic replacement decision based solely on asset age, cumulative repair cost, or an AI score. Technical safety and suitability are assessed by competent specialists; budget and capital approval follow Finance and delegated approval workflows.

## 9. Total Cost of Ownership (TCO) and lifecycle cost

TCO analysis may combine acquisition, delivery, installation, commissioning, planned maintenance, corrective repair, spare parts, energy/utilities, external service contracts, downtime impact, upgrades, and end-of-life removal/disposal over an explicitly defined period.

Reports must:
- identify which costs are actual, committed, forecast, allocated, or estimated;
- avoid double counting costs already recorded in Finance or Inventory;
- state currency, tax treatment, time basis, discount assumptions if used, and source data;
- distinguish direct costs from allocated overhead and estimated service impact;
- disclose missing periods, incomplete invoices, and allocation assumptions;
- support like-for-like comparisons only where scope and operating conditions are comparable.

Finance (0023) remains the source of truth for posted financial records, budgets, commitments, and accounting treatment. Procurement (0016), Inventory (0017), HR/Payroll (0005–0010), and Maintenance (0015) remain authoritative for their respective operational records. The analytics layer references these records; it does not create a parallel ledger.

## 10. Lifecycle status and intervention planning

Asset lifecycle states and events should support acquisition/receipt, installation, commissioning, operational acceptance, active service, restricted operation, under repair, refurbishment, upgrade, decommissioning, disposal, and retirement, as applicable to the asset class. State changes require authorized evidence and must preserve history.

A maintenance recommendation may create a review item or proposed work, but it does not itself:
- place a purchase order;
- commit or transfer budget;
- retire or dispose of an asset;
- alter room inventory or guest availability;
- certify a system;
- close a safety action;
- authorize a capital project.

The responsible source module and approval workflow execute those actions.

## 11. Downtime and business impact

Operational impact analysis may capture:
- affected rooms, outlets, departments, or guest services;
- number and duration of affected services, where known;
- temporary workarounds and capacity reduction;
- guest relocation or compensation records only through their owning workflows;
- lost operating capacity and estimated financial impact, clearly marked as estimates;
- dependencies and cascading effects on other assets or systems.

Reservations/Front Office (0022) owns room assignment and availability; Housekeeping (0019) owns housekeeping readiness; Guest Relations/CRM and Finance retain their respective records. Maintenance analysis must not directly change those states or invent financial loss values.

## 12. Analytics, dashboards and reporting

Role-appropriate views may include:
- asset reliability and availability by property, building, system, asset class, and criticality;
- top recurring failure modes and unresolved root causes;
- maintenance cost and downtime trends;
- preventive maintenance effectiveness;
- repair-versus-replace candidates with assumptions and evidence;
- assets with poor data quality or insufficient observation history;
- warranty and supplier performance;
- lifecycle exposure and forecast investment needs.

Every dashboard must expose the metric definition, date range, population, exclusions, source freshness, data completeness, and drill-through to evidence according to permissions. Portfolio comparisons must normalize for property size, asset mix, age, duty, and operating context. BI (0043) owns enterprise KPI definitions and reporting governance.

## 13. AI, forecasting and human review

AI or statistical models may help identify anomalies, cluster similar failures, summarize work history, estimate remaining useful life, or forecast maintenance demand only when relevant data and validation support those uses.

Every predictive output must show:
- that it is an estimate, not a confirmed fact;
- the prediction horizon and relevant asset population;
- key evidence and input-data coverage;
- uncertainty/confidence and known limitations;
- model/version and date where operationally relevant;
- human reviewer and final disposition.

The system must support "insufficient data" and "not applicable" outcomes. It must not fabricate failure causes, certificates, measurements, operating hours, or expected life. AI cannot approve work affecting safety, approve spending, change required maintenance intervals, retire assets, or make binding procurement decisions. Consequential actions require authorized human approval.

## 14. Governance, quality and anti-gaming controls

- Failure reporting and work-order closure criteria must be consistent and auditable.
- Reopened jobs and repeat failures remain visible; closing and recreating work must not erase recurrence.
- Downtime clock changes, exclusions, and event reclassification require a reason and attributable audit.
- Supervisors cannot suppress safety incidents to improve performance measures.
- Performance reviews balance reliability, quality, safety, compliance, guest impact, backlog, and workload—not speed alone.
- Metric owners review definitions and data quality periodically.
- Internal Audit (0046) may independently review controls and evidence but does not own operational metrics or maintenance execution.
- Any proposed target or threshold must be approved through the relevant governance and approval workflow (0004).

## 15. Dependencies and source-of-truth boundaries

- Asset register, maintenance history, work orders, lifecycle and reliability events: **0015**.
- Preventive maintenance plans and schedules: **0015**, informed by approved technical guidance.
- Asset and spare-parts stock movements: **0017**.
- Procurement, supplier and warranty/contract records: **0016**, **0051**, with Legal **0035** where applicable.
- Financial transactions, posted costs, budgets and capital approvals: **0023**.
- Employee and labor cost source records: **0005–0010**.
- Facilities, utilities and metering: **0026**.
- Safety incidents and controls: **0021**.
- Room readiness and availability: **0019**, **0022**.
- KPI definitions and executive reporting: **0043**.
- Risk and independent assurance: **0034**, **0046**.

## 16. Unresolved matters requiring separate approval

The following remain open until supported by pilot evidence and approved:
- asset criticality scoring method and thresholds;
- formal MTBF, MTTR, and availability definitions for each asset class;
- required data sources and operating-hour measurement methods;
- acceptable downtime and performance targets;
- predictive-maintenance use cases and validation criteria;
- financial discount rate, forecast horizon, and lifecycle assumptions;
- replacement decision authority and capital thresholds;
- local statutory requirements and inspection intervals;
- sensor/IoT vendors, integrations, and data retention;
- portfolio-level benchmarking methodology.

## 17. Explicit exclusions

This decision does not authorize software implementation, database/schema changes, migrations, Supabase integration, production changes, device installation, sensor procurement, contractor engagement, asset purchase/replacement/disposal, budget transfer, or pilot launch. It does not assert legal compliance or engineering certification and does not establish numerical SLAs or statutory intervals.

## 18. Approval summary

The pilot property will use context-aware, evidence-based reliability measures; a traceable failure and downtime event model; structured root-cause and repeat-defect analysis; feedback from reliability evidence into approved maintenance planning; transparent lifecycle and TCO comparisons; and advisory analytics with human review. Safety, financial source-of-truth boundaries, auditability, and explicit approval authority remain mandatory.
