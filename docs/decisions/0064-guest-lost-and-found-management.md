# 0064 — Guest Lost & Found Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a controlled company-wide process for registering, safeguarding, identifying, claiming, returning, transferring, and disposing of guest and visitor lost property found within managed properties.

The module establishes traceable custody and respectful guest recovery while protecting personal information and reducing disputes, loss, theft, and unauthorized release of property.

## 2. Operating model

- Head Office defines the lost-property policy, minimum records, custody standards, retention framework, and portfolio reporting.
- Each property operates its own lost-and-found intake, storage locations, custody assignments, claims, and handovers.
- Central authorized staff may oversee cross-property cases, escalations, audits, and approved transfers.
- Each property may configure storage locations and operational responsibilities within company policy.
- Access is restricted by property, role, case assignment, item sensitivity, and custody responsibility.
- Cross-property visibility is not automatically granted to all property staff.

## 3. Found-item registration

- Allow authorized employees to register an item found in a guest room, public area, restaurant, event venue, vehicle, transport service, recreation facility, or other managed location.
- Record a unique reference, property, exact or appropriately generalized location, date/time found, reporting employee, finder details where appropriate, item category, description, condition, and identifying characteristics.
- Record whether the item was found during cleaning, checkout inspection, maintenance, transport, event closeout, or another operational process.
- Support photographs and attachments where appropriate, avoiding unnecessary capture of personal or sensitive information.
- Allow the finder to hand the item to an authorized custodian and record the handover.
- Distinguish the time the item was found from the time it was registered and received into secure custody.
- Preserve the original report and all subsequent changes.

## 4. Item categories and sensitivity

- Support configurable categories such as clothing, accessories, electronics, documents, keys, luggage, jewellery, money, medication, perishable goods, and miscellaneous items.
- Allow sensitive or high-value categories to trigger restricted handling and additional verification.
- Provide special handling rules for identity documents, payment cards, keys/access credentials, cash, medication, hazardous or perishable items, and items that may present safety risks.
- Do not store unnecessary copies of identity documents, payment-card details, passwords, access codes, or other secrets.
- Restrict access to sensitive item descriptions and photographs to authorized roles.
- Items requiring immediate safety, security, legal, or medical handling must be referred to the appropriate responsible function under approved policy.

## 5. Custody and storage management

- Maintain a configurable register of secure storage locations, cabinets, safes, lockers, and designated custody points per property.
- Record each custody transfer: releasing person, receiving person, timestamp, reason, item condition, and confirmation.
- Track current custodian and storage location.
- Support sealed packaging or tamper-evident reference numbers where operationally appropriate.
- Require additional authorization or dual control for categories designated as high value or sensitive.
- Record access to restricted storage and exceptions.
- Do not represent an item as secured unless the required custody handover has been recorded.
- Support temporary transfer between approved storage locations and properties with full chain-of-custody history.

## 6. Item lifecycle

- Support configurable states such as reported, awaiting handover, received into custody, stored, under review, potential claim match, claim pending verification, approved for return, returned, transferred, disposed, donated, handed to authorities, or closed.
- Record state changes with actor, timestamp, and reason.
- Distinguish found-item status from claim status and custody status.
- Allow reopening or correction through controlled, audited workflows.
- Do not silently delete an item record or erase its custody history.
- Define exception handling for damaged, contaminated, perishable, prohibited, or unsafe items.

## 7. Guest lost-item reports and claim matching

- Allow authorized staff to record a guest's report of a missing item.
- Capture only the information needed to identify the item: guest-provided description, approximate loss date/time, likely location, relevant stay/reservation reference where available, and preferred approved contact method.
- Link the report to the CRM guest profile and reservation where justified; CRM and Reservations remain authoritative for their records.
- Support matching a missing-item report against found-item records using category, description, location, dates, and distinguishing characteristics.
- Matching suggestions must not disclose other guests' personal information or reveal sensitive item details to an unverified claimant.
- Allow manual review and record why a match was accepted or rejected.
- Support multiple candidate matches and uncertain identification without treating similarity as proof of ownership.

## 8. Ownership verification and release approval

- Establish a configurable verification checklist based on item category, value, sensitivity, and claim circumstances.
- Ask claimants to describe distinguishing features that are not publicly exposed in the record.
- Use reservation or identity verification only where necessary, proportionate, lawful, and approved by company policy.
- Require additional approval or dual control for designated high-value, sensitive, or disputed items.
- Record verification steps, reviewer, evidence references, decision, and reason.
- Do not expose photographs or all identifying details to a claimant before ownership is sufficiently verified.
- A staff member who found or currently holds an item must not bypass required independent approval.
- Rejected or disputed claims remain recorded with restricted access and an auditable reason.

## 9. Return, collection, and shipping

- Support in-person collection by the verified owner or an authorized representative.
- Record recipient identity verification outcome without retaining excessive identity data.
- Record handover date/time, releasing employee, recipient, item condition, and acknowledgement.
- Support representative collection only with an approved authorization and verification process.
- Support shipping or courier return as a configurable workflow, subject to guest agreement, approved provider arrangements, address handling safeguards, and cost/approval policy.
- Record shipping provider reference, dispatch, delivery evidence, cost responsibility, and exceptions when applicable.
- Do not assume a courier, shipping provider, payment method, or integration.
- A shipment marked dispatched is not automatically treated as delivered or received by the owner.
- If the item cannot be returned, record the reason and next approved disposition.

## 10. Retention, unclaimed items, and disposition

- Support configurable retention periods by item category, sensitivity, property, and applicable legal requirements.
- Generate reminders for items approaching review or retention deadlines.
- Require authorized review before disposal, donation, recycling, transfer to authorities, or other disposition.
- Record disposition decision, authority, date/time, recipient or destination where appropriate, and evidence.
- Do not assume that unclaimed property becomes company property after a fixed period.
- Legal, regulatory, police, or insurer instructions take precedence where applicable and must be recorded.
- Apply legal holds and suspend routine disposition when a dispute, investigation, or legal obligation requires it.
- Sensitive documents, keys, access credentials, medicines, and hazardous items require category-specific approved handling rather than ordinary disposal.

## 11. Disputes, incidents, and exceptions

- Support disputed ownership, conflicting claims, missing custody handovers, suspected tampering, loss from storage, and allegations of theft.
- Preserve evidence and restrict access when an investigation is required.
- Link relevant cases to Security & Safety Management, Legal Affairs, Risk & Insurance, or the appropriate authority without duplicating their investigation records.
- Record incident references and handoff details.
- Do not make automatic accusations or legal determinations based solely on missing-property records.
- Escalate urgent safety or security matters according to approved procedures.

## 12. Notifications and guest communication

- Support internal notifications for new found items, custody handovers, potential matches, pending verification, retention deadlines, and unresolved exceptions.
- Guest notifications may be sent only through approved channels and in accordance with guest preferences, privacy notices, and applicable rules.
- Avoid revealing item details in messages that could allow an unauthorized person to claim the item.
- Record communication references and delivery evidence where available.
- Do not assume email, SMS, WhatsApp, or courier notification providers.
- CRM remains the authoritative source for guest communication history and preferences.

## 13. Reporting and dashboards

Provide permission-aware reports for:
- Found items by property, category, location, and period.
- Items awaiting custody handover or secure storage.
- Current custody and storage location.
- Claims received, verified, rejected, and pending.
- Items returned in person or shipped.
- Items approaching retention review.
- Unclaimed items and approved dispositions.
- High-value or sensitive item exceptions.
- Custody discrepancies, overdue actions, and disputed claims.
- Return and recovery trends by property and operational area.

Business Intelligence & Executive Reporting owns official KPI definitions and consolidated reporting. Reports must distinguish items found, items registered, items secured, claims verified, items returned, and items formally disposed.

## 14. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Lost-item register, claims, custody, and disposition | Guest Lost & Found Management |
| Guest identity and communication preferences | Guest Relations & CRM |
| Guest stay and reservation references | Reservations & Front Office |
| Housekeeping discovery and room-clearing context | Housekeeping & Room Readiness |
| Vehicle/transfer discovery context | Transportation & Fleet Management |
| Event venue discovery context | Events & Conference Management |
| Security investigations and suspected theft | Security & Safety Management |
| Legal holds and legal matters | Legal Affairs & Contract Management |
| Insurance claims and risk assessment | Risk & Insurance Management |
| Private attachments and document lifecycle | Central Document & Records Management |
| Approved external service connections | Integrations & API Management |
| Official KPI definitions and reports | Business Intelligence & Executive Reporting |

This module owns lost-property records, claimant workflow, custody history, verification outcomes, return, and disposition. Other modules retain ownership of their source records and investigations.

## 15. Permissions, privacy, and audit

- Enforce authorization server-side for every view, action, export, and integration.
- Apply least privilege and property-scoped access.
- Restrict sensitive and high-value item records, photographs, claim evidence, and disputed cases.
- Collect the minimum personal data needed for claimant verification and return.
- Do not retain full identity-document images or payment-card data by default.
- Protect attachments through private storage and approved access controls.
- Record creation, edits, custody transfers, access to restricted items, claim decisions, approvals, returns, and dispositions.
- Apply approved retention, deletion, legal-hold, and data-subject request processes.
- Preserve chain-of-custody history and prevent silent alteration of completed handovers.

## 16. User experience and delivery

- All found-item registration, custody, claim, approval, handover, and reporting workflows are part of the same responsive Web Application.
- Staff may use desktop, tablet, or mobile browsers at the relevant property.
- No separate iOS/Android app, native app, or app-store distribution is planned.
- Provide accessible forms, camera/photo attachment support where browser permissions allow, Arabic/English support, and RTL/LTR layouts consistent with the platform UX decision.
- Any guest-facing lost-item report or status experience may use the existing Guest Portal & Digital Concierge; this decision does not create a separate guest application.

## 17. Explicit exclusions

- A general guest CRM or communication-history replacement.
- A replacement for Security, Legal, Risk, or law-enforcement investigations.
- Automatic determination of ownership based solely on similarity or reservation identity.
- Automatic transfer of unclaimed property to company ownership.
- Unapproved identity-document collection or storage of payment credentials and secrets.
- Unapproved courier, messaging, or external provider integrations.
- A separate native mobile application.

## 18. Open decisions for later validation

- Which item categories require mandatory dual control or central oversight?
- What secure storage standards and locations exist at each property?
- Which property roles may register, hold, verify, approve, and release items?
- What verification evidence is proportionate for each category and value band?
- Which categories require special handling or immediate authority referral?
- What retention periods and disposition rules apply under the relevant jurisdictions?
- How are shipping costs approved and assigned?
- Which guest communication channels are approved?
- What should the pilot property's physical custody and handover process look like?
- What audit frequency and reconciliation process should apply to secure storage?
- Which reports and exception alerts should be visible centrally?

These remain open; this decision does not invent retention periods, legal ownership rules, verification standards, courier providers, or monetary thresholds.

## 19. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production data access, external messaging/courier integrations, or deployment. Those require separate planning, review, and explicit approval.
