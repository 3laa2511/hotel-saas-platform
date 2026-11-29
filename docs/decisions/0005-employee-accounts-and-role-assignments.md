# Decision Record 0005 — Employee Records, User Accounts, and Role Assignments

**Project:** Hotel SaaS Platform  
**Status:** Separation confirmed; detailed identity lifecycle, account eligibility, and HR data requirements remain to be specified.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The platform will model these as distinct concepts:

1. **Employee** — the person's employment/personnel record within the operating company, including their employment status, job information, and organizational assignment.
2. **User Account** — the identity and credentials used to sign in to the platform.
3. **Role and Permission Assignments** — the access rights granted to an account, including the relevant property, department, company, or record scope.

An employee does not automatically need a platform login. Creating an employee record must not implicitly create an account or grant access.

## 2. Relationships

- An employee may be linked to a user account when platform access is required.
- A user account's access is granted through explicit role and permission assignments, not merely because it is linked to an employee record.
- A user may hold multiple roles where authorized, with each assignment carrying its own scope and, where applicable, effective dates.
- Department membership, job title, and reporting relationships remain separate from permission grants.
- The data model should allow authorized non-employee or external identities if a future approved workflow requires them, without treating them as employees by default.

The exact cardinality and lifecycle constraints will be finalized during identity and HR domain design.

## 3. Employment and access lifecycle

- Hiring or importing an employee record does not automatically activate a login.
- Account activation, suspension, password/credential recovery, and deactivation are account-security lifecycle events.
- Employment termination or suspension must trigger a defined access-review/revocation workflow; access must not remain active accidentally.
- Disabling a user account must not delete the employee's HR history, payroll history, reservations, approvals, audit events, or other business records.
- Employee transfers between properties or departments must preserve historical assignments and must not silently retain access to the former scope.
- Role changes and temporary assignments must be effective-dated and auditable.

## 4. Authorization requirements

- Roles and permissions are assigned to user accounts explicitly.
- Assignments must specify the applicable company/property/department or other supported scope.
- Multiple roles must be evaluated under a documented authorization policy; conflicts and prohibited combinations must be handled explicitly.
- The backend must validate every protected action and data access. Hiding a screen or button is not authorization.
- Employee profile visibility and sensitive HR fields must have their own permissions and scopes.
- Account administration must be separated from ordinary employee record maintenance where required by the company's governance policy.

## 5. Audit and privacy

Record material changes to employee records, account links, account status, role assignments, scope, and delegation, including actor, timestamp, reason, and before/after values where appropriate.

Collect only employee and identity information required for approved business and legal purposes. Detailed HR fields, document retention, identity verification, and privacy requirements remain subject to the client's policies and applicable legal review.

## 6. Still to be decided

- Employee identifier and duplicate/person-matching rules.
- Whether one person may have multiple concurrent employment assignments or contracts.
- Whether and how contractor, agency, vendor, or other external identities are onboarded.
- Account invitation and activation process, authentication factors, and recovery policy.
- Exact offboarding, leave, suspension, transfer, and emergency-access procedures.
- HR data fields, sensitive-field access, retention, and document policies.
- Role conflict and separation-of-duties matrix.

## 7. Implementation guardrails

- Do not equate an employee row with a login account.
- Do not grant permissions based only on job title, department membership, or reporting line.
- Do not delete historical employee or business records when an account is disabled.
- Revoke or reassess old scopes when assignments change.
- Enforce account status, permissions, and scope on the server.
- Do not create database migrations or production changes until identity, HR, and authorization requirements are sufficiently specified and approved.
