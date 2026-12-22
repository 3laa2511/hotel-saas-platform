# Frontend workspace rules

- This is the frontend workspace of the canonical Hotel SaaS Platform repository.
- Preserve the existing ivory/bronze visual language and responsive UI foundations unless a reviewed design task requires change.
- All visible text must exist in both Arabic and English message catalogues. Keep message structures aligned.
- Use logical CSS/Tailwind properties so one component works in RTL and LTR.
- Keep data flow fixtures -> services -> screens; screens/components must not import fixtures directly.
- Every fixture-backed record and view must be visibly marked as sample/preview data. Never present demo values as live operational data.
- The four entry audiences are platform owner, management, staff and guest. Portal selection is not authentication and must not grant a role.
- Role preview, selected employee, tenant/property selectors, browser storage and hidden navigation are visual UX only. They are never authentication, authorization or proof of scope.
- The trusted server must validate identity, portal audience, tenant membership, property/department scope and permission for every protected request.
- Do not use Supabase (Auth, PostgREST, hosted database, Storage, Realtime, Edge Functions or direct REST calls). Do not add a substitute identity/database SDK, new provider or paid service until ADR-0002 is explicitly amended by the owner.
- Do not add secrets, provider credentials, production URLs or privileged database access to browser code.
- Unimplemented workflows must remain visibly unavailable; do not fake successful provisioning, check-in, payment, booking changes, employee actions or financial posting.
- Preserve records and applied migration history. Never edit an applied migration; create and review a forward migration only after environment history is verified.
- Run lint, typecheck, tests and production build after meaningful changes, and report commands/results exactly. A test that was not run must not be described as passing.
