# Currency Consistency Audit — 2026-12-01

Repository: 3laa2511/hotel-saas-platform  
Branch: feat/mvp-foundation  
Reviewed head: 6b91daa2722095dad7a1029adecb9c420c063d0c

## Scope and conclusion

This audit follows the currency value from property master data through rate plans, booking quotes, folios, cashiering, and reports.

**Conclusion: currency is not yet a safe cross-domain contract.** The property master record exposes a configurable accounting currency, but the commercial and financial preview models still encode EGP and two-decimal minor-unit arithmetic directly. Merely replacing the displayed currency code would produce incorrect or ambiguous monetary values for currencies with different minor-unit conventions. No FX conversion behavior is present or implied.

This slice is an audit only. It deliberately does not change rate calculations, monetary precision, payment acceptance, or API/database contracts before the product policy is approved.

## Findings by domain

| Domain | Current implementation | Classification | Risk / required action |
| --- | --- | --- | --- |
| Property portfolio | `PropertyPortfolioItem.currency` is a string; all current sample properties use EGP. | Property-level source candidate | The value is not constrained to a supported currency registry and the type does not express whether it is accounting, display, or settlement currency. |
| Workspace property | `Property.currency` is optional and is mapped from portfolio fixtures. | Shared master-data projection | Optionality allows a property with no currency; consumers must not silently assume EGP. |
| Property setup | Reads `property.currency` as “Accounting currency”. | Display only | Correctly displays the selected property's configured value, but does not prove downstream calculations use it. |
| Rate plan model | `RatePlanDraft.currency` is the literal type `"EGP"`; sample draft is EGP. Monetary fields are named `*Piasters`. | Hardcoded commercial model | Plan currency cannot match another property currency. “Piasters” encodes a two-decimal EGP minor unit rather than a currency-neutral amount. |
| Rate plan editor | Writes `currency: "EGP"`; formats values with `Intl.NumberFormat(... currency: "EGP")`; labels rate and deposit in EGP. | Hardcoded display and input | Editing a property whose master currency is not EGP would still create and display EGP plans. |
| Rate calculator | Computes integer piasters and divides by 100 for major-unit display. | Calculation | Currency precision and scale are assumed to be 2 decimal places. Changing only the currency label is unsafe. |
| Stay quote | `StayQuote.currency` is the literal type `"EGP"`; fixed tax/fee amounts are treated as piasters; percentage rules use basis points. | Hardcoded calculation contract | Quote output is always EGP and fixed charges inherit the same piaster assumption. Quote validation currently checks property and room type, but not rate-plan currency against the property accounting currency. |
| Tax and fee policy | Property policy preview is saved with `currency: "EGP"`; fixed amounts are described and parsed as piasters. | Hardcoded policy and calculation | A non-EGP property can still save EGP-denominated fixed charges. The provider is property-scoped, but its currency is not derived from the property master record. |
| Booking quote UI | Reservation booking formats amounts with EGP and divides piasters by 100. It selects published plans by property, room type, status, and stay coverage. | Hardcoded display and missing compatibility validation | A published plan whose currency differs from the selected property's accounting currency is not rejected. |
| Folio ledger | Charge/payment values are stored as integer `amountPiasters`; fixture amounts have no currency field. | Currency absent from financial record | A folio cannot identify its currency from its own data. The cashier UI assumes EGP. |
| Cashiering | Uses `parseEgpToPiasters`, displays EGP, and divides by 100. | Hardcoded input, display, and calculation | Payment and manual-charge entry cannot safely support currencies with different minor-unit exponents. |
| Cashier shift | Drawer totals use piasters and the sample reporting fixture contains fixed integer amounts. | Calculation | No currency identity is carried through drawer movements or shift totals. |
| Finance reports | Formats all financial totals as EGP; report fixture aggregates sample folio amounts without a currency dimension. | Hardcoded display and aggregation | Report totals are only meaningful under the implicit EGP sample assumption. Aggregation across properties would be unsafe without currency partitioning. |

## Confirmed code locations

- `apps/web/src/fixtures/property-portfolio.ts`: portfolio currency values.
- `apps/web/src/types/property.ts`: optional `Property.currency`.
- `apps/web/src/components/property/property-setup-page.tsx`: accounting-currency display.
- `apps/web/src/fixtures/revenue-management.ts`: `RatePlanDraft.currency: "EGP"`, piaster-based rates/deposits, `StayQuote.currency: "EGP"`, and piaster-based fixed charges.
- `apps/web/src/routes/revenue-management.tsx`: EGP editor, formatter, and rate-plan creation.
- `apps/web/src/components/property/property-charge-policy-panel.tsx`: policy saved with EGP and fixed amounts parsed as piasters.
- `apps/web/src/components/property/reservation-booking-page.tsx`: published-plan selection and EGP quote formatting.
- `apps/web/src/fixtures/folio-simulation.ts`: folio charge/payment amounts have no currency field.
- `apps/web/src/components/property/folio-cashiering-page.tsx`: EGP parsing and formatting for charges/payments.
- `apps/web/src/fixtures/cashier-shift-simulation.ts`: piaster-based drawer totals and EGP parser.
- `apps/web/src/fixtures/reporting-simulation.ts` and `apps/web/src/routes/reports.tsx`: sample financial aggregation and EGP formatting.

## Decisions required before implementation

The following are product decisions, not safe engineering assumptions:

1. **Accounting currency scope:** Is each property restricted to exactly one accounting currency, or can a property maintain multiple ledgers/currencies?
2. **Tender currency:** Must every payment be received in the folio/property accounting currency, or may a guest pay in another currency?
3. **Foreign exchange:** If another tender currency is allowed, is conversion in scope for the first release? If yes, who supplies and approves the exchange rate, when is it locked, and how are rounding differences represented?
4. **Company reporting:** Should head-office consolidated reports show separate currency totals, or is an explicitly approved consolidation currency and FX policy required?
5. **Currency precision:** Which supported currencies are in scope? The implementation must use currency metadata/minor-unit exponents rather than assuming every currency has 100 minor units per major unit.

## Recommended safe v1 boundary (proposal, not yet approved)

- One accounting currency per property.
- Rate plans, taxes, fees, folios, cashier shifts, and payment records are denominated in that property's accounting currency.
- Payment methods may vary, but tender currency must match the folio currency in v1; no FX conversion or cross-currency settlement is implied.
- Portfolio reports group financial totals by currency. Do not add unlike currencies together.
- Currency metadata determines minor-unit precision; do not name generic monetary values “piasters”.
- A quote is unavailable if the property currency is missing/unsupported or if any selected commercial rule has a different currency.
- Keep the pilot property configured to EGP until another currency is explicitly enabled and tested.

This proposal still requires product approval. It must not be treated as an accepted policy or implemented as a backend contract without confirmation.

## Readiness status

- Property master currency is visible across portfolio/workspace/property setup.
- Revenue, booking, tax/fee, folio, cashiering, and reporting do not yet share a consistent currency-aware model.
- No safe display-only substitution can fix the issue because the underlying amount scale is also hardcoded.
- No exchange rates, conversion, new payment methods, or accounting rules were added.
- Backend, database, and production work remain out of scope.


## Approved policy and implementation progress

The user approved the v1 policy recorded in `docs/decisions/0024-property-accounting-currency-v1.md`:

- One accounting currency per property.
- No foreign-currency tender or FX conversion in v1.
- Portfolio totals stay separated by currency.
- Currency precision comes from supported ISO currency metadata.
- Folios snapshot currency; new postings are blocked if the folio snapshot differs from the current property currency.
- Pilot remains EGP.

Frontend implementation now includes:

- `apps/web/src/fixtures/money.ts`: supported-currency metadata, precision-aware decimal parsing, minor-unit formatting and input formatting.
- Rate-plan drafts use the active property's currency; unsupported currency and invalid precision are rejected.
- Booking quotes reject rate plans whose currency differs from the selected property's currency; quote display uses the selected property's currency and precision.
- Tax/fee policy stores the property currency, parses fixed charges in that currency's minor units, and rejects a policy whose currency differs from the property currency.
- Folios snapshot their currency when created. Cashier entry uses the folio currency and blocks new entries when the folio currency no longer matches the property currency.
- Cashier shift input precision and display use the property currency and reject opening when existing folios carry a different currency.
- Finance reports retain their source currency and hide totals when it differs from the selected property's currency.

### Remaining currency work before backend readiness

- Legacy internal field names still include `Piasters` in some models, although the shared UI parser/formatter now treats their integer values as generic minor units. Rename those fields consistently before publishing DTO contracts.
- Maintenance work-order cost samples and any additional cost/expense screens still need an explicit source currency and currency-safe reporting treatment.
- Property currency changes need a guided closeout/migration flow for existing rate plans, charge policies, folios and cashier shifts; current preview blocks new folio postings but does not implement a migration.
- Currency registry scope and ISO metadata should be reviewed before broad commercial use.
- No FX, cross-currency payment, live accounting posting, backend schema or production migration was introduced.
