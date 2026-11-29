# Hotel SaaS Platform — Design System & UX Direction

**Document status:** Design baseline v1.0  
**Design direction:** Luxury guest experience + modern enterprise operations  
**Languages:** Arabic and English from day one

---

## 1. Experience principles

1. **Guest-facing luxury, staff-facing clarity.** Guest pages should feel calm, premium, editorial, and trustworthy. Operational screens should prioritize speed, scanability, and low error rates.
2. **One coherent product.** Guest, staff, property manager, group owner, and platform admin experiences belong to one application with role-specific navigation and permissions.
3. **Arabic-first without compromise.** Arabic is a first-class layout, not a translated afterthought. RTL must be correct across navigation, tables, forms, calendars, icons, dialogs, and charts.
4. **Progressive disclosure.** Show the information needed for the current task; reveal advanced finance, HR, and configuration controls only to authorized roles.
5. **Operational truth.** Statuses, totals, availability, and financial states must reflect server-confirmed data. Never use optimistic UI to imply a booking or payment is final before confirmation.
6. **Accessible and responsive.** Support keyboard navigation, visible focus, adequate contrast, semantic labels, touch targets, and desktop/tablet/mobile layouts.
7. **Trust and transparency.** Explain fees, cancellation policies, taxes, guest data use, and service request progress clearly.

## 2. Visual direction

### 2.1 Brand character

- Premium, understated, contemporary, hospitality-led.
- Warm neutral surfaces with deep ink/charcoal text.
- Restrained metallic/warm accent used sparingly.
- Avoid generic AI-looking gradients, excessive glassmorphism, oversized rounded cards, and decorative motion without purpose.
- Use generous spacing on guest pages; use compact but breathable density in staff workspaces.

### 2.2 Suggested token direction

These are starting tokens, not immutable brand decisions. Validate with real screens and contrast testing.

| Token | Direction |
|---|---|
| Primary ink | Deep charcoal / near-black |
| Main surface | Warm ivory / soft white |
| Secondary surface | Light stone / neutral gray |
| Accent | Muted champagne / bronze |
| Success | Accessible deep green |
| Warning | Amber with sufficient contrast |
| Danger | Deep red |
| Info | Deep blue |
| Borders | Soft neutral, clearly visible |
| Radius | Small-to-medium; avoid rounding every container |
| Shadows | Subtle elevation only where hierarchy needs it |

Create semantic tokens for light/dark themes, status colors, borders, focus rings, typography, spacing, radii, and elevation. Validate every text/background pair for WCAG AA where applicable.

## 3. Typography and localization

- Use a highly legible Arabic typeface with a compatible Latin companion.
- Suggested candidates: IBM Plex Sans Arabic, Noto Sans Arabic, or Readex Pro for Arabic; Inter or IBM Plex Sans for Latin. Select after specimen testing.
- Establish distinct styles for display headings, page titles, section titles, body, labels, helper text, numeric values, and tabular data.
- Use tabular numerals for room numbers, dates, amounts, folio balances, and analytics.
- Use locale-aware formatting for dates, numbers, currency, and time zones.
- Never hardcode Saudi Riyal formatting or Gregorian/Hijri display assumptions globally; configure property and user preferences where legally and operationally appropriate.
- RTL/LTR must be set at the document/layout level and respected by component primitives.
- Avoid manually reversing icons or text alignment where logical CSS properties can handle direction.

## 4. Application information architecture

### 4.1 Shared application shell

- Organization/property context switcher, only showing properties the user is authorized to access.
- Global search scoped by permission.
- Notifications and task inbox.
- Language and profile controls.
- Breadcrumbs and contextual page actions.
- Role-aware navigation, not separate staff applications.

### 4.2 Platform admin workspace

- Overview: tenant count, active properties, trialing/paid/overdue/suspended tenants, platform revenue.
- Tenant/company approval and onboarding.
- Property directory and activation.
- Subscription plans, entitlements, trial configuration, renewals, and payment status.
- Platform-level audit and operational health.
- Support and incident tools with strict access logging.

### 4.3 Group owner workspace

- Group overview and property comparison.
- Property directory and health/status.
- Consolidated revenue, costs, occupancy, ADR, RevPAR, and profitability.
- Group staff and role administration.
- Group policies and approved shared configuration.
- Finance consolidation with drill-down limited by permission.
- Alerts and exception management.

### 4.4 Property manager workspace

- Property dashboard.
- Reservations and availability calendar.
- Front desk arrival/departure board.
- Rooms, room types, buildings/floors, housekeeping, maintenance.
- Guest profiles and stay history.
- Guest services, messages, complaints, and reviews.
- Finance, cashiering, expenses, purchasing, stock, and suppliers.
- HR, attendance, shifts, and payroll.
- Marketing, rates, offers, and booking sources.
- Reports and property settings.

### 4.5 Staff workspace

A single application adapts navigation and default landing page to the user's role:
- Front desk: arrivals, departures, walk-ins, room availability, folios, guest lookup.
- Reservations: booking calendar, inquiries, rate plans, modifications, group bookings.
- Housekeeping: assigned rooms, cleaning checklist, room status updates, supply requests.
- Maintenance: work orders, priority, room/equipment, photos, status.
- Restaurant: outlet orders/charges, cashiering, stock where enabled.
- Finance: folios, journals, payments, cash drawers, expenses, reconciliations.
- HR: staff files, shifts, attendance, leave, payroll.
- Guest services: service requests, messaging, complaints.
- Procurement/store: suppliers, purchase orders, goods receipt, stock movements.

## 5. Guest experience

### 5.1 Marketplace

- Search by destination, dates, guests, rooms, accommodation type, and relevant amenities.
- Filters and sorting should be clear and useful, not overloaded.
- Property cards show verified content, price context, location, key facilities, and availability where available.
- Clearly distinguish participating properties from unsupported external listings.
- Do not expose internal group or financial information.

### 5.2 Property microsite

- Property-specific logo, colors, photography, description, policies, contact details, and locale.
- Landing page, room types, amenities, offers, location, FAQs, and booking flow.
- Domain modes: platform path/subdomain initially; custom domain as a later controlled feature.
- Fast loading, responsive imagery, SEO metadata, and accessible controls.

### 5.3 Booking flow

1. Choose dates, occupancy, room count, and preferences.
2. See available room types and rate plans.
3. Review taxes, fees, cancellation terms, and inclusions.
4. Enter guest details and additional occupants.
5. Apply a valid coupon/offer.
6. Confirm booking after server-side inventory validation.
7. Show confirmation reference and next steps.

A temporary inventory hold is visible with a clear expiry timer. If it expires, explain that availability must be checked again. Do not imply a successful booking until the server confirms it.

### 5.4 Guest account and in-stay portal

- Profile and contact preferences.
- Upcoming and past reservations.
- Stay details and folio visibility according to policy.
- QR-linked room service page.
- Service catalog with free/paid labels and expected completion time.
- Request status tracking.
- Secure messaging, complaint tracking, and review submission.
- Loyalty points/rewards when enabled.

## 6. Core operational UX patterns

### 6.1 Reservation calendar

- Day/week/month views and room/timeline view.
- Filters for building, floor, room type, status, and channel.
- Clear visual distinction for confirmed, tentative/held, checked-in, checked-out, cancelled, and no-show.
- Accessible alternative to color-only status encoding.
- Conflict warnings and authorized override flows.
- Drag-and-drop, if introduced, must require server validation and show clear confirmation/undo behavior.

### 6.2 Room board

- Room number, room type, occupancy, housekeeping state, maintenance state, next arrival/departure.
- Quick actions constrained by permissions.
- State-change reason and actor captured where appropriate.

### 6.3 Front desk

- Fast search by guest, booking reference, phone, and room.
- Arrival checklist and guest identity capture.
- Multi-guest registration with adult/child classification and age.
- Early check-in/late check-out with policy and fee preview.
- Room move with history.
- Folio summary and clear outstanding balance.

### 6.4 Folio and finance UX

- Separate charge lines, payments, adjustments, taxes, discounts, and balance.
- Show payer and payment method for each settlement.
- Support multiple tenders and optional split billing.
- Never silently edit a posted payment or journal entry; use reversal/adjustment flows.
- Approval prompts show the amount, reason, initiator, and approver.
- Cashier closeout shows expected cash, counted cash, variance, and explanation.

### 6.5 Service tasks

- Department queue with priority, room, guest, due time, assignee, and current status.
- One-tap status transitions with optional notes/photos.
- Escalation for overdue tasks.
- Front desk/manager reassignment controls.
- Guest-facing status mirrors server state.

## 7. Data visualization and reports

- Use clear hierarchy: headline KPIs, trends, breakdowns, then detailed tables.
- Provide date range, property, department, channel, and comparison filters.
- Explain KPI definitions and calculation periods.
- Use consistent currency and time-zone context.
- Never compare unlike periods without labeling the comparison.
- Export actions must enforce the same permissions as on-screen data.
- Tables need sorting, filtering, pagination, sticky headers where useful, and accessible empty/loading/error states.

Key hospitality metrics:
- Occupancy = occupied sellable room nights / available sellable room nights.
- ADR = room revenue / rooms sold.
- RevPAR = room revenue / available sellable room nights.
- LOS = average nights per completed stay.
- Cancellation and no-show rates must define their denominators and date basis.

## 8. Interaction and motion

- Motion should communicate state, hierarchy, and feedback—not decorate every surface.
- Use short, restrained transitions for drawers, dialogs, tabs, status changes, and navigation.
- Respect reduced-motion preferences.
- Avoid parallax and heavy scroll effects in operational workspaces.
- Keep calendars, tables, and forms stable during data refresh.
- Provide skeletons only when they reduce perceived latency; otherwise use simple loading indicators.
- Every action has clear success, failure, and pending feedback.

## 9. Responsive behavior

- Desktop: persistent navigation, multi-column dashboards, dense tables, full calendar.
- Tablet: collapsible navigation, adaptive two-column layouts, touch-friendly operations.
- Mobile: compact navigation, task-first cards/lists, focused forms, sticky primary actions where useful.
- Do not simply shrink desktop tables; provide mobile-specific list/detail patterns.
- Guest booking and QR service flows are mobile-first.

## 10. Accessibility and content

- WCAG 2.2 AA target for core journeys where practical.
- Semantic headings, labels, validation messages, keyboard navigation, focus management, and screen-reader status announcements.
- Status must not rely on color alone.
- Arabic content must be professionally reviewed; avoid machine-translated legal/financial wording.
- Error messages should explain what happened and the next safe action.
- Confirm destructive and financial actions with contextual summaries.

## 11. Design acceptance checklist

A screen is not design-complete until:
- Arabic and English layouts are reviewed.
- RTL and LTR behavior is tested.
- Desktop, tablet, and mobile layouts are reviewed.
- Loading, empty, error, permission-denied, and success states exist.
- Keyboard and focus behavior is usable.
- Financial values, dates, and time zones are formatted correctly.
- Sensitive data is masked unless the role has a valid reason to see it.
- Actions reflect server-confirmed states.
- Visual hierarchy matches the user's role and task urgency.
