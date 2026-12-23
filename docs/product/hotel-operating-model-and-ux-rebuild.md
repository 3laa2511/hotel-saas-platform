# Hotel Operating Model and UX Rebuild

Status: approved product direction; implementation not yet complete.
Scope: redesign the product experience while preserving PostgreSQL security boundaries and server-side business rules.

## Product roles and workspaces

### Platform owner
- Create/manage tenant companies and hotels/properties.
- Complete company/property profile: legal/trading name, brand, property code, address, contacts, timezone, currency and operating configuration.
- Create management accounts and invite staff; assign property, department, role and explicit capabilities.
- Manage tenant lifecycle, subscription/trial and support; inspect audit history without silently impersonating hotel staff.

### Hotel management
- Manage hotel profile, operating setup, staff lifecycle, invitations and transfers.
- Configure role templates and per-person capabilities: view, create, edit, approve, refund, export and administer.
- Review guest communication, attendance/presence, operational queues and audit events.
- Sensitive actions require explicit permission and server-side authorization.

### Staff workspace
- Dedicated staff sign-in and workspace scoped to assigned company/property.
- Reservation and guest context is read-only by default for reception agents unless explicit capability grants editing.
- Task inbox and guest-request queue; eligible staff can claim, accept, reply, hand off or close conversations.
- Attendance check-in/out tied to a published shift and server timestamp.
- Presence states: available, busy, break, restroom, off-shift. Presence is distinct from attendance; breaks do not silently punch out.
- Only eligible available staff (or explicitly assigned staff) receive new conversations. Assignment/handoff must be atomic and auditable.

### Guest workspace
- Guest enters a property code (example: HO-01) plus a secure, expiring, revocable guest access code/token issued by reception.
- Property code identifies the hotel only; it is not an authentication secret.
- Guest sees only their own stay: hotel identity, room, dates, charged/paid/outstanding amounts and currency, service requests/statuses, checkout and returnable-item checklist.
- Guest can start a reception conversation, view replies/history and receive clear delivery/status feedback.
- Guest access is stay-scoped and revocable; it must not expose another guest's records.

## Experience and information architecture
- Four distinct entry experiences: platform owner, hotel management, staff and guest.
- Do not force all roles through one generic dashboard or navigation.
- Desktop: persistent role-aware sidebar, page title/breadcrumb, primary action, contextual filters, readable tables and detail drawers.
- Mobile: task-first navigation, compact bottom navigation, full-width forms, no horizontal overflow and sticky primary actions where appropriate.
- Arabic-first complete RTL; English LTR. Dates/times use the property's configured timezone.
- Every screen has loading, empty, error, forbidden and success states.
- No fake success. Mutations are confirmed only after server response; retryable operations use idempotency keys.
- Preview/fixture state must be visibly and technically separated from live tenant data.

## Existing backend foundations found during audit
- Tenant/company/property setup and directory: migrations 001-004, 097, 125, 128; identity.server.ts.
- Staff invitations, grants and workforce management: migration 005 and 049-084; /api/reservation/workforce.
- Shift-based attendance and server-side punch validation: 049_workforce_attendance.sql and later attendance/dispatch migrations.
- Guest service tickets for cafe/supply/message/complaint and staff replies: 101_guest_services.sql.
- Guest booking ownership/claim and booking updates: migrations 011, 103 and customer booking APIs.
- Authentication/session exchange and portal-scoped sessions: api.auth.* and portal-session.server.ts.

These are foundations, not proof that the requested end-to-end UX is complete. Current attendance page uses preview providers; guest-services page also uses preview providers. Current guest login accepts company/property UUID search parameters, not the requested property-code plus secure guest-code flow. Existing guest message tickets are request/reply primitives, not a full live conversation assignment/presence system.

## Gaps to implement
1. Replace preview-backed operational screens with server-backed loaders/actions without changing unrelated approved visual components.
2. Build property-code lookup and secure guest access-code issuance, verification and revocation. Never use the public property code as a credential.
3. Build a stay-scoped guest portal read model for hotel identity, folio totals, payments, requests and checkout/returnable items.
4. Build durable conversations, messages, assignment/claim, handoff, unread state and audit trail. Assignment must be transaction-safe; message creation idempotent.
5. Add staff presence with server-owned timestamps, allowed transitions, stale-presence expiry and separate attendance relationship. Break/restroom must not count as available.
6. Enforce role/capability checks in server and database functions for every read/mutation; UI visibility is only a usability layer.
7. Create guided onboarding: company -> hotel/property -> configuration -> management account -> departments/roles -> staff invitations -> go-live checklist.
8. Rebuild role workspaces with coherent navigation and accessible responsive UI.

## Delivery phases and acceptance gates
### Phase A — recovery and baseline
- Restore approved frontend baseline and keep backend changes isolated.
- CI: typecheck, unit, build, desktop/mobile browser checks and isolated PostgreSQL portal acceptance.
- No production database changes or production deploys.

### Phase B — tenant onboarding and access control
- Guided company/property setup, management/staff invitations and capability matrix.
- Tests prove cross-tenant/property denial and role-specific read/write boundaries.

### Phase C — staff workbench
- Dedicated employee login, staff dashboard, reservation/guest context and request queue.
- Server-backed attendance and presence controls.
- Reception reservation data is read-only unless explicit capability grants changes.

### Phase D — guest portal and conversations
- Secure property-code plus guest-code access and stay-scoped portal.
- Folio/payment/requests/checkout checklist.
- Durable two-way conversations, assignment, handoff, availability routing and notifications.

### Phase E — UX system rebuild and hardening
- Role-specific information architecture and reusable layout/form/table patterns.
- Arabic RTL / English LTR and mobile-first regression coverage.
- Accessibility, loading/empty/error/permission states, performance and security review.

## Non-negotiable safeguards
- Preserve existing migrations and business rules; add forward-only migrations with rollback notes.
- No production migration or production deployment during implementation.
- No main-branch push; use isolated feature branches and reviewable PRs.
- Never replace live server-backed functionality with local preview state.
- Never weaken tenant scoping, authentication, RLS or database authorization to make a screen work.