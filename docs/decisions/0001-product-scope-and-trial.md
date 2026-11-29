# Decision Record 0001 — Product Scope, Pilot, and Trial

**Project:** Hotel SaaS Platform  
**Status:** Partially confirmed; unresolved commercial details are explicitly listed below.  
**Date recorded:** 2026-11-29

## 1. Product scope

The product is intended from the beginning to be a multi-tenant hospitality SaaS platform. Its target model includes multiple tenant companies, hotel groups, and multiple properties per company. The initial pilot with one hotel is an operational rollout strategy only; it does not reduce the product's intended architecture or long-term scope to a single-hotel system.

## 2. Pilot scope

The first operational pilot may begin with one hotel to validate real workflows. The platform must nevertheless preserve the multi-company, multi-property, and group-level model.

## 3. First-company trial

The following commercial rules have been explicitly confirmed by the product owner:

- The first company's trial is free for **14 days**.
- The 14-day trial clock starts **when the company's first hotel/property is activated**.
- During the trial, the company may add more than one hotel/property to its account.
- Adding another hotel/property does **not** create a new 14-day trial period or reset the existing trial.
- After the trial ends, the company enters a post-trial grace period.
- The company manages its own hotels/properties through the company account, subject to the applicable subscription state, plan entitlements, and assigned user permissions.

The trial is associated with the company account, not a separate trial for every hotel. The first hotel's activation establishes the company's trial start; subsequent property activations do not restart that clock.

## 4. Post-trial grace period and expiry behavior

The following behavior has been explicitly confirmed:

- Hotels must **continue operating during a grace period** after the 14-day trial ends; the platform must not shut down hotel operations immediately at trial expiry.
- If the company has not activated a paid subscription by the end of the grace period, new operational actions that require an active subscription are restricted.
- Company and property data, reservations, guest records, and financial history must be retained; trial or subscription expiry must not delete them.
- The company owner retains access to review its data, export it, and settle outstanding account matters.
- Grace-period duration and exact post-grace restrictions must be defined before implementation. Do not invent a duration or silently choose which individual workflows are blocked.
- Existing confirmed reservations and in-progress stays require a safe continuity policy; do not cancel or interrupt guest stays automatically because a subscription expires.

## 5. Platform control plane

The platform operator needs central capabilities to manage company onboarding and approval, property activation, subscription plans, trial status, grace-period status, subscription status, and platform-level administration. Company-level access must remain scoped to that company's own properties and the entitlements of its plan; it is not unrestricted platform-wide access.

## 6. Explicitly unresolved — do not assume

The following details have not yet been confirmed and must remain configurable or blocked from implementation until decided:

1. **Trial property allowance:** Is there a maximum number of hotels/properties that can be added during the 14-day trial? The owner confirmed that adding multiple hotels is allowed, but did not set a numeric limit.
2. **Grace-period duration:** How many days does the company receive after the 14-day trial ends?
3. **Post-grace restrictions:** Define precisely which new operations are blocked, which read/export/account-settlement actions remain available, and how existing reservations, arrivals, in-progress stays, and guest service workflows are handled.
4. **Subscription entitlements:** Exact plan tiers, property limits, room limits, staff/user limits, feature entitlements, billing periods, and prices remain undecided.
5. **Payment and renewal policy:** Billing methods, renewal, failed-payment handling, cancellation, refunds, and reactivation rules remain undecided.

## 7. Implementation guardrails

- Do not implement a four-month free trial. The confirmed duration is 14 days.
- Start the trial once per company, at activation of its first hotel/property; do not create an independent trial clock for each property.
- Do not shut down hotel operations immediately when the trial expires; honor the approved grace period.
- Do not hard-code grace duration, plan prices, or plan limits before they are approved.
- Do not treat the one-hotel pilot as the product's permanent scope.
- Do not let tenant users bypass plan entitlements or access another company's data.
- Trial, grace-period, and subscription states must be enforced server-side; client-side UI checks alone are insufficient.
- Never delete or silently discard customer, reservation, guest, or financial data merely because a trial or subscription expires.
- Preserve continuity for already confirmed reservations and active stays; define exact operational behavior before implementation.
