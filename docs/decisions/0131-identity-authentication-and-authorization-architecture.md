# 0131 — Identity, Authentication, Authorization & Access Architecture

- **Status:** Architecture direction proposed; detailed security policy and provider selection remain open
- **Decision area:** Platform identity, guest/staff/company access, authorization, account lifecycle, and tenant isolation
- **Product surface:** One responsive web application with distinct public, guest, workforce, company, owner, and platform experiences
- **Related decisions:** 0005, 0045, 0053, 0079, 0080, 0081
- **Scope:** One operating company manages multiple properties; the platform itself supports multiple independent SaaS customer companies

## 1. Purpose and non-negotiable boundaries

Establish one coherent identity and access architecture so guests, employees, hotel managers, company executives, owners, and platform operators enter the same web product but receive only the experiences and data authorized for them.

Authentication answers **who is signed in**. Authorization answers **what that identity may do, to which records, within which company/property/department, and under which conditions**. A successful login must never imply broad application access.

Keep these records distinct:
1. Person / guest profile.
2. Employee or contractor personnel record.
3. Login identity and authentication factors.
4. Company membership and property/department assignments.
5. Role assignments and explicit permission grants.
6. Reservation-party relationships and delegated guest access.
7. Active sessions and security events.

No person, employee, guest, company membership, job title, email address, phone number, or booking reference automatically grants another kind of access.

## 2. Recommended application entry experience

The root domain is the public-facing hotel/company web experience, not an employee dashboard or forced login screen.

Recommended public navigation:
- Home / discover this operating company's properties.
- Property details, accommodation categories, approved offers and facilities.
- Availability search and direct booking.
- Manage booking / guest account.
- Guest help and contact.

Provide clear entry points:
- **Book a stay** — public booking flow; no account required to begin or complete a reservation unless a later approved rule requires it.
- **Guest account** — guest sign-in, registration, booking lookup and stay self-service.
- **Staff & management** — staff/company sign-in; no public staff self-registration.
- **Platform operations** — separately protected platform-operator entry, not advertised as a normal guest/staff option.

A single authentication service may serve these audiences, but their account types, onboarding policies, authorization scopes, and post-login destinations remain distinct. A sign-in screen may offer the appropriate audience route; it must not rely on a user-selected role as proof of authority.

Suggested route family (exact URL names can be finalized during UI implementation):
- Public: `/`, `/properties/:slug`, `/book`, `/booking/:reference`.
- Guest: `/guest/sign-in`, `/guest/sign-up`, `/guest/recover`, `/guest/account`, `/guest/bookings`.
- Workforce/company: `/staff/sign-in`, `/staff/invitation`, `/staff/recover`, `/workspace`.
- Platform: `/platform/sign-in` or a protected platform route with a distinct privileged policy.

These are frontend route proposals, not production endpoints or provider selections.

## 3. Public booking and guest account journey

1. A visitor can browse public property content and search availability without signing in.
2. The visitor selects a property, dates, party composition, accommodation, and an eligible rate/offer.
3. The booking journey displays the authoritative quote snapshot, inclusions, restrictions, taxes/fees only when configured and approved, cancellation/deposit terms, and total price. Unknown or unapproved amounts must never be invented.
4. Collect only required lead-guest and party details. Distinguish booker, lead guest, occupants, payer, invoice recipient, and authorized representative.
5. Allow checkout as a guest. Do not force account creation merely to increase conversion.
6. Confirm the reservation only after the Reservations workflow accepts it and the applicable inventory/availability and price checks succeed. A frontend preview must clearly state that it is not a real reservation.
7. Offer account creation/sign-in after booking, or an invitation/activation link sent through an approved verified contact channel.
8. Link the signed-in account to the guest profile and reservation only after the approved identity and reservation-access verification. Verifying an email/phone proves control of that contact method, not legal identity or ownership of every booking using that contact.
9. The guest account lists only reservations and stay resources for which the identity has an explicit authorized relationship.
10. A guest without an account may use a controlled booking-reference plus verification-factor access flow, subject to rate limits, expiry, revocation, and anti-enumeration protections.

Guest account creation must not create a reservation, change payment status, establish payer authority, or grant access to other party members' private details.

## 4. Workforce and company onboarding

- Staff accounts are invitation/provisioning only. No public employee self-sign-up.
- HR may create an employee record without creating a login.
- An authorized manager or identity administrator requests an account invitation for a specific person, company, property, department, and initial role/scope.
- Invitation is single-use, expiring, revocable, and does not activate access until accepted and required verification is complete.
- A manager cannot grant permissions beyond the manager's own delegation authority or create a platform administrator.
- Company owner/initial company administrator onboarding must be controlled by an approved company-registration, verification, and platform-provisioning workflow. Public self-registration must not instantly create a trusted operating company or grant platform privileges.
- External contractors and temporary workers may receive limited, effective-dated accounts without being misclassified as employees.
- Suspension, leave, termination, transfer, and contract expiry trigger access review and revocation while preserving historical HR/business records.

## 5. Role and permission model

Use a hybrid model:
- **RBAC:** reusable role templates express job responsibilities.
- **Scoped assignments:** each role assignment binds the user to an explicit scope and effective period.
- **ABAC / policy conditions:** evaluate attributes of the actor, target record, operation, workflow state, time, and relevant business context.
- **Explicit grants:** exceptional permissions are separately approved, narrow, time-limited, and audited.

Permission shape:
`subject + action + resource + scope + conditions + validity`

Example actions include `read`, `create`, `update`, `assign`, `approve`, `complete`, `cancel`, `export`, `manage_access`, and `view_sensitive_fields`. Do not use one generic `manage` permission where distinct actions create materially different risks.

Supported scope hierarchy:
- Platform.
- SaaS customer company.
- Operating group / region (where configured).
- Property / hotel.
- Department / team.
- Self / assigned work.
- Specific record / reservation / guest / folio where explicitly granted.

A role assignment must include its scope reference, status, effective-from, optional effective-to, assigning actor, reason, and audit history. Multiple simultaneous roles are allowed where authorized; conflicts and prohibited combinations require explicit policy.

## 6. Initial role catalogue and intended boundaries

Role templates are starting points, not automatic permissions:

| Audience / role | Default scope | Intended access |
|---|---|---|
| Platform Super Admin | Platform | Company provisioning, platform configuration, subscription/entitlement controls, platform audit; no automatic unrestricted guest/finance access |
| Company Owner / Executive | Company | Portfolio overview, company governance, approved financial/operational reports and delegated company administration |
| Head Office Admin | Company | Central departments, policies, people/access administration within delegated scope |
| Regional / Operations Director | Assigned group/region | Operational oversight across assigned properties, exceptions and approved reports |
| Property General Manager | Property | Property operations and delegated department oversight |
| Department Manager | Property + department | Team queues, assignments, quality, approvals explicitly granted within the department |
| Front Desk Staff | Property + department | Reservation/front-desk workflows and only the guest/folio fields required for the task |
| Housekeeping Staff | Property + self/assigned tasks | Assigned room tasks, safe room information, status updates and completion evidence; no finance, HR, or company administration |
| Maintenance Technician | Property + assigned work orders | Assigned work orders, relevant assets/parts and completion evidence |
| Finance / Cashier | Property/company + finance | Authorized folios, tenders, reconciliation and financial reports; no unrelated HR/guest sensitive data |
| HR Manager | Company/property HR scope | Employee records and permitted HR fields; payroll/sensitive fields separately permissioned |
| Employee Self-Service | Self | Own profile fields, schedules, attendance, leave and personal requests only |
| Guest | Explicit guest/reservation grants | Own authorized reservations, stay information, permitted services, messages and billing views |
| Owner / Investor / Board | Explicit owner portfolio scope | Approved read-only portfolio and performance information; no default operational mutation |
| Auditor | Assigned audit scope | Read-only records/evidence within the approved review boundary |

Avoid granting broad company or property access just because a person is a manager. Finance, payroll, identity documents, security events, support impersonation, exports, and access administration require separate permissions and, where appropriate, separation of duties.

## 7. Authorization enforcement and tenant isolation

- Deny by default. New routes, APIs, resources, exports, and file downloads are inaccessible until explicitly authorized.
- Check authentication, account state, role assignment, scope, record relationship, and operation permission on every server request.
- Client-side route guards and hidden navigation are UX only, never the security boundary.
- Derive tenant/company/property context from verified server-side identity and active authorized membership. Client-supplied company/property IDs are selectors, not proof.
- Enforce ownership/scope in data-access queries and PostgreSQL Row Level Security as defense in depth. Ordinary tenant request roles must not bypass RLS.
- Set tenant context transaction-locally for pooled database connections and re-establish it for each transaction.
- Test cross-company and cross-property denial for every tenant-owned data family, including reports, files, caches, exports, queues and background jobs.
- Cross-company/platform support access must use a separate explicit privileged workflow, never an implicit bypass.

## 8. Sensitive and high-risk actions

Consider step-up authentication, MFA, dual approval, or re-authentication according to risk for:
- Platform administrator and company owner access.
- Creating or changing privileged roles and access scopes.
- Payroll, bank/payment configuration, refunds, high-value adjustments, and financial exports.
- Bulk guest/employee data exports and sensitive identity-data access.
- Support access to a customer's environment.
- Security policy changes and audit-log administration.

Emergency/support access must be time-limited, reason-bound, narrowly scoped, visible to the customer where appropriate, and fully audited. A platform operator does not automatically receive access to guest records or hotel operational screens.

## 9. Session, recovery and account lifecycle

Define explicit account states and transitions, including invited, pending verification, active, locked, suspended, recovery pending, revoked, and closed. Keep guest and workforce lifecycle policies distinct where business risk differs.

- Secure session creation, renewal, expiry, logout, revocation, and concurrent-session controls.
- Invalidate sessions and re-evaluate authorization after role/scope changes, account suspension, termination, or suspected compromise.
- Provide safe recovery that does not reveal whether an account, guest profile, or reservation exists.
- Apply rate limits, abuse detection, credential-stuffing protection, and security notifications.
- MFA policy and session durations must be approved by security governance; do not invent a universal duration.
- Do not store plaintext passwords, one-time codes, recovery secrets, or provider credentials.

## 10. Required frontend experiences

Public:
- Public home and property discovery/detail pages.
- Availability search and complete booking wizard.
- Quote and booking review; confirmation / pending / failed / expired states.
- Booking lookup with verification.
- Clear guest and staff entry points.

Guest:
- Sign-in, sign-up, verification, recovery, logout and session/security states.
- Guest dashboard, authorized booking list/detail, stay details, guest services, messages, permitted folio view, profile/preferences/privacy.
- Account-linking and reservation-access verification states.
- Empty, loading, denied, expired-link, locked, and recovery states.

Workforce/company:
- Staff sign-in, invitation acceptance, verification, recovery and logout.
- Workspace chooser when multiple valid memberships exist.
- Active company/property context selector constrained to authorized memberships.
- Role-specific dashboard and navigation.
- Employee self-service.
- People/access administration: employees, accounts, invitations, role templates, scoped assignments, effective dates, approvals, revocation, access review and audit trail.
- Permission-denied and request-access states.
- Assigned-task views for operational staff, including Housekeeping and Maintenance.
- Company owner and management portfolio dashboards.

## 11. Required acceptance tests

- Guest checkout can complete without account creation where policy permits.
- Guest account linking requires verified and explicit reservation access; same email/phone alone cannot expose another person's reservation.
- Guest A cannot read Guest B's reservation, folio, messages, files, or requests by changing identifiers.
- Staff invitation is scoped, expires, is revocable, and cannot self-select privileged roles.
- Employee creation does not automatically create an account.
- Housekeeping staff sees only permitted property/team/assigned room tasks and cannot access finance, payroll, or company administration.
- A transferred or terminated employee loses obsolete scope without losing historical business records.
- A property manager cannot access an unassigned property by editing a URL or request parameter.
- A company user cannot read another SaaS company's data.
- A platform support operator has no customer data access without a separate approved support grant.
- Permission changes and denied sensitive actions are auditable.
- API, UI, export, file and background-job authorization paths are tested; UI-only hiding does not count as passing.

## 12. Decisions still open before backend implementation

- Authentication provider and deployment model; no vendor is selected by this record.
- Email/SMS delivery providers, OTP/password/passkey mix, and costs.
- MFA requirements by role and action.
- Exact company-registration and verification workflow.
- Final permission catalogue, role conflict matrix, separation-of-duties rules and field-level classifications.
- Session duration, device/session policy, recovery escalation and lockout thresholds.
- Applicable legal requirements for guest registration, identity checks, privacy, retention and consent in each operating jurisdiction.
- Whether a guest may create an account before any booking, and which non-booking services may be used anonymously.
- Exact route names, copy and visual designs.

## 13. Implementation guardrails

This is an architecture/planning record, not approval to connect a live identity provider, deploy authentication, create production users, create database migrations, or alter production data. Frontend screens may use clearly labelled local preview data only until the user explicitly approves backend identity implementation and the remaining security decisions are resolved.
