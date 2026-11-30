# 0057 — Owner Financial Portal & Statements

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Extend Owner & Investor Relations with a dedicated, permission-controlled financial reporting experience for authorized owners, investors, and governance stakeholders.

The capability presents approved financial information at company, portfolio, property, and other legally valid reporting levels. It does not create a separate accounting system, alter posted financial records, or assume a particular ownership or legal-entity structure.

## 2. Audience and access profiles

- Support distinct access profiles for owners, investors, board or governance members, and other explicitly authorized stakeholders.
- Access is granted to a verified person and scoped to the legal entity, ownership interest, property, portfolio, report category, and period they are permitted to view.
- Do not assume that every investor can see every property or the entire company.
- Separate beneficial ownership, legal shareholding, lender/creditor status, and other stakeholder relationships where the approved legal structure requires it.
- Use the authoritative identity and access-control model; the portal must not create a parallel authentication system.
- Access changes, expiry, delegation, and revocation must be auditable.

## 3. Reporting scope and hierarchy

Subject to the confirmed legal and accounting structure, support reporting views for:
- The operating company or relevant legal entity.
- The consolidated managed portfolio.
- An individual property.
- A group of properties or approved business segment.
- A department, cost center, or business line where appropriate.
- A defined investment or ownership interest, where records support it.

The portal must clearly identify the reporting entity and scope. A property view must not be presented as a separate legal-entity financial statement unless it is legally and accounting-wise one.

## 4. Financial statements and management reports

Present approved reports sourced from Finance & Accounting, potentially including:
- Profit and loss / income statement.
- Balance sheet where applicable to the reporting entity.
- Cash flow statement.
- Trial balance and general-ledger summaries for appropriately authorized users.
- Revenue and expense breakdowns.
- Accounts receivable and payable summaries.
- Cash and bank position summaries.
- Budget versus actual reports.
- Property contribution and portfolio comparisons.
- Capital expenditure and asset summaries.
- Payroll and workforce cost summaries only for stakeholders with explicit authorization.
- Financial notes, assumptions, and management commentary where approved.

Reports must show reporting period, entity/scope, currency, accounting basis, generation timestamp, data status, and whether values are posted, accrued, estimated, forecast, or budgeted.

## 5. Portfolio consolidation and property comparisons

- Provide a consolidated view only where Finance has approved the consolidation perimeter and methodology.
- Support drill-down from portfolio totals to permitted property or entity detail.
- Identify intercompany or inter-property transactions and eliminations where applicable.
- Do not simply add property figures if they represent internal transfers, duplicate charges, or different legal entities requiring consolidation adjustments.
- Show comparability warnings when accounting periods, currencies, chart-of-account mappings, or reporting bases differ.
- Do not infer that all properties belong to the same legal entity.
- Consolidation rules, ownership percentages, non-controlling interests, and elimination methods remain subject to professional accounting and legal confirmation.

## 6. Budget, forecast, and performance comparison

- Present approved budgets, forecasts, targets, and actual results as separate data categories.
- Compare actual revenue, operating expenses, departmental costs, and approved profit measures against budget.
- Display variance in value and percentage where meaningful.
- Provide period-to-date, year-to-date, and prior-period comparisons according to the approved fiscal calendar.
- Show the budget version and approval status used in each comparison.
- Forecasts must be clearly labeled and must not be presented as actual results.
- Owner-facing commentary may explain material variances, but must identify its author and date.
- The portal cannot modify Finance budgets or approve forecasts merely through report viewing.

## 7. Ownership interests, capital, and distributions

- Link to the authoritative ownership and stakeholder records maintained by Owner & Investor Relations and approved legal records.
- Present capital contributions, ownership interests, and changes only when supported by verified documentation and authorized records.
- Display dividends or distributions only when legally and financially approved and recorded through the authoritative Finance workflow.
- Distinguish proposed, declared/approved, payable, and paid distributions.
- Show distribution calculations, allocation basis, relevant period, approvals, and payment status where disclosure is authorized.
- Do not calculate or promise an investor return from incomplete management figures.
- Do not initiate, approve, or execute capital calls, share transfers, dividends, or payments through this portal.
- Ownership percentages and distribution entitlements must not be inferred from informal notes or unverified documents.

## 8. Cash, debt, and financial position visibility

- Present approved cash and bank summaries without exposing credentials, account access tokens, or unnecessary bank details.
- Show debt, loans, financing obligations, and maturity summaries only where the relevant records and disclosure permissions exist.
- Distinguish cash balances from profit, receivables, deposits, restricted funds, and committed expenditure.
- Avoid implying that reported cash is freely distributable.
- Finance remains responsible for reconciliation, classification, and official reporting.

## 9. Report access, downloads, and distribution

- Provide interactive, permission-aware report views with filters for period, property, entity, department, and currency where authorized.
- Support approved PDF and spreadsheet exports.
- Apply the same authorization rules to on-screen reports, downloads, print views, and scheduled reports.
- Include report scope, generation time, source status, and confidentiality marking on exports.
- Support scheduled report availability or notification only through approved in-app mechanisms initially.
- External email delivery, file sharing, investor data rooms, and third-party distribution require separate security and privacy approval.
- Expiring or revocable access links must be used if secure external sharing is later approved; public or guessable report URLs are prohibited.

## 10. Financial commentary and governance materials

- Allow authorized finance and management roles to publish explanatory notes, variance commentary, and approved management reports.
- Link board or owner meeting materials and resolutions to Owner & Investor Relations and the Document Management System.
- Distinguish official financial statements from management commentary and draft analysis.
- Preserve versions, authorship, approvals, and publication dates.
- Do not let commentary overwrite or reinterpret the underlying accounting source data.
- Legal privilege and highly confidential materials require separate restricted access.

## 11. Data freshness, close status, and corrections

- Display whether a period is open, in review, closed, or subject to a restatement/correction process.
- Identify whether figures are preliminary, unadjusted, posted, consolidated, or final.
- Display last successful source refresh and any known data-quality or reconciliation warnings.
- If a report is unavailable or stale, show that status rather than silently presenting old data as current.
- Corrections to posted accounting records remain governed by Finance's reversal/replacement process.
- Previously generated statements and exports should retain provenance and version references; corrected reports must be clearly marked as superseding prior versions where applicable.
- No report generated in this portal can itself close an accounting period or post a journal entry.

## 12. Security, confidentiality, and audit

- Enforce server-side authorization for every report query, drill-down, export, and document access.
- Apply least privilege and default-deny behavior to sensitive financial and ownership information.
- Support separation between portfolio-wide, entity-level, property-level, and investor-specific visibility.
- Apply MFA and session controls according to the approved company security policy.
- Audit access to sensitive reports, exports, permission changes, delegations, and publication actions.
- Apply data classification, retention, legal hold, and secure deletion policies.
- Prevent cross-investor disclosure and avoid exposing employee-level payroll, guest-level transactions, supplier bank details, or privileged legal material unless explicitly authorized.
- No unrestricted access is granted solely because a person is an owner, investor, or senior stakeholder; access must follow the approved governance and legal model.

## 13. Integrations and ownership boundaries

- Finance & Accounting: authoritative financial statements, balances, journals, budgets, forecasts, reconciliations, distributions, and financial close status.
- Owner & Investor Relations: stakeholder identities, ownership interests, governance records, and meeting materials.
- Business Intelligence & Executive Reporting: governed KPI definitions, report datasets, and portfolio analytics.
- Legal Affairs & Contract Management: legal entity documentation, ownership agreements, and disclosure restrictions.
- Document & Records Management: controlled financial statements, supporting documents, and approved report attachments.
- Strategic Planning & Performance Management: approved objectives, targets, and initiative status.
- Risk & Insurance Management: risk and insurance summaries where disclosure is approved.
- The portal is a presentation and access layer; it must not maintain duplicate ledgers, budgets, ownership registers, or KPI definitions.

## 14. Application experience

- Provide the portal within the same responsive Web Application.
- Support Arabic and English, RTL/LTR, accessible tables, clear financial formatting, and desktop/tablet/mobile browser access.
- Provide an executive overview with controlled drill-down into detailed statements.
- Clearly label confidential information and the stakeholder's permitted scope.
- No separate native mobile application or app-store distribution is included.

## 15. Explicit exclusions

- No replacement general ledger, accounting package, consolidation engine, or BI semantic layer.
- No assumption about legal entities, ownership percentages, investor classes, fiscal year, accounting framework, or currency.
- No automatic dividend calculation, declaration, approval, or payment.
- No capital call, share transfer, fundraising, or investment transaction execution.
- No direct modification of budgets, forecasts, journal entries, or closed periods.
- No unrestricted bank account or payroll detail exposure.
- No external report distribution or third-party investor data room provider selected or authorized.
- No separate native mobile application.
- No implementation, schema changes, migrations, production data access, or financial transaction authority authorized by this decision.

## 16. Open questions for later design

1. What is the actual legal-entity and ownership structure of the operating company and properties?
2. Which stakeholder categories need portal access, and what evidence verifies their rights?
3. What are the exact visibility rules for each owner, investor, board member, and delegate?
4. Which financial statements and management reports should each audience see?
5. What accounting framework, fiscal year, reporting currency, and consolidation rules apply?
6. Are property reports management views, statutory entity statements, or both?
7. How should intercompany transactions, minority interests, and ownership changes be represented?
8. Which budgets and forecasts are approved for stakeholder disclosure?
9. What approval and disclosure process applies to dividends and distributions?
10. Which payroll, debt, cash, supplier, and guest details must be hidden or aggregated?
11. What are the reporting close calendar and restatement procedures?
12. Which report export formats, schedules, and retention periods are required?
13. Are board packs, meeting resolutions, or supporting documents included in the initial scope?
14. What authentication, MFA, and external stakeholder onboarding process will be used?
15. Which jurisdictional disclosure, privacy, audit, and statutory reporting requirements apply?

## 17. Approval boundary

This decision approves the Owner Financial Portal & Statements capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production financial data access, external investor access, financial postings, dividends, capital calls, payments, or report distribution outside the approved company environment. Those require separate technical, legal, privacy, security, accounting, governance, and operational review and explicit approval.
