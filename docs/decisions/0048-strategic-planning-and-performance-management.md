# 0048 — Strategic Planning & Performance Management

**Status:** Approved  
**Decision:** Establish a company-wide strategic planning and performance-management capability that translates approved strategy into measurable objectives, initiatives, and accountable plans across the portfolio.  
**Product boundary:** Strategy planning, execution tracking, reviews, and reporting are managed through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and planning hierarchy

Provide a consistent way to define the company's direction and cascade approved objectives into accountable plans for properties, departments, and responsible owners.

Support a configurable hierarchy:
- Company vision, mission, values, and strategic themes.
- Multi-year strategic goals and outcomes.
- Annual and periodic company objectives.
- Property-level objectives aligned to company priorities.
- Departmental and functional objectives.
- Initiatives, programmes, projects, and action plans.
- Individual accountability assignments where appropriate.

The hierarchy must support shared objectives across multiple properties or departments. Alignment does not automatically grant access to another property's operational data or authority to execute its work.

## 2. Strategy register and governance

Maintain versioned strategic plans containing:
- Vision, mission, strategic themes, and approved priorities.
- Planning horizon and effective dates.
- Strategic objectives, rationale, and expected outcomes.
- Executive sponsor and accountable owner.
- Dependencies, assumptions, risks, and constraints.
- Approval status and approval history.
- Review cadence and plan version.

Support draft, review, approved, active, superseded, and archived states. Material changes to approved strategy require an authorized review and approval process, with the previous version preserved.

## 3. Objectives and cascading alignment

Each objective should define:
- Clear title and description.
- Strategic theme and parent objective, if applicable.
- Scope: company, property, department, or cross-functional.
- Accountable owner and contributors.
- Baseline, target, unit, and measurement period where applicable.
- Start date, due date, and review cadence.
- Dependencies, assumptions, and risks.
- Status, confidence, and supporting evidence.
- Approval and change history.

Objectives may be quantitative or qualitative. Avoid forcing a numeric KPI when a meaningful outcome cannot be measured reliably. Cascading an objective creates alignment and accountability, not automatic duplication of targets or budgets.

## 4. Key performance indicators

Provide a governed KPI catalogue with:
- Stable KPI identifier, name, definition, and purpose.
- Formula, unit, dimensions, and aggregation rules.
- Data source and authoritative source module.
- Owner, steward, and validation responsibility.
- Baseline, target, thresholds, and effective dates.
- Reporting frequency and freshness expectation.
- Inclusion/exclusion rules and known limitations.
- Version history and approval.

KPI definitions should align with the central BI KPI catalogue. BI remains authoritative for official KPI formulas, approved datasets, and enterprise reporting definitions. Strategic Planning assigns KPIs to objectives and interprets progress against approved strategy; it must not create conflicting definitions.

## 5. Targets and performance periods

Support annual, quarterly, monthly, and other configurable planning periods. Targets may vary by property, business unit, department, season, or other approved dimension.

Record baseline and target separately from actual results. Preserve historical targets when a target is revised; require reason, approver, effective date, and audit history. Do not silently rewrite prior-period targets or results.

## 6. Strategic initiatives and programmes

Allow objectives to be supported by initiatives, programmes, and projects with:
- Business case and expected outcome.
- Sponsor, accountable lead, and delivery team.
- Scope, deliverables, milestones, and schedule.
- Dependencies, risks, and assumptions.
- Required resources and estimated costs.
- Approved funding reference where applicable.
- Progress, issues, decisions, and completion evidence.
- Benefits realization measures and post-completion review.

Project delivery details may be managed in a dedicated project-management capability if later approved. This module maintains strategic alignment, sponsorship, expected outcomes, and portfolio-level progress without duplicating detailed project task systems.

## 7. Action plans and accountability

For objectives and initiatives, support action plans with:
- Action description and expected result.
- Responsible owner and contributors.
- Due date, priority, and dependencies.
- Milestones and evidence of completion.
- Progress updates and blockers.
- Escalation for overdue or at-risk actions.
- Review and closure history.

An owner may delegate execution tasks but remains accountable unless an authorized reassignment is recorded. Completion claims should be supported by evidence proportionate to the action's importance.

## 8. Performance monitoring and reviews

Provide periodic reviews for company leadership, properties, and departments:
- Actual versus target and baseline.
- Trend and historical comparison.
- Objective and initiative status.
- Progress confidence and forecast where supported.
- Risks, blockers, dependencies, and decisions needed.
- Corrective or recovery actions.
- Review notes, attendees, decisions, and action owners.

Use configurable status definitions such as on track, at risk, off track, completed, paused, and cancelled. Status should be supported by transparent rules or documented management assessment; avoid misleading traffic-light ratings without defined criteria.

## 9. Variance and performance analysis

Identify gaps between target and actual, investigate causes, and record management responses. Distinguish:
- Actual measured results.
- Posted financial results.
- Accrued or estimated values.
- Forecasts and projections.
- Management targets and approved budgets.

Forecasts are advisory and must disclose assumptions, data freshness, and uncertainty. The module must not silently modify Finance budgets, Revenue plans, staffing plans, or operational policies.

## 10. Risk, dependencies, and change management

Link strategic objectives and initiatives to relevant risks, controls, dependencies, and decisions. Changes to objectives, targets, owners, dates, or scope should record the requester, reason, approver, and effective date.

Where an objective becomes infeasible, support formal pause, rescope, replacement, or cancellation rather than hiding missed performance. Preserve the original commitment and the decision history for later review.

## 11. Governance and approvals

Configure approval paths for:
- Strategic plans and major revisions.
- Annual and periodic objectives.
- Material target changes.
- Strategic initiatives and business cases.
- Resource requests and funding references.
- Objective closure, cancellation, or re-baselining.

Approval authority follows the company's governance and delegated-authority matrix. This module does not invent approval thresholds or replace the Finance, Procurement, Legal, or project approval workflows.

## 12. Dashboards and reporting

Provide role-appropriate views such as:
- Executive strategy overview.
- Company objectives and progress.
- Property scorecards and comparisons.
- Departmental objectives and action plans.
- KPI trends and target variance.
- Initiative and programme portfolio.
- At-risk and overdue objectives.
- Decisions and escalations awaiting action.
- Historical performance and strategy-cycle comparisons.

Reports should show data freshness, source, period, formula version, and whether a value is actual, estimated, forecast, or target. Export and scheduled distribution must respect BI and platform permissions.

## 13. Integrations and module boundaries

Coordinate with:
- BI & Executive Reporting for official KPIs, datasets, dashboards, and exports.
- Finance for budgets, actuals, cost centres, and approved funding references.
- Revenue & Rate Management for commercial objectives and revenue plans.
- Reservations, F&B, HR, Procurement, Inventory, Maintenance, Quality, Sustainability, and other source modules for operational measures.
- Risk & Insurance for strategic risks and treatments.
- Internal Audit for independent assurance evidence and findings.
- Shared Services for cross-property service objectives and performance.
- Project or task-management capabilities if separately approved.

Source modules remain authoritative for operational transactions and records. Strategic Planning references approved data and does not directly change source records or post financial transactions.

## 14. Access, audit, and confidentiality

Apply company, property, department, and objective-level permissions. Executives may receive portfolio views only within their authorized governance scope. Objective owners may update assigned progress but cannot alter approved KPI definitions or historical results without the appropriate approval.

Audit plan versions, objective creation and changes, KPI assignments, target revisions, status changes, review decisions, evidence, and approvals. Protect confidential strategy, commercial assumptions, personnel-related objectives, and restricted financial information.

## 15. User experience

Provide strategy maps, objective trees, scorecards, initiative timelines, review workspaces, and dashboards in the same responsive Web Application. Support Arabic/English, RTL/LTR, accessibility, and desktop/tablet/mobile browser use under the platform-wide UX decision. No separate mobile application is introduced.

## 16. Explicit exclusions

This decision does not:
- Define the company's actual vision, mission, strategic targets, or approved business plan.
- Set financial targets, budgets, KPI formulas, or performance thresholds.
- Replace BI as the authority for official KPI definitions and datasets.
- Replace Finance budget governance or operational systems.
- Authorize automatic budget changes, operational changes, or financial postings.
- Select a project-management vendor or external analytics provider.
- Authorize implementation, schema changes, migrations, production data access, or changes to the existing Supabase project.

## 17. Open questions for later design

- What are the approved strategic planning horizon and review calendar?
- Who approves company strategy and material revisions?
- Which governance bodies review company and property performance?
- What objective hierarchy and ownership model should be used?
- Which KPIs are already approved in the BI catalogue?
- How are baselines, targets, thresholds, and target revisions approved?
- Which initiatives require formal business cases and funding approval?
- How should qualitative objectives and evidence be assessed?
- What status and forecast methodologies should be adopted?
- What is the escalation path for missed or at-risk strategic commitments?
- Which performance information may be shared across properties and departments?
- Which project and task-management capabilities are required beyond strategic tracking?

## 18. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, budget changes, KPI publication, production data access, or changes to the existing Supabase project. Actual strategy, objectives, KPI assignments, governance authorities, and planning procedures require subsequent design and explicit approval.
