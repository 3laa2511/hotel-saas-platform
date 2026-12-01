# 0033 — Sustainability and Environmental Management

**Status:** Approved  
**Decision date:** 2026-11-30  
**Project:** Hotel SaaS Platform  
**Scope:** One operating company managing multiple properties  
**Interface model:** One responsive Web Application; no separate native mobile app

## 1. Decision

The platform will include a centralized **Sustainability & Environmental Management** module. Head Office defines sustainability strategy, environmental objectives, measurement methodologies, reporting standards, and portfolio oversight. Each property records consumption and environmental activity, implements approved initiatives, and manages local improvement plans.

The module must support different property types, sizes, climates, services, and available measurement infrastructure. It must distinguish measured data from estimates and calculated indicators, document methodologies and assumptions, and avoid unsupported claims about environmental performance or certification.

## 2. Environmental objectives and programmes

- Maintain company-wide and property-level sustainability policies, objectives, targets, and initiatives.
- Support goals by period, property, resource, department, facility, and environmental topic.
- Define baseline periods, target values, units, calculation methods, accountable owners, milestones, and review cadence.
- Support initiatives for energy efficiency, water conservation, waste reduction, food waste, responsible procurement, biodiversity, and emissions reduction where relevant.
- Allow local initiatives within central policy and approval boundaries.
- Track planned, approved, in-progress, completed, paused, and cancelled initiatives with reasons and evidence.
- Record expected benefits separately from verified actual outcomes.
- Preserve target and methodology versions so historical reporting remains reproducible.

## 3. Resource consumption and metering

- Reuse Facilities & Energy Management as the source of truth for utility meters, readings, consumption calculations, tariffs, and utility bills.
- Support electricity, water, gas, fuel, cooling/heating, and other relevant resource categories through linked records.
- Allow property and department allocation views using documented allocation methods; avoid double-counting shared meters or consumption.
- Distinguish direct meter readings, imported readings, supplier-bill values, estimates, and derived calculations.
- Track data quality, missing periods, meter replacement, rollover, multipliers, and corrections through the owning Facilities workflow.
- Do not independently edit or duplicate the Facilities meter ledger from this module.
- Where submeter coverage is incomplete, allow documented estimates with confidence/quality labels rather than presenting them as measured facts.

## 4. Greenhouse gas emissions and carbon footprint

- Support configurable emissions inventories and calculations for relevant scopes and source categories, subject to a methodology approved by the company.
- Potential source categories may include purchased electricity, stationary/mobile fuel, refrigerants, water/wastewater, waste treatment, purchased goods/services, business travel, and outsourced activities when data and methodology justify inclusion.
- Record activity data, unit, period, property, source reference, emissions factor, factor source/version, geography, calculation method, assumptions, and uncertainty or data-quality rating where available.
- Distinguish direct measurements, supplier-specific factors, location-based calculations, market-based calculations, and estimates where applicable.
- Store emissions factors with effective dates, provenance, units, and version history; never silently replace factors in historical reports.
- Support organizational and property-level consolidation with documented boundaries and allocation rules.
- Do not claim completeness, carbon neutrality, net-zero status, or compliance with a reporting framework unless independently supported and formally approved.
- Avoid double counting emissions across shared facilities, corporate operations, and properties.

## 5. Water management

- Track water consumption and intensity using Facilities meter records and approved allocation methods.
- Support initiatives for leak reduction, efficient fixtures, irrigation, linen reuse, pool/spa operations, and water reuse where relevant.
- Record water-source categories and discharge/reuse information only when reliable data is available.
- Support anomaly and target alerts as advisory indicators, not automatic control of building systems.
- Track water-quality testing or regulatory evidence through the relevant safety/facilities process, linking records without duplicating them.
- Compare properties using documented normalization factors such as occupied room nights, guests, area, or service volume where appropriate.

## 6. Waste, recycling, and circular practices

- Track waste categories such as general, recyclable, organic/food, glass, paper/cardboard, plastics, oils, electronic, hazardous, and other locally relevant streams.
- Record quantities, units, measurement method, period, property, source, destination/treatment route, service provider, and supporting evidence.
- Distinguish weighed quantities, vendor-reported quantities, container estimates, and calculated values.
- Track recycling, reuse, composting, donation, recovery, and disposal with clear definitions.
- Link waste collection providers and contracts to Procurement & Supplier Management.
- Coordinate food waste and kitchen waste initiatives with Food & Beverage and Inventory without duplicating recipe, stock, or waste ledgers.
- Hazardous waste handling must follow applicable local law and approved specialist procedures; this module is not a substitute for licensed waste management.

## 7. Food waste and responsible consumption

- Link food waste indicators to F&B production, buffet, kitchen, banquet, and inventory records where available.
- Support configurable categories such as preparation waste, spoilage, overproduction, plate waste, and returned food, where operationally measurable.
- Track prevention initiatives, donation/reuse where legally permitted, and verified disposal/recovery routes.
- Keep quantities and costs traceable to the owning F&B or inventory records.
- Support purchasing initiatives for local, seasonal, certified, or lower-impact products only where evidence and supplier data support the classification.
- Do not assume a specific food-waste measurement standard or donation permission.

## 8. Sustainable procurement and supplier evidence

- Define configurable sustainability criteria for procurement categories and supplier assessments.
- Link supplier certifications, declarations, product evidence, packaging information, and environmental questionnaires to Procurement & Supplier Management and Document Management.
- Track approved sustainable alternatives, reusable/recyclable packaging, repairability, durability, and lifecycle considerations where relevant.
- Distinguish supplier claims from independently verified evidence.
- Do not automatically reject or approve suppliers or purchase orders based only on an unverified sustainability label.
- Finance and Procurement remain the owners of purchase commitments, invoices, and accounting values.

## 9. Property initiatives and operational engagement

- Maintain a portfolio of local sustainability initiatives with owners, schedules, budgets or resource needs, dependencies, and evidence.
- Support staff awareness and training through Learning & Training Management.
- Link guest-facing initiatives, such as linen reuse or waste-reduction communication, to Guest Relations/CRM and approved property procedures.
- Record participation and outcomes without unnecessary personal tracking.
- Coordinate energy/facility changes with Facilities & Energy Management, Asset & Maintenance, IT, Procurement, and Security & Safety as appropriate.
- Any physical equipment control or building automation remains in its dedicated control system; this module records governance and results rather than directly operating equipment.

## 10. Environmental compliance and certifications

- Maintain a register of applicable permits, obligations, environmental inspections, reporting deadlines, and evidence, once jurisdiction and applicability have been confirmed.
- Track environmental certifications, assessment programmes, validity periods, audit findings, renewals, and corrective actions.
- Link controlled certificates and evidence to Document Management and related findings to Quality Management & Standards.
- Record the issuing body, scope, covered properties, effective/expiry dates, status, and verification source.
- Distinguish internal goals, voluntary frameworks, legal obligations, and third-party certifications.
- Do not assert compliance or certification based solely on a self-assessment or uploaded document.

## 11. Reporting, indicators, and dashboards

Provide central and property dashboards for:
- Electricity, water, fuel, and other resource consumption.
- Consumption intensity per occupied room night, guest, area, meal, or other documented operational denominator.
- Greenhouse gas emissions by source, scope, property, and reporting period where methodology supports it.
- Waste generation, diversion, recycling, reuse, and food-waste indicators.
- Progress against environmental objectives and initiatives.
- Data completeness, measurement quality, estimated versus measured values, and overdue submissions.
- Utility cost and environmental metrics with Finance/F facilities source references.
- Supplier evidence and sustainable procurement indicators.
- Certification, inspection, and environmental obligation status.

Every KPI must have a documented definition, unit, boundary, source, calculation, denominator, exclusions, and methodology version. Comparisons must account for property type, occupancy, climate, facilities, and service mix where material. Missing data must not be presented as zero consumption or successful performance.

## 12. Governance, approvals, and audit

- Head Office Sustainability owns corporate methodology, objectives, reporting rules, and portfolio oversight.
- Property management owns local data submissions, implementation, and operational improvement plans.
- Department owners are accountable for relevant resource and waste initiatives.
- Changes to baselines, emissions factors, allocation methods, targets, and reported historical values require controlled approval and audit.
- Use the central approval workflow framework for budgets, exceptions, and policy-sensitive decisions.
- Preserve data provenance, source records, calculation versions, evidence, approvals, and corrections.
- Provide role-based access to commercially sensitive utility, supplier, and property performance information.

## 13. Integrations and ownership boundaries

- **Facilities & Energy Management:** meters, utility readings, bills, consumption, and facility initiatives.
- **Finance & Accounting:** utility costs, budgets, investments, and financial reporting.
- **Procurement & Supplier Management:** supplier evidence, contracts, purchasing criteria, and vendor performance.
- **Inventory & Warehouse:** stock and waste references where relevant; inventory remains the stock source of truth.
- **Food & Beverage:** food production, buffet, kitchen waste, and food-service consumption.
- **Laundry & Linen:** linen reuse, wash cycles, and water/energy improvement initiatives.
- **Housekeeping:** linen reuse and cleaning-material initiatives.
- **Asset & Maintenance:** equipment upgrades, repairs, and lifecycle improvements.
- **Quality Management & Standards:** environmental audits, non-conformities, and corrective actions.
- **Learning & Training:** staff awareness and environmental training.
- **Document Management:** certificates, permits, supplier evidence, methodologies, and reports.
- **Central Dashboards:** portfolio consolidation with property and role-based access.

Each connected module remains the source of truth for its own operational and financial records. Sustainability calculations must reference source records and retain their own methodology and calculation provenance.

## 14. Application and device model

All functionality will be delivered through the same responsive Web Application used across the platform. Staff may use desktop computers, tablets, or mobile browsers. There will be no separate iOS or Android application and no app-store distribution requirement.

## 15. Explicit exclusions and assumptions not approved

This decision does not authorize or assume:
- A specific greenhouse-gas accounting standard, emissions-factor database, carbon registry, or sustainability certification.
- Carbon offsets, renewable-energy certificates, carbon-neutral claims, or net-zero claims.
- A specific IoT, smart-meter, BMS, waste-management, or supplier integration.
- Automated shutdown or physical control of HVAC, lighting, water, or other equipment.
- A particular environmental law, reporting obligation, or jurisdictional compliance status.
- Automatic supplier qualification or procurement decisions based on unverified environmental claims.
- Production system access, integrations, deployments, schema changes, or database migrations.

## 16. Open questions for later design

- Which environmental standards or reporting frameworks does the company intend to use?
- Which properties and facilities have reliable utility metering and what data can be exported?
- What are the agreed organizational and operational boundaries for emissions reporting?
- Which emissions factors and source datasets are acceptable, and who approves updates?
- Which waste categories and collection providers are used by each property?
- How are food waste, linen, water reuse, and recycling currently measured?
- Which environmental targets and baseline periods should apply to the pilot property?
- Which indicators should be normalized by occupancy, room nights, guests, area, or service volume?
- Which local permits, environmental obligations, and certifications apply in each jurisdiction?
- What evidence retention, assurance, audit, and external reporting requirements exist?

## 17. Implementation boundary

This is a product and domain decision only. It does not authorize implementation, database schema or migration changes, production data access, external provider selection, or deployment. Those require separate design, explicit approval, and controlled implementation planning.
