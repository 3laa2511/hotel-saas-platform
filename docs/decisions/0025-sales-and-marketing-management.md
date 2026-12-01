# Decision 0025 — Sales and Marketing Management

- Status: Approved for product blueprint
- Scope: Central commercial governance with property-level campaigns and execution
- Delivery: One responsive web application; no separate mobile application
- Implementation status: Design decision only; no schema, migrations, marketing automation, external integrations, or production changes authorized

## Decision

The platform will include a centralized Sales and Marketing Management module for the operating company and its managed properties. Head Office will oversee commercial strategy, shared customer/partner records, sales pipelines, brand governance, campaign performance, and portfolio reporting. Property teams may manage assigned leads, local accounts, campaigns, events, and sales activities within their permissions.

The module will support both B2B sales (corporate accounts, travel agencies, event organizers, and partners) and guest-facing marketing activities. It will integrate with the existing Guest Relations/CRM, Reservations, Revenue Management, and Finance modules without duplicating their source-of-truth records.

## Functional scope

### 1. Leads, prospects, and account management
- Capture leads from approved sources such as referrals, website enquiries, phone, walk-ins, events, campaigns, and authorized imports.
- Maintain prospect and organization profiles, contact persons, communication preferences, source, owner, assigned property/portfolio, and follow-up history.
- Distinguish an individual guest/contact from a corporate account, agency, event organizer, and other organization types.
- Support qualification, assignment, duplicate detection, merge review, and conversion to an account or opportunity.
- Avoid creating duplicate guest identities when a prospect later becomes a guest; link records through controlled identity resolution.
- Restrict personal and commercial contact data according to role and purpose.

### 2. Sales pipeline and opportunities
- Provide configurable pipelines and stages for corporate contracts, agency partnerships, group bookings, events/banquets, and other approved sales types.
- Track opportunity value, expected close date, probability, source, owner, property scope, competitors/notes, next action, and reason for win/loss.
- Support tasks, reminders, meetings, calls, follow-ups, and handovers.
- Provide forecasts and pipeline reports without treating unconfirmed opportunities as booked revenue.
- Convert won opportunities into approved contracts, group reservations, event enquiries, or other operational records through controlled workflows.

### 3. Corporate and agency relationships
- Maintain relationship records for companies, travel agencies, tour operators, event organizers, and other approved partners.
- Track account owners, contacts, property coverage, contract status, renewal dates, negotiated commercial terms, and linked documents.
- Link contracted rates, commissions, billing terms, and credit arrangements to the Revenue Management and Finance modules.
- Do not create a second independent contract or rate source; those authoritative records remain in their designated modules.
- Support account activity history, review notes, relationship health, and renewal opportunities.

### 4. Campaign planning and management
- Plan and manage campaigns by company, property, audience, segment, channel, objective, budget, schedule, and offer.
- Support campaign briefs, approvals, content assets, target audience definitions, launch/close dates, and responsible owners.
- Link campaigns to rate plans, promotions, packages, events, and approved booking destinations.
- Track campaign status such as draft, pending approval, scheduled, active, paused, completed, and cancelled.
- Keep campaign versions and approval history.
- Campaign execution through email, SMS, social media, ad platforms, or messaging providers requires separate provider, consent, and integration decisions.

### 5. Audience segmentation and consent
- Build authorized segments using appropriate attributes such as booking history, property preference, corporate relationship, stay frequency, campaign engagement, and stated interests.
- Respect communication preferences, opt-in/opt-out, channel-specific consent, suppression lists, and applicable privacy requirements.
- Separate operational messages (such as reservation confirmations) from promotional marketing communications.
- Avoid using sensitive personal attributes for targeting unless explicitly lawful, necessary, and approved.
- Support data minimization, retention, access controls, and auditable consent changes.
- Do not assume unrestricted bulk messaging or permission to market to every guest.

### 6. Offers, coupons, and promotions
- Create and manage campaign-linked coupon codes and promotional references.
- Define validity, eligible properties/unit types, booking/stay windows, usage limits, audience eligibility, combinability, and redemption rules.
- Link actual discount calculations and rate conditions to Revenue & Rate Management; this module manages campaign coordination, not a separate pricing engine.
- Track issued, redeemed, expired, revoked, and rejected coupon states where applicable.
- Prevent duplicate redemption and unauthorized stacking.
- Preserve the campaign and offer attribution on resulting reservations.

### 7. Events, groups, and MICE sales
- Track event and group enquiries for meetings, conferences, weddings, banquets, catering, and other property-approved activities.
- Capture event dates, expected attendance, spaces/rooms requested, accommodation needs, F&B requirements, equipment, proposals, and responsible salesperson.
- Track proposal versions, site visits, tentative holds, approvals, and conversion to approved event/banquet orders or group reservations.
- Link event operations to F&B, Inventory, Procurement, Housekeeping, and Finance where relevant.
- Do not treat an enquiry or tentative hold as a confirmed booking or revenue.
- Detailed event-space inventory, contracts, deposits, and operational event orders may require a dedicated later decision.

### 8. Marketing content and brand assets
- Maintain campaign content, approved copy, images, brochures, rate sheets, templates, and brand assets with versioning and access control.
- Reuse the central Document Management module for storage and permissions.
- Support approval workflows for public-facing offers and brand communications.
- Do not assume a full digital asset management system or website/CMS is included.

### 9. Sales activities, targets, and performance
- Support sales targets by company, property, team, individual, account segment, and period.
- Track calls, meetings, site visits, proposals, follow-ups, wins/losses, contract renewals, and group/event conversions.
- Report pipeline value, weighted forecast, conversion rates, sales cycle, account growth, and target attainment.
- Distinguish activity measures from actual revenue and collected cash.
- Targets and incentive/commission rules require separate HR/Finance approval; sales metrics do not automatically change payroll.

### 10. Attribution and campaign analytics
- Attribute leads, opportunities, reservations, and revenue to the originating campaign/channel where reliable evidence exists.
- Report campaign reach/engagement only when the relevant channel provider supplies reliable data.
- Support cost, conversion, booking value, and return-on-marketing calculations with documented attribution windows and methodology.
- Distinguish attributed bookings from incremental revenue; do not claim causal lift from simple last-click attribution.
- Avoid double-counting cross-channel leads, reservations, or revenue.

### 11. Central and property dashboards
- Head Office dashboards: pipeline, forecast, corporate accounts, agency production, campaign performance, property comparisons, group/event opportunities, and renewals.
- Property dashboards: local leads, assigned accounts, upcoming site visits, campaigns, events, sales tasks, and performance.
- Portfolio analytics do not automatically grant access to every guest's personal record or confidential contract details.

### 12. Web-only delivery
All sales and marketing functions will be delivered in the same responsive web application, with role-specific workspaces for Head Office Sales/Marketing, property sales teams, and authorized managers. Staff may use desktop, tablet, or mobile browsers. No native iOS/Android application is part of the product scope.

## Core data and workflow rules

- Guest/CRM identity, corporate account, sales lead, opportunity, campaign, contract, rate plan, reservation, event order, and invoice are distinct business records with explicit links.
- A lead or opportunity is not a confirmed reservation, contract, invoice, or recognized revenue.
- Campaign attribution must preserve source and methodology and must not overwrite original booking-channel facts.
- Consent and communication preferences must be checked at the point of promotional communication.
- Offers and coupons must resolve to approved Revenue Management rules and must be auditable.
- Conversion from a sales opportunity to an operational record must be controlled, idempotent, and traceable.
- Changes to campaign budgets, targets, account ownership, and commercial terms require role-based approval as configured.

## Roles, approvals, and audit

- Reuse company/property/department role and permission scopes.
- Separate campaign creation, approval, publication, budget changes, offer configuration, contract negotiation, and commercial approval where required.
- Restrict corporate rates, commissions, partner contacts, and campaign budgets to authorized users.
- Record actor, timestamp, reason, prior/new values, approvals, consent changes, and campaign versions.
- Provide controlled exports and audit access for personal and commercial records.

## Integrations and boundaries

- Integrate with Guest Relations/CRM for guest/account identity and relationship history.
- Integrate with Reservations and Revenue Management for booking conversion, campaign attribution, rate plans, offers, and promotions.
- Integrate with Finance for approved campaign budgets, expenses, commissions, and revenue reporting.
- Integrate with F&B and event operations for group/event opportunities when converted to operational orders.
- Email, SMS, social networks, advertising platforms, website CMS, marketing automation, and external CRM migration are optional future integrations requiring separate assessment and approval.
- This decision does not authorize external communications, ad spending, provider connections, or production integrations.

## Open decisions before implementation

1. Sales organization, team structure, ownership rules, and property/central responsibilities.
2. Lead sources, qualification fields, duplicate resolution, and retention rules.
3. Pipeline types, stages, probability rules, and conversion criteria.
4. Corporate/agency account hierarchy, contract ownership, and renewal workflow.
5. Campaign channels, providers, consent evidence, suppression, and opt-out handling.
6. Audience segmentation rules and prohibited/sensitive targeting attributes.
7. Coupon issuance, redemption, combinability, and fraud controls.
8. Event/MICE sales scope, tentative holds, space inventory, deposits, and operational handoff.
9. Sales targets, performance measures, incentives, and payroll/commission governance.
10. Campaign budget approval, expense allocation, and ROI attribution methodology.
11. Required external integrations and data import/migration needs.
12. Data retention, marketing consent, cross-border communication, and applicable privacy laws.
13. Required dashboards, exports, and access boundaries for Head Office and property teams.

## Consequences

This decision establishes Sales and Marketing product scope only. It does not authorize implementation, schema changes, database migrations, campaign execution, bulk messaging, advertising spend, external integrations, production changes, or legal compliance claims. Those require subsequent detailed decisions and explicit approval.
