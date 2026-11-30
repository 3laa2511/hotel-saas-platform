# ADR-0001 — Application & Backend Foundation

- **Status:** Proposed baseline; confirmed product constraints are binding, technical selections marked Proposed/TBD require explicit acceptance before scaffold.
- **Date:** 2026-11-30
- **Decision owners:** Product owner + engineering
- **Scope:** Pilot-property application foundation; no production integration or deployment authorization.

## 1. Context

The repository audit found a documentation-only branch at the audited HEAD. There is no application code, package manifest, backend, database schema/migrations, authentication implementation, test suite, or CI workflow to preserve. The project therefore needs an explicit foundation decision before scaffolding.

The approved operating model is one hotel-operating company with multiple properties, central Head Office, and one pilot property first. The product is one responsive browser-based Web Application with Arabic/English and RTL/LTR. PostgreSQL is the source of truth; the initial architecture is a modular monolith. The trusted backend owns business rules, authorization, validation, and privileged data access. Lovable is the UI/design-system contributor; Codex/backend engineering owns backend, data, security, migrations, CI, and tests.

This ADR intentionally separates already-confirmed constraints from implementation choices that have not yet been approved.

## 2. Decision summary

| Area | Status | Decision / direction |
|---|---|---|
| Product topology | Confirmed | One responsive browser-based Web Application; no native apps |
| Operating/customer model | Confirmed | One operating company and its property portfolio; pilot one property first |
| Architecture style | Confirmed | Modular monolith; no microservices without measured need |
| System of record | Confirmed | PostgreSQL is the authoritative transactional source of truth |
| Backend trust boundary | Confirmed | Backend owns authentication integration, authorization, validation, business logic, and privileged DB access |
| Frontend/backend integration | Confirmed | Contract-first; frontend mocks must implement the same versioned contract |
| Frontend technology | Proposed | React + TypeScript; exact framework/build tool remains TBD |
| Backend runtime/framework | TBD | Select after repository/tooling and deployment constraints review |
| Database access | TBD | Select typed query layer/driver; migrations remain versioned SQL |
| API style | Proposed | Versioned HTTP API with OpenAPI contract; confirm REST conventions and error format |
| Authentication provider | TBD | Select one identity/session approach; do not combine competing identity systems |
| Authorization | Confirmed | Server-side, deny-by-default, scoped by company/property/department/role |
| RLS | Proposed | Defense-in-depth PostgreSQL RLS after trusted context propagation and adversarial tests are designed |
| File/object storage | TBD | Private storage adapter; provider and data-region constraints require decision |
| Background jobs | Proposed | Durable retryable jobs/outbox where required; provider TBD |
| Hosting/deployment | TBD | Evaluate regional/data residency, latency, contracts, operational burden, and cost |
| CI | Proposed | GitHub Actions quality gates; exact jobs after stack selection |
| Observability | Proposed | Structured logs, error monitoring, metrics, audit events; provider TBD |
| Monetary representation | Confirmed | Integer minor units + ISO currency; no floating point |
| Production access | Confirmed restriction | No production credentials, migrations, integrations, or deployment without separate explicit approval |

## 3. Confirmed constraints

### 3.1 Application and domain architecture

- Use a modular monolith with explicit domain boundaries.
- Keep one primary transactional PostgreSQL database initially.
- The company and property scopes must be explicit in the domain model; group-wide access is permissioned.
- Business modules own their authoritative records. UI aggregation does not create duplicate sources of truth.
- Keep reservation, inventory, payment, invoice, and ledger states distinct.
- Use database transactions, constraints, and idempotency for consequential workflows.
- Money is stored as integer minor units with an explicit ISO currency code.
- Posted financial records are corrected through reversals/adjustments, not silent mutation.

### 3.2 Security and authorization

- Backend authorization is mandatory for every sensitive read/write.
- Never trust company/property/department IDs, roles, permissions, or approval state from the browser.
- Derive scope from verified identity and server-side membership records.
- Default deny; least privilege; separation of duties for sensitive actions.
- RLS is not a substitute for backend authorization. If enabled, it must be tested as defense in depth with the same trusted context model.
- Secrets remain server-only and in an approved secret manager.
- Use synthetic data in development and tests.

### 3.3 Frontend and contributor boundaries

- Lovable builds visual system, responsive shell, screens, accessible interactions, localization, and mock API adapters.
- Codex/backend engineering owns API/domain contracts, backend, PostgreSQL schema/migrations, authorization, RLS, tests, CI, and integration.
- No two contributors modify the same files concurrently.
- Lovable mock adapters must be visibly identified as fixtures and must never report fake success for bookings, payments, approvals, or inventory operations.
- The canonical GitHub repository remains `3laa2511/hotel-saas-platform`; work occurs on feature branches and reviewed PRs, never direct pushes to `main`.

## 4. Proposed technical direction (not yet accepted)

The following is a candidate direction for the pilot, not an approved final stack:

1. **Frontend:** React + TypeScript, with a framework chosen after comparing routing, server rendering needs, localization/RTL, developer workflow, and hosting constraints.
2. **Backend:** a clearly separated trusted server application/module within the modular monolith. Choose runtime/framework based on team familiarity, ecosystem maturity, deployment compatibility, and testability.
3. **API:** versioned HTTP endpoints described by OpenAPI. Define common request validation, pagination, date/time rules, money schemas, error envelope, authorization failures, and idempotency headers before parallel implementation.
4. **Database:** PostgreSQL with committed SQL migrations, foreign keys, unique/check constraints, appropriate indexes, transaction boundaries, and real-PostgreSQL integration tests.
5. **Database access:** choose one typed query builder/ORM or a small explicit SQL layer; avoid multiple competing persistence abstractions.
6. **Authentication:** select one provider/approach only after defining staff, guest, internal Super Admin, invitation, MFA, recovery, and session requirements. The provider must not become the business authorization source of truth.
7. **RLS:** if selected, use transaction-scoped trusted context and policies that fail closed. Add adversarial tests for cross-company/property reads and writes. Do not enable broad policies merely to make the UI work.
8. **Storage:** private object storage behind backend authorization, scoped signed access, retention controls, and audit logging. Provider remains TBD.
9. **Jobs/events:** use a durable job mechanism for retryable notifications and integrations. Use a transactional outbox when a committed business transaction must reliably publish an event.
10. **Hosting:** no provider is selected. Evaluate regional hosting/data transfer obligations, latency to pilot users, PostgreSQL location, backups/restore, observability, contractual terms, and cost before choosing.
11. **CI:** after stack selection, add reproducible install, formatting/lint, typecheck, unit tests, PostgreSQL integration tests, migration validation, build, and relevant security checks.

## 5. Alternatives considered

### A. Single full-stack framework with embedded server operations
**Advantages:** fewer deployables, straightforward local development, potentially simpler first release.  
**Risks:** boundaries can blur if privileged operations, UI, and data access are not strictly separated; hosting/runtime constraints must be reviewed.

### B. Separate frontend and backend deployables from day one
**Advantages:** explicit API boundary and independent scaling/deployment.  
**Risks:** extra infrastructure, auth/session complexity, local orchestration, and operational overhead before the team or workload requires it.

### C. Microservices
**Rejected for the initial foundation.** No current scale, independent team ownership, or isolation requirement justifies distributed transactions and operational complexity.

**Recommendation:** start with a modular monolith and a strict internal backend boundary. Whether the frontend and backend share one deployable or use separate deployables remains a technical selection to make after the stack evaluation; do not let deployment topology weaken the trust boundary.

## 6. Required architecture gate before scaffolding

Before creating application code, approve a short technical selection covering:

- Frontend framework and package manager.
- Backend runtime/framework and deployable boundary.
- PostgreSQL provider/environment plan and database access layer.
- Authentication/session provider and identity model.
- Company/property/department authorization model and RLS decision.
- API style, versioning, OpenAPI ownership, error contract, and idempotency convention.
- Private file storage provider and data-region constraints.
- Background jobs/outbox strategy.
- Hosting, environments, secrets, backups, restore, and observability.
- CI commands and required PostgreSQL test service.

Any provider choice must be supported by current official documentation and checked against the pilot's legal, data residency, and operational requirements.

## 7. First implementation slice after acceptance

The first end-to-end slice should establish:

1. Application shell and localization foundation.
2. Company and pilot property records.
3. User identity, company/property memberships, roles, and permissions.
4. Server-side authorization and audit events.
5. PostgreSQL migrations and real-database integration tests.
6. Versioned API contract and frontend mock adapter using the same schemas.
7. CI quality gates.

Do not expand to reservations or financial workflows until identity, scope, and audit foundations are proven.

## 8. Consequences and risks

- The team must settle the TBD provider/framework choices before scaffold to avoid churn.
- Contract-first work adds a small upfront design cost but reduces Lovable/Codex integration risk.
- PostgreSQL integration tests are mandatory; mocked repositories alone cannot prove constraints, transactions, or isolation.
- RLS can provide valuable defense in depth but increases complexity; it must be designed with the trusted server context rather than added as a superficial checkbox.
- No production resource or live data is touched by accepting this ADR.

## 9. Acceptance checklist

- [ ] Product owner accepts the proposed technical selections or records changes.
- [ ] Frontend framework/package manager selected.
- [ ] Backend runtime/framework and deployable boundary selected.
- [ ] PostgreSQL hosting and data-region approach selected for non-production first.
- [ ] Database access and migration tooling selected.
- [ ] Authentication/session model selected.
- [ ] Authorization matrix and RLS approach reviewed.
- [ ] API/OpenAPI contract conventions accepted.
- [ ] Storage/jobs/hosting/observability choices documented.
- [ ] CI and PostgreSQL integration-test strategy accepted.

Until these items are accepted, this ADR is a decision framework and recommendation—not permission to create production resources, connect credentials, or deploy.
