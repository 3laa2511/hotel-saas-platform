# Decision 0012 — Learning, Training, and Employee Development

- Status: Approved
- Decision date: 2026-11-29
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0005 (employee accounts and role assignments), 0006 (employee lifecycle), 0011 (performance management and reviews).

## Context

The company needs a consistent way to plan, deliver, track, and evaluate employee training across its properties while allowing each property and department to address its own operational needs. Training requirements may arise from onboarding, role requirements, operational changes, compliance obligations, employee requests, or performance reviews.

## Decision

Adopt a configurable Learning and Development capability managed centrally and delivered across the company's properties.

### 1. Training programme ownership

- Authorized head-office users may create and manage company-wide programmes.
- Authorized property and department users may create local programmes within their delegated scope.
- Programmes may be targeted by property, department, job/role, employee group, or named employees.
- Central HR may define reusable programme templates and oversee completion across assigned properties.
- Local execution does not automatically grant access to other properties or employee records.

### 2. Training formats

The system should support, as applicable:
- In-person sessions.
- Online or remote sessions.
- Self-paced learning materials.
- On-the-job training and supervised practical training.
- Workshops and briefings.

The platform should not assume a particular video-conferencing or learning-content provider.

### 3. Internal and external providers

- The company can create and deliver its own internal courses and programmes.
- Internal trainers may be assigned to sessions.
- External training providers may be recorded and assigned to programmes.
- External provider integrations, purchases, and automated course synchronization are future capabilities and are not required for the initial release.

### 4. Enrolment and scheduling

- Authorized users may assign employees or groups to required or optional training.
- Employees may request or register for eligible programmes where the company enables this workflow.
- Sessions may have schedules, capacity, location or online access details, trainer, and attendance records.
- Rescheduling, cancellation, waitlists, and substitutions should be configurable where needed.
- Training history must remain available when an employee transfers between departments or properties.

### 5. Attendance, assessment, and completion

- Record attendance separately from course enrolment.
- Support configurable completion criteria, such as attendance, practical sign-off, assignments, or assessment results.
- Support quizzes or assessments where applicable, without requiring every programme to have an exam.
- Record trainer feedback and employee feedback when enabled.
- A programme is not marked completed merely because an employee was enrolled.

### 6. Certificates and employee learning records

- Support recording internal certificates and certificates issued by external providers.
- Store certificate title, issuer, issue date, expiry date when applicable, and evidence/document reference subject to access policy.
- Maintain an employee learning history including assigned, attended, completed, failed, cancelled, and expired training statuses where relevant.
- Do not imply that an internal certificate is an externally accredited qualification.

### 7. Skills and development plans

- Allow the company to define skills or competencies relevant to job roles and departments.
- Training needs may be linked to onboarding, role changes, performance reviews, or identified skill gaps.
- Support individual development plans with goals, actions, target dates, owners, and progress.
- Preserve historical records when role requirements or competency definitions change.

### 8. Reporting and access

- Provide reports by company, property, department, programme, trainer, and employee, subject to permissions.
- Head-office HR may view cross-property training summaries within its assigned authority.
- Property managers and department managers see only their authorized scope.
- Employees may view their own assigned training, progress, and certificates where enabled.
- Apply role-based access and audit sensitive changes to programmes, attendance, results, and certificates.

### 9. Relationship to performance and employment decisions

- Performance reviews may recommend training or create development actions.
- Training completion and assessment results may be considered by authorized decision-makers.
- Training results must not automatically change salary, promotion, disciplinary status, employment status, or role permissions.
- Any employment or compensation action must follow its own approval workflow and be separately recorded.

### 10. Configuration and auditability

- Programme categories, delivery formats, completion criteria, assessment methods, and certificate validity rules should be configurable.
- Changes to programme requirements must not silently rewrite historical completion records.
- Keep an audit trail for enrolment changes, attendance corrections, assessment updates, completion decisions, and certificate changes.

## Consequences

- The company gains a unified view of employee development while retaining local operational flexibility.
- HR can identify training gaps and compare completion across properties using consistent programme and competency identifiers.
- Initial implementation can focus on internal programme creation, enrolment, scheduling, attendance, completion, and employee learning history.
- External provider integrations and advanced learning-management features can be added later without making them prerequisites.

## Open questions for later decisions

- Which training categories are mandatory by role, property, or applicable regulation?
- Who may create, approve, deliver, and sign off each training type?
- Which programmes require assessments, minimum scores, or refresher periods?
- What are the rules for paid training time, expenses, travel, and employee reimbursement?
- Which certificate documents may be stored, for how long, and who may access them?
- Are there specific external learning platforms or providers to integrate?
