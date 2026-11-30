# 0076 — Guest Billing & Payment Experience

- **Status:** Approved product decision
- **Decision area:** Guest-facing billing visibility and payment journey
- **Scope:** Company-wide experience governance with property-level configuration
- **Product surface:** Existing responsive Guest Portal within the single Web Application; no native mobile application
- **Branch:** `docs/phase-0-blueprint-import`

## 1. Purpose

Provide guests and authorized payers with a clear, secure, and consistent way to review accommodation charges, understand balances, request clarification, view available payment methods, complete supported payment journeys, and access authorized receipts or invoices. This module is an experience and workflow coordination layer only. It does not create a second folio, payment ledger, accounting system, or independent source of financial truth.

## 2. Operating model

- Head Office defines portfolio-wide experience, privacy, payment presentation, and accessibility standards.
- Each property configures approved payment methods, guest-facing content, supported currencies, receipt presentation, and local operational procedures in coordination with Finance.
- The experience is delivered through the existing Guest Portal and authorized reception interfaces.
- Guests may access their own stay and billing information only after the configured identity and reservation verification process.
- A third-party payer may access only the billing information and actions explicitly authorized for that payer.
- The system must distinguish the guest, reservation holder, invoice recipient, payer, and person making a payment; these may be different people or organizations.

## 3. Secure access and payer identity

- Support access through an authenticated guest account or a secure reservation-linked verification flow approved by Information Security & Privacy Management.
- Use expiring, scoped, non-guessable access links where approved; protect against enumeration, replay, and unauthorized forwarding.
- Do not expose full folio details before verification.
- Support a guest authorizing another individual or company to pay specified charges or an agreed balance.
- Record payer identity and authorization scope using the authoritative Reservations/Finance records.
- Do not allow a payer to view unrelated guest profile, identity, stay, or payment information.
- Provide a safe recovery and escalation route when a guest cannot verify access.
- No specific identity-verification provider or method is selected by this decision.

## 4. Folio and charge presentation

- Display the authoritative guest folio from Reservations & Front Office.
- Present itemized charges with description, source, date/time, quantity where available, amount, currency, tax/service-charge breakdown where supplied, and current status.
- Group items into understandable categories such as accommodation, food and beverage, minibar, transport, facilities, events, room service, and other approved services.
- Distinguish posted charges, pending items, adjustments, reversals, deposits, payments, refunds, and outstanding balance according to source status.
- Show the stay dates and relevant reservation reference without exposing unnecessary internal identifiers.
- Preserve the original charge description and reference; presentation labels must not change accounting meaning.
- Clearly indicate when data was last refreshed and when a charge or payment is still pending confirmation.
- Do not invent missing tax, service-charge, exchange-rate, or payer-allocation details.

## 5. Balance and payment status

- Display total charges, payments, deposits/credits, refunds, adjustments, and current balance using authoritative source values.
- Distinguish amount due now, amount due at a later milestone, disputed amount, and amount not yet finalized where the source systems support those states.
- Clearly distinguish a payment initiated, pending, authorized, captured/confirmed, failed, reversed, refunded, and reconciled where applicable.
- A payment request or provider redirect is not proof that money was received.
- Do not mark a folio settled or a reservation financially cleared solely because the guest returned from a payment page.
- Refresh or reconcile payment status with the authoritative payment/Finance records before displaying success.
- Explain that a final invoice or receipt may only become available after the responsible source system confirms the relevant financial event.

## 6. Payment methods and checkout journey

- Present only payment methods enabled by the company and property and approved by Finance.
- The design may accommodate cash at reception, physical bank card/POS, bank transfer, and approved electronic payment methods, subject to actual operational availability.
- Electronic payment gateway integration is not selected or authorized by this decision.
- For an approved online payment method, create a payment intent/request through the authoritative payment integration and show its pending status.
- For cash, physical POS, or bank transfer handled outside the portal, direct the guest to the approved instructions or reception process; staff confirmation must be recorded in the authoritative payment workflow.
- Never ask guests to send card numbers, security codes, passwords, or banking credentials through ordinary chat, email, or free-text fields.
- Clearly display the amount and currency to be paid, payment purpose, expiry if applicable, and any known provider fees before confirmation.
- Payment method availability may vary by property, reservation, currency, amount, and payment policy.

## 7. Partial payments and split tender

- Support presentation of a remaining balance that can be paid in installments where the folio/payment policy permits.
- Support split tender across approved methods when the authoritative payment workflow supports it.
- Show each confirmed payment separately, including method, amount, currency, date/time, and reference suitable for the guest.
- Prevent duplicate payment requests and duplicate posting through idempotency and source-system reconciliation.
- Do not assume that partial payment automatically settles the remaining balance or closes the folio.
- Any minimum amount, deposit schedule, due date, or partial-payment restriction must come from an approved policy or authoritative source.
- If a payment is pending or uncertain, clearly show that state and avoid encouraging a duplicate payment until reconciliation is complete.

## 8. Third-party payer and company billing

- Allow an authorized guest or staff member to request that another individual or company pay all or a defined portion of the balance.
- Record payer name/entity, authorization evidence or workflow, amount/scope, billing contact where needed, and status.
- Support company or corporate billing only when the relevant corporate account, credit terms, and approval are authorized by Finance and Reservations.
- A payer assignment does not automatically establish credit approval, change the legal customer, or issue an invoice.
- Separate the person staying, the person responsible for payment, the invoice recipient, and the actual payment source.
- Any change to payer allocation or billing responsibility must be recorded through the authoritative Reservations/Finance workflow.
- Respect access controls so a third-party payer sees only the information necessary for their authorized obligation.

## 9. Charge questions and disputes

- Allow guests to request clarification or raise a question about a specific charge or the overall balance.
- Capture the charge reference, reason category, guest explanation, submitted time, and status.
- Route operational questions to the source department, such as F&B, Housekeeping, Recreation, Transportation, or Front Office.
- Route accounting, invoice, tax, or payment questions to Finance.
- Link complaint or service-recovery matters to CRM where appropriate, without creating duplicate guest cases.
- Display whether a charge is under review, but do not silently delete, alter, or reverse it.
- Any correction, void, refund, or adjustment must be performed by the authoritative source module under its approval and audit rules.
- A dispute does not automatically suspend all payment obligations or change folio status unless an approved policy explicitly provides that behavior.

## 10. Receipts, invoices, and financial documents

- Display or provide access to receipts, invoices, credit notes, and payment confirmations only when issued by the authoritative Finance/payment workflow.
- Preserve document number, issuer, legal entity, tax details, currency, issue date, and status as supplied by the source.
- Distinguish a payment receipt from a tax invoice, pro forma statement, folio summary, or payment-provider confirmation.
- Support download or print through secure, expiring access with authorization checks.
- Do not generate legally binding tax invoices independently or claim regulatory compliance without approved Finance and Legal policy.
- Store or reference issued documents through the approved private DMS/document workflow.
- Corrections and reissues must preserve document history and source references.

## 11. Notifications and payment reminders

- Display in-portal notifications for balance changes, confirmed payments, failed/pending payments, charge questions, and document availability where appropriate.
- External email, SMS, WhatsApp, or push notifications require an approved provider, channel policy, guest consent/preferences, and separate integration decision.
- Notifications must avoid exposing detailed financial or stay information on shared devices or lock-screen previews.
- Reminders must be based on authoritative due dates and must stop or update when the balance or payment state changes.
- Do not send repeated reminders for payments already confirmed or currently under reconciliation.

## 12. Refunds, reversals, and failed payments

- Display refund or reversal status only from authoritative payment and Finance records.
- Guests may submit a refund or payment issue request, but the module does not approve or execute refunds.
- Failed or abandoned payment attempts must not create a settled payment or duplicate charge.
- Handle asynchronous provider notifications through the approved integration layer with signature validation, idempotency, retries, and reconciliation.
- If provider status is uncertain, show a pending/review state and route it to authorized staff.
- Finance retains authority over accounting corrections, refunds, chargebacks, and reconciliation.

## 13. Checkout and folio closure boundary

- Provide a clear final balance review before the guest requests or completes checkout.
- Coordinate with Reservations & Front Office for folio review and checkout workflow.
- A guest checkout request, payment submission, or zero displayed balance does not itself close the folio.
- Reservations & Front Office controls the stay and folio lifecycle; Finance controls payment and accounting records.
- Support unresolved charges, pending payments, disputed items, and authorized exceptions through the source workflow.
- Do not block or complete physical departure solely based on a UI assumption; property policy and authorized staff procedures govern exceptions.

## 14. Accessibility, localization, and usability

- Support Arabic and English with correct RTL/LTR layout.
- Present amounts with unambiguous currency labels and consistent decimal/rounding display sourced from Finance.
- Use plain language for payment states and distinguish confirmed from pending.
- Support desktop, tablet, and mobile browsers through responsive layouts.
- Provide accessible labels, keyboard navigation, readable contrast, and clear error recovery.
- Avoid exposing sensitive details in URLs, browser titles, analytics events, or client-side logs.

## 15. Reporting and audit

Provide authorized operational reports such as:

- Guest portal folio views and payment journey completion, using privacy-safe aggregate metrics.
- Payment requests initiated, pending, confirmed, failed, cancelled, and reconciled.
- Partial payments and split-tender usage.
- Third-party payer requests and authorization status.
- Charge questions by source department, status, and resolution time.
- Receipt/invoice availability and download events where legally appropriate.
- Payment discrepancies requiring staff reconciliation.

Distinguish guest interactions from financial outcomes. Official financial balances and payment reporting remain owned by Finance; official KPI definitions remain governed by Business Intelligence & Executive Reporting.

Audit security-sensitive access, payer authorization, charge questions, payment initiation references, guest acknowledgements, and document access. Never log card data, bank credentials, authentication secrets, or full payment tokens.

## 16. Privacy, security, and data protection

- Enforce server-side authorization for every folio, charge, payer, payment, and document request.
- Use secure session handling, rate limiting, CSRF protections where applicable, and expiring scoped links.
- Keep payment-card data out of the application unless a separately approved, compliant provider architecture explicitly requires a narrowly scoped tokenized flow.
- Store no raw card security codes, bank passwords, or provider secrets.
- Apply data minimization, retention, deletion, legal hold, access review, and incident response through Information Security & Privacy Management and Legal Affairs.
- Restrict third-party payer access to authorized billing scope.
- Ensure private document storage and prevent public/guessable invoice URLs.
- Use approved payment-provider security and compliance assessments before any production integration.

## 17. Integrations and source-of-truth boundaries

- **Reservations & Front Office:** guest stay, folio, charge records, folio status, checkout workflow, and payer/allocation references where owned.
- **Finance & Accounting:** payment records, invoices, receipts, tax treatment, refunds, reconciliations, and financial balances.
- **Payments integration through Integrations & API Management:** approved payment requests, provider status, signed webhooks, idempotency, retries, and reconciliation.
- **Guest Portal & Digital Concierge:** secure guest access, stay context, and browser-based experience.
- **CRM / Guest Relations:** guest identity, contact preferences, service cases, and communication history.
- **F&B, Housekeeping, Recreation, Events, Transportation, and other service modules:** authoritative source references for underlying service charges and operational clarifications.
- **DMS:** private issued documents and retention.
- **Information Security & Privacy Management:** authentication, authorization, privacy, security controls, and audit governance.
- **Business Intelligence:** official KPI definitions and financial/operational reporting.

## 18. Explicit exclusions

This module does not:

- Create or own a separate folio, payment ledger, general ledger, or accounting system.
- Directly change charges, post journals, settle balances, approve refunds, or issue tax invoices.
- Select or authorize a payment gateway, bank, card processor, or wallet provider.
- Treat a redirect, screenshot, guest assertion, or client-side success message as proof of payment.
- Automatically close a folio or check out a guest because a payment was initiated.
- Grant a third-party payer unrestricted access to guest or reservation information.
- Store card security codes, banking passwords, or payment-provider secrets.
- Replace Finance's reconciliation, approval, tax, or refund procedures.
- Create a separate native mobile application.
- Authorize implementation, schema design, migrations, production integrations, external data sharing, or production data access.

## 19. Open decisions for later discovery

- Which payment methods will be enabled for the pilot property and which are reception-only?
- Which guest verification and third-party payer authorization methods are approved?
- What folio fields and charge details may be displayed to guests and payers?
- Which currencies, rounding rules, tax/service-charge breakdowns, and invoice formats apply?
- Which partial-payment and split-tender rules are supported?
- Which payment provider, if any, will be evaluated and approved?
- What are the due-date, deposit, cancellation, and payment-reminder policies?
- How should disputed charges affect payment requests and checkout handling?
- Which external communication channels are approved and what consent evidence is required?
- What is the required reconciliation procedure for delayed or uncertain provider confirmations?
- Which payment, guest-experience, and support KPIs should BI define after pilot observation?

## 20. Approval boundary

This decision approves the product scope and intended behavior of Guest Billing & Payment Experience only. It does not approve implementation, schema design, migrations, production integrations, vendor selection, payment-provider onboarding, external data sharing, or production data access. Those require separate technical, security, legal, finance, operational, and explicit user approvals.
