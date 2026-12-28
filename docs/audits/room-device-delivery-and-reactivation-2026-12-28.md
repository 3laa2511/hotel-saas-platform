# Room device delivery and scoped reactivation

## Operational contracts

- Migration 146 introduces an opt-in, payload-free room-assignment dispatcher. It uses a verified, live, portal-bound and branch-compatible sender session, and a service-only claim/finish contract. Assignment persistence does not depend on the push provider. Claims are unique per device/event, and provider acceptance is not proof of handset delivery. Invalid/expired endpoints are not followed or retried automatically.
- A P-256 VAPID key is generated once per production deployment configuration, encrypted in Supabase Vault, and never shipped in the web bundle. Only the public key is returned to an eligible workforce session. Configure the existing project, not a new database or paid service. Only room assignments trigger immediate background delivery; the older guest/shift queue is not enabled by this configuration. A user must grant operating-system/browser permission and opt in on each supported device; the existing subscription lasts 30 days. No production test users or fake device endpoints are created.
- Migration 147 permits a workforce manager to restore one previously revoked ordinary role (not elevated access) at the same hotel following a recorded scoped departure. The account, salary, and history are preserved. The manager selects a permitted role and supplies a reason; replay does not create additional grants. Former invitations and device subscriptions remain revoked. For ordinary departmental roles, the departure audit must corroborate the revocation; ambiguous multiple matching departments require review.
- Worker inbox defaults to open assignments and allows switching to the full history. The device registration is accessible next to that inbox. Employee profiles allow selecting the inactive filter and choosing an eligible restoration role directly.

## Verification scope

The isolated SQL workflow tests cover inventory master, requisition drafts/review, supplier commercial controls, pricing and tax arithmetic, booking settlements, subledger, settlement corrections, treasury accounts/transfers, payroll and direct owner rates. The isolated browser and API recovery runner tests linked room supplies (canonical stock ledger movements, returnable custody, replay, cancellation), booking/receipt reconciliation, device claim authorization/deduplication and scoped worker reinstatement.

Current production purchase receiving posts accepted physical quantities into the canonical PI-07 stock ledger. The supplier-invoice matching and payable mapping unit tests do not prove a production three-way matching and AP posting workflow. Do not assert fully closed inventory-to-general-ledger accounting, statutory tax invoicing, or device receipt until these are independently accepted with real-world configuration and a real opt-in device. A gross room rate with zero configured tax is not an assertion that tax is legally zero.

## Rollback and operating notes

The two migrations are additive outside the existing employee-record RPC extension. Disabling the private settings singleton stops new delivery claims; no signing material or device subscription is exposed to the client. If push delivery fails, the durable task remains visible in the authenticated inbox. Reactivation is a new authorized relationship, not deletion of a departure. Do not roll back by removing historical records.
