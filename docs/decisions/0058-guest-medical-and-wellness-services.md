# 0058 — Guest Medical & Wellness Services

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Provide a controlled operational capability for coordinating guest medical assistance and wellness services during a stay, whether delivered by trained property personnel within their approved scope or by external qualified providers.

The module manages service directories, requests, dispatch/coordination records, provider relationships, operational follow-up, and approved charge references. It is not a clinical system and does not replace emergency services, licensed healthcare providers, medical records systems, or health insurance administration platforms.

## 2. Service catalogue

Support a configurable catalogue that may include:
- First-aid assistance within the training and authorization of designated staff.
- Requests for an external doctor or qualified medical provider.
- Coordination with ambulance or emergency services when required.
- Access to nearby clinics, hospitals, pharmacies, and other approved providers.
- Wellness services such as massage, spa-related wellness, fitness consultations, and other non-clinical services where permitted.
- Accessibility assistance and other guest support services related to wellbeing.
- Health-related facilities or service availability by property.

Each service must identify its scope, availability, location, eligibility, provider, response expectations, restrictions, and whether it is complimentary or chargeable. Clinical services must only be represented as available where a properly qualified and authorized provider is responsible.

## 3. Medical assistance requests

- Allow authorized staff to record a guest request for medical assistance with the minimum information needed to coordinate the response.
- Record request time, property, location, urgency as reported, requester/contact channel, assigned coordinator, provider contacted, and operational status.
- Distinguish a request for routine assistance from an urgent or potentially life-threatening emergency.
- Support a clear escalation route to the property's approved emergency procedure and appropriate local emergency services.
- Do not delay emergency contact while collecting information or using the platform.
- Record factual operational actions and timestamps, not speculative diagnoses or clinical conclusions.
- Capture whether the guest accepted, declined, or could not be reached for a proposed service where appropriate.
- Support handover between shifts with restricted access and an auditable history.

## 4. Emergency response boundaries

- The platform is an administrative coordination aid only; it is not an emergency dispatch system.
- Staff must follow property emergency plans, training, and local emergency-service procedures.
- Emergency contact details and escalation instructions must be verified by the company for each property and jurisdiction.
- The system must not imply that a request has been sent to emergency services unless an authorized person has confirmed that action.
- Do not rely on an unverified integration, internet connection, or automated alert as the sole emergency response path.
- Maintain a documented manual fallback for platform, network, or provider outages.
- No automated triage, diagnosis, treatment recommendation, or emergency severity decision is authorized.

## 5. External medical and wellness providers

- Maintain a directory of approved clinics, hospitals, doctors, ambulance providers, pharmacies, wellness providers, and other service organizations as applicable.
- Link organizations and contacts to the authoritative Partner & Vendor Relationship Management records.
- Record service categories, geographic coverage, operating hours, contact channels, qualifications/credentials verification status, insurance/contract references, and review dates where appropriate.
- Qualification and licence verification must be performed by authorized personnel using appropriate official sources; the platform must not claim a provider is clinically certified merely because a record exists.
- Track provider onboarding, due diligence, contract status, performance reviews, complaints, suspension, and renewal through the owning Legal and Partner modules.
- Do not present an unapproved provider as an endorsed or guaranteed service.
- Provider contact details and emergency arrangements must be maintained and periodically validated.

## 6. Provider coordination and service fulfilment

- Support request assignment, provider contact attempts, acceptance, estimated arrival where supplied, arrival confirmation, completion, cancellation, and follow-up.
- Record who contacted or selected the provider and on what basis.
- Allow the provider to communicate only information necessary to fulfil the request.
- Support service notes limited to operational coordination and avoid unnecessary clinical details.
- Track whether a guest was referred externally, whether the provider accepted the request, and whether service completion was confirmed.
- Do not claim that the platform can track an ambulance, doctor, or provider in real time unless a separately approved integration actually supplies that capability.
- Do not automatically select or dispatch a provider based on an unvalidated algorithm.

## 7. Wellness services and appointments

- Support a configurable catalogue of non-clinical wellness services offered by the property or approved providers.
- Manage availability, schedules, locations, capacity, appointment requests, confirmations, changes, and cancellations.
- Coordinate room, spa, gym, facility, equipment, and staff availability with the relevant source modules.
- Display service descriptions, restrictions, prices, and cancellation conditions from their authoritative sources.
- Distinguish wellness services from medical treatment and avoid clinical claims for non-clinical offerings.
- Require appropriate guest acknowledgement or consent for service-specific terms where applicable.
- Any regulated health or therapeutic service must be delivered only by appropriately qualified providers under applicable law.

## 8. Guest consent, privacy, and sensitive information

- Treat medical and health-related information as highly sensitive.
- Collect only information necessary to coordinate the requested service, meet a defined legal obligation, or support an approved operational purpose.
- Avoid storing diagnoses, detailed medical histories, prescriptions, laboratory results, identity-document images, or clinical records in this module by default.
- If a specific legal or operational need for additional health information is established, require a separate privacy impact assessment, lawful-basis review, data model, access policy, retention policy, and explicit approval before collection.
- Record consent or other applicable authorization where required, including who obtained it, when, scope, and any withdrawal.
- Do not treat consent as the only possible lawful basis; Legal/Privacy must determine the appropriate basis for each jurisdiction and purpose.
- Provide clear guest-facing notices and explain when information must be shared with an external provider or emergency service.
- Restrict sensitive notes and attachments to explicitly authorized personnel.
- Do not expose health information through ordinary guest profiles, general call-center views, broad reports, or unprotected exports.

## 9. Access control and audit

- Enforce server-side access by company, property, role, assigned case, and sensitivity classification.
- Use least privilege and default-deny access for health-related request details.
- Separate general service coordination from restricted health-related notes.
- Provide controlled, time-limited access for designated personnel and approved emergency workflows.
- Audit access, creation, updates, provider disclosures, exports, attachment actions, and access-policy changes.
- Preserve factual correction history without silently overwriting prior records.
- Apply security monitoring and incident response controls for unauthorized access or disclosure.
- No unrestricted access is granted merely because a user is a manager or property executive.

## 10. Insurance and coverage references

- Where applicable, record that a guest or payer has provided insurance or coverage information for service coordination.
- Store only the minimum reference required, such as insurer/provider name, policy reference token or masked identifier, and verification status, subject to legal/privacy approval.
- Do not store full payment-card data, unnecessary policy documents, or detailed medical claims in ordinary service records.
- Do not promise coverage, reimbursement, or eligibility based on unverified information.
- Claims, approvals, reimbursements, and insurance contracts remain with the relevant insurer/provider and authorized finance/legal workflows.
- Risk & Insurance Management and Finance remain owners of company insurance policies, claims, and accounting records.
- No insurer integration or claims adjudication capability is selected or authorized.

## 11. Charges, guest folios, and payments

- Clearly distinguish complimentary assistance, third-party provider charges, property-delivered wellness services, and guest-paid services.
- Display approved price and terms from the relevant service, Revenue, or F&B source.
- Post a charge to a guest folio only through the authorized Reservations/Folio workflow, with required guest/payer authorization and an idempotent source reference.
- Keep provider invoices and company payables within Procurement and Finance workflows.
- Do not collect or process payment-card data in this module.
- Do not mark a service paid, reimbursed, insured, or settled merely because the request is marked complete.
- Finance & Accounting remains authoritative for invoices, payments, refunds, receivables, payables, and accounting entries.

## 12. Incidents, complaints, and quality follow-up

- Route safety incidents or security concerns to Security & Safety Management using its incident workflow.
- Route guest complaints and service recovery to Guest Relations & CRM.
- Route provider quality issues to Partner & Vendor Relationship Management and Quality Management as appropriate.
- Link to source cases rather than creating duplicate incident, complaint, or non-conformity records.
- Track operational follow-up and corrective actions with responsible owners and due dates.
- Do not use the module to determine clinical negligence or make medical judgments.

## 13. Staffing, training, and readiness

- Maintain a property directory of designated first-aid responders and authorized coordinators, using employee records from HR.
- Record training/qualification references, verification status, issuing organization, and expiry/review dates where applicable.
- Do not treat an expired, unverified, or out-of-scope qualification as authorization to provide care.
- Coordinate drills, readiness checks, emergency contact reviews, and staff awareness with Security & Safety and Learning & Training.
- The module does not certify staff or replace formal training providers.
- Do not create duplicate employee records or expose unnecessary HR data.

## 14. Reporting and analytics

Provide privacy-preserving, permission-aware reports such as:
- Request volumes by property, category, and period.
- Routine versus urgent request counts based on recorded operational classification.
- Response and coordination timestamps where reliable.
- Provider acceptance, arrival, completion, and cancellation rates.
- Wellness appointment demand, attendance, and utilization.
- Provider service quality and contract review indicators.
- Guest feedback and complaint references.
- Training/qualification readiness and upcoming expiries.
- Operational costs and charges only from authoritative Finance and service records.
- Data completeness, stale provider contacts, and unresolved follow-ups.

Reports must use aggregation and suppression where necessary to prevent identification of guests from sensitive health-related events. BI & Executive Reporting owns official KPI definitions. Do not use sensitive health details for general employee or commercial performance analytics.

## 15. Integrations and ownership boundaries

- Guest Relations & CRM: guest identity, contact preferences, service history, and complaints.
- Reservations & Front Office: stay context, room location where authorized, folio references, and guest/payer authorization.
- Guest Portal: optional browser-based request submission and approved service information.
- Guest Facilities & Recreation: wellness facilities, schedules, capacity, and bookings.
- Housekeeping: room access or guest-request coordination only where needed.
- Security & Safety: emergency procedures, incidents, and property safety coordination.
- Partner & Vendor Relationship Management: provider relationships, qualification, and performance.
- Legal Affairs & Contract Management: provider agreements, liability terms, and legal review.
- Procurement: provider sourcing and purchasing workflows where applicable.
- Finance & Accounting: approved charges, invoices, payments, and insurance/claim accounting.
- HR and Learning & Training: staff identity, qualifications, and training records.
- Risk & Insurance Management: company insurance policies and risk oversight.
- Quality Management: service standards and corrective actions.
- Integrations & API Management: any future provider or emergency-service connection after separate approval.

This module owns guest medical/wellness service coordination records, not clinical records, guest master data, incident case files, contracts, or financial ledgers.

## 16. Application experience

- Provide all internal workflows within the same responsive Web Application.
- Support Arabic and English, RTL/LTR, accessible forms, and clear urgency/escalation indicators.
- Optimize coordination screens for desktop/tablet while retaining secure mobile-browser access for authorized staff.
- Any guest request journey is browser-based within the approved Guest Portal or Web Application.
- No separate native mobile application or app-store distribution is included.

## 17. Explicit exclusions

- No electronic medical record or clinical documentation system.
- No diagnosis, triage recommendation, treatment recommendation, prescription, or medical decision automation.
- No storage of detailed medical histories, test results, prescriptions, or medical images by default.
- No replacement for ambulance dispatch, emergency services, licensed healthcare providers, or health insurers.
- No unverified provider endorsements or guaranteed medical outcomes.
- No automatic insurance eligibility decisions or claims adjudication.
- No payment-card processing or independent accounting ledger.
- No live provider tracking unless a future approved integration supports it.
- No separate native mobile application.
- No implementation, schema changes, migrations, production health-data access, or external health-data sharing authorized by this decision.

## 18. Open questions for later design

1. Which properties offer on-site first aid, clinics, wellness services, or external referrals?
2. Which medical and wellness service categories are in scope for the pilot?
3. Which providers are currently contracted or approved, and how are their credentials verified?
4. What emergency procedures, contact numbers, and manual fallback processes apply at each property?
5. Which staff roles may record, view, or coordinate sensitive requests?
6. What minimum data is operationally necessary for each request category?
7. What guest notices, consent, lawful basis, and provider-disclosure rules apply?
8. What health-data retention and deletion rules apply by jurisdiction?
9. Are any regulated clinical services delivered on property, and who is professionally accountable?
10. What insurance information, if any, may be recorded and verified?
11. Which services are complimentary, chargeable, third-party billed, or eligible for folio posting?
12. What provider response targets and escalation rules are required?
13. Which guest-facing service requests should be available through the browser portal?
14. What reporting suppression thresholds and privacy safeguards are required?
15. Which local laws, licensing requirements, emergency obligations, and healthcare privacy rules apply?

## 19. Approval boundary

This decision approves the Guest Medical & Wellness Services capability and its functional boundaries only. It does **not** authorize implementation, schema changes, migrations, production health-data access, clinical record collection, medical advice or decisions, emergency dispatch integrations, insurance integrations, payment processing, or external health-data sharing. Those require separate technical, legal, privacy, security, clinical, accounting, and operational review and explicit approval.
