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

## 6. Confirmed template and property customization model

The company will maintain a shared **department template catalogue**. Each property starts by selecting the applicable departments from that catalogue, based on its accommodation category and operating needs.

After setup, each property may:

- Add property-specific departments.
- Rename or locally label a department without changing other properties.
- Disable a department that it does not use, while preserving historical records.
- Configure local reporting assignments and department managers within the approved company governance model.

Changes to a property’s local department configuration must not silently propagate to other properties. Changes to the central template catalogue affect future setup by default; existing properties receive changes only through an explicit, reviewable adoption/update action.

Where departments have equivalent business functions but different local names, the system should preserve a stable functional/template identifier where applicable. This enables company-wide reporting and comparison without forcing every property to use identical labels or structures.

The template catalogue itself remains configurable: authorized company administrators may propose or maintain templates within their delegation, while platform-level controls remain reserved for internal Super Admin.

## 7. Still to be decided

- Exact reporting lines between central functional directors and property general managers.
- Which departments are mandatory or recommended for each accommodation category.
- Which central roles can approve, edit, or only review local operational and financial records.

## 8. Implementation guardrails

- Do not hard-code department names as authorization rules.
- Do not assume department names are globally unique; use stable identifiers and company/property scope.
- Do not equate department membership with a permission grant.
- Enforce cross-property access on the server and record sensitive access/changes.
- Do not create database migrations or production resources until the organization and permission design is sufficiently approved.
