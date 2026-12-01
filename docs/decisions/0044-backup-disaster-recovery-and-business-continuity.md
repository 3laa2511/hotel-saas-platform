# 0044 — Backup, Disaster Recovery & Business Continuity

**Status:** Approved  
**Decision:** Establish company-wide governance for backup, disaster recovery, and continuity of hotel operations.  
**Product boundary:** Management, monitoring, evidence, and continuity procedures are accessible through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and scope

Protect the confidentiality, integrity, availability, and recoverability of the platform's business data and supporting services. Enable the operating company and its properties to respond to outages, cyber incidents, infrastructure failures, accidental deletion, and other disruptive events.

This capability governs plans, evidence, readiness, and coordination. Actual backup execution may be provided by approved infrastructure or service providers; this decision does not select one.

## 2. Backup policy and coverage

Maintain an approved inventory of systems and data requiring protection, including:
- Production databases and transaction records.
- Uploaded documents, images, and other private object/file storage.
- Application configuration and infrastructure definitions.
- Integration configuration and non-secret operational metadata.
- Audit records and other records required for legal or operational continuity.
- Supporting services and dependencies needed to restore the application.

For each asset, document its owner, criticality, source, backup method, frequency, retention, encryption, storage location, and restoration procedure. Secrets and credentials must be handled through an approved secret-management and recovery process, not copied into ordinary backup inventories or reports.

## 3. Backup methods and protection

The eventual technical design may use:
- Scheduled full and incremental backups where supported.
- Database transaction-log archiving and Point-in-Time Recovery (PITR), where supported.
- Versioned or immutable object/file backups.
- Encrypted copies stored separately from the primary failure domain.
- Infrastructure-as-code and configuration backups.
- Separate backup credentials and least-privilege access.

Backup design must account for ransomware, compromised production credentials, accidental deletion, provider outage, and regional failure. At least one recovery path should be protected from ordinary production administrator compromise where the chosen platform supports it.

## 4. Retention and lifecycle

Define retention schedules by data category, business criticality, legal requirements, and cost. Include:
- Daily/weekly/monthly or other approved recovery points as appropriate.
- Retention expiry and secure disposal.
- Legal holds and records that must not be deleted during an active hold.
- Backup encryption-key lifecycle and recovery.
- Documented exceptions and approvals.

No retention duration or legal retention rule is assumed by this decision.

## 5. Recovery objectives

Define and approve Recovery Time Objectives (RTO) and Recovery Point Objectives (RPO) for each critical service and data class.

- **RTO:** maximum approved time to restore a service after disruption.
- **RPO:** maximum approved amount of data loss measured in time.

Objectives must be based on business impact, operational dependencies, cost, technical capability, and management approval. Do not publish invented RTO/RPO values or claim that objectives are met until tested.

## 6. Restoration and verification

A backup is not considered proven solely because a backup job reports success. Require controlled restoration tests that verify:
- Backup integrity and completeness.
- Database consistency and application compatibility.
- Recovery of uploaded files and their metadata/relationships.
- Authentication, authorization, and critical integrations.
- Ability to perform representative business workflows.
- Reconciliation of critical financial and reservation records.
- Measured restoration time against approved RTO/RPO.

Record test date, scope, recovery point, operator, evidence, issues, remediation owner, and outcome. Failed tests require corrective actions and retesting.

## 7. Disaster recovery plans

Maintain documented recovery runbooks for scenarios such as:
- Database corruption or accidental destructive change.
- Cloud account, infrastructure, or region outage.
- Ransomware or compromised privileged credentials.
- Application release or configuration failure.
- Object/file storage loss or corruption.
- Network or connectivity disruption.
- External provider or critical integration outage.

Each runbook should identify activation criteria, decision authority, incident commander, technical responders, dependencies, communication steps, recovery sequence, validation, rollback, and criteria for returning to normal operations.

## 8. Business continuity for hotel operations

Define practical fallback procedures for properties if the platform or connectivity is unavailable. Procedures may cover:
- Guest arrivals, departures, and in-house guest tracking.
- Reservation lookup and controlled recording of new bookings or changes.
- Room assignment and housekeeping coordination.
- Guest charges, payment evidence, and cash-drawer control.
- F&B orders and outlet operations.
- Staff attendance and essential shift coordination.
- Safety, security, and emergency communications.

Offline or paper fallback records must use controlled forms, accountable custodians, timestamps, and secure storage. Once service is restored, authorized staff must reconcile fallback records into the authoritative system with duplicate prevention and an audit trail. This decision does not authorize general offline writes or automatic synchronization.

## 9. Incident coordination and communications

Define incident severity, escalation, command roles, contact trees, and communication templates. Coordinate central management, property leadership, IT, Finance, Legal, Security, and relevant service providers.

Maintain status updates for affected properties and services. Communications must avoid exposing guest, employee, financial, security, or credential information. External notifications and regulatory reporting must follow separately approved legal and incident-response requirements.

## 10. Monitoring and evidence

Provide dashboards and alerts for:
- Backup job success, failure, duration, and size anomalies.
- Last successful backup and age of latest recoverable point.
- PITR/log-archive continuity where applicable.
- Storage capacity and retention status.
- Backup immutability and access-control posture where supported.
- Restore-test schedule, results, and overdue remediation.
- RTO/RPO objectives and measured test performance.
- Open continuity risks, incidents, and plan review dates.

Monitoring metadata must not reveal secret values or unrestricted sensitive records. A successful backup job and a successful restoration test must be reported as distinct states.

## 11. Governance, access, and separation of duties

Separate permissions for viewing backup status, changing policies, managing backup credentials, deleting backup copies, initiating restoration, approving production recovery, and closing recovery tests.

High-impact actions require documented authorization and separation of duties where practicable. Preserve audit evidence for policy changes, access, backup deletion, restore initiation, recovery-point selection, and test results. Emergency access must be time-limited, justified, and reviewed.

## 12. Dependencies and module boundaries

Coordinate with:
- IT & Communications for infrastructure, monitoring, endpoint, and support readiness.
- Integrations & API Management for provider and integration recovery.
- DMS for private document and file recovery.
- Finance for financial reconciliation and period integrity.
- Reservations and Front Office for booking and guest-stay continuity.
- Security & Safety, Risk & Insurance, Legal, and Government Relations for incident obligations and evidence.
- Internal Communications for approved incident notices.
- AI & Business Automation and BI for recovery status summaries, without making them authoritative recovery controls.

Each source module remains authoritative for its business records and recovery validation.

## 13. User experience

Authorized users can view readiness dashboards, policies, runbooks, test evidence, incidents, and remediation tasks in the same responsive Web Application. Technical configuration and recovery controls are limited to authorized IT/platform roles. No separate mobile app is introduced.

## 14. Explicit exclusions

This decision does not:
- Select a cloud provider, backup vendor, storage region, or disaster-recovery architecture.
- Set final backup frequency, retention duration, RTO, or RPO values.
- Authorize production restore, failover, destructive testing, or changes to production resources.
- Authorize implementation, schema changes, migrations, or changes to the existing Supabase project.
- Guarantee zero data loss or uninterrupted hotel operations.
- Replace statutory recordkeeping, legal incident reporting, or professional disaster-recovery advice.

A technical recovery design and continuity plan must be reviewed and explicitly approved before production activation or disruptive testing.

## 15. Open questions for later design

- Which systems, data stores, files, and external dependencies are in scope for the pilot?
- What backup and PITR capabilities are available from the selected providers?
- Which data residency, cross-border transfer, and retention requirements apply?
- What RTO/RPO targets are required for reservations, guest folios, finance, HR, and other services?
- What backup frequency, retention tiers, immutability, and off-site separation are justified?
- Who can approve backup deletion, restore, failover, and emergency access?
- How frequently must restore tests and continuity exercises occur?
- What property-level paper/manual fallback procedures are practical and legally acceptable?
- How will offline records be secured, reconciled, and checked for duplicates?
- What incident severity model, communication tree, and external notification obligations apply?
- What budget and operational staffing are available for recovery readiness?

## 16. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, backup-provider procurement, production restore/failover, destructive testing, production data access, or changes to the existing Supabase project. Those require subsequent technical design, risk review, and explicit approval.
