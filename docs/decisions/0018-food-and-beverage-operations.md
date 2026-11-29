# Decision 0018 — Food and Beverage (F&B) Operations Management

- Status: Approved
- Decision date: 2026-11-30
- Scope: The operating company's head office and all managed properties.
- Related decisions: 0002 (central and property departments), 0014 (central document management), 0016 (procurement and supplier management), 0017 (inventory and warehouse management).

## Context

Hotels in the company's portfolio may operate restaurants, cafés, bars where legally permitted, buffets, room service, minibars, banqueting, and other food and beverage outlets. These operations need outlet-level control while sharing consistent guest, inventory, finance, and reporting records with the wider hotel platform.

## Decision

Adopt an integrated F&B capability for each property, with independently configurable outlets and centralized oversight. Each outlet may operate its own menus, service modes, tables, service hours, and operational settings while remaining connected to the property's inventory, guest folios, and finance workflows.

### 1. Property and outlet structure

- Support multiple F&B outlets within a property, such as restaurants, cafés, lounges, buffets, bars where permitted, pool/beach service points, and other configured outlets.
- Each outlet has its own identity, service hours, operating status, menu availability, pricing configuration, service modes, and authorized staff.
- Support outlet-specific terminals, printers, kitchen stations, and service areas where configured.
- Central teams may define shared standards and templates; properties may customize permitted outlet settings.
- An outlet's operational sales records remain attributable to the property and outlet.

### 2. Menus, items, and pricing

- Support menus, menu sections, products, modifiers, add-ons, portion sizes, meal deals, and configurable availability periods.
- Allow different menus and prices by outlet, service mode, time period, or approved customer/guest category where company policy permits.
- Support dine-in, takeaway, delivery within the property, room service, buffet, and event/banquet service modes as applicable.
- Track item availability and sold-out status without deleting menu history.
- Maintain effective-dated price changes and preserve the price applied to each completed order.
- Support configurable taxes, service charges, discounts, and rounding rules, without assuming a jurisdiction-specific tax policy.

### 3. Orders and service workflow

- Support opening, editing, sending, holding, splitting, merging, cancelling, and closing orders according to role permissions and order state.
- Capture outlet, service mode, table or room where relevant, order items, modifiers, quantities, notes, timestamps, and responsible staff.
- Support order status progression appropriate to the service mode, such as draft, accepted, preparing, ready, served, billed, paid, cancelled, or refunded.
- Prevent unauthorized edits to finalized orders; corrections must follow controlled void, refund, or adjustment workflows.
- Support multiple orders and checks for a table or service area where configured.
- Preserve a complete order and status history.

### 4. Tables and seating

- Support table and seating-area configuration for outlets that use table service.
- Provide floor/section views and table states such as available, occupied, reserved, awaiting order, awaiting service, and awaiting payment.
- Allow table reservations or booking references where the outlet enables them.
- Support moving or combining tables with an auditable history.
- Restaurant table reservations are distinct from hotel room reservations, while optional links may be recorded for guest context.

### 5. Kitchen Display System and preparation

- Route order items to the appropriate kitchen or preparation station based on outlet, item, and configuration.
- Support kitchen display screens (KDS) and/or printed kitchen tickets.
- Track preparation status, priority, elapsed time, and service delays.
- Support item-level preparation and partial readiness for multi-item orders.
- Allow authorized staff to record unavailable items and communicate substitutions or delays to service staff.
- Kitchen workflow configuration must not require a specific hardware or printer vendor.

### 6. Room service and guest folio integration

- Allow authorized staff to create room-service orders linked to a valid property, room, and in-house stay where applicable.
- Validate room and stay context before posting charges to a guest folio.
- Support guest signature, PIN, or other configurable confirmation methods where required by property policy.
- Post approved room-service charges to the relevant guest folio through the finance/folio workflow, preserving order and charge references.
- If a room charge cannot be authorized or the guest/stay context is invalid, the order must use an approved alternative payment or exception process.
- Do not treat an order as paid merely because it was delivered to a room.

### 7. Minibar management

- Support minibar item catalogues, room assignments, replenishment, consumption recording, and inspection.
- Record minibar consumption with room, stay, item, quantity, staff member, and timestamp.
- Support manual posting and configurable replenishment or inspection workflows.
- Post approved minibar charges to the guest folio with a traceable source record.
- Support corrections for disputed or mistaken consumption through an auditable adjustment process.
- Minibar stock movements must use the inventory ledger and must not create a separate conflicting stock balance.

### 8. Buffet, breakfast, and meal plans

- Support buffet and meal-period configuration, including breakfast, lunch, dinner, and other property-defined services.
- Allow guest eligibility to be checked against room booking, occupancy, meal plan, package, or authorized entitlement where applicable.
- Support recording covers/attendance, meal consumption, and exceptions where operationally required.
- Support package inclusions and complimentary meals with clear rules and audit trails.
- Do not create duplicate guest charges for meals already included in an approved room package or meal plan.

### 9. Recipes, ingredients, and inventory consumption

- Support recipes or bills of materials for menu items, including ingredients, quantities, units, yield, and preparation loss where configured.
- Link recipe ingredients to the shared inventory item catalogue and unit conversions.
- Calculate theoretical ingredient usage from completed sales where the company enables automatic depletion.
- Support actual consumption, waste, staff meals, complimentary items, and other non-sale movements through explicit inventory workflows.
- Recipe changes must be effective-dated; historical orders and cost calculations must retain the recipe/price context applicable at the time.
- Automatic stock depletion rules, timing, and exception handling must be configurable and validated before production use.

### 10. Payments, checks, and financial controls

- Support payment methods configured by the company, including cash, card/POS, approved electronic methods, and room-folio posting where permitted.
- Support split tender, partial payments, tips, service charges, discounts, refunds, and voids subject to finance policy and permissions.
- Distinguish order acceptance, service completion, billing, payment collection, folio posting, and accounting settlement.
- Apply cash drawer and shift-close controls where the outlet uses cash.
- Discounts, complimentary orders, voids, refunds, and price overrides follow configurable approval thresholds and audit requirements.
- Payment processing and accounting postings remain governed by the finance module; F&B must not create duplicate payment or ledger records.

### 11. Staff, shifts, and outlet operations

- Assign employees to outlets, roles, stations, and shifts according to their authorized employment and account permissions.
- Support opening and closing checklists, cash handover, shift summaries, and operational handover notes.
- Training and competency requirements may be linked to the Learning and Development capability.
- Staff assignment to an outlet does not automatically grant access to unrelated hotel departments or other properties.

### 12. Reporting and analytics

- Provide sales, covers, average check, item mix, outlet performance, service time, cancellations, discounts, refunds, and payment-method reports.
- Provide theoretical food cost, recorded ingredient consumption, waste, and gross margin estimates where recipe and costing data are available.
- Report by property, outlet, menu item, service mode, shift, and time period.
- Distinguish sales, taxes, service charges, tips, discounts, refunds, and net revenue according to finance-approved definitions.
- Central management may view consolidated portfolio reports within its permissions.

### 13. Controls, audit, and security

- Apply role- and scope-based permissions for menu changes, price overrides, order edits, voids, discounts, refunds, cash operations, and folio posting.
- Audit material order changes, item substitutions, price changes, cancellations, voids, refunds, complimentary items, stock consumption, and folio charges.
- Record actor, timestamp, reason, outlet, and linked business references.
- Preserve completed order and payment history; do not silently delete finalized transactions.
- Protect guest information and expose only the minimum stay/room details required for service.

### 14. Initial delivery boundary

The initial implementation should prioritize:
- Property outlet setup and permissions.
- Menus, items, modifiers, and effective-dated pricing.
- Order entry and service statuses.
- Table service and basic kitchen ticket/KDS routing.
- Room-service orders with controlled folio posting.
- Minibar consumption recording and folio linkage.
- Inventory integration for receiving, issuing, recipes, and waste in the selected initial categories.
- Basic payment handling and outlet sales reports.

Advanced delivery marketplaces, loyalty programmes, sophisticated recipe forecasting, self-service kiosks, kitchen automation, and vendor-specific POS hardware integrations are future capabilities, not prerequisites for the initial release.

## Consequences

- Each property can run multiple F&B outlets with local operational settings and shared company governance.
- Orders, room-service charges, minibar consumption, and ingredient usage can be traced to guest folios, inventory movements, and finance records.
- Outlet-level independence does not fragment reporting or create duplicate stock and payment sources of truth.
- The initial release can support core hotel F&B operations without requiring a full external restaurant marketplace or vendor-specific hardware.

## Open questions for later decisions

- Which outlet types and service modes are required at each pilot property?
- Which payment methods, tax rules, service-charge rules, tips, and rounding policies apply?
- What are the detailed guest-folio posting, split-check, payer, refund, and dispute rules?
- Which menu and recipe costing method will finance approve?
- At what order lifecycle stage should ingredients be reserved or depleted?
- Which meal plans, buffet entitlements, complimentary policies, and cover-count rules apply?
- Which KDS, printer, POS terminal, and kitchen hardware integrations are required?
- Which food safety, allergen, temperature, and traceability controls must be recorded?
