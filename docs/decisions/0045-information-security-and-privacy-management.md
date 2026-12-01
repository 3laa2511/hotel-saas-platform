# 0045 — Information Security & Privacy Management

**Status:** Approved  
**Decision:** Establish company-wide information-security and privacy governance across the platform, its properties, users, data, and approved integrations.  
**Product boundary:** Governance, workflows, evidence, and authorized administration are available through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and security-by-design principles

Establish a consistent framework to protect the confidentiality, integrity, availability, and lawful handling of company, guest, employee, supplier, financial, and operational information.

Security and privacy are platform-wide requirements. This module coordinates policies, risk assessments, reviews, incidents, and evidence; technical controls must also be implemented in the relevant application, infrastructure, identity, storage, and integration layers.

Principles:
- Least privilege and default-deny authorization.
- Defense in depth and secure-by-default configuration.
- Separation of duties for sensitive operations.
- Data minimization and purpose limitation.
- Explicit accountability, traceability, and periodic review.
- Secure development and change management.
- Risk-based controls proportionate to data sensitivity and business impact.

## 2. Information-security governance

Maintain:
- Approved security policies, standards, procedures, and control objectives.
- Named policy owners, approvers, effective dates, and review schedules.
- Security responsibilities for central teams, properties, departments, and service providers.
- Risk assessments, exceptions, compensating controls, and expiry dates.
- Security awareness and role-appropriate training records.
- Evidence of control operation and remediation.

Policy exceptions must be justified, risk-assessed, approved by an authorized owner, time-limited, and reviewed before expiry. No exception may silently bypass legal requirements or platform authorization.

## 3. Identity, authentication, and access governance

Coordinate identity and access controls including:
- Unique user identities and controlled account lifecycle.
- Role- and scope-based access by company, property, department, and record classification.
- Multi-factor authentication (MFA) requirements based on risk and role.
- Session management, idle timeout, re-authentication, and secure logout.
- Access request, approval, provisioning, review, and revocation.
- Privileged and emergency access with additional safeguards.
- Service identities and machine-to-machine credentials governed separately from human accounts.

Employment status, user-account status, and role assignments remain distinct. HR is the source of employment records; identity/access services enforce approved account and permission changes. No user receives access solely because of a reporting relationship or job title.

## 4. Authorization and platform-wide enforcement

Every module, API, report, export, file, and integration must enforce server-side authorization. The interface hiding a control is not an authorization boundary.

Enforce:
- Company and property isolation.
- Department and functional scope.
- Record-level and field-level restrictions where required.
- Restricted access to guest, employee, payroll, financial, legal, security, and identity data.
- Explicit authorization for cross-property access and support access.
- Auditable permission changes and periodic access recertification.

Central oversight does not automatically grant unrestricted access to all records. Temporary access must have a reason, scope, expiry, and audit trail.

## 5. Data classification and handling

Define a company-wide classification scheme, to be finalized through policy, that can distinguish categories such as:
- Public or approved external information.
- Internal business information.
- Confidential commercial and operational information.
- Restricted personal, financial, legal, security, credential, or other highly sensitive information.

For each class, define permitted storage, access, sharing, export, encryption, retention, disposal, and incident-handling requirements. Apply classification to documents, database records, exports, reports, messages, backups, and integration payloads.

Avoid collecting identity documents, biometric data, payment credentials, or other highly sensitive information unless there is a documented business and legal basis, approved safeguards, and explicit authorization.

## 6. Privacy management and data-subject requests

Coordinate privacy governance for guests, employees, candidates, suppliers, and other individuals whose information is processed.

Capabilities may include:
- Records of processing purposes, categories, sources, recipients, and systems.
- Privacy notices, consent or other applicable lawful-basis records where required.
- Data minimization and purpose limitation reviews.
- Access, correction, deletion, restriction, or objection request workflows where applicable.
- Identity verification and authorization before fulfilling requests.
- Retention schedules, legal holds, and documented deletion or anonymization.
- Privacy impact assessments for high-risk processing.
- Review of processors, vendors, and cross-border data transfers.

The applicable legal basis, individual rights, response deadlines, and exceptions must be validated for the actual jurisdictions and legal entities. This decision does not assume a particular privacy law or make the platform a substitute for legal advice.

## 7. Encryption, secrets, and key management

Require approved protection for data in transit and at rest, with key-management responsibilities defined for the selected infrastructure.

- Store passwords using suitable one-way password hashing; never recover or display plaintext passwords.
- Store API keys, tokens, certificates, and integration secrets only in an approved secret-management facility.
- Apply controlled key generation, access, rotation, backup, revocation, and recovery.
- Restrict access to encryption keys separately from access to protected data where practicable.
- Prevent secrets and sensitive payloads from appearing in application logs, analytics, tickets, or ordinary documents.
- Document cryptographic standards and exceptions through security review.

Specific algorithms, key-management services, hosting controls, and vendors are not selected by this decision.

## 8. Vulnerability and secure-development management

Establish a risk-based process for:
- Secure design and architecture reviews.
- Dependency and software composition analysis.
- Static and dynamic application security testing where appropriate.
- Infrastructure and configuration security checks.
- Vulnerability intake, severity assessment, ownership, remediation, and verification.
- Penetration testing and independent security assessment.
- Release security gates and emergency patch procedures.
- Coordinated disclosure and handling of security reports.

No vulnerability is considered resolved solely because a ticket is closed; remediation should be verified. Testing against production or third-party systems requires explicit authorization and a controlled scope.

## 9. Security monitoring, audit, and detection

Coordinate security-relevant logging and monitoring across:
- Authentication failures and suspicious session activity.
- Privileged access and permission changes.
- Sensitive record access and bulk exports where appropriate.
- Administrative configuration and integration changes.
- Unusual API use, repeated authorization failures, and suspicious automation.
- Backup, recovery, and security-control status.
- Relevant infrastructure and application security events.

Logs must be tamper-resistant where feasible, access-controlled, time-synchronized, and retained under an approved schedule. Do not log passwords, tokens, full payment credentials, biometric templates, or unnecessary personal data. Monitoring must itself respect privacy and access controls.

## 10. Security incident response

Maintain a coordinated incident lifecycle:
- Report, detect, triage, classify, and assign an incident.
- Contain affected accounts, devices, integrations, or services.
- Preserve relevant evidence and chain-of-custody information where needed.
- Investigate scope, cause, affected data, and business impact.
- Recover services and validate security before normal operation resumes.
- Notify leadership, Legal, Risk, IT, affected properties, and external parties as required.
- Document lessons learned, corrective actions, and control improvements.

Define severity levels, incident roles, escalation paths, response targets, and notification obligations through subsequent approved policies. Regulatory or contractual notifications must be determined with qualified legal and privacy review.

## 11. Third-party and supplier security

Assess external providers and service partners before granting access or transferring data. Review:
- Business purpose and minimum required access.
- Security controls, assurance evidence, and incident history.
- Data processing, hosting region, retention, and deletion.
- Sub-processors and cross-border transfers.
- Contractual security, confidentiality, breach notification, and exit obligations.
- Credential provisioning, periodic access review, and timely revocation.

Supplier onboarding and contracts remain owned by Procurement and Legal workflows; this module defines security and privacy review requirements.

## 12. Physical and operational security coordination

Coordinate information-security requirements with property physical security and IT operations, including:
- Secure access to server/network rooms and restricted work areas.
- Device inventory, secure configuration, patching, and disposal.
- Lost or stolen devices and suspected account compromise.
- Removable media and data-transfer controls.
- Secure printing and handling of sensitive paper records.
- Staff onboarding, role changes, and offboarding access removal.

Physical security operations remain coordinated with Security & Safety and IT & Communications.

## 13. Privacy and security training

Provide role-appropriate awareness and training covering:
- Passwords, MFA, phishing, and social engineering.
- Handling guest, employee, financial, and confidential information.
- Secure document sharing and export.
- Incident and suspected breach reporting.
- Device and browser security.
- Appropriate use of AI and external tools.
- Property-specific procedures and responsibilities.

Training completion is recorded through Learning & Training where applicable. Completion does not automatically grant access or certify legal compliance.

## 14. Integrations and module boundaries

Coordinate with:
- IT & Communications for technical security operations, devices, networks, and help desk.
- Integrations & API Management for API scopes, credentials, webhooks, and provider reviews.
- HR and Employee Self-Service for employee lifecycle and workforce privacy.
- DMS for document classification, access, retention, and legal holds.
- Legal, Risk & Insurance, and Government Relations for legal obligations and incident response.
- Backup & Disaster Recovery for protected copies and recovery evidence.
- BI and AI for governed analytics, minimization, and model/provider risk.
- All business modules for authorization, audit, and sensitive-data controls.

This module does not replace technical enforcement owned by the application and infrastructure layers, nor the business workflows owned by source modules.

## 15. User experience

Authorized users can manage policies, assessments, access reviews, incidents, privacy requests, training evidence, and security dashboards within the same responsive Web Application. Sensitive administration is restricted to designated roles. No separate mobile app is introduced.

## 16. Explicit exclusions

This decision does not:
- Declare compliance or certification against any particular law, standard, or framework.
- Select an identity provider, MFA vendor, SIEM/SOC platform, endpoint tool, secret manager, or cloud provider.
- Authorize broad employee, guest, biometric, facial-recognition, or continuous-surveillance capabilities.
- Authorize unrestricted access by central administrators or support personnel.
- Authorize production penetration testing, scanning of third-party systems, or disruptive security exercises.
- Authorize implementation, schema changes, migrations, production credentials, or changes to the existing Supabase project.

## 17. Open questions for later design

- Which legal entities and jurisdictions govern the company, properties, guests, and employees?
- Which privacy, hospitality, employment, payment, and cybersecurity obligations apply?
- What data-classification levels and handling rules should be adopted?
- Which identity provider, MFA methods, session policies, and privileged-access controls are required?
- What are the approved hosting, encryption, key-management, and secret-management services?
- What security monitoring, incident response, and evidence-retention capabilities are needed?
- What are the vulnerability severity model and remediation targets?
- Which data-subject request processes and retention schedules apply?
- What third-party assurance and contractual security requirements will be mandatory?
- Who owns security policy, privacy oversight, incident command, and risk acceptance?
- What independent testing and review cadence is proportionate to the platform's risk?

## 18. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, provider procurement, production security testing, production data access, or changes to the existing Supabase project. Those require subsequent technical designs, legal review where applicable, and explicit approval.
