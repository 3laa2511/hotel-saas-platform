# 0047 — Shared Services Management

**Status:** Approved  
**Decision:** Establish a centrally governed shared-services capability to coordinate services delivered across the company's properties.  
**Product boundary:** All service requests, coordination, performance views, and cost reporting are managed through the same responsive Web Application. No separate native mobile application is introduced.

## 1. Purpose and operating model

Enable the operating company to provide selected services to multiple properties through centralized teams, shared teams, property teams, or approved external providers.

The module governs the service catalogue, requests, assignment, service levels, delivery evidence, feedback, and management reporting. It does not replace the specialist operational systems that own the underlying work.

A service may be:
- Centrally delivered to one or more properties.
- Delivered by a shared team serving a defined group of properties.
- Delivered locally by a property team under a common service standard.
- Delivered by an approved external provider under a managed contract.

The delivery model, service owner, eligible properties, funding approach, and escalation path must be explicit for each service.

## 2. Shared-services catalogue

Maintain a configurable catalogue of services that may include:
- Central IT support and specialist technical assistance.
- Shared maintenance teams and specialist contractors.
- Central HR administration and recruitment support.
- Central procurement, supplier sourcing, and purchasing support.
- Shared warehouse, logistics, and inter-property distribution.
- Central finance and accounting support.
- Legal, compliance, and document-administration support.
- Training, quality, safety, and operational advisory services.
- Shared transportation, fleet, and other approved support services.

This list is illustrative, not a requirement that every service be centralized. Services may be enabled, scoped, or retired based on company operating policy.

## 3. Service definitions and eligibility

Each catalogue entry should define:
- Service name, description, category, and service owner.
- Eligible properties, departments, and requester roles.
- Scope, exclusions, prerequisites, and required information.
- Delivery team or provider and responsible manager.
- Service hours, operating calendar, and supported request channels.
- Priority definitions, target response/resolution times, and escalation rules.
- Required approvals, cost model, and chargeback method where applicable.
- Evidence, completion criteria, and customer feedback process.

Service definitions must be versioned. Changes to scope, eligibility, cost allocation, or service targets require authorized approval and an effective date.

## 4. Service request lifecycle

Support a controlled lifecycle such as:
- Draft or submitted.
- Validation and clarification.
- Approval required, approved, or rejected.
- Queued and assigned.
- Accepted and in progress.
- Waiting for requester, dependency, or external provider.
- Completed and awaiting confirmation where required.
- Closed, cancelled, or reopened.

The lifecycle must record requester, beneficiary property, service owner, assigned team, timestamps, priority, status changes, comments, attachments, and outcome. Emergency requests may use an approved expedited path but must remain auditable.

## 5. Assignment and resource coordination

Provide central visibility into service demand and capacity, with:
- Assignment to central teams, shared teams, property teams, or approved providers.
- Workload and availability views where reliable data exists.
- Skills, qualifications, location, and service-area matching where relevant.
- Scheduling and coordination of cross-property work.
- Handoffs, reassignment, substitutions, and escalation.
- Travel, materials, and dependencies where relevant to delivery.
- Conflict detection for overlapping assignments where scheduling data supports it.

The module must not assume continuous employee tracking or collect unnecessary location data. Staff attendance and employment records remain owned by HR and Attendance.

## 6. Service-level management

Support configurable service-level agreements or internal service targets:
- Acknowledgement and first-response targets.
- Resolution or fulfilment targets.
- Service hours, holidays, and pause conditions.
- Priority and severity rules.
- Escalation thresholds and responsible roles.
- Exclusions and dependency-related pauses.
- Measurement methodology and target version.

Internal service targets are not automatically external contractual SLAs. The distinction must be explicit. No response or resolution thresholds are assumed by this decision.

## 7. Cross-property requests and transfers

Allow an authorized property to request support from central teams or another designated service unit. Capture:
- Requesting and benefiting properties.
- Origin and destination teams.
- Approval and authorization for cross-property resource use.
- Dispatch, acceptance, delivery, and confirmation where applicable.
- Related inventory, asset, maintenance, transport, or procurement references.
- Any costs or service allocations resulting from the work.

Physical stock transfers remain governed by Inventory and Warehouse Management. Vehicle dispatch remains governed by Transportation & Fleet Management. Shared Services coordinates these activities without duplicating their authoritative records.

## 8. Costing and allocation

Provide visibility into the cost of shared services, potentially including:
- Direct labor and approved time/cost inputs.
- Materials, travel, and third-party provider charges.
- Fixed service costs and shared overhead.
- Usage-based or volume-based service measures.
- Allocation by property, department, cost center, or other approved dimension.
- Budget versus actual service costs and trends.

Allocation methods must be approved, documented, versioned, and reproducible. Possible methods include direct attribution, measured usage, agreed allocation drivers, or fixed allocation rules. No allocation formula, chargeback, intercompany treatment, or accounting entry is assumed.

Finance remains authoritative for budgets, cost accounting, allocations posted to the ledger, and financial close. Shared Services supplies validated operational usage and cost evidence.

## 9. Quality, feedback, and continuous improvement

Capture requester feedback and service-quality measures such as:
- Satisfaction and service experience.
- Response and completion performance.
- Reopened or repeated requests.
- First-time completion where measurable.
- Backlog, demand, capacity, and utilization.
- Cost per request or service unit where supported.
- Recurring service failures and improvement actions.

Feedback should be attributable to the service and beneficiary property, with safeguards against inappropriate access to individual employee or guest information. Improvement plans should have owners, due dates, and evidence.

## 10. Provider and contract coordination

Where an external provider delivers a shared service, link the service to approved supplier, contract, insurance, qualification, and performance records.

Procurement and Legal retain supplier onboarding, sourcing, contracting, and legal approval. Shared Services monitors operational delivery and performance; it does not independently approve suppliers or amend contracts.

## 11. Governance, permissions, and audit

Separate permissions for:
- Requesting services.
- Viewing requests for an assigned property or department.
- Validating and approving requests.
- Managing service definitions and service targets.
- Assigning teams and resources.
- Confirming completion.
- Viewing cost and allocation reports.
- Reviewing provider performance.

Central service managers may see requests within their service scope. Property users should see only authorized property information. Sensitive HR, legal, financial, guest, and security details must remain within their source module permissions.

Audit service catalogue changes, approvals, assignments, status changes, escalations, completion evidence, cost inputs, allocation-rule changes, and feedback access.

## 12. Module boundaries and integrations

Shared Services coordinates with:
- IT & Communications and Help Desk for technical service requests.
- HR, Recruitment, Attendance, Payroll, and Employee Self-Service for workforce administration.
- Procurement and Supplier Management for sourcing and provider coordination.
- Inventory and Warehouse Management for stock issues and inter-property transfers.
- Asset & Maintenance for work orders and asset records.
- Transportation & Fleet for vehicle and dispatch records.
- Finance for budgets, cost centres, accounting, and chargeback.
- DMS for service evidence and controlled documents.
- Quality, Security & Safety, Risk, Legal, and BI for assurance and reporting.

Specialist modules remain the source of truth for their records and execution workflows. Shared Services should link to them rather than create duplicate tickets, work orders, stock movements, payroll records, or financial transactions.

## 13. User experience

Provide role-appropriate service catalogues, request forms, status tracking, team queues, workload views, SLA dashboards, and cost reports in the same responsive Web Application. Arabic/English, RTL/LTR, accessibility, and desktop/tablet/mobile browser support follow the platform-wide UX decision. No separate mobile application is introduced.

## 14. Explicit exclusions

This decision does not:
- Require every support function to become centralized.
- Select a service delivery vendor or external provider.
- Define final service catalogue entries, staffing levels, service hours, SLA targets, or cost allocation formulas.
- Authorize automatic inter-property accounting charges or journal postings.
- Replace specialist operational modules or their approvals.
- Authorize implementation, schema changes, migrations, production data access, or changes to the existing Supabase project.

## 15. Open questions for later design

- Which services will be centralized for the pilot property and which remain local?
- What are the service owners, delivery teams, and eligible property scopes?
- Which services require formal approval before work begins?
- What request categories, priorities, operating hours, and escalation rules apply?
- How will capacity, qualifications, scheduling, and travel be represented?
- Which services need internal SLAs, and how will pause conditions be measured?
- Which cost inputs are reliable enough for service costing?
- What allocation or chargeback methods are approved by Finance and company governance?
- How should external provider work and evidence be confirmed?
- What feedback and quality metrics should be used?
- Which specialist module owns each request type to avoid duplicate workflows?
- What governance authority approves service catalogue and delivery-model changes?

## 16. Approval boundary

This decision approves the functional scope and governance principles only. It does not authorize implementation, schema or migration work, supplier procurement, financial chargeback, production data access, or changes to the existing Supabase project. Detailed service definitions, operating procedures, SLA targets, and allocation methods require subsequent design and explicit approval.
