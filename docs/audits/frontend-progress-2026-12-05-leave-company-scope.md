# Leave Management Company Scope — 2026-12-05

- **Repository:** `3laa2511/hotel-saas-platform`
- **Branch:** `feat/mvp-foundation`
- **Decision coverage:** Decision 0010 remains partial frontend preview.

## Change

The leave request queue previously applied the selected property filter in every workspace. That prevented company-level HR/management users from reviewing requests belonging to the other properties in their company workspace.

The queue selector now applies:
- Company workspace: all preview requests across properties, for manager roles only.
- Property workspace: requests belonging to the selected property.
- Employee workspace: only the active employee's own requests.

The selector is a pure service helper and has unit coverage for all three scopes.

## Boundaries

This is still in-memory preview data. It does not establish tenant authorization, cross-company boundaries, durable audit history, legal leave policy, balances, payroll deductions, or cross-property employee identity. Those remain backend and policy requirements. Company-wide visibility here is a frontend preview behavior, not a security boundary.
