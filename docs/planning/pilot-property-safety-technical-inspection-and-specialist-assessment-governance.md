# Pilot Property Safety, Technical Inspection & Specialist Assessment Governance

**Status:** Approved product-design decision  
**Decision date:** 2026-11-30  
**Applies to:** Pilot-property room and physical-environment surveys, recurring inspections, defect triage, and specialist assessments  
**Related decisions:** 0004 (approval governance), 0015 (asset and maintenance), 0019 (housekeeping and room readiness), 0021 (security and safety), 0022 (reservations and front office), 0026 (facilities and energy), 0038 (government relations and regulatory compliance), 0045 (information security and privacy), 0117 (physical inventory verification), 0118 (condition and defect reporting), and the Pilot Survey Issue Management Workflow and Severity/Priority Matrix.  
**Product surface:** One responsive browser-based Web Application; no native mobile application.  
**Scope boundary:** Governance and workflow design only. No implementation, schema, migration, production Supabase change, deployment, field inspection, or launch is authorized.

## 1. Purpose

Establish who may perform, document, review, and approve different types of property inspections, and when a qualified specialist or competent external party is required.

The platform must distinguish:
- A routine visual observation by trained property staff.
- A functional check that staff are authorized and competent to perform.
- A technical inspection requiring a suitably qualified person.
- A specialist test, certification, statutory inspection, or authority assessment.
- An operational acceptance decision made by the authorized property role.

Recording that an inspection occurred is not proof that an asset, system, room, or building is safe, compliant, or fit for use.

## 2. Governing principles

1. **Competence before convenience:** inspection permissions depend on demonstrated role competence, training, authorization, equipment, and applicable requirements—not simply a user's department or job title.
2. **No unsupported certification:** the system must not label an item safe, compliant, certified, or approved unless the required evidence and authorized sign-off exist.
3. **Observation is not diagnosis:** ordinary surveyors record facts and visible symptoms; they must not make engineering conclusions outside their competence.
4. **Safety overrides workflow:** urgent hazards are escalated immediately under property emergency procedures, without waiting for a platform record, quote, or approval.
5. **Independent review where needed:** high-risk work and specialist conclusions require review by an appropriately competent person independent of the work where policy or risk demands it.
6. **Source-of-truth ownership:** technical departments own their inspection and maintenance records; the survey issue record links to them rather than creating duplicate technical records.
7. **Evidence and traceability:** every inspection, assessment, test, finding, restriction, approval, and release must have an attributable history.
8. **No presumed jurisdiction:** legal requirements, inspection frequencies, licensing, certification formats, and retention periods must be confirmed for the pilot property's actual jurisdiction and systems.

## 3. Inspection and assessment classes

| Class | Description | Typical authorized performer | Permitted conclusion |
|---|---|---|---|
| A — Routine visual observation | Non-invasive visual check for obvious condition or presence/absence. | Trained property/survey staff within assigned scope. | Record observed facts, not technical safety certification. |
| B — Basic operational check | Simple operation using approved instructions and safe procedures. | Staff specifically trained and authorized for that equipment/task. | Record pass/fail/limited result within the approved checklist. |
| C — Technical inspection | Technical condition assessment requiring relevant trade or engineering competence. | Qualified/competent maintenance or facilities personnel. | Technical findings within documented competence and authorization. |
| D — Specialist test or certification | Test requiring specialist equipment, accredited/authorized provider, licensed professional, or statutory competence where applicable. | Approved specialist or competent external provider. | Signed report/certificate within the provider's verified scope. |
| E — Authority or independent assessment | Inspection, approval, or certification by a competent regulator, authority, independent assessor, or other legally required party. | Relevant authority or accepted independent party. | Formal outcome within the authority's remit. |

A class is a governance category, not a claim that a particular legal license or accreditation exists. The pilot owner must validate local requirements and the competency model before operational use.

## 4. Role and authorization model

The pilot property should maintain an approved inspection responsibility matrix. It must identify:
- Inspection category and relevant system/asset.
- Required inspection class (A–E).
- Permitted performer roles and required competency evidence.
- Required tools, test equipment, and safe operating procedure.
- Whether a second reviewer, specialist report, or authority certificate is mandatory.
- Who may accept findings and authorize operational release.
- Escalation route and out-of-hours contact.

Suggested role boundaries:

### Surveyor / room-inspection staff
May perform approved Class A observations and only those Class B checks for which they have explicit training and authorization. They may report defects and capture safe, necessary evidence. They may not open electrical panels, dismantle equipment, access unsafe spaces, test gas systems, certify fire systems, or perform structural diagnosis unless separately qualified and authorized.

### Housekeeping staff
May perform assigned cleanliness, presentation, presence/absence, and approved room-readiness checks under Housekeeping (0019). They may report leaks, damaged fixtures, unusual smells, electrical concerns, or hazards, but those reports must be routed to the appropriate technical or safety owner. A housekeeping-ready status is not a technical safety certificate.

### Maintenance and facilities personnel
May perform technical tasks and inspections within their documented competence, training, authorization, and equipment scope. A maintenance job completion does not automatically constitute independent verification or statutory certification.

### Safety / security personnel
May coordinate immediate protective response, incident handling, access control, and safety escalation within their training and authority. They do not replace licensed technical specialists where such specialists are required.

### Specialist provider / qualified engineer / external inspector
Must have identity, organization, relevant qualifications or authorization, scope, validity dates where applicable, and evidence reviewed before being accepted for a controlled specialist task. The platform must not infer competency solely from a supplier account or uploaded document.

### Property manager / designated operational approver
May accept operational consequences and coordinate restrictions/release within delegated authority. This role cannot override a mandatory technical certificate, legal requirement, or unresolved critical safety finding.

### Platform Super Admin
May administer platform configuration and access controls, but does not acquire property-level technical competence or authority to certify a building system.

## 5. Technical domain routing and example inspection boundaries

The final inspection class must be set by the pilot responsibility matrix after review of actual systems and applicable requirements.

| Domain | Routine staff may report | Technical/specialist ownership examples |
|---|---|---|
| Electrical | Visible damage, exposed parts, burning smell, damaged switches, missing covers, power outage symptoms. | Electrical isolation, panel inspection, testing, protective devices, earthing, wiring, certification: competent electrical personnel or required specialist. |
| Plumbing and drainage | Visible leak, blockage symptoms, low flow, unusual odour, visible damage. | Pressure tests, concealed pipe diagnosis, water-system integrity, specialist treatment or regulated testing where required. |
| Gas and fuel systems | Smell or suspected leak reported as an emergency; visible damage from a safe distance. | Leak testing, installation, repair, commissioning, and certification: authorized gas specialist under local requirements. Staff must not investigate by operating switches or creating ignition sources. |
| Fire detection and alarm | Visible damage, obstruction, fault indicator, missing signage, reported alarm issue. | Device testing, panel configuration, cause-and-effect, commissioning, maintenance, and certification: competent fire-system specialist as required. |
| Fire doors and emergency egress | Visible obstruction, damage, closure problem, missing signage. | Fire-door performance, ratings, installation, smoke seals, hardware and egress compliance: competent specialist/authority where required. |
| Structure, ceilings, balconies and guardrails | Cracks, movement, sagging, corrosion, loose components, water ingress, visible damage. | Structural adequacy, load capacity, anchorage, guardrail integrity, and engineering conclusions: qualified structural/building professional. |
| HVAC and ventilation | Unusual noise, no airflow, visible filter condition if accessible under procedure, condensation. | Refrigerant systems, electrical controls, ventilation performance, indoor environmental measurements and specialist commissioning: competent HVAC provider. |
| Lifts and lifting equipment | Report abnormal noise, stoppage, door issues, entrapment, visible damage from safe location. | Inspection, rescue, repair, load testing, statutory certification: authorized lift contractor/inspector and emergency procedures. |
| Water quality and drinking-water equipment | Record dispenser condition, filter label/date, supply interruption, unusual appearance/odour without declaring potability. | Sampling, laboratory analysis, disinfection validation, treatment-system assessment: competent water-quality provider under approved protocol. |
| Kitchen and food-service equipment | Visible damage, temperature display, cleanliness concern, abnormal operation. | Gas/electrical repair, calibration, extraction/fire suppression and food-safety verification by competent roles. |
| Windows, glazing and access hardware | Visible cracks, damaged handles, failed seals, loose hardware, difficulty operating. | Safety glazing, anchorage, fall protection, load performance and specialist repair: competent glazing/building professional. |
| Pools, spas and recreational facilities | Visible hazards, missing barriers/signage, obvious equipment faults. | Water chemistry, microbiological testing, electrical safety, plant operation and required lifeguard/safety provisions: appropriately competent personnel. |

The examples are not an exhaustive technical checklist and do not assert that all listed systems exist at the pilot property.

## 6. Specialist/provider qualification and scope verification

Before assigning a Class D task, the responsible department should verify and record, as applicable:
- Provider legal/business identity and named responsible person.
- Relevant trade qualification, professional registration, license, accreditation, or authorization where required.
- Scope and limitations of the qualification or accreditation.
- Validity/expiry and issuing body, where applicable.
- Insurance and contractual requirements where approved policy requires them.
- Conflict-of-interest or independence requirements.
- Equipment calibration status where the test depends on calibrated instruments.
- Approved method, standard, and version where applicable.
- Whether subcontracting is permitted and how subcontractor competence is checked.

A supplier's general approval does not automatically authorize every specialist service. Qualification must match the specific system, task, property, and applicable requirements.

Procurement and Supplier Management (0016) owns supplier onboarding and commercial controls; Legal (0035) reviews contractual/legal requirements; the relevant technical owner confirms technical suitability; Government Relations and Regulatory Compliance (0038) tracks authority-facing obligations where applicable. Finance (0023) remains authoritative for commitments and payments.

## 7. Inspection request and execution workflow

A specialist inspection or technical assessment should follow this lifecycle:

1. **Need identified:** survey observation, maintenance finding, planned schedule, incident, certificate expiry, or authority requirement creates a request.
2. **Scope defined:** asset/system/location, reason, inspection class, requested outcome, access constraints, urgency, and required evidence are documented.
3. **Competence determined:** responsible technical owner confirms required skills, provider type, independence, and applicable authorization.
4. **Provider/person assigned:** qualifications and scope are checked before work is assigned.
5. **Access and safety planned:** permits, isolation, guest protection, occupied-room access, escort, and safe work arrangements are handled under property policy.
6. **Inspection performed:** only within approved scope and safe method.
7. **Findings submitted:** report records methods, limitations, measurements, results, observations, defects, and recommended actions.
8. **Technical review:** authorized internal reviewer checks completeness, scope, evidence, and required certification.
9. **Corrective work linked:** defects create or link to authoritative maintenance/facilities/safety work records.
10. **Verification and acceptance:** required retest, independent assessment, certificate, and operational release are completed by authorized roles.
11. **Record closed or scheduled:** the inspection event is closed with evidence, or follow-up actions and next due date remain open.

Urgent findings bypass routine sequencing for immediate protective action, while the formal record is completed afterward.

## 8. Evidence and report requirements

An inspection record should capture, where relevant:
- Property, building, floor, room, asset, and unique equipment reference.
- Inspection class, category, scope, and reason.
- Performer identity, organization, role, competency/authorization reference, and verification status.
- Inspection date/time, time zone, and location.
- Procedure/method and version, applicable standard reference if verified, and equipment used.
- Test equipment identifier and calibration evidence where relevant.
- Observations, readings, measurements, tolerances, and units.
- Pass/fail/limited/not-tested/not-applicable outcomes, with reasons.
- Scope limitations, inaccessible components, assumptions, and excluded work.
- Defects, risk severity, priority, immediate controls, and linked corrective actions.
- Report, signed certificate, photos, attachments, and issuer details.
- Reviewer identity, review outcome, acceptance conditions, and next due date where approved.

A blank checklist, unsigned report, supplier invoice, or staff checkbox must not be treated as a specialist certificate.

Evidence must be authentic, attributable, legible, linked to the inspected asset/location, and versioned. The system should preserve original submitted reports and record later corrections as new versions or amendments.

## 9. Certificate and inspection schedule management

Where a certificate, inspection, or recurring test is required or adopted by approved property policy, record:
- Covered system, asset, area, or equipment.
- Issuing organization/person and verified authority/scope.
- Certificate/report identifier and issue date.
- Valid-from and expiry/next-due date, if the document defines them.
- Conditions, limitations, exclusions, and outstanding recommendations.
- Evidence file and verification/review status.
- Reminder/escalation owner and required follow-up action.

Do not invent inspection intervals, expiry periods, or statutory schedules. Use dates and frequencies from verified law, authority instructions, manufacturer requirements, specialist advice, or formally approved property policy.

An expired, missing, disputed, or unverifiable certificate should be visibly flagged for review. The platform must not automatically declare the system unsafe or safe solely from an expiry date; the responsible technical/safety authority determines the appropriate protective and operational action.

## 10. Findings, restrictions, and release

Inspection outcomes may include:
- Satisfactory within stated scope.
- Satisfactory with observations/recommendations.
- Defect identified.
- Failed test.
- Limited inspection / conditional result.
- Not tested or inaccessible.
- Specialist/authority follow-up required.
- Report rejected as incomplete or out of scope.

A satisfactory result applies only to the inspected scope, method, time, and stated limitations. It must not imply that uninspected components or the whole building are certified.

Room/area restriction and release are separate operational decisions:
- Reservations / Front Office (0022) owns room availability and reservation decisions.
- Housekeeping (0019) owns housekeeping status and readiness.
- Maintenance (0015), Facilities (0026), and Security & Safety (0021) own their technical/safety source records.
- An authorized operational role records the restriction scope, reason, effective time, review condition, and release authority.
- Release requires all applicable corrective work and specialist/authority conditions to be satisfied and accepted by the responsible authority.

No inspection pass automatically reopens a room, clears a reservation block, or marks housekeeping readiness.

## 11. Independence, conflicts, and quality assurance

For high-risk or controlled inspections, the property may require the reviewer to be independent of the person/provider who performed the work. Independence requirements should be based on risk, applicable law, contract, and approved policy.

The governance process should detect and record:
- Self-review or self-approval where prohibited.
- Undeclared subcontracting.
- Expired or out-of-scope credentials.
- Missing calibration evidence where required.
- Incomplete or altered reports.
- Unresolved conflicts of interest.
- Repeated failures, recurring defects, or inconsistent results.

An inspection report may be returned for clarification or rejected as insufficient, but the original submission and reason for rejection must remain in the audit history.

## 12. Safety, privacy, and access control

- Follow approved permit-to-work, lockout/isolation, working-at-height, confined-space, hot-work, electrical, chemical, and other safe-work procedures where applicable. This document does not define technical operating instructions.
- Do not ask unqualified employees to perform hazardous tests or repairs.
- Coordinate access to occupied rooms with authorized property staff and respect guest privacy.
- Capture only evidence necessary for the inspection; avoid identifiable guest data, personal belongings, identity documents, access credentials, or unrelated room details.
- Restrict specialist reports and attachments by property, role, and sensitivity.
- Do not store passwords, access codes, cryptographic keys, or other secrets in inspection reports.
- Record incidents and near misses through the appropriate Safety/Security (0021) workflow.

## 13. Escalation and unresolved findings

The pilot property must define named contacts and escalation coverage for:
- Immediate life-safety concerns.
- Electrical, gas, fire, structural, lift, water-quality, and other specialist-critical findings present at the property.
- Failed or overdue mandatory inspections, where applicable.
- Unavailable or unqualified providers.
- Disputed reports or conflicting technical opinions.
- Work that cannot be completed while a room or facility remains in use.

If the responsible specialist or reviewer is unavailable, the issue remains open and visible with an interim owner and escalation path. The system must not downgrade severity, mark a certificate as valid, or close an issue merely because no provider is available.

## 14. Governance and reporting

Before pilot use, approve:
- The actual system/asset register and which inspection domains exist.
- Inspection class and competence requirements for each domain.
- Internal roles and named technical/safety approvers.
- External provider qualification and verification rules.
- Applicable legal/authority obligations and source evidence.
- Recurring inspection schedule and expiry ownership, where applicable.
- Room/area restriction and release authority.
- Required independent review and evidence retention.
- Emergency and out-of-hours escalation arrangements.

Business Intelligence (0043) may report inspection completion, upcoming/overdue due dates, missing or expired evidence, failed inspections, unresolved specialist recommendations, repeat defects, provider performance, and restricted rooms/areas. KPI definitions and calculations remain owned by BI; no thresholds are implied here.

## 15. Pilot acceptance considerations

Before operational adoption, confirm that:
- Each inspection type is mapped to an authorized role and class.
- Staff can distinguish observation from technical diagnosis and certification.
- Specialist credentials and scope can be reviewed and recorded.
- Inspection evidence is linked to the correct asset, room, and source module.
- Failed, limited, and unverified results remain visible and actionable.
- Emergency escalation does not depend on normal workflow completion.
- Room restrictions and release require authorized operational decisions.
- Certificates, next-due dates, and reminders are based on verified requirements.
- Staff have training and a manual fallback for platform unavailability.

These are governance acceptance criteria, not evidence that inspections have occurred or that any property is safe or compliant.

## 16. Explicit exclusions and authorization boundary

This decision does not authorize:
- Technical inspection, testing, repair, fieldwork, or certification.
- Any claim of legal, fire, electrical, structural, gas, lift, accessibility, or water-quality compliance.
- Numeric inspection intervals, statutory periods, or SLA targets not separately verified and approved.
- Database schemas, migrations, application code, automations, integrations, or production Supabase changes.
- Changes to live room availability, reservations, maintenance records, payments, or accounting.
- Production deployment or pilot launch.

All user-facing and staff-facing capabilities remain within the single responsive browser-based Web Application, usable on desktop, tablet, and mobile browsers. No separate native Android or iOS application is in scope.
