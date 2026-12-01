# 0042 — AI & Business Automation

**Status:** Approved  
**Decision:** Establish a centrally governed AI and business-automation capability across the operating company and its properties.  
**Product boundary:** All user-facing capabilities are part of the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and operating principles

AI capabilities will help authorized users understand information, discover patterns, prepare work, and improve operational efficiency across the hotel portfolio. Automation will coordinate approved, repeatable workflows.

The platform must preserve existing module ownership, authorization rules, approval workflows, and audit requirements. AI is an assistant, not an independent authority over company records or decisions.

Core principles:
- Permission-aware access: AI may only retrieve or act on information the requesting user is authorized to access.
- Grounded answers: distinguish source-backed facts, calculations, estimates, and generated suggestions.
- Human accountability: identify the responsible user for approvals and consequential actions.
- Reversibility and traceability: log automation runs and preserve business records and correction paths.
- Data minimization: send only the context necessary for the requested task to an approved model or service.
- Safe failure: uncertain, incomplete, or conflicting information must be surfaced rather than silently guessed.

## 2. AI assistants by role and scope

Provide role-appropriate assistants for:
- Company leadership: portfolio summaries, trends, exceptions, and decision support.
- Property general managers: property performance, operational issues, and follow-up.
- Department managers: authorized departmental metrics, tasks, staffing, and procedures.
- Front-office and operational staff: policy lookup, process guidance, and task assistance.
- Finance, HR, IT, Legal, Quality, and other specialist teams: domain-specific assistance limited to their assigned scope.

Assistant context must respect company, property, department, record classification, and individual permissions. A central role does not automatically grant access to every sensitive record; access remains governed by the platform's authorization model.

## 3. Analytics and decision support

Potential capabilities include:
- Occupancy, ADR, RevPAR, pickup, and revenue trend analysis.
- Expense, purchasing, inventory, food-cost, payroll, and utility variance analysis.
- Housekeeping, maintenance, service quality, and guest-feedback trends.
- Cross-property comparisons using consistent KPI definitions.
- Forecasts for occupancy, demand, staffing, purchasing, and revenue.
- Exception detection and explanations with links to underlying authorized records.

Every metric must use its approved source and definition. Forecasts and anomaly scores are advisory, include relevant time periods and assumptions, and must not be presented as confirmed facts. Missing or poor-quality data must be disclosed.

## 4. Knowledge and conversational assistance

Authorized users may ask questions about approved company knowledge, including:
- Policies, procedures, SOPs, and controlled documents.
- Departmental workflows and operational instructions.
- Training materials and internal FAQs.
- Relevant records and reports within their permissions.

Answers should cite or link to the source document or record where possible, identify document versions and effective dates when relevant, and say when no reliable source is available. AI-generated text must not silently replace approved policies or controlled documents.

## 5. Workflow and task automation

Support configurable automations for approved repetitive work, such as:
- Reminders for expiring licences, contracts, documents, and scheduled inspections.
- Notifications for overdue tasks, unresolved incidents, and service exceptions.
- Scheduled report preparation and distribution to authorized recipients.
- Drafting routine communications and meeting summaries.
- Routing requests to the correct team based on approved rules.
- Creating draft tasks or cases from validated signals, with ownership and source links.

Automation definitions should specify trigger, conditions, scope, actions, owner, schedule, failure handling, and audit requirements. Avoid duplicate tasks when the originating module already owns the workflow.

## 6. Action risk and approval boundaries

Classify AI-assisted actions by risk:
- **Read and explain:** retrieve and summarize authorized information.
- **Prepare draft:** create proposed text, reports, mappings, or transactions without committing them.
- **Low-risk reversible automation:** execute only after an approved rule, scope, and rollback/failure path are configured.
- **Consequential actions:** require explicit authorized human approval and, where applicable, the existing multi-step approval workflow.

AI must not independently:
- Approve or release payments, refunds, payroll, journal entries, or financial adjustments.
- Change confirmed reservation prices, availability, guest folios, or payment status.
- Hire, terminate, discipline, promote, or change employee compensation or permissions.
- Approve contracts, legal positions, regulatory submissions, or compliance attestations.
- Override security controls, access policies, or audit records.
- Make irreversible changes to authoritative records without an approved workflow and accountable human authorization.

A user's natural-language request does not bypass role permissions, separation of duties, or approval thresholds.

## 7. Data protection and model governance

Before enabling any model or provider, assess:
- Data categories and sensitivity permitted for processing.
- Hosting and processing region, cross-border transfer, and retention.
- Provider terms for data use, training, retention, and deletion.
- Encryption, access controls, tenant/property isolation where relevant, and auditability.
- Whether personal, financial, legal, medical, identity, or security-sensitive data must be excluded, redacted, or specially approved.
- Human review, evaluation, and incident response requirements.

Do not expose secrets, credentials, biometric templates, payment credentials, or unrestricted personal data to model prompts. Do not assume that an external AI provider is approved.

## 8. Reliability, evaluation, and monitoring

Maintain controls for:
- Model/provider availability, latency, cost, quotas, and error rates.
- Prompt, model, tool, and automation version history.
- Evaluation of answer quality, groundedness, permission enforcement, and harmful or incorrect outputs.
- Monitoring for prompt injection and untrusted content in documents, messages, and external sources.
- Automation run history, retries, duplicate prevention, failed-run queues, and authorized replay.
- User feedback and incident reporting.
- Fallback behavior when AI or external services are unavailable.

AI output must be treated as untrusted until validated. External documents and messages may contain malicious instructions; they must never override system policies or authorization controls.

## 9. Reporting and transparency

Where appropriate, show users:
- That a response or artifact was AI-generated or AI-assisted.
- Sources and relevant timestamps used.
- Whether a value is measured, calculated, estimated, or forecast.
- Confidence or limitations where meaningful, without implying certainty.
- Actions proposed, actions executed, and the identity of the approving user.
- Automation history and the reason a workflow ran or failed.

AI usage and automation cost reporting may be provided to authorized platform administrators and company leadership.

## 10. Integrations and module boundaries

AI & Business Automation may coordinate with:
- Finance, Reservations, Revenue, F&B, Inventory, Procurement, and Facilities for authorized analytics.
- HR and Employee Self-Service for carefully scoped workforce assistance.
- CRM, Guest Relations, Quality, and Security for service and incident analysis.
- DMS, Learning, and Internal Communications for knowledge retrieval and drafting.
- Integrations & API Management for approved model and service connectivity.
- Approval Workflows for human authorization of consequential actions.

Source modules remain authoritative for their business data, calculations, statuses, and transactions. AI must not create parallel sources of truth.

## 11. User experience

AI assistance, reports, and automation controls will be available within the same responsive Web Application, following the platform's Arabic/English, RTL/LTR, accessibility, and role-based UX decisions. No separate mobile app is introduced. AI features may be enabled selectively by role, property, module, and approved use case.

## 12. Explicit exclusions

This decision does not:
- Select an AI model, provider, vendor, or hosting region.
- Authorize sending production data to any external AI provider.
- Authorize autonomous high-impact employment, financial, legal, guest, or security decisions.
- Replace human professional judgment, certified systems, legal advice, or statutory compliance review.
- Approve facial recognition, biometric inference, emotion recognition, or continuous employee/guest surveillance.
- Authorize implementation, schema changes, migrations, production credentials, or production data access.

Each material AI use case requires a documented purpose, data classification, permission model, risk assessment, evaluation plan, owner, fallback, and explicit approval before production activation.

## 13. Open questions for later design

- Which AI use cases deliver measurable value in the first pilot?
- Which models/providers and processing regions may be approved?
- What data may be processed, and what must be excluded or redacted?
- What are the retention, privacy, and cross-border transfer requirements?
- Which roles may use assistants, analytics, and automation authoring?
- Which automation actions are considered low-risk and reversible?
- What human approval and escalation rules apply to each consequential action?
- What languages and dialects must be supported, and how will Arabic output quality be evaluated?
- What are the budget limits, quotas, and cost-allocation rules?
- Who owns model evaluation, prompt changes, incident response, and periodic access review?

## 14. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, model procurement, production data access, external AI processing, or changes to the existing Supabase project. Those require subsequent design decisions and explicit approval.
