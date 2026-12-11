export type InventoryMovementType = "receipt" | "issue" | "return" | "inspection_release" | "inspection_damage" | "count_adjustment" | "reversal" | "transfer_discrepancy";

export interface InventoryUnit {
  code: string;
  name: { ar: string; en: string };
  toBaseFactor: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: { ar: string; en: string };
  category: string;
  baseUnit: string;
  units: InventoryUnit[];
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
  referenceId?: string;
  reversalOfMovementId?: string;
  sourceType?: "department_issue" | "warehouse_transfer";
  adjustmentDelta?: number;
  id: string;
  type: InventoryMovementType;
  itemId: string;
  locationId: string;
  quantity: number;
  baseQuantity: number;
  unit: string;
  baseUnit: string;
  actorEmployeeId: string;
  occurredAt: string;
  reason: string;
  stockState: "available" | "quarantined" | "damaged";
}

export type DepartmentIssueStatus = "pending_approval" | "approved" | "rejected" | "fulfilled";

export type InventoryTransferStatus = "pending_approval" | "approved" | "rejected" | "in_transit" | "partially_received" | "completed" | "completed_with_discrepancy";

export interface InventoryTransferDiscrepancy {
  id: string;
  locationId: string;
  receiverEmployeeId: string;
  occurredAt: string;
  damagedQuantity: number;
  missingQuantity: number;
  reason: string;
}

export interface InventoryTransfer {
  id: string;
  propertyId: string;
  itemId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  quantity: number;
  baseQuantity: number;
  unit: string;
  baseUnit: string;
  purpose: string;
  requesterEmployeeId: string;
  approverEmployeeId?: string;
  dispatcherEmployeeId?: string;
  status: InventoryTransferStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  dispatchedAt?: string;
  dispatchedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  missingQuantity: number;
  inTransitQuantity: number;
  receiverEmployeeId?: string;
  receivedAt?: string;
  dispatchMovementId?: string;
  receiptMovementIds: string[];
  discrepancyRecords?: InventoryTransferDiscrepancy[];
  discrepancyEventIds?: string[];
}

export interface DepartmentIssueRequest {
  id: string;
  propertyId: string;
  department: string;
  itemId: string;
  locationId: string;
  quantity: number;
  baseQuantity: number;
  unit: string;
  baseUnit: string;
  requesterEmployeeId: string;
  approverEmployeeId?: string;
  issuerEmployeeId?: string;
  status: DepartmentIssueStatus;
  purpose: string;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  fulfilledAt?: string;
  movementId?: string;
}

export interface InventoryPreviewState {
  propertyId: string;
  items: InventoryItem[];
  locations: InventoryLocation[];
  balances: InventoryBalance[];
  movements: InventoryMovement[];
  issueRequests: DepartmentIssueRequest[];
  transfers: InventoryTransfer[];
  stockCounts: InventoryStockCount[];
}

export type InventoryMovementInput = {
  type: "receipt" | "issue" | "return";
  itemId: string;
  locationId: string;
  quantity: number;
  unitCode?: string;
  actorEmployeeId: string;
  reason: string;
  occurredAt?: string;
  referenceId?: string;
};

export type InventoryMovementError =
  | "invalid_quantity"
  | "invalid_unit"
  | "invalid_conversion"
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

export type InventoryMovementReversalError = "missing_reason" | "missing_actor" | "movement_not_found" | "movement_not_reversible" | "movement_already_reversed" | "unknown_item" | "unknown_location" | "scope_mismatch" | "missing_balance" | "insufficient_stock";
export type InventoryMovementReversalResult =
  | { ok: true; state: InventoryPreviewState; movement: InventoryMovement }
  | { ok: false; error: InventoryMovementReversalError };

export function createInventoryPreview(propertyId: string): InventoryPreviewState {
  const items: InventoryItem[] = [
    {
      id: "ITM-LIN-001",
      sku: "LIN-001",
      name: { ar: "ملاية سرير مفرد", en: "Single bed sheet" },
      category: "linen",
      baseUnit: "piece",
      units: [
        { code: "piece", name: { ar: "قطعة", en: "Piece" }, toBaseFactor: 1 },
        { code: "pack-10", name: { ar: "عبوة 10 قطع", en: "Pack of 10" }, toBaseFactor: 10 },
      ],
      propertyId,
    },
    {
      id: "ITM-HSK-002",
      sku: "HSK-002",
      name: { ar: "منظف متعدد الاستخدام", en: "Multi-purpose cleaner" },
      category: "housekeeping",
      baseUnit: "litre",
      units: [
        { code: "litre", name: { ar: "لتر", en: "Litre" }, toBaseFactor: 1 },
        { code: "can-5l", name: { ar: "جركن 5 لتر", en: "5-litre can" }, toBaseFactor: 5 },
      ],
      propertyId,
    },
    {
      id: "ITM-ENG-003",
      sku: "ENG-003",
      name: { ar: "لمبة LED", en: "LED bulb" },
      category: "maintenance",
      baseUnit: "piece",
      units: [
        { code: "piece", name: { ar: "قطعة", en: "Piece" }, toBaseFactor: 1 },
        { code: "box-12", name: { ar: "صندوق 12 قطعة", en: "Box of 12" }, toBaseFactor: 12 },
      ],
      propertyId,
    },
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
    issueRequests: [],
    transfers: [],
    stockCounts: [],
  };
}

export interface InventoryItemInput {
  sku: string;
  name: { ar: string; en: string };
  category: string;
  baseUnit: string;
  baseUnitName: { ar: string; en: string };
  alternateUnit?: {
    code: string;
    name: { ar: string; en: string };
    toBaseFactor: number;
  };
}

export type InventoryItemError =
  | "missing_name"
  | "invalid_sku"
  | "duplicate_sku"
  | "invalid_category"
  | "invalid_base_unit"
  | "invalid_unit"
  | "duplicate_unit"
  | "invalid_conversion";

export type InventoryItemResult =
  | { ok: true; state: InventoryPreviewState; item: InventoryItem }
  | { ok: false; error: InventoryItemError };

export type InventoryInspectionDisposition = "release" | "mark_damaged";

export interface InventoryInspectionInput {
  itemId: string;
  locationId: string;
  quantity: number;
  unitCode?: string;
  actorEmployeeId: string;
  reason: string;
  disposition: InventoryInspectionDisposition;
  occurredAt?: string;
}

export type InventoryInspectionResult = InventoryMovementResult;

export function inspectQuarantinedStock(
  state: InventoryPreviewState,
  input: InventoryInspectionInput,
): InventoryInspectionResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000_000) {
    return { ok: false, error: "invalid_quantity" };
  }
  if (!input.reason.trim()) return { ok: false, error: "missing_reason" };
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };

  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const enteredUnit = input.unitCode ?? item.baseUnit;
  if (!item.units.some((unit) => unit.code === enteredUnit)) return { ok: false, error: "invalid_unit" };
  const baseQuantity = convertInventoryQuantity(item, input.quantity, enteredUnit);
  if (baseQuantity === undefined) return { ok: false, error: "invalid_conversion" };

  const location = state.locations.find((candidate) => candidate.id === input.locationId);
  if (!location) return { ok: false, error: "unknown_location" };
  if (item.propertyId !== state.propertyId || location.propertyId !== state.propertyId) {
    return { ok: false, error: "scope_mismatch" };
  }
  const balanceIndex = state.balances.findIndex(
    (candidate) => candidate.itemId === item.id && candidate.locationId === location.id,
  );
  const current = balanceIndex >= 0 ? state.balances[balanceIndex] : undefined;
  if (!current) return { ok: false, error: "missing_balance" };
  if (current.quarantined + 0.000001 < baseQuantity) return { ok: false, error: "insufficient_stock" };

  const type: InventoryMovementType = input.disposition === "release" ? "inspection_release" : "inspection_damage";
  const movement: InventoryMovement = {
    id: `IM-${state.movements.length + 1}`,
    type,
    itemId: item.id,
    locationId: location.id,
    quantity: input.quantity,
    baseQuantity,
    unit: enteredUnit,
    baseUnit: item.baseUnit,
    actorEmployeeId: input.actorEmployeeId.trim(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    reason: input.reason.trim(),
    stockState: input.disposition === "release" ? "available" : "damaged",
  };
  const nextBalance: InventoryBalance = {
    ...current,
    quarantined: Math.round((current.quarantined - baseQuantity) * 1000) / 1000,
    damaged: input.disposition === "mark_damaged"
      ? Math.round((current.damaged + baseQuantity) * 1000) / 1000
      : current.damaged,
  };
  return {
    ok: true,
    movement,
    state: {
      ...state,
      balances: state.balances.map((balance, index) => index === balanceIndex ? nextBalance : balance),
      movements: [movement, ...state.movements],
    },
  };
}

export function createInventoryItem(
  state: InventoryPreviewState,
  input: InventoryItemInput,
): InventoryItemResult {
  const sku = input.sku.trim().toUpperCase();
  const category = input.category.trim().toLowerCase();
  const baseUnit = input.baseUnit.trim().toLowerCase();
  const normalizedName = { ar: input.name.ar.trim(), en: input.name.en.trim() };
  const baseUnitName = { ar: input.baseUnitName.ar.trim(), en: input.baseUnitName.en.trim() };

  if (!normalizedName.ar || !normalizedName.en) return { ok: false, error: "missing_name" };
  if (!/^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(sku)) return { ok: false, error: "invalid_sku" };
  if (state.items.some((item) => item.propertyId === state.propertyId && item.sku.trim().toUpperCase() === sku)) {
    return { ok: false, error: "duplicate_sku" };
  }
  if (!/^[a-z][a-z0-9_-]{1,39}$/.test(category)) return { ok: false, error: "invalid_category" };
  if (!/^[a-z][a-z0-9_-]{0,23}$/.test(baseUnit) || !baseUnitName.ar || !baseUnitName.en) {
    return { ok: false, error: "invalid_base_unit" };
  }

  const units: InventoryUnit[] = [{ code: baseUnit, name: baseUnitName, toBaseFactor: 1 }];
  if (input.alternateUnit) {
    const alternate = {
      code: input.alternateUnit.code.trim().toLowerCase(),
      name: { ar: input.alternateUnit.name.ar.trim(), en: input.alternateUnit.name.en.trim() },
      toBaseFactor: input.alternateUnit.toBaseFactor,
    };
    if (!/^[a-z][a-z0-9_-]{0,23}$/.test(alternate.code) || !alternate.name.ar || !alternate.name.en) {
      return { ok: false, error: "invalid_unit" };
    }
    if (alternate.code === baseUnit) return { ok: false, error: "duplicate_unit" };
    if (!Number.isFinite(alternate.toBaseFactor) || alternate.toBaseFactor <= 0 || alternate.toBaseFactor > 1_000_000_000) {
      return { ok: false, error: "invalid_conversion" };
    }
    units.push(alternate);
  }

  let sequence = state.items.length + 1;
  let id = `ITM-CUSTOM-${String(sequence).padStart(4, "0")}`;
  while (state.items.some((item) => item.id === id)) {
    sequence += 1;
    id = `ITM-CUSTOM-${String(sequence).padStart(4, "0")}`;
  }
  const item: InventoryItem = {
    id,
    sku,
    name: normalizedName,
    category,
    baseUnit,
    units,
    propertyId: state.propertyId,
  };
  return { ok: true, item, state: { ...state, items: [...state.items, item] } };
}

export interface InventoryLocationInput {
  name: { ar: string; en: string };
  parentId: string;
}

export type InventoryLocationError =
  | "missing_location_name"
  | "duplicate_location_name"
  | "unknown_parent"
  | "invalid_location_parent";

export type InventoryLocationResult =
  | { ok: true; state: InventoryPreviewState; location: InventoryLocation }
  | { ok: false; error: InventoryLocationError };

export function createInventorySubStore(
  state: InventoryPreviewState,
  input: InventoryLocationInput,
): InventoryLocationResult {
  const name = { ar: input.name.ar.trim(), en: input.name.en.trim() };
  if (!name.ar || !name.en) return { ok: false, error: "missing_location_name" };
  const parent = state.locations.find((location) => location.id === input.parentId);
  if (!parent) return { ok: false, error: "unknown_parent" };
  if (parent.propertyId !== state.propertyId || parent.kind !== "propertyWarehouse" || parent.parentId) {
    return { ok: false, error: "invalid_location_parent" };
  }
  const normalizedNames = [name.ar.toLocaleLowerCase(), name.en.toLocaleLowerCase()];
  if (state.locations.some((location) =>
    location.propertyId === state.propertyId &&
    [location.name.ar.toLocaleLowerCase(), location.name.en.toLocaleLowerCase()]
      .some((existing) => normalizedNames.includes(existing))
  )) return { ok: false, error: "duplicate_location_name" };

  let sequence = state.locations.length + 1;
  let id = `LOC-CUSTOM-${String(sequence).padStart(4, "0")}`;
  while (state.locations.some((location) => location.id === id)) {
    sequence += 1;
    id = `LOC-CUSTOM-${String(sequence).padStart(4, "0")}`;
  }
  const location: InventoryLocation = {
    id,
    propertyId: state.propertyId,
    name,
    kind: "subStore",
    parentId: parent.id,
  };
  return { ok: true, location, state: { ...state, locations: [...state.locations, location] } };
}

export function convertInventoryQuantity(
  item: InventoryItem,
  quantity: number,
  unitCode = item.baseUnit,
): number | undefined {
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000_000) return undefined;
  const codes = item.units.map((unit) => unit.code);
  if (new Set(codes).size !== codes.length) return undefined;
  const baseUnit = item.units.find((unit) => unit.code === item.baseUnit);
  if (!baseUnit || baseUnit.toBaseFactor !== 1) return undefined;
  const selected = item.units.find((unit) => unit.code === unitCode);
  if (!selected || !Number.isFinite(selected.toBaseFactor) || selected.toBaseFactor <= 0) return undefined;
  const converted = Math.round((quantity * selected.toBaseFactor + Number.EPSILON) * 1000) / 1000;
  return Number.isFinite(converted) && converted > 0 ? converted : undefined;
}

export function availableQuantity(balance: InventoryBalance): number {
  return balance.onHand - balance.reserved - balance.quarantined - balance.damaged;
}

export function postInventoryMovement(
  state: InventoryPreviewState,
  input: InventoryMovementInput,
): InventoryMovementResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000_000) {
    return { ok: false, error: "invalid_quantity" };
  }
  if (!input.reason.trim()) return { ok: false, error: "missing_reason" };
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };

  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const enteredUnit = input.unitCode ?? item.baseUnit;
  if (!item.units.some((unit) => unit.code === enteredUnit)) return { ok: false, error: "invalid_unit" };
  const baseQuantity = convertInventoryQuantity(item, input.quantity, enteredUnit);
  if (baseQuantity === undefined) return { ok: false, error: "invalid_conversion" };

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
    if (availableQuantity(current) + 0.000001 < baseQuantity) {
      return { ok: false, error: "insufficient_stock" };
    }
  }

  const movement: InventoryMovement = {
    id: `IM-${state.movements.length + 1}`,
    ...(input.referenceId ? { referenceId: input.referenceId } : {}),
    ...(input.type === "issue" && input.referenceId ? { sourceType: "department_issue" as const } : {}),
    type: input.type,
    itemId: item.id,
    locationId: location.id,
    quantity: input.quantity,
    baseQuantity,
    unit: enteredUnit,
    baseUnit: item.baseUnit,
    actorEmployeeId: input.actorEmployeeId.trim(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    reason: input.reason.trim(),
    stockState: input.type === "return" ? "quarantined" : "available",
  };
  const nextBalance: InventoryBalance = current
    ? {
        ...current,
        onHand: Math.round(
          (current.onHand + (input.type === "issue" ? -baseQuantity : baseQuantity)) * 1000,
        ) / 1000,
        quarantined: input.type === "return"
          ? Math.round((current.quarantined + baseQuantity) * 1000) / 1000
          : current.quarantined,
      }
    : {
        itemId: item.id,
        locationId: location.id,
        onHand: baseQuantity,
        reserved: 0,
        quarantined: input.type === "return" ? baseQuantity : 0,
        damaged: 0,
      };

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


/**
 * Posts a full compensating ledger movement for an erroneous receipt, issue,
 * or stock-count adjustment. It never edits/deletes the original movement.
 * Physical returns of consumed/used goods must use the return workflow instead.
 */
export function reverseInventoryMovement(
  state: InventoryPreviewState,
  input: { movementId: string; actorEmployeeId: string; reason: string; occurredAt?: string },
): InventoryMovementReversalResult {
  if (!input.reason.trim()) return { ok: false, error: "missing_reason" };
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const original = state.movements.find((movement) => movement.id === input.movementId);
  if (!original) return { ok: false, error: "movement_not_found" };
  if (!["receipt", "issue", "count_adjustment"].includes(original.type)
    || original.type === "count_adjustment" && original.adjustmentDelta === undefined) {
    return { ok: false, error: "movement_not_reversible" };
  }
  if (state.movements.some((movement) => movement.reversalOfMovementId === original.id)) {
    return { ok: false, error: "movement_already_reversed" };
  }
  const item = state.items.find((candidate) => candidate.id === original.itemId);
  const location = state.locations.find((candidate) => candidate.id === original.locationId);
  if (!item || !location) return { ok: false, error: !item ? "unknown_item" : "unknown_location" };
  if (item.propertyId !== state.propertyId || location.propertyId !== state.propertyId) {
    return { ok: false, error: "scope_mismatch" };
  }
  const balanceIndex = state.balances.findIndex((balance) =>
    balance.itemId === original.itemId && balance.locationId === original.locationId);
  const current = state.balances[balanceIndex];
  if (!current) return { ok: false, error: "missing_balance" };

  const delta = original.type === "receipt"
    ? -original.baseQuantity
    : original.type === "issue"
      ? original.baseQuantity
      : -(original.adjustmentDelta ?? 0);
  const nextOnHand = Math.round((current.onHand + delta) * 1000) / 1000;
  if (nextOnHand < current.reserved + current.quarantined + current.damaged - 0.000001) {
    return { ok: false, error: "insufficient_stock" };
  }
  const actorId = input.actorEmployeeId.trim();
  const movement: InventoryMovement = {
    id: `IM-${state.movements.length + 1}`,
    referenceId: original.id,
    reversalOfMovementId: original.id,
    type: "reversal",
    itemId: original.itemId,
    locationId: original.locationId,
    quantity: original.quantity,
    baseQuantity: original.baseQuantity,
    unit: original.unit,
    baseUnit: original.baseUnit,
    actorEmployeeId: actorId,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    reason: input.reason.trim(),
    stockState: "available",
    adjustmentDelta: delta,
  };
  return {
    ok: true,
    movement,
    state: {
      ...state,
      balances: state.balances.map((balance, index) =>
        index === balanceIndex ? { ...balance, onHand: nextOnHand } : balance),
      movements: [...state.movements, movement],
    },
  };
}


export type DepartmentIssueError =
  | "invalid_quantity" | "missing_department" | "missing_purpose" | "missing_actor"
  | "unknown_item" | "unknown_location" | "scope_mismatch" | "invalid_unit"
  | "invalid_conversion" | "missing_reason" | "request_not_found" | "invalid_status"
  | "self_approval" | "unauthorized_approver" | "self_fulfillment"
  | "approver_must_differ" | "insufficient_stock" | "missing_balance";

export type DepartmentIssueResult =
  | { ok: true; state: InventoryPreviewState; request: DepartmentIssueRequest }
  | { ok: false; error: DepartmentIssueError };

const ISSUE_APPROVER_ROLES = [
  "platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector",
  "propertyManager", "inventoryManager",
];

export function createDepartmentIssueRequest(
  state: InventoryPreviewState,
  input: {
    department: string; itemId: string; locationId: string; quantity: number;
    unitCode?: string; requesterEmployeeId: string; purpose: string; createdAt?: string;
  },
): DepartmentIssueResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000_000) {
    return { ok: false, error: "invalid_quantity" };
  }
  if (!input.department.trim()) return { ok: false, error: "missing_department" };
  if (!input.purpose.trim()) return { ok: false, error: "missing_purpose" };
  if (!input.requesterEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const location = state.locations.find((candidate) => candidate.id === input.locationId);
  if (!location) return { ok: false, error: "unknown_location" };
  if (item.propertyId !== state.propertyId || location.propertyId !== state.propertyId) {
    return { ok: false, error: "scope_mismatch" };
  }
  const unit = input.unitCode ?? item.baseUnit;
  if (!item.units.some((candidate) => candidate.code === unit)) return { ok: false, error: "invalid_unit" };
  const baseQuantity = convertInventoryQuantity(item, input.quantity, unit);
  if (baseQuantity === undefined) return { ok: false, error: "invalid_conversion" };
  const request: DepartmentIssueRequest = {
    id: `DIR-${state.issueRequests.length + 1}`,
    propertyId: state.propertyId,
    department: input.department.trim(),
    itemId: item.id,
    locationId: location.id,
    quantity: input.quantity,
    baseQuantity,
    unit,
    baseUnit: item.baseUnit,
    requesterEmployeeId: input.requesterEmployeeId.trim(),
    status: "pending_approval",
    purpose: input.purpose.trim(),
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
  return { ok: true, request, state: { ...state, issueRequests: [request, ...state.issueRequests] } };
}

export function reviewDepartmentIssueRequest(
  state: InventoryPreviewState,
  input: { requestId: string; actorEmployeeId: string; actorRole: string; decision: "approve" | "reject"; note?: string; reviewedAt?: string },
): DepartmentIssueResult {
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  if (!ISSUE_APPROVER_ROLES.includes(input.actorRole)) return { ok: false, error: "unauthorized_approver" };
  const request = state.issueRequests.find((candidate) => candidate.id === input.requestId);
  if (!request) return { ok: false, error: "request_not_found" };
  if (request.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (request.status !== "pending_approval") return { ok: false, error: "invalid_status" };
  if (request.requesterEmployeeId === input.actorEmployeeId.trim()) return { ok: false, error: "self_approval" };
  const updated: DepartmentIssueRequest = {
    ...request,
    status: input.decision === "approve" ? "approved" : "rejected",
    approverEmployeeId: input.actorEmployeeId.trim(),
    reviewedAt: input.reviewedAt ?? new Date().toISOString(),
    ...(input.note?.trim() ? { reviewNote: input.note.trim() } : {}),
  };
  return { ok: true, request: updated, state: { ...state, issueRequests: state.issueRequests.map((candidate) => candidate.id === updated.id ? updated : candidate) } };
}

export function fulfillDepartmentIssueRequest(
  state: InventoryPreviewState,
  input: { requestId: string; issuerEmployeeId: string; fulfilledAt?: string },
): DepartmentIssueResult {
  if (!input.issuerEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const request = state.issueRequests.find((candidate) => candidate.id === input.requestId);
  if (!request) return { ok: false, error: "request_not_found" };
  if (request.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (request.status !== "approved") return { ok: false, error: "invalid_status" };
  // A movement already present in the ledger means this approved request snapshot is stale.
  if (state.movements.some((movement) => movement.referenceId === request.id
    && movement.sourceType === "department_issue" && movement.type === "issue")) {
    return { ok: false, error: "invalid_status" };
  }
  if (request.requesterEmployeeId === input.issuerEmployeeId.trim()) return { ok: false, error: "self_fulfillment" };
  if (!request.approverEmployeeId || request.approverEmployeeId === input.issuerEmployeeId.trim()) {
    return { ok: false, error: "approver_must_differ" };
  }
  const posted = postInventoryMovement(state, {
    type: "issue",
    itemId: request.itemId,
    locationId: request.locationId,
    quantity: request.quantity,
    unitCode: request.unit,
    actorEmployeeId: input.issuerEmployeeId.trim(),
    reason: request.purpose,
    ...(input.fulfilledAt ? { occurredAt: input.fulfilledAt } : {}),
    referenceId: request.id,
  });
  if (!posted.ok) {
    if (posted.error === "insufficient_stock" || posted.error === "missing_balance") return { ok: false, error: posted.error };
    return { ok: false, error: posted.error };
  }
  const fulfilled: DepartmentIssueRequest = {
    ...request,
    status: "fulfilled",
    issuerEmployeeId: input.issuerEmployeeId.trim(),
    fulfilledAt: input.fulfilledAt ?? new Date().toISOString(),
    movementId: posted.movement.id,
  };
  return {
    ok: true,
    request: fulfilled,
    state: { ...posted.state, issueRequests: posted.state.issueRequests.map((candidate) => candidate.id === fulfilled.id ? fulfilled : candidate) },
  };
}


export type InventoryTransferError =
  | "invalid_quantity" | "missing_reason" | "missing_actor" | "unknown_item"
  | "unknown_location" | "scope_mismatch" | "same_location" | "invalid_unit"
  | "invalid_conversion" | "missing_balance" | "insufficient_stock"
  | "transfer_not_found" | "invalid_status" | "self_approval"
  | "unauthorized_approver" | "missing_review_reason" | "approver_must_differ" | "dispatcher_must_differ"
  | "invalid_receipt" | "receipt_exceeds_transit" | "missing_discrepancy_reason";

export type InventoryTransferResult =
  | { ok: true; state: InventoryPreviewState; transfer: InventoryTransfer }
  | { ok: false; error: InventoryTransferError };

export function createInventoryTransfer(
  state: InventoryPreviewState,
  input: {
    itemId: string; sourceLocationId: string; destinationLocationId: string;
    quantity: number; unitCode?: string; requesterEmployeeId: string;
    purpose: string; createdAt?: string;
  },
): InventoryTransferResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000_000) return { ok: false, error: "invalid_quantity" };
  if (!input.purpose.trim()) return { ok: false, error: "missing_reason" };
  if (!input.requesterEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const source = state.locations.find((candidate) => candidate.id === input.sourceLocationId);
  const destination = state.locations.find((candidate) => candidate.id === input.destinationLocationId);
  if (!source || !destination) return { ok: false, error: "unknown_location" };
  if (source.id === destination.id) return { ok: false, error: "same_location" };
  if (item.propertyId !== state.propertyId || source.propertyId !== state.propertyId || destination.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  const unit = input.unitCode ?? item.baseUnit;
  if (!item.units.some((candidate) => candidate.code === unit)) return { ok: false, error: "invalid_unit" };
  const baseQuantity = convertInventoryQuantity(item, input.quantity, unit);
  if (baseQuantity === undefined) return { ok: false, error: "invalid_conversion" };
  const sourceBalance = state.balances.find((balance) => balance.itemId === item.id && balance.locationId === source.id);
  if (!sourceBalance) return { ok: false, error: "missing_balance" };
  if (availableQuantity(sourceBalance) + 0.000001 < baseQuantity) return { ok: false, error: "insufficient_stock" };
  const transfer: InventoryTransfer = {
    id: `TR-${state.transfers.length + 1}`,
    propertyId: state.propertyId,
    itemId: item.id,
    sourceLocationId: source.id,
    destinationLocationId: destination.id,
    quantity: input.quantity,
    baseQuantity,
    unit,
    baseUnit: item.baseUnit,
    purpose: input.purpose.trim(),
    requesterEmployeeId: input.requesterEmployeeId.trim(),
    status: "pending_approval",
    createdAt: input.createdAt ?? new Date().toISOString(),
    dispatchedQuantity: 0,
    receivedQuantity: 0,
    damagedQuantity: 0,
    missingQuantity: 0,
    inTransitQuantity: 0,
    receiptMovementIds: [],
  };
  return { ok: true, transfer, state: { ...state, transfers: [transfer, ...state.transfers] } };
}

export function reviewInventoryTransfer(
  state: InventoryPreviewState,
  input: { transferId: string; actorEmployeeId: string; actorRole: string; decision: "approve" | "reject"; note?: string; reviewedAt?: string },
): InventoryTransferResult {
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  if (!ISSUE_APPROVER_ROLES.includes(input.actorRole)) return { ok: false, error: "unauthorized_approver" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (transfer.status !== "pending_approval") return { ok: false, error: "invalid_status" };
  if (transfer.requesterEmployeeId === input.actorEmployeeId.trim()) return { ok: false, error: "self_approval" };
  const reviewNote = input.note?.trim() ?? "";
  if (input.decision === "reject" && !reviewNote) return { ok: false, error: "missing_review_reason" };
  const updated: InventoryTransfer = {
    ...transfer,
    status: input.decision === "approve" ? "approved" : "rejected",
    approverEmployeeId: input.actorEmployeeId.trim(),
    reviewedAt: input.reviewedAt ?? new Date().toISOString(),
    ...(reviewNote ? { reviewNote } : {}),
  };
  return { ok: true, transfer: updated, state: { ...state, transfers: state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate) } };
}

export function dispatchInventoryTransfer(
  state: InventoryPreviewState,
  input: { transferId: string; dispatcherEmployeeId: string; dispatchedAt?: string },
): InventoryTransferResult {
  if (!input.dispatcherEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (transfer.status !== "approved") return { ok: false, error: "invalid_status" };
  // Defend against a stale transfer snapshot when its dispatch ledger entry already exists.
  if (state.movements.some((movement) => movement.referenceId === transfer.id
    && movement.sourceType === "warehouse_transfer" && movement.type === "issue")) {
    return { ok: false, error: "invalid_status" };
  }
  if (!transfer.approverEmployeeId || transfer.approverEmployeeId === input.dispatcherEmployeeId.trim()) return { ok: false, error: "approver_must_differ" };
  const item = state.items.find((candidate) => candidate.id === transfer.itemId);
  const source = state.locations.find((candidate) => candidate.id === transfer.sourceLocationId);
  const destination = state.locations.find((candidate) => candidate.id === transfer.destinationLocationId);
  if (!item || !source || !destination) return { ok: false, error: !item ? "unknown_item" : "unknown_location" };
  if (item.propertyId !== state.propertyId || source.propertyId !== state.propertyId || destination.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  const posted = postInventoryMovement(state, {
    type: "issue",
    itemId: transfer.itemId,
    locationId: transfer.sourceLocationId,
    quantity: transfer.quantity,
    unitCode: transfer.unit,
    actorEmployeeId: input.dispatcherEmployeeId.trim(),
    reason: `Transfer dispatch: ${transfer.purpose}`,
    ...(input.dispatchedAt ? { occurredAt: input.dispatchedAt } : {}),
    referenceId: transfer.id,
  });
  if (!posted.ok) return { ok: false, error: posted.error };
  const movement = { ...posted.movement, sourceType: "warehouse_transfer" as const };
  const updated: InventoryTransfer = {
    ...transfer,
    status: "in_transit",
    dispatcherEmployeeId: input.dispatcherEmployeeId.trim(),
    dispatchedAt: input.dispatchedAt ?? new Date().toISOString(),
    dispatchedQuantity: transfer.baseQuantity,
    inTransitQuantity: transfer.baseQuantity,
    dispatchMovementId: movement.id,
  };
  return {
    ok: true,
    transfer: updated,
    state: {
      ...posted.state,
      movements: posted.state.movements.map((candidate) => candidate.id === movement.id ? movement : candidate),
      transfers: posted.state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate),
    },
  };
}

export function receiveInventoryTransfer(
  state: InventoryPreviewState,
  input: {
    transferId: string; receiverEmployeeId: string;
    acceptedQuantity: number; damagedQuantity?: number; missingQuantity?: number;
    discrepancyReason?: string; receivedAt?: string;
  },
): InventoryTransferResult {
  if (!input.receiverEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (transfer.status !== "in_transit" && transfer.status !== "partially_received") return { ok: false, error: "invalid_status" };
  // A newer receipt in the ledger than this transfer snapshot means this request is a stale retry.
  if (state.movements.some((movement) => movement.referenceId === transfer.id
    && movement.sourceType === "warehouse_transfer"
    && (movement.type === "receipt" || movement.type === "transfer_discrepancy")
    && (movement.type === "receipt" ? !transfer.receiptMovementIds.includes(movement.id) : !(transfer.discrepancyEventIds ?? []).includes(movement.id)))) {
    return { ok: false, error: "invalid_status" };
  }
  if (!transfer.dispatcherEmployeeId || transfer.dispatcherEmployeeId === input.receiverEmployeeId.trim()) return { ok: false, error: "dispatcher_must_differ" };
  const accepted = input.acceptedQuantity;
  const damaged = input.damagedQuantity ?? 0;
  const missing = input.missingQuantity ?? 0;
  if (![accepted, damaged, missing].every((value) => Number.isFinite(value) && value >= 0)
    || accepted + damaged + missing <= 0
    || accepted + damaged + missing > 1_000_000_000) return { ok: false, error: "invalid_receipt" };
  const hasDiscrepancy = damaged > 0 || missing > 0;
  const discrepancyReason = input.discrepancyReason?.trim() ?? "";
  if (hasDiscrepancy && !discrepancyReason) return { ok: false, error: "missing_discrepancy_reason" };
  const item = state.items.find((candidate) => candidate.id === transfer.itemId);
  const destination = state.locations.find((candidate) => candidate.id === transfer.destinationLocationId);
  if (!item || !destination) return { ok: false, error: !item ? "unknown_item" : "unknown_location" };
  if (item.propertyId !== state.propertyId || destination.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  const acceptedBase = convertInventoryQuantity(item, accepted, transfer.unit) ?? (accepted === 0 ? 0 : undefined);
  const damagedBase = convertInventoryQuantity(item, damaged, transfer.unit) ?? (damaged === 0 ? 0 : undefined);
  const missingBase = convertInventoryQuantity(item, missing, transfer.unit) ?? (missing === 0 ? 0 : undefined);
  if (acceptedBase === undefined || damagedBase === undefined || missingBase === undefined) return { ok: false, error: "invalid_conversion" };
  const totalBase = Math.round((acceptedBase + damagedBase + missingBase) * 1000) / 1000;
  if (totalBase > transfer.inTransitQuantity + 0.000001) return { ok: false, error: "receipt_exceeds_transit" };
  const remaining = Math.max(0, Math.round((transfer.inTransitQuantity - totalBase) * 1000) / 1000);
  const destinationIndex = state.balances.findIndex((balance) => balance.itemId === transfer.itemId && balance.locationId === transfer.destinationLocationId);
  const current = destinationIndex >= 0 ? state.balances[destinationIndex] : undefined;
  const nextBalance = current ? {
    ...current,
    onHand: Math.round((current.onHand + acceptedBase + damagedBase) * 1000) / 1000,
    damaged: Math.round((current.damaged + damagedBase) * 1000) / 1000,
  } : {
    itemId: transfer.itemId,
    locationId: transfer.destinationLocationId,
    onHand: Math.round((acceptedBase + damagedBase) * 1000) / 1000,
    reserved: 0,
    quarantined: 0,
    damaged: damagedBase,
  };
  const receiptMovements: InventoryMovement[] = [];
  if (acceptedBase > 0) {
    receiptMovements.push({
      id: `IM-${state.movements.length + receiptMovements.length + 1}`,
      referenceId: transfer.id,
      sourceType: "warehouse_transfer",
      type: "receipt",
      itemId: transfer.itemId,
      locationId: transfer.destinationLocationId,
      quantity: accepted,
      baseQuantity: acceptedBase,
      unit: transfer.unit,
      baseUnit: transfer.baseUnit,
      actorEmployeeId: input.receiverEmployeeId.trim(),
      occurredAt: input.receivedAt ?? new Date().toISOString(),
      reason: `Transfer receipt: ${transfer.purpose}`,
      stockState: "available",
    });
  }
  if (damagedBase > 0) {
    receiptMovements.push({
      id: `IM-${state.movements.length + receiptMovements.length + 1}`,
      referenceId: transfer.id,
      sourceType: "warehouse_transfer",
      type: "receipt",
      itemId: transfer.itemId,
      locationId: transfer.destinationLocationId,
      quantity: damaged,
      baseQuantity: damagedBase,
      unit: transfer.unit,
      baseUnit: transfer.baseUnit,
      actorEmployeeId: input.receiverEmployeeId.trim(),
      occurredAt: input.receivedAt ?? new Date().toISOString(),
      reason: `Damaged transfer receipt: ${transfer.purpose}`,
      stockState: "damaged",
    });
  }
  const discrepancyEvents: InventoryMovement[] = missingBase > 0 ? [{
    id: `IM-${state.movements.length + receiptMovements.length + 1}`,
    referenceId: transfer.id,
    sourceType: "warehouse_transfer",
    type: "transfer_discrepancy",
    itemId: transfer.itemId,
    locationId: transfer.destinationLocationId,
    quantity: missing,
    baseQuantity: 0,
    unit: transfer.unit,
    baseUnit: transfer.baseUnit,
    actorEmployeeId: input.receiverEmployeeId.trim(),
    occurredAt: input.receivedAt ?? new Date().toISOString(),
    reason: `Missing quantity reported: ${discrepancyReason}`,
    stockState: "available",
  }] : [];
  const updated: InventoryTransfer = {
    ...transfer,
    status: remaining === 0 ? (damaged > 0 || missing > 0 ? "completed_with_discrepancy" : "completed") : "partially_received",
    receivedQuantity: Math.round((transfer.receivedQuantity + acceptedBase) * 1000) / 1000,
    damagedQuantity: Math.round((transfer.damagedQuantity + damagedBase) * 1000) / 1000,
    missingQuantity: Math.round((transfer.missingQuantity + missingBase) * 1000) / 1000,
    inTransitQuantity: remaining,
    receiverEmployeeId: input.receiverEmployeeId.trim(),
    receivedAt: input.receivedAt ?? new Date().toISOString(),
    receiptMovementIds: [...transfer.receiptMovementIds, ...receiptMovements.map((movement) => movement.id)],
    discrepancyEventIds: [...(transfer.discrepancyEventIds ?? []), ...discrepancyEvents.map((movement) => movement.id)],
    discrepancyRecords: hasDiscrepancy ? [...(transfer.discrepancyRecords ?? []), {
      id: `${transfer.id}-DISC-${(transfer.discrepancyRecords ?? []).length + 1}`,
      locationId: transfer.destinationLocationId,
      receiverEmployeeId: input.receiverEmployeeId.trim(), occurredAt: input.receivedAt ?? new Date().toISOString(),
      damagedQuantity: damagedBase, missingQuantity: missingBase, reason: discrepancyReason,
    }] : (transfer.discrepancyRecords ?? []),
  };
  return {
    ok: true,
    transfer: updated,
    state: {
      ...state,
      balances: destinationIndex >= 0
        ? state.balances.map((balance, index) => index === destinationIndex ? nextBalance : balance)
        : [...state.balances, nextBalance],
      movements: [...discrepancyEvents, ...receiptMovements, ...state.movements],
      transfers: state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate),
    },
  };
}


export type InventoryStockCountStatus = "submitted" | "approved" | "adjusted" | "rejected" | "stale";
export interface InventoryStockCount {
  id: string;
  propertyId: string;
  itemId: string;
  locationId: string;
  expectedQuantity: number;
  countedQuantity: number;
  variance: number;
  unit: string;
  counterEmployeeId: string;
  countedAt: string;
  reason: string;
  blindCount: boolean;
  recountOfCountId?: string;
  status: InventoryStockCountStatus;
  reviewerEmployeeId?: string;
  reviewedAt?: string;
  adjustmentMovementId?: string;
  adjustedByEmployeeId?: string;
  adjustedAt?: string;
  staleAt?: string;
}
export type InventoryStockCountError =
  | "invalid_quantity" | "missing_reason" | "missing_actor" | "unknown_item"
  | "unknown_location" | "scope_mismatch" | "invalid_unit" | "invalid_conversion"
  | "missing_balance" | "count_not_found" | "invalid_status" | "self_review" | "invalid_recount_reference"
  | "unauthorized_reviewer" | "insufficient_stock" | "stale_snapshot";
export type InventoryStockCountResult =
  | { ok: true; state: InventoryPreviewState; count: InventoryStockCount }
  | { ok: false; error: InventoryStockCountError; state?: InventoryPreviewState; count?: InventoryStockCount };

export function submitInventoryStockCount(
  state: InventoryPreviewState,
  input: {
    itemId: string; locationId: string; countedQuantity: number; unitCode?: string;
    counterEmployeeId: string; reason: string; blindCount?: boolean; recountOfCountId?: string; countedAt?: string;
  },
): InventoryStockCountResult {
  if (!Number.isFinite(input.countedQuantity) || input.countedQuantity < 0 || input.countedQuantity > 1_000_000_000) return { ok: false, error: "invalid_quantity" };
  if (!input.reason.trim()) return { ok: false, error: "missing_reason" };
  if (!input.counterEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const item = state.items.find((candidate) => candidate.id === input.itemId);
  if (!item) return { ok: false, error: "unknown_item" };
  const location = state.locations.find((candidate) => candidate.id === input.locationId);
  if (!location) return { ok: false, error: "unknown_location" };
  if (item.propertyId !== state.propertyId || location.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  const unit = input.unitCode ?? item.baseUnit;
  if (!item.units.some((candidate) => candidate.code === unit)) return { ok: false, error: "invalid_unit" };
  const countedBase = input.countedQuantity === 0 ? 0 : convertInventoryQuantity(item, input.countedQuantity, unit);
  if (countedBase === undefined) return { ok: false, error: "invalid_conversion" };
  if (input.recountOfCountId) {
    const previous = state.stockCounts.find((candidate) => candidate.id === input.recountOfCountId);
    if (!previous || !(previous.status === "rejected" || previous.status === "stale") || previous.itemId !== item.id || previous.locationId !== location.id) return { ok: false, error: "invalid_recount_reference" };
  }
  const balance = state.balances.find((candidate) => candidate.itemId === item.id && candidate.locationId === location.id);
  if (!balance) return { ok: false, error: "missing_balance" };
  const expected = Math.round(balance.onHand * 1000) / 1000;
  const variance = Math.round((countedBase - expected) * 1000) / 1000;
  const count: InventoryStockCount = {
    id: `SC-${state.stockCounts.length + 1}`, propertyId: state.propertyId,
    itemId: item.id, locationId: location.id, expectedQuantity: expected,
    countedQuantity: countedBase, variance, unit: item.baseUnit, counterEmployeeId: input.counterEmployeeId.trim(),
    countedAt: input.countedAt ?? new Date().toISOString(), reason: input.reason.trim(), blindCount: input.blindCount ?? false, ...(input.recountOfCountId ? { recountOfCountId: input.recountOfCountId } : {}), status: "submitted",
  };
  return { ok: true, count, state: { ...state, stockCounts: [count, ...state.stockCounts] } };
}

export function reviewInventoryStockCount(
  state: InventoryPreviewState,
  input: {
    countId: string; reviewerEmployeeId: string; reviewerRole: string;
    decision: "approve" | "reject"; reviewedAt?: string;
  },
): InventoryStockCountResult {
  if (!input.reviewerEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  if (!ISSUE_APPROVER_ROLES.includes(input.reviewerRole)) return { ok: false, error: "unauthorized_reviewer" };
  const count = state.stockCounts.find((candidate) => candidate.id === input.countId);
  if (!count) return { ok: false, error: "count_not_found" };
  if (count.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (count.status !== "submitted") return { ok: false, error: "invalid_status" };
  if (count.counterEmployeeId === input.reviewerEmployeeId.trim()) return { ok: false, error: "self_review" };
  const reviewedAt = input.reviewedAt ?? new Date().toISOString();
  const reviewed = {
    ...count,
    status: input.decision === "approve" ? "approved" as const : "rejected" as const,
    reviewerEmployeeId: input.reviewerEmployeeId.trim(),
    reviewedAt,
  };
  return {
    ok: true,
    count: reviewed,
    state: { ...state, stockCounts: state.stockCounts.map((candidate) => candidate.id === count.id ? reviewed : candidate) },
  };
}

export function postApprovedInventoryStockCountAdjustment(
  state: InventoryPreviewState,
  input: { countId: string; adjusterEmployeeId: string; adjusterRole: string; adjustedAt?: string },
): InventoryStockCountResult {
  const actorId = input.adjusterEmployeeId.trim();
  if (!actorId) return { ok: false, error: "missing_actor" };
  if (!ISSUE_APPROVER_ROLES.includes(input.adjusterRole)) return { ok: false, error: "unauthorized_reviewer" };
  const count = state.stockCounts.find((candidate) => candidate.id === input.countId);
  if (!count) return { ok: false, error: "count_not_found" };
  if (count.propertyId !== state.propertyId) return { ok: false, error: "scope_mismatch" };
  if (count.status !== "approved" || count.variance === 0 || count.adjustmentMovementId) return { ok: false, error: "invalid_status" };
  if (actorId === count.counterEmployeeId || actorId === count.reviewerEmployeeId) return { ok: false, error: "self_review" };
  const balanceIndex = state.balances.findIndex((candidate) => candidate.itemId === count.itemId && candidate.locationId === count.locationId);
  const balance = state.balances[balanceIndex];
  if (!balance) return { ok: false, error: "missing_balance" };
  if (Math.abs(balance.onHand - count.expectedQuantity) > 0.000001) {
    const stale = { ...count, status: "stale" as const, staleAt: input.adjustedAt ?? new Date().toISOString() };
    const nextState = { ...state, stockCounts: state.stockCounts.map((candidate) => candidate.id === count.id ? stale : candidate) };
    return { ok: false, error: "stale_snapshot", state: nextState, count: stale };
  }
  const nextOnHand = Math.round((balance.onHand + count.variance) * 1000) / 1000;
  if (nextOnHand < balance.reserved + balance.quarantined + balance.damaged - 0.000001) return { ok: false, error: "insufficient_stock" };
  const adjustedAt = input.adjustedAt ?? new Date().toISOString();
  const movement: InventoryMovement = {
    id: `IM-${state.movements.length + 1}`, referenceId: count.id,
    type: "count_adjustment", adjustmentDelta: count.variance, itemId: count.itemId, locationId: count.locationId,
    quantity: Math.abs(count.variance), baseQuantity: Math.abs(count.variance),
    unit: count.unit, baseUnit: count.unit, actorEmployeeId: actorId,
    occurredAt: adjustedAt, reason: `Posted approved stock count variance: ${count.reason}`, stockState: "available",
  };
  const updated = { ...count, status: "adjusted" as const, adjustmentMovementId: movement.id, adjustedByEmployeeId: actorId, adjustedAt };
  const balances = state.balances.map((candidate, index) => index === balanceIndex ? { ...candidate, onHand: nextOnHand } : candidate);
  return {
    ok: true, count: updated,
    state: {
      ...state, balances, movements: [...state.movements, movement],
      stockCounts: state.stockCounts.map((candidate) => candidate.id === count.id ? updated : candidate),
    },
  };
}


/**
 * Portfolio-level transfer preview. Each node owns an isolated inventory state;
 * the coordinator links the two states without merging property balances.
 */
export interface InventoryNetworkNode {
  id: string;
  type: "central_warehouse" | "property_warehouse";
  inventory: InventoryPreviewState;
}
export interface InventoryPortfolioState {
  companyId: string;
  nodes: InventoryNetworkNode[];
  transfers: InventoryPortfolioTransfer[];
}
export type InventoryPortfolioTransferStatus =
  | "pending_approval" | "approved" | "rejected" | "in_transit"
  | "partially_received" | "completed" | "completed_with_discrepancy";
export interface InventoryPortfolioDiscrepancy {
  id: string;
  locationId: string;
  receiverEmployeeId: string;
  occurredAt: string;
  damagedQuantity: number;
  missingQuantity: number;
  reason: string;
}
export interface InventoryPortfolioTransfer {
  id: string;
  transferKind: "standard" | "return_to_origin";
  relatedTransferId?: string;
  companyId: string;
  sourceNodeId: string;
  destinationNodeId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  sourceItemId: string;
  destinationItemId: string;
  itemSku: string;
  quantity: number;
  baseQuantity: number;
  unit: string;
  baseUnit: string;
  purpose: string;
  requesterEmployeeId: string;
  approverEmployeeId?: string;
  dispatcherEmployeeId?: string;
  receiverEmployeeId?: string;
  status: InventoryPortfolioTransferStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  dispatchedAt?: string;
  receivedAt?: string;
  dispatchedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  missingQuantity: number;
  inTransitQuantity: number;
  dispatchMovementId?: string;
  receiptMovementIds: string[];
  discrepancyRecords?: InventoryPortfolioDiscrepancy[];
  discrepancyEventIds?: string[];
}
export interface InventoryPortfolioUnitSummary {
  baseUnit: string;
  inTransitQuantity: number;
  damagedQuantity: number;
  missingQuantity: number;
  transferCount: number;
  discrepancyCount: number;
}

export function getInventoryPortfolioUnitSummary(
  state: InventoryPortfolioState,
): InventoryPortfolioUnitSummary[] {
  const summaries = new Map<string, InventoryPortfolioUnitSummary>();
  for (const transfer of state.transfers) {
    const current = summaries.get(transfer.baseUnit) ?? {
      baseUnit: transfer.baseUnit, inTransitQuantity: 0, damagedQuantity: 0,
      missingQuantity: 0, transferCount: 0, discrepancyCount: 0,
    };
    current.inTransitQuantity += transfer.inTransitQuantity;
    current.damagedQuantity += transfer.damagedQuantity;
    current.missingQuantity += transfer.missingQuantity;
    current.transferCount += 1;
    if (transfer.damagedQuantity > 0 || transfer.missingQuantity > 0) current.discrepancyCount += 1;
    summaries.set(transfer.baseUnit, current);
  }
  return [...summaries.values()].sort((a, b) => a.baseUnit.localeCompare(b.baseUnit));
}

export function getInventoryPortfolioInTransitQuantity(transfer: InventoryPortfolioTransfer): number {
  if (!Number.isFinite(transfer.quantity) || transfer.quantity <= 0
    || !Number.isFinite(transfer.baseQuantity) || transfer.baseQuantity <= 0
    || !Number.isFinite(transfer.inTransitQuantity) || transfer.inTransitQuantity < 0) return 0;
  const baseUnitsPerTransferUnit = transfer.baseQuantity / transfer.quantity;
  return Math.round((transfer.inTransitQuantity / baseUnitsPerTransferUnit) * 1000) / 1000;
}

export function getInventoryPortfolioReturnQuantity(transfer: InventoryPortfolioTransfer): number {
  if (!Number.isFinite(transfer.quantity) || transfer.quantity <= 0
    || !Number.isFinite(transfer.baseQuantity) || transfer.baseQuantity <= 0
    || !Number.isFinite(transfer.receivedQuantity) || transfer.receivedQuantity < 0) return 0;
  const baseUnitsPerTransferUnit = transfer.baseQuantity / transfer.quantity;
  return Math.round((transfer.receivedQuantity / baseUnitsPerTransferUnit) * 1000) / 1000;
}

/** Remaining accepted quantity that has not already been requested for return.
 * Pending, approved, dispatched, and completed returns all reserve their quantity;
 * rejected returns release it. The result is expressed in the original transfer unit.
 */
export function getRemainingInventoryPortfolioReturnQuantity(
  state: InventoryPortfolioState,
  transfer: InventoryPortfolioTransfer,
): number {
  if (!Number.isFinite(transfer.quantity) || transfer.quantity <= 0
    || !Number.isFinite(transfer.baseQuantity) || transfer.baseQuantity <= 0
    || !Number.isFinite(transfer.receivedQuantity) || transfer.receivedQuantity <= 0) return 0;
  const reservedBase = state.transfers
    .filter((candidate) => candidate.relatedTransferId === transfer.id
      && candidate.transferKind === "return_to_origin" && candidate.status !== "rejected")
    .reduce((total, candidate) => total + candidate.baseQuantity, 0);
  const remainingBase = Math.max(0, transfer.receivedQuantity - reservedBase);
  const baseUnitsPerTransferUnit = transfer.baseQuantity / transfer.quantity;
  return Math.round((remainingBase / baseUnitsPerTransferUnit) * 1000) / 1000;
}

export type InventoryPortfolioTransferError =
  | "invalid_quantity" | "missing_reason" | "missing_actor" | "unknown_node"
  | "same_node" | "unknown_item" | "unknown_location" | "scope_mismatch"
  | "catalogue_mismatch" | "invalid_unit" | "invalid_conversion"
  | "missing_balance" | "insufficient_stock" | "transfer_not_found"
  | "invalid_status" | "self_approval" | "unauthorized_approver" | "missing_review_reason"
  | "approver_must_differ" | "dispatcher_must_differ" | "invalid_receipt"
  | "receipt_exceeds_transit" | "original_transfer_not_returnable" | "return_quantity_exceeded" | "missing_discrepancy_reason";
export type InventoryPortfolioTransferResult =
  | { ok: true; state: InventoryPortfolioState; transfer: InventoryPortfolioTransfer }
  | { ok: false; error: InventoryPortfolioTransferError };

const CENTRAL_TRANSFER_APPROVER_ROLES = [
  "platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector",
];

export function canApproveInventoryPortfolioTransfer(actorRole: string): boolean {
  return CENTRAL_TRANSFER_APPROVER_ROLES.includes(actorRole);
}

export function createInventoryPortfolioState(
  companyId: string,
  nodes: InventoryNetworkNode[],
): InventoryPortfolioState {
  return { companyId, nodes: [...nodes], transfers: [] };
}

export function createInventoryPortfolioTransfer(
  state: InventoryPortfolioState,
  input: {
    sourceNodeId: string; destinationNodeId: string;
    sourceLocationId: string; destinationLocationId: string;
    itemSku: string; quantity: number; unitCode?: string;
    requesterEmployeeId: string; purpose: string; createdAt?: string;
  },
): InventoryPortfolioTransferResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1_000_000_000) return { ok: false, error: "invalid_quantity" };
  if (!input.purpose.trim()) return { ok: false, error: "missing_reason" };
  if (!input.requesterEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const sourceNode = state.nodes.find((node) => node.id === input.sourceNodeId);
  const destinationNode = state.nodes.find((node) => node.id === input.destinationNodeId);
  if (!sourceNode || !destinationNode) return { ok: false, error: "unknown_node" };
  if (sourceNode.id === destinationNode.id) return { ok: false, error: "same_node" };
  const sourceItem = sourceNode.inventory.items.find((item) => item.sku === input.itemSku);
  const destinationItem = destinationNode.inventory.items.find((item) => item.sku === input.itemSku);
  if (!sourceItem || !destinationItem) return { ok: false, error: "unknown_item" };
  if (sourceItem.baseUnit !== destinationItem.baseUnit
    || sourceItem.category !== destinationItem.category
    || sourceItem.units.some((unit) => {
      const counterpart = destinationItem.units.find((candidate) => candidate.code === unit.code);
      return !counterpart || counterpart.toBaseFactor !== unit.toBaseFactor;
    })) return { ok: false, error: "catalogue_mismatch" };
  const sourceLocation = sourceNode.inventory.locations.find((location) => location.id === input.sourceLocationId);
  const destinationLocation = destinationNode.inventory.locations.find((location) => location.id === input.destinationLocationId);
  if (!sourceLocation || !destinationLocation) return { ok: false, error: "unknown_location" };
  if (sourceLocation.propertyId !== sourceNode.inventory.propertyId || destinationLocation.propertyId !== destinationNode.inventory.propertyId) return { ok: false, error: "scope_mismatch" };
  const unit = input.unitCode ?? sourceItem.baseUnit;
  if (!sourceItem.units.some((candidate) => candidate.code === unit)) return { ok: false, error: "invalid_unit" };
  const baseQuantity = convertInventoryQuantity(sourceItem, input.quantity, unit);
  if (baseQuantity === undefined) return { ok: false, error: "invalid_conversion" };
  const sourceBalance = sourceNode.inventory.balances.find((balance) => balance.itemId === sourceItem.id && balance.locationId === sourceLocation.id);
  if (!sourceBalance) return { ok: false, error: "missing_balance" };
  if (availableQuantity(sourceBalance) + 0.000001 < baseQuantity) return { ok: false, error: "insufficient_stock" };
  const transfer: InventoryPortfolioTransfer = {
    id: `PTR-${state.transfers.length + 1}`, transferKind: "standard", companyId: state.companyId,
    sourceNodeId: sourceNode.id, destinationNodeId: destinationNode.id,
    sourceLocationId: sourceLocation.id, destinationLocationId: destinationLocation.id,
    sourceItemId: sourceItem.id, destinationItemId: destinationItem.id,
    itemSku: sourceItem.sku, quantity: input.quantity, baseQuantity, unit,
    baseUnit: sourceItem.baseUnit, purpose: input.purpose.trim(),
    requesterEmployeeId: input.requesterEmployeeId.trim(), status: "pending_approval",
    createdAt: input.createdAt ?? new Date().toISOString(), dispatchedQuantity: 0,
    receivedQuantity: 0, damagedQuantity: 0, missingQuantity: 0,
    inTransitQuantity: 0, receiptMovementIds: [], discrepancyRecords: [],
  };
  return { ok: true, transfer, state: { ...state, transfers: [transfer, ...state.transfers] } };
}

export function reviewInventoryPortfolioTransfer(
  state: InventoryPortfolioState,
  input: { transferId: string; actorEmployeeId: string; actorRole: string; decision: "approve" | "reject"; note?: string; reviewedAt?: string },
): InventoryPortfolioTransferResult {
  if (!input.actorEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  if (!canApproveInventoryPortfolioTransfer(input.actorRole)) return { ok: false, error: "unauthorized_approver" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.companyId !== state.companyId) return { ok: false, error: "scope_mismatch" };
  if (transfer.status !== "pending_approval") return { ok: false, error: "invalid_status" };
  if (transfer.requesterEmployeeId === input.actorEmployeeId.trim()) return { ok: false, error: "self_approval" };
  const reviewNote = input.note?.trim() ?? "";
  if (input.decision === "reject" && !reviewNote) return { ok: false, error: "missing_review_reason" };
  const updated = { ...transfer, status: input.decision === "approve" ? "approved" as const : "rejected" as const, approverEmployeeId: input.actorEmployeeId.trim(), reviewedAt: input.reviewedAt ?? new Date().toISOString(), ...(reviewNote ? { reviewNote } : {}) };
  return { ok: true, transfer: updated, state: { ...state, transfers: state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate) } };
}

export function dispatchInventoryPortfolioTransfer(
  state: InventoryPortfolioState,
  input: { transferId: string; dispatcherEmployeeId: string; dispatchedAt?: string },
): InventoryPortfolioTransferResult {
  if (!input.dispatcherEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.status !== "approved") return { ok: false, error: "invalid_status" };
  if (!transfer.approverEmployeeId || transfer.approverEmployeeId === input.dispatcherEmployeeId.trim()) return { ok: false, error: "approver_must_differ" };
  const sourceNodeIndex = state.nodes.findIndex((node) => node.id === transfer.sourceNodeId);
  const sourceNode = state.nodes[sourceNodeIndex];
  if (!sourceNode) return { ok: false, error: "unknown_node" };
  if (sourceNode.inventory.movements.some((movement) => movement.referenceId === transfer.id
    && movement.sourceType === "warehouse_transfer" && movement.type === "issue")) {
    return { ok: false, error: "invalid_status" };
  }
  const posted = postInventoryMovement(sourceNode.inventory, {
    type: "issue", itemId: transfer.sourceItemId, locationId: transfer.sourceLocationId,
    quantity: transfer.quantity, unitCode: transfer.unit,
    actorEmployeeId: input.dispatcherEmployeeId.trim(),
    reason: `Portfolio transfer dispatch: ${transfer.purpose}`,
    ...(input.dispatchedAt ? { occurredAt: input.dispatchedAt } : {}),
    referenceId: transfer.id,
  });
  if (!posted.ok) return { ok: false, error: posted.error === "insufficient_stock" ? "insufficient_stock" : posted.error === "missing_balance" ? "missing_balance" : posted.error === "unknown_item" ? "unknown_item" : posted.error === "unknown_location" ? "unknown_location" : "scope_mismatch" };
  const movement = { ...posted.movement, sourceType: "warehouse_transfer" as const };
  const updated: InventoryPortfolioTransfer = {
    ...transfer, status: "in_transit", dispatcherEmployeeId: input.dispatcherEmployeeId.trim(),
    dispatchedAt: input.dispatchedAt ?? new Date().toISOString(),
    dispatchedQuantity: transfer.baseQuantity, inTransitQuantity: transfer.baseQuantity,
    dispatchMovementId: movement.id,
  };
  const nodes = state.nodes.map((node, index) => index === sourceNodeIndex
    ? { ...node, inventory: { ...posted.state, movements: posted.state.movements.map((entry) => entry.id === movement.id ? movement : entry) } }
    : node);
  return { ok: true, transfer: updated, state: { ...state, nodes, transfers: state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate) } };
}

export function receiveInventoryPortfolioTransfer(
  state: InventoryPortfolioState,
  input: { transferId: string; receiverEmployeeId: string; acceptedQuantity: number; damagedQuantity?: number; missingQuantity?: number; discrepancyReason?: string; receivedAt?: string },
): InventoryPortfolioTransferResult {
  if (!input.receiverEmployeeId.trim()) return { ok: false, error: "missing_actor" };
  const transfer = state.transfers.find((candidate) => candidate.id === input.transferId);
  if (!transfer) return { ok: false, error: "transfer_not_found" };
  if (transfer.status !== "in_transit" && transfer.status !== "partially_received") return { ok: false, error: "invalid_status" };
  const destinationSnapshot = state.nodes.find((node) => node.id === transfer.destinationNodeId);
  if (destinationSnapshot?.inventory.movements.some((movement) => movement.referenceId === transfer.id
    && movement.sourceType === "warehouse_transfer"
    && (movement.type === "receipt" || movement.type === "transfer_discrepancy")
    && (movement.type === "receipt" ? !transfer.receiptMovementIds.includes(movement.id) : !(transfer.discrepancyEventIds ?? []).includes(movement.id)))) {
    return { ok: false, error: "invalid_status" };
  }
  if (!transfer.dispatcherEmployeeId || transfer.dispatcherEmployeeId === input.receiverEmployeeId.trim()) return { ok: false, error: "dispatcher_must_differ" };
  const accepted = input.acceptedQuantity, damaged = input.damagedQuantity ?? 0, missing = input.missingQuantity ?? 0;
  if (![accepted, damaged, missing].every((value) => Number.isFinite(value) && value >= 0)
    || accepted + damaged + missing <= 0 || accepted + damaged + missing > 1_000_000_000) return { ok: false, error: "invalid_receipt" };
  const hasDiscrepancy = damaged > 0 || missing > 0;
  const discrepancyReason = input.discrepancyReason?.trim() ?? "";
  if (hasDiscrepancy && !discrepancyReason) return { ok: false, error: "missing_discrepancy_reason" };
  const destinationNodeIndex = state.nodes.findIndex((node) => node.id === transfer.destinationNodeId);
  const destinationNode = state.nodes[destinationNodeIndex];
  if (!destinationNode) return { ok: false, error: "unknown_node" };
  const item = destinationNode.inventory.items.find((candidate) => candidate.id === transfer.destinationItemId);
  const location = destinationNode.inventory.locations.find((candidate) => candidate.id === transfer.destinationLocationId);
  if (!item || !location) return { ok: false, error: !item ? "unknown_item" : "unknown_location" };
  if (location.propertyId !== destinationNode.inventory.propertyId
    || item.sku !== transfer.itemSku || item.baseUnit !== transfer.baseUnit) return { ok: false, error: "scope_mismatch" };
  const acceptedBase = accepted === 0 ? 0 : convertInventoryQuantity(item, accepted, transfer.unit);
  const damagedBase = damaged === 0 ? 0 : convertInventoryQuantity(item, damaged, transfer.unit);
  const missingBase = missing === 0 ? 0 : convertInventoryQuantity(item, missing, transfer.unit);
  if (acceptedBase === undefined || damagedBase === undefined || missingBase === undefined) return { ok: false, error: "invalid_conversion" };
  const total = Math.round((acceptedBase + damagedBase + missingBase) * 1000) / 1000;
  if (total > transfer.inTransitQuantity + 0.000001) return { ok: false, error: "receipt_exceeds_transit" };
  const remaining = Math.max(0, Math.round((transfer.inTransitQuantity - total) * 1000) / 1000);
  const currentIndex = destinationNode.inventory.balances.findIndex((balance) => balance.itemId === item.id && balance.locationId === location.id);
  const current = destinationNode.inventory.balances[currentIndex];
  const receivedStock = Math.round((acceptedBase + damagedBase) * 1000) / 1000;
  const nextBalance: InventoryBalance = current
    ? { ...current, onHand: Math.round((current.onHand + receivedStock) * 1000) / 1000, damaged: Math.round((current.damaged + damagedBase) * 1000) / 1000 }
    : { itemId: item.id, locationId: location.id, onHand: receivedStock, reserved: 0, quarantined: 0, damaged: damagedBase };
  const now = input.receivedAt ?? new Date().toISOString();
  const receiptMovements: InventoryMovement[] = [];
  const discrepancyEvents: InventoryMovement[] = [];
  const addMovement = (quantity: number, baseQuantity: number, stockState: "available" | "damaged", reason: string) => {
    if (baseQuantity <= 0) return;
    receiptMovements.push({
      id: `IM-${destinationNode.inventory.movements.length + receiptMovements.length + 1}`,
      referenceId: transfer.id, sourceType: "warehouse_transfer", type: "receipt",
      itemId: item.id, locationId: location.id, quantity, baseQuantity,
      unit: transfer.unit, baseUnit: transfer.baseUnit, actorEmployeeId: input.receiverEmployeeId.trim(),
      occurredAt: now, reason, stockState,
    });
  };
  addMovement(accepted, acceptedBase, "available", `Portfolio transfer receipt: ${transfer.purpose}`);
  addMovement(damaged, damagedBase, "damaged", `Damaged portfolio transfer receipt: ${discrepancyReason}`);
  if (missingBase > 0) {
    discrepancyEvents.push({
      id: `IM-${destinationNode.inventory.movements.length + receiptMovements.length + 1}`,
      referenceId: transfer.id, sourceType: "warehouse_transfer", type: "transfer_discrepancy",
      itemId: item.id, locationId: location.id, quantity: missing, baseQuantity: 0,
      unit: transfer.unit, baseUnit: transfer.baseUnit, actorEmployeeId: input.receiverEmployeeId.trim(),
      occurredAt: now, reason: `Missing quantity reported: ${discrepancyReason}`, stockState: "available",
    });
  }
  const destinationInventory = {
    ...destinationNode.inventory,
    balances: currentIndex >= 0
      ? destinationNode.inventory.balances.map((balance, index) => index === currentIndex ? nextBalance : balance)
      : [...destinationNode.inventory.balances, nextBalance],
    movements: [...discrepancyEvents, ...receiptMovements, ...destinationNode.inventory.movements],
  };
  const updated: InventoryPortfolioTransfer = {
    ...transfer,
    status: remaining === 0 ? (damaged > 0 || missing > 0 ? "completed_with_discrepancy" : "completed") : "partially_received",
    receivedQuantity: Math.round((transfer.receivedQuantity + acceptedBase) * 1000) / 1000,
    damagedQuantity: Math.round((transfer.damagedQuantity + damagedBase) * 1000) / 1000,
    missingQuantity: Math.round((transfer.missingQuantity + missingBase) * 1000) / 1000,
    inTransitQuantity: remaining, receiverEmployeeId: input.receiverEmployeeId.trim(),
    receivedAt: now, receiptMovementIds: [...transfer.receiptMovementIds, ...receiptMovements.map((movement) => movement.id)],
    discrepancyEventIds: [...(transfer.discrepancyEventIds ?? []), ...discrepancyEvents.map((movement) => movement.id)],
    discrepancyRecords: hasDiscrepancy ? [...(transfer.discrepancyRecords ?? []), {
      id: `${transfer.id}-DISC-${(transfer.discrepancyRecords ?? []).length + 1}`,
      locationId: transfer.destinationLocationId,
      receiverEmployeeId: input.receiverEmployeeId.trim(), occurredAt: now,
      damagedQuantity: damagedBase, missingQuantity: missingBase, reason: discrepancyReason,
    }] : (transfer.discrepancyRecords ?? []),
  };
  return {
    ok: true, transfer: updated,
    state: {
      ...state,
      nodes: state.nodes.map((node, index) => index === destinationNodeIndex ? { ...node, inventory: destinationInventory } : node),
      transfers: state.transfers.map((candidate) => candidate.id === updated.id ? updated : candidate),
    },
  };
}


/**
 * Creates a linked reverse transfer for accepted quantities already received
 * at the destination. It uses the same approval/dispatch/receipt lifecycle;
 * no balance is changed until the return is dispatched and received.
 */
export function createInventoryPortfolioReturnTransfer(
  state: InventoryPortfolioState,
  input: {
    originalTransferId: string; quantity: number; requesterEmployeeId: string;
    purpose: string; createdAt?: string;
  },
): InventoryPortfolioTransferResult {
  const original = state.transfers.find((candidate) => candidate.id === input.originalTransferId);
  if (!original || original.companyId !== state.companyId
    || original.transferKind === "return_to_origin"
    || !["completed", "completed_with_discrepancy", "partially_received"].includes(original.status)
    || original.receivedQuantity <= 0) return { ok: false, error: "original_transfer_not_returnable" };
  const alreadyRequested = state.transfers
    .filter((candidate) => candidate.relatedTransferId === original.id && candidate.transferKind === "return_to_origin" && candidate.status !== "rejected")
    .reduce((total, candidate) => total + candidate.baseQuantity, 0);
  const originalDestination = state.nodes.find((node) => node.id === original.destinationNodeId);
  const returnItem = originalDestination?.inventory.items.find((item) => item.id === original.destinationItemId);
  if (!returnItem) return { ok: false, error: "unknown_item" };
  const returnBase = convertInventoryQuantity(returnItem, input.quantity, original.unit);
  if (returnBase === undefined || returnBase <= 0) return { ok: false, error: "invalid_conversion" };
  if (alreadyRequested + returnBase > original.receivedQuantity + 0.000001) return { ok: false, error: "return_quantity_exceeded" };
  const created = createInventoryPortfolioTransfer(state, {
    sourceNodeId: original.destinationNodeId,
    destinationNodeId: original.sourceNodeId,
    sourceLocationId: original.destinationLocationId,
    destinationLocationId: original.sourceLocationId,
    itemSku: original.itemSku,
    quantity: input.quantity,
    unitCode: original.unit,
    requesterEmployeeId: input.requesterEmployeeId,
    purpose: input.purpose,
    ...(input.createdAt ? { createdAt: input.createdAt } : {}),
  });
  if (!created.ok) return created;
  const linked: InventoryPortfolioTransfer = {
    ...created.transfer,
    transferKind: "return_to_origin",
    relatedTransferId: original.id,
  };
  return {
    ok: true,
    transfer: linked,
    state: {
      ...created.state,
      transfers: created.state.transfers.map((candidate) => candidate.id === linked.id ? linked : candidate),
    },
  };
}

/** Replace just one property node while retaining the company transfer register and other property balances. */
export function replacePropertyInventory(portfolio: InventoryPortfolioState, propertyId: string, next: InventoryPreviewState): InventoryPortfolioState | null {
  const matches = portfolio.nodes.filter(node => node.id === propertyId && node.type === "property_warehouse");
  if (!propertyId || matches.length !== 1 || next.propertyId !== propertyId || next.items.some(item=>item.propertyId!==propertyId) || next.locations.some(location=>location.propertyId!==propertyId)) return null;
  return { ...portfolio, nodes: portfolio.nodes.map(node=>node===matches[0]?{...node,inventory:next}:node) };
}
