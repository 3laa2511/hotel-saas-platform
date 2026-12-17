# PI-05 stock master integration contract (draft for parallel teams)

Baseline: 0ebc18dc6faf010f6201034f69027c83bfd9b302. Decision 0017. The preview catalogue and its fake stock balances remain demo-only; never import the demo identifiers or quantities into a live tenant. PI-05 is the sole owner of the persisted stock master. No shared Supabase changes authorized.

## Canonical keys
All identifiers are UUID and paired with company_id. Existing public.hotel_properties and hotel_departments are the only property/department identities. Tables reside in the non-exposed hotel_private schema.
- stock_categories(company_id,id), stock_units(company_id,id), stock_items(company_id,id): one company catalogue, case-normalized SKU and barcode uniqueness, base unit and tracking none/lot/expiry.
- stock_item_units(company_id,item_id,unit_id): one immutable factor to base unit, base factor 1. Use numeric(18,6), never binary floating point for posting. Persist entered unit and factor snapshot with each transaction.
- stock_warehouses(company_id,id): central, property or department; stock_locations(company_id,id) belongs to one warehouse and optionally an existing parent in the same warehouse.
- stock_policies(company_id,item_id,location_id) stores min/reorder/max, versioned; policy is NOT a balance.
- stock_lots(company_id,item_id,id) and expires_on; PI-06 validates configured tracking during acceptance; do not create lots for untracked items.
- stock_ledger is the proposed common movement leg table. stock_balances is a derived private view by item/location/lot. No browser/API/service-role insert/update/delete grants on ledger or balances. The PI-05 API does not post movements. Available and reserved are mutually exclusive buckets; on-hand is available + reserved + quarantined + damaged. Expiry flags are advisory until PI-07 enforces issue restrictions.

## Consumer contract
| Team | Contract |
|---|---|
| PI-03 | Use company/item/unit references and validate active item + conversion; requisition is demand only, no movement. |
| PI-04 | Same keys; PO line retains unit, ordered quantity, immutable conversion snapshot. No receipt yet. |
| PI-06 | Use item/location/lot references; accept only eligible approved PO receipt, then call the future internal posting transaction. Do not create a second stock balance or movement table. |
| PI-07 | Reserve by transferring from available to reserved, issue from appropriate state; transfer dispatch and destination receipt are separate business events. Stocktake adjustments require independent approval. |
| POS | Future approved consumption/refund posts via the same internal movement entry point with order-line source IDs. |
| Finance | Do not create a parallel chart of accounts or cost centres. Existing cost-centre and accounting services are preview-only at this baseline. Actual validated mapping and posting await finance's canonical persisted keys; warehouse department is already a real FK. |

PI-06/07 must agree on one transaction-level posting function before implementing it. Within that transaction: lock positions in stable order including NULL lot; check source authorization and status, approval, active item and locations, expiry/lot consistency, conversion snapshots, nonnegative balances; deduplicate by (company_id,source_module,source_id,line_no,leg_no) and compare retry payload; insert immutable legs only; reject update/delete; use compensating reversals. Multi-leg movements are atomic. Never grant the app a generic ledger-write RPC. This migration intentionally leaves posting inaccessible until this is implemented and tested. The current ledger schema is not a complete movement engine.

## RPC and HTTP
POST /api/inventory/master, signed bearer + current Auth session. Scope c/p must be an active company/property pairing. Company owner/head-office admins manage shared catalogue and central/all warehouses; property manager/inventory manager manage only their property warehouses/locations/policies. A signed company catalogue is readable by those property managers. Others denied. Property context does not confer access to central or sibling warehouse stock. Lot master metadata is company-governor-only; scoped balance rows can show lot expiry.
Read action: companyId, propertyId, kind, term, page (zero-based; 50 rows, more). Kinds category/unit/item/conversion/warehouse/location/policy/lot/property/department/reorder/balance. Write: action=write, companyId, propertyId, kind, requestId UUID, data (strict entity-specific keys). Create identifiers equal requestId; policy key is item/location. Identical replay returns requestId, changed replay fails. item_update/policy use optimistic versions, no deletion or conversion edits. Code and barcode are case-normalized; quantity fields are rejected outside planning policies.
No automatic procurement commitment or financial journal; no real stock balance can be initialized in this module. Migration 105 is provisional for parallel merge coordination; integrator must confirm ordering and unique migration numbering. No shared environment application. Test evidence requires disposable CI and later signed-session staging; not a release approval.
