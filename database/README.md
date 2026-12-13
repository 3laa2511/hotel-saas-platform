# Backend B1 — tenant foundation
Status: SQL foundation implemented in repository; database CI and isolated Supabase staging validation required. Frontend B0.3 closure remains conditional on its final CI.
## Architectural decisions
- PostgreSQL with Supabase Auth is the proposed target. Existing preview roles and employee selectors are not authenticated identities.
- Company is the tenant boundary; property belongs to exactly one company. Every future operational table uses company_id and, where applicable, property_id plus composite foreign keys. Never accept an arbitrary tenant ID as proof of authorization.
- Auth users are independent of tenant memberships. Grants are server-managed, time-bound and revocable; a client cannot grant itself a role. Current foundation exposes read-only company/property metadata, not financial or guest records.
- Role coverage deliberately starts with five company-wide and three property-wide roles. Group, department, self, guest, owner and platform scope must be designed separately before enabling corresponding operational endpoints. Do not treat company metadata access as permission to access all company data.
- No service key in frontend, no previewRole or user_metadata for authorization; operational writes need authenticated server/RPC authorization and transactions. Audit actor must come from verified identity, not request payload.
## Ordered implementation gates
1. B1.1: schema and isolated PostgreSQL tests (this change). Next: validate on a dedicated hotel Supabase staging project; review grants, RLS, real JWT sessions and advisors; generate proper migration history; do not use another application's project.
2. B1.2: authenticated session boundary and role/scope resolver; invitation/provisioning, revocation, effective dates, department/group/self/guest assignments, read-only and platform restrictions; test real sessions and IDOR.
3. B1.3: property settings, rooms and availability; booking transaction and concurrency tests; guest access and privacy.
4. B1.4: front desk, housekeeping, maintenance and HR; scoped API integration with existing service adapters.
5. B1.5: procurement, inventory, AR/AP and finance. Integer minor units, server-enforced currency, atomic posting, immutable posted journals, independent approvals, source idempotency, period locks, audit records. Tests for parallel writes and reversals.
6. B1.6: reports, portfolio aggregation, deployment hardening, backups/restore drill, browser acceptance against isolated staging, operational monitoring and sign-off.
## Verification
The database CI uses PostgreSQL 17 and a disposable auth.uid() adapter, not a real Auth service. SQL tests cover cross-company foreign keys, per-property scope, company scope, membership privacy, anonymous denial, self-escalation, immediate membership and grant revocation. Never apply bootstrap_ci.sql to a hosted database. SQL under foundation is a reviewed draft, not a deployed Supabase migration. Frontend remains preview until each slice is wired and tested end to end.
