export type InventoryMovementType = "receipt" | "issue";

export interface InventoryItem {
  id: string;
  sku: string;
  name: { ar: string; en: string };
  category: string;
  baseUnit: string;
  propertyId: string;
}

export interface InventoryLocation {
  id: string;
  propertyId: string;
  name: { ar: string; en: string };
  kind: "propertyWarehouse" | "subStore";
  parentId?: string;
}

export interface InventoryBalance {
  itemId: string;
  locationId: string;
  onHand: number;
  reserved: number;
  quarantined: number;
  damaged: number;
}

export interface InventoryMovement {
  id: string;
  type: InventoryMovementType;
  itemId: string;
  locationId: string;
  quantity: number;
  baseQuantity: number;
  unit: string;
  actorEmployeeId: string;
  occurredAt: string;
  reason: string;
}

export interface InventoryPreviewState {
  propertyId: string;
  items: InventoryItem[];
  locations: InventoryLocation[];
  balances: InventoryBalance[];
  movements: InventoryMovement[];
}

export type InventoryMovementInput = {
  type: InventoryMovementType;
  itemId: string;
  locationId: string;
  quantity: number;
  actorEmployeeId: string;
  reason: string;
  occurredAt?: string;
};

export type InventoryMovementError =
  | "invalid_quantity"
  | "missing_reason"
  | "missing_actor"
  | "unknown_item"
  | "unknown_location"
  | "scope_mismatch"
  | "missing_balance"
  | "insufficient_stock";

export type InventoryMovementResult =
  | { ok: true; state: InventoryPreviewState; movement: InventoryMovement }
  | { ok: false; error: InventoryMovementError };

export function createInventoryPreview(propertyId: string): InventoryPreviewState {
  const items: InventoryItem[] = [
    { id: "ITM-LIN-001", sku: "LIN-001", name: { ar: "ملاية سرير مفرد", en: "Single bed sheet" }, category: "linen", baseUnit: "piece", propertyId },
    { id: "ITM-HSK-002", sku: "HSK-002", name: { ar: "منظف متعدد الاستخدام", en: "Multi-purpose cleaner" }, category: "housekeeping", baseUnit: "litre", propertyId },
    { id: "ITM-ENG-003", sku: "ENG-003", name: { ar: "لمبة LED", en: "LED bulb" }, category: "maintenance", baseUnit: "piece", propertyId },
  ];
  const locations: InventoryLocation[] = [
    { id: "LOC-MAIN", propertyId, name: { ar: "المخزن الرئيسي", en: "Main store" }, kind: "propertyWarehouse" },
    { id: "LOC-HK", propertyId, name: { ar: "مخزن التدبير الفندقي", en: "Housekeeping store" }, kind: "subStore", parentId: "LOC-MAIN" },
    { id: "LOC-ENG", propertyId, name: { ar: "مخزن الصيانة", en: "Maintenance store" }, kind: "subStore", parentId: "LOC-MAIN" },
  ];
  return {
    propertyId,
    items,
    locations,
    balances: [
      { itemId: "ITM-LIN-001", locationId: "LOC-MAIN", onHand: 120, reserved: 10, quarantined: 0, damaged: 2 },
      { itemId: "ITM-HSK-002", locationId: "LOC-MAIN", onHand: 48, reserved: 4, quarantined: 2, damaged: 0 },
      { itemId: "ITM-HSK-002", locationId: "LOC-HK", onHand: 12, reserved: 1, quarantined: 0, damaged: 0 },
      { itemId: "ITM-ENG-003", locationId: "LOC-ENG", onHand: 36, reserved: 0, quarantined: 0, damaged: 1 },
    ],
    movements: [],
  };
}

export function availableQuantity(balance: InventoryBalance): number {
  return balance.onHand - balance.reserved - balance.quarantined - balance.damaged;
}

export function postInventoryMovement(
  state: InventoryPreviewState,
  input: InventoryMovementInput,
): InventoryMovementResult {
  if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) return { ok: false, error: "invalid_quantity" };
  if (!input.reason.trim()) return { ok: false, error: "missing_reason" };
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };

  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const location = state.locations.find((candidate) => candidate.id === input.locationId);
  if (!location) return { ok: false, error: "unknown_location" };
  if (item.propertyId !== state.propertyId || location.propertyId !== state.propertyId) {
    return { ok: false, error: "scope_mismatch" };
  }

  const balanceIndex = state.balances.findIndex(
    (candidate) => candidate.itemId === item.id && candidate.locationId === location.id,
  );
  const current = balanceIndex >= 0 ? state.balances[balanceIndex] : undefined;
  if (input.type === "issue") {
    if (!current) return { ok: false, error: "missing_balance" };
    if (availableQuantity(current) < input.quantity) return { ok: false, error: "insufficient_stock" };
  }

  const movement: InventoryMovement = {
    id: `IM-${state.movements.length + 1}`,
    type: input.type,
    itemId: item.id,
    locationId: location.id,
    quantity: input.quantity,
    baseQuantity: input.quantity,
    unit: item.baseUnit,
    actorEmployeeId: input.actorEmployeeId.trim(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    reason: input.reason.trim(),
  };
  const nextBalance: InventoryBalance = current
    ? { ...current, onHand: current.onHand + (input.type === "receipt" ? input.quantity : -input.quantity) }
    : { itemId: item.id, locationId: location.id, onHand: input.quantity, reserved: 0, quarantined: 0, damaged: 0 };

  return {
    ok: true,
    movement,
    state: {
      ...state,
      balances: balanceIndex >= 0
        ? state.balances.map((balance, index) => index === balanceIndex ? nextBalance : balance)
        : [...state.balances, nextBalance],
      movements: [movement, ...state.movements],
    },
  };
}
