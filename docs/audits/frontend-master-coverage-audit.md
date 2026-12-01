# Frontend Master Coverage Audit

- **Audit date:** 2026-12-01
- **Repository:** `3laa2511/hotel-saas-platform`
- **Audited branch:** `feat/mvp-foundation`
- **Audited commit:** `c904bb112c00807a19e3f35c2a8e7b8421f9b782`
- **Product baseline:** approved decision catalogue `docs/decisions/0001–0130` and `docs/planning/master-product-scope-architecture-and-parallel-delivery-roadmap.md`
- **Scope:** frontend coverage only. No backend implementation, database integration, production migration, deployment, or live hotel operation is authorized by this audit.

## 1. Executive verdict

**The frontend is a meaningful MVP preview foundation, but it does not yet cover the full approved hotel platform. It is not ready to be declared frontend-complete, and backend work must remain blocked.**

The current implementation has a responsive Arabic/English shell, RTL/LTR support, six workspace previews, 22 role templates, platform control-plane and company/property lifecycle previews, a multi-property portfolio/onboarding preview, and sample-data screens for core property workflows. The latest CI run for this exact commit succeeded.

However, most business flows are still fixture-backed simulations. There is no authenticated identity, server-enforced authorization, persistent application API, database schema/migrations, or live business transaction. The majority of the approved platform catalogue is not represented by functional screens. A route, menu entry, role label, planning document, or sample dashboard is not evidence that the underlying capability is implemented.

**Recommended status:** `FRONTEND_FOUNDATION_PARTIAL — MASTER COVERAGE GAPS OPEN`.

## 2. Audit method and evidence

The audit inspected the recursive repository tree at the audited commit, the approved roadmap, the existing frontend gap audit, route and navigation configuration, access/role configuration, workspace provider, representative page/component implementations, fixtures, and frontend tests.

Repository inventory at the audited commit:

| Evidence | Observed |
|---|---:|
| Total Git tree entries | 407 |
| Frontend source files under `apps/web/src` (TS/TSX/CSS) | 182 |
| File-based route modules | 24 |
| Automated frontend test files | 20 |
| Decision markdown files | 130 |
| Unique decision numbers represented | 129 |
| Backend/API/database/migration source paths | 0 |

Decision catalogue integrity issue: two files use decision number **0009** (`0009-flexible-payroll-and-compensation.md` and `0009-payroll-compensation-model.md`), while **0115** has no corresponding decision file. The 130 files therefore do not form 130 unique sequential decision numbers. This needs a documentation correction proposal; do not silently renumber or delete either 0009 record.

## 3. Coverage definitions

- **Present — preview:** a real frontend screen or workflow exists, but it may still use sample fixtures and may not persist data.
- **Partial:** some relevant UI, role template, dashboard card, navigation entry, or limited simulation exists; significant approved workflows are missing.
- **Absent:** no meaningful frontend screen/workflow exists. A decision document or roadmap entry alone does not count.
- **Not applicable / deferred:** explicitly excluded from the initial product surface or intentionally deferred by approved decisions. It must remain visible in the product roadmap where appropriate.

No frontend item in this audit is labelled **live/production complete**. That status requires backend contracts, authenticated authorization, persistence, integration, and end-to-end evidence.

## 4. Current frontend inventory

### 4.1 Shell, localization, and common UI

| Capability | Status | Evidence / limitation |
|---|---|---|
| Responsive application shell, sidebar, top bar, mobile navigation | Present — preview | Shared shell components exist |
| Arabic and English catalogues | Present — preview | RTL/LTR configuration and localization tests exist |
| Theme and user preferences | Present — preview | Client-side preference state only |
| Global search and notifications | Partial | Shell controls and sample notifications; no cross-module server search or notification service |
| Property selector | Partial | Portfolio now contains multiple sample properties, but the top-bar selector and active property scope are not connected to a real portfolio or authorization context |
| Loading, empty, error, permission-denied and coming-soon primitives | Present — UI primitives | Shared state components exist; route-by-route completeness still needs verification |
| Audit trail and immutable business history | Absent | No server-backed audit log |
| Actual sign-in, MFA, session management, account recovery | Absent | Role selector is explicitly preview-only |

### 4.2 Existing routes and workflows

| Route / area | Current coverage | What exists | What remains missing |
|---|---|---|---|
| `/` Overview | Partial | Property dashboard and distinct landing copy for platform/company/employee/guest/owner previews | Real portfolio/platform metrics, role-specific live data, drill-down and action workflows |
| `/administration` | Partial | Sample company/property/employee/assignment/platform records | Provisioning, central departments, account invitations, role assignment, policy and audit workflows |
| `/platform-control` | Present — preview | Platform company/property control plane, trial/grace and entitlement previews, support-access request and illustrative audit events | No persisted provisioning, trial clock, entitlement enforcement, real support grant or immutable audit |
| `/company-lifecycle` | Present — preview | Company lifecycle and property lifecycle state previews, readiness gates, administrative hold/resume and event list | No persisted company/property state, real lifecycle orchestration, multi-property aggregate checks or server authorization |
| `/property-portfolio` | Present — preview | Multiple sample properties, accommodation categories, add-property simulation, per-property setup checklist and sample inventory counts | No persisted records, real group/region hierarchy, building/floor/unit/room/bed editor, property selector integration or entitlement enforcement |
| `/organization-structure` | Present — preview (limited) | Central and property department templates, configurable local departments, optional shared-service catalogue, explicit property eligibility, and separate administrative/functional reporting lines | No persisted organization records, approval/delegation engine, actual employee memberships, effective-dated reporting history, workload/SLA execution or server-enforced scope |
| `/people-access` | Present — preview (limited) | Separate employee records and login accounts, optional account link, multiple scoped role assignments, effective dates, employment/account status separation, and role-template visibility matrix | No actual authentication, invitation delivery, MFA/session recovery, server authorization, full employee history, sensitive HR data controls or real access audit |
| `/folios` | Present — preview (limited) | Multiple reservation folios, manual charge posting, partial/split tender, third-party payer, pending transfer verification, void/refund simulation and event history | No persisted ledger, double-entry posting, tax/discount policy engine, actual payment evidence, guest split billing or payment integration |
| `/cashier-shift` | Present — preview (limited) | Opening float, cash-only receipts, multiple safe deposits, reasoned cash payouts, cash refunds, physical count, variance explanation and handover preview | No physical drawer/user custody, immutable cash movement ledger, supervisor approval policy, bank/POS reconciliation or server-side close |
| `/accommodation-setup` | Present — preview (limited) | Editable sample property profile, buildings/floors/blocks/wings, accommodation categories, physical unit register, capacity/beds/amenities/accessibility, and independent occupancy/housekeeping/maintenance/inventory states | No persistence, property-to-portfolio synchronization, full physical verification/condition workflow, advanced unit hierarchy validation or server-side inventory controls |
| `/stay-operations` | Present — preview (limited) | Sample availability search, multi-unit holds/confirmation, walk-in source, guest and third-party payer, amendment/cancellation/no-show, check-in, room move, extension, checkout and event history | No concurrent server inventory lock, full rate/availability calendar, guest party records per room, automated hold expiry, messaging, live check-in or folio integration |
| `/operations` | Partial | Sample room/reservation/front-desk/folio overview | Shared operational work queue and real transactional actions |
| `/reservations` | Present — preview | Sample availability, reservation entry/review and validation simulation | Persistent booking, inventory holds, rate plans, channels, groups/corporate, amendments/cancellations and integrations |
| `/front-desk` | Present — preview | Arrivals, in-house and departures preview, room readiness and identity review gates | Actual check-in/out, registration, room moves, key issuance, guest verification and folio posting |
| `/rooms` | Present — preview | Sample property structure and room register; separate occupancy, housekeeping and maintenance states | Full configurable accommodation catalogue, room lifecycle, room history, bed/amenity detail and persistent inventory |
| `/housekeeping` | Partial | Sample task board, filters and room-work statuses | Live assignment, staff workload, checklists, inspections, linen/amenities, supervisor approval and release-to-sell control |
| `/maintenance` | Partial | Sample work-order register, priorities and assignments | Work-order lifecycle, preventive maintenance, asset register, parts/labour, approvals and service history |
| `/guest-services` | Partial | Sample request inbox and channel filters | Guest-facing portal, QR catalogue, message delivery, request state changes, SLA, complaints and service recovery |
| `/folios` | Present — preview | Guest folio calculation, charge categories, partial collection, split tender and third-party payer examples | Persisted postings, ledger integration, refunds/voids/adjustments, reconciliation and payment verification |
| `/cashier-shift` | Present — preview | Opening float, cash receipts, cash drops, expected/count cash and variance simulation | Real cashier assignment, drawer custody, approvals, posting, close lock and audit trail |
| `/reports` | Partial | Sample operations/finance report and date-filtered reservation movements | Server-backed date filters, export, scheduled reports, portfolio aggregation, drill-through and reconciliation sources |
| `/settings` | Partial | Sample property profile, buildings/floors and room types | Full configuration, approvals, versioning, audit, operational policies and all accommodation/asset attributes |
| `/ui-states` | Present — showcase | Shared state-component preview | Not a business module |

**Navigation caveat:** the catalogue contains 38 module keys, but only a limited subset has routable screens (14 module destinations at this audit). Some routes such as administration, operations and cashier shift are reachable outside the module catalogue. The navigation still needs a complete Platform/Company/Property/Employee/Guest/Owner information architecture and role-specific specialist workspaces.

### 4.3 Role and workspace coverage

The code defines 22 preview role templates and six workspace kinds: platform, company, property, employee, guest and owner. Tests verify those categories and that module visibility differs by role.

This is **a UI preview matrix, not an access-control implementation**:
- `WorkspaceProvider` stores the selected preview role in client state.
- `canAccessModule` controls menu/screen visibility only.
- No login identity, effective-dated multi-assignment, delegated scope, server-side policy, or backend authorization is present.
- Several roles share the same small set of current modules; HR, inventory, F&B and other specialist roles do not yet receive their real workspaces.
- Employee and guest previews currently lead to limited landing pages and existing property modules, not complete self-service portals.

## 5. Decision catalogue coverage map (0001–0130)

The following maps the approved decision domains to the actual frontend at the audited commit. The status is deliberately conservative: a sample screen counts only for the narrow workflow it demonstrates.

| Decision(s) | Approved capability domain | Frontend coverage | Assessment |
|---|---|---|---|
| 0001 | Product scope, company/property model and trial | Present — preview (limited) | Platform control plane, company/property lifecycle and multi-property onboarding previews now exist; no persistent provisioning, trial clock, entitlement engine or enforcement |
| 0002 | Central and property departments | Present — preview (limited) | Configurable central/property department templates, property-local naming/status, service delivery model and sample assignments exist; no persistence or full membership/approval enforcement |
| 0003 | Dual operational/management reporting | Partial | Sample administrative and functional reporting lines are shown separately; no employee-linked effective-dated relationships, conflict resolution or approval rules |
| 0004 | Approval workflows and thresholds | Absent | Sample awaiting-approval status only; no policy, delegation, queue or decision history |
| 0005 | Employee accounts, roles and assignments | Present — preview (limited) | Employee/account separation, optional account linking, multiple scoped role assignments, effective dates and role matrix preview; no real identity lifecycle, invite delivery or server authorization |
| 0006 | Employee lifecycle and statuses | Partial | Employment status selection and sample history preview exist; no full hire/transfer/leave/suspension/termination workflow, effective-dated history or approved transition graph |
| 0007 | Attendance and biometric integration | Absent | No attendance UI, import pipeline, device integration or exception review |
| 0008 | Flexible shifts and scheduling | Absent | Cashier shift is not employee scheduling |
| 0009 (both files) | Payroll and compensation | Absent | No payroll components, periods, review, approval, posting or payslips |
| 0010 | Leave and absence | Absent | No leave types, balances, requests, approvals or calendar |
| 0011 | Performance reviews | Absent | No performance cycle or review workflow |
| 0012 | Learning, training and development | Absent | No learning catalogue, enrolment or completion tracking |
| 0013 | Recruitment and hiring | Absent | No candidate pipeline or recruitment workflow |
| 0014 | Central document management | Absent | No document library, metadata, permissions or versioning |
| 0015 | Assets and maintenance | Partial | Sample maintenance tickets only; no asset lifecycle or preventive maintenance |
| 0016 | Procurement and suppliers | Absent | No requisitions, RFQs, suppliers, purchase orders or invoice matching |
| 0017 | Inventory and warehouses | Absent | Room inventory is accommodation inventory, not stock/warehouse management |
| 0018 | Food and beverage | Absent | No outlet, menu, kitchen, restaurant order or room-service operations |
| 0019 | Housekeeping and room readiness | Partial | Sample task board and room readiness signals; no full operational lifecycle |
| 0020 | Guest relations and CRM | Partial | Guest request inbox only; no guest profile, interaction timeline or CRM |
| 0021 | Security and safety | Absent | No incident, patrol, safety inspection or emergency workflow |
| 0022 | Reservations and front office | Present — preview (limited) | Availability search, multi-unit holds/confirmation, amendments, cancellation, walk-in, check-in, room moves, extensions, no-show and checkout simulations | No server inventory locking, full calendar/rate policy, automated hold expiry, guest messaging or live operational integration |
| 0023 | Finance and accounting | Partial | Folio/cashier preview; no general ledger, journals, AP/AR, close or accounting reports |
| 0024 | Revenue and rate management | Partial | Basic sample reservation rates only; no rate plans, restrictions, yield or forecasting |
| 0025 | Sales and marketing | Absent | No pipeline, campaigns, leads or marketing attribution |
| 0026 | Facilities and energy | Absent | No facilities/energy monitoring or work management |
| 0027 | Laundry and linen | Absent | No laundry batches, linen stock, issue/return or costing |
| 0028 | Guest facilities and recreation | Absent | No facility booking, recreation, spa or wellness operations |
| 0029 | IT and communications | Absent | No IT service desk, telecom inventory or communications administration |
| 0030 | Transportation and fleet | Absent | No fleet, vehicle, driver or transfer operations |
| 0031 | Events and conferences | Absent | No event enquiry, function space, BEO or event billing |
| 0032 | Quality and standards | Absent | No quality programme, audit checklist or corrective action |
| 0033 | Sustainability and environment | Absent | No sustainability metrics, waste, water or energy programme |
| 0034 | Risk and insurance | Absent | No risk register, controls, claims or insurance policies |
| 0035 | Legal affairs and contracts | Absent | No contract repository, obligations or legal case workflow |
| 0036 | Internal communications and collaboration | Partial | Shell notifications only; no communication channels, tasks or collaboration records |
| 0037 | Owner and investor relations | Partial | Owner/investor landing copy and role template only; no financial portal |
| 0038 | Government relations and regulatory compliance | Absent | No compliance calendar, filings or evidence workflow |
| 0039 | Employee self-service | Partial | Employee workspace landing copy only; no profile, attendance, leave or payslips |
| 0040 | UX, accessibility and personalization | Partial | Responsive bilingual shell and preference controls; full accessibility audit not evidenced |
| 0041 | Integrations and API management | Absent | No integration catalogue, credentials, webhook status or API administration |
| 0042 | AI and business automation | Absent | No approved automation workspace or execution controls |
| 0043 | BI and executive reporting | Partial | Limited sample property reporting; no BI model, portfolio analytics or governed data exploration |
| 0044 | Backup, disaster recovery and continuity | Absent | No operational status or recovery workflows |
| 0045 | Information security and privacy | Partial | UI-level role visibility and explicit preview disclaimers only; no security/privacy control plane |
| 0046 | Internal audit and compliance | Absent | No audit workspace, evidence, findings or remediation |
| 0047 | Shared services management | Absent | Central departments are sample labels, not shared-service workflows |
| 0048 | Strategic planning and performance | Absent | No strategic objectives, scorecards or initiatives |
| 0049 | Brand management and standards | Absent | No brand asset/standards workspace |
| 0050 | Employee experience and corporate culture | Absent | No employee engagement or culture workflows |
| 0051 | Partner and vendor relationships | Absent | No vendor lifecycle or partner records |
| 0052 | Website and direct booking engine | Absent | No public booking website/engine |
| 0053 | Guest portal and digital concierge | Partial | Internal guest-service inbox only; no guest-authenticated portal |
| 0054 | Call/contact center | Absent | Phone is shown as a sample request channel; no agent/supervisor workspace |
| 0055 | Group and corporate bookings | Absent | No room blocks, contracts, billing or group booking workflow |
| 0056 | Loyalty and rewards | Absent | No loyalty accounts, points, tiers or redemption |
| 0057 | Owner financial portal and statements | Absent | Owner preview only; no statement or financial access workflow |
| 0058 | Guest medical and wellness services | Absent | No medical/wellness service catalogue or controlled workflow |
| 0059 | Guest arrival, departure and transfers | Partial | Front desk arrival/departure preview; no transfer booking/dispatch |
| 0060 | Parking and valet | Absent | No parking inventory, valet ticket or vehicle custody |
| 0061 | Reviews and online reputation | Absent | No review aggregation or response workflow |
| 0062 | Guest feedback and surveys | Absent | No survey design, distribution or results |
| 0063 | Complaints and service recovery | Partial | Guest request inbox only; no complaint case, escalation or recovery |
| 0064 | Lost and found | Absent | No custody, matching or return workflow |
| 0065 | Accessibility and special assistance | Absent | No guest assistance profile or service workflow |
| 0066 | In-stay services and guest experience | Partial | Generic service request examples; no service catalogue or fulfilment |
| 0067 | Check-in and pre-arrival | Partial | Front-desk preview includes arrivals/identity review; no guest pre-arrival journey |
| 0068 | Check-out and post-stay | Partial | Departure preview only; no checkout settlement or post-stay communication |
| 0069 | Group and tour guest experience | Absent | No tour/group itinerary or coordination |
| 0070 | Guest room keys and access | Absent | No key issuance, encoding, expiry or access audit |
| 0071 | Smart-room technology | Absent | No device inventory or approved room-control interface |
| 0072 | Room service and in-room dining | Absent | Example request only; no menu, order or kitchen workflow |
| 0073 | Room inspection and quality assurance | Partial | Inspection statuses appear in sample room/housekeeping data; no checklist and sign-off workflow |
| 0074 | Room moves and relocation | Partial | Room assignment context only; no controlled move/relocation workflow |
| 0075 | Room upgrades and upselling | Absent | No upgrade offer, approval or pricing workflow |
| 0076 | Guest billing and payment experience | Partial | Folio, partial collection, tender methods and third-party payer preview; no live posting/payment |
| 0077 | Guest documents and e-signature | Absent | Identity review label only; no document capture or signature |
| 0078 | Guest communication and messaging | Partial | Communication channel labels only; no delivery, inbox or consent controls |
| 0079 | Guest identity, profiles and party | Partial | Sample guest names in reservations/folios; no unified profile/party management |
| 0080 | Membership accounts and self-service | Absent | No guest membership or account portal |
| 0081 | Guest preferences, privacy and consent | Absent | No preference/consent centre or privacy workflow |
| 0082 | Referral and advocacy | Absent | No referral attribution or reward workflow |
| 0083 | Gift cards, vouchers and certificates | Absent | No issuance, balance, redemption or liability view |
| 0084 | Packages, bundles and experience offers | Absent | No package configuration or redemption |
| 0085 | Corporate benefits and privileges | Absent | No eligibility/benefit rules |
| 0086 | VIP and loyalty tiers | Absent | No recognition or tier management |
| 0087 | Special occasions and celebrations | Absent | No occasion profile or service fulfilment |
| 0088 | Excursions and local experiences | Absent | No excursion catalogue or bookings |
| 0089 | Airport/station transfer booking | Partial | One transfer inquiry sample only; no scheduling, dispatch or billing |
| 0090 | Luggage and baggage services | Absent | No luggage custody or delivery tracking |
| 0091 | Concierge and personal assistance | Partial | Generic request inbox only; no concierge case management |
| 0092 | Personal shopping and errands | Absent | No task/expense/approval workflow |
| 0093 | Guest package receiving and delivery | Absent | No parcel log or delivery custody |
| 0094 | Postal mail and document handling | Absent | No incoming/outgoing mail register |
| 0095 | Valuables custody | Absent | No deposit receipt, access log or release verification |
| 0096 | Wake-up calls and reminders | Absent | No scheduled-call/reminder service |
| 0097 | Safe deposit boxes and in-room safes | Absent | No safe allocation or custody/access workflow |
| 0098 | In-room telephone and calling | Absent | No call records, charging or telecom integration |
| 0099 | Television and in-room entertainment | Absent | No equipment/service management |
| 0100 | Printing, scanning and business services | Absent | No business-service request or charging |
| 0101 | Climate and environmental comfort | Absent | No room climate request/device inventory; no control integration |
| 0102 | Lighting and window controls | Absent | No lighting/curtain request/device inventory; no control integration |
| 0103 | Entertainment and gaming equipment | Absent | No equipment register or guest request workflow |
| 0104 | Refreshments and welcome amenities | Absent | No amenity setup/replenishment workflow |
| 0105 | Kitchenette and cooking facilities | Absent | No room equipment inventory or inspection |
| 0106 | Drinking water and dispensers | Absent | No water-point inventory or service checks |
| 0107 | Bathroom amenities and toiletries | Absent | No bathroom amenity catalogue/replenishment workflow |
| 0108 | Sleep comfort and bedding preferences | Absent | No bedding preference or fulfilment UI |
| 0109 | Bathroom comfort and bathing experience | Absent | No bathroom fixture/experience register |
| 0110 | Bathroom accessibility and safety | Absent | No feature inventory or inspection workflow |
| 0111 | Bathroom privacy and hygiene facilities | Absent | No facilities inventory or inspection workflow |
| 0112 | Bathroom storage and organization | Absent | No asset inventory or condition tracking |
| 0113 | Mirrors and personal grooming fixtures | Absent | No fixture inventory or inspection |
| 0114 | Scales and personal weight measurement equipment | Absent | No equipment inventory or calibration record |
| 0115 | **No decision file found** | Unresolved catalogue gap | Confirm whether intentionally reserved, omitted, or renumbering is required; do not infer a capability |
| 0116 | Guest-room/bathroom physical asset classification | Absent | No structured physical-asset taxonomy UI |
| 0117 | Physical inventory and verification | Absent | No inventory walk, barcode/QR capture or reconciliation |
| 0118 | Room condition assessment and defect reporting | Partial | Generic maintenance tickets only; no room-condition survey |
| 0119 | Refurbishment and renovation | Absent | No project, scope, schedule or budget workflow |
| 0120 | Furniture, fixtures and equipment lifecycle | Absent | No FF&E register, depreciation or lifecycle workflow |
| 0121 | Furniture layout and space planning | Absent | No room layout editor or configuration catalogue |
| 0122 | Interior design, finishes and material standards | Absent | No standards library or inspection |
| 0123 | Artwork and decorative accessories | Absent | No decorative asset register |
| 0124 | Curtains and window treatments | Absent | No soft-furnishing register or lifecycle |
| 0125 | Flooring and rugs | Absent | No floor-finish register or condition workflow |
| 0126 | Walls and wall finishes | Absent | No wall-finish register or inspection |
| 0127 | Ceilings and ceiling finishes | Absent | No ceiling-finish register or inspection |
| 0128 | Doors, frames, hardware and locking systems | Absent | No door/hardware asset register or inspection |
| 0129 | Windows, glazing, frames and hardware | Absent | No window/glazing register or inspection |
| 0130 | Balconies, terraces and private outdoor spaces | Absent | No outdoor-space asset/safety/condition register |

### Catalogue coverage summary

- **Present — preview:** core property workflows only: reservations/front office, room inventory, folio/cashier, cashier shift.
- **Partial:** several cross-cutting or adjacent capabilities have narrow UI evidence, including administration, HR identity foundations, reporting, housekeeping, maintenance, guest requests and guest billing.
- **Absent:** most enterprise, workforce, guest-facing, commercial, specialist property and physical-asset domains.
- **Catalogue integrity:** duplicate 0009 and missing 0115 require a controlled documentation decision.

This is not a percentage score: decision records vary greatly in scope, and counting one sample card as one completed decision would misrepresent coverage.

## 6. Cross-cutting product requirements not yet satisfied

1. **Multi-company and multi-property:** multiple sample properties and optional group labels now appear in the portfolio preview; no real company/group/region records, top-bar portfolio switch, property-scoped data context, entitlement enforcement or consolidated data.
2. **Central and property departments:** no configurable department catalogue, dual reporting, shared services or delegated authority.
3. **People model:** employee and login account are separated in sample copy, but no identity lifecycle, invitations, effective-dated assignments or secure personnel records.
4. **Permissions:** frontend-only preview. Server-side authorization and data-scope enforcement do not exist.
5. **Approvals:** no configurable thresholds, separation of duties, delegation, evidence or audit history.
6. **Localization:** Arabic/English and RTL/LTR foundations exist; every future module must maintain parity and locale-aware date/number/currency handling.
7. **Operational safety:** current maintenance page explicitly avoids controlling building/safety systems. Future MEP/safety screens must remain monitoring/workflow-only unless specialist-approved integration is separately authorized.
8. **Privacy:** no guest consent, retention, data-subject request, sensitive-field masking or auditable access model.
9. **Commercial rules:** trial/grace appears as sample copy only. No billing/checkout/automatic lockout; retain the approved no-public-billing/no-lockout boundary.
10. **Integrations:** no live PMS, OTA, payment, biometric, telephony, smart-room, building-management or third-party service integrations.

## 7. Testing and validation evidence

The audited commit is the exact head SHA of successful GitHub Actions run **116**:

- Workflow: `Web quality`
- Run: [46542147158](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46542147158)
- Commit: `8ff91f8ef3df2f096e7c35de7f0f22677146562b`
- Result: **success**
- Job evidence: frozen Bun install, lint, TypeScript typecheck, 16 test files / 76 tests, production build.
- Existing non-blocking React Fast Refresh lint warnings were reported in prior run notes.

The sixteen test files cover access/role preview, route matching, cashier shift calculations, folio calculations, front-desk simulation, localization, property catalogue, property-portfolio setup fixtures, organization structure, people/identity/access separation, physical accommodation structure, company/property lifecycle gates, stay lifecycle, sample reporting and reservation simulations/movement reporting.

**Not evidenced by this CI run:** browser-based end-to-end testing, accessibility audit, real authentication, backend/API/database integration, multi-user concurrency, security/RLS verification, production data, real payment collection, actual reservation persistence, or deployment. A successful frontend build is not proof of operational completeness.

## 8. Prioritized frontend gap backlog

The approved complete product scope must remain intact. Priority below determines delivery order only; it does not remove or silently defer approved features.

### P0 — close the platform and pilot foundation

1. **Workspace/navigation architecture:** create a coherent Platform, Company/Head Office, Property, Employee, Guest and Owner navigation model; expose all planned modules with honest statuses.
2. **Platform control plane:** company/property registry, lifecycle states, trial/grace visibility, entitlement previews, audited support-access request UI and platform event log.
3. **Company / Head Office:** portfolio hierarchy, central departments, shared services, users, employee links, role templates, scopes, approvals and company documents.
4. **People and access foundation:** employee lifecycle, separate login identity, multiple effective-dated assignments, property/department scope selection and a complete permission catalogue UI. Keep preview-only until backend authorization exists.
5. **Property setup completion:** accommodation categories, buildings/blocks/wings/floors/units/rooms/beds/amenities and configurable policies; validate setup states and approval.
6. **Reservations-to-stay vertical slice:** availability, reservation lifecycle, guest party, payer, room allocation, amendments/cancellations, arrival, in-house, moves/extensions and departure.
7. **Folio and cashier vertical slice:** complete charge posting, partial/split tender, third-party payer, cashier custody, verification, refunds/adjustments and reconciliation preview.
8. **Housekeeping and maintenance:** full assignment, inspection, room release, work-order and preventive maintenance lifecycles.
9. **Guest request operations:** configurable service catalogue, QR entry concept, SLA/assignment/escalation, complaint/service recovery and staff communications.
10. **Property dashboard/reporting:** filterable date range, drill-through and consistent operational/financial definitions.

### P1 — workforce and property supply chain

11. HR attendance import, device-file mapping, exception review and correction workflow.
12. Shift scheduling, rotation, overnight shifts, swaps, leave and approvals.
13. Procurement, supplier lifecycle, requisitions, RFQs, POs, receiving and invoice matching.
14. Inventory and warehouses: catalogue, units, stores, stock ledger, transfers, stocktakes, reorder and traceability.
15. F&B outlets, menus, POS/order workflow, kitchen status, room service and outlet settlement.
16. Asset register, preventive maintenance, spare parts and service contracts.
17. Guest relations/CRM and internal contact-centre agent/supervisor workspace.

### P2 — guest, commercial and enterprise catalogue

18. Guest portal, pre-arrival, direct booking, secure stay view, QR concierge, messaging, consent and feedback.
19. Group/corporate bookings, revenue management, rate plans, restrictions, promotions and distribution.
20. Loyalty, membership, vouchers, packages, VIP, reviews, surveys, complaint recovery and guest-specific service catalogue.
21. Owner/investor statements and authorized portfolio financial reporting.
22. Advanced HR: payroll, recruitment, performance, learning, employee self-service and culture.
23. Enterprise governance: security, privacy, internal audit, compliance, legal, risk, insurance, backup/continuity, integrations, AI automation, BI, sustainability, quality, strategic planning, brand, vendor and shared-service management.
24. Specialist property/guest physical asset catalogue for decisions 0101–0130, including inspection, verification, condition, lifecycle and renovation workflows. Keep safety-critical systems non-controlling by default.

## 9. Frontend acceptance gate before any backend work

The frontend is not eligible for backend handoff until all of the following are satisfied:

- [ ] Every approved decision 0001–0130 has a named frontend destination, a documented explicit exclusion/deferment, or a resolved catalogue-integrity note.
- [ ] All six workspace types have distinct, navigable, role-appropriate information architecture.
- [ ] Each approved role family has a coherent workspace and documented module/action visibility preview.
- [ ] Every approved P0 screen has complete primary, secondary, validation, empty, loading, error, denied, disabled and responsive states.
- [ ] Arabic and English content parity exists for every shipped route.
- [ ] Every action is labelled as demo-only, disabled pending backend, or wired to an explicitly approved service contract; no false success.
- [ ] Sample data is clearly identified and never mixed with real operational data.
- [ ] Navigation statuses accurately distinguish implemented preview, partial, planned and deferred modules.
- [ ] Automated unit/component/route tests cover critical workflows; browser E2E tests cover the complete P0 journey.
- [ ] Accessibility and responsive checks are completed.
- [ ] Product owner reviews the complete screen inventory and explicitly approves the frontend coverage baseline.

Only after this gate is approved should API contracts and backend implementation begin. Production database integration, migrations, deployment and live property operations still require their own explicit approvals.

## 10. Scope and safety boundaries retained

This audit does **not** authorize backend code, database/schema/migration work, production Supabase connection, authentication-provider activation, production secrets, payment gateway setup, OTA/channel-manager integrations, deployment, live guest/employee onboarding, or physical building-system control. Existing mock fixtures must remain visibly mock data.

## 11. Final conclusion

The existing frontend is a useful and tested **property-operations preview foundation**, not the complete product. The immediate next work is not backend development. It is to close the P0 frontend information architecture and workflows, then systematically build out the remaining approved domains without losing any of the 130 decision-file scope.

**Decision:** keep backend work blocked until the frontend master coverage acceptance gate is met and explicitly approved.


## 12. Re-audit after company lifecycle and multi-property portfolio work

**Re-audit date:** 2026-12-01  
**Exact audited commit:** 9a70c14d67cf5e129a52b3d578564c6a48d65b78  
**CI:** [Run 101 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46536836820)

### Newly represented frontend scope

- /platform-control: internal platform governance preview.
- /company-lifecycle: operating-company and per-property lifecycle preview, readiness gates, administrative hold/resume and illustrative event history.
- /property-portfolio: multiple sample properties; hotel, serviced-apartment, resort, tourist-unit and guesthouse categories; add-property form; optional group/region label; independent property status; per-property onboarding checklist; currency/time-zone and sample buildings/units/rooms/beds.

These additions close the screen-presence gap for company/property lifecycle and multi-property onboarding. They do not close the operational or persistence gap. Every mutation is local React state, resets on reload, and is not a real tenant/property record.

### Updated release decision

The 130-decision catalogue is the long-term product scope, not a prerequisite to finish every future enterprise and guest-experience screen before the first backend work. The frontend-before-backend gate should apply to the approved Pilot MVP (P0) and its API handoff contract. P1/P2 and explicitly deferred capabilities remain in the master roadmap and should be implemented in later vertical slices; they must not be silently deleted.

### Remaining P0 frontend work, in recommended order

| Order | Work package | Current status | Frontend exit evidence required |
|---:|---|---|---|
| 1 | Company / Head Office organization | Partial | Configurable central/property departments, optional groups/divisions, shared services, reporting relationships, company-level people directory, assignments and approvals preview |
| 2 | People, identity and access UX | Partial | Employee lifecycle; separate login identity; invitation/account states; multiple scoped role assignments; effective dates; role/action matrix; denied/expired/revoked states |
| 3 | Property setup and accommodation inventory | Partial | Editable property profile; buildings/blocks/wings/floors; accommodation units, rooms, room categories, beds and amenities; independent occupancy/housekeeping/maintenance/readiness; validation and review states |
| 4 | Reservation-to-stay journey | Partial | Availability and inventory calendar; holds; create/review/confirm; walk-in; multi-room/guest party/payer; amendments/cancellations; arrival, check-in, in-house, room move, extension and departure |
| 5 | Folio, payment and cashier journey | Partial | Charge posting and review; third-party payer; partial/split tender; physical/manual method recording; refunds/voids/adjustments preview; drawer custody, shift close, variance and reconciliation |
| 6 | Housekeeping and maintenance operations | Partial | Assignment and workload; room cleaning checklist; inspection/sign-off; release-to-sell gate; work-order lifecycle; preventive schedule; assets/parts and service history |
| 7 | Guest service operations | Partial | Guest-facing browser/QR entry; stay/property context; service catalogue; department queue; assignment, SLA/escalation, completion and complaint/service-recovery case |
| 8 | Dashboards and reporting | Partial | Company portfolio and property views; date filters; drill-through; KPI definitions; empty/loading/error/denied states; export preview |
| 9 | Cross-workspace navigation and UI completeness | Partial | Every P0 destination appears in the right workspace; active-property context is explicit; Arabic/English parity; responsive/mobile browser behavior; keyboard/accessibility pass |
| 10 | Frontend verification | Partial | Component/route tests plus browser E2E for the complete pilot path, accessibility review, and a documented screen/role/acceptance matrix |

### Backend handoff gate — what must be true before starting implementation

- P0 screen and workflow inventory reviewed and accepted.
- Each P0 journey has stable states, validation rules, field definitions, error cases and acceptance criteria.
- Each action is explicitly mock-only or disabled; no UI reports a fake reservation/payment/approval success.
- Shared API contract and domain glossary are drafted from the completed P0 UI and approved product rules.
- Role/scope matrix is documented for platform, company, property, department, employee, guest and owner contexts.
- Arabic/English, RTL/LTR, responsive and accessibility checks pass for P0.
- Browser E2E covers the pilot path: property setup → availability/reservation → arrival/check-in → stay changes → folio/payment/cashier close → check-out → housekeeping room release.
- CI passes on the exact handoff commit.

**Important:** backend work does not require implementing all 130 decision domains in the frontend first. It requires an accepted, coherent Pilot MVP frontend and contract. Long-term P1/P2 modules can proceed later, but their product scope and domain boundaries remain preserved.

### Catalogue integrity remains unresolved

- Two distinct files use decision number 0009; neither was removed or renamed.
- No decision file numbered 0115 exists.
- The product owner must decide whether 0115 was intentionally reserved, omitted, or whether a controlled renumbering proposal is needed. Do not invent its contents or silently renumber later decisions.

### Scope boundary

This re-audit remains frontend-only. It does not authorize backend implementation, database schema/migrations, production Supabase integration, real authentication, deployment, billing, payment gateway, OTA integrations, or live hotel operations.


## 13. Organization structure and shared-services frontend update

**Exact code commit:** 939cecf8116fa9150327a1f1e8388731dc39099e  
**CI:** [Run 104 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46537891848)

The new /organization-structure preview adds:
- Central department template catalogue and property-level department examples.
- Stable functional template identifiers with local display-name customization.
- Optional property departments, without assuming every accommodation type needs the same functions.
- Department delivery models: central, shared team, local, or external provider.
- Department manager and separate administrative / functional reporting fields.
- Shared-service catalogue with service owner and explicit eligible property list.
- Service hours and SLA deliberately remain Not configured; no targets, thresholds or cost-allocation formulas were invented.
- Deactivation preserves the sample record rather than deleting it.

This is a preview only. It does not create employee memberships, grant permissions, process shared-service requests, enforce approvals, or persist an audit history.

The next P0 work package is People, Identity and Access UX, followed by deeper property structure/inventory and the reservation-to-stay journey. The remaining P0 list and backend handoff gate in section 12 remain authoritative.


## 14. People, identity and access frontend update

**Exact code commit:** 1d42e09505048081db0a130e84aa7a2ce2f3af4b  
**CI:** [Run 107 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46538800661)

The new /people-access preview adds:
- Employee directory with employment status kept separate from login-account status.
- Employee creation that does not create an account or permission assignment.
- Optional login-account linking and a simulated invitation state; no email or message is sent.
- Multiple role assignments per account, each with its own scope reference and effective dates.
- Role template and module-visibility matrix for the existing preview roles.
- Account suspension/revocation and assignment revocation simulations that retain employee/history records.
- Warnings that reporting lines, job titles and department membership do not grant permissions.

Remaining identity work includes approved account invitation/activation/recovery policy, MFA and session UX, complete employment history and transfer/offboarding review, role conflict/separation-of-duties policy, sensitive HR field access, and end-to-end authorization evidence. No actual authentication or access grant is implemented.

The next P0 frontend package is deeper property setup and physical accommodation inventory. The reservation-to-stay, folio/cashier, housekeeping/maintenance and guest-service journeys remain P0 gaps after that.


## 15. Property setup and accommodation structure frontend update

**Exact code commit:** f42a524f1ea16c03224ecbce471d0ce8bcdb8aa6  
**CI:** [Run 109 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46539563438)

The new /accommodation-setup page, linked from Property Settings and Room Inventory, adds:
- Editable local preview of property profile, address, timezone, currency and operating times.
- Multiple buildings with configurable floors, blocks and wings.
- Accommodation category catalogue distinct from individual physical units.
- Room, serviced-apartment, chalet, villa, guesthouse-room, bed and other unit kinds.
- Physical unit records with unique sample codes, location, capacity, bed count/configuration, amenities and accessibility features.
- Separate occupancy, housekeeping, maintenance and inventory states; changing one does not silently mutate another.
- Validation for duplicate codes, capacity, floor/category data and bed configuration.

This closes the screen-presence gap for the basic property setup structure, but it is still local sample state. Physical inventory verification (0117), condition assessment and defect workflow (0118), canonical asset classification (0116), history, approval and server-side sellable-inventory enforcement remain open.

Next P0 work package: complete reservation-to-stay and front-desk journey. The existing reservation/front-desk screens are sample previews and still need a coherent lifecycle from availability and holds through confirmation, arrival, check-in, room moves, extensions and check-out.


## 16. Reservation-to-stay frontend update

**Exact code commit:** 8ff91f8ef3df2f096e7c35de7f0f22677146562b  
**CI:** [Run 116 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46542147158)

The new /stay-operations workspace is linked from the existing booking and front-desk screens. It adds:
- Availability search by accommodation category and date range, with sample inventory readiness checks.
- Individual and multi-unit bookings, guest count, booking source including walk-in, and separate guest / third-party payer.
- Temporary holds, confirmation, manual expiry, amendments with reason, cancellation with reason and no-show only on/after arrival.
- Identity-review flag and readiness gate before check-in.
- In-house stay, room move with reason, extension with reason, and checkout.
- Separate reservation status, payment state and folio balance.
- Event history for status and stay changes.

This remains a local simulation. Hold expiry is manual because no approved hold-duration policy or server scheduler exists. Availability is not concurrency-safe and is not a replacement for database exclusion/locking. Room types still use the current sample hotel inventory; the complete property-type inventory integration and rate calendar remain open.

## 17. Folio, payment and cashier frontend update

**Folio code commit:** 2406347e4cb732556ed7f7fda0b2a85824ae80da  
**Cashier code commit:** 8ff91f8ef3df2f096e7c35de7f0f22677146562b  
**CI:** [Run 116 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46542147158)

The folio preview now supports multiple reservation-linked folios, manual room/F&B/service/fee/tax/discount lines, partial and split tender, separate third-party payer, transfer/wallet pending verification, local verification simulation, and reasoned void/refund states that preserve the payment row. Pending transfers do not reduce collected balance. Taxes and fees are manual values; no rate or tax percentage is invented. Zero balance does not auto-close a folio. No remote payment gateway is enabled.

Cashier shift preview now supports opening float, cash-only receipts aggregated from sample folios, multiple safe deposits, reasoned cash payouts, cash refunds, expected drawer calculation, physical count, variance explanation and handover notes. Card, bank transfer and wallet are excluded from physical drawer cash. No physical drawer, cashier custody, bank reconciliation or immutable ledger is connected.

### Remaining P0 after these updates

- Complete property physical verification and room condition/defect workflows.
- Complete reservation availability calendar, rate policy and full guest/party/room allocation rules.
- Housekeeping assignment, cleaning, inspection and room-release workflow.
- Maintenance work orders, preventive maintenance, assets/parts and closure.
- Guest QR/browser service portal, department queues, SLA/escalation and complaint recovery.
- Company/property dashboards and drill-through reporting.
- Cross-workspace Arabic/English parity, responsive/accessibility and browser E2E for the complete pilot journey.


## 18. Housekeeping assignment, inspection and defect workflow update

**Exact code commit:** 2859dbfbd8bcf8df1ed354d590bff5780a99b9cd, route typing fix: b2b910445bd74c06911b2f277cb3ef638809a0ad  
**CI:** [Run 118 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46542938195)

The /housekeeping-operations preview adds a task board for departure clean, stayover, arrival preparation, deep clean, inspection and public-area tasks; assignment and reassignment; priority, status filters and workload counts; required checklist completion; separate cleaning completion and supervisor inspection; pass or re-clean outcome; defer and DND/service-refused outcomes with reasons; defect reports linked to the originating task; event history and a room-readiness warning.

Limitations: local state only; no worker scheduling/attendance, mobile task delivery, photo evidence, persistence, room-state synchronization, maintenance work-order handoff, or actual room-release enforcement. Passing housekeeping inspection is not sufficient by itself to sell a room.

## 19. Asset register, maintenance requests and preventive maintenance update

**Exact code commit:** 5eafeece5c767dbeaebdba1d392a7ed32a6d18dd  
**CI:** [Run 119 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46550994582)

The /maintenance preview now adds an asset register with category, location, serial/warranty details, custodian and sample history; maintenance request creation; work-order triage, approval, assignment, start, waiting-for-parts, review and closure transitions; technician assignment, diagnosis, performed-work notes and event history; parts-cost, labor-time and downtime fields; and preventive maintenance plans linked to assets with configurable sample intervals, due dates and checklists.

Limitations: no QR scanning, asset transfer, supplier/warranty document repository, contractor portal, actual parts usage or stock reservation, labor costing rules, recurring scheduler, notifications, safety-system control, accounting, or central portfolio reporting. Sample plans do not generate scheduled work orders. This does not yet implement every requirement in Decision 0015.

## 20. Updated frontend inventory and CI evidence

At the audit refresh: 370 Git tree entries; 176 frontend source files under apps/web/src; 23 file-based routes; 18 unit-test files; 85 unit tests passed. CI run 119 passed lint, TypeScript typecheck, unit tests and production build on exact code commit 5eafeece5c767dbeaebdba1d392a7ed32a6d18dd.

## 21. Revised P0 frontend gap list before backend handoff

1. **Physical room inventory verification and condition:** decisions 0116–0118 require canonical physical-item taxonomy, room-by-room verification, condition/defect grading, evidence handling, review/history and controlled room-availability consequences. Current accommodation setup has unit records and basic validation; housekeeping can report sample defects, but this is not full inventory verification or condition assessment.
2. **Reservation inventory and pricing rules:** availability is a sample date-range search, not a complete calendar. Rate plans, restrictions, taxes/fees policy linkage, occupancy-based pricing, minimum/maximum stay, stop-sell/close-to-arrival, overbooking policy, group allocations, guest party/profile linking and concurrency-safe allocation still need UI and acceptance rules. Do not invent prices.
3. **Housekeeping integration:** tasks and inspections exist, but task creation from departure/arrival/stay events, DND scheduling, supervisor rounds, linen/amenity consumption, maintenance handoff and a shared room-readiness state across reservations/rooms/housekeeping/maintenance remain incomplete.
4. **Maintenance completion:** asset transfers, document/warranty links, preventive-plan scheduling and generated jobs, inspections, contractor workflow, parts/labor evidence, cost approvals and central portfolio reporting remain incomplete.
5. **Guest digital portal and service operations:** current guest services is a limited sample screen. Browser/QR guest entry, verified stay context, service catalogue, guest requests, department queues, SLA timers, escalation, assignment, completion evidence, complaint/service-recovery and guest communication remain required.
6. **Dashboards and reporting:** current reporting is sample-level. Define KPI formulas, date/property filters, role-scoped portfolio/property views, drill-through to source records, export previews and consistent loading/empty/error/denied states.
7. **Company and property context:** lifecycle and portfolio previews exist, but selected active-property context must propagate consistently across property-scoped routes and cross-property reporting.
8. **Cross-workspace parity:** audit all roles across platform, company, property, employee, guest and owner workspaces for module visibility, destinations, role-scope mismatches and Arabic/English RTL/LTR completeness.
9. **Responsive/accessibility and E2E:** no evidence yet of full browser E2E for the pilot journey, keyboard-only review, accessible names/focus/contrast audit, mobile-width task completion or visual regression coverage.
10. **Decision catalogue integrity:** 130 decision files exist, but number 0009 is duplicated and 0115 is missing. Do not invent 0115 or silently renumber.

## 22. Backend handoff recommendation

Do not start the full backend merely because CI is green. The frontend is a broad preview foundation, not a finished Pilot MVP. It is also not necessary to finish all 130 product decision domains before any backend work. The correct handoff is a bounded Pilot MVP vertical slice. Before that handoff, finish and approve: physical inventory verification and room condition/defect workflow; rate/availability policy UX and guest/party allocation rules without invented rates; one connected reservation/front desk/room/housekeeping/maintenance journey; folio and cashier end-to-end acceptance including split tenders, third-party payer, transfer verification, reversals, drawer variance and handover; guest request and department queue/service-recovery journey; company/property dashboards and active-property context; pilot role/scope matrix, field definitions, state machines, validation and failure cases; decision-numbering resolution; browser E2E, accessibility and responsive checks; and a versioned API/domain contract derived from the approved journeys.

Once those bounded conditions pass and the user explicitly approves the transition, backend implementation can begin for the Pilot MVP while P1/P2 domains continue on the roadmap. Backend work remains unauthorized until that approval.

## 23. Current overall verdict

- Platform/company/property setup and access: preview represented, not operational.
- Reservation, folio and cashier: substantial preview coverage; policy, integration and browser E2E remain open.
- Housekeeping: workflow preview represented; not synchronized or persisted.
- Maintenance/assets: workflow preview represented; not synchronized or persisted.
- Guest services, analytics/reporting, physical room verification, rate policy and cross-workspace verification: not yet sufficient for backend handoff.
- Production backend, database, Supabase integration, authentication, deployment and live hotel operations: not started and not authorized.


## 24. Physical room inventory verification and condition workflow update

**Implementation commit:** `3583a5c6b8be6cf61f2ea80f3349fc1bce05fd41`  
**CI:** [Run 120 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46552228788) — lint, TypeScript typecheck, 19 test files / 91 tests, and production build passed.

The /rooms preview now includes a physical inventory and condition-assessment workflow aligned with decisions 0116–0118:
- A typed sample catalogue separates durable assets, consumables, reusable linen, fixed building fixtures and room capabilities, with one authoritative owning domain per item.
- Room-by-room verification distinguishes present, absent, damaged, inaccessible, unsafe, not applicable, unable to verify and additional items.
- Condition vocabulary distinguishes serviceable, normal wear, cosmetic/functional defects, damage, hygiene concern, potential hazard, unusable and unable-to-assess.
- Expected quantities can be compared with observed quantities; discrepancy notes and severity are validated.
- Findings are referred to their owning domain and can move through a sample correction/reinspection lifecycle with append-only local event history.
- Independent approval blocks self-approval and unresolved or critical findings.
- Room verification gates distinguish missing required checks, unresolved discrepancies and critical hazards. A passed verification is explicitly not room readiness, safety certification or release-to-sell.

Limitations and deliberate boundaries:
- All records and transitions remain local in-memory preview data; there is no persistent round, canonical asset/stock/linen reference, API, server authorization or immutable server audit.
- Evidence is represented only by an optional private reference field; no upload, storage, photo capture or retention controls are implemented.
- Department referrals are references only; they do not create maintenance work orders, stock movements, linen ledger entries, facilities tickets or safety incidents.
- The sample catalogue is not a complete property-approved canonical catalogue. Template authoring/version approval, room exceptions, scheduling/triggers, additional-item classification review, transfers/replacements and property-level reports remain incomplete.
- The room verification gate does not mutate reservation availability or occupancy. Any operational hold/release remains an explicitly authorized Reservations/Front Office and Housekeeping process; occupied stays are not changed.
- The initial sample roles are illustrative and are not enforced server-side. The current UI is not sufficient evidence of final permissions, segregation of duties or technical clearance.

### Remaining P0 after physical verification update

1. Reservation inventory calendar, rate plans/restrictions, tax/fee policy linkage, guest party/profile and group allocation rules.
2. A connected reservation/front desk/room/housekeeping/maintenance operational journey with shared room-readiness and authorized room-hold/release dependencies.
3. Guest browser/QR portal, verified stay context, service catalogue, department queues, SLA/escalation, completion evidence and service recovery.
4. Company/property KPI definitions, active-property context, portfolio/property drill-through and export previews.
5. Cross-workspace role/scope parity, Arabic/English RTL/LTR completeness, mobile-width task completion and keyboard/accessibility verification.
6. Browser E2E for the complete pilot journey and a versioned API/domain handoff contract.
7. Decision catalogue integrity: duplicate 0009 and missing 0115 remain unresolved.

The backend handoff remains blocked until the bounded Pilot MVP frontend and acceptance contract are reviewed and explicitly approved by the product owner. This update does not authorize backend, database, production integration or deployment.


## 14. Verified branch delta — 2026-12-01

This addendum supersedes the older route/module observations above where explicitly noted. It was checked against branch `feat/mvp-foundation` at commit `c904bb112c00807a19e3f35c2a8e7b8421f9b782`, not the earlier audited commit.

### 14.1 Newly verified frontend coverage

- **Physical room inventory & condition verification (decisions 0116–0118):** a dedicated room-by-room verification preview exists with a canonical catalogue reference and domain ownership, expected-versus-observed outcomes, condition grades, quantity variance, discrepancy severity/notes, departmental referral, re-verification, independent approval, and local event history. Evidence is reference-only: photo upload/storage and authoritative linked work orders/stock/linen movements are not implemented. This does not certify safety or release rooms for sale.
- **Revenue & rate management (decision 0024):** a new `/revenue-management` route and role-aware navigation entry now provide local rate-plan authoring, accommodation category, effective dates, integer-piaster price entry, minimum/maximum stay, close-to-arrival/departure, stop-sell, refundable flag, cancellation deadline, deposit amount, independent approval and publication-preview states, and a stay-restriction simulator. No prices, taxes, fees, deposits, or cancellation policies are pre-approved or assumed. This remains a local UI preview, not a live rate service.
- **Route registration:** TanStack route type declarations include `/revenue-management`; the route is present in desktop navigation, global module catalogue, and mobile navigation via the shared module registry.

### 14.2 Current quality evidence

GitHub Actions workflow run [46553661095](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46553661095) completed successfully for the exact audited commit above:
- Lint: passed (existing warnings only).
- TypeScript typecheck: passed.
- Unit tests: 20 test files, 96 tests passed.
- Production build: passed.

### 14.3 Remaining rate-management gaps before API contract freeze

The new screen is not full decision-0024 coverage. Still required in the frontend before the corresponding backend contract is frozen:
- Date-by-date and seasonal rate calendar with weekday/special-date/holiday overrides.
- Occupancy-based rates, extra-person/extra-bed supplements, child pricing, and package entitlements.
- Versioned tax, service-charge, and fee policy display with explicit jurisdiction approval.
- Promotions, eligibility, usage limits, combinability, discount reason codes and approval thresholds.
- Corporate/agency account contracts, negotiated rates, blackout dates, allotments and billing terms.
- Distribution-channel configuration and commission/fee schedules; OTA/channel manager integration remains deferred.
- ADR, RevPAR, pickup, pace, forecast, budget comparison and their governed KPI definitions.
- Full rate-plan change comparison, scheduled activation, rollback, approval matrix, and audit diff.
- Guest-facing quote/booking review showing the accepted price/conditions snapshot and how it flows into the folio.

### 14.4 Backend handoff remains blocked

This commit improves frontend coverage but does not satisfy the master frontend gate. The platform still has no backend/API/database/migration source paths, no authenticated server authorization, and no persistent business transactions. The overall verdict remains `FRONTEND_FOUNDATION_PARTIAL — MASTER COVERAGE GAPS OPEN`.

The next MVP frontend slices should connect:
1. Reservation and rate rules into one quote/availability/booking-review journey (including taxes/fees as configurable policies, without inventing values).
2. Housekeeping, physical inventory findings, maintenance defects and room readiness into one controlled operational journey.
3. Guest portal request creation through departmental queues, SLA, escalation, completion evidence and guest communication.
4. Folio/cashier acceptance across partial/split tenders, third-party payer, transfer verification, reversals, drawer variance and handover.
5. Active-property context and role-scope behavior across every workspace, then browser E2E, responsive and accessibility verification.

Do not start backend implementation until these pilot journeys, state machines, validations, error cases, role/scope matrix, and API contracts are reviewed and explicitly approved. Production migration, production database integration, deployment and live hotel operations remain separate approvals.


## 15. Guest services, portal and complaint workflow update — 2026-12-01

**Implementation commit:** `6f5303ae6bcdaf26e14777d95b08c241904a9140`  
**CI:** [Run 46556587874 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46556587874) — Lint, TypeScript, 22 test files / 105 tests, and production build passed.

### 15.1 Guest Portal & Digital Concierge preview

The existing `/guest-services` route now includes a guest-facing portal preview and staff request inbox:
- Property-configurable catalogue preview with department ownership and explicit complimentary, request-only, and subject-to-confirmation labels.
- Sample stay context and request submission, request reference, status and guest-visible update history.
- Guest cancellation only while the sample request remains in submitted/acknowledged states.
- Staff queue with search, status filters, department ownership, assignee changes, request lifecycle transitions, and append-only local event history.
- Separate guest-visible updates and internal notes.
- Completion evidence is required before completion; a reason is required before decline or a waiting-for-guest transition.
- Manual supervisor escalation is available for an overdue request only when a response target has been explicitly configured.

### 15.2 Guest Complaint & Service Recovery preview

A dedicated complaints tab is now included in the same route:
- Complaint intake with summary, description, category and severity.
- Lifecycle preview covering received, triaged, assigned, investigating, awaiting information, action in progress, pending guest response, operationally resolved, closed and reopened.
- Case owner and severity updates, restricted internal event history, guest-visible status events and manual high/critical escalation.
- Resolution evidence and separate final closure reason.
- Guest acknowledgement remains distinct from operational resolution and case closure.
- Non-financial service-recovery proposals require independent approval; financial compensation, refunds, discounts and folio adjustments remain outside this screen and must use Finance/approved workflows.
- No fixed SLA targets are assumed. Target configuration, business-hours calendars and versioning remain open policy work.

### 15.3 Explicit limitations

These are local UI previews with in-memory state and illustrative sample identities only. They do not verify a real booking, authenticate a guest, persist requests/cases, send messages or notifications, create authoritative Housekeeping/Maintenance/F&B/Finance records, enforce server authorization, store evidence, or synchronize CRM interaction history. The guest portal must not be used with real personal or reservation data. The local demo is not an operational guest portal.

### 15.4 Updated frontend inventory

Verified at the implementation commit:
- Git tree entries: 412
- Frontend TS/TSX/CSS source files: 187
- File-based routes: 24
- Frontend unit-test files: 22
- Automated unit tests: 105 passed
- Decision catalogue: 130 files

### 15.5 Remaining Pilot MVP P0 gaps

1. Reservation availability and pricing need a coherent date/season calendar, occupancy and child pricing, rate/package entitlements, approved tax/fee policy references, and a guest/party/payer-aware booking review that snapshots accepted terms into the reservation and folio. Existing rates and restrictions are sample data, not approved commercial values.
2. Housekeeping, physical inventory findings, maintenance defects and room readiness are still separate previews. Implement one controlled end-to-end journey for room hold/release, including authority, audit, occupied-stay protection and reinspection.
3. Folio/cashier acceptance needs one connected journey for partial and split tender, third-party payer, transfer verification, reversals, drawer variance and shift handover.
4. Active-property context and role/scope parity must be verified across all workspaces, including portfolio/property drill-through.
5. Guest communications remain preview-only: verified booking context, conversation ownership, channel/delivery states, secure attachments and actual integration are not implemented. No external provider is assumed.
6. Complaint/request SLA policies, service catalogue publication, business-hours calendars, retention, evidence storage and authoritative operational handoffs remain unconfigured.
7. Browser E2E, keyboard/accessibility, responsive task completion and visual regression evidence are still required.
8. Decision catalogue integrity remains unresolved: duplicate decision 0009 and missing 0115. Do not renumber or invent the missing decision without product-owner approval.

Backend handoff remains blocked until these bounded Pilot MVP journeys, state machines, role/scope matrix, validations, failure cases and versioned API/domain contracts are reviewed and explicitly approved. No backend, production database, Supabase production integration, production deployment or live hotel operations are authorized by this frontend work.


## 16. Reservation payer and revenue calendar update — 2026-12-01

**Implementation commit:** `48582ac7d1bbd91f156e3ab1fb6d0e414109536a`  
**CI:** [Run 46557507171 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46557507171) — Lint, TypeScript, 22 test files / 108 tests, and production build passed.

### 16.1 Reservation payer context

The booking review now distinguishes the primary staying guest from the person or company responsible for payment:
- The primary guest may remain the payer, or the user may identify a third-party individual/company payer.
- Third-party payer name and contact are required before the local booking-draft review can be prepared.
- The UI explicitly states that the initial release collects payment at reception using approved in-person methods; no remote online payment is offered.
- This is only a local booking review. No payer record is persisted, no payment is collected, and no reservation is confirmed.

### 16.2 Rate calendar and occupancy pricing

The Revenue & Rate Management screen now has a draft-only editor for:
- Effective-dated seasonal, special-date/holiday, and weekday rate rules.
- Weekday selection and rule validity bounded by the parent rate plan's effective dates.
- Occupancy-specific nightly rates.
- Extra-person and extra-bed supplements.
- Child pricing policy: unconfigured, same as adult, complimentary, or custom.
- Validation of date ranges, weekday selection, positive integer minor-unit rates and custom child pricing.
- Existing rate-plan history records local rule changes.

No prices are prefilled. Overlapping calendar rules are flagged for human review; no automatic precedence is assumed. Tax/service-charge/fee treatment remains unconfigured and must reference separately approved policy. Corporate contracts, promotions, channel fees, packages/entitlements, revenue KPI definitions, forecasts, scheduled activation, rollback and version diff remain open.

### 16.3 Updated frontend inventory

Verified at the implementation commit:
- Git tree entries: 413
- Frontend TS/TSX/CSS source files: 188
- File-based routes: 24
- Frontend unit-test files: 22
- Automated unit tests: 108 passed
- Decision catalogue: 130 files

### 16.4 Remaining Pilot MVP frontend gate

1. Finish a connected reservation quote/availability/booking-review flow with effective rate selection, occupancy/child pricing, approved tax/fee references, party/occupant records, third-party payer and a frozen accepted-terms snapshot. Current rate/calendar and availability data remain local previews.
2. Connect room condition/physical inventory, housekeeping inspections, maintenance defects, and controlled room hold/release without affecting occupied or confirmed stays.
3. Validate cashier/folio acceptance end to end, including split tender, transfer verification, third-party payer allocation, reversals/refunds, drawer variance and handover. Current screens cover many individual steps but are not yet one browser-tested journey.
4. Propagate and verify active property context across every workspace and cross-property dashboard; verify role-scope and sensitive-data visibility.
5. Complete guest portal identity verification, guest-safe messaging/conversation lifecycle, service catalogue governance, actual department handoffs, and complaint/request evidence/retention rules.
6. Define and approve response-time/SLA targets and business-hours calendars; none are assumed in this UI.
7. Add browser E2E, keyboard/accessibility, responsive task completion and visual regression evidence for the pilot journeys.
8. Resolve duplicate decision 0009 and missing 0115 with product-owner approval.

Frontend coverage remains partial, and backend handoff remains blocked until the above pilot journeys, states, validation/failure cases, roles/scopes and versioned API/domain contracts are reviewed and explicitly approved. No backend, production database, production integration, deployment or live operations are authorized by this work.


## 17. Room-release gate and active-property scoping — 2026-12-01

**Implementation commit:** `41553b4d3253dfebb4d91043b5f1e51ee4d76c9f`  
**CI:** [Run 46558269916 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46558269916) — Lint, TypeScript, 23 test files / 111 tests, and production build passed.

### 17.1 Room-release readiness preview

The room register now includes a consolidated readiness gate that evaluates independent dimensions:
- Room occupancy (occupied and blocked rooms cannot be released).
- Housekeeping cleanliness and a passed supervisor inspection.
- Maintenance clearance.
- Approved physical-inventory verification.
- Unresolved and critical inventory findings.
- Active Do Not Disturb state.

The gate explains each blocker and never releases or sells a room. Current sample inventory round is still in progress, so the preview correctly blocks rooms that have not met all conditions. This is not yet a shared persisted room-state service and does not enforce the gate at reservation confirmation.

### 17.2 Active-property scoping progress

Guest service requests, complaint cases and revenue-rate drafts now initialize/reset against the selected active property context. This removes the fixed sample-property assumption in those screens. Other modules still need the same audit and propagation; portfolio views and every route are not yet proven to use the selected property consistently.

### 17.3 Updated frontend inventory

Verified at the implementation commit:
- Git tree entries: 415
- Frontend TS/TSX/CSS source files: 190
- File-based routes: 24
- Frontend unit-test files: 23
- Automated unit tests: 111 passed
- Decision catalogue: 130 files

### 17.4 Remaining work before frontend MVP freeze

1. Reservation quote/availability/booking review still uses illustrative availability and nightly prices. Complete effective-rate selection across date/season/weekday/occupancy/child policies, approved tax/fee references, named occupants, third-party payer, and accepted-price/terms snapshot.
2. The room release gate is currently a read-only aggregation of sample records. It still needs a single authoritative state contract connecting reservation holds, housekeeping task generation and inspection, inventory discrepancies, maintenance work orders, room release authorization, and occupied-stay protection.
3. Folio/cashier screens cover split/partial tenders, third-party payers, transfer verification, reversals/refunds, cash drawer variance and handover as separate previews. A complete browser-tested operational journey and state/permission failure cases remain open.
4. Guest portal and complaints are local previews; real verified-stay access, guest-safe messaging, attachments/evidence, service-catalogue publication, departmental handoffs, persistence and privacy controls are not implemented.
5. Active-property context still needs a platform-wide route-by-route audit, including company/portfolio reporting, all staff workspaces and sensitive case scopes.
6. Approved SLA targets, business-hours calendars, tax/fee policy versions and financial remedy approval thresholds remain product-owner decisions; no fixed values are assumed.
7. Browser E2E, responsive completion, keyboard/accessibility and visual-regression checks remain open.
8. Duplicate decision 0009 and missing 0115 remain unresolved.

The frontend MVP is still not declared complete. Backend handoff remains blocked pending product review and explicit approval of the connected pilot journeys, domain state machines, authorization matrix, validation/error cases and versioned API contracts. No backend, production database integration, production deployment or live hotel operation is authorized.


## 18. Finance property scoping — 2026-12-01

**Implementation commit:** `3ddb2795ab0389534317888c100e08498405ace0`  
**CI:** [Run 46558880640 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46558880640) — Lint, TypeScript, 23 test files / 112 tests, and production build passed.

Guest folio records now carry a property identifier. The folio/cashiering and cashier-shift previews filter their sample data by the active property, and a property with no sample folios receives an explicit empty state instead of seeing another property's records. The fixture test confirms cross-property folio isolation.

This is still client-side sample scoping, not server authorization or data isolation. Reservation inventory, front desk, room register, housekeeping, maintenance, dashboards and other domains still require the same route-by-route active-property audit and backend enforcement.

### Current verified inventory

- Git tree entries: 415
- Frontend TS/TSX/CSS source files: 190
- File-based routes: 24
- Frontend unit-test files: 23
- Automated unit tests: 112 passed
- Decision catalogue: 130 files

The frontend MVP remains partial. Continue with a cross-workspace property/scope audit and a connected browser acceptance journey before proposing backend handoff. No production backend or live operations are authorized.


## 19. Guest complaint end-to-end preview — 2026-12-01

**Implementation commit:** `f4e7304e17cd683bfd4080d856bb1692e4bc0a84`  
**CI:** [Run 46559414022 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46559414022) — Lint, TypeScript, 23 test files / 112 tests, and production build passed.

The guest portal preview now includes a simulated stay-verification gate, service requests and complaint submission. Guest-submitted complaints are shared with the staff complaint register in the same local preview state, so the user can inspect the complete UI journey:
1. Guest opens a sample stay through an explicitly simulated verification step.
2. Guest submits a service request or complaint.
3. Staff sees the same request/case in the property queue.
4. Staff triages, assigns, investigates, proposes non-financial recovery and records resolution.
5. Guest sees only guest-visible updates and may acknowledge the resolution.
6. Staff retains internal notes and separate closure controls.

The simulated verification button is not authentication. The shared state is in-memory only; refresh loses it. No actual guest booking data, communications, notifications, file evidence, service execution, SLA or financial compensation is involved.

### Frontend gate remains open

The remaining high-priority work is still:
- One complete reservation availability/quote/booking journey using approved rate, occupancy, child, tax/fee and guest-party policies.
- Shared room state across booking, housekeeping, physical inventory, maintenance and authorized room hold/release.
- One browser-tested folio/cashier workflow, not just separate previews.
- Platform-wide active-property context and role/scope audit.
- Real guest verification and communication integration contracts.
- Responsive, accessibility and browser E2E evidence.
- Product-owner resolution of duplicate decision 0009 and missing 0115.

No backend or production work is authorized until explicit approval.


## 20. Company finance workspace access — 2026-12-01

**Implementation commit:** `0ae02bf8587eec0c079c6d0084acdcea4840178f`  
**CI:** [Run 46559620113 — successful](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46559620113).

The cashier-shift preview now permits both property and company workspaces for users who already pass the folio module access check. Company finance users can review the currently selected property's shift without mixing sample payments across properties. Other workspace types remain blocked from cashier operations.

This is a client-side workspace/access preview only. The backend must enforce the company/property scope, assigned-property permissions, cashier separation of duties and audit trail.


## 21. Design-system readability pass — 2026-12-01

**Implementation branch:** `feat/mvp-foundation`

- Replaced the Arabic body font with Alexandria and retained Inter for Latin text.
- Increased light-mode foreground and muted-text contrast; strengthened borders and input boundaries.
- Neutralized excess yellow warmth in ivory surfaces and reduced bronze accent chroma while preserving the established visual identity.
- The change is token-based and applies across the shared application shell and component library rather than isolated screens.

This is a first design-system pass. Visual review on actual desktop/mobile displays, contrast measurement for all semantic/status combinations, and visual regression remain open.

## 22. Published rate-plan to reservation quote connection — 2026-12-01

**Implementation commit:** `289660701d8bdb10c73a8ea51dc73b4ca6bc6fbe` plus follow-up validation fixes through `fb0d84852befa68b7ca3cdb6862382b7dac3ea1c`.

The revenue-management editor and reservation booking preview now share an application-level in-memory rate-plan store. The reservation quote no longer reads a separate hard-coded nightly-rate table. It requires exactly one published rate plan for the active property, accommodation category and requested effective stay dates.

The local quote resolver:
- Applies effective-date coverage using occupied nights (checkout remains exclusive).
- Evaluates stop-sell, close-to-arrival/departure and minimum/maximum stay restrictions.
- Resolves one applicable calendar rule per night and refuses ambiguous overlaps rather than guessing precedence.
- Applies configured occupancy prices or explicit extra-person and child policies.
- Refuses a booking-draft review when no published plan or valid price exists.
- Restricts rate publication to authorized revenue/finance/company roles and preserves independent approval.

Taxes, service charges, fees, discounts, promotions, package inclusions, channel commissions, and final guest-facing legal terms are not inferred. The displayed amount is a local preview subtotal only, not a final quote. Rate plans and quote state remain in-memory and disappear on refresh; no persistence, server-side availability lock or transactional booking exists.

## 23. Active property context and sample-data isolation — 2026-12-01

**Implementation commit:** `ae364f17bc89e6bc2157339e7a6a427f6a4890c2`  
**Vercel staging verification:** [Staging preview](https://hotel-saas-l2f5iqlem-alaa-azizys-projects.vercel.app) — READY.

- The property portfolio is now the source for the sample property selector, with three differently configured sample properties and a shared canonical pilot property ID (`demo-pilot-property`; display code `PILOT-01`).
- Selecting a portfolio record updates the active property context used by the application shell. Creating a property adds it to the local selector state.
- The pilot fixture dataset is not cloned into other property contexts. Dashboard, rooms/inventory, booking, front desk, housekeeping (both current and legacy route), maintenance, stay operations, reports, guest services/complaints, property setup and accommodation setup now distinguish the pilot sample from properties with no configured operational fixtures.
- Folio/cashier property filtering remains in place.
- Organization-department fixtures were aligned to the canonical pilot property ID after tests exposed stale `PILOT-01` property references.

Property creation, selector state and operational records remain local preview state. The sample property list is not an authenticated tenant directory, and client-side scoping is not a security boundary. Server-side authorization, database row isolation, and persisted per-property setup remain backend requirements.

## 24. Latest quality and inventory evidence

Verified on commit `ae364f17bc89e6bc2157339e7a6a427f6a4890c2` using the Vercel staging build command `bun run check`:
- Lint: 0 errors, 10 existing warnings.
- TypeScript typecheck: passed.
- Unit tests: 23 test files, 119 tests passed.
- Production build: passed.
- Main application and representative routes (`/`, `/property-portfolio`, `/rooms`, `/reservations`, `/revenue-management`, `/guest-services`, `/reports`) returned server-rendered HTML without application error signatures.

Current repository inventory at the audited commit:
- Git tree entries: 416
- Frontend TS/TSX/CSS source files: 191
- File-based routes: 24
- Frontend unit-test files: 23
- Automated unit tests: 119 passed
- Decision catalogue: 130 files

## 25. Remaining frontend MVP closure gates

The recent work closes several important integration gaps, but does not make the full frontend complete. Remaining gates are:

1. A single end-to-end browser-tested operational journey from rate/availability/booking through confirmation, check-in, occupied stay, folio, cashier close and room release. Current screens still hold separate local preview state.
2. One authoritative room state model across reservations, housekeeping, physical inventory, maintenance and room-release approvals, including holds, out-of-order/out-of-service and occupied-stay protection.
3. Complete revenue policy UX: seasonal/weekday/holiday calendar editing and conflict review, occupancy and child rules, tax/fee versions, promotions, corporate/agency contracts, allotments, channel settings, KPI definitions and accepted-price snapshots.
4. Complete folio/cashier journey integration: split/partial payments, third-party payer, transfer verification, refunds/reversals, cash drawer variance and handover linked to a single reservation/folio state.
5. Guest portal verified-stay contract, guest-safe communications, attachments/evidence, published service catalogue, SLA/business-hours decisions, departmental handoffs and service recovery.
6. Company/portfolio dashboard definitions, date/property filters, drill-through, export and route-by-route active-property and role-scope verification.
7. Mobile-width task completion, keyboard-only operation, accessible names/focus/contrast checks, and browser E2E/visual-regression coverage.
8. Product-owner resolution of duplicate decision 0009 and missing decision 0115. Do not silently renumber or invent the missing decision.

The frontend remains `FRONTEND_FOUNDATION_PARTIAL — PILOT INTEGRATION GATES OPEN`. Backend work, production database integration, production deployment and live hotel operations remain unstarted and unauthorized until the connected pilot journeys, API/domain contracts and role/scope matrix are reviewed and explicitly approved.


## 26. Folio-to-cashier connected preview — 2026-12-01

**Implementation commit:** `5daffed3c6bfd8959a65b8977b72c83eb84beacf`, with lint/effect cleanup at `162067d73d1d6cc181ff2cddb1027f11b08ff7da`.

A shared in-memory `FolioPreviewProvider` now holds property-scoped folios across the folio and cashier-shift routes. The cashier shift derives its property payment list from the same folio state, rather than reloading the original static fixture:
- A cash receipt added to a folio is reflected in cashier cash receipts.
- A cash refund is reflected as a drawer reduction.
- Pending bank/wallet transfers remain excluded until verified; non-cash tenders remain outside physical drawer cash.
- Switching active property filters folios/payments and resets the local cashier-shift preview so a shift state is not carried between properties.
- An integration fixture test confirms that a newly added cash payment contributes to the expected drawer cash and that another property's payments are excluded.

This is still local in-memory preview state. It is not persisted, authenticated or server-authorized. Cashier shift attribution by shift ID/business date, terminal reconciliation, safe custody, immutable financial journal, and transactional reversal/refund controls remain backend/domain-contract requirements.

## 27. Latest verification after connected finance workflow

**Verified implementation commit:** `162067d73d1d6cc181ff2cddb1027f11b08ff7da`  
**Staging deployment:** [Open verified frontend preview](https://hotel-saas-iys0m7loo-alaa-azizys-projects.vercel.app) — READY.

The staging build ran `bun run check`:
- Lint: 0 errors, 8 warnings.
- TypeScript typecheck: passed.
- Unit tests: 23 test files, 120 tests passed.
- Production build: passed.
- Server-rendered route checks passed for: home, property portfolio, reservations, revenue management, folios, cashier shift, rooms, housekeeping operations, maintenance, guest services and reports. No application-error signatures were returned.

Latest inventory at the verified code commit:
- Git tree entries: 417
- Frontend TS/TSX/CSS source files: 192
- File-based routes: 24
- Frontend unit-test files: 23
- Automated unit tests: 120 passed
- Decision catalogue: 130 files

## 28. Current frontend verdict

The frontend now has connected local preview flows for rate-plan-to-booking pricing, active property context and sample-data scoping, and folio-to-cashier receipt totals. The Arabic typeface/light-mode contrast pass is also in place.

It is still not a complete production frontend or an approved backend handoff. The remaining pilot gates listed in section 25 remain open, especially the authoritative shared room-readiness state, full browser E2E from booking through check-in/stay/checkout/folio/cashier, guest verification/communications, role/property authorization review, responsive/accessibility verification, and product-owner decisions on the decision-catalogue numbering exception.

No backend, production database, production migration, or live hotel operation has been started or authorized.


## 29. Shared room-readiness gate across operational workspaces — 2026-12-01

**Implementation commits:** `222613163fec2d8180556f1726c80b19e77c573f`, `9912a3fa339273d51834a776c411638d4d3fd86f`, `3d77612348a53b15e0ced3e0fbcdcd8cfe181a13`, `895427a9758205fbae19c1ab8ba9e14682679361`, `8b7c58da96f28073bb0358294815c076f87889b1`, and `e35fb61401971745ecfd8f3743cf976b08dada95`.

A new `RoomOperationsPreviewProvider` shares the physical-inventory verification round, housekeeping tasks and maintenance work orders across the local preview. The same `evaluateSampleRoomReadiness` gate is now consumed by:
- Room inventory and its room-readiness blocker list.
- Physical inventory observations/review.
- Housekeeping task transitions and supervisor inspection.
- Maintenance work-order creation and closure.
- Reservation availability results.
- Front-desk room assignment and check-in preparation.

A room is releasable only when it is vacant, housekeeping is clean, supervisor inspection passed, maintenance is clear, physical inventory is explicitly approved, no unresolved/critical inventory findings remain, and DND is not active. A room outside the active verification round is **not** assumed approved. The sample explicitly marks only A001 as baseline-inventory-verified; 0101/0102 are in the active verification round and remain blocked until the round and all other gates pass. The sample A001 supervisor inspection is passed so the UI has one demonstrably releasable room.

The integration is local in-memory preview state, not an authoritative property record. It does not yet atomically hold rooms against concurrent bookings, change occupancy after check-in, release rooms after checkout, or persist room/inspection/work-order changes. A production backend must enforce the same gate transactionally and re-evaluate it on every room-state transition.

## 30. Final verification after shared room-readiness integration

**Verified code commit:** `e35fb61401971745ecfd8f3743cf976b08dada95`  
**Staging preview:** [Open the latest verified frontend](https://hotel-saas-dm3dcrycv-alaa-azizys-projects.vercel.app) — READY.

Vercel staging ran `bun run check` on this exact commit:
- Lint: 0 errors, 7 warnings (remaining warnings are Fast Refresh export warnings in existing provider/UI component files).
- TypeScript typecheck: passed.
- Unit tests: 23 test files, 123 tests passed.
- Production build: passed.
- Server-rendered route checks passed for home, property portfolio, rooms, reservations, front desk, housekeeping operations, maintenance, revenue management, folios and cashier shift. No application-error signatures were returned.

Repository inventory at this commit remains:
- Git tree entries: 418
- Frontend TS/TSX/CSS source files: 193
- File-based routes: 24
- Frontend unit-test files: 23
- Automated unit tests: 123 passed
- Decision catalogue: 130 files

The frontend remains `FRONTEND_FOUNDATION_PARTIAL — PILOT ACCEPTANCE GATES OPEN`. The latest changes materially connect local previews, but browser-driven E2E, responsive/accessibility validation, complete guest portal/service recovery, full reporting governance, rate-policy completeness, cashier shift attribution and the decision-catalogue exception are still open. Backend and production integrations remain unstarted and require explicit approval.


## 31. Identity, public booking and role-based access architecture — 2026-12-01

Added decision record `docs/decisions/0131-identity-authentication-and-authorization-architecture.md` as the proposed cross-cutting architecture, aligned with decisions 0005, 0045, 0053, 0079, 0080 and 0081.

The record defines:
- Public property discovery and direct booking without mandatory guest login.
- Optional guest account creation after booking, with verified and explicit reservation linking.
- Separate guest, staff/company and platform entry experiences on the same responsive web app.
- Invitation-only workforce accounts; employee records do not automatically create login accounts.
- A hybrid RBAC + scoped assignments + ABAC/policy conditions authorization model.
- Platform/company/group/property/department/self/record scopes.
- Company and property isolation, default-deny, per-request server authorization, RLS defense-in-depth and audited support access.
- Role catalogue for platform administrators, company owners, head office, regional/property/department managers, operational staff, finance, HR, employees, guests and owners/investors.
- Frontend screens and acceptance tests required before backend handoff.

This is a proposed architecture record. Authentication vendor, exact MFA/session policy, final permissions matrix, company onboarding verification, and jurisdiction-specific legal controls remain open. No live authentication or backend integration is authorized by this planning document.

**Frontend implementation status:** The current preview-role switcher and role-module map are demonstration controls only. They must not be presented as real login or server-enforced authorization. The next frontend scope is to implement the public/guest/staff entry and booking journeys, then a usable role/scope administration experience with explicit preview-only labelling. Backend authorization and tenant isolation remain required before production use.


## 32. Public entry, guest accounts and direct booking frontend — 2026-12-01

**Implementation commit:** `ebc3a0800628ee72720452e246a0213cfcbc16d2`  
**Related architecture:** Decision 0131, with 0005, 0045, 0053, 0079, 0080 and 0081.

Added:
- `/access`: audience-specific entry for guest, staff and company management. Guest flow includes sign-in, account creation and booking-reference lookup. Workforce and company access are sign-in only in this pass; staff accounts are invitation-provisioned and company administrators require company/initial-admin approval.
- `/book`: public booking wizard with stay dates, party composition, accommodation category, lead-guest contact details, and an explicit sample-only confirmation state.
- Public-page shell without the internal operations sidebar/topbar.
- IBM Plex Sans Arabic as the primary Arabic UI font, retaining Inter for Latin text.

Important boundaries:
- Public booking is currently a UI journey only; no live inventory hold, price quote, booking confirmation, payment, email/SMS delivery, account creation or account linking occurs.
- The displayed accommodation categories and dates are sample values. Rate prices are intentionally not invented or displayed as approved.
- The guest booking lookup form does not yet implement the real second-factor verification, anti-enumeration, expiry or recovery backend.
- Staff invitation acceptance, company onboarding request/review, password reset/OTP/passkey flows, MFA setup, session/device management and real sign-in remain open frontend/backend work.
- Existing `/people-access` covers employee records, separate login-account records, invitations (local preview), scoped role assignments, suspension/revocation and role templates. It does not yet provide a full action-level custom permission editor or production access-review workflow.
- Existing preview-role switching and module visibility remain demonstration UX, not actual authentication or authorization.

**Verification**
- GitHub Actions Web quality run: [46566658111](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46566658111) — lint, TypeScript, unit tests and production build all passed on code commit `ebc3a0800628ee72720452e246a0213cfcbc16d2`.
- Unit tests: 23 files, 123 tests passed.
- Vercel staging deployment: `dpl_43Q7jjVmbieSNzG71pMwadYdzST3` — READY. Routes `/access`, `/book`, `/guest-services`, `/people-access`, `/housekeeping-operations`, `/maintenance`, `/rooms`, and `/reservations` returned rendered HTML without application-error signatures.
- Current repository inventory: 421 tree entries; 195 frontend TS/TSX/CSS files; 26 route modules; 23 frontend test files; 131 decision records.

The overall status remains `FRONTEND_FOUNDATION_PARTIAL — PILOT ACCEPTANCE GATES OPEN`. Public booking/authentication and the role/scope administration UX need additional states and E2E/accessibility review before the frontend can be declared complete. No backend or production authentication integration has started.


## 33. Booking journey and access-administration frontend expansion — 2026-12-01

**Implementation commit:** `791900c70f82d1c566d6c704a8f97d94b7c8d2a3`  
**Architecture reference:** Decision 0131 and master roadmap sections 3.3, 3.5, 3.6 and 3.7.

### Public booking journey expanded

- Added multi-room allocation with an independent accommodation category and guest count per room.
- Added child-age capture per room and a capacity validation gate against the selected room category.
- Added rate-plan meal-basis choices: room only, bed & breakfast, half board and full board.
- Added cancellation/deposit preference choices: flexible, non-refundable and deposit required.
- Kept rate amounts, tax, fee, deposit amount and final cancellation deadlines hidden until a valid approved offer exists; no price is invented.
- Retained standalone service booking and provider selection across spa, dining, transfers, activities, fitness and meetings/events.

### Public-to-internal booking request connection

Added `BookingRequestPreviewProvider` as a shared in-memory frontend bridge:
- A public stay or service request submitted from `/book` appears in the internal `/reservations` workspace.
- The request carries guest contact, stay/service details, room-level party allocation, selected rate/cancellation preferences, extras and payment preference.
- Reservation staff can move the request through new, reviewing, converted or declined preview states.
- The request is not an actual reservation, does not hold inventory, does not create a folio or payment, and is not persisted after the browser session/reload. The final conversion still requires the internal reservation workflow and later backend enforcement.

### Access administration expanded

- `/people-access` now includes an action-level permission editor across modules and read/create/update/delete/approve/export/manage actions, with a scope selector for self, assigned records, department, property, group, company and platform.
- Sensitive delete/approve/manage controls remain disabled for selected operational staff role templates in the preview.
- `/access` now includes staff invitation acceptance and company onboarding request forms.
- Invitation acceptance is still a preview and does not validate token expiry, revocation, scope, single-use or identity verification.
- Company onboarding remains a request-for-review preview; it does not provision a company or grant initial administrator privileges.

### Verification

- GitHub Actions run [46571403821](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46571403821): Lint, TypeScript, unit tests and production build passed on the public-to-internal booking bridge commit.
- GitHub Actions run [46570973534](https://github.com/3laa2511/hotel-saas-platform/actions/runs/46570973534): Lint, TypeScript, unit tests and production build passed on the invitation/onboarding and permission-editor commit.
- Latest repository inventory at the implementation commit: 422 Git tree entries; 196 frontend TS/TSX/CSS files; 26 route modules; 23 frontend test files; 131 decision markdown files.

### Remaining gaps after this pass

1. Public property discovery still uses illustrative property records and is not yet backed by the same property catalogue, property selector or approved published rate plans used by the internal revenue/reservations workspaces.
2. The public multi-room flow is not yet a full inventory allocation: room availability, room-level rate-plan eligibility, occupancy-based quote, taxes/fees, accepted-price snapshot and transactional holds remain incomplete.
3. The request queue is session-local and needs a durable reservation-request state machine, duplicate handling, assignment, audit and conversion contract.
4. Service booking still needs provider-specific catalogue items, live schedules, duration, capacity, resource/staff allocation, price and cancellation rules.
5. Guest booking lookup/account recovery, secure guest reservation linking, password reset/OTP/passkey, MFA, active sessions/devices and verified communications remain open.
6. Company onboarding verification/review and invitation lifecycle (expiry, revocation, resend, acceptance evidence) remain preview-only.
7. Role/action matrix needs a product-owner-approved canonical permission catalogue, role delegation constraints, effective dates, separation-of-duties rules and access-review workflows. The current editor is illustrative only.
8. Remaining P0 gates from sections 21 and 25 remain open: full booking-to-stay-to-folio-to-cashier E2E, authoritative room-state integration, complete finance/reporting and guest-service workflows, responsive/accessibility checks, and decision-catalogue issue (duplicate 0009/missing 0115).

**Overall status remains:** `FRONTEND_FOUNDATION_PARTIAL — PILOT ACCEPTANCE GATES OPEN`. This pass improves the connected preview experience but does not authorize backend, database, production authentication or live hotel operations.

## Progress update — planned module frontend coverage

- The module catalogue still contains 38 module keys. The 22 entries previously marked `planned` now have a dedicated bilingual frontend blueprint page, reachable from desktop sidebar, mobile primary navigation and the mobile "More" catalogue.
- Each blueprint defines purpose, work areas, proposed lifecycle, domain records/entities, and integration dependencies. This is a structured scope and data-contract preparation surface, not an operational workflow or a claim that the module is implemented.
- Added a completeness test that compares every module marked `planned` in navigation against the blueprint catalogue and validates bilingual content for every section.
- Planned modules remain visibly labelled "Soon" in navigation to preserve delivery status. No fake transactions, rates, approvals, attendance, stock, supplier, safety or guest records are created.
- This closes the "disabled navigation only" gap for planned modules, but does not close their implementation gap. They still require approved policies, typed service contracts, role/scope validation, persistence, and module-specific E2E tests before being marked partial/preview.
- The route is shared at `/module-catalogue?module=<moduleKey>`; the underlying module key remains the stable domain identifier.

## Navigation implementation correction

- Planned module blueprints are surfaced through the existing developer-reference route using `/ui-states?module=<moduleKey>`; this avoids introducing a second generic route and keeps the route tree generated from the existing file-route configuration.
- The `catalogue` navigation flag identifies planned entries. They are linked from desktop sidebar, mobile navigation and global search while retaining the visible `Soon` status.

## Progress update — connected planned-module navigation and CI evidence

- Added explicit cross-module relationships for all 22 planned modules. Their blueprint pages now link to related modules that the current preview role can access; the links are navigation hints only and do not grant permissions.
- Added automated coverage asserting that every planned module has a blueprint, bilingual content, and valid related-module keys.
- Latest source validation: GitHub Actions run `46585337593` for commit `a25e8f48` completed successfully across lint, typecheck, unit tests, and production build.
- The previous intermediate run `46585240022` failed typecheck because the related-module lookup did not narrow optional values. This was corrected with an explicit type guard; the final run above is green.
- Remaining status: planned modules have scoped frontend blueprints and cross-links, not complete operational forms or live transactions. Backend readiness still requires the P0 vertical slices, shared service adapters/contracts, authorization, persistence, and E2E coverage.


## Follow-up progress — shared reservation and front-desk source of truth

- Introduced a property-scoped `StayOperationsPreviewProvider` under `WorkspaceProvider`. The reservation lifecycle and front-desk queues now read the same in-memory reservation collection; navigating between the two screens no longer shows independent duplicate sample guests.
- Front Desk arrival, in-house and departure queues are projections of reservation statuses (`confirmed`, `checkedIn`) and the sample operating date. Queue counts and selected details derive from that same source.
- Removed the Front Desk page's separate local room assignment, identity-review and checkout-preparation records. Operational mutations remain in the Stay Operations workspace, which also updates the shared property accommodation preview for check-in, checkout and room moves.
- Added queue-projection tests for arrivals, in-house and due departures. The provider remains local/in-memory and pilot-property-only; it is not durable storage, real authentication, cross-user sync, or a server-side concurrency boundary.
- Booking search (`/reservations`) still uses a separate sample availability service and has not yet been fully joined to this shared lifecycle collection; this is the next integration gap to close before declaring booking availability end-to-end coherent.


## Follow-up progress — reservation search now reads shared stay inventory

- Reservation Booking no longer uses the independent static reservation-block list for its availability results. It now consumes the property-scoped shared reservation collection from Stay Operations and maps the current property's accommodation units through the same physical-unit adapter used by the stay lifecycle.
- Search results now exclude active holds, pending confirmations, confirmed reservations and in-house stays with overlapping [arrival, departure) dates; cancelled, expired, no-show and checked-out records do not block inventory. Checkout-day turnover remains non-overlapping.
- The same physical-unit capacity, active inventory, occupancy, housekeeping, maintenance and room-release verification gate are applied before a unit is displayed. The booking catalogue now exposes a consistent roomTypeId/maxOccupancy adapter for the physical units.
- Before preparing a booking draft, the selected room is rechecked against the latest shared reservations, physical unit state and readiness gate. If it is no longer bookable, selection is cleared and the user must search again.
- This remains a UI preview, not a durable booking or concurrency guarantee. The database backend must repeat availability/capacity/readiness checks inside a transaction and enforce a concurrency-safe no-overlap rule. Rate-plan selection remains separate and must also be revalidated server-side.
- Remaining frontend integration: convert the draft into an explicit shared reservation only after an approved workflow decision; ensure public website request conversion uses the same shared source and idempotency boundary; add browser E2E coverage for the complete booking-to-check-in journey.


## Follow-up progress — public booking request scope and conversion semantics

- The reservations inbox now displays only stay requests whose `propertyId` exactly matches the active property. Requests without a property assignment, service requests, and requests belonging to another property are excluded rather than implicitly shared across hotels.
- The request workflow now separates `ready` from `converted`. “Mark ready for conversion” no longer marks a request as converted before a reservation exists. The allowed preview transitions are explicit; converted and declined requests are terminal.
- Added focused unit tests for property isolation and request-state transitions.
- This is still an in-memory preview. A production API must enforce company/property scope server-side, persist the request and conversion in one transaction, use a unique idempotency/source-request constraint, and record actor/audit history. The current frontend state must not be treated as a security boundary.
