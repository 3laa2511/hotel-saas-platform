# Backend Capacity, Performance and Reliability Baseline

**Status:** Accepted planning baseline; implementation deferred until frontend workflows are closed  
**Date:** 2026-12-01  
**Scope:** Multi-tenant hotel SaaS platform, per-property operational workload

## 1. Workload assumptions

The backend and database must be designed for the following initial operating profile, not merely for a demo:

- Up to **2,000–3,000 guest/client records or guest service customers per property over a year or a busy season**.
- Approximately **15–20 staff members per property/branch**, covering the full operating team: housekeeping, front desk/reception, reservations, maintenance, food and beverage, guest services, security, supervisors, managers, and accounting/finance.
- Staff will use the system throughout shifts, with overlapping activity during check-in/check-out periods, room turns, service requests, cashiering, and end-of-day close.
- The platform is multi-tenant and may host multiple properties and companies. Aggregate load therefore grows with the number of active properties; capacity must not be hard-coded around one pilot hotel.

The 2,000–3,000 figure is currently treated as annual/seasonal guest volume, **not 2,000–3,000 simultaneous logged-in users**. The 15–20 staff figure is a per-property headcount; the actual simultaneous-active percentage must be measured during pilot operation. If the intended guest figure means simultaneous active sessions or a platform-wide total, capacity planning must be recalculated before production.

## 2. Architecture requirements

### Application/API
- Keep the initial backend as a **modular monolith** with clear domain boundaries; do not introduce microservices prematurely.
- Keep application instances stateless. Session state and durable business state must live in appropriate shared infrastructure, not process memory.
- Support horizontal application scaling behind a reverse proxy/load balancer when measured demand requires it.
- Use request validation, bounded request sizes, timeouts, cancellation, rate limits and per-tenant fairness controls.
- Avoid N+1 database access and unbounded list endpoints. Use pagination, filtering, and explicit field selection.
- Make retryable commands idempotent where duplicate execution could create duplicate reservations, payments, folio postings, inventory movements, payroll records, or work orders.

### Database
- Use PostgreSQL as the source of truth, with tenant/company/property ownership represented explicitly in the schema and enforced on every access path.
- Design composite indexes around real query patterns, especially tenant/property scope plus operational status, dates, assigned employee, room, reservation, and ledger references.
- Use transactions for multi-record business operations and enforce critical invariants with database constraints, unique keys, and appropriate locking.
- Use connection pooling and explicit connection/transaction limits; never allow every web request to open an unconstrained database connection.
- Keep migrations versioned, reviewed, reversible where practical, and tested against production-like data volumes before release.
- Keep audit/event history append-oriented; avoid loading an entire property's history into one request.

### Background work and integrations
- Move non-interactive or expensive work (scheduled reports, bulk imports/exports, email/SMS delivery, document processing, recurring jobs, and integration retries) to a durable job/queue mechanism.
- Use a transactional outbox for events that must not be lost between committing a business transaction and publishing notifications/integration messages.
- Make workers retry-safe, idempotent, observable, and bounded so a queue backlog cannot exhaust API/database resources.

### Cache and real-time updates
- Cache only data with a clear invalidation/expiry strategy; PostgreSQL remains authoritative for financial and operational state.
- Use real-time channels selectively for live operational views and notifications. Do not use continuous polling or broadcast every database change to every staff member.
- Ensure one property's cache keys, subscriptions, and notifications cannot leak into another property.

## 3. Reliability, security and operations

- Enforce tenant/property authorization server-side on every request; frontend property selectors are not a security boundary.
- Use least-privilege database roles, secret management, TLS, secure session handling, and audit trails for sensitive actions.
- Add structured logs, request correlation IDs, metrics for latency/error rate/throughput, database pool saturation, slow queries, queue depth/age, and worker failures.
- Add health/readiness checks that distinguish application availability from database/queue dependency health.
- Configure automated backups and regularly test restore procedures; define recovery objectives before production launch.
- Prevent a single slow report, bulk export, integration outage, or noisy tenant from taking down interactive reception, cashiering, housekeeping, or other properties.

## 4. Capacity validation gates

Before production, create a reproducible load-test environment with production-like schema, indexes, data distribution, and deployment configuration.

Test at minimum:
1. One property with the expected seasonal volume of 2,000–3,000 guest/client records and 15–20 staff accounts.
2. Concurrent staff workflows across front desk, housekeeping, maintenance, guest services, reservations, and accounting.
3. Peak check-in/check-out and cashiering activity, including concurrent folio reads and transactional postings.
4. Multiple properties operating at the same time, with tenant isolation verified under load.
5. Queue backlog, worker restart, API instance restart, database failover/restore, and transient integration failures.
6. Large date-range reports, exports, search, and dashboards without starving interactive operations.

Record p50/p95/p99 latency, throughput, error rate, CPU/memory, database connections, lock waits, slow queries, queue lag, and recovery behavior. Establish explicit service-level targets and the tested concurrency envelope from measured pilot workflows before production approval; do not claim a capacity number without test evidence.

## 5. Delivery sequence

1. Close and stabilize frontend workflows and their domain contracts.
2. Translate this baseline into schema/index/query design and API contracts before implementation.
3. Implement tenant/property authorization and transaction/idempotency foundations before operational modules.
4. Implement observability, pooling, background jobs/outbox, backup/restore, and load-test automation as part of the backend foundation—not as late optimization.
5. Run staged load tests, tune measured bottlenecks, and document the tested capacity envelope before onboarding production properties.

## 6. Explicit non-goals

- No premature microservices, sharding, or distributed cache requirement without evidence.
- No promise that 3,000 guests means 3,000 simultaneous sessions.
- No production capacity claim based solely on unit tests or a successful frontend build.
- No production deployment or real customer data before security, restore, and load-test gates pass.
