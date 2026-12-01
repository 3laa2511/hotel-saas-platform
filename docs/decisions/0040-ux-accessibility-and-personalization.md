# Decision 0040 — UX, Accessibility & Personalization

**Status:** Approved for product blueprint  
**Scope:** Shared user experience, interaction patterns, accessibility, localization, and personal preferences across the hotel management platform  
**Delivery model:** One responsive Web Application; desktop, tablet, and mobile browsers; no separate native mobile application  
**Implementation status:** Design decision only. This approval does not authorize implementation, frontend changes, database changes, migrations, or production access.

## 1. Purpose and experience principles

The platform will use a consistent, accessible, and configurable user experience across all functional modules. Users should be able to complete their work efficiently without having to understand the platform's internal organizational or technical complexity.

The experience must support:
- Role- and scope-aware navigation.
- Clear information hierarchy and predictable interactions.
- Consistent design patterns and terminology across modules.
- Responsive layouts for desktop, tablet, and mobile browsers.
- Arabic and English localization, including correct right-to-left and left-to-right behavior.
- Accessibility and keyboard-friendly operation.
- Personal preferences without bypassing company policy or authorization.

The UX layer must not determine access rights by itself. All permissions and data access must be enforced by the backend and authoritative module policies.

## 2. Localization, language, and direction

The platform will support Arabic and English as first-class interface languages.

Requirements include:
- Correct Arabic RTL and English LTR layout behavior.
- Direction-aware navigation, alignment, forms, tables, icons, and interactions.
- Translation of navigation, labels, validation messages, notifications, reports, and system states.
- Consistent terminology and an approved glossary for hospitality, finance, HR, and operational concepts.
- Language preference at user level, subject to any company-wide default or policy.
- Correct handling of mixed-language content, names, identifiers, and numbers.

Language preference must not alter the underlying business data or authorization rules. Translation of user-entered content is not assumed. Additional languages may be introduced later through a controlled localization process.

## 3. Role- and context-aware workspaces

The home page and navigation may adapt to the authenticated user's role, assigned properties, departments, and permissions.

Examples include:
- Head Office management portfolio overview.
- Property General Manager workspace.
- Front Office and Reservations workspace.
- Finance and Accounting workspace.
- HR workspace.
- Housekeeping and Maintenance workspace.
- Employee self-service workspace.
- Restricted owner/investor view where explicitly provisioned.

Users may have multiple roles or scopes. The interface should provide a clear and safe way to switch between authorized contexts without accidentally mixing property data or performing actions in the wrong scope.

A role-based workspace is a navigation and presentation choice, not a new permission grant. Hidden menu items must never be treated as a security control.

## 4. Navigation and information architecture

The platform will use a consistent navigation framework across modules, including:
- Main module navigation.
- Contextual sub-navigation.
- Breadcrumbs or equivalent location indicators.
- Clear current property/company context.
- Recent or frequently used areas where appropriate.
- Consistent page titles, actions, filters, and status indicators.

Navigation should scale as more modules are introduced without overwhelming users. The information architecture should distinguish central governance functions from property-level operational functions.

Users must not see links or contextual information that disclose restricted records or the existence of sensitive matters outside their authorized scope.

## 5. Responsive Web Application

All platform experiences must work within one responsive Web Application on:
- Desktop and laptop browsers.
- Tablets.
- Mobile browsers.

Layouts should adapt to available space and input method. Dense management tables may use responsive alternatives such as prioritized columns, detail views, or horizontal scrolling where appropriate. Operational workflows used on smaller screens must remain practical and must not depend on hover-only controls.

No separate iOS or Android application, app-store distribution, or native-only feature is assumed.

## 6. Design system and consistency

The platform will use a shared design system covering:
- Color, typography, spacing, sizing, and layout tokens.
- Buttons, links, forms, validation, dialogs, menus, and notifications.
- Tables, filters, search, pagination, and bulk actions.
- Cards, dashboards, charts, and status indicators.
- Navigation, tabs, breadcrumbs, and contextual panels.
- Empty, loading, success, warning, error, and permission-denied states.

Components should be reusable and consistent while allowing domain-specific workflows where necessary. Status colors must not be the sole way to communicate meaning. Visual hierarchy should prioritize operational clarity over decoration.

The design system should define documented patterns and usage guidance so that new modules do not introduce inconsistent controls or interaction models.

## 7. Personalization and preferences

Users may be able to configure approved personal preferences, such as:
- Preferred interface language.
- Light, dark, or system-matched appearance.
- Dashboard widgets and their order.
- Favorite or pinned modules and pages.
- Table density or other supported display preferences.
- Notification preferences by category and available channel.
- Timezone and date/time display preferences where permitted.

Personal preferences must not override mandatory company settings, security requirements, legally required notices, or critical alerts. Personalization must not change source data, financial calculations, approval rules, or access rights.

## 8. Search and discovery

The platform may provide a unified search experience across records and modules, subject to the user's permissions.

Search may cover approved entities such as reservations, guests, employees, documents, assets, suppliers, tasks, and financial references. Results must:
- Enforce the same authorization rules as direct record access.
- Respect property and organizational scope.
- Avoid leaking restricted names, snippets, counts, or metadata.
- Identify the record type and relevant context.
- Support useful filters and clear empty/error states.

Search indexing and provider choices remain future technical decisions. No external search service is assumed.

## 9. Productivity and operational efficiency

The shared UX should support efficient completion of frequent tasks through:
- Clear primary and secondary actions.
- Keyboard navigation and shortcuts where appropriate.
- Consistent form behavior, validation, and error recovery.
- Saved filters or views where permitted.
- Recent records and contextual links.
- Bulk actions only when safe and authorized.
- Confirmation for destructive or high-impact actions.
- Clear feedback after saving, submitting, approving, or rejecting.

High-impact actions such as financial posting, refunds, payroll approval, access changes, and reservation cancellation must follow the owning module's controls and approval workflows. UX shortcuts must not bypass those controls.

## 10. Accessibility and inclusive use

The platform will target recognized accessibility best practices, with a formal conformance target to be selected during technical planning.

The design should include:
- Keyboard operability and visible focus states.
- Logical heading structure and accessible labels.
- Screen-reader support for controls, tables, status messages, and dialogs.
- Adequate text and interface contrast.
- Scalable text and browser zoom support.
- Non-color indicators for status and errors.
- Accessible validation messages and error recovery.
- Reduced-motion support and avoidance of unnecessary animation.
- Touch targets suitable for touch devices.
- Clear language and predictable interaction patterns.

Accessibility must be considered in shared components and tested across representative workflows, not added only at the end.

## 11. Data presentation, dates, numbers, and currencies

The UX layer must display dates, times, numbers, and currencies in a locale-aware manner while preserving the underlying canonical values.

Requirements include:
- Clear timezone context for reservations, shifts, meetings, and operational events.
- Consistent handling of local time and date boundaries.
- Explicit currency codes or labels where ambiguity is possible.
- Correct RTL rendering of numbers, identifiers, and mixed-direction text.
- Clear distinction between empty, zero, unavailable, estimated, and not applicable values.

Display formatting must not alter stored monetary amounts, tax calculations, accounting precision, or timestamps.

## 12. Notifications and feedback patterns

The platform will use consistent notification patterns for:
- Successful completion.
- Validation errors and recoverable failures.
- Warnings and required attention.
- Approval and workflow updates.
- Critical operational alerts.

Notifications should be actionable where appropriate and link only to records the user is authorized to access. Critical alerts must not be suppressed by ordinary personal preferences if company policy requires delivery.

The shared UX will consume notification events from the relevant modules; it does not become a duplicate notification source of truth.

## 13. Privacy, security, and user trust

The experience must clearly communicate the current company/property context and the user's active role where multiple scopes are available.

Sensitive information should be masked or minimized in dashboards, notifications, search previews, and shared screens. Session timeout, re-authentication for sensitive actions, and secure handling of downloaded documents are governed by the platform's security architecture.

The UX must not expose information through browser titles, notifications, URLs, client-side state, or cached views beyond the user's authorization. Accessibility and personalization features must preserve security boundaries.

## 14. Integrations and shared ownership

This decision applies across all platform modules and requires coordination with:
- **Identity and Access Management:** authenticated user identity, roles, permissions, and scope.
- **All business modules:** consistent interaction patterns and module-specific workflows.
- **Internal Communications & Collaboration:** announcements, inbox, and acknowledgement interfaces.
- **Employee Self-Service:** personal workspace and employee-facing flows.
- **Document Management:** previews, access, and document interaction.
- **Reporting and Analytics:** dashboard composition, filters, and accessible charts.
- **Localization infrastructure:** translation catalogues, formatting, and terminology.

Each module remains responsible for its own business rules, data ownership, and server-side authorization.

## 15. Open decisions for later design

The following remain open:
1. Final design system visual identity, typography, and brand tokens.
2. Default language and whether company administrators can enforce language policies.
3. Full localization coverage and approved hospitality/finance/HR glossary.
4. Exact workspace layouts and navigation taxonomy for each role.
5. Which dashboard widgets and personal preferences are configurable.
6. Whether saved filters, views, and shortcuts are included in the first release.
7. Unified search scope, indexing approach, and ranking behavior.
8. Formal accessibility conformance target and testing standard.
9. Browser support matrix and minimum device/viewport requirements.
10. Timezone, locale, calendar, number, and currency display policies.
11. Notification categories that cannot be muted.
12. Privacy behavior for shared devices, downloads, and sensitive previews.
13. User research, usability testing, and feedback process.

## 16. Explicit exclusions and approval boundary

This decision does not authorize:
- A separate native mobile application.
- Client-side authorization as a substitute for backend enforcement.
- A specific frontend framework, UI library, search provider, or analytics vendor.
- Automatic translation of user-generated content.
- Changes to business rules or source-of-truth data through personalization.
- Database schema changes, migrations, implementation, or production access.

These details require further design and explicit approval before implementation.
