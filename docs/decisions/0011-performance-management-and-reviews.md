# Decision 0011 — Role-Based Performance Management and Reviews

- Status: Approved direction; detailed competency frameworks and scoring policies remain open
- Date: 2026-11-29
- Branch: `docs/phase-0-blueprint-import`

## Context

The operating company manages employees across multiple properties and central departments. Performance management must support consistent company-wide governance while allowing objectives and evaluation criteria to differ by job, department, and property.

A single universal scorecard would not fairly represent the different responsibilities of, for example, reception, housekeeping, maintenance, finance, food and beverage, and central-office roles.

## Decision

### 1. Role- and department-aware evaluation

The system will support configurable performance review templates and criteria based on applicable dimensions such as:
- Job role or job family.
- Department or functional area.
- Property or central-office assignment.
- Employee grade or level, where the company defines one.
- Review cycle and effective date.

Templates may be reused across properties to support comparable reporting, with controlled local additions where appropriate. Local customization must not silently change the central template or rewrite completed historical reviews.

### 2. Goals and measurable indicators

Performance reviews may include:
- Individual objectives and key performance indicators (KPIs).
- Department or team objectives.
- Role-specific competencies and behavioral expectations.
- Quality, productivity, service, safety, and compliance measures where relevant.
- Development goals and agreed improvement actions.

Each indicator should define its description, measurement method, target or expected behavior, evaluation period, source of evidence, and weighting where scoring is enabled.

Do not assume that every role needs numeric KPIs. Qualitative criteria may be more appropriate for some responsibilities. KPI definitions and targets must be configurable and approved by the responsible company authority.

### 3. Review methods and participants

The platform should support configurable review inputs, including:
- Direct manager evaluation.
- Functional manager or central department evaluation when relevant to the dual-reporting model.
- Employee self-assessment.
- Additional reviewer input where explicitly configured.

The review workflow must identify who provides input, who consolidates the evaluation, who approves the final result, and who can view it. Functional oversight does not automatically grant access to all employee records.

Peer or 360-degree feedback is not included as a default requirement; it may be introduced later through a separate policy decision with privacy and access controls.

### 4. Review cycles and workflow

The system will support configurable review cycles, for example monthly, quarterly, semiannual, or annual. These are options, not mandatory simultaneous cycles.

A review may move through configured states such as:
1. Planned
2. Self-assessment
3. Manager assessment
4. Calibration or functional review, if configured
5. Employee discussion
6. Final approval
7. Published
8. Closed

The company must configure deadlines, responsible participants, escalation, and permitted transitions. A missed deadline must not silently produce an assumed score or automatic approval.

### 5. Evidence, feedback, and employee acknowledgement

Authorized reviewers should be able to record evidence-based comments, strengths, improvement areas, and agreed development actions.

The employee may acknowledge that a review was presented or discussed. Acknowledgement confirms receipt, not necessarily agreement with the assessment. The system should allow the employee to submit a response or comment under a configured policy.

Sensitive comments and attachments must be restricted to authorized participants. The platform should encourage work-related, factual feedback and avoid collecting irrelevant personal or sensitive information.

### 6. Performance improvement and development plans

A review may create a development plan with:
- Specific improvement or learning objectives.
- Training or coaching actions.
- Responsible manager or mentor.
- Target dates and milestones.
- Progress updates and completion evidence.
- Follow-up review.

Plans should be trackable independently while remaining linked to the originating review. Training completion does not automatically imply a performance rating change.

### 7. Relationship with HR decisions

Performance information may be considered in promotion, development, training, succession, or other HR workflows only under the company's approved policies and authorization rules.

A performance score must not automatically change salary, bonus, employment status, disciplinary status, or role assignment. Any such action must use its own authorized workflow, required approvals, and audit trail.

### 8. Reporting and comparability

Authorized central HR and department leaders should be able to report on completion rates, objective progress, development actions, and trends across assigned properties.

Comparisons must account for template version, role, review period, and scoring methodology. The platform must not present raw scores from materially different templates as directly comparable without a defined normalization policy.

### 9. Audit and historical integrity

The system must preserve:
- Review template and version used.
- Objectives, targets, and scoring rules applicable at the time.
- Reviewer identities and submitted assessments.
- Comments, evidence references, and employee responses.
- Approval and publication history.
- Changes, reopenings, and reasons for corrections.
- Linked development plans and follow-up outcomes.

Published or closed reviews must not be silently overwritten. Corrections must be recorded through a controlled, auditable amendment or reopening process.

## Consequences

- Performance criteria can reflect the actual responsibilities of each job and department.
- The company can maintain common standards while allowing controlled property-level variation.
- Central functional oversight can contribute to reviews without bypassing access boundaries.
- Employees can acknowledge receipt and provide a response without being forced to agree.
- Performance reviews inform HR decisions but do not directly execute payroll or employment changes.
- Historical evaluations remain interpretable against the template and rules that were in effect.

## Open questions

The following must be decided before detailed performance scoring is implemented:

- Which roles and employee groups require formal reviews.
- Review frequency by role, department, and property.
- KPI catalogue and competency framework for each job family.
- Numeric versus qualitative scoring and any weighting/normalization formula.
- Who sets and approves targets.
- How dual reporting contributes to the final assessment.
- Calibration, dispute, appeal, and review-reopening process.
- Employee visibility and acknowledgement/response policy.
- Retention period and access policy for reviews and evidence.
- Whether and how performance may inform bonuses, promotions, training, or other HR decisions.

## Scope boundary

This decision records the configurable performance-management model and its governance principles. It does not authorize database migrations, production changes, automatic compensation or employment actions, or the implementation of a universal scoring formula.
