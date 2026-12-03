import { describe, expect, it } from "vitest";
import { availableQuantity, convertInventoryQuantity, createInventoryPreview, postInventoryMovement } from "@/services/inventory-preview";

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

  it("posts a receipt as a positive ledger movement and increases on-hand", () => {
    const state = createInventoryPreview(propertyId);
    const result = postInventoryMovement(state, { ...valid, type: "receipt", quantity: 5, locationId: "LOC-MAIN" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.movement.baseQuantity).toBe(5);
    expect(result.state.balances.find((row) => row.itemId === valid.itemId && row.locationId === "LOC-MAIN")?.onHand).toBe(53);
    expect(state.balances.find((row) => row.itemId === valid.itemId && row.locationId === "LOC-MAIN")?.onHand).toBe(48);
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
});
