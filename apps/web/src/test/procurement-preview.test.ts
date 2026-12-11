import { describe, expect, it } from "vitest";
import {
  addProcurementQuote, addProcurementSupplier, createProcurementPreview,
  createProcurementRequisition, issueProcurementOrder, receiveProcurementOrder,
  recordProcurementInvoice, reviewProcurementRequisition, reviewProcurementSupplier,
  selectProcurementQuote, approveProcurementInvoice, createSupplierPaymentDraft,
  reviewSupplierPayment, getSupplierInvoiceBalance, getSupplierPayablesSummary,
  createSupplierCreditNoteDraft, reviewSupplierCreditNote,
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


function matchedSupplierInvoice() {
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
  const invoice = recordProcurementInvoice(received.state, { orderId: order.value.id, supplierReference: "SUP-INV-100", invoicedQuantity: 10, invoicedTotalMinor: 12000 });
  if (!invoice.ok) throw new Error("Invoice matching failed");
  return { state: invoice.state, invoiceId: invoice.value.id, orderId: order.value.id, supplierId: supplier.supplierId };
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
    expect(recordProcurementInvoice(received.state, { orderId: order.value.id, supplierReference: "INV-100", invoicedQuantity: 9, invoicedTotalMinor: 11000 })).toMatchObject({ ok: true, value: { status: "discrepancy" } });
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


describe("supplier accounts payable lifecycle", () => {
  it("requires a matched invoice, valid due date and independent finance approver", () => {
    const setup = matchedSupplierInvoice();
    const invoice = setup.state.invoices.find((item) => item.id === setup.invoiceId)!;
    const discrepancy = { ...setup.state, invoices: setup.state.invoices.map((item) => item.id === invoice.id ? { ...item, status: "discrepancy" as const } : item) };
    expect(approveProcurementInvoice(discrepancy, { invoiceId: invoice.id, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" })).toMatchObject({ ok: false, error: "invoice_not_matched" });
    expect(approveProcurementInvoice(setup.state, { invoiceId: invoice.id, actorId: "REQUESTER", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" })).toMatchObject({ ok: false, error: "self_approval" });
    expect(approveProcurementInvoice(setup.state, { invoiceId: invoice.id, actorId: "FINANCE", dueDate: "2026-02-30", approvedAt: "2026-12-08T10:00:00.000Z" })).toMatchObject({ ok: false, error: "invoice_due_date_invalid" });
    const approved = approveProcurementInvoice(setup.state, { invoiceId: invoice.id, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    expect(approved).toMatchObject({ ok: true, value: { status: "approved", approvedBy: "FINANCE", dueDate: "2026-12-30" } });
    if (approved.ok) expect(approveProcurementInvoice(approved.state, { invoiceId: invoice.id, actorId: "FINANCE-2", dueDate: "2026-12-30", approvedAt: "2026-12-08T11:00:00.000Z" })).toMatchObject({ ok: false, error: "invoice_already_approved" });
  });

  it("reserves pending payments, blocks overpayment and requires independent confirmation", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const first = createSupplierPaymentDraft(approved.state, { invoiceId: setup.invoiceId, amountMinor: 7000, method: "bank_transfer", reference: "BANK-001", createdBy: "TREASURY", createdAt: "2026-12-08T10:10:00.000Z" });
    if (!first.ok) throw new Error("First payment draft failed");
    expect(createSupplierPaymentDraft(first.state, { invoiceId: setup.invoiceId, amountMinor: 6000, method: "cash", reference: "", createdBy: "TREASURY-2", createdAt: "2026-12-08T10:11:00.000Z" })).toMatchObject({ ok: false, error: "payment_exceeds_balance" });
    expect(createSupplierPaymentDraft(first.state, { invoiceId: setup.invoiceId, amountMinor: 1000, method: "bank_transfer", reference: "", createdBy: "TREASURY-2", createdAt: "2026-12-08T10:11:00.000Z" })).toMatchObject({ ok: false, error: "payment_reference_required" });
    expect(reviewSupplierPayment(first.state, { paymentId: first.value.id, actorId: "TREASURY", decision: "confirm", reviewedAt: "2026-12-08T10:15:00.000Z" })).toMatchObject({ ok: false, error: "self_approval" });
    const confirmed = reviewSupplierPayment(first.state, { paymentId: first.value.id, actorId: "FINANCE-2", decision: "confirm", reviewedAt: "2026-12-08T10:15:00.000Z" });
    expect(confirmed).toMatchObject({ ok: true, value: { status: "confirmed", confirmedBy: "FINANCE-2" } });
    if (!confirmed.ok) return;
    expect(getSupplierInvoiceBalance(confirmed.state, setup.invoiceId)).toBe(5000);
    expect(confirmed.state.invoices.find((item) => item.id === setup.invoiceId)?.status).toBe("partially_paid");
    const last = createSupplierPaymentDraft(confirmed.state, { invoiceId: setup.invoiceId, amountMinor: 5000, method: "cash", reference: "", createdBy: "TREASURY", createdAt: "2026-12-08T10:20:00.000Z" });
    if (!last.ok) throw new Error("Final payment draft failed");
    const paid = reviewSupplierPayment(last.state, { paymentId: last.value.id, actorId: "FINANCE-2", decision: "confirm", reviewedAt: "2026-12-08T10:25:00.000Z" });
    expect(paid).toMatchObject({ ok: true, value: { status: "confirmed" } });
    if (paid.ok) {
      expect(getSupplierInvoiceBalance(paid.state, setup.invoiceId)).toBe(0);
      expect(paid.state.invoices.find((item) => item.id === setup.invoiceId)?.status).toBe("paid");
    }
  });

  it("requires a reason to reject a payment and leaves the payable open", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const draft = createSupplierPaymentDraft(approved.state, { invoiceId: setup.invoiceId, amountMinor: 3000, method: "cash", reference: "", createdBy: "TREASURY", createdAt: "2026-12-08T10:10:00.000Z" });
    if (!draft.ok) throw new Error("Payment draft failed");
    expect(reviewSupplierPayment(draft.state, { paymentId: draft.value.id, actorId: "FINANCE-2", decision: "reject", reviewedAt: "2026-12-08T10:15:00.000Z" })).toMatchObject({ ok: false, error: "payment_reason_required" });
    const rejected = reviewSupplierPayment(draft.state, { paymentId: draft.value.id, actorId: "FINANCE-2", decision: "reject", reason: "Invalid payment evidence", reviewedAt: "2026-12-08T10:15:00.000Z" });
    expect(rejected).toMatchObject({ ok: true, value: { status: "rejected", rejectionReason: "Invalid payment evidence" } });
    if (rejected.ok) {
      expect(getSupplierInvoiceBalance(rejected.state, setup.invoiceId)).toBe(12000);
      expect(rejected.state.invoices.find((item) => item.id === setup.invoiceId)?.status).toBe("approved");
    }
  });

  it("matches sequential partial invoices without allowing cumulative quantity overbilling", () => {
    const req = approvedRequisition();
    const supplier = approvedSupplier();
    const state = { ...req.state, suppliers: supplier.state.suppliers };
    const quote = addProcurementQuote(state, { requisitionId: req.requisitionId, quote: { supplierId: supplier.supplierId, unitCostMinor: 1200, deliveryDays: 2, validUntil: "2026-12-20", conditions: "" }, businessDate: "2026-12-06" });
    if (!quote.ok) throw new Error("Quote failed");
    const selected = selectProcurementQuote(quote.state, { rfqId: quote.value.id, supplierId: supplier.supplierId, reason: "Approved vendor", businessDate: "2026-12-06" });
    if (!selected.ok) throw new Error("Selection failed");
    const order = issueProcurementOrder(selected.state, { requisitionId: req.requisitionId, actorId: "PROCUREMENT", businessDate: "2026-12-06" });
    if (!order.ok) throw new Error("PO failed");
    const partialReceipt = receiveProcurementOrder(order.state, { orderId: order.value.id, quantity: 4 });
    if (!partialReceipt.ok) throw new Error("Partial receipt failed");
    const firstInvoice = recordProcurementInvoice(partialReceipt.state, { orderId: order.value.id, supplierReference: "PART-INV-1", invoicedQuantity: 4, invoicedTotalMinor: 4800 });
    expect(firstInvoice).toMatchObject({ ok: true, value: { status: "matched" } });
    if (!firstInvoice.ok) return;
    const finalReceipt = receiveProcurementOrder(firstInvoice.state, { orderId: order.value.id, quantity: 6 });
    if (!finalReceipt.ok) throw new Error("Final receipt failed");
    const secondInvoice = recordProcurementInvoice(finalReceipt.state, { orderId: order.value.id, supplierReference: "PART-INV-2", invoicedQuantity: 6, invoicedTotalMinor: 7200 });
    expect(secondInvoice).toMatchObject({ ok: true, value: { status: "matched" } });
    if (secondInvoice.ok) expect(recordProcurementInvoice(secondInvoice.state, { orderId: order.value.id, supplierReference: "PART-INV-3", invoicedQuantity: 1, invoicedTotalMinor: 1200 })).toMatchObject({ ok: false, error: "invoice_exceeds_received_quantity" });
  });

  it("prevents invoicing received quantities twice against the same purchase order", () => {
    const setup = matchedSupplierInvoice();
    expect(recordProcurementInvoice(setup.state, { orderId: setup.orderId, supplierReference: "SUP-INV-101", invoicedQuantity: 1, invoicedTotalMinor: 1200 })).toMatchObject({ ok: false, error: "invoice_exceeds_received_quantity" });
  });

  it("summarizes approved payables and overdue balances without treating unmatched invoices as payable", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-07", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const summary = getSupplierPayablesSummary(approved.state, "2026-12-08");
    expect(summary).toMatchObject({ invoiceCount: 1, byCurrency: { SAR: { invoiceCount: 1, totalInvoicedMinor: 12000, totalPaidMinor: 0, outstandingMinor: 12000, overdueMinor: 12000, notDueMinor: 0 } } });
  });

  it("reserves supplier credit notes and applies them only after independent approval", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const credit = createSupplierCreditNoteDraft(approved.state, { invoiceId: setup.invoiceId, reference: "CN-001", amountMinor: 3000, reason: "Damaged goods returned", createdBy: "AP-CLERK", createdAt: "2026-12-08T10:10:00.000Z" });
    expect(credit).toMatchObject({ ok: true, value: { status: "pending_review", amountMinor: 3000 } });
    if (!credit.ok) return;
    expect(getSupplierInvoiceBalance(credit.state, setup.invoiceId)).toBe(12000);
    expect(createSupplierPaymentDraft(credit.state, { invoiceId: setup.invoiceId, amountMinor: 10000, method: "cash", reference: "", createdBy: "TREASURY", createdAt: "2026-12-08T10:11:00.000Z" })).toMatchObject({ ok: false, error: "payment_exceeds_balance" });
    expect(reviewSupplierCreditNote(credit.state, { creditNoteId: credit.value.id, actorId: "AP-CLERK", decision: "approve", reviewedAt: "2026-12-08T10:15:00.000Z" })).toMatchObject({ ok: false, error: "self_approval" });
    const reviewed = reviewSupplierCreditNote(credit.state, { creditNoteId: credit.value.id, actorId: "FINANCE-2", decision: "approve", reviewedAt: "2026-12-08T10:15:00.000Z" });
    expect(reviewed).toMatchObject({ ok: true, value: { status: "approved", approvedBy: "FINANCE-2" } });
    if (reviewed.ok) {
      expect(getSupplierInvoiceBalance(reviewed.state, setup.invoiceId)).toBe(9000);
      expect(reviewed.state.invoices.find((item) => item.id === setup.invoiceId)?.status).toBe("partially_paid");
      expect(getSupplierPayablesSummary(reviewed.state, "2026-12-08").byCurrency["SAR"]?.totalCreditsMinor).toBe(3000);
    }
  });

  it("requires a reason to reject credit notes and prevents duplicate credit references", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const credit = createSupplierCreditNoteDraft(approved.state, { invoiceId: setup.invoiceId, reference: "CN-DUP", amountMinor: 1000, reason: "Price correction", createdBy: "AP-CLERK", createdAt: "2026-12-08T10:10:00.000Z" });
    if (!credit.ok) throw new Error("Credit note draft failed");
    expect(createSupplierCreditNoteDraft(credit.state, { invoiceId: setup.invoiceId, reference: "cn-dup", amountMinor: 1000, reason: "Duplicate", createdBy: "AP-CLERK-2", createdAt: "2026-12-08T10:11:00.000Z" })).toMatchObject({ ok: false, error: "duplicate_credit_note_reference" });
    expect(reviewSupplierCreditNote(credit.state, { creditNoteId: credit.value.id, actorId: "FINANCE-2", decision: "reject", reviewedAt: "2026-12-08T10:15:00.000Z" })).toMatchObject({ ok: false, error: "payment_reason_required" });
    const rejected = reviewSupplierCreditNote(credit.state, { creditNoteId: credit.value.id, actorId: "FINANCE-2", decision: "reject", reason: "Insufficient evidence", reviewedAt: "2026-12-08T10:15:00.000Z" });
    expect(rejected).toMatchObject({ ok: true, value: { status: "rejected", rejectionReason: "Insufficient evidence" } });
    if (rejected.ok) expect(getSupplierInvoiceBalance(rejected.state, setup.invoiceId)).toBe(12000);
  });

  it("settles an invoice through a fully approved credit note without recording a cash payment", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const credit = createSupplierCreditNoteDraft(approved.state, { invoiceId: setup.invoiceId, reference: "CN-FULL", amountMinor: 12000, reason: "Full supplier credit", createdBy: "AP-CLERK", createdAt: "2026-12-08T10:10:00.000Z" });
    if (!credit.ok) throw new Error("Credit note draft failed");
    const settled = reviewSupplierCreditNote(credit.state, { creditNoteId: credit.value.id, actorId: "FINANCE-2", decision: "approve", reviewedAt: "2026-12-08T10:15:00.000Z" });
    expect(settled).toMatchObject({ ok: true, state: { invoices: expect.arrayContaining([expect.objectContaining({ id: setup.invoiceId, status: "settled" })]) } });
    if (settled.ok) {
      expect(getSupplierInvoiceBalance(settled.state, setup.invoiceId)).toBe(0);
      expect(settled.state.payments).toHaveLength(0);
    }
  });

  it("prevents duplicate payment references for the same supplier", () => {
    const setup = matchedSupplierInvoice();
    const approved = approveProcurementInvoice(setup.state, { invoiceId: setup.invoiceId, actorId: "FINANCE", dueDate: "2026-12-30", approvedAt: "2026-12-08T10:00:00.000Z" });
    if (!approved.ok) throw new Error("Invoice approval failed");
    const first = createSupplierPaymentDraft(approved.state, { invoiceId: setup.invoiceId, amountMinor: 1000, method: "bank_transfer", reference: "TRACE-001", createdBy: "TREASURY", createdAt: "2026-12-08T10:10:00.000Z" });
    if (!first.ok) throw new Error("Payment draft failed");
    expect(createSupplierPaymentDraft(first.state, { invoiceId: setup.invoiceId, amountMinor: 1000, method: "bank_transfer", reference: "trace-001", createdBy: "TREASURY-2", createdAt: "2026-12-08T10:11:00.000Z" })).toMatchObject({ ok: false, error: "duplicate_payment_reference" });
  });
});

 it("retains actual supplier invoice recorder and review evidence without self approval", () => {
  const setup = matchedSupplierInvoice();
  const original = setup.state.invoices.find(row=>row.id===setup.invoiceId)!;
  const state = {...setup.state, invoices: []};
  const recorded = recordProcurementInvoice(state, {orderId: original.orderId, supplierReference: original.supplierReference, invoicedQuantity: original.invoicedQuantity, invoicedTotalMinor: original.invoicedTotalMinor, recordedBy:"RECORDER", recordedAt:"2026-12-11T09:00:00Z"});
  if(!recorded.ok) throw Error(recorded.error);
  expect(recorded.value.recordedBy).toBe("RECORDER");
  const approval = {invoiceId:recorded.value.id,dueDate:"2026-12-30",approvedAt:"2026-12-11T10:00:00Z"};
  expect(approveProcurementInvoice(recorded.state,{...approval,actorId:"RECORDER"})).toMatchObject({ok:false,error:"self_approval"});
  const approved = approveProcurementInvoice(recorded.state,{...approval,actorId:"FINANCE"});
  if(!approved.ok) throw Error(approved.error);
  const payment = createSupplierPaymentDraft(approved.state,{invoiceId:approved.value.id,amountMinor:5000,method:"bank_transfer",reference:"BANK-1",createdBy:"RECORDER",createdAt:"2026-12-11T11:00:00Z"});
  if(!payment.ok) throw Error(payment.error);
  const reviewed = reviewSupplierPayment(payment.state,{paymentId:payment.value.id,actorId:"FINANCE",decision:"confirm",reason:"Sample statement evidence",reviewedAt:"2026-12-11T12:00:00Z"});
  expect(reviewed).toMatchObject({ok:true,value:{reviewEvidence:"Sample statement evidence",confirmedBy:"FINANCE"}});
  if(reviewed.ok) expect(getSupplierInvoiceBalance(reviewed.state,approved.value.id)).toBe(7000);
});
