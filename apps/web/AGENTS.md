# Frontend workspace rules

- This is the frontend workspace of the canonical Hotel SaaS Platform repository.
- Preserve the Lovable UI snapshot and its ivory/bronze visual language unless a reviewed design task says otherwise.
- All visible text must exist in both Arabic and English message catalogues. Arabic is the source type; keep English structurally identical.
- Use logical CSS/Tailwind properties so one component works in RTL and LTR.
- Keep data flow `fixtures -> services -> screens`; screens/components must not import fixtures directly.
- Mark every fixture-backed record and view as sample data. Never present demo values as live operational data.
- Role preview is for visual review only. It is not authentication, permission enforcement, or a substitute for server authorization.
- Do not add secrets, Supabase service-role credentials, production URLs, or direct privileged database access to browser code.
- Unimplemented workflows must remain visibly unimplemented; do not fake successful check-in, payments, booking changes, or employee actions.
- Run lint, typecheck, tests, and production build after meaningful changes.
