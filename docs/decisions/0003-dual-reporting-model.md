# Decision Record 0003 — Dual Administrative and Functional Reporting

**Project:** Hotel SaaS Platform  
**Status:** Direction confirmed; exact approval rights, escalation paths, and role-specific reporting lines remain to be configured with the client.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The organization will support **dual administrative and functional reporting** for roles where the company's operating model requires it.

A property-based employee may have:
- An administrative and day-to-day operational reporting line within their assigned property.
- A functional/professional reporting line to the corresponding Head Office department.

This model is intended to combine clear local accountability with consistent company-wide standards and oversight. It does not mean every employee must have two managers.

## 2. Example: property finance manager

A Finance Manager working at Property A may:
- Report administratively and operationally to Property A's General Manager.
- Report functionally to the Head Office Finance Director/Manager for accounting policies, controls, financial reporting standards, and delegated reviews.
- Access only Property A's records by default.
- Receive cross-property access or approval authority only through an explicit permission and scope assignment.

The central functional manager's oversight does not automatically grant unrestricted access or authority to execute local transactions.

## 3. Apply by role and function

The same pattern may be configured where appropriate for Finance, Human Resources, Operations, Housekeeping, Maintenance, Reservations, Food and Beverage, Procurement, and other functions.

For each role, the company must be able to define whether the relationship is:
- Administrative/local only.
- Functional/central only.
- Dual administrative and functional.
- A specifically delegated or temporary reporting arrangement.

Not all functions or property types need the same arrangement.

## 4. System model requirements

The platform must represent separately:
- User identity and employment record.
- Property and department memberships.
- Assigned role(s).
- Administrative manager / reporting relationship.
- Functional manager / reporting relationship, when applicable.
- Permission grants and their scope.
- Delegations, including effective dates and expiry where relevant.

Reporting relationships are organizational data; they must not silently create broad permissions. Authorization remains based on explicit permissions and scope, enforced server-side.

## 5. Governance, approvals, and audit

- The company may configure reporting relationships without code changes, subject to delegated administration.
- Changes to reporting lines must be auditable, including actor, timestamp, affected user/role, scope, and before/after relationship.
- Approval authority must be separately defined from advisory, review, and reporting relationships.
- Conflicting duties and sensitive actions (including payroll, refunds, cash adjustments, journal entries, and permission administration) require explicit authorization rules.
- Temporary delegation must be bounded by scope and time and recorded in the audit trail.

## 6. Still to be decided

- Exact reporting lines for each department and job role.
- Which matters require local manager approval, central functional approval, both, or escalation.
- The approval matrix and separation-of-duties rules for finance, HR, reservations, and operations.
- Escalation and dispute resolution when local and central instructions conflict.

## 7. Implementation guardrails

- Do not infer permissions from a reporting line or job title alone.
- Do not grant a central manager access to every property's data merely because they are a functional manager.
- Do not let one user approve their own restricted or high-risk transaction unless an explicitly approved policy permits it.
- Enforce permissions and scopes on the server; the UI is not a security boundary.
- Preserve historical reporting relationships and audit changes.
- Do not implement database migrations or production changes until the remaining organization, approval, and access decisions are sufficiently defined and approved.
