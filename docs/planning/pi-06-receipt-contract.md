# PI-06 — receiving, inspection and supplier returns (integration candidate)

Base: 0ebc18dc6faf010f6201034f69027c83bfd9b302. Do not apply to shared staging or production. PI-04 branch was still at baseline and PI-05/07 contracts were unavailable when reviewed; therefore this candidate is deliberately outside the numbered foundation directory. Integration owner must allocate the migration number and review adapters first.

## Proposed private SQL contracts (not yet agreed)

| Owner | Adapter | Contract |
| --- | --- | --- |
| PI-04 | `hotel_private.pi06_lock_order_line(c uuid,p uuid,po uuid,line uuid) returns jsonb` | Lock the actual PO header then its line FOR UPDATE; use the same lock for approval/amendment/cancellation/closing. Return null for wrong scope/missing or never-authorized order; otherwise return itemId, unitId, authorized (decimal string in PO unit including independently approved amendment), receivable (boolean). Keep historical line accessible for returns/report; prevent item/UOM changes after first receipt. No caller-supplied authority or quantities. |
| PI-05 | `hotel_private.pi06_validate_destination(c uuid,p uuid,item uuid,location uuid,batch text,expiry date) returns void` | Check active authorized item and destination, company/property scope, batch and expiry requirements even for rejected goods. Throw on failure. |
| PI-07 | `hotel_private.pi06_post_stock(c uuid,p uuid,event uuid,item uuid,unit uuid,location uuid,delta numeric,batch text,expiry date) returns void` | Post to the single canonical movement ledger, keyed by receipt event id; convert PO unit exactly using immutable conversion; serialize balance changes and reject negative/ reserved stock consumption. Validate all scope again and throw on failure. No asynchronous call or independent transaction. Lock stock rows in consistent order; retry entire transaction on deadlock. |

Adapters must be private and not directly executable by authenticated or anonymous roles. PI-04 must consume net accepted totals from PI-06 for partial/full status and refuse amendments below net accepted; PI-08 may match accepted receipt events less accepted returns, never rejected quantities. No invoice/GL posting here. The receipt is multi-line; one request UUID identifies the whole transaction. Returns are one source event per request; rejected returns have no stock effect. Inspection occurs during receipt (not asynchronous quarantine). Replacements of rejected or returned accepted goods use the still-open net capacity; cumulative delivered is a historical measure, not a second balance. Over-delivery requires an independently approved PI-04 amendment before receipt; no bypass in PI-06. Rejected goods require an inspection reason, as do accepted ones. A report is scoped to one PO line and returns 50 history records per page; offset can shift under concurrent additions.

## Acceptance gates
- [ ] PI-04/05/07 adapter implementations reviewed against their actual schema; no duplicate ledger.
- [ ] Database disposable tests: partial/full, mixed acceptance, over-receipt, duplicate same payload, changed payload, same key different actor, rejection and accepted returns, cross-property/company, revoked role, concurrent distinct requests, ledger failure rollback across all lines, return versus issue/reservation, order cancellation/amendment race.
- [ ] Web lint/typecheck/tests/build, signed-session RTL/LTR desktop/mobile, real PO/warehouse selectors.
- [ ] Integrated reconciliation and PI-08 handoff; no shared database migration without approval.

The SQL candidate is not operational until the adapters are installed. Neither CI on the baseline nor a mock adapter constitutes integrated acceptance.

## Candidate web and disposable tests

- API: `POST /api/procurement/receipts`; defaults to disabled unless `HOTEL_PI06_ENABLED=true` is explicitly set after integration. Auth provider user/session verification, strict Zod request validation, same signed token and no-store responses. Request UUID retained for manual retries within the current screen. No fake success, no direct browser DB writes.
- UI: `/procurement-receipts` bilingual workspace. Hotel access comes from live directory. PO/line/location identifiers are manual until discovery APIs exist; link into live procurement navigation and replace identifiers with real scoped selectors during integration. A browser reload or hotel switch loses in-memory draft/retry state; retain request UUID and reconcile first. No deferred inspection/quarantine workflow.
- `bash database/integration/pi-06/test/run.sh` uses a newly created disposable PostgreSQL database named pi06_ci only. Stubbed PO, destination, auth, and ledger adapters test atomicity/partial receipt/returns/rollback and two race scenarios. They do not demonstrate real PI-04/05/07 integration or hosted identity.
- Web tests: `cd apps/web && bun run test -- src/test/goods-receipt.test.ts`. Run full lint/typecheck/test/build as well. No production or shared staging deployment authorized.
