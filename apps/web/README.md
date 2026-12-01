# Hotel Operations Web

Frontend workspace for the Hotel SaaS Platform.

## Stack

- TanStack Start, React, TypeScript
- TanStack Router and TanStack Query
- Tailwind CSS v4, shadcn/ui and Radix UI
- Arabic/English localization with RTL/LTR support
- Bun package manager

## Development

Run from this directory:

```sh
bun install --frozen-lockfile
bun run dev
```

Quality checks:

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

All current dashboard and service fixtures are invented sample data. No operational workflow is connected to a backend yet. Do not represent fixture data as live hotel data or consequential actions as completed.

## Architecture boundary

Screens consume typed service adapters under `src/services`. Fixtures remain under `src/fixtures` and must only be imported by services. The future NestJS API and Supabase integration belong to the canonical platform architecture; never add production credentials or a Supabase service-role key to this browser application.

See the repository ADR-0001 and implementation work orders for the approved stack and delivery boundaries.
