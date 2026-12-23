# Independent PostgreSQL recovery profile

This profile targets a fresh PostgreSQL 17 cluster. The 2026-12-23 recovery decision supersedes the original hosted identity requirement for this branch. The web server uses a PostgreSQL URL supplied through the server-only HOTEL_DATABASE_URL variable. The previous REST adapter is retained for injected test configurations only.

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
- The bootstrap provides only the identity tables and metadata needed by the foundation. Sign-up confirmation, object storage and delivery of external notifications require independent implementations before cutover. Native password recovery requires the forward installation and mail delivery verification below.
- Preserve existing user, company and property UUIDs. No account export or import is included. Rehearse restoration, bcrypt compatibility, blocked accounts, grant expiry, balances and occupancy in an authorized isolated copy before any cutover. Never import live session tokens.
- Migration 128 classifies only explicit standalone creations with a single matching hotel. Historical multi-property companies remain intact. Unclear ownership requires reconciliation.
- Financial controls using extended accounts remain gated pending balance reconciliation. A passing cash collection does not certify payroll or the general ledger.

## Native password recovery (reviewed forward installation required)

`password-recovery.sql` is a **new independent-profile forward SQL script**, not a Supabase migration. It must be installed by an authorized operator before deploying the matching server commit; the isolated check installs it automatically. Do not run it on a hosted Supabase database. It creates runtime-only operations for one-use hashed recovery tokens, 15-minute expiry, per-address throttling, password replacement and atomic session revocation. Login serializes its final credential check with password replacement.

Public recovery email requests remain disabled unless server-only `HOTEL_AUTH_PASSWORD_RECOVERY_ENABLED=true`, `HOTEL_RESEND_API_KEY`, `HOTEL_EMAIL_FROM` and an explicitly trusted HTTPS `HOTEL_AUTH_RECOVERY_REDIRECT_URL` ending in `/access` are configured. No new email account is created. A generic 202 means the request was processed, not that an address exists or an email was delivered. Unconfirmed provider sends invalidate their token and log only a generic diagnostic; no automatic retry. Configure edge abuse limits and actual verified sender delivery in authorized staging before enabling. The isolated tests do not send real email.

## Staff invitations to already verified accounts

Install `staff-invitation.sql` after the independent profile's foundation and portal SQL. A branch-bound staff session with a currently valid invitation may reach the existing acceptance screen before it has workforce grants. Its operational directory is empty, and only identity/session verification, scopes and invite acceptance are allowed until the existing database invitation transaction creates a scoped grant. Revoked, expired or wrong-recipient invitations cannot grant access. Native new-account email confirmation remains a separate release gate.

## Native new-account confirmation

Install `staff-signup.sql` after the previous independent-profile scripts. An invitation proof creates a short-lived pending registration, not an Auth account or grant. The mail link contains a separate one-time token (digest only in PostgreSQL); the recipient must also enter the chosen password before a verified account is created. The invitation's live eligibility is rechecked under lock, existing accounts are never overwritten, and the recipient still accepts the original invitation after signing in. Creation requires explicit `HOTEL_AUTH_STAFF_SIGNUP_ENABLED=true`, the existing Resend sender credentials, and a trusted HTTPS `HOTEL_AUTH_STAFF_CONFIRM_REDIRECT_URL` ending in `/staff/login`. Do not enable until authorized staging delivery and edge abuse limits have been verified; tests use no external email.
