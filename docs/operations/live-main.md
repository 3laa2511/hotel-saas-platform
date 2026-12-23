# Main integration and live access

Start at /access. The root route redirects legacy preview pages to /access before their loaders run. Keep the live route list in sync with any new authenticated pages. API authorization remains server-side. No account or database cleanup runs as part of the merge.

The first parent is feat/mvp-foundation at b7a0390. Keep its operational procurement and stock paths where PI branch drafts overlap. The PI proposals, pending SQL and integration references are design history, outside the foundation migration sequence. Do not replay them against the live database. The old blueprint is retained in Git history.

Treasury and reports use foundation migration 119. The separate financial-control-center migrations are now 120 through 124. Leave VITE_HOTEL_FINANCE_ACCOUNTS unset until those changes have been reviewed, applied in order and reconciled against existing balances. Enabling the switch requires rebuilding the app. It does not grant permissions.

Creating main does not migrate the hosted database or replace existing deployments. Confirm the deployment source and the intended database before switching traffic.
