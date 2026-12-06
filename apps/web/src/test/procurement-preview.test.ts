import { describe, expect, it } from "vitest";
import {
  addProcurementQuote, addProcurementSupplier, createProcurementPreview,
  createProcurementRequisition, issueProcurementOrder, receiveProcurementOrder,
  recordProcurementInvoice, reviewProcurementRequisition, reviewProcurementSupplier,
  selectProcurementQuote,
} from "@/services/procurement-preview";

function approvedSupplier() {
  let state = createProcurementPreview("PROPERTY-1");
  const added = addProcurementSupplier(state, { name: "Supplier Test", contact: "test@example.test", categories: ["operations"], currency: "SAR", paymentTerms: "Net 30" });
  if (!added.ok) throw new Error("Supplier creation failed");
  state = added.state;
  const approved = reviewProcurementSupplier(state, { supplierId: added.value.id, actorId: "APPROVER", decision: "approve" });
  if (!approved.ok) throw new Error("Supplier approval failed");
  return { state: approved.state, supplierId: added.value.id };
}
function approvedRequisition() {
  const state = createProcurementPreview("PROPERTY-1");
  const created = createProcurementRequisition(state, {
    propertyId: "PROPERTY-1", department: "Housekeeping", requesterId: "REQUESTER",
    lines: [{ description: "Cleaning liquid", quantity: 10, unit: "bottle", estimatedUnitCostMinor: 1200 }],
    requiredBy: "2026-12-20", deliveryLocation: "Main store", justification: "Replenishment",
  });
  if (!created.ok) throw new Error("Requisition creation failed");
  const approved = reviewProcurementRequisition(created.state, { requisitionId: created.value.id, actorId: "APPROVER", decision: "approve", reason: "" });
  if (!approved.ok) throw new Error("Requisition approval failed");
  return { state: approved.state, requisitionId: created.value.id };
}

describe("procurement preview workflows", () => {
  it("qualifies suppliers and prevents duplicate supplier master records", () => {
    const state = createProcurementPreview("PROPERTY-1");
    const created = addProcurementSupplier(state, { name: "New Vendor", contact: "vendor@example.test", categories: ["linen"], currency: "SAR", paymentTerms: "Net 15" });
    expect(created).toMatchObject({ ok: true, value: { status: "pending_review" } });
    if (!created.ok) return;
    expect(addProcurementSupplier(created.state, { name: " new vendor ", contact: "other@example.test", categories: [], currency: "SAR", paymentTerms: "" })).toMatchObject({ ok: false, error: "duplicate_supplier" });
    expect(reviewProcurementSupplier(created.state, { supplierId: created.value.id, actorId: "REVIEWER", decision: "approve" })).toMatchObject({ ok: true, value: { status: "approved" } });
  });

  it("validates requisitions and blocks self-approval", () => {
    const state = createProcurementPreview("PROPERTY-1");
    expect(createProcurementRequisition(state, {
      propertyId: "PROPERTY-1", department: " ", requesterId: "REQUESTER",
      lines: [{ description: "Item", quantity: 0, unit: "piece", estimatedUnitCostMinor: 1 }],
      requiredBy: "", deliveryLocation: "", justification: "",
    })).toMatchObject({ ok: false, error: "missing_fields" });
    const created = createProcurementRequisition(state, {
      propertyId: "PROPERTY-1", department: "Housekeeping", requesterId: "REQUESTER",
      lines: [{ description: "Item", quantity: 3, unit: "piece", estimatedUnitCostMinor: 100 }],
      requiredBy: "2026-12-20", deliveryLocation: "Store", justification: "Needed",
    });
    if (!created.ok) throw new Error("Requisition creation failed");
    expect(reviewProcurementRequisition(created.state, { requisitionId: created.value.id, actorId: "REQUESTER", decision: "approve", reason: "" })).toMatchObject({ ok: false, error: "self_approval" });
    expect(reviewProcurementRequisition(created.state, { requisitionId: created.value.id, actorId: "APPROVER", decision: "reject", reason: "" })).toMatchObject({ ok: false, error: "missing_reason" });
  });

  it("compares multiple supplier quotations, issues a PO and supports partial receiving", () => {
    const supplierState = approvedSupplier();
    const second = addProcurementSupplier(supplierState.state, { name: "Supplier Two", contact: "two@example.test", categories: ["operations"], currency: "SAR", paymentTerms: "Net 30" });
    if (!second.ok) throw new Error("Second supplier creation failed");
    const secondApproved = reviewProcurementSupplier(second.state, { supplierId: second.value.id, actorId: "APPROVER", decision: "approve" });
    if (!secondApproved.ok) throw new Error("Second supplier approval failed");
    const req = approvedRequisition();
    const state = { ...req.state, suppliers: secondApproved.state.suppliers };
    const firstQuote = addProcurementQuote(state, { requisitionId: req.requisitionId, quote: { supplierId: supplierState.supplierId, unitCostMinor: 1500, deliveryDays: 5, validUntil: "2026-12-20", conditions: "Standard" }, businessDate: "2026-12-06" });
    if (!firstQuote.ok) throw new Error("First quote failed");
    const secondQuote = addProcurementQuote(firstQuote.state, { requisitionId: req.requisitionId, quote: { supplierId: second.value.id, unitCostMinor: 1300, deliveryDays: 7, validUntil: "2026-12-20", conditions: "Standard" }, businessDate: "2026-12-06" });
    if (!secondQuote.ok) throw new Error("Second quote failed");
    expect(secondQuote.value.quotes).toHaveLength(2);
    const selected = selectProcurementQuote(secondQuote.state, { rfqId: secondQuote.value.id, supplierId: second.value.id, reason: "Lower evaluated unit cost", businessDate: "2026-12-06" });
    if (!selected.ok) throw new Error("Quote selection failed");
    const order = issueProcurementOrder(selected.state, { requisitionId: req.requisitionId, actorId: "PROCUREMENT", businessDate: "2026-12-06" });
    expect(order).toMatchObject({ ok: true, value: { orderedQuantity: 10, receivedQuantity: 0, status: "ordered", supplierId: second.value.id } });
    if (!order.ok) return;
    const partial = receiveProcurementOrder(order.state, { orderId: order.value.id, quantity: 4 });
    expect(partial).toMatchObject({ ok: true, value: { receivedQuantity: 4, status: "partially_received" } });
    if (!partial.ok) return;
    expect(receiveProcurementOrder(partial.state, { orderId: order.value.id, quantity: 7 })).toMatchObject({ ok: false, error: "receipt_exceeds_order" });
    const complete = receiveProcurementOrder(partial.state, { orderId: order.value.id, quantity: 6 });
    expect(complete).toMatchObject({ ok: true, value: { receivedQuantity: 10, status: "received" } });
  });

  it("records invoice matching outcomes without posting payments or accounting entries", () => {
    const req = approvedRequisition();
    const supplier = approvedSupplier();
    const state = { ...req.state, suppliers: supplier.state.suppliers };
    const quote = addProcurementQuote(state, { requisitionId: req.requisitionId, quote: { supplierId: supplier.supplierId, unitCostMinor: 1200, deliveryDays: 2, validUntil: "2026-12-20", conditions: "" }, businessDate: "2026-12-06" });
    if (!quote.ok) throw new Error("Quote failed");
    const selected = selectProcurementQuote(quote.state, { rfqId: quote.value.id, supplierId: supplier.supplierId, reason: "Approved vendor", businessDate: "2026-12-06" });
    if (!selected.ok) throw new Error("Selection failed");
    const order = issueProcurementOrder(selected.state, { requisitionId: req.requisitionId, actorId: "PROCUREMENT", businessDate: "2026-12-06" });
    if (!order.ok) throw new Error("PO failed");
    const received = receiveProcurementOrder(order.state, { orderId: order.value.id, quantity: 10 });
    if (!received.ok) throw new Error("Receipt failed");
    expect(recordProcurementInvoice(received.state, { orderId: order.value.id, supplierReference: "INV-100", invoicedQuantity: 9, invoicedTotalMinor: 10800 })).toMatchObject({ ok: true, value: { status: "discrepancy" } });
    expect(recordProcurementInvoice(received.state, { orderId: order.value.id, supplierReference: "INV-101", invoicedQuantity: 10, invoicedTotalMinor: 12000 })).toMatchObject({ ok: true, value: { status: "matched" } });
  });
});


describe("procurement quote and amount integrity", () => {
  it("requires real calendar dates and rejects expired quotations", () => {
    const req = approvedRequisition();
    const supplier = approvedSupplier();
    const state = { ...req.state, suppliers: supplier.state.suppliers };
    expect(addProcurementQuote(state, {
      requisitionId: req.requisitionId,
      quote: { supplierId: supplier.supplierId, unitCostMinor: 1200, deliveryDays: 2, validUntil: "2026-02-31", conditions: "" },
      businessDate: "2026-12-06",
    })).toMatchObject({ ok: false, error: "quote_invalid" });
    expect(addProcurementQuote(state, {
      requisitionId: req.requisitionId,
      quote: { supplierId: supplier.supplierId, unitCostMinor: 1200, deliveryDays: 2, validUntil: "2026-12-05", conditions: "" },
      businessDate: "2026-12-06",
    })).toMatchObject({ ok: false, error: "quote_expired" });
  });

  it("rechecks quote expiry and supplier approval at selection and PO issue", () => {
    const req = approvedRequisition();
    const supplier = approvedSupplier();
    const state = { ...req.state, suppliers: supplier.state.suppliers };
    const quote = addProcurementQuote(state, {
      requisitionId: req.requisitionId,
      quote: { supplierId: supplier.supplierId, unitCostMinor: 1200, deliveryDays: 2, validUntil: "2026-12-20", conditions: "" },
      businessDate: "2026-12-06",
    });
    if (!quote.ok) throw new Error("Quote creation failed");
    expect(selectProcurementQuote(quote.state, {
      rfqId: quote.value.id, supplierId: supplier.supplierId, reason: "Select", businessDate: "2026-12-21",
    })).toMatchObject({ ok: false, error: "quote_expired" });
    const selected = selectProcurementQuote(quote.state, {
      rfqId: quote.value.id, supplierId: supplier.supplierId, reason: "Select", businessDate: "2026-12-06",
    });
    if (!selected.ok) throw new Error("Quote selection failed");
    const suspended = { ...selected.state, suppliers: selected.state.suppliers.map((item) => item.id === supplier.supplierId ? { ...item, status: "suspended" as const } : item) };
    expect(issueProcurementOrder(suspended, {
      requisitionId: req.requisitionId, actorId: "PROCUREMENT", businessDate: "2026-12-06",
    })).toMatchObject({ ok: false, error: "supplier_not_approved" });
    expect(issueProcurementOrder(selected.state, {
      requisitionId: req.requisitionId, actorId: "APPROVER", businessDate: "2026-12-06",
    })).toMatchObject({ ok: false, error: "invalid_status" });
  });

  it("rejects multi-line requisitions until each line has its own quotation", () => {
    const state = createProcurementPreview("PROPERTY-1");
    expect(createProcurementRequisition(state, {
      propertyId: "PROPERTY-1", department: "Housekeeping", requesterId: "REQUESTER",
      lines: [
        { description: "Cleaner", quantity: 2, unit: "bottle", estimatedUnitCostMinor: 100 },
        { description: "Towels", quantity: 3, unit: "piece", estimatedUnitCostMinor: 200 },
      ],
      requiredBy: "2026-12-20", deliveryLocation: "Store", justification: "Needed",
    })).toMatchObject({ ok: false, error: "multi_line_quote_unsupported" });
  });

  it("blocks PO creation when quantity times quoted unit cost exceeds safe integer range", () => {
    const req = approvedRequisition();
    const supplier = approvedSupplier();
    const state = { ...req.state, suppliers: supplier.state.suppliers };
    const quote = addProcurementQuote(state, {
      requisitionId: req.requisitionId,
      quote: { supplierId: supplier.supplierId, unitCostMinor: Number.MAX_SAFE_INTEGER, deliveryDays: 2, validUntil: "2026-12-20", conditions: "" },
      businessDate: "2026-12-06",
    });
    if (!quote.ok) throw new Error("Quote creation failed");
    const selected = selectProcurementQuote(quote.state, {
      rfqId: quote.value.id, supplierId: supplier.supplierId, reason: "Select", businessDate: "2026-12-06",
    });
    if (!selected.ok) throw new Error("Quote selection failed");
    expect(issueProcurementOrder(selected.state, {
      requisitionId: req.requisitionId, actorId: "PROCUREMENT", businessDate: "2026-12-06",
    })).toMatchObject({ ok: false, error: "amount_out_of_range" });
  });
});
