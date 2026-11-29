# Decision 0036 — Internal Communications & Collaboration

**Status:** Approved for product blueprint  
**Scope:** One operating company, its Head Office, properties, departments, and authorized employees  
**Delivery model:** One responsive Web Application; no separate native mobile application  
**Implementation status:** Design decision only. This approval does not authorize implementation, database changes, migrations, integrations, or production access.

## 1. Purpose and operating model

The platform will provide a governed internal communications and collaboration workspace for the operating company. Head Office can communicate with the full portfolio or selected properties, while property and department teams can collaborate within their authorized organizational scopes.

The module supports operational communication and coordination. It is not a public social network, and it is not a guest-facing messaging channel unless separately approved.

## 2. Company announcements and broadcasts

Authorized users can create announcements targeted to defined audiences, such as:
- The entire company.
- Selected properties.
- Selected departments or functional groups.
- Selected roles or other approved organizational audiences.

Announcements will support draft, review, approval, scheduling, publication, expiry/archive, and urgent-notice handling according to configurable permissions and policies. The system must retain the intended audience and publication history so that later changes to employee assignments do not rewrite who was originally targeted.

Urgent notices may have distinct priority, visibility, and escalation rules. The exact rules and who may issue urgent notices remain to be configured.

## 3. Policies, circulars, and instructions

The module will distribute company policies, administrative circulars, operating instructions, and controlled notices. It will support versioning and links to controlled documents in Document Management.

Where required, recipients can acknowledge receipt or confirm that they have read a notice. These states must remain distinct:
- Delivery or availability of the notice.
- Recipient acknowledgement of receipt.
- Recipient confirmation of reading.
- Completion of any separately assigned task.
- Formal legal or contractual acceptance.

A read or receipt acknowledgement must not be represented as legal acceptance, proof of comprehension, or completion of an assigned action.

## 4. Internal messages and discussion threads

Authorized employees may communicate through internal threads and group discussions within approved company, property, department, or task scopes.

Access to a conversation must be checked against the current user's permissions and its defined scope. The system will retain appropriate message history and support reporting or moderation workflows according to policy.

External guest messaging, public chat, and unrestricted cross-company messaging are not included by default.

## 5. Tasks, assignments, and follow-up

The module will support general internal assignments with:
- An accountable owner and, where needed, collaborators.
- Due date, priority, status, and progress.
- Comments, relevant attachments, and activity history.
- Reminders and configurable escalation.
- Links to the originating announcement, meeting, or business record.

It must not create competing task systems for workflows already owned by specialist modules. For example, IT incidents remain in IT Help Desk, HR processes remain in HR, corrective actions remain in Quality Management, and maintenance/procurement work remains in their respective modules. The communications workspace may link to and surface their status where authorized.

## 6. Meetings and meeting records

The module will support meeting invitations and records, including:
- Participants and invitations.
- Agenda and supporting documents.
- Meeting date, time, location or meeting details.
- Attendance records.
- Minutes, decisions, and resolutions.
- Action items with owners and due dates.
- Follow-up and searchable history.

External calendar integration is a future option and is not assumed in this decision.

## 7. Employee directory

An internal directory will be sourced from the HR employee and organizational records rather than maintaining a separate employee master.

It may display approved business information such as employee name, job title, department, property, and authorized work contact details. Personal phone numbers, personal email addresses, home addresses, and other private information must not be exposed by default. Any additional fields require an explicit privacy and access decision.

## 8. Notifications and internal inbox

The Web Application will provide an in-app notification inbox for relevant announcements, messages, assignments, meeting invitations, reminders, and workflow updates.

Email, SMS, browser push, or other external delivery channels may be considered later. No provider or integration is selected or assumed here. If external channels are introduced, the design must distinguish queued, sent, delivered, failed, and read states where the channel supports them, and provide retry and failure handling. External delivery must not be treated as proof that a person read or acknowledged a notice.

## 9. Company news and internal knowledge

The module may provide a company news area and searchable internal knowledge/FAQ content for approved operational guidance. Controlled policies and formal records remain governed by Document Management; this module should link to those records rather than create uncontrolled duplicate copies.

## 10. Permissions, privacy, and audit

Permissions must be scope-aware and follow the company's organizational model. Users should only see communications, recipients, messages, meeting records, and tasks that their role and assigned scope authorize.

The system will record material events such as creation, edits, approvals, publication, audience changes, acknowledgements, assignment changes, and archival, with actor and timestamp details.

Broad channels must not be used to distribute secrets or unnecessarily expose sensitive legal, medical, personnel, financial, or security information. Sensitive discussions and records require restricted channels or their owning specialist modules, with appropriate retention and audit controls.

## 11. Web application requirement

All functionality will be delivered through the same responsive Web Application used across the platform. Employees may access it from desktop computers, tablets, or mobile browsers. No separate iOS or Android application, app-store distribution, or dedicated native messaging app is part of the scope.

## 12. Integrations and boundaries

Expected relationships include:
- **HR:** employee directory, employment status, organizational assignments, and access lifecycle.
- **Document Management:** controlled policies, circulars, attachments, and record links.
- **Approvals:** review and publication workflows where required.
- **Specialist task modules:** linked tasks and status visibility without duplicating their source workflows.
- **IT Help Desk:** technical support requests remain owned by IT.
- **Calendar services:** possible future meeting synchronization, subject to a separate decision.
- **Notification providers:** possible future email/SMS/push delivery, subject to provider and privacy review.

## 13. Open decisions for later design

The following details remain open and must not be silently assumed:
1. Whether internal messaging is limited to threaded discussions or should include real-time chat.
2. Which roles may publish company-wide or urgent announcements.
3. Urgent-notice escalation, acknowledgement deadlines, and reminder rules.
4. Retention, archival, legal hold, and deletion policies for messages and meeting records.
5. Whether read receipts are mandatory for selected notice categories and how exceptions are handled.
6. How general assignments integrate with existing task workflows and whether a unified task view is required.
7. Meeting scheduling rules, room/resource booking, and any calendar integration.
8. Employee directory fields and privacy visibility.
9. Supported languages and translation requirements.
10. Which notification channels may be enabled and which providers, if any, are approved.
11. Moderation, reporting, and investigation procedures for internal communications.
12. Applicable legal and employment-record retention requirements.

## 14. Explicit exclusions and approval boundary

This decision does not authorize:
- A public social network or public community.
- Guest-facing messaging or guest support chat.
- External email, SMS, push, or calendar integrations.
- Real-time chat infrastructure or a specific communications vendor.
- Database schema changes, migrations, implementation, or production access.

Those items require further design and explicit approval where applicable.
