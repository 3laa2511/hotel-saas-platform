# Decision 0039 — Employee Self-Service & Experience

**Status:** Approved for product blueprint  
**Scope:** Employee-facing self-service capabilities for authorized company and property employees  
**Delivery model:** One responsive Web Application; employees access it through desktop, tablet, or mobile browsers; no separate native mobile application  
**Implementation status:** Design decision only. This approval does not authorize implementation, database changes, migrations, integrations, or production access.

## 1. Purpose and operating model

The platform will provide employees with a personal workspace to view permitted employment information, submit requests, follow their workflows, and access relevant company services.

The workspace will operate within the same Web Application used by management and operational teams. Its screens and actions will be tailored to the authenticated employee's identity, employment relationship, property, department, and explicitly assigned permissions.

An employee profile does not automatically grant access to every HR record or company service. Employee self-service is a presentation and request layer over the authoritative HR, Payroll, Attendance, Learning, Communications, and other modules; it must not create duplicate sources of truth.

## 2. Personal employment profile

Employees may view approved information from their HR record, such as:
- Employee number or internal reference, where appropriate.
- Name and approved contact details.
- Job title, department, property, and reporting manager.
- Employment status and effective dates, where policy permits.
- Contract or employment document references where access is authorized.
- Assigned work schedule and relevant workplace information.

Sensitive fields, including compensation, identity documents, bank details, medical information, disciplinary records, and private manager notes, must be separately permissioned. The employee view must not expose internal-only HR fields.

Employees may submit requests to correct or update permitted personal details. Changes to authoritative HR records must follow validation and approval rules; a submitted request must not directly overwrite protected master data.

## 3. Attendance and work schedule self-service

Employees may view their own attendance information, subject to policy, including:
- Recorded clock-in and clock-out events.
- Daily attendance summaries.
- Assigned shifts and published schedules.
- Lateness, absence, overtime, and exception summaries after applicable review.
- Pending attendance corrections or manager decisions.

Employees may submit an attendance correction or missing-punch request with an explanation and supporting evidence where permitted. Such requests must be reviewed by authorized managers or HR and retain the original attendance event and full audit history.

The self-service view must distinguish raw device/mobile events, calculated attendance, reviewed exceptions, and approved payroll inputs. Employees must not be able to edit raw biometric-device records or approve their own corrections.

## 4. Leave and absence requests

Employees may:
- View available leave balances and relevant leave history.
- Review leave types and published policies.
- Submit leave or absence requests with dates and required details.
- Attach supporting documents where policy permits.
- Track approval stages, comments, and outcomes.
- Withdraw or amend requests where allowed by workflow and timing.

Leave balances and deductions remain owned by the Leave & Absence module. The self-service interface must not independently calculate entitlements or apply payroll deductions. Medical documents and sensitive reasons require restricted access and data minimization.

## 5. Payroll, payslips, and compensation visibility

Where authorized by company policy and applicable law, employees may view:
- Published payslips for their own payroll periods.
- Gross pay, approved earnings, deductions, and net pay.
- Relevant payment status or date when available from Finance/Payroll.
- Approved compensation statements or change notices.
- Historical payslip records within the permitted retention/access period.

Employees may raise a payroll query or dispute through a controlled request workflow. The self-service interface must not allow editing of payroll calculations, approved payroll runs, bank payment records, or accounting entries.

Access to compensation information is strictly individual unless a separate delegated role explicitly authorizes otherwise. Payroll visibility must not expose another employee's information.

## 6. Advances, loans, and employee financial requests

If the company enables these policies, employees may submit requests for salary advances, employee loans, or other approved financial assistance, and follow their status.

The workflow may include requested amount, reason/category, repayment proposal, supporting documents, review, approval, and outcome. Availability, eligibility, limits, interest, deductions, and repayment rules are not assumed and must be defined by approved HR and Finance policies and applicable law.

An employee request does not create a payable, loan balance, or payroll deduction until the appropriate approval and Finance/Payroll posting process is completed.

## 7. HR service requests and employment letters

Employees may submit and track requests such as:
- Employment or salary certificates.
- Employment data confirmation.
- Contract or document copies where authorized.
- Personal data correction.
- HR policy clarification.
- Benefits or workplace-service enquiries.
- Other configurable HR service requests.

Each request should have a category, submitted date, status, responsible team, response history, and relevant attachments. Issued certificates and official documents must be generated or approved by authorized HR personnel and stored through Document Management where appropriate.

## 8. Complaints, suggestions, and employee feedback

The platform may provide controlled channels for employees to submit suggestions, workplace concerns, complaints, and feedback.

The design must support:
- Confidential or restricted handling where policy permits.
- Clear routing to authorized HR, management, or other designated handlers.
- Status tracking and response history.
- Conflict-of-interest reassignment or escalation.
- Protection against unauthorized disclosure or retaliation through access controls and audit.

The system must not promise anonymity unless the process is specifically designed and validated to support it. Sensitive allegations, safeguarding concerns, and legal matters must follow approved specialist procedures rather than broad internal discussion channels.

## 9. Tasks, training, and company communications

The employee workspace may present a consolidated view of relevant:
- Assigned tasks and action items.
- Company announcements and circulars.
- Required acknowledgements.
- Training assignments, sessions, and completion status.
- Performance review activities and employee-visible development plans.
- Meeting invitations and relevant internal notices.

These remain owned by their source modules: Internal Communications & Collaboration, Learning & Training, Performance Management, and specialist operational workflows. The self-service module should link to those records and display only information the employee is authorized to see.

## 10. Employee documents and acknowledgements

Employees may access their own approved employment documents, payslips, certificates, training certificates, and other records made available under policy.

Where required, the platform may record acknowledgement of receipt or reading of a document or policy. It must distinguish acknowledgement from legal acceptance, contractual signature, consent, or proof of comprehension. Electronic signature or legally binding consent workflows are not assumed and require separate approval and legal validation.

Private documents must use Document Management access controls, versioning, retention, and audit. Documents must not be exposed through public or guessable links.

## 11. Notifications and personal request inbox

The employee workspace will provide an in-app inbox for relevant updates, such as:
- Request submission and status changes.
- Approval, rejection, or requests for more information.
- Published shifts or schedule changes.
- Attendance exceptions and correction outcomes.
- Payslip availability.
- Training assignments and deadlines.
- Announcements, meetings, and assigned tasks.

External email, SMS, or browser push delivery may be considered later. No provider is selected or assumed. Notification delivery status must be distinguished from employee acknowledgement or completion.

## 12. Permissions, privacy, and audit

Employees may access only their own records and explicitly authorized shared information. Manager, HR, payroll, and other privileged access remains governed by role, organizational scope, and separation-of-duties policies.

The system must audit sensitive employee actions and record access where appropriate, including profile change requests, attendance corrections, leave requests, payroll queries, document access, complaints, and acknowledgements.

Sensitive medical, financial, identity, disciplinary, and complaint information must be minimized, classified, and restricted to authorized handlers. Retention and deletion must follow approved legal and company policies. Managers must not gain unrestricted access to personal records merely because they supervise an employee.

## 13. Integrations and source-of-truth boundaries

Expected relationships include:
- **HR & Employee Lifecycle:** employee master data, employment status, organizational assignments, and approved profile changes.
- **Attendance & Biometric Integration:** attendance events, calculated summaries, correction requests, and review outcomes.
- **Shifts & Scheduling:** published schedules and shift changes.
- **Leave & Absence:** leave types, balances, requests, and approvals.
- **Payroll & Compensation:** approved payslips, compensation records, and payroll queries.
- **Finance & Accounting:** authorized payment status and approved financial transactions.
- **Document Management:** private employee documents, certificates, payslips, and evidence.
- **Learning & Training:** employee training assignments and learning history.
- **Performance Management:** employee-visible review and development activities.
- **Internal Communications & Collaboration:** announcements, acknowledgements, meetings, and tasks.
- **Approvals:** configurable approval routing and audit history.

The self-service workspace must not duplicate or bypass the authoritative business rules of these modules.

## 14. Open decisions for later design

The following details remain open:
1. Which employee profile fields each employee may view or request to change.
2. Which employment and contract documents are available for self-service.
3. Attendance visibility, dispute windows, and correction evidence requirements.
4. Leave balance display, request amendment/withdrawal rules, and supporting-document access.
5. Which payroll fields and historical periods are visible to employees.
6. Whether salary advances or employee loans are offered and under what approved policy.
7. HR service catalogue, response targets, and escalation rules.
8. Complaint confidentiality, anonymity limitations, safeguarding, and anti-retaliation procedures.
9. Which tasks, notices, training, and performance information appear in the employee home view.
10. Whether any acknowledgement or signature has legal effect and what compliant process is required.
11. Notification channels and providers, if any.
12. Language, accessibility, and employee support requirements.
13. Applicable labor, privacy, payroll, and record-retention requirements.

## 15. Explicit exclusions and approval boundary

This decision does not authorize:
- A separate iOS or Android application.
- Direct employee editing of authoritative HR, attendance, payroll, or Finance records.
- Self-approval of leave, attendance corrections, payroll, financial requests, or other controlled actions.
- Automatic salary advances, loans, deductions, or payments.
- Anonymous complaint guarantees without a validated process.
- Legally binding e-signatures, consent, or contractual acceptance workflows.
- External notification, identity, banking, or signature integrations.
- Database schema changes, migrations, implementation, or production access.

These matters require further design, policy and legal review where applicable, and explicit approval before activation.
