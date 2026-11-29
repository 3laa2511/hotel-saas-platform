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

## 7. Explicitly unresolved — do not assume

1. **Commercial charging basis:** company, property, room/unit, user, module, usage, or negotiated model.
2. **Prices and billing schedule:** currency, billing period, invoicing, taxes, payment methods, renewal, late payment, cancellation, refunds, and reactivation.
3. **Production entitlements:** exact property, room/unit/bed, user, employee, storage, integration, and module limits.
4. **Rollout policy:** exact evaluation duration exceptions, migration/onboarding schedule, and when any commercial enforcement begins.
5. **Post-agreement restrictions:** which operations may be limited after a real contract ends, while protecting existing stays, guest safety, records, and financial data.

## 8. Implementation guardrails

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
