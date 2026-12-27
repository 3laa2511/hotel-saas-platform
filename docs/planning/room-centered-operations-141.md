# 141 — Room-centered operating workflow

## Desk and management
The existing room board opens a scope-checked room workspace. Filter by property building/floor and status. A booking opened from a card is restricted in the client to that exact room's server-quoted offers; the existing reservation transaction still checks allocation, capacity, price and authorization. The drawer exposes the selected reservation's cashier/invitation, check-in/out and guest service panels. New room rates take one final nightly amount (no added tax); prior rates and posted accounting transactions are unchanged. The accounting tax breakdown must be configured and validated independently before using these rates as tax invoices.

## Workers and guest history
Assigned visits are distinct from formal maintenance closure, housekeeper inspection/readiness, or accountable inventory issuance. Dispatch requires the existing reception permission, an eligible hotel employee and a current in-house stay for a guest-visible visit. Worker transitions use version checks; assignments use an idempotency key. Assignment and completion are visible inside the authenticated worker portal with a five-second polling interval while the page is open, and the guest portal sees only the visits attached to a verified linked reservation. Arabic, English, Hindi and Bengali common instructions are available; custom instructions are not automatically translated. Closed-browser push for these new generic visits is not implemented.

## Employee records
The hotel manager or authorized HR manager may maintain employee name and a contractual monthly salary with history and optimistic concurrency. The saved salary may be copied explicitly into a draft payroll line; historical payroll postings are unchanged. Existing account access/departure tooling remains responsible for revoking ordinary departmental access. Elevated or limited grants require explicit access review; the new limited maintenance technician role does not grant reception or managerial powers.

## Guest identity
A saved phone number assists staff lookup but cannot prove account ownership. The existing verified guest invitation is still required for a new direct reservation. Neither caller-supplied phone numbers nor staff-selected names automatically attach a reservation to an unrelated account.

## Release validation
Migration 141 is additive: no existing hotel, guest, employee or financial record is deleted. Verify isolated database setup, concurrent assignment retry, employee record authorization, room action UI, mobile portals, guest isolation, tenders and statements. Production application and deployment require explicit owner approval.
