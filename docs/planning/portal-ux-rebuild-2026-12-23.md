# Portal UX rebuild — 2026-12-23

## Constraints
Continue existing application and database; no Supabase, no mock operational data, no paid services, no main changes. Audit existing routes, auth, permissions and APIs before replacing UI. Preserve existing accounting and procurement integrations.

## Portals
- Platform owner: separate login and shell; company or independent hotel onboarding, hotel details, rooms, departments, employee/worker/manager provisioning, procurement, finance, reports and permission management.
- Management: separate login and shell; scoped hotel/company operations, approvals, employee supervision and reports.
- Staff: separate login and role-specific shell; reception sees bookings, guests, requests, messages, check-in/out and authorized collections. Existing records are read-only by default; mutation permissions are explicitly granted and checked server-side. Workers see assigned tasks only.
- Guest: mobile-first hotel-branded portal, hotel code plus unique expiring/revocable reservation credential; never authenticate by hotel code alone. Reception can copy guest link after booking. Show own stay, paid/balance amounts, requests, invoices, checkout instructions and assigned items to return. No cross-reservation access.

## Attendance and conversations
Persistent attendance and shift events; available, busy, break, restroom, off-shift presence; availability distinct from authentication. Route new conversations only to authorized available on-shift staff of same hotel. Atomic assignment prevents duplicate ownership; queue when none available; transfer active conversations safely with history. Guest and staff messaging, unread counts, notifications, manager oversight, response metrics. Server timestamps and audit logs.

## Implementation sequence
1. Inventory current routes and API contracts, identify duplicate pages and broken flows; document role and permission matrix.
2. Shared accessible RTL/LTR design system, responsive shells and four entry points with server-enforced role guards.
3. Owner onboarding and manager/employee provisioning with real persistence.
4. Reception workspace and booking/payment/guest-link flow, explicit payment method and idempotent collection.
5. Guest portal, service requests and checkout custody checklist.
6. Attendance, presence, messaging and routing with existing infrastructure.
7. End-to-end tests, CI and preview deployment before merge.

## Acceptance gates
No fake records or dead controls. Test each role login and wrong-portal denial; company/hotel isolation; permission denial on direct API requests; onboarding and staff provisioning; booking to guest link and access revocation; payment retry without duplication; attendance persistence; concurrent conversation assignment and unavailable staff exclusion; guest-to-reception replies and queue fallback; Arabic RTL and English LTR, mobile/desktop, keyboard access, loading/error/empty states. Do not claim completion until tests pass and preview is verified.
