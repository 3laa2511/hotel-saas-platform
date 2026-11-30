# Frontend Scope Gap Audit — Lovable Snapshot vs Approved Product Baseline

- **Date:** 2026-11-30
- **Branch:** `feat/mvp-foundation`
- **Source UI:** Lovable project `Hotel Operations`, snapshot `689727120ca3c70f18adff8849079f365b7da5ff`
- **Product baseline:** Master roadmap plus approved Decision Records 0001–0130 on `docs/phase-0-blueprint-import`
- **Purpose:** Identify what the imported frontend already contains, what is only a placeholder, and what is absent. This is a product/UI coverage audit, not an authorization/security certification.

## 1. Executive finding

The Lovable snapshot is a polished **visual foundation and property-operations dashboard**, not the complete Hotel SaaS frontend. The gap is expected: the current implementation represents only a small slice of the approved product catalogue.

The frontend currently has:
- A responsive application shell with sidebar, top bar, property selector, global search, notifications, user menu, theme and language controls.
- Arabic/English catalogues with RTL/LTR behavior.
- One property operations dashboard with explicitly labelled sample data.
- Ten navigation modules: Overview, Reservations, Front Desk, Rooms, Housekeeping, Maintenance, Guest Services, Folios & Cashiering, Reports, Property Settings.
- Seven UI-preview roles: Platform Super Admin, Company Admin, Property Manager, Front Desk, Housekeeping, Maintenance, Finance.
- Typed fixtures/services and initial UI/access/route/i18n tests.

Only **Overview** is marked available. The other nine modules are planned routes/placeholders, not working business screens. Role preview changes navigation only and is explicitly not authentication or authorization.

**Conclusion:** Do not discard or redesign the current UI. Expand it systematically into a role-aware, company-and-property-aware application, using the approved roadmap as the source of truth.

## 2. Current implementation inventory

| Area | Current state | Audit result |
|---|---|---|
| App shell | Responsive shell, sidebar, top bar, mobile navigation | Present |
| Localization | Arabic/English, RTL/LTR, theme preferences | Present |
| Property context | One demo property selector | Visual prototype only |
| Dashboard | Property operations summary, room readiness, movements, urgent tasks | Present with sample fixtures |
| Reservations | Route placeholder | Missing workflow |
| Front Desk | Route placeholder | Missing workflow |
| Rooms | Route placeholder | Missing workflow |
| Housekeeping | Route placeholder | Missing workflow |
| Maintenance | Route placeholder | Missing workflow |
| Guest Services | Route placeholder | Missing workflow |
| Folios & Cashiering | Route placeholder | Missing workflow |
| Reports | Route placeholder | Missing workflow |
| Property Settings | Route placeholder | Missing workflow |
| Platform control plane | No dedicated dashboard or administration workspace | Absent |
| Company Head Office | No portfolio/company workspace | Absent |
| Employees / HR | No employee, recruitment, attendance, shifts, leave, payroll or self-service screens | Absent |
| Department management | No central/property department configuration or dual reporting UI | Absent |
| Guest experience | No guest portal, booking engine, direct booking or guest self-service | Absent |
| Owner/investor | No owner financial portal | Absent |
| Enterprise operations | Procurement, inventory, F&B, assets, facilities, safety and other modules absent | Absent |
| Audit / security / integrations | No dedicated user-facing governance workspace | Absent |

## 3. Role and workspace gap

The approved role catalogue is a configurable starting template, not a fixed list. Final job titles and exact action permissions remain subject to the operating company's organization chart and detailed permission matrix. The UI must therefore support role templates, multiple assignments, and scope selection without hard-coding job titles as security rules.

### 3.1 Roles already represented in Lovable

- Platform Super Admin
- Company Admin
- Property Manager
- Front Desk
- Housekeeping
- Maintenance
- Finance

These are currently visual preview roles. Platform Super Admin, Company Admin and Property Manager all receive the same broad module list in the preview, so their workspaces are not meaningfully differentiated yet.

### 3.2 Missing role templates from the approved catalogue

| Approved role / audience | Required workspace and primary responsibilities | Current frontend |
|---|---|---|
| Internal Platform Super Admin | Platform control plane; company/property provisioning, activation, entitlements, trial/grace status, audited overrides, support access, platform health | Absent |
| Company Owner / Executive | Portfolio dashboard, company-wide KPIs, property comparisons, executive decisions and authorized financial summaries | Absent |
| Head Office Administrator | Company profile, Head Office departments, property portfolio, users, role templates, central policies and shared services | Absent |
| Operations Director / Regional Manager | Cross-property operations, standards, quality, exceptions and delegated approvals | Absent |
| Finance Director / Accountant | Finance, cashier oversight, AP/AR, budgets, procurement finance, accounting and governed reports | Partial label only; no workflow |
| HR Manager / HR Officer | Employee records, employment lifecycle, account links, attendance, schedules, leave, payroll and HR documents | Absent |
| Revenue / Reservations Manager | Availability, reservations, rate plans, restrictions, pricing governance, revenue performance and channel reporting | Absent |
| Property General Manager | Property dashboard, departments, property staff, operational performance, local approvals and property configuration | Current property dashboard only |
| Front Office / Reception Manager and Receptionist | Reservation handling, arrivals, check-in/out, room assignment/moves, guest accounts and front-desk tasks | Placeholder |
| Housekeeping Manager and Staff | Room board, assignments, checklists, inspections, linen/amenities and release-to-sell controls | Placeholder |
| Maintenance Manager and Technician | Defects, work orders, preventive maintenance, assets, assignments and maintenance blocks | Placeholder |
| F&B Manager and Staff | Outlets, menus, orders, room service, kitchen/service status and outlet accounting | Absent |
| Store / Inventory Manager | Central/property warehouses, stock movements, transfers, counts, requisitions and replenishment | Absent |
| Sales / Guest Relations / Customer Support | CRM, guest interactions, enquiries, complaints, service recovery, contact centre and follow-up | Absent |
| Internal Auditor / Read-only Reviewer | Scoped read-only reports, source evidence, approvals, audit trails and export controls | Absent |
| Owner / Investor / Board stakeholder | Scoped, approved financial reports and statements with clear entity/period/currency context | Absent |
| Employee self-service user | Own profile, schedules, attendance, leave requests, payslips and approved company notices | Absent |
| Guest | Secure reservation/stay view, service catalogue, QR requests, messages, complaints and feedback | Absent |

### 3.3 Required scope model in the frontend

The workspace context must distinguish:
- Platform scope.
- Company / Head Office scope.
- Group or region scope, when configured.
- Property scope.
- Department scope.
- Self / assigned-record scope.

A user may hold multiple effective-dated assignments across properties/departments. Department membership, job title and reporting line are not permissions. The frontend may preview or display these scopes, but the backend must derive and enforce the actual authorized scope.

### 3.4 Distinct dashboards required

1. **Platform dashboard:** companies/properties, activation and trial state, entitlements, support access, platform events and health.
2. **Company / Head Office dashboard:** portfolio KPIs, property comparisons, central approvals, staffing/department overview and shared-service exceptions.
3. **Property General Manager dashboard:** local arrivals/departures, occupancy, room readiness, service backlog, maintenance, cashier/finance indicators and departmental performance.
4. **Department manager dashboard:** team workload, due/overdue tasks, schedule coverage, approvals and service quality.
5. **Employee workspace:** assigned tasks and self-service information only.
6. **Finance dashboard:** cashier shifts, collections, folio exceptions, payables/receivables, close status and approved reports.
7. **HR dashboard:** workforce, staffing, attendance exceptions, leave approvals, recruitment and payroll period status, with strict sensitive-data visibility.
8. **Guest portal:** reservation/stay status, permitted services, requests, messages and feedback.
9. **Owner/investor dashboard:** only the financial reports and entities explicitly authorized for that stakeholder.

## 4. Missing product areas mapped to the approved catalogue

The 130-decision catalogue is a long-term capability map, not a requirement to implement every screen before the first pilot. The frontend should nevertheless represent the complete approved information architecture and clearly phase implementation.

### A. Platform and company governance — critical foundation

- Internal platform administration and audited support access.
- Company profile and Head Office.
- Company groups/divisions and portfolio hierarchy.
- Property portfolio, property activation and property-specific settings.
- Trial/grace and configurable entitlements without activating billing or lockout.
- Central/property department templates and local customization.
- User accounts, employee links, roles, permission assignments and scope history.
- Approval policies and delegation.
- Audit log and central document management.

### B. Property setup and core hotel operations — pilot MVP

- Accommodation categories, buildings, blocks, floors, wings, units, rooms, categories, beds and amenities.
- Reservations calendar, availability search, holds, booking sources, walk-ins, modification/cancellation.
- Group/guest party, payer and reservation details.
- Front desk, check-in, in-house stay, room assignment/move, extension and check-out.
- Guest folio, charge lines, partial payments, split tender, third-party payer and cashier shifts.
- Housekeeping board, cleaning assignments, checklists, inspections and room release.
- Maintenance requests, work orders and out-of-order/out-of-service inventory restrictions.
- Guest service catalogue and QR-linked service requests.
- Basic company/property operational dashboards and reports.

### C. Human Resources and employee experience — visible foundation required

The frontend currently has no HR or employee screens. Approved decisions require:
- Employee records separate from user accounts.
- Employee lifecycle and effective-dated job/property/department/reporting assignments.
- Account invitation, activation, suspension and deactivation as a separate lifecycle.
- Recruitment and candidate pipeline.
- Attendance from fingerprint export/import, authorized manual correction and policy-enabled mobile capture.
- Import mapping, preview, duplicate detection, rejected rows and batch history.
- Shift templates, schedules, rotations, overnight shifts, swaps and publication.
- Configurable leave types, balances, requests, approvals and calendars.
- Payroll with monthly/daily/hourly compensation, configurable components, review, approval, posting, disbursement and payslips.
- Performance reviews, learning/training and employee self-service.
- HR document access, privacy, audit and role-specific sensitive-field controls.

**Delivery boundary:** employee/user/role foundations belong in the MVP. Attendance, scheduling, leave and selected HR workflows are Release 1.1; advanced payroll, recruitment, performance, learning and self-service depth are later phases according to the roadmap. Do not invent statutory formulas or policies.

### D. Finance, procurement and inventory

- Folio and cashiering, payment recording and shift closeout.
- Finance and accounting, ledger, AP/AR, budgets and financial reports.
- Central/property procurement, requisitions, RFQs, supplier qualification, purchase orders, receiving and invoice matching.
- Central warehouse, property warehouses, sub-stores, catalogue, units, stock ledger, transfers, counts, batches/expiry where relevant and valuation.
- Asset register, maintenance lifecycle and capital equipment.
- Owner/investor financial portal and statements.

### E. Guest experience, sales and distribution

- Guest Relations & CRM and guest identity/party management.
- Guest portal and digital concierge.
- QR service request journeys and guest-safe request tracking.
- Direct booking website/engine and property pages.
- Call center/contact center agent and supervisor workspaces, callbacks, enquiries and reservation handoff.
- Group and corporate booking.
- Revenue/rate management, seasonal rates, restrictions, promotions and forecasting.
- Guest messaging, feedback, reviews, complaints/service recovery, lost-and-found and accessibility.
- Loyalty, memberships, vouchers, packages and other guest experience extensions.
- Guest arrival/departure, transfers, parking/valet, concierge, luggage and property-specific facilities.

### F. Property-wide and enterprise operations

- F&B, restaurant, room service, kitchen and outlet operations.
- Security, safety and incident management.
- Facilities, energy, water, HVAC, electrical and building infrastructure governance.
- Laundry and linen.
- Guest facilities, recreation, spa/wellness and events/conferences.
- Transportation/fleet and parking/valet.
- Quality, sustainability, risk, insurance, legal, government relations and compliance.
- IT and communications, integrations/API management, AI/business automation.
- BI/executive reporting, backup/disaster recovery, information security/privacy, internal audit, shared services, strategic planning, brand standards, employee experience and vendor relationships.

Physical building systems remain specialist-owned. The UI may track records, inspections and workflows; it must not imply that the software controls or certifies safety-critical systems.

## 5. Frontend information architecture required

The next frontend iteration should introduce top-level workspaces and role-filtered module groups rather than one flat menu.

### Platform workspace
- Platform Overview
- Companies & Properties
- Activation & Trial
- Entitlements & Limits
- Support Access
- Platform Audit & Health

### Company / Head Office workspace
- Company Overview
- Property Portfolio
- Central Departments & Shared Services
- People & Access
- Company Policies & Approvals
- Portfolio Reports
- Company Documents

### Property workspace
- Property Overview
- Reservations
- Front Desk
- Rooms & Accommodation
- Housekeeping
- Maintenance & Assets
- Guest Services
- F&B
- Inventory & Stores
- Finance & Cashiering
- HR & Workforce
- Reports
- Property Settings

### Guest workspace
- My Reservation / Stay
- Pre-arrival
- Services & Digital Concierge
- Requests & Messages
- Folio Summary (read-only/authorized)
- Feedback & Complaints

### Owner / Investor workspace
- Authorized Portfolio Summary
- Financial Statements
- Property Statements
- Budget vs Actual
- Reports & Documents

Navigation visibility must be derived from a typed, permission-aware workspace model, not from the current fixed seven-role array. Role preview must remain clearly marked as preview-only until actual authentication is integrated.

## 6. Prioritized delivery sequence

| Priority | Frontend slice | Outcome |
|---|---|---|
| P0 | Workspace shell and identity context | Distinct platform/company/property/guest/owner workspaces, company/property switcher and preview-only role matrix |
| P0 | Role and navigation catalogue | Configurable role templates, scope labels, multiple assignments and visible denied/not-enabled states |
| P0 | Platform Super Admin workspace | Platform dashboard and safe company/property provisioning UI |
| P0 | Company / Head Office workspace | Portfolio, central departments, users, employee links and approvals |
| P0 | Property General Manager dashboard | Property operations dashboard retained and extended |
| P0 | Employee directory foundation | Employees distinct from login accounts, job/department/property assignments and lifecycle |
| P0 | Core property setup | Accommodation, buildings/units/rooms, departments and property settings |
| P0 | Reservations → front desk → folio/cashier | Complete MVP screen set against shared contracts |
| P0 | Housekeeping, maintenance, guest requests | Operational task boards and room readiness |
| P1 | HR operations | Attendance imports, shifts, leave, selected HR workflows |
| P1 | Procurement, inventory, assets, F&B | Stock and purchasing operational depth |
| P1 | Guest portal, call center, CRM | Guest and agent workspaces |
| P2 | Advanced payroll, recruitment, training, performance | Full HR capability |
| P2 | Direct booking, group/corporate, owner/investor portal | Commercial and stakeholder experience |
| P2 | Enterprise/facilities/BI/governance catalogue | Long-term portfolio and specialist modules |

P0 does not mean every operation becomes live immediately. Each page can first be a fully designed, localized, responsive screen using typed fixtures and exact API contracts, with explicit sample/unconnected states. Real actions remain disabled until the backend contract and implementation exist.

## 7. Non-negotiable frontend rules

- Preserve the existing Lovable visual system, responsive shell, Arabic/English and RTL/LTR support.
- Use one consistent workspace context and a role/scope matrix derived from the approved decision catalogue.
- Keep all fixture data visibly labelled as sample.
- Keep the data boundary `fixtures -> services -> screens`.
- Do not fabricate successful bookings, payments, approvals, payroll, attendance or property actions.
- Do not imply UI hiding is authorization.
- No secrets, service-role keys or privileged direct database access in browser code.
- No public pricing/checkout or automatic commercial lockout.
- No online payment gateway in the pilot.
- No native mobile apps.
- No unsupported Saudi legal/tax/statutory compliance claims.
- Every screen must include loading, empty, error, disabled, denied and responsive states where relevant.
- All user-visible strings must exist in both Arabic and English.

## 8. Open product decisions that must remain open

The UI may expose configuration surfaces with “policy not configured” states, but must not invent:
- Final organization chart, exact job titles, detailed action permissions and separation-of-duties combinations.
- Approval thresholds, local purchasing limits or financial approval values.
- Payroll formulas, overtime multipliers, statutory deductions, tax/social-insurance rates and final settlement rules.
- Attendance device brand/protocol, exact import mappings until a sample export is received, mobile geofence rules and manual correction approval matrix.
- Guest identity/verification details, document requirements and sensitive data retention.
- Guest communication/telephony providers, call recording, payment providers, OTA/channel-manager connections and analytics vendors.
- Exact property list, accommodation-specific configuration and property branding.
- Production entitlements, commercial pricing and billing enforcement.

## 9. Audit conclusion

The current Lovable frontend is a good visual foundation, but it is not yet representative of the full approved platform. The most significant omissions are the Platform Super Admin control plane, Company/Head Office portfolio workspace, differentiated role dashboards, employee/HR foundations, and guest-facing/enterprise workspaces.

The recommended next task is to implement the **role and workspace information architecture first**, then build the P0 screens in coherent vertical slices. Do not attempt to implement all 130 decision records as fully functional modules in one pass; preserve the full catalogue in navigation and phase the actual workflows by the approved roadmap.


## 10. Product catalogue hygiene finding

The recursive repository inventory shows a duplicate decision number `0009` (two different files) and no file numbered `0115`. This does not invalidate the product scope captured by the roadmap, but the decision index should be reconciled before generating a canonical module catalogue or linking UI routes to decision IDs. Do not renumber or delete either record silently; preserve history and resolve the numbering through a separate documentation-only correction.
