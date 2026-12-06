# Phase 4 — Finance, cashiering and folio controls

Date: 2026-12-06
Branch: `feat/mvp-foundation`

## Scope reviewed

- Guest folio statements, charges, split payments and third-party payers.
- Cash, POS, bank transfer and local wallet payment states.
- Transfer verification, void and refund preview transitions.
- Room-night and fulfilled guest-service charge drafts with source references.
- Cashier shift opening snapshots, cash receipts, safe drops, payouts, refunds, closing count and variance explanation.
- Published rate plans, rate restrictions, taxes/fees policy inputs and immutable booking quote snapshots.

## Changes in this phase

1. Cashier drawer calculations now have a pre-close integrity validator. It rejects negative/non-integer/unsafe opening floats, malformed payment and movement amounts, unsafe intermediate sums, out-of-range totals and a negative expected drawer balance. A shift cannot close while any of these conditions exist.
2. The cashier UI explains the calculation blocker in Arabic and English instead of silently accepting an unsafe total.
3. Folio totals now expose `creditBalancePiasters` separately from `balanceDuePiasters`. An overpayment no longer disappears behind a zero balance; the guest credit is visible in the folio summary and statement.
4. Bank-transfer and wallet references are checked across all folios belonging to the active property. Duplicate references are compared after trimming and case normalization, including previously voided rows, to prevent the same transfer from being entered twice. Cash and POS reference fields are not subjected to this transfer-specific uniqueness rule.
5. Added a double-entry journal draft workspace with configurable account identifiers, source-reference uniqueness, balanced debit/credit enforcement, safe integer totals, open-period acknowledgement, independent-approver posting rules, and a separate reversing-draft builder. The UI creates local drafts only; it does not post them.
6. Existing policy safeguards remain: transfers/wallets are pending until verified, refunds and voids require reasons, manual discounts require reasons, and source-linked room-night/service charges reject duplicates.

## Verification status

- GitHub Actions run `47618127388` for commit `2a86cb1aa7203289576b334511759fdc7b1c475b` completed successfully: lint, typecheck, unit tests and production build all passed.
- Final test result: 45 test files passed, 532 tests passed. Coverage includes cashier refund arithmetic, shift opening snapshots, safe cash movement validation, folio overpayment credit and cross-folio duplicate transfer references.
- No browser visual/E2E run is claimed here.

## Remaining explicit dependencies

- The app has a balanced journal draft preview and reversal-draft rules, but no persistent general ledger, configurable chart of accounts, authenticated journal approval workflow, durable double-entry posting, accounting period close or bank statement reconciliation. These require approved company accounting configuration and backend enforcement.
- Cashier shift and folio operations remain local preview state; production must persist and atomically enforce source idempotency, account balances and actor attribution.
- Tax, fee, discount, deposit, cancellation, refund and approval rules remain configuration-dependent. The UI does not invent jurisdiction-specific values.
- No bank, payment gateway, POS terminal or wallet provider is connected; transfer verification is manual preview only.
- Guest credit is surfaced as a folio balance only; automatic refund, liability journal posting or cross-folio credit application is not inferred.

## Exit criteria

1. Current-head CI passes all checks.
2. Browser acceptance review covers folio charge/payment/refund/verification, duplicate transfer reference handling, overpayment credit and cashier close/variance in Arabic RTL and English LTR.
3. Finance decisions in the 132-decision audit are classified as frontend preview, policy-configurable or backend/accounting blocked.
4. No local preview is described as a real payment, journal or bank reconciliation.
