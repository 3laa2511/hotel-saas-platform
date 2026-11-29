# Decision Record 0001 — Product Scope, Deployment Model, and Commercial Controls

**Project:** Hotel SaaS Platform  
**Status:** Product operating model confirmed; commercial pricing and monetization remain undecided.  
**Date recorded:** 2026-11-29

## 1. Product and customer operating model

This platform is being built as a SaaS system for **one hotel-operating company** that owns, operates, or manages its own portfolio of hotels and accommodation properties. The company is the customer/operator using the platform to run its entire chain.

The platform is not currently being designed as a public marketplace SaaS that onboards unrelated hotel companies as independent paying tenants. Do not assume that selling subscriptions to many unrelated companies is part of the initial business model.

The core hierarchy is:

- Platform owner / internal Super Admin: the platform engineering/operator side, with authority over platform configuration, entitlements, and commercial controls.
- Customer operating company: the single client company using the system to manage its chain.
- Company groups / divisions (where needed): organizational grouping inside that company.
- Properties: the hotels and other accommodation properties managed by the company.
- Property departments, employees, and users: operational structures scoped to the company and its authorized properties.

Keep strong data boundaries and a clean tenant/company abstraction in the data model where useful for security and future extensibility, but do not let multi-customer SaaS assumptions complicate the initial product, onboarding, UX, or commercial model. Any expansion to unrelated customer companies is a separate future product/business decision.

## 2. Supported accommodation categories

The product owner has confirmed that the company's portfolio may include:

- Traditional hotels.
- Serviced/hotel apartments.
- Tourist accommodation units, including chalets or similar units.
- Guesthouses.

These are supported property categories within the same operating platform, not separate products. The domain model must allow new categories to be added later. Do not assume every category uses identical room, unit, guest, pricing, or operational workflows; reuse common capabilities and allow category-specific configuration where required.

## 3. Company-wide operations

The company needs centralized management and visibility across all of its properties, with controlled property-level access for authorized employees. The platform must support company-wide reporting and administration while preserving property, department, and role scopes.

The first rollout may activate one property first and then onboard the rest of the company's portfolio. This is a rollout sequence, not a permanent one-property product limitation.

## 4. Commercial model is not yet decided

The commercial relationship, charging basis, prices, and billing schedule have **not** been agreed. Possible future bases (for discussion only, not approved) could include a company-level fee, per-property fee, per-room/unit fee, modules, usage, or a negotiated enterprise agreement.

Do not present Starter/Growth/Business/Enterprise tiers or their sample limits as approved commercial packages. Do not invoice, charge, suspend, or restrict the client based on invented prices or quotas.

The platform owner/engineer must be able to provision the client company with the required properties, rooms/units, users, and modules during implementation, onboarding, testing, and rollout—without being blocked by provisional commercial limits. Any temporary bypass or entitlement override must be explicit, authorized, scoped, and auditable.

Commercial pricing and the final monetization model will be agreed separately with the client after operational needs and rollout scope are understood.

## 5. Entitlements and Super Admin control

Build a configurable entitlement/limits system so it can support future commercial agreements without code changes. This is an administrative capability, not a commitment to sell predefined packages now.

Authorized internal Super Admin users must be able to configure:

- Allowed properties / accommodation locations.
- Rooms, units, and (where relevant) beds.
- User seats and separately tracked employee records.
- Enabled modules and features.
- Storage, integrations, API, and other technical quotas if later required.
- Per-company or per-property exceptions and temporary overrides.
- Effective dates, expiry dates, and reasons for overrides.

Company users and property managers must not be able to change platform-level entitlements or commercial controls. Enforce authorization server-side and record changes in an audit log with actor, timestamp, scope, reason, and before/after values.

The platform owner/engineer must have a safe administrative way to grant temporary or permanent overrides for the client during setup and agreed rollout. Overrides must not require editing source code or bypassing security controls.

## 6. Trial and rollout continuity

The previously agreed **14-day trial** (starting when the company's first property is activated) and **7-day grace period** remain recorded as the default evaluation/rollout timeline.

However, this is a single-client implementation and its commercial terms are still under negotiation. Therefore:

- The default trial/grace clock must not cause an automatic lockout or interruption of the client's operations during setup, testing, migration, or agreed rollout.
- Authorized internal Super Admin must be able to extend, pause, waive, or override the evaluation/grace state for this client, with an audit record and reason.
- No automated billing, invoice generation, paid conversion, suspension, or service restriction may be activated until the commercial agreement and exact enforcement policy are approved.
- If a commercial expiry/restriction policy is later approved, it must preserve data and provide safe continuity for confirmed reservations and in-progress stays. Never cancel or interrupt guest stays automatically because of a commercial status change.

## 7. Administrative hierarchy and access-control baseline

The company operating model uses a central Head Office with operational management distributed across its properties and departments. The following is the initial role and scope design baseline; exact job titles and permission assignments remain configurable and must be validated against the client's real organization chart before implementation.

### 7.1 Administrative layers

1. **Internal Platform Super Admin** — platform engineering/operator authority. Manages platform configuration, company provisioning, entitlement overrides, system-level integrations, and audited support access. This is not an ordinary company employee role.
2. **Company Head Office** — the client's central administration. Has company-wide visibility and authority only for the functions explicitly granted to its users.
3. **Property / Hotel Management** — managers assigned to one or more specific properties. They manage their assigned property's operations and cannot see or manage other properties by default.
4. **Department Management** — managers scoped to a department within an assigned property (or an explicitly authorized company-wide department, if the organization uses one).
5. **Employees / Operational Users** — staff access limited to the tasks, property, department, and records needed for their jobs.
6. **Auditor / Read-only roles** — optional, narrowly scoped access to reports and records without operational mutation permissions.

### 7.2 Initial role catalogue (configurable templates)

- Company Owner / Executive.
- Head Office Administrator.
- Operations Director / Regional Manager.
- Finance Director / Accountant.
- Human Resources Manager / HR Officer.
- Revenue / Reservations Manager.
- Property General Manager.
- Front Office / Reception Manager and Receptionist.
- Housekeeping Manager and Housekeeping Staff.
- Maintenance Manager and Technician.
- Food & Beverage Manager and Staff (where applicable).
- Store / Inventory Manager.
- Sales / Guest Relations / Customer Support.
- Internal Auditor / Read-only Reviewer.

This catalogue is a starting template, not a fixed list. Super Admin and authorized company administrators may create role templates and assign approved permissions within their allowed authority. Company administrators must never grant platform-level permissions or exceed their own delegation scope.

### 7.3 Permission scopes

Permissions must be evaluated against both the action and the resource scope. Supported scope levels should include:

- **Company-wide:** all properties belonging to the operating company, only for explicitly granted functions.
- **Group / region:** a configured subset of properties, where the company has regional or brand groupings.
- **Property:** one or more explicitly assigned hotels/accommodation properties.
- **Department:** a department within an assigned property.
- **Self / assigned records:** the user's own profile, shifts, tasks, or records specifically assigned to them.

A user may have different roles in different properties or departments. Access must be derived from server-verified assignments, never from a property or company identifier supplied by the client without authorization checks.

### 7.4 Security and governance rules

- Deny access by default; grant the minimum permissions needed for the job.
- Separate platform Super Admin from customer-company administration.
- Enforce role, permission, and scope checks on the server for every protected operation and data query.
- Do not rely on frontend navigation, hidden buttons, or client-side filters as security boundaries.
- Record sensitive actions and permission changes in an audit log, including actor, target, scope, timestamp, and before/after values where applicable.
- Company administrators may manage company users and property assignments only within their delegated authority.
- Prevent self-escalation and prevent a user from granting permissions they do not possess or are not authorized to delegate.
- Support temporary access grants with expiry and audit history where operationally necessary.
- Sensitive financial, HR, identity, and guest data require separately controlled permissions; access to a general module must not automatically grant access to every sensitive field or action.
- Multi-property users must explicitly receive access to each property or an approved group/region scope.

## 8. Explicitly unresolved — do not assume

1. **Commercial charging basis:** company, property, room/unit, user, module, usage, or negotiated model.
2. **Prices and billing schedule:** currency, billing period, invoicing, taxes, payment methods, renewal, late payment, cancellation, refunds, and reactivation.
3. **Production entitlements:** exact property, room/unit/bed, user, employee, storage, integration, and module limits.
4. **Rollout policy:** exact evaluation duration exceptions, migration/onboarding schedule, and when any commercial enforcement begins.
5. **Post-agreement restrictions:** which operations may be limited after a real contract ends, while protecting existing stays, guest safety, records, and financial data.
6. **Final organization chart and role assignments:** confirm the client's actual Head Office departments, regional/group structure, property reporting lines, job titles, and which roles need cross-property access.
7. **Detailed permission matrix:** approve action-level permissions for bookings, pricing, refunds, cash drawers, accounting, payroll, employee records, guest identity data, exports, and system settings.

## 9. Implementation guardrails

- Build the product around one operating company managing its own multi-property portfolio.
- Do not design the initial UX or business workflow around onboarding unrelated hotel companies or selling public subscription tiers.
- Preserve company-wide administration and property/department/role-level authorization.
- Support traditional hotels, serviced apartments, tourist units/chalets, and guesthouses through configurable property categories.
- Keep limits and entitlements data-driven and configurable from the internal Super Admin control panel.
- Do not hard-code provisional quotas or prices.
- Allow authorized, audited Super Admin overrides so implementation and rollout are not blocked by provisional limits.
- Do not activate real billing or automatic commercial suspension before explicit agreement.
- Enforce permissions and entitlements server-side; UI hiding is not an authorization boundary.
- Never delete or silently discard guest, reservation, operational, or financial data due to a trial, rollout, or commercial status.
