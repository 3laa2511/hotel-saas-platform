# Decision 0014 — Central Document and Records Management

- Status: Approved
- Decision date: 2026-11-29
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0005 (employee accounts and role assignments), 0007 (attendance and biometric integration), 0010 (leave and absence), 0012 (learning and development), 0013 (recruitment and hiring).

## Context

The company creates and receives documents across HR, properties, finance, procurement, operations, maintenance, legal and guest services. Documents need to be organized, linked to the business records they support, protected according to sensitivity, and retained with a clear history.

## Decision

Adopt a centralized Document Management capability with property-aware organization, entity links, granular permissions, version history, and auditable activity.

### 1. Document organization and relationships

- Documents may be linked to relevant records, including company, property, department, employee, candidate, supplier, contract, reservation, guest folio, invoice, payment, purchase, maintenance request, asset, or other supported business entities.
- A document may have more than one relevant relationship where appropriate, without duplicating the underlying file.
- Support categories, tags, document types, dates, reference numbers, status, and responsible owner.
- Provide company-wide and property-level views according to permissions.
- Keep document classification and entity relationships separate from physical file storage.

### 2. Document types and metadata

- Support configurable document categories and metadata fields.
- Example categories include employee contracts and certificates, property licences and insurance, supplier agreements, invoices and receipts, operational checklists, maintenance records, and recruitment attachments.
- Metadata may include issue date, expiry date, issuer, reference number, related entity, document status, and confidentiality classification.
- Required fields may vary by document type, property, or workflow.
- Do not assume every document type is mandatory for every property or employee.

### 3. Upload, preview, and retrieval

- Authorized users may upload, preview, download, and replace documents according to their permissions.
- Support common business file formats subject to configurable file-size and file-type restrictions.
- Provide search and filtering by title, category, tags, metadata, linked entity, property, department, owner, and date.
- Where technically supported, text extraction or OCR may improve search, but extracted text must not replace the original file.
- Preserve the original uploaded file and its integrity reference; do not silently alter source documents.

### 4. Versioning and document lifecycle

- Maintain document versions with uploader, timestamp, and change description where available.
- Replacing a document creates a new version rather than silently overwriting the prior version.
- Support statuses such as draft, active/current, expired, superseded, archived, and void where appropriate to the document type.
- Authorized users may archive or mark a document void with a reason.
- Preserve historical references when a document is superseded or archived.
- Retention and disposal rules must be configurable and subject to legal and business requirements.

### 5. Permissions and confidentiality

- Apply access controls by role, company/property scope, department, entity relationship, and document classification as needed.
- Separate permission to view, upload, download, edit metadata, create versions, archive, delete, and administer document types.
- Sensitive employee, candidate, guest, financial, legal, and identity documents require stricter access.
- Access to one property must not imply access to documents belonging to another property.
- Temporary support or administrative access must be authorized, time-limited where possible, and audited.
- Do not expose private file storage through public or guessable URLs; use controlled access mechanisms.

### 6. Expiry and renewal tracking

- Support expiry dates and configurable reminder schedules for relevant document types.
- Notify responsible users before and after expiry according to configurable rules.
- Allow reminders to be routed to document owners, property managers, department managers, or central teams.
- Expiry alerts are operational reminders; they do not automatically renew, cancel, or legally invalidate a contract or licence.
- Provide reports for upcoming expiries, expired documents, and missing required records.

### 7. Audit and integrity

- Record document creation, upload, download, preview where feasible, metadata changes, version creation, archive, deletion, permission changes, and access grants.
- Audit records should identify the actor, action, timestamp, relevant document and scope, and reason when required.
- Preserve audit history even when a document is archived or access is revoked, subject to approved retention policy.
- Where appropriate, record file hashes or equivalent integrity metadata to detect unexpected changes.

### 8. Storage, backup, and data protection

- Store file bytes in private object/file storage and keep searchable metadata and relationships in the application database.
- Do not store large file contents directly in ordinary relational records unless a specific technical requirement justifies it.
- Define encryption, backup, restore, malware scanning, file validation, and data residency controls before production use.
- Do not assume a storage provider, region, retention period, or cross-border transfer arrangement in this decision.
- Deletion and retention workflows must account for legal holds, financial records, employment records, guest privacy, and applicable law.

### 9. Relationship to business workflows

- Business modules may attach or reference documents without building separate, disconnected file repositories.
- Workflows may require documents before progressing, where company policy configures such a requirement.
- A document attachment alone does not approve a payment, contract, hiring decision, reservation, or accounting entry.
- Approval and execution remain governed by the relevant business workflow and approval policy.
- Document access follows the permissions of the user and the linked business record, with any stricter document classification taking precedence.

### 10. Initial delivery boundary

The initial implementation should prioritize:
- Private upload and controlled retrieval.
- Configurable document types and metadata.
- Links to employees, properties, suppliers, contracts, and core financial records.
- Role- and scope-based access.
- Version history and audit trail.
- Expiry reminders and basic document reports.

Advanced OCR, e-signatures, external document-provider integrations, and automated legal validation are future capabilities and are not prerequisites for the initial release.

## Consequences

- The company gains a consistent document repository across head office and properties.
- Documents remain connected to the business records they support, reducing duplicate files and fragmented storage.
- Fine-grained access and auditability improve confidentiality and accountability.
- The system can introduce document workflows incrementally without making advanced automation a prerequisite.

## Open questions for later decisions

- Which document types are mandatory for each property, role, supplier, or workflow?
- What are the applicable retention periods and legal-hold requirements by document category?
- Which storage provider and data region will be used, and what are the backup and disaster-recovery targets?
- Which file types, size limits, malware scanning, OCR, and preview capabilities are required?
- Which documents require electronic signatures, and which signature provider or legal standard applies?
- What exact access and download auditing is required for sensitive records?
- Which expiry reminders, escalation rules, and responsible roles apply to each document type?
