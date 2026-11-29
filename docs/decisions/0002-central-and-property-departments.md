# Decision Record 0002 — Central and Property Department Structure

**Project:** Hotel SaaS Platform  
**Status:** Organizational direction confirmed; exact department catalogue and reporting lines remain configurable.  
**Date recorded:** 2026-11-29

## 1. Confirmed organizational direction

The operating company will use a **central Head Office plus property-level operational departments** model.

Head Office departments provide company-wide governance, standards, oversight, and shared services across the company's portfolio. Each property may also have its own operational departments to run day-to-day hospitality activities.

This is one organization with multiple properties—not separate unrelated hotel companies.

## 2. Initial Head Office department templates

The following are starting templates and may be renamed, combined, split, or disabled according to the client's actual organization:

- Finance and Accounting.
- Human Resources.
- Operations, Quality, and Standards.
- Reservations, Revenue, and Distribution.
- Procurement and Supply Chain.
- Information Technology and Systems.
- Sales, Marketing, and Guest Relations.
- Internal Audit and Compliance.

A central department may oversee the equivalent function across all properties or an explicitly assigned group of properties. Its users receive only the permissions and data access needed for their responsibilities.

## 3. Property-level operational departments

Each property may configure the operational departments it actually needs. Initial examples include:

- Front Office / Reception.
- Reservations (where handled locally).
- Housekeeping.
- Maintenance and Engineering.
- Food and Beverage / Restaurants.
- Stores and Inventory.
- Security.
- Guest Services.
- Local Finance / Cashier.
- Local Human Resources / Personnel administration.

Not every property category requires every department. Serviced apartments, chalets, and guesthouses may use a smaller or differently named operational structure.

## 4. Shared services and local execution

- Head Office may define policies, budgets, approval rules, reporting standards, and company-wide targets.
- Property departments execute daily work within their property's scope.
- A central department may have read, review, approval, or management rights across properties only where explicitly granted.
- Local departments remain accountable to their property's management and applicable central functional oversight, as defined by the company's reporting structure.
- The system must support a function being centralized, local, or shared; it must not assume every department exists at both levels.

## 5. Configuration and access requirements

- Department templates should be configurable without code changes.
- Properties may activate applicable templates and add property-specific departments.
- Department names, codes, active status, parent relationships, and reporting assignments should be data-driven.
- A user's department membership is distinct from their role and permissions.
- Department membership alone does not grant broad access; permissions and scope assignments remain separately enforced.
- Support central department users assigned across all properties or a selected subset.
- Support property department users scoped only to their assigned property.
- Preserve audit history when departments are renamed, reorganized, merged, or deactivated; do not orphan historical records.

## 6. Still to be decided

- Whether every property starts from one shared company department template with local additions/renaming, or whether each property can define its department structure independently.
- Exact reporting lines between central functional directors and property general managers.
- Which departments are mandatory for each accommodation category.
- Which central roles can approve, edit, or only review local operational and financial records.

## 7. Implementation guardrails

- Do not hard-code department names as authorization rules.
- Do not assume department names are globally unique; use stable identifiers and company/property scope.
- Do not equate department membership with a permission grant.
- Enforce cross-property access on the server and record sensitive access/changes.
- Do not create database migrations or production resources until the organization and permission design is sufficiently approved.
