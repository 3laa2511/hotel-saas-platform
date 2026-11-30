# 0065 — Guest Accessibility & Special Assistance Management

**Status:** Approved product decision  
**Product:** Hotel SaaS Platform  
**Operating model:** One operating company managing a portfolio of properties  
**Application:** One responsive Web Application for desktop, tablet, and mobile browsers. No separate native mobile application.

## 1. Purpose and scope

Coordinate accessibility information, reasonable guest assistance requests, and the readiness of relevant facilities and services across the company's managed properties.

The module helps guests communicate practical access requirements before and during a stay and helps property teams coordinate appropriate assistance. It is an operational service-management capability, not a medical record, diagnostic system, or substitute for legal accessibility assessments and certified inspections.

## 2. Operating model

- Head Office establishes company-wide accessibility service standards, minimum information requirements, and oversight.
- Each property maintains its own accessibility features, room/facility information, equipment availability, and assistance workflows.
- Property teams execute guest assistance within their roles and available resources.
- Central teams may oversee service readiness, unresolved requests, and portfolio-level improvement plans within approved access scopes.
- Property-specific differences must be represented accurately; the system must not claim a feature exists at a property unless it has been verified and maintained.
- Access to guest-specific requirements is restricted to employees who need the information to fulfil the service.

## 3. Accessibility features and property capability catalogue

- Maintain a structured catalogue of accessibility-related features by property, building, floor, room, route, venue, and service area.
- Support configurable feature categories such as step-free access, ramps, lifts, accessible bathrooms, door widths, grab rails, visual alerts, hearing assistance, accessible parking, adapted recreation facilities, and accessible transport.
- Record feature descriptions, measurements or specifications where verified, operating limitations, inspection date, evidence, and responsible department.
- Distinguish verified features from unverified descriptions, planned improvements, temporary outages, and unavailable features.
- Allow property teams to update feature availability when maintenance, renovation, or temporary closures affect access.
- Link facility and equipment defects to Facilities & Energy Management, Asset & Maintenance Management, or the relevant authoritative module.
- Do not infer accessibility suitability from a generic room or facility label.

## 4. Guest accessibility profile and preferences

- Allow authorized staff to record practical assistance preferences and accessibility requirements when voluntarily provided by the guest and necessary for service delivery.
- Examples may include step-free route preference, mobility assistance, accessible room features requested, communication format, visual or hearing assistance, or help with luggage.
- Avoid asking for a diagnosis or medical history when a practical service requirement is sufficient.
- Distinguish a guest's stated requirement from staff observations and from verified property capabilities.
- Allow guests to review or update their preferences through approved Guest Portal workflows where available.
- Store only the minimum necessary details, for the minimum approved period, with clear purpose and access controls.
- Do not assume a permanent disability or condition based on a single stay or request.
- Do not use accessibility information for marketing segmentation, pricing discrimination, or unrelated profiling.

## 5. Reservation and room suitability coordination

- Link accessibility requests to the relevant guest and reservation when necessary.
- Allow staff to compare guest-stated requirements with verified room and facility features.
- Display clear feature descriptions and limitations to authorized reservation and front-office staff.
- Support recording a requested room feature, the confirmed allocation, and any unresolved mismatch.
- Do not automatically promise or confirm a room as suitable solely because a generic accessibility tag matches.
- A room assignment or change remains governed by Reservations & Front Office.
- Room readiness and cleaning remain governed by Housekeeping; defects remain with Maintenance.
- If the requested feature is unavailable, require staff to record the limitation and communicate it through an approved guest channel rather than silently substituting a different room.

## 6. Assistance request management

- Support guest requests before arrival, at check-in, during the stay, at checkout, and for approved events or facilities.
- Requests may include wheelchair assistance, help navigating the property, luggage assistance, accessible transport coordination, communication support, or other configurable non-clinical assistance.
- Capture request type, requested time, location, priority, responsible team, assigned staff, status, and completion evidence where appropriate.
- Support request states such as received, reviewed, scheduled, assigned, in progress, awaiting guest, fulfilled, unavailable, cancelled, and escalated.
- Allow multiple departments to coordinate while maintaining one accountable request owner.
- Record changes, reassignment, delays, and reasons.
- Do not treat a request as fulfilled merely because it was assigned.
- Urgent medical or emergency needs must follow the property's emergency procedures and qualified emergency services; this module does not perform medical triage or emergency dispatch.

## 7. Equipment and assistance resources

- Support a property-level catalogue of assistive equipment and resources, such as wheelchairs, mobility aids, hearing-assistance devices, visual aids, portable ramps, or other approved equipment.
- Record equipment availability, location, condition, responsible custodian, inspection status, cleaning requirements, and maintenance status.
- Equipment ownership and financial asset records remain in Asset Management; stock items and consumables remain in Inventory.
- Support reservation or allocation of limited equipment to a guest/request with issue and return records.
- Prevent the same available unit from being allocated to conflicting active requests.
- Record equipment handover, return, damage, cleaning, quarantine, and unavailability.
- Do not assume the company provides every type of assistive device or that equipment is medically certified.
- Where a qualified external provider is required, use Partner & Vendor Management and approved procurement/legal processes.

## 8. Staff coordination and service readiness

- Route assistance tasks to authorized departments such as Front Office, Housekeeping, Facilities, Transportation, Security, Guest Relations, and Recreation.
- Provide staff with only the operational details needed to deliver the requested assistance.
- Support pre-arrival readiness checks for agreed room features, routes, equipment, and scheduled assistance.
- Allow supervisors to review incomplete tasks and escalate unresolved requests.
- Training and competency records remain in Learning, Training & Employee Development.
- Staffing schedules and attendance remain in HR.
- Do not create a parallel employee profile or staff training record in this module.

## 9. Guest communication and service recovery

- Communicate confirmed arrangements, limitations, delays, and alternatives through approved channels.
- Record communication references and relevant acknowledgements where available.
- Avoid disclosing sensitive accessibility details to unrelated recipients or in insecure notifications.
- If a request cannot be fulfilled, route the issue to Guest Relations & CRM and, where appropriate, Guest Complaint & Service Recovery Management.
- Guest identity, communication preferences, and interaction history remain authoritative in CRM.
- Survey feedback remains in Guest Feedback Surveys & Voice of the Guest.
- Do not automatically offer compensation, change reservations, or alter folios as a result of an accessibility request.

## 10. Incidents, safety, and compliance

- Allow staff to link an accessibility-related incident, hazard, or safety concern to Security & Safety Management without duplicating its incident record.
- Route building or equipment barriers to Facilities, Maintenance, or Quality Management as appropriate.
- Record accessibility improvement actions and evidence of completion.
- Legal Affairs & Contract Management and Government Relations & Regulatory Compliance own legal interpretations, formal obligations, licences, and regulator correspondence.
- Do not represent a property as legally compliant or certified based only on self-reported feature records.
- Applicable accessibility standards, local law, and inspection requirements must be validated by qualified professionals for each jurisdiction.

## 11. Reporting and dashboards

Provide permission-aware reports for:
- Verified accessibility features by property and facility.
- Feature verification dates and overdue reviews.
- Temporary outages and unavailable facilities/equipment.
- Guest assistance requests by type, property, department, status, and period.
- Request fulfilment, delay, cancellation, and escalation trends.
- Equipment availability, utilization, condition, and maintenance.
- Room suitability mismatches and unresolved pre-arrival requests.
- Accessibility-related complaints and linked quality improvements.
- Portfolio-level readiness gaps and improvement progress.

Reports should use aggregate or de-identified data wherever guest identity is not needed. Business Intelligence & Executive Reporting owns official KPI definitions and consolidated reporting.

## 12. Integrations and source-of-truth boundaries

| Domain | Authoritative module |
|---|---|
| Guest identity, preferences, and relationship history | Guest Relations & CRM |
| Reservations, room inventory, and room assignment | Reservations & Front Office |
| Guest-facing requests and self-service | Guest Portal & Digital Concierge |
| Room cleaning and readiness | Housekeeping & Room Readiness |
| Facilities, building features, and utilities | Facilities & Energy Management |
| Equipment maintenance and asset register | Asset & Maintenance Management |
| Consumables and stock | Inventory & Warehouse Management |
| Transport vehicle and trip allocation | Transportation & Fleet Management |
| Staff identity, skills, and training | HR and Learning & Training |
| Guest complaints and recovery cases | Guest Complaint & Service Recovery Management |
| Safety incidents and investigations | Security & Safety Management |
| Formal quality findings and CAPA | Quality Management & Standards |
| Legal obligations and regulatory interpretation | Legal Affairs and Government Relations |
| Approved external providers | Partner & Vendor Relationship Management |
| Official KPI definitions and reporting | Business Intelligence & Executive Reporting |

This module owns accessibility capability descriptions, guest assistance requests, request coordination, and assistive-equipment allocation references. It must not duplicate source records owned by the modules above.

## 13. Permissions, privacy, and audit

- Enforce authorization server-side for all views, actions, exports, and integrations.
- Apply least privilege, property scope, and purpose-based access to guest-specific accessibility information.
- Treat accessibility and health-adjacent information as sensitive and restrict it accordingly.
- Avoid recording diagnosis, medical history, disability certificates, or identity documents unless a separately approved legal and operational need exists.
- Provide clear notices explaining why information is requested, who can access it, and how long it is retained.
- Support correction, review, and deletion or restriction under approved privacy procedures, subject to legal retention obligations.
- Log access to sensitive guest requirements and changes to critical assistance arrangements where required.
- Do not expose sensitive information in general dashboards, broad staff announcements, or unsecured notifications.
- Do not make automated eligibility, pricing, room allocation, or service-denial decisions based on disability or accessibility information.

## 14. User experience and delivery

- All accessibility catalogue, request, coordination, equipment, and reporting workflows are part of the same responsive Web Application.
- Guest-facing preference and request experiences may use the existing Guest Portal & Digital Concierge.
- Support desktop, tablet, and mobile browsers, Arabic/English, RTL/LTR, keyboard navigation, readable typography, and accessible controls.
- No separate iOS/Android app, native app, or app-store distribution is planned.

## 15. Explicit exclusions

- A clinical or medical record system, diagnosis, triage, treatment, or prescription workflow.
- A substitute for emergency services or certified accessibility inspections.
- Legal certification or automatic claims of regulatory compliance.
- Duplicate guest CRM, reservation, housekeeping, maintenance, asset, inventory, or transport records.
- Unnecessary collection of medical diagnoses, certificates, or sensitive identity documents.
- Automated decisions that deny service, change pricing, or discriminate based on disability or accessibility needs.
- Unapproved external assistive-service providers or integrations.
- A separate native mobile application.

## 16. Open decisions for later validation

- Which accessibility feature catalogue and measurement standards should be used?
- Which properties and facilities should be surveyed first, and who verifies each feature?
- What accessibility information should be mandatory, optional, or not collected?
- Which guest preferences should be retained across stays, and for how long?
- Which assistance request types and service targets should be standardized?
- Which equipment types will each property provide, and what inspection/cleaning standards apply?
- Which roles may view sensitive guest requirements and approve equipment allocation?
- How should the company validate room suitability and communicate limitations?
- Which local accessibility laws, standards, and professional assessments apply?
- Which external providers or integrations, if any, are required?
- What portfolio-level readiness and service KPIs should be adopted?

These remain open; this decision does not invent legal standards, medical policies, equipment availability, service targets, or provider commitments.

## 17. Approval boundary

This document approves the product scope and operating boundaries only. It does **not** authorize implementation, database schema changes, migrations, production guest-data access, external provider integrations, or deployment. Those require separate planning, review, and explicit approval.
