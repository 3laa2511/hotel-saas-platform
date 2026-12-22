# PI-04 isolated core checks — 18 December 2026

Executed the exact JavaScript function definitions serialized into `pi04-procurement.mjs` in an isolated JavaScript runtime before committing. These are domain checks, not database, authenticated API, browser, or end-to-end acceptance.

- PASS: exact fractional quantity, discount, tax and freight
- PASS: large integer beyond JS safe number
- PASS: currency mismatch
- PASS: tax policy
- PASS: discount policy
- PASS: number rejected
- PASS: overflow
- PASS: duplicate line
- PASS: scope mismatch
- PASS: unapproved requisition
- PASS: expired offer
- PASS: quantity mismatch
- PASS: single quote independent exception
- PASS: self exception denied
- PASS: valid separate approval
- PASS: suspended supplier denied
- PASS: partial receipt
- PASS: complete receipt
- PASS: over receipt
- PASS: stale order amendment
- PASS: cannot cancel partially received order

No database was accessed or modified. No financial commitment or journal was created. Full CI and integrated acceptance remain open.
