import { describe, expect, it } from "vitest";
import { availableQuantity, convertInventoryQuantity, createInventoryItem, createInventorySubStore, createInventoryPreview, inspectQuarantinedStock, postInventoryMovement, reverseInventoryMovement, createDepartmentIssueRequest, reviewDepartmentIssueRequest, fulfillDepartmentIssueRequest, createInventoryTransfer, reviewInventoryTransfer, dispatchInventoryTransfer, receiveInventoryTransfer, submitInventoryStockCount, reviewInventoryStockCount, postApprovedInventoryStockCountAdjustment, createInventoryPortfolioState, createInventoryPortfolioTransfer, reviewInventoryPortfolioTransfer, dispatchInventoryPortfolioTransfer, receiveInventoryPortfolioTransfer, createInventoryPortfolioReturnTransfer, getInventoryPortfolioReturnQuantity, getRemainingInventoryPortfolioReturnQuantity, getInventoryPortfolioInTransitQuantity, getInventoryPortfolioUnitSummary, canApproveInventoryPortfolioTransfer } from "@/services/inventory-preview";

const propertyId = "property-demo";
const valid = {
  type: "issue" as const,
  itemId: "ITM-HSK-002",
  locationId: "LOC-HK",
  quantity: 3,
  actorEmployeeId: "EMP-INV-01",
  reason: "Department replenishment",
  occurredAt: "2026-12-03T10:00:00.000Z",
};

describe("inventory preview ledger", () => {
  it("derives available stock after reservations and stock-state exclusions", () => {
    const state = createInventoryPreview(propertyId);
    const balance = state.balances.find((row) => row.itemId === "ITM-HSK-002" && row.locationId === "LOC-MAIN")!;
    expect(availableQuantity(balance)).toBe(42);
  });

  it("reverses eligible ledger movements with a linked compensating entry and blocks duplicate or unsafe reversals", () => {
    const state = createInventoryPreview(propertyId);
    const receipt = postInventoryMovement(state, {
      ...valid, type: "receipt", quantity: 5, locationId: "LOC-MAIN",
    });
    expect(receipt.ok).toBe(true);
    if (!receipt.ok) return;
    const reversedReceipt = reverseInventoryMovement(receipt.state, {
      movementId: receipt.movement.id, actorEmployeeId: "EMP-INV-02",
      reason: "Correct an incorrectly posted receipt", occurredAt: "2026-12-04T10:00:00.000Z",
    });
    expect(reversedReceipt.ok).toBe(true);
    if (!reversedReceipt.ok) return;
    expect(reversedReceipt.movement.type).toBe("reversal");
    expect(reversedReceipt.movement.reversalOfMovementId).toBe(receipt.movement.id);
    expect(reversedReceipt.movement.referenceId).toBe(receipt.movement.id);
    expect(reversedReceipt.movement.adjustmentDelta).toBe(-5);
    expect(reversedReceipt.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === "LOC-MAIN")?.onHand).toBe(48);
    expect(reversedReceipt.state.movements).toHaveLength(2);
    expect(reverseInventoryMovement(reversedReceipt.state, {
      movementId: receipt.movement.id, actorEmployeeId: "EMP-INV-03", reason: "Duplicate attempt",
    })).toMatchObject({ ok: false, error: "movement_already_reversed" });

    const issued = postInventoryMovement(state, valid);
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;
    const reversedIssue = reverseInventoryMovement(issued.state, {
      movementId: issued.movement.id, actorEmployeeId: "EMP-INV-02", reason: "Undo erroneous issue",
    });
    expect(reversedIssue.ok).toBe(true);
    if (reversedIssue.ok) {
      expect(reversedIssue.movement.adjustmentDelta).toBe(3);
      expect(reversedIssue.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)?.onHand)
        .toBe(state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)?.onHand);
    }

    const unsafeState = {
      ...receipt.state,
      balances: receipt.state.balances.map((row) =>
        row.itemId === valid.itemId && row.locationId === "LOC-MAIN" ? { ...row, onHand: 2 } : row),
    };
    expect(reverseInventoryMovement(unsafeState, {
      movementId: receipt.movement.id, actorEmployeeId: "EMP-INV-02", reason: "Cannot reduce below committed stock",
    })).toMatchObject({ ok: false, error: "insufficient_stock" });
  });

  it("posts a receipt as a positive ledger movement and increases on-hand", () => {
    const state = createInventoryPreview(propertyId);
    const result = postInventoryMovement(state, { ...valid, type: "receipt", quantity: 5, locationId: "LOC-MAIN" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.movement.baseQuantity).toBe(5);
    expect(result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === "LOC-MAIN")?.onHand).toBe(53);
    expect(state.balances.find((row) => row.itemId === valid.itemId && row.locationId === "LOC-MAIN")?.onHand).toBe(48);
  });

  it("records returned stock in quarantine until it is inspected", () => {
    const state = createInventoryPreview(propertyId);
    const before = state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    const result = postInventoryMovement(state, { ...valid, type: "return", quantity: 2, unitCode: "litre" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.movement).toMatchObject({ type: "return", quantity: 2, unit: "litre", baseQuantity: 2, stockState: "quarantined" });
    const after = result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    expect(after.onHand).toBe(before.onHand + 2);
    expect(after.quarantined).toBe(before.quarantined + 2);
    expect(availableQuantity(after)).toBe(availableQuantity(before));
  });

  it("releases inspected returned stock from quarantine into available stock", () => {
    const state = createInventoryPreview(propertyId);
    const returned = postInventoryMovement(state, { ...valid, type: "return", quantity: 2 });
    expect(returned.ok).toBe(true);
    if (!returned.ok) return;
    const result = inspectQuarantinedStock(returned.state, {
      itemId: valid.itemId,
      locationId: valid.locationId,
      quantity: 1,
      unitCode: "litre",
      actorEmployeeId: valid.actorEmployeeId,
      reason: "Inspection passed",
      disposition: "release",
      occurredAt: valid.occurredAt,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const balance = result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    expect(result.movement).toMatchObject({ type: "inspection_release", stockState: "available" });
    expect(balance.quarantined).toBe(1);
    expect(availableQuantity(balance)).toBe(12);
  });

  it("moves inspected damaged returns from quarantine into damaged stock", () => {
    const state = createInventoryPreview(propertyId);
    const returned = postInventoryMovement(state, { ...valid, type: "return", quantity: 2 });
    expect(returned.ok).toBe(true);
    if (!returned.ok) return;
    const result = inspectQuarantinedStock(returned.state, {
      itemId: valid.itemId,
      locationId: valid.locationId,
      quantity: 1,
      actorEmployeeId: valid.actorEmployeeId,
      reason: "Item failed inspection",
      disposition: "mark_damaged",
      occurredAt: valid.occurredAt,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const balance = result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    expect(result.movement).toMatchObject({ type: "inspection_damage", stockState: "damaged" });
    expect(balance.quarantined).toBe(1);
    expect(balance.damaged).toBe(1);
    expect(availableQuantity(balance)).toBe(11);
  });

  it("rejects inspection quantities above quarantine and invalid inspection actors", () => {
    const state = createInventoryPreview(propertyId);
    expect(inspectQuarantinedStock(state, {
      itemId: valid.itemId, locationId: valid.locationId, quantity: 1,
      actorEmployeeId: valid.actorEmployeeId, reason: "Inspection", disposition: "release",
    })).toMatchObject({ ok: false, error: "insufficient_stock" });
    const returned = postInventoryMovement(state, { ...valid, type: "return", quantity: 1 });
    expect(returned.ok).toBe(true);
    if (!returned.ok) return;
    expect(inspectQuarantinedStock(returned.state, {
      itemId: valid.itemId, locationId: valid.locationId, quantity: 1,
      actorEmployeeId: " ", reason: "Inspection", disposition: "release",
    })).toMatchObject({ ok: false, error: "missing_actor" });
  });

  it("posts an issue only from available quantity and preserves reserved stock", () => {
    const state = createInventoryPreview(propertyId);
    const result = postInventoryMovement(state, valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const balance = result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    expect(balance.onHand).toBe(9);
    expect(availableQuantity(balance)).toBe(8);
  });

  it.each([0, -1, Number.MAX_SAFE_INTEGER + 1])("rejects invalid quantity %s", (quantity) => {
    const result = postInventoryMovement(createInventoryPreview(propertyId), { ...valid, quantity });
    expect(result).toMatchObject({ ok: false, error: "invalid_quantity" });
  });

  it("rejects an issue that would consume reserved, quarantined or damaged stock", () => {
    const result = postInventoryMovement(createInventoryPreview(propertyId), { ...valid, quantity: 12 });
    expect(result).toMatchObject({ ok: false, error: "insufficient_stock" });
  });

  it("requires a reason and an identified preview actor", () => {
    const state = createInventoryPreview(propertyId);
    expect(postInventoryMovement(state, { ...valid, reason: "  " })).toMatchObject({ ok: false, error: "missing_reason" });
    expect(postInventoryMovement(state, { ...valid, actorEmployeeId: " " })).toMatchObject({ ok: false, error: "missing_actor" });
  });

  it("rejects unknown references and cross-property records", () => {
    const state = createInventoryPreview(propertyId);
    expect(postInventoryMovement(state, { ...valid, itemId: "missing" })).toMatchObject({ ok: false, error: "unknown_item" });
    expect(postInventoryMovement(state, { ...valid, locationId: "missing" })).toMatchObject({ ok: false, error: "unknown_location" });
    const foreign = { ...state, items: state.items.map((item) => ({ ...item, propertyId: "other-property" })) };
    expect(postInventoryMovement(foreign, valid)).toMatchObject({ ok: false, error: "scope_mismatch" });
  });

  it("does not create a negative balance when a balance is missing or insufficient", () => {
    const state = createInventoryPreview(propertyId);
    expect(postInventoryMovement(state, { ...valid, itemId: "ITM-LIN-001", locationId: "LOC-HK", quantity: 1 })).toMatchObject({ ok: false, error: "missing_balance" });
    expect(postInventoryMovement(state, { ...valid, quantity: 99 })).toMatchObject({ ok: false, error: "insufficient_stock" });
  });
  it("converts a supplier pack into the item's base unit and preserves the entered unit", () => {
    const state = createInventoryPreview(propertyId);
    const result = postInventoryMovement(state, {
      ...valid,
      type: "receipt",
      itemId: "ITM-ENG-003",
      locationId: "LOC-ENG",
      quantity: 2,
      unitCode: "box-12",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.movement).toMatchObject({ quantity: 2, unit: "box-12", baseQuantity: 24, baseUnit: "piece" });
    expect(result.state.balances.find((row) => row.itemId === "ITM-ENG-003" && row.locationId === "LOC-ENG")?.onHand).toBe(60);
  });

  it("uses converted base quantity when checking available stock for issues", () => {
    const state = createInventoryPreview(propertyId);
    const result = postInventoryMovement(state, { ...valid, quantity: 2, unitCode: "can-5l" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.movement.baseQuantity).toBe(10);
    const balance = result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === valid.locationId)!;
    expect(balance.onHand).toBe(2);
    expect(availableQuantity(balance)).toBe(1);
  });

  it("supports fractional quantities and rounds converted stock to three decimals", () => {
    const item = createInventoryPreview(propertyId).items.find((row) => row.id === "ITM-HSK-002")!;
    expect(convertInventoryQuantity(item, 0.125, "litre")).toBe(0.125);
    expect(convertInventoryQuantity(item, 0.3333, "can-5l")).toBe(1.667);
  });

  it("rejects unknown units and malformed conversion tables", () => {
    const state = createInventoryPreview(propertyId);
    expect(postInventoryMovement(state, { ...valid, unitCode: "pallet" })).toMatchObject({ ok: false, error: "invalid_unit" });
    const malformed = {
      ...state,
      items: state.items.map((item) => item.id === valid.itemId
        ? { ...item, units: item.units.map((unit) => unit.code === "litre" ? { ...unit, toBaseFactor: 2 } : unit) }
        : item),
    };
    expect(postInventoryMovement(malformed, valid)).toMatchObject({ ok: false, error: "invalid_conversion" });
  });

});

describe("inventory item catalogue", () => {
  const input = {
    sku: "  kit-004 ",
    name: { ar: "طقم مناشف", en: "Towel set" },
    category: "linen",
    baseUnit: "piece",
    baseUnitName: { ar: "قطعة", en: "Piece" },
    alternateUnit: {
      code: "box-6",
      name: { ar: "صندوق 6 قطع", en: "Box of 6" },
      toBaseFactor: 6,
    },
  };

  it("creates a scoped catalogue item with validated units and no fabricated stock balance", () => {
    const state = createInventoryPreview(propertyId);
    const result = createInventoryItem(state, input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.item).toMatchObject({
      sku: "KIT-004",
      propertyId,
      baseUnit: "piece",
      units: [{ code: "piece", toBaseFactor: 1 }, { code: "box-6", toBaseFactor: 6 }],
    });
    expect(result.state.items).toHaveLength(state.items.length + 1);
    expect(result.state.balances).toEqual(state.balances);
    expect(state.items).toHaveLength(3);
  });

  it("rejects duplicate SKUs case-insensitively", () => {
    const result = createInventoryItem(createInventoryPreview(propertyId), { ...input, sku: " hsk-002 " });
    expect(result).toMatchObject({ ok: false, error: "duplicate_sku" });
  });

  it.each([
    [{ ...input, name: { ar: " ", en: "Towel set" } }, "missing_name"],
    [{ ...input, sku: "?" }, "invalid_sku"],
    [{ ...input, category: " " }, "invalid_category"],
    [{ ...input, baseUnit: " " }, "invalid_base_unit"],
    [{ ...input, alternateUnit: { ...input.alternateUnit, code: "piece" } }, "duplicate_unit"],
    [{ ...input, alternateUnit: { ...input.alternateUnit, toBaseFactor: 0 } }, "invalid_conversion"],
    [{ ...input, alternateUnit: { ...input.alternateUnit, toBaseFactor: Number.NaN } }, "invalid_conversion"],
    [{ ...input, alternateUnit: { ...input.alternateUnit, name: { ar: "", en: "Box" } } }, "invalid_unit"],
  ] as const)("rejects invalid catalogue input (%s)", (candidate, error) => {
    expect(createInventoryItem(createInventoryPreview(propertyId), candidate)).toMatchObject({ ok: false, error });
  });
});

describe("inventory storage locations", () => {
  it("creates a property-scoped sub-store beneath the property warehouse", () => {
    const state = createInventoryPreview(propertyId);
    const result = createInventorySubStore(state, {
      name: { ar: "مخزن المغسلة", en: "Laundry store" },
      parentId: "LOC-MAIN",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.location).toMatchObject({
      propertyId,
      kind: "subStore",
      parentId: "LOC-MAIN",
      name: { ar: "مخزن المغسلة", en: "Laundry store" },
    });
    expect(result.state.balances).toEqual(state.balances);
    expect(result.state.locations).toHaveLength(state.locations.length + 1);
  });

  it("requires both names and prevents duplicate names", () => {
    const state = createInventoryPreview(propertyId);
    expect(createInventorySubStore(state, { name: { ar: " ", en: "Laundry" }, parentId: "LOC-MAIN" }))
      .toMatchObject({ ok: false, error: "missing_location_name" });
    expect(createInventorySubStore(state, { name: { ar: "مخزن جديد", en: "Housekeeping store" }, parentId: "LOC-MAIN" }))
      .toMatchObject({ ok: false, error: "duplicate_location_name" });
  });

  it("rejects unknown, foreign-property and nested sub-store parents", () => {
    const state = createInventoryPreview(propertyId);
    expect(createInventorySubStore(state, { name: { ar: "مخزن", en: "Store" }, parentId: "missing" }))
      .toMatchObject({ ok: false, error: "unknown_parent" });
    const foreign = { ...state, locations: state.locations.map((location) => location.id === "LOC-MAIN" ? { ...location, propertyId: "other-property" } : location) };
    expect(createInventorySubStore(foreign, { name: { ar: "مخزن", en: "Store" }, parentId: "LOC-MAIN" }))
      .toMatchObject({ ok: false, error: "invalid_location_parent" });
    expect(createInventorySubStore(state, { name: { ar: "مخزن فرعي", en: "Nested store" }, parentId: "LOC-HK" }))
      .toMatchObject({ ok: false, error: "invalid_location_parent" });
  });
});


describe("departmental issue request lifecycle", () => {
  const requestInput = {
    department: "Housekeeping",
    itemId: "ITM-HSK-002",
    locationId: "LOC-HK",
    quantity: 2,
    unitCode: "can-5l",
    requesterEmployeeId: "EMP-HK-01",
    purpose: "Weekly room cleaning supplies",
    createdAt: "2026-12-03T08:00:00.000Z",
  };

  it("creates a request without reserving or reducing stock", () => {
    const state = createInventoryPreview(propertyId);
    const before = state.balances.find((row) => row.itemId === requestInput.itemId && row.locationId === requestInput.locationId)!;
    const result = createDepartmentIssueRequest(state, requestInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).toMatchObject({
      status: "pending_approval", requesterEmployeeId: "EMP-HK-01",
      quantity: 2, unit: "can-5l", baseQuantity: 10, baseUnit: "litre",
    });
    expect(result.state.balances).toEqual(state.balances);
    expect(result.state.movements).toHaveLength(0);
    expect(availableQuantity(result.state.balances.find((row) => row.itemId === requestInput.itemId && row.locationId === requestInput.locationId)!)).toBe(11);
    expect(before.onHand).toBe(12);
  });

  it("requires an independent authorized approver and a pending request", () => {
    const created = createDepartmentIssueRequest(createInventoryPreview(propertyId), requestInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(reviewDepartmentIssueRequest(created.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-HK-01", actorRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "self_approval" });
    expect(reviewDepartmentIssueRequest(created.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-01", actorRole: "frontDesk", decision: "approve",
    })).toMatchObject({ ok: false, error: "unauthorized_approver" });
    const approved = reviewDepartmentIssueRequest(created.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-01", actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(approved.request).toMatchObject({ status: "approved", approverEmployeeId: "EMP-MGR-01" });
    expect(reviewDepartmentIssueRequest(approved.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-02", actorRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("fulfills only approved requests, records the issuer and links the issue movement", () => {
    const created = createDepartmentIssueRequest(createInventoryPreview(propertyId), requestInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(fulfillDepartmentIssueRequest(created.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-STORE-01",
    })).toMatchObject({ ok: false, error: "invalid_status" });
    const approved = reviewDepartmentIssueRequest(created.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-01", actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(fulfillDepartmentIssueRequest(approved.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-HK-01",
    })).toMatchObject({ ok: false, error: "self_fulfillment" });
    expect(fulfillDepartmentIssueRequest(approved.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-MGR-01",
    })).toMatchObject({ ok: false, error: "approver_must_differ" });
    const fulfilled = fulfillDepartmentIssueRequest(approved.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-STORE-01", fulfilledAt: "2026-12-03T10:00:00.000Z",
    });
    expect(fulfilled.ok).toBe(true);
    if (!fulfilled.ok) return;
    expect(fulfilled.request).toMatchObject({
      status: "fulfilled", requesterEmployeeId: "EMP-HK-01",
      approverEmployeeId: "EMP-MGR-01", issuerEmployeeId: "EMP-STORE-01",
    });
    const movement = fulfilled.state.movements.find((row) => row.id === fulfilled.request.movementId);
    expect(movement).toMatchObject({
      type: "issue", referenceId: created.request.id,
      actorEmployeeId: "EMP-STORE-01", quantity: 2, unit: "can-5l", baseQuantity: 10,
    });
    const staleApprovedSnapshot = { ...approved.state, movements: fulfilled.state.movements };
    expect(fulfillDepartmentIssueRequest(staleApprovedSnapshot, {
      requestId: created.request.id, issuerEmployeeId: "EMP-STORE-STALE",
    })).toMatchObject({ ok: false, error: "invalid_status" });
    expect(fulfillDepartmentIssueRequest(fulfilled.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-STORE-02",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("rejects a request when stock becomes insufficient before fulfillment", () => {
    const state = createInventoryPreview(propertyId);
    const created = createDepartmentIssueRequest(state, { ...requestInput, quantity: 3, unitCode: "can-5l" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const approved = reviewDepartmentIssueRequest(created.state, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-01", actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    const depleted = postInventoryMovement(approved.state, {
      type: "issue", itemId: requestInput.itemId, locationId: requestInput.locationId,
      quantity: 11, unitCode: "litre", actorEmployeeId: "EMP-STORE-02", reason: "Other authorized issue",
    });
    expect(depleted.ok).toBe(true);
    if (!depleted.ok) return;
    expect(fulfillDepartmentIssueRequest(depleted.state, {
      requestId: created.request.id, issuerEmployeeId: "EMP-STORE-01",
    })).toMatchObject({ ok: false, error: "insufficient_stock" });
  });

  it("rejects missing or foreign request references and incomplete request data", () => {
    const state = createInventoryPreview(propertyId);
    expect(createDepartmentIssueRequest(state, { ...requestInput, department: " " })).toMatchObject({ ok: false, error: "missing_department" });
    expect(createDepartmentIssueRequest(state, { ...requestInput, purpose: " " })).toMatchObject({ ok: false, error: "missing_purpose" });
    expect(createDepartmentIssueRequest(state, { ...requestInput, requesterEmployeeId: " " })).toMatchObject({ ok: false, error: "missing_actor" });
    const created = createDepartmentIssueRequest(state, requestInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(reviewDepartmentIssueRequest(created.state, {
      requestId: "missing", actorEmployeeId: "EMP-MGR-01", actorRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "request_not_found" });
    const foreign = { ...created.state, issueRequests: created.state.issueRequests.map((request) => ({ ...request, propertyId: "other-property" })) };
    expect(reviewDepartmentIssueRequest(foreign, {
      requestId: created.request.id, actorEmployeeId: "EMP-MGR-01", actorRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "scope_mismatch" });
  });
});


describe("inter-store transfer lifecycle", () => {
  const transferInput = {
    itemId: "ITM-HSK-002",
    sourceLocationId: "LOC-MAIN",
    destinationLocationId: "LOC-HK",
    quantity: 2,
    unitCode: "can-5l",
    requesterEmployeeId: "EMP-MAIN-01",
    purpose: "Replenish housekeeping store",
    createdAt: "2026-12-03T08:00:00.000Z",
  };

  it("creates a transfer request without changing either stock balance", () => {
    const state = createInventoryPreview(propertyId);
    const result = createInventoryTransfer(state, transferInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.transfer).toMatchObject({
      status: "pending_approval", quantity: 2, unit: "can-5l",
      baseQuantity: 10, inTransitQuantity: 0,
      sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-HK",
    });
    expect(result.state.balances).toEqual(state.balances);
    expect(result.state.movements).toHaveLength(0);
  });

  it("requires an independent authorized approval before dispatch", () => {
    const created = createInventoryTransfer(createInventoryPreview(propertyId), transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MAIN-01",
      actorRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "self_approval" });
    expect(reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "frontDesk", decision: "approve",
    })).toMatchObject({ ok: false, error: "unauthorized_approver" });
    expect(dispatchInventoryTransfer(created.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-01",
    })).toMatchObject({ ok: false, error: "invalid_status" });
    const approved = reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(approved.transfer).toMatchObject({ status: "approved", approverEmployeeId: "EMP-MGR-01" });
  });

  it("requires and preserves a reason when a property transfer is rejected", () => {
    const created = createInventoryTransfer(createInventoryPreview(propertyId), transferInput);
    if (!created.ok) throw new Error("Transfer creation failed");
    expect(reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "reject",
    })).toMatchObject({ ok: false, error: "missing_review_reason" });
    const rejected = reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "reject", note: "Destination location is not ready",
    });
    expect(rejected).toMatchObject({
      ok: true,
      transfer: { status: "rejected", reviewNote: "Destination location is not ready" },
    });
    if (rejected.ok) expect(rejected.state.movements).toHaveLength(0);
  });

  it("deducts source stock only at dispatch and keeps dispatched units in transit until receipt", () => {
    const created = createInventoryTransfer(createInventoryPreview(propertyId), transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const approved = reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(dispatchInventoryTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-MGR-01",
    })).toMatchObject({ ok: false, error: "approver_must_differ" });
    const dispatched = dispatchInventoryTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-01",
      dispatchedAt: "2026-12-03T09:00:00.000Z",
    });
    expect(dispatched.ok).toBe(true);
    if (!dispatched.ok) return;
    expect(dispatched.transfer).toMatchObject({
      status: "in_transit", dispatchedQuantity: 10, inTransitQuantity: 10,
      dispatcherEmployeeId: "EMP-STORE-01",
    });
    const source = dispatched.state.balances.find((row) => row.itemId === transferInput.itemId && row.locationId === "LOC-MAIN")!;
    const destination = dispatched.state.balances.find((row) => row.itemId === transferInput.itemId && row.locationId === "LOC-HK")!;
    expect(source.onHand).toBe(38);
    expect(availableQuantity(source)).toBe(32);
    expect(destination.onHand).toBe(12);
    expect(dispatched.state.movements[0]).toMatchObject({
      type: "issue", sourceType: "warehouse_transfer",
      referenceId: created.transfer.id, actorEmployeeId: "EMP-STORE-01", baseQuantity: 10,
    });
    expect(dispatchInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-02",
    })).toMatchObject({ ok: false, error: "invalid_status" });
    const staleApprovedSnapshot = { ...approved.state, movements: dispatched.state.movements };
    expect(dispatchInventoryTransfer(staleApprovedSnapshot, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-03",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("supports partial receipt, damaged and missing quantities without double-counting transit stock", () => {
    const created = createInventoryTransfer(createInventoryPreview(propertyId), transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const approved = reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    const dispatched = dispatchInventoryTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-01",
    });
    expect(dispatched.ok).toBe(true);
    if (!dispatched.ok) return;
    expect(receiveInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-STORE-01",
      acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "dispatcher_must_differ" });
    const partial = receiveInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-01",
      acceptedQuantity: 1, damagedQuantity: 0, missingQuantity: 0,
    });
    expect(partial.ok).toBe(true);
    if (!partial.ok) return;
    expect(partial.transfer).toMatchObject({
      status: "partially_received", receivedQuantity: 5, inTransitQuantity: 5,
    });
    const staleReceiptSnapshot = { ...dispatched.state, movements: partial.state.movements };
    expect(receiveInventoryTransfer(staleReceiptSnapshot, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-STALE",
      acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "invalid_status" });
    const missingOnly = receiveInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-MISSING",
      acceptedQuantity: 0, missingQuantity: 1, discrepancyReason: "Missing sealed container",
    });
    expect(missingOnly.ok).toBe(true);
    if (!missingOnly.ok) return;
    expect(missingOnly.state.movements[0]).toMatchObject({ type: "transfer_discrepancy", baseQuantity: 0, quantity: 1 });
    const staleMissingSnapshot = { ...dispatched.state, movements: missingOnly.state.movements };
    expect(receiveInventoryTransfer(staleMissingSnapshot, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-RETRY",
      acceptedQuantity: 0, missingQuantity: 1, discrepancyReason: "Missing sealed container",
    })).toMatchObject({ ok: false, error: "invalid_status" });
    const destinationAfterPartial = partial.state.balances.find((row) => row.itemId === transferInput.itemId && row.locationId === "LOC-HK")!;
    expect(destinationAfterPartial.onHand).toBe(17);
    expect(receiveInventoryTransfer(partial.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-02",
      acceptedQuantity: 0.5, damagedQuantity: 0.25, missingQuantity: 0.25,
    })).toMatchObject({ ok: false, error: "missing_discrepancy_reason" });
    const final = receiveInventoryTransfer(partial.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-02",
      acceptedQuantity: 0.5, damagedQuantity: 0.25, missingQuantity: 0.25,
      discrepancyReason: "One container damaged and one container missing",
    });
    expect(final.ok).toBe(true);
    if (!final.ok) return;
    expect(final.transfer).toMatchObject({
      status: "completed_with_discrepancy", receivedQuantity: 7.5,
      damagedQuantity: 1.25, missingQuantity: 1.25, inTransitQuantity: 0,
    });
    const destination = final.state.balances.find((row) => row.itemId === transferInput.itemId && row.locationId === "LOC-HK")!;
    expect(destination.onHand).toBe(20.75);
    expect(destination.damaged).toBe(1.25);
    expect(availableQuantity(destination)).toBe(18.5);
    expect(final.transfer.receiptMovementIds).toHaveLength(3);
    expect(final.transfer.discrepancyRecords).toEqual([expect.objectContaining({
      locationId: "LOC-HK", receiverEmployeeId: "EMP-HK-02", damagedQuantity: 1.25, missingQuantity: 1.25,
      reason: "One container damaged and one container missing",
    })]);
    expect(final.state.movements.filter((movement) => movement.referenceId === created.transfer.id && movement.sourceType === "warehouse_transfer")).toHaveLength(4);
    expect(final.state.movements.filter((movement) => movement.referenceId === created.transfer.id && movement.stockState === "damaged")).toHaveLength(1);
    expect(receiveInventoryTransfer(final.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-03", acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("rejects invalid locations, insufficient stock, invalid receipt totals and cross-property transfers", () => {
    const state = createInventoryPreview(propertyId);
    expect(createInventoryTransfer(state, { ...transferInput, sourceLocationId: "LOC-HK", destinationLocationId: "LOC-HK" }))
      .toMatchObject({ ok: false, error: "same_location" });
    expect(createInventoryTransfer(state, { ...transferInput, quantity: 100 }))
      .toMatchObject({ ok: false, error: "insufficient_stock" });
    expect(createInventoryTransfer(state, { ...transferInput, purpose: " " }))
      .toMatchObject({ ok: false, error: "missing_reason" });
    const foreign = { ...state, locations: state.locations.map((location) => location.id === "LOC-HK" ? { ...location, propertyId: "other-property" } : location) };
    expect(createInventoryTransfer(foreign, transferInput)).toMatchObject({ ok: false, error: "scope_mismatch" });
    const created = createInventoryTransfer(state, transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const approved = reviewInventoryTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-MGR-01",
      actorRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    const dispatched = dispatchInventoryTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-STORE-01",
    });
    expect(dispatched.ok).toBe(true);
    if (!dispatched.ok) return;
    expect(receiveInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-01",
      acceptedQuantity: 3, damagedQuantity: 0, missingQuantity: 0,
    })).toMatchObject({ ok: false, error: "receipt_exceeds_transit" });
    expect(receiveInventoryTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-HK-01",
      acceptedQuantity: 0, damagedQuantity: 0, missingQuantity: 0,
    })).toMatchObject({ ok: false, error: "invalid_receipt" });
  });
});


describe("inventory stock count and variance approval", () => {
  const countInput = {
    itemId: "ITM-HSK-002", locationId: "LOC-MAIN", countedQuantity: 45,
    unitCode: "litre", counterEmployeeId: "EMP-COUNTER-01",
    reason: "Monthly cycle count", countedAt: "2026-12-04T09:00:00.000Z",
  };

  it("captures an immutable expected snapshot without changing stock or posting a movement", () => {
    const state = createInventoryPreview(propertyId);
    const before = state.balances.find((row) => row.itemId === countInput.itemId && row.locationId === countInput.locationId)!;
    const result = submitInventoryStockCount(state, countInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.count).toMatchObject({ expectedQuantity: 48, countedQuantity: 45, variance: -3, status: "submitted" });
    expect(result.state.balances.find((row) => row.itemId === countInput.itemId && row.locationId === countInput.locationId)).toEqual(before);
    expect(result.state.movements).toHaveLength(0);
  });

  it("requires a separate reviewer, then a third distinct actor to post an approved variance", () => {
    const submitted = submitInventoryStockCount(createInventoryPreview(propertyId), countInput);
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    expect(reviewInventoryStockCount(submitted.state, {
      countId: submitted.count.id, reviewerEmployeeId: countInput.counterEmployeeId,
      reviewerRole: "inventoryManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "self_review" });
    expect(reviewInventoryStockCount(submitted.state, {
      countId: submitted.count.id, reviewerEmployeeId: "EMP-AUDITOR-01",
      reviewerRole: "internalAuditor", decision: "approve",
    })).toMatchObject({ ok: false, error: "unauthorized_reviewer" });
    const approved = reviewInventoryStockCount(submitted.state, {
      countId: submitted.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    const balanceBeforePosting = approved.state.balances.find((row) => row.itemId === countInput.itemId && row.locationId === countInput.locationId)!;
    expect(balanceBeforePosting.onHand).toBe(48);
    expect(approved.count).toMatchObject({ status: "approved", reviewerEmployeeId: "EMP-MGR-01" });
    expect(approved.state.movements).toHaveLength(0);
    expect(postApprovedInventoryStockCountAdjustment(approved.state, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-MGR-01", adjusterRole: "inventoryManager",
    })).toMatchObject({ ok: false, error: "self_review" });
    expect(postApprovedInventoryStockCountAdjustment(approved.state, {
      countId: submitted.count.id, adjusterEmployeeId: countInput.counterEmployeeId, adjusterRole: "inventoryManager",
    })).toMatchObject({ ok: false, error: "self_review" });
    const posted = postApprovedInventoryStockCountAdjustment(approved.state, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-POSTER-01", adjusterRole: "inventoryManager",
      adjustedAt: "2026-12-04T11:00:00.000Z",
    });
    expect(posted.ok).toBe(true);
    if (!posted.ok) return;
    expect(posted.count).toMatchObject({ status: "adjusted", adjustmentMovementId: "IM-1", adjustedByEmployeeId: "EMP-POSTER-01" });
    expect(posted.state.balances.find((row) => row.itemId === countInput.itemId && row.locationId === countInput.locationId)?.onHand).toBe(45);
    expect(posted.state.movements[0]).toMatchObject({ type: "count_adjustment", referenceId: submitted.count.id, actorEmployeeId: "EMP-POSTER-01", baseQuantity: 3 });
    expect(postApprovedInventoryStockCountAdjustment(posted.state, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-POSTER-02", adjusterRole: "inventoryManager",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("does not adjust balances when a count is rejected or when a zero-variance count is approved", () => {
    const state = createInventoryPreview(propertyId);
    const rejectedCount = submitInventoryStockCount(state, countInput);
    expect(rejectedCount.ok).toBe(true);
    if (!rejectedCount.ok) return;
    const rejected = reviewInventoryStockCount(rejectedCount.state, {
      countId: rejectedCount.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "reject",
    });
    expect(rejected.ok && rejected.count.status).toBe("rejected");
    expect(rejected.ok && rejected.state.balances.find((row) => row.itemId === countInput.itemId && row.locationId === countInput.locationId)?.onHand).toBe(48);
    const exact = submitInventoryStockCount(state, { ...countInput, countedQuantity: 48 });
    expect(exact.ok).toBe(true);
    if (!exact.ok) return;
    const approved = reviewInventoryStockCount(exact.state, {
      countId: exact.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok && approved.count.status).toBe("approved");
    expect(approved.ok && approved.state.movements).toHaveLength(0);
  });

  it("fails closed for unauthorized, missing-actor, and stock-constrained adjustment posting", () => {
    const submitted = submitInventoryStockCount(createInventoryPreview(propertyId), countInput);
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    const approved = reviewInventoryStockCount(submitted.state, {
      countId: submitted.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    expect(postApprovedInventoryStockCountAdjustment(approved.state, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-POSTER-02", adjusterRole: "internalAuditor",
    })).toMatchObject({ ok: false, error: "unauthorized_reviewer" });
    expect(postApprovedInventoryStockCountAdjustment(approved.state, {
      countId: submitted.count.id, adjusterEmployeeId: " ", adjusterRole: "inventoryManager",
    })).toMatchObject({ ok: false, error: "missing_actor" });
    const constrained = {
      ...approved.state,
      balances: approved.state.balances.map((balance) =>
        balance.itemId === countInput.itemId && balance.locationId === countInput.locationId
          ? { ...balance, reserved: 46 }
          : balance
      ),
    };
    expect(postApprovedInventoryStockCountAdjustment(constrained, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-POSTER-02", adjusterRole: "inventoryManager",
    })).toMatchObject({ ok: false, error: "insufficient_stock" });
    expect(constrained.balances.find((balance) => balance.itemId === countInput.itemId && balance.locationId === countInput.locationId)?.onHand).toBe(48);
    expect(constrained.movements).toHaveLength(0);
  });

  it("blocks posting a count variance when stock changed after the count snapshot", () => {
    const submitted = submitInventoryStockCount(createInventoryPreview(propertyId), countInput);
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    const approved = reviewInventoryStockCount(submitted.state, {
      countId: submitted.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "approve",
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    const staleState = {
      ...approved.state,
      balances: approved.state.balances.map((balance) =>
        balance.itemId === countInput.itemId && balance.locationId === countInput.locationId
          ? { ...balance, onHand: balance.onHand + 2 }
          : balance
      ),
    };
    const result = postApprovedInventoryStockCountAdjustment(staleState, {
      countId: submitted.count.id, adjusterEmployeeId: "EMP-POSTER-01", adjusterRole: "inventoryManager",
    });
    expect(result).toMatchObject({ ok: false, error: "stale_snapshot", count: { status: "stale" } });
    if (!result.ok && result.error === "stale_snapshot" && result.state) {
      expect(result.state.stockCounts[0]).toMatchObject({ status: "stale", staleAt: expect.any(String) });
      const recount = submitInventoryStockCount(result.state, { ...countInput, countedQuantity: 50, recountOfCountId: submitted.count.id });
      expect(recount).toMatchObject({ ok: true, count: { recountOfCountId: submitted.count.id, expectedQuantity: 50 } });
      expect(result.state.balances.find((balance) => balance.itemId === countInput.itemId && balance.locationId === countInput.locationId)?.onHand).toBe(50);
      expect(result.state.movements).toHaveLength(0);
    }
  });

  it("rejects invalid, negative, missing-balance and cross-property count inputs", () => {
    const state = createInventoryPreview(propertyId);
    expect(submitInventoryStockCount(state, { ...countInput, countedQuantity: -1 })).toMatchObject({ ok: false, error: "invalid_quantity" });
    expect(submitInventoryStockCount(state, { ...countInput, reason: " " })).toMatchObject({ ok: false, error: "missing_reason" });
    expect(submitInventoryStockCount(state, { ...countInput, counterEmployeeId: " " })).toMatchObject({ ok: false, error: "missing_actor" });
    expect(submitInventoryStockCount(state, { ...countInput, locationId: "missing" })).toMatchObject({ ok: false, error: "unknown_location" });
    const foreign = { ...state, locations: state.locations.map((location) => location.id === "LOC-MAIN" ? { ...location, propertyId: "other-property" } : location) };
    expect(submitInventoryStockCount(foreign, countInput)).toMatchObject({ ok: false, error: "scope_mismatch" });
    expect(submitInventoryStockCount({ ...state, balances: [] }, countInput)).toMatchObject({ ok: false, error: "missing_balance" });
  });
});


  it("supports blind counts and links a recount to the rejected original", () => {
    const state = createInventoryPreview(propertyId);
    const recountInput = { itemId: "ITM-HSK-002", locationId: "LOC-MAIN", countedQuantity: 45, unitCode: "litre", counterEmployeeId: "EMP-COUNTER-01", reason: "Monthly cycle count", countedAt: "2026-12-04T09:00:00.000Z" };
    const first = submitInventoryStockCount(state, { ...recountInput, blindCount: true });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.count).toMatchObject({ blindCount: true, expectedQuantity: 48, variance: -3 });
    const rejected = reviewInventoryStockCount(first.state, {
      countId: first.count.id, reviewerEmployeeId: "EMP-MGR-01",
      reviewerRole: "inventoryManager", decision: "reject",
    });
    expect(rejected.ok).toBe(true);
    if (!rejected.ok) return;
    const recount = submitInventoryStockCount(rejected.state, {
      ...recountInput, countedQuantity: 47, blindCount: true, recountOfCountId: first.count.id,
    });
    expect(recount.ok).toBe(true);
    if (!recount.ok) return;
    expect(recount.count).toMatchObject({ blindCount: true, recountOfCountId: first.count.id, expectedQuantity: 48, variance: -1 });
    expect(submitInventoryStockCount(rejected.state, {
      ...recountInput, recountOfCountId: "missing-count",
    })).toMatchObject({ ok: false, error: "invalid_recount_reference" });
  });


describe("company central and inter-property inventory transfers", () => {
  it("exposes only the designated central approval roles", () => {
    expect(canApproveInventoryPortfolioTransfer("platformSuperAdmin")).toBe(true);
    expect(canApproveInventoryPortfolioTransfer("companyOwner")).toBe(true);
    expect(canApproveInventoryPortfolioTransfer("headOfficeAdmin")).toBe(true);
    expect(canApproveInventoryPortfolioTransfer("operationsDirector")).toBe(true);
    expect(canApproveInventoryPortfolioTransfer("propertyManager")).toBe(false);
    expect(canApproveInventoryPortfolioTransfer("inventoryManager")).toBe(false);
    expect(canApproveInventoryPortfolioTransfer("cashier")).toBe(false);
    expect(canApproveInventoryPortfolioTransfer("")).toBe(false);
  });

  const makePortfolio = () => createInventoryPortfolioState("company-demo", [
    { id: "central", type: "central_warehouse", inventory: createInventoryPreview("central-scope") },
    { id: "property-a", type: "property_warehouse", inventory: createInventoryPreview("property-a") },
    { id: "property-b", type: "property_warehouse", inventory: createInventoryPreview("property-b") },
  ]);
  const transferInput = {
    sourceNodeId: "central", destinationNodeId: "property-b",
    sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-MAIN",
    itemSku: "HSK-002", quantity: 5, unitCode: "can-5l",
    requesterEmployeeId: "EMP-CENTRAL-REQ", purpose: "Replenish property stock",
    createdAt: "2026-12-04T08:00:00.000Z",
  };

  it("requires and preserves a reason when a central transfer is rejected", () => {
    const created = createInventoryPortfolioTransfer(makePortfolio(), transferInput);
    if (!created.ok) throw new Error("Transfer creation failed");
    expect(reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-CENTRAL-APP",
      actorRole: "companyOwner", decision: "reject",
    })).toMatchObject({ ok: false, error: "missing_review_reason" });
    const rejected = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-CENTRAL-APP",
      actorRole: "companyOwner", decision: "reject", note: "Source stock requires recount",
    });
    expect(rejected).toMatchObject({
      ok: true,
      transfer: { status: "rejected", reviewNote: "Source stock requires recount" },
    });
    if (rejected.ok) expect(rejected.state.nodes.flatMap((node) => node.inventory.movements)).toHaveLength(0);
  });

  it("creates a company-scoped transfer request without changing either warehouse balance", () => {
    const state = makePortfolio();
    const sourceBefore = state.nodes.find((node) => node.id === "central")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!;
    const destinationBefore = state.nodes.find((node) => node.id === "property-b")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!;
    const result = createInventoryPortfolioTransfer(state, transferInput);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.transfer).toMatchObject({ id: "PTR-1", companyId: "company-demo", status: "pending_approval", baseQuantity: 25, sourceNodeId: "central", destinationNodeId: "property-b" });
    expect(result.state.nodes.find((node) => node.id === "central")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")).toEqual(sourceBefore);
    expect(result.state.nodes.find((node) => node.id === "property-b")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")).toEqual(destinationBefore);
  });

  it("summarizes portfolio transit and discrepancies without mixing base units", () => {
    const state = makePortfolio();
    const cleaner = createInventoryPortfolioTransfer(state, transferInput);
    const linen = createInventoryPortfolioTransfer(state, {
      ...transferInput, itemSku: "LIN-001", quantity: 2, unitCode: "pack-10",
    });
    if (!cleaner.ok || !linen.ok) throw new Error("Transfer setup failed");
    const summarized = {
      ...state,
      transfers: [
        { ...cleaner.transfer, inTransitQuantity: 25, damagedQuantity: 5, missingQuantity: 2 },
        { ...linen.transfer, inTransitQuantity: 20, damagedQuantity: 0, missingQuantity: 0 },
      ],
    };
    expect(getInventoryPortfolioUnitSummary(summarized)).toEqual([
      { baseUnit: "litre", inTransitQuantity: 25, damagedQuantity: 5, missingQuantity: 2, transferCount: 1, discrepancyCount: 1 },
      { baseUnit: "piece", inTransitQuantity: 20, damagedQuantity: 0, missingQuantity: 0, transferCount: 1, discrepancyCount: 0 },
    ]);
  });

  it("converts remaining transit stock back to the selected transfer unit for receipt forms", () => {
    const created = createInventoryPortfolioTransfer(makePortfolio(), transferInput);
    if (!created.ok) throw new Error("Transfer request failed");
    const reviewed = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-APP",
      actorRole: "companyOwner", decision: "approve",
    });
    if (!reviewed.ok) throw new Error("Transfer approval failed");
    const dispatched = dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH",
    });
    if (!dispatched.ok) throw new Error("Transfer dispatch failed");
    expect(dispatched.transfer.inTransitQuantity).toBe(25);
    expect(getInventoryPortfolioInTransitQuantity(dispatched.transfer)).toBe(5);
    const partial = receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE",
      acceptedQuantity: 2,
    });
    if (!partial.ok) throw new Error("Partial receipt failed");
    expect(partial.transfer.inTransitQuantity).toBe(15);
    expect(getInventoryPortfolioInTransitQuantity(partial.transfer)).toBe(3);
  });

  it("accepts multiple successive partial receipts for one portfolio transfer", () => {
    const created = createInventoryPortfolioTransfer(makePortfolio(), transferInput);
    if (!created.ok) throw new Error("Transfer request failed");
    const reviewed = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-APP",
      actorRole: "companyOwner", decision: "approve",
    });
    if (!reviewed.ok) throw new Error("Transfer approval failed");
    const dispatched = dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH",
    });
    if (!dispatched.ok) throw new Error("Transfer dispatch failed");

    const first = receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE-1",
      acceptedQuantity: 2,
    });
    if (!first.ok) throw new Error("First partial receipt failed");
    expect(first.transfer).toMatchObject({ status: "partially_received", inTransitQuantity: 15 });
    const staleReceiptSnapshot = {
      ...dispatched.state,
      nodes: dispatched.state.nodes.map((node) => node.id === "property-b"
        ? { ...node, inventory: first.state.nodes.find((entry) => entry.id === "property-b")!.inventory }
        : node),
    };
    expect(receiveInventoryPortfolioTransfer(staleReceiptSnapshot, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE-STALE",
      acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "invalid_status" });

    const second = receiveInventoryPortfolioTransfer(first.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE-2",
      acceptedQuantity: 1,
    });
    if (!second.ok) throw new Error("Second partial receipt failed");
    expect(second.transfer).toMatchObject({ status: "partially_received", receivedQuantity: 15, inTransitQuantity: 10 });

    const final = receiveInventoryPortfolioTransfer(second.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE-3",
      acceptedQuantity: 2,
    });
    if (!final.ok) throw new Error("Final receipt failed");
    expect(final.transfer).toMatchObject({ status: "completed", receivedQuantity: 25, inTransitQuantity: 0 });
    expect(final.transfer.receiptMovementIds).toHaveLength(3);
    const destination = final.state.nodes.find((node) => node.id === "property-b")!.inventory;
    expect(destination.movements.filter((movement) => movement.referenceId === created.transfer.id)).toHaveLength(3);
    expect(destination.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")?.onHand).toBe(73);
  });

  it("requires central approval and separates requester, approver, dispatcher and receiver", () => {
    const created = createInventoryPortfolioTransfer(makePortfolio(), transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-PROP-MGR",
      actorRole: "propertyManager", decision: "approve",
    })).toMatchObject({ ok: false, error: "unauthorized_approver" });
    expect(reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-CENTRAL-REQ",
      actorRole: "companyOwner", decision: "approve",
    })).toMatchObject({ ok: false, error: "self_approval" });
    const reviewed = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-CENTRAL-APP",
      actorRole: "headOfficeAdmin", decision: "approve",
    });
    expect(reviewed.ok).toBe(true);
    if (!reviewed.ok) return;
    expect(dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-CENTRAL-APP",
    })).toMatchObject({ ok: false, error: "approver_must_differ" });
    const dispatched = dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-CENTRAL-DISPATCH",
      dispatchedAt: "2026-12-04T10:00:00.000Z",
    });
    expect(dispatched.ok).toBe(true);
    if (!dispatched.ok) return;
    expect(dispatched.transfer).toMatchObject({ status: "in_transit", inTransitQuantity: 25 });
    const sourceBalance = dispatched.state.nodes.find((node) => node.id === "central")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!;
    const destinationBalance = dispatched.state.nodes.find((node) => node.id === "property-b")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!;
    expect(sourceBalance.onHand).toBe(23);
    expect(destinationBalance.onHand).toBe(48);
    expect(dispatched.state.nodes.find((node) => node.id === "central")!.inventory.movements[0]).toMatchObject({ sourceType: "warehouse_transfer", referenceId: created.transfer.id, type: "issue" });
    expect(receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-CENTRAL-DISPATCH",
      acceptedQuantity: 5,
    })).toMatchObject({ ok: false, error: "dispatcher_must_differ" });
    expect(receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-PROP-RECEIVER",
      acceptedQuantity: 4, damagedQuantity: 1,
    })).toMatchObject({ ok: false, error: "missing_discrepancy_reason" });
    const received = receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-PROP-RECEIVER",
      acceptedQuantity: 4, damagedQuantity: 1, discrepancyReason: "عبوة مكسورة أثناء النقل", receivedAt: "2026-12-04T12:00:00.000Z",
    });
    expect(received.ok).toBe(true);
    if (!received.ok) return;
    expect(received.transfer).toMatchObject({ status: "completed_with_discrepancy", receivedQuantity: 20, damagedQuantity: 5, inTransitQuantity: 0 });
    expect(received.transfer.discrepancyRecords).toEqual([expect.objectContaining({ locationId: "LOC-MAIN", receiverEmployeeId: "EMP-PROP-RECEIVER", damagedQuantity: 5, missingQuantity: 0, reason: "عبوة مكسورة أثناء النقل" })]);
    const target = received.state.nodes.find((node) => node.id === "property-b")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!;
    expect(target.onHand).toBe(73);
    expect(target.damaged).toBe(5);
    expect(received.state.nodes.find((node) => node.id === "property-a")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")?.onHand).toBe(48);
    expect(received.state.nodes.find((node) => node.id === "property-b")!.inventory.movements.filter((movement) => movement.referenceId === created.transfer.id)).toHaveLength(2);
  });

  it("supports property-to-property transfers and blocks mismatched shared catalogue units", () => {
    const state = makePortfolio();
    const propertyTransfer = createInventoryPortfolioTransfer(state, {
      ...transferInput, sourceNodeId: "property-a", destinationNodeId: "property-b",
      itemSku: "LIN-001", quantity: 2, unitCode: "pack-10",
    });
    expect(propertyTransfer.ok).toBe(true);
    const mismatch = {
      ...state,
      nodes: state.nodes.map((node) => node.id === "property-b"
        ? { ...node, inventory: { ...node.inventory, items: node.inventory.items.map((item) => item.sku === "LIN-001" ? { ...item, units: item.units.map((unit) => unit.code === "pack-10" ? { ...unit, toBaseFactor: 12 } : unit) } : item) } }
        : node),
    };
    expect(createInventoryPortfolioTransfer(mismatch, {
      ...transferInput, sourceNodeId: "property-a", destinationNodeId: "property-b",
      itemSku: "LIN-001", quantity: 2, unitCode: "pack-10",
    })).toMatchObject({ ok: false, error: "catalogue_mismatch" });
  });

  it("rejects same-node, missing-location, unavailable stock and over-receipt attempts", () => {
    const state = makePortfolio();
    expect(createInventoryPortfolioTransfer(state, { ...transferInput, destinationNodeId: "central" })).toMatchObject({ ok: false, error: "same_node" });
    expect(createInventoryPortfolioTransfer(state, { ...transferInput, destinationLocationId: "missing" })).toMatchObject({ ok: false, error: "unknown_location" });
    expect(createInventoryPortfolioTransfer(state, { ...transferInput, quantity: 100 })).toMatchObject({ ok: false, error: "insufficient_stock" });
    const created = createInventoryPortfolioTransfer(state, transferInput);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const reviewed = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-APP", actorRole: "companyOwner", decision: "approve",
    });
    if (!reviewed.ok) return;
    const dispatched = dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH",
    });
    if (!dispatched.ok) return;
    expect(receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE", acceptedQuantity: 6,
    })).toMatchObject({ ok: false, error: "receipt_exceeds_transit" });
    const missingOnly = receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-MISSING",
      acceptedQuantity: 0, missingQuantity: 1, discrepancyReason: "Missing carton",
    });
    expect(missingOnly.ok).toBe(true);
    if (!missingOnly.ok) return;
    const destination = missingOnly.state.nodes.find((node) => node.id === created.transfer.destinationNodeId)!;
    expect(destination.inventory.movements[0]).toMatchObject({ type: "transfer_discrepancy", baseQuantity: 0, quantity: 1 });
    const staleMissingSnapshot = {
      ...dispatched.state,
      nodes: dispatched.state.nodes.map((node) => node.id === destination.id ? { ...node, inventory: destination.inventory } : node),
    };
    expect(receiveInventoryPortfolioTransfer(staleMissingSnapshot, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-MISSING-RETRY",
      acceptedQuantity: 0, missingQuantity: 1, discrepancyReason: "Missing carton",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });
});


describe("linked return-to-origin portfolio transfers", () => {
  it("returns accepted received stock through a separately approved reverse transfer", () => {
    const initial = createInventoryPortfolioState("company-demo", [
      { id: "central", type: "central_warehouse", inventory: createInventoryPreview("central-scope") },
      { id: "property-a", type: "property_warehouse", inventory: createInventoryPreview("property-a") },
      { id: "property-b", type: "property_warehouse", inventory: createInventoryPreview("property-b") },
    ]);
    const created = createInventoryPortfolioTransfer(initial, {
      sourceNodeId: "central", destinationNodeId: "property-b",
      sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-MAIN",
      itemSku: "HSK-002", quantity: 5, unitCode: "can-5l",
      requesterEmployeeId: "EMP-REQ", purpose: "Original replenishment",
    });
    if (!created.ok) throw new Error("Original transfer request failed");
    const approved = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-APP",
      actorRole: "companyOwner", decision: "approve",
    });
    if (!approved.ok) throw new Error("Original transfer approval failed");
    const dispatched = dispatchInventoryPortfolioTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH",
    });
    if (!dispatched.ok) throw new Error("Original transfer dispatch failed");
    const received = receiveInventoryPortfolioTransfer(dispatched.state, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE",
      acceptedQuantity: 3, damagedQuantity: 1, missingQuantity: 1,
      discrepancyReason: "تلف عبوة وعدم العثور على عبوة أخرى",
    });
    if (!received.ok) throw new Error("Original transfer receipt failed");

    expect(received.transfer.discrepancyRecords).toEqual([expect.objectContaining({ damagedQuantity: 5, missingQuantity: 5, reason: "تلف عبوة وعدم العثور على عبوة أخرى" })]);
    expect(getInventoryPortfolioReturnQuantity(received.transfer)).toBe(3);
    expect(getRemainingInventoryPortfolioReturnQuantity(received.state, received.transfer)).toBe(3);
    const returnRequest = createInventoryPortfolioReturnTransfer(received.state, {
      originalTransferId: created.transfer.id, quantity: 2,
      requesterEmployeeId: "EMP-RETURN-REQ", purpose: "Return excess accepted stock",
    });
    expect(returnRequest.ok).toBe(true);
    if (!returnRequest.ok) return;
    expect(getRemainingInventoryPortfolioReturnQuantity(returnRequest.state, received.transfer)).toBe(1);
    expect(returnRequest.transfer).toMatchObject({
      transferKind: "return_to_origin", relatedTransferId: created.transfer.id,
      sourceNodeId: "property-b", destinationNodeId: "central",
      sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-MAIN",
      baseQuantity: 10, status: "pending_approval",
    });
    expect(createInventoryPortfolioReturnTransfer(returnRequest.state, {
      originalTransferId: created.transfer.id, quantity: 2,
      requesterEmployeeId: "EMP-RETURN-REQ-2", purpose: "Excess return attempt",
    })).toMatchObject({ ok: false, error: "return_quantity_exceeded" });

    const reviewed = reviewInventoryPortfolioTransfer(returnRequest.state, {
      transferId: returnRequest.transfer.id, actorEmployeeId: "EMP-RETURN-APP",
      actorRole: "headOfficeAdmin", decision: "approve",
    });
    if (!reviewed.ok) throw new Error("Return approval failed");
    const returnedOut = dispatchInventoryPortfolioTransfer(reviewed.state, {
      transferId: returnRequest.transfer.id, dispatcherEmployeeId: "EMP-RETURN-DISPATCH",
    });
    if (!returnedOut.ok) throw new Error("Return dispatch failed");
    expect(returnedOut.state.nodes.find((node) => node.id === "property-b")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!.onHand).toBe(58);
    expect(returnedOut.state.nodes.find((node) => node.id === "central")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!.onHand).toBe(23);

    const firstReturnReceipt = receiveInventoryPortfolioTransfer(returnedOut.state, {
      transferId: returnRequest.transfer.id, receiverEmployeeId: "EMP-CENTRAL-RECEIVER",
      acceptedQuantity: 1,
    });
    expect(firstReturnReceipt.ok).toBe(true);
    if (!firstReturnReceipt.ok) return;
    expect(firstReturnReceipt.transfer.status).toBe("partially_received");
    expect(firstReturnReceipt.transfer.inTransitQuantity).toBe(5);

    const staleReturnReceipt = {
      ...returnedOut.state,
      nodes: returnedOut.state.nodes.map((node) => node.id === "central"
        ? { ...node, inventory: firstReturnReceipt.state.nodes.find((entry) => entry.id === "central")!.inventory }
        : node),
    };
    expect(receiveInventoryPortfolioTransfer(staleReturnReceipt, {
      transferId: returnRequest.transfer.id, receiverEmployeeId: "EMP-CENTRAL-RECEIVER-RETRY",
      acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "invalid_status" });

    const returnedIn = receiveInventoryPortfolioTransfer(firstReturnReceipt.state, {
      transferId: returnRequest.transfer.id, receiverEmployeeId: "EMP-CENTRAL-RECEIVER",
      acceptedQuantity: 1,
    });
    expect(returnedIn.ok).toBe(true);
    if (!returnedIn.ok) return;
    expect(returnedIn.transfer.status).toBe("completed");
    expect(returnedIn.state.nodes.find((node) => node.id === "central")!.inventory.balances.find((balance) => balance.itemId === "ITM-HSK-002" && balance.locationId === "LOC-MAIN")!.onHand).toBe(33);
    expect(returnedIn.state.nodes.find((node) => node.id === "central")!.inventory.movements.some((movement) => movement.referenceId === returnRequest.transfer.id && movement.type === "receipt")).toBe(true);
    expect(createInventoryPortfolioReturnTransfer(returnedIn.state, {
      originalTransferId: returnRequest.transfer.id, quantity: 1,
      requesterEmployeeId: "EMP-RECURSIVE-RETURN", purpose: "Attempt to return a return",
    })).toMatchObject({ ok: false, error: "original_transfer_not_returnable" });
  });

  it("fails closed when a transfer receipt location no longer belongs to the destination scope", () => {
    const state = createInventoryPortfolioState("company-demo", [
      { id: "central", type: "central_warehouse", inventory: createInventoryPreview("central-scope") },
      { id: "property-b", type: "property_warehouse", inventory: createInventoryPreview("property-b") },
    ]);
    const created = createInventoryPortfolioTransfer(state, {
      sourceNodeId: "central", destinationNodeId: "property-b",
      sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-MAIN",
      itemSku: "HSK-002", quantity: 2, unitCode: "can-5l",
      requesterEmployeeId: "EMP-REQ", purpose: "Scope validation",
    });
    if (!created.ok) throw new Error("Transfer request failed");
    const approved = reviewInventoryPortfolioTransfer(created.state, {
      transferId: created.transfer.id, actorEmployeeId: "EMP-APP",
      actorRole: "companyOwner", decision: "approve",
    });
    if (!approved.ok) throw new Error("Transfer approval failed");
    const dispatched = dispatchInventoryPortfolioTransfer(approved.state, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH",
    });
    if (!dispatched.ok) throw new Error("Transfer dispatch failed");
    const tampered = {
      ...dispatched.state,
      nodes: dispatched.state.nodes.map((node) => node.id === "property-b"
        ? { ...node, inventory: { ...node.inventory, locations: node.inventory.locations.map((location) => ({ ...location, propertyId: "another-property" })) } }
        : node),
    };
    expect(receiveInventoryPortfolioTransfer(tampered, {
      transferId: created.transfer.id, receiverEmployeeId: "EMP-RECEIVE", acceptedQuantity: 1,
    })).toMatchObject({ ok: false, error: "scope_mismatch" });
    const replayed = {
      ...dispatched.state,
      transfers: dispatched.state.transfers.map((transfer) => {
        if (transfer.id !== created.transfer.id) return transfer;
        const reset = { ...transfer };
        delete reset.dispatcherEmployeeId;
        return { ...reset, status: "approved" as const };
      }),
    };
    expect(dispatchInventoryPortfolioTransfer(replayed, {
      transferId: created.transfer.id, dispatcherEmployeeId: "EMP-DISPATCH-RETRY",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("does not allow returns before receipt or returns beyond the originally accepted quantity", () => {
    const state = createInventoryPortfolioState("company-demo", [
      { id: "central", type: "central_warehouse", inventory: createInventoryPreview("central-scope") },
      { id: "property-b", type: "property_warehouse", inventory: createInventoryPreview("property-b") },
    ]);
    const result = createInventoryPortfolioTransfer(state, {
      sourceNodeId: "central", destinationNodeId: "property-b",
      sourceLocationId: "LOC-MAIN", destinationLocationId: "LOC-MAIN",
      itemSku: "HSK-002", quantity: 2, unitCode: "can-5l",
      requesterEmployeeId: "EMP-REQ", purpose: "Transfer",
    });
    if (!result.ok) throw new Error("Transfer creation failed");
    expect(createInventoryPortfolioReturnTransfer(result.state, {
      originalTransferId: result.transfer.id, quantity: 1,
      requesterEmployeeId: "EMP-RETURN", purpose: "Return before receipt",
    })).toMatchObject({ ok: false, error: "original_transfer_not_returnable" });
  });
});
