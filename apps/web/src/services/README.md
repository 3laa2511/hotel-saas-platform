# Services (data access)

The single seam between the UI and data. Each function returns a typed promise and each
`*QueryOptions` helper wraps it for TanStack Query. Today they resolve fixtures from
`src/fixtures`; to connect a backend, replace the function bodies with API calls and keep
the signatures and return types.

Rules
- Screens and components never import `src/fixtures` directly.
- Return plain, serializable data that matches `src/types`.
- Keep `isSample` truthful: set it to `false` only when the data really comes from the backend.