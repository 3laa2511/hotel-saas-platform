import type { FolioCharge, FolioRecord } from "@/fixtures/folio-simulation";

export type FnbServiceMode = "dineIn" | "takeaway" | "roomService";
export type FnbOrderStatus = "draft" | "accepted" | "preparing" | "ready" | "served" | "billed" | "cancelled";
export type FnbItemStatus = "queued" | "preparing" | "ready";
export interface FnbOutlet { id: string; propertyId: string; name: string; status: "open" | "closed"; currency: string; }
export interface FnbMenuItem { id: string; outletId: string; name: string; priceMinor: number; station: string; available: boolean; }
export interface FnbOrderItem { id: string; menuItemId: string; name: string; quantity: number; unitPriceMinor: number; station: string; status: FnbItemStatus; note: string; }
export interface FnbOrder {
  id: string; propertyId: string; outletId: string; serviceMode: FnbServiceMode; currency: string;
  reservationId?: string; guestName?: string; roomLabel?: string; tableLabel?: string;
  status: FnbOrderStatus; items: FnbOrderItem[]; createdAt: string; createdBy: string;
  events: { id: string; action: string; actorId: string; at: string; reason?: string }[];
}
export type FnbError = "property_required" | "outlet_required" | "outlet_closed" | "currency_mismatch" | "invalid_menu_item" | "duplicate_menu_item" | "invalid_price" | "invalid_order" | "invalid_quantity" | "stay_required" | "folio_missing" | "invalid_transition" | "reason_required" | "items_not_ready" | "room_service_only" | "order_not_served" | "duplicate_charge" | "amount_out_of_range" | "actor_required";
export function addFnbMenuItem(input: { items: readonly FnbMenuItem[]; item: FnbMenuItem }): FnbMenuItem[] | FnbError {
  if (!input.item.outletId.trim() || !input.item.name.trim() || !input.item.station.trim()) return "invalid_menu_item";
  if (!Number.isSafeInteger(input.item.priceMinor) || input.item.priceMinor <= 0) return "invalid_price";
  if (input.items.some((item) => item.outletId === input.item.outletId && item.name.trim().toLocaleLowerCase() === input.item.name.trim().toLocaleLowerCase())) return "duplicate_menu_item";
  return [...input.items, { ...input.item, name: input.item.name.trim(), station: input.item.station.trim() }];
}
export function createFnbOrder(input: {
  id: string; propertyId: string; outlet: FnbOutlet | undefined; serviceMode: FnbServiceMode;
  currency: string; items: readonly FnbMenuItem[]; selections: readonly { menuItemId: string; quantity: number; note?: string }[];
  createdBy: string; createdAt: string; reservation?: { id: string; propertyId: string; guestName: string; roomLabel: string; status: "checkedIn" };
  tableLabel?: string;
}): FnbOrder | FnbError {
  if (!input.propertyId.trim()) return "property_required";
  if (!input.outlet || input.outlet.propertyId !== input.propertyId) return "outlet_required";
  if (input.outlet.status !== "open") return "outlet_closed";
  if (input.outlet.currency !== input.currency) return "currency_mismatch";
  if (!input.createdBy.trim() || !Number.isFinite(Date.parse(input.createdAt))) return "actor_required";
  if (!input.id.trim() || !input.selections.length || new Set(input.selections.map(row=>row.menuItemId)).size!==input.selections.length) return "invalid_order";
  if (input.serviceMode === "roomService" && (!input.reservation || input.reservation.propertyId !== input.propertyId || input.reservation.status !== "checkedIn" || !input.reservation.roomLabel.trim())) return "stay_required";
  const orderItems: FnbOrderItem[] = [];
  for (const [index, selection] of input.selections.entries()) {
    const menuItem = input.items.find((item) => item.id === selection.menuItemId && item.outletId === input.outlet!.id && item.available);
    if (!menuItem) return "invalid_menu_item";
    if (!Number.isSafeInteger(menuItem.priceMinor)||menuItem.priceMinor<=0) return "invalid_price";
    if (!Number.isSafeInteger(selection.quantity) || selection.quantity <= 0 || !Number.isSafeInteger(selection.quantity * menuItem.priceMinor)) return "invalid_quantity";
    orderItems.push({
      id: input.id + "-I" + (index + 1), menuItemId: menuItem.id, name: menuItem.name,
      quantity: selection.quantity, unitPriceMinor: menuItem.priceMinor, station: menuItem.station,
      status: "queued", note: selection.note?.trim() ?? "",
    });
  }
  const total = orderItems.reduce((sum, item) => sum + item.quantity * item.unitPriceMinor, 0);
  if (!Number.isSafeInteger(total)) return "amount_out_of_range";
  return {
    id: input.id, propertyId: input.propertyId, outletId: input.outlet.id, serviceMode: input.serviceMode,
    currency: input.currency, ...(input.reservation ? { reservationId: input.reservation.id, guestName: input.reservation.guestName, roomLabel: input.reservation.roomLabel } : {}),
    ...(input.tableLabel?.trim() ? { tableLabel: input.tableLabel.trim() } : {}),
    status: "draft", items: orderItems, createdAt: input.createdAt, createdBy: input.createdBy,
    events: [{ id: input.id + "-E1", action: "Order created", actorId: input.createdBy, at: input.createdAt }],
  };
}
const transitions: Record<FnbOrderStatus, readonly FnbOrderStatus[]> = {
  draft: ["accepted", "cancelled"], accepted: ["preparing", "cancelled"], preparing: ["ready", "cancelled"],
  ready: ["served"], served: ["billed"], billed: [], cancelled: [],
};
export function transitionFnbOrder(input: { order: FnbOrder; to: FnbOrderStatus; actorId: string; at: string; reason?: string }): FnbOrder | FnbError {
  if (!input.actorId.trim() || !Number.isFinite(Date.parse(input.at))) return "actor_required";
  if (!transitions[input.order.status].includes(input.to)) return "invalid_transition";
  if (input.to === "cancelled" && !input.reason?.trim()) return "reason_required";
  if (input.to === "ready" && input.order.items.some((item) => item.status !== "ready")) return "items_not_ready";
  const order = { ...input.order, status: input.to, events: [...input.order.events, {
    id: input.order.id + "-E" + (input.order.events.length + 1), action: "Order moved to " + input.to,
    actorId: input.actorId.trim(), at: input.at, ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
  }] };
  return order;
}
export function transitionFnbOrderItem(input: { order: FnbOrder; itemId: string; to: FnbItemStatus; actorId: string; at: string }): FnbOrder | FnbError {
  if (!input.actorId.trim() || !Number.isFinite(Date.parse(input.at))) return "actor_required";
  if (!["accepted", "preparing"].includes(input.order.status)) return "invalid_transition";
  const item = input.order.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return "invalid_menu_item";
  const allowed: Record<FnbItemStatus, readonly FnbItemStatus[]> = { queued: ["preparing"], preparing: ["ready"], ready: [] };
  if (!allowed[item.status].includes(input.to)) return "invalid_transition";
  const items = input.order.items.map((candidate) => candidate.id === item.id ? { ...candidate, status: input.to } : candidate);
  const status: FnbOrderStatus = items.every((candidate) => candidate.status === "ready") ? "ready" : "preparing";
  return {
    ...input.order, items, status,
    events: [...input.order.events, { id: input.order.id + "-E" + (input.order.events.length + 1), action: "Item " + item.id + " moved to " + input.to, actorId: input.actorId.trim(), at: input.at }],
  };
}
export function buildFnbRoomServiceCharge(input: { order: FnbOrder; folio: FolioRecord | undefined; actorId: string; at: string; reason: string }): { folio: FolioRecord; charge: FolioCharge } | FnbError {
  if (input.order.serviceMode !== "roomService") return "room_service_only";
  if (input.order.status !== "served") return "order_not_served";
  if (!input.actorId.trim() || !Number.isFinite(Date.parse(input.at))) return "actor_required";
  if (!input.reason.trim()) return "reason_required";
  const folio = input.folio;
  if (!folio || folio.propertyId !== input.order.propertyId || folio.reservationId !== input.order.reservationId || folio.currency !== input.order.currency) return "folio_missing";
  const sourceReference = "fnb-order:" + input.order.id;
  if (folio.charges.some((charge) => charge.sourceReference === sourceReference)) return "duplicate_charge";
  const amountMinor = input.order.items.reduce((sum, item) => sum + item.quantity * item.unitPriceMinor, 0);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return "amount_out_of_range";
  const charge: FolioCharge = {
    id: "CH-FNB-" + input.order.id,
    description: { ar: "طلب خدمة غرف " + input.order.id, en: "Room-service order " + input.order.id },
    category: "food_beverage", amountPiasters: amountMinor,
    source: "F&B " + input.order.outletId + " — " + input.reason.trim(), sourceReference,
  };
  return { folio: { ...folio, charges: [...folio.charges, charge], events: [...folio.events, { id: "FNB-" + input.order.id, at: input.at, action: "Room-service charge added in preview", reason: input.reason.trim() }] }, charge };
}
