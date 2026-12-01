# Decision 0013 — Recruitment and Hiring Management

- Status: Approved
- Decision date: 2026-11-29
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0004 (approval workflows), 0005 (employee accounts and role assignments), 0006 (employee lifecycle), 0011 (performance management), 0012 (learning and development).

## Context

The company needs a consistent recruitment process across its properties. Properties must be able to identify staffing needs and participate in hiring, while central Human Resources maintains oversight, consistent records, and the approval controls established by company policy.

## Decision

Adopt a centralized recruitment capability with property-level hiring requests and delegated participation.

### 1. Workforce requisitions

- Authorized property managers and department managers may submit staffing requisitions within their permitted scope.
- Head-office departments may submit requisitions for central roles.
- A requisition should capture the requested role, department, property or central location, number of positions, reason, employment type, desired start date, required skills, experience, and proposed budget where applicable.
- Requisitions follow configurable review and approval workflows, including budget and headcount checks where the company enables them.
- An approved requisition may be used to create one or more vacancy postings.
- Approval of a requisition does not itself approve a final candidate or employment offer.

### 2. Vacancy and job profile management

- HR may create and manage vacancies from approved requisitions.
- Job profiles may define responsibilities, qualifications, skills, experience, work location, employment type, and reporting relationships.
- Reusable job-profile templates may be maintained centrally and adapted for a specific property.
- Vacancies may be internal-only, externally advertised, or handled through direct sourcing, according to company policy.
- Publication channels and external job-board integrations are optional future capabilities.

### 3. Candidate applications and records

- Support candidates applying to one or more vacancies.
- Store candidate contact details, application information, CV/resume references, qualifications, work history, and relevant notes.
- Collect only information necessary for recruitment and the stated purpose.
- Candidate records and attachments must have restricted access and configurable retention/deletion rules.
- Avoid collecting sensitive personal data unless a lawful, documented business requirement exists.
- A candidate is not an employee and does not automatically receive an employee account or system access.

### 4. Recruitment stages

- Support configurable recruitment pipelines, such as received, screening, shortlisted, interview, assessment, reference checks, offer, hired, rejected, withdrawn, and talent pool.
- Stages may vary by job type or property.
- Record stage changes, responsible users, timestamps, and reasons where appropriate.
- Support interview scheduling, interview panels, structured scorecards, assessments, and feedback.
- Candidate communications and reminders may be recorded; automated messaging integrations are not required initially.

### 5. Evaluation and selection

- Allow authorized recruiters and interviewers to evaluate candidates against job-related criteria.
- Support configurable scorecards and written feedback.
- Keep individual interviewer feedback and final selection decisions appropriately permissioned.
- A recommendation or score does not automatically constitute a hiring approval.
- Conflicts of interest and separation-of-duties rules may be configured by the company.

### 6. Offers and hiring approval

- Support preparation and review of employment offers, including role, property, proposed compensation, employment type, expected start date, and offer expiry where applicable.
- Offers and exceptions follow the company's configured approval matrix.
- No offer is treated as accepted or finalized merely because it was drafted or approved internally.
- Record candidate acceptance, rejection, expiry, and withdrawal.
- Do not assume jurisdiction-specific contract wording, tax treatment, or labor-law requirements until the applicable legal jurisdiction and company policy are confirmed.

### 7. Conversion to employee onboarding

- After the required approvals and candidate acceptance, authorized HR users may initiate conversion to an employee record.
- Conversion must preserve the candidate's recruitment history and link it to the resulting employee record without duplicating or silently overwriting information.
- Employee status begins according to the approved hiring and start-date process defined in Decision 0006.
- Employee account creation and role assignment remain separate actions governed by Decision 0005.
- Onboarding tasks, required documents, equipment, induction, and initial training may be generated from configurable templates.
- A candidate who is not hired must not be converted into an active employee.

### 8. Central and property responsibilities

- Central HR owns recruitment governance, shared job profiles, pipeline configuration, and cross-property reporting within its authority.
- Property managers and department managers may raise requisitions, participate in interviews, and provide recommendations for their own property.
- Final hiring and compensation authority follows the configured company approval matrix; it is not universally assigned to a single role by this decision.
- Property-level participation does not grant access to candidates or vacancies outside the user's assigned scope.

### 9. Reporting and audit

- Provide reports for vacancies, requisition status, candidate pipeline, time-to-fill, hiring sources when recorded, offer outcomes, and staffing needs.
- Reports must respect permissions and candidate-data restrictions.
- Maintain an audit trail for requisition approvals, vacancy publication, candidate-stage changes, interview feedback, offers, and hiring conversion.
- Historical recruitment records must remain attributable even when a vacancy is closed or a user changes role.

### 10. Configuration and safeguards

- Requisition fields, recruitment stages, interview scorecards, approval routes, offer templates, and onboarding checklists should be configurable.
- No candidate may be hired, assigned a system role, or granted property access solely through an unapproved recruitment-stage transition.
- Recruitment decisions must not automatically set payroll amounts or bypass the employee lifecycle and account-assignment controls.
- Provide appropriate retention, access, and deletion controls for unsuccessful candidate records.

## Consequences

- Properties can communicate staffing needs through a consistent, traceable process.
- Central HR can coordinate recruitment and maintain visibility across the portfolio.
- The hiring pipeline connects to onboarding and employee records while preserving the distinction between candidate, employee, and user account.
- The initial implementation can focus on requisitions, vacancies, candidate records, pipeline stages, interview feedback, offers, approvals, and controlled conversion to onboarding.

## Open questions for later decisions

- Which roles and compensation ranges require central approval, and which may be delegated?
- What are the approved headcount and budget-control rules?
- Which recruitment channels and external job boards will be used?
- Which candidate documents are required for each role and at what stage?
- What are the candidate-data retention periods and deletion rules?
- Which employment types and contract templates apply in each relevant jurisdiction?
- What are the required pre-employment checks, references, and medical or legal clearances, if any?
