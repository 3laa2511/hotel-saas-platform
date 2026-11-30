# 0041 — Integrations & API Management

**Status:** Approved  
**Decision:** Establish a centrally governed integration and API capability for the operating company and its properties.  
**Product boundary:** One responsive Web Application; no separate native mobile application is introduced by this decision.

## 1. Purpose and ownership

The platform will provide a controlled way to connect internal modules, property systems, devices, and approved external services. Integration governance is centralized, while individual integrations may be configured and operated at company or property scope where authorized.

This capability owns integration configuration, credentials references, delivery state, observability, and technical lifecycle. The originating business module remains the source of truth for its business records and rules.

## 2. Integration catalogue and lifecycle

Maintain a catalogue of integrations with:
- Name, purpose, provider/system, owner, technical contact, and business owner.
- Company-wide or property-specific scope.
- Environment and endpoint metadata, enabled/disabled state, and version.
- Data categories, direction, permitted operations, and dependencies.
- Approval, testing, activation, suspension, retirement, and change history.

Use explicit lifecycle states and controlled promotion between development, testing, and production. A configuration change must not silently alter production behavior.

## 3. API management

Provide governed APIs for approved internal and external consumers, including:
- Versioned API contracts and documented compatibility/deprecation policy.
- Authentication and authorization for each consumer and operation.
- Scope-limited credentials, rate limits, quotas, and abuse protection.
- Request validation, pagination, filtering, and consistent error responses.
- Idempotency for retryable operations and safe handling of duplicate requests.
- API usage metrics, audit trails, and consumer-level revocation.

No public API access is implied. External access requires a defined business purpose, an approved consumer, and explicit permissions.

## 4. Webhooks and event exchange

Support controlled event delivery and, where approved, inbound webhook reception:
- Event catalogue with documented schemas and versions.
- Signed/authenticated delivery and replay protection.
- Delivery attempts, acknowledgements, retry policy, and failure visibility.
- Idempotent processing and duplicate-event handling.
- Dead-letter/failure queues and authorized replay or reconciliation.
- Clear distinction between event delivery and successful completion of the underlying business process.

Sensitive payloads should be minimized; prefer references to authorized records over copying unnecessary personal or financial data.

## 5. Device and system integration candidates

The architecture may support integrations with:
- Biometric attendance devices and their vendor software, including export/import workflows.
- POS and restaurant/F&B systems.
- Reservation engines, OTAs, and channel managers.
- Payment providers, bank services, and approved payment terminals.
- Accounting or payroll systems where a justified requirement exists.
- Email, SMS, calendar, identity, telephony, and other business services.
- Property equipment or facility systems where separately approved.

These are candidate integration categories, not commitments to a specific provider, protocol, device, or delivery date. Existing approved workflows—such as attendance file upload—remain valid until a specific device integration is selected and tested.

## 6. Data ownership and synchronization

For every integration, document:
- Authoritative source for each data entity and field.
- Direction of data flow and permitted create/read/update actions.
- Mapping, transformation, validation, and reference-data rules.
- Conflict resolution and reconciliation responsibility.
- Freshness expectations, ordering requirements, and acceptable delay.
- Failure recovery, backfill, and data-correction process.

Avoid uncontrolled bidirectional synchronization. Do not allow an integration to overwrite authoritative business records without an explicit, audited rule. Financial and reservation operations must preserve the relevant module's approval, posting, and idempotency controls.

## 7. Secrets and security

- Store credentials and secrets in an approved secret-management facility, not ordinary database fields, tickets, logs, or documents.
- Never expose secret values after creation; restrict rotation and revocation.
- Use least privilege, scoped service identities, and separate credentials per environment and consumer.
- Encrypt data in transit and use approved encryption at rest.
- Validate inbound requests, signatures, timestamps, and replay protection.
- Record administrative and security-relevant changes without logging tokens, passwords, or sensitive payloads.
- Apply property, company, and role boundaries to every integration action.
- Provide rapid disable/revoke controls and an auditable incident process.

The specific identity provider, secret manager, hosting platform, and security standard are not selected by this decision.

## 8. Monitoring and operations

Provide operational visibility for:
- Connection and authentication health.
- Last successful synchronization and next scheduled run.
- Throughput, latency, error rates, throttling, and provider outages.
- Failed, delayed, duplicated, and quarantined messages.
- Retry history, dead-letter backlog, and reconciliation status.
- Provider limits, credential expiry, and certificate expiry where applicable.

Alerts should be configurable by severity, owner, and operating hours. Monitoring must not expose secrets or unrestricted personal data. Manual replay and resynchronization require authorization and must be audited.

## 9. Administration and access

Separate permissions for viewing integration status, configuring mappings, managing credentials, approving activation, replaying events, and disabling integrations. Use separation of duties for high-risk production changes. Property administrators may only manage integrations within their assigned scope; central IT/platform roles retain governed oversight.

## 10. User experience

All integration administration and operational views are delivered through the same responsive Web Application and the platform's approved UX conventions. No separate mobile app is introduced. Technical details may be presented to authorized IT users while business-facing status remains understandable to operational users.

## 11. Module boundaries and dependencies

Integrations & API Management coordinates with:
- IT & Communications for infrastructure, endpoint, network, and support ownership.
- HR and Attendance for employee/device data exchange.
- Reservations, Revenue, F&B, and Finance for booking, POS, payment, and accounting events.
- DMS for controlled document references.
- Security, Risk, Legal, and Government Relations for approvals, evidence, and compliance.
- Internal Communications for operational notices and outage communications.

It does not replace the business workflows or records owned by those modules.

## 12. Explicit exclusions

This decision does not:
- Select or purchase any vendor, device, payment gateway, OTA, or external service.
- Authorize production credentials, live integrations, data migration, or external data sharing.
- Establish a public developer marketplace or unrestricted public API.
- Approve automatic financial posting, reservation mutation, or payroll changes by an integration.
- Authorize storage of secrets in ordinary application records.
- Authorize implementation, database schema changes, migrations, or production access.

Each material integration requires its own scope, data-flow review, security assessment, test plan, owner, failure/reconciliation procedure, and explicit approval before activation.

## 13. Open questions for later design

- Which existing systems, vendors, device models, protocols, and versions are actually in use?
- Which integrations are essential for the first pilot, and which can remain manual?
- What are the legal, privacy, residency, and cross-border transfer requirements for each data flow?
- Which identity and secret-management services will be approved?
- What API consumers, scopes, quotas, and service-level expectations are needed?
- Which events require synchronous APIs versus asynchronous webhooks or scheduled imports?
- What are the retry windows, ordering guarantees, reconciliation owners, and recovery targets?
- Who may approve production activation, credential rotation, replay, and emergency disablement?
- What provider-specific contracts, costs, support commitments, and exit plans apply?

## 14. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, vendor selection, production credentials, external data sharing, or changes to the existing Supabase project. Those require subsequent design decisions and explicit approval.
