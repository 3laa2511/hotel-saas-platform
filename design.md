# Hotel SaaS Platform — Design System & UX Direction

**Status:** Canonical UX baseline aligned to approved product decisions  
**Product surface:** One responsive browser-based Web Application  
**Languages:** Arabic and English, with RTL/LTR  
**Last reconciled:** 2026-11-30

## 1. Experience principles

1. **Guest-facing warmth, staff-facing clarity.** Guest journeys should feel calm, premium, and trustworthy; operational screens prioritize speed, scanability, and low error rates.
2. **One coherent application.** Head Office, property managers, staff, and guest-facing journeys share a coherent product with role- and scope-aware workspaces.
3. **Arabic-first without compromise.** RTL is a first-class layout, not a translated afterthought.
4. **Operational truth.** Statuses, totals, availability, and financial states reflect backend-confirmed data. Never imply a booking, payment, approval, or inventory allocation is final before confirmation.
5. **Progressive disclosure.** Show only the information needed for the current task; expose advanced finance, HR, and configuration controls only to authorized roles.
6. **Accessible and responsive.** Keyboard navigation, visible focus, contrast, semantic labels, touch targets, and desktop/tablet/mobile layouts.
7. **Privacy and trust.** Explain data collection and service progress; mask sensitive information by default.

## 2. Visual direction

- Premium, understated, contemporary, hospitality-led.
- Warm ivory/stone surfaces, deep charcoal/ink text, restrained champagne/bronze accent.
- Avoid generic AI gradients, excessive glassmorphism, oversized rounded cards, and decorative motion without purpose.
- Guest pages use generous spacing; staff workspaces use compact but breathable density.
- Tokens are starting points and must be validated with real screens and contrast tests.

Define semantic tokens for light/dark themes, status colors, borders, focus rings, typography, spacing, radii, and elevation. Validate text/background pairs for WCAG AA where applicable.

## 3. Typography, numbers, and localization

- Evaluate Arabic typefaces such as IBM Plex Sans Arabic, Noto Sans Arabic, or Readex Pro with a compatible Latin companion such as Inter or IBM Plex Sans.
- Choose fonts after specimen testing; do not treat candidates as final decisions.
- Establish styles for display headings, page titles, section titles, body, labels, helper text, numeric values, and tabular data.
- Use tabular numerals for room numbers, dates, amounts, folio balances, and analytics.
- Use locale-aware date, number, currency, and time-zone formatting.
- Do not globally hardcode one currency, country, tax rate, time zone, or calendar convention.
- Set direction at document/layout level and use logical CSS properties rather than manually reversing icons/alignment.
- Externalize Arabic and English strings; maintain a reviewed hospitality/finance/HR glossary.

## 4. Shared application shell

The shell should support:
- Company and authorized property context switcher.
- Permission-scoped global search where appropriate.
- Notifications and task inbox.
- Language, appearance, and profile controls.
- Breadcrumbs and contextual page actions.
- Role- and scope-aware navigation.
- Clear current company/property/department context.

The UI may adapt to role and context, but it never grants access. Hidden menu items are not security controls. Do not expose links or contextual hints that reveal restricted records.

## 5. Workspaces and navigation

Navigation is modular and introduced in phases. Initial MVP workspaces:

- **Head Office / Platform administration:** company and property provisioning, authorized entitlements/overrides, portfolio overview, audited administration. No public pricing/checkout or automated commercial enforcement is assumed.
- **Property overview:** operational dashboard and exceptions.
- **Reservations:** calendar, availability, inquiries, bookings, modifications, and walk-ins.
- **Front Desk:** arrivals, departures, check-in/out, guest lookup, room assignment/moves, and folios.
- **Rooms & Housekeeping:** room/unit board, cleaning queues, readiness, and status changes.
- **Maintenance:** work orders, priority, room/asset, and status.
- **Guest Services:** service requests, QR guest journey, complaints, and authorized communication.
- **Finance & Cashiering:** folios, payments, drawers, shift closeout, and reconciliation.
- **Reports:** defined operational and financial KPIs.
- **Property Settings:** property profile, departments, room inventory, policies, locale, and enabled modules.

Additional modules appear only when their implementation phase, role permissions, and acceptance criteria are approved. Avoid presenting the full long-term catalogue as a finished or enabled product.

## 6. Guest experience

The guest experience is delivered through responsive web pages and the Guest Portal, including mobile QR flows. It is not a public multi-owner marketplace in the initial operating model.

Guest journeys may include:
- Securely view their own reservation/stay and relevant folio information.
- Review property policies, accommodation details, and confirmed booking information.
- Submit approved service requests from a web page or room QR code.
- Track service-request status and contact authorized staff.
- Access billing/payment information only after configured identity/reservation verification.
- Authorize a third-party payer only within a defined scope.

Do not expose full folio or identity information before verification. A guest, reservation holder, occupant, payer, and invoice recipient may be different people.

## 7. Core operational UX patterns

### 7.1 Reservation calendar
- Day/week/month and room/timeline views as appropriate.
- Filters by building, floor, accommodation type, and status.
- Distinguish confirmed, held, checked-in, checked-out, cancelled, and no-show states without relying on color alone.
- Show hold expiry clearly; revalidate availability before confirmation.
- Drag-and-drop, if introduced, requires server validation and clear confirmation/undo behavior.

### 7.2 Room/unit board
- Room/unit identifier, category, occupancy, housekeeping readiness, maintenance state, next arrival/departure.
- Quick actions constrained by permission.
- Capture actor, reason, and timestamp for meaningful state changes.

### 7.3 Front desk
- Fast search by guest, booking reference, phone, and room/unit.
- Arrival checklist and only the identity capture required by approved policy.
- Multi-guest registration and rooming details.
- Early check-in/late check-out with policy and fee preview.
- Room move with history.
- Folio summary and outstanding balance.

### 7.4 Folio and cashiering
- Separate charge lines, payments, adjustments, taxes, discounts, deposits, refunds, and balance.
- Show payer and method for each payment.
- Support multiple tenders and partial settlement where permitted.
- Distinguish payment initiated/pending from confirmed/collected.
- Never silently edit posted payments or journal entries; use reversal/adjustment flows.
- Cashier closeout shows expected cash, counted cash, variance, and explanation.

### 7.5 Service tasks
- Department queue with priority, room, guest, due time, assignee, and status.
- Status changes reflect server state and preserve actor/time history.
- Escalation and reassignment controls are permissioned.
- Guest-facing status mirrors authoritative workflow state.

## 8. Reporting and visualization

- Hierarchy: headline KPIs, trends, breakdowns, then detail tables.
- Filters for date range, property, department, channel, and comparison period where authorized.
- Define KPI formulas and date basis; label unlike periods clearly.
- Consistent currency/time-zone context.
- Exports enforce the same permissions as on-screen data.
- Tables support useful sorting, filtering, pagination, and accessible empty/loading/error states.

## 9. Interaction and motion

- Motion communicates state and hierarchy, not decoration.
- Short, restrained transitions for drawers, dialogs, tabs, status changes, and navigation.
- Respect reduced-motion preferences.
- Avoid parallax and heavy effects in operational workspaces.
- Keep calendars, tables, and forms stable during refresh.
- Every action has pending, success, and failure feedback; consequential success appears only after server confirmation.

## 10. Responsive behavior

- **Desktop:** persistent navigation, multi-column dashboards, dense tables, full calendar.
- **Tablet:** collapsible navigation, adaptive two-column layouts, touch-friendly controls.
- **Mobile:** compact navigation, task-first lists/cards, focused forms, sticky primary actions where useful.
- Do not merely shrink desktop tables; provide mobile-specific list/detail patterns.
- Guest booking, folio viewing, and QR service flows are mobile-first.

All platform experiences remain within the same responsive Web Application; no separate native app is assumed.

## 11. Accessibility and content

- Target WCAG 2.2 AA for core journeys where practical.
- Semantic headings/labels, validation messages, keyboard navigation, focus management, and screen-reader status announcements.
- Status must not rely on color alone.
- Arabic content, especially legal/financial wording, must be professionally reviewed.
- Errors explain what happened and the next safe action.
- Confirm destructive and financial actions with contextual summaries.

## 12. Design acceptance checklist

A screen is not design-complete until:
- Arabic and English layouts are reviewed.
- RTL/LTR behavior is tested.
- Desktop, tablet, and mobile layouts are reviewed.
- Loading, empty, error, pending, permission-denied, and success states exist.
- Keyboard/focus behavior is usable.
- Financial values, dates, and time zones are formatted correctly.
- Sensitive data is masked unless the role has a valid purpose and permission.
- Consequential actions reflect server-confirmed states.
- Visual hierarchy matches the user's role, scope, and task urgency.
