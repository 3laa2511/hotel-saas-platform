import { describe, expect, it } from "vitest";
import { sampleFolioRecords } from "@/fixtures/folio-simulation";
import { addFnbMenuItem, buildFnbRoomServiceCharge, createFnbOrder, transitionFnbOrder, transitionFnbOrderItem, type FnbMenuItem, type FnbOutlet, type FnbOrder } from "@/services/food-beverage";

const outlet: FnbOutlet = { id: "OUT-1", propertyId: "P1", name: "Restaurant", status: "open", currency: "EGP" };
const menuItem: FnbMenuItem = { id: "MENU-1", outletId: "OUT-1", name: "Breakfast plate", priceMinor: 12500, station: "Hot kitchen", available: true };
const stay = { id: "RSV-1", propertyId: "P1", guestName: "Guest", roomLabel: "101", status: "checkedIn" as const };
const base = { id: "FNB-1", propertyId: "P1", outlet, serviceMode: "roomService" as const, currency: "EGP", items: [menuItem], selections: [{ menuItemId: menuItem.id, quantity: 2 }], createdBy: "FNB-1", createdAt: "2026-12-06T10:00:00.000Z", reservation: stay };

describe("F&B menu, order and kitchen workflow", () => {
  it("validates menu prices and duplicate item names per outlet", () => {
    expect(addFnbMenuItem({ items: [], item: menuItem })).toHaveLength(1);
    expect(addFnbMenuItem({ items: [menuItem], item: { ...menuItem, id: "MENU-2", name: " breakfast plate " } })).toBe("duplicate_menu_item");
    expect(addFnbMenuItem({ items: [], item: { ...menuItem, priceMinor: Number.NaN } })).toBe("invalid_price");
  });
  it("requires an open property outlet and an in-house stay for room service", () => {
    expect(createFnbOrder({ ...base, outlet: { ...outlet, status: "closed" } })).toBe("outlet_closed");
    expect(createFnbOrder({ ...base, currency: "SAR" })).toBe("currency_mismatch");
    const withoutStay: Parameters<typeof createFnbOrder>[0] = { ...base };
    delete withoutStay.reservation;
    expect(createFnbOrder(withoutStay)).toBe("stay_required");
    expect(createFnbOrder({ ...base, reservation: { ...stay, propertyId: "P2" } })).toBe("stay_required");
  });
  it("snapshots menu prices and routes item tickets through preparation", () => {
    const created = createFnbOrder(base) as FnbOrder;
    expect(created.items[0]).toMatchObject({ unitPriceMinor: 12500, quantity: 2, status: "queued", station: "Hot kitchen" });
    expect(transitionFnbOrder({ order: created, to: "ready", actorId: "CHEF", at: "2026-12-06T10:01:00.000Z" })).toBe("invalid_transition");
    const accepted = transitionFnbOrder({ order: created, to: "accepted", actorId: "SERVER", at: "2026-12-06T10:01:00.000Z" }) as FnbOrder;
    const preparing = transitionFnbOrder({ order: accepted, to: "preparing", actorId: "CHEF", at: "2026-12-06T10:02:00.000Z" }) as FnbOrder;
    const itemPreparing = transitionFnbOrderItem({ order: preparing, itemId: created.items[0]!.id, to: "preparing", actorId: "CHEF", at: "2026-12-06T10:03:00.000Z" }) as FnbOrder;
    const itemReady = transitionFnbOrderItem({ order: itemPreparing, itemId: created.items[0]!.id, to: "ready", actorId: "CHEF", at: "2026-12-06T10:04:00.000Z" }) as FnbOrder;
    expect(itemReady.status).toBe("ready");
    expect(transitionFnbOrder({ order: itemReady, to: "served", actorId: "SERVER", at: "2026-12-06T10:05:00.000Z" })).toMatchObject({ status: "served" });
  });
  it("requires a reason to cancel and does not let a served order be cancelled", () => {
    const created = createFnbOrder(base) as FnbOrder;
    expect(transitionFnbOrder({ order: created, to: "cancelled", actorId: "MANAGER", at: "2026-12-06T10:01:00.000Z" })).toBe("reason_required");
    const served = { ...created, status: "served" as const };
    expect(transitionFnbOrder({ order: served, to: "cancelled", actorId: "MANAGER", at: "2026-12-06T10:01:00.000Z", reason: "Guest changed mind" })).toBe("invalid_transition");
  });
  it("posts room service to the exact folio once, after service, with reason", () => {
    const created = createFnbOrder(base) as FnbOrder;
    const served = { ...created, status: "served" as const };
    const folio = { ...sampleFolioRecords[0]!, propertyId: "P1", reservationId: "RSV-1", currency: "EGP" };
    expect(buildFnbRoomServiceCharge({ order: served, folio, actorId: "MANAGER", at: "2026-12-06T10:05:00.000Z", reason: "Guest confirmed room charge" })).toMatchObject({
      charge: { amountPiasters: 25000, category: "food_beverage", sourceReference: "fnb-order:FNB-1" },
    });
    const posted = buildFnbRoomServiceCharge({ order: served, folio, actorId: "MANAGER", at: "2026-12-06T10:05:00.000Z", reason: "Guest confirmed room charge" });
    if (typeof posted !== "string") expect(buildFnbRoomServiceCharge({ order: served, folio: posted.folio, actorId: "MANAGER", at: "2026-12-06T10:06:00.000Z", reason: "Duplicate attempt" })).toBe("duplicate_charge");
    expect(buildFnbRoomServiceCharge({ order: served, folio: { ...folio, propertyId: "P2" }, actorId: "MANAGER", at: "2026-12-06T10:05:00.000Z", reason: "Guest confirmed room charge" })).toBe("folio_missing");
  });
});

it("snapshots a multi-item order and rejects duplicate selections or invalid prices",()=>{const other={...menuItem,id:"MENU-2",name:"Tea",priceMinor:2000};const input={...base,items:[menuItem,other],selections:[{menuItemId:menuItem.id,quantity:2},{menuItemId:other.id,quantity:3}]};expect(createFnbOrder(input)).toMatchObject({items:[{quantity:2,unitPriceMinor:12500},{quantity:3,unitPriceMinor:2000}]});expect(createFnbOrder({...input,selections:[input.selections[0]!,input.selections[0]!]})).toBe("invalid_order");expect(createFnbOrder({...base,items:[{...menuItem,priceMinor:-1}]})).toBe("invalid_price");});
