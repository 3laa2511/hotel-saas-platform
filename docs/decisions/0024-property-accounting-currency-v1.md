# Decision 0024 — Property Accounting Currency v1

- Status: Accepted
- Date: 2026-12-01
- Scope: Frontend preview and future domain/API contracts

## Decision

1. Every property has exactly one accounting currency.
2. Rate plans, tax and fee policies, guest folios, cashier shifts, payments, refunds, and property financial reports are denominated in that property's accounting currency.
3. In v1, tender currency must match the folio/property accounting currency. Foreign-currency tender and FX conversion are out of scope.
4. Company and portfolio reporting must keep totals separated by currency. Unlike currencies must never be added together.
5. Monetary values are integer minor units, with the exponent sourced from an explicit supported-currency registry. Do not assume every currency has two decimal places.
6. Every folio snapshots its currency at creation. Historical folios must not be reinterpreted if a property currency setting changes later.
7. A new financial posting is blocked when the folio currency differs from the property's current accounting currency. Resolve/migrate existing balances through an explicit approved process; never convert automatically.
8. The pilot property remains EGP. Initial frontend registry: EGP, USD, EUR, GBP, SAR, AED (2 decimals), JPY (0), KWD and BHD (3). Unsupported/missing currency blocks quote and financial entry.

## Consequences

- Property currency is the source for new rate plans, charge policies, bookings, and new folios.
- Published rate plans and charge policies must match the property currency before they can be used in a quote.
- Folio/cashier/report displays use the currency snapshot or source currency, not a hardcoded EGP formatter.
- No exchange-rate provider, FX rounding, cross-currency payment, or multi-currency folio is introduced.
- A future property currency change needs an explicit controlled migration/closeout flow. It is not a casual profile edit once financial records exist.

## Implementation boundary

This decision does not authorize production schema migrations, live payment processing, or deployment. Frontend state remains preview-only until backend authorization, transactional posting, idempotency and audit persistence are implemented and tested.
