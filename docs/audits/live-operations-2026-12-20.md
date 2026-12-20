# Operations and workforce — launch items 6–7, first integration slice
Development branch: feat/mvp-foundation. This slice reuses the existing 030–084 operational and workforce records; it does not create a parallel task, attendance or maintenance ledger.

## Delivery
- Unified /access portal: role-confirmed, property-scoped sections for room readiness, assigned cleaning, dispatch, housekeeping performance, team execution, maintenance reporting, internal and external assignments, preventive maintenance, maintenance analytics, room history, and workforce self/manager tools.
- New typed operationsAccess command through the existing server boundary, verified user and branch session, matching scope on response. No client-selected roles or service credentials.
- Migration 109 checks branch sessions for housekeeping, maintenance and HR management. Separate raw grant discovery for login avoids a recursive branch check; HR self eligibility is branch-scoped for the authenticated worker. Raw grant helper not accessible to anon/authenticated.
- Ordinary cleaners cannot mark arbitrary rooms cleaned or dirty via the room-readiness RPC; an assigned, started task is required to complete cleaning. A common database readiness-event trigger rejects approval while an urgent maintenance ticket remains open. Worklist displays the maintenance blocker.
- Existing checkout turnover, acknowledgment, inspection, assignments and task-history functions remain the authoritative data source. External technicians still use manager-recorded completion.

## Evidence and limits
- Vite production build and TypeScript no-emit passed. Added operationsAccess regression cases for input, session and response scope; not executed in this request. No live user/browser acceptance or production deployment, as the user reserved operational testing.
- Applied 109_live_operations_scope to dedicated hotel test Supabase. Read-only metadata verification: authenticated may execute capability RPC, anon may not; raw grant lookup is not executable by authenticated; readiness trigger enabled; login lookup and self eligibility definitions distinguish raw grant discovery and branch scope.
- No main or production writes. The wider advice results contain existing private RLS-enabled/deny-by-default tables. This is not a complete security or operational audit.
- Older development tests predate branch binding and must be reconciled for final CI/acceptance; new gates deliberately reject unbound employee sessions.
- Payroll, compensation approvals and accounting handoff remain open. Full guest/stock/financial release is not claimed.
- Next: link the existing 088–096 supplier/stock/requisition migrations into the hotel staging database after verifying compatibility and direct RPC branch isolation; the six queried commercial, stock, requisition, requirements, funding and notices tables and PI-07 balance view were absent at review. Integrate the authoritative order, receipt, movement and AP handoff in the approved PI sequence. Do not report stock balances from a substitute ledger.
