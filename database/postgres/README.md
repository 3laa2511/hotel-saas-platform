# Independent PostgreSQL recovery profile

This profile targets a fresh, disposable PostgreSQL 17 cluster for automated integration tests only. It does not replace the existing hosted Supabase Auth/PostgREST integration. Hosted deployments must continue to use HOTEL_SUPABASE_URL and HOTEL_SUPABASE_PUBLISHABLE_KEY. The native PostgreSQL adapter is enabled only when NODE_ENV=test and HOTEL_TEST_POSTGRES_ADAPTER=true are both explicitly set by the isolated test runner; never set this flag in Vercel or another hosted environment. HOTEL_DATABASE_URL is server-only and must point exclusively to the disposable cluster during this test.

## Run the isolated journey

Use a non-root account, PostgreSQL 17 binaries on PATH, Node 24, Bun and Chromium. Run from the repository root.

```sh
(cd apps/web && bun install --frozen-lockfile && bun run build)
bash database/postgres/check.sh
```

Set CHROMIUM_PATH to a local Chromium executable if a Playwright-managed browser is unavailable. Ports 56101 and 58206 must be free on loopback. The script starts a private cluster with a random password, loads the bootstrap, all numbered foundation migrations and portal authorization, and runs the built server with a disposable login. It deletes only its own temporary cluster. Never run the bootstrap or fixture setup on an existing deployment.

## Boundaries

- The runtime login must be NOINHERIT with membership in hotel_runtime only. Do not supply a schema owner, superuser, or service credential. Off loopback the client verifies TLS. A production connection pool and its budget still need validation.
- Access tokens expire after 30 minutes. The rotating refresh session has an absolute eight-hour deadline. Every protected RPC checks account status, membership and portal access. Portal choice never grants a role.
- The bootstrap provides only the identity tables and metadata needed by the foundation. Sign-up confirmation, password recovery, object storage and delivery of external notifications require independent implementations before cutover.
- Preserve existing user, company and property UUIDs. No account export or import is included. Rehearse restoration, bcrypt compatibility, blocked accounts, grant expiry, balances and occupancy in an authorized isolated copy before any cutover. Never import live session tokens.
- Migration 128 classifies only explicit standalone creations with a single matching hotel. Historical multi-property companies remain intact. Unclear ownership requires reconciliation.
- Financial controls using extended accounts remain gated pending balance reconciliation. A passing cash collection does not certify payroll or the general ledger.
