# Finance frontend acceptance and outstanding scope — 2026-12-11

Branch: feat/mvp-foundation. All work is a property-session local preview, not authenticated financial authorization, bank verification, statutory accounting, durable posting or database persistence.

## Verified baseline

- Commit 3f23ce07a347314ae3b8333111b16c2a9c84f383, [CI 48730460858](https://github.com/3laa2511/hotel-saas-platform/actions/runs/48730460858): 680 unit tests and 13 browser scenarios passed, including an isolated synthetic approved-inventory room move.
- Commit c65f36a3d57de3267fe7b80fdfb029dd10172483, [CI 48736703459](https://github.com/3laa2511/hotel-saas-platform/actions/runs/48736703459): 687 unit tests and browser suite passed, including independent local transfer review and split tender.
- Commit 261c8484f0bfae8dd68d147cf640f6149652a299, [CI 48737199300](https://github.com/3laa2511/hotel-saas-platform/actions/runs/48737199300): 689 unit tests passed; browser failed at expected cash locator. Later changes correct locator/navigation and extend cashier independent approval.
- Later commits implement local period locks, actual selected preview actors, chart leaf posting, journal posting/reversals, period movement reports and procurement actor checks. Their acceptance requires green CI for the final commit. Do not infer success from build/deployment alone.

## Decision 0023 / 0076 scope

| Area | Current local preview | Remaining |
|---|---|---|
| Folios, AR and collection | Group/individual folios, charges, AR per-room invoices, corporate statement, split tender, independent transfer review, refunds and reversal previews | Real payment evidence, independent refund policies, card settlement and AR cash drawer integration, chargebacks |
| Cashier | Property-session drawer, receipt/refund movements, immutable close snapshot, independent sign-off with evidence | Drawer-specific assignment, controlled cash movement approval, opening handover policy and complete cross-module reconciliation |
| Chart / ledger | Scoped accounts, leaf/header posting, balanced drafts, distinct active preview approver, reversals, open/close/reopen controls | Company-wide chart synchronization, governed dimensions, mapping and automatic operational postings, accounting periods and journal audit durability |
| Reports | Local period movement trial balance and GL detail, revenue/expense movement result; AP/AR summaries | Opening balances, statutory statements, budget variance, consolidation/currency translation, bank/POS reconciliation, export and complete visual acceptance |
| AP | Existing requisition-to-order/receipt/invoice matching, payments and credit notes; selected staff actor, independent review, evidence, per-currency precision | Multi-line procurement, invoice discrepancy resolution, document/evidence linkage, automated approved GL mappings and browser acceptance |
| Tax, payroll, assets, budgets | Related operational previews exist in other modules; finance policies not assumed | Policy and source-decision mapping, UI workflows, approved accounting mappings and server integrations |

## Remaining frontend work beyond the verified booking and payment journeys

Use [historical matrix](132-decision-frontend-matrix-2026-12-06.md) and [closure delta](frontend-closure-delta-2026-12-10.md). Historical classifications are not current full re-audit. Missing decision 0115 and duplicate 0009/0024/0025 still need source reconciliation.

1. Finance acceptance: multi-room group browser coverage, procurement/AP E2E, period and journal acceptance, drawer sign-off and cross-module reconciliation; remaining policies above need explicit decisions.
2. Revenue management: seasonal/calendar/occupancy rate rules, contracts/blocks, charges/tax policies, exceptions and approval tests.
3. Procurement and inventory: multi-line quote/PO/receipt, stock adjustments/transfers/valuation, exception and approval integration.
4. HR and staff: employee lifecycle, attendance, leave, shifts, payroll handoff, role/access and approval journeys.
5. Group sales & guest services: proposals, contracts, group blocks and rooming lists, service handoff, guest portal/messaging/loyalty and direct booking.
6. Remaining planned catalogue modules: approvals, food & beverage, owner reports, audit/compliance, integrations, analytics, assets/facilities, safety, sustainability, vendor management, contact center, privacy and documents. Some related previews already exist; individually map and verify before implementation or deferral.
7. Full UI review: desktop/tablet/mobile, Arabic RTL and English LTR, dark/light, keyboard/accessibility, permission/empty/loading/error states; visual sign-off and regression test acceptance. Do not convert these outstanding items to an unsupported completion percentage.
8. Backend/database: authenticated identity, server authorization and tenancy, persistence, audit, idempotency, operational integrations and deployment acceptance are separate and intentionally not started in this unit.
