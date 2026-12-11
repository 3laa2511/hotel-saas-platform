export type ProcurementStatus = "draft" | "pending_approval" | "approved" | "rejected" | "ordered" | "partially_received" | "received" | "cancelled";
export type SupplierStatus = "pending_review" | "approved" | "suspended";
export interface ProcurementSupplier { id: string; name: string; contact: string; categories: string[]; currency: string; paymentTerms: string; status: SupplierStatus; }
export interface ProcurementLine { description: string; quantity: number; unit: string; estimatedUnitCostMinor: number; }
export interface ProcurementRequisition { id: string; propertyId: string; department: string; requesterId: string; supplierId?: string; lines: ProcurementLine[]; requiredBy: string; deliveryLocation: string; justification: string; status: ProcurementStatus; approverId?: string; }
export interface ProcurementQuote { supplierId: string; unitCostMinor: number; deliveryDays: number; validUntil: string; conditions: string; }
export interface ProcurementRfq { id: string; requisitionId: string; quotes: ProcurementQuote[]; selectedSupplierId?: string; }
export interface ProcurementOrder { id: string; requisitionId: string; supplierId: string; orderedQuantity: number; receivedQuantity: number; unitCostMinor: number; currency: string; status: "ordered" | "partially_received" | "received" | "cancelled"; }
export interface ProcurementInvoice { id: string; orderId: string; supplierReference: string; invoicedQuantity: number; invoicedTotalMinor: number; status: "pending_match" | "matched" | "discrepancy" | "approved" | "partially_paid" | "paid" | "settled"; dueDate?: string; approvedBy?: string; approvedAt?: string; recordedBy?: string; recordedAt?: string; }
export type SupplierPaymentMethod = "cash" | "bank_transfer" | "card_pos" | "instapay_wallet";
export type SupplierPaymentStatus = "pending_confirmation" | "confirmed" | "rejected";
export interface SupplierPaymentPreview { id: string; invoiceId: string; amountMinor: number; method: SupplierPaymentMethod; reference: string; status: SupplierPaymentStatus; createdBy: string; createdAt: string; confirmedBy?: string; confirmedAt?: string; reviewEvidence?: string; rejectedBy?: string; rejectedAt?: string; rejectionReason?: string; }
export interface SupplierCreditNotePreview { id: string; invoiceId: string; reference: string; amountMinor: number; reason: string; status: "pending_review" | "approved" | "rejected"; createdBy: string; createdAt: string; approvedBy?: string; approvedAt?: string; reviewEvidence?: string; rejectedBy?: string; rejectedAt?: string; rejectionReason?: string; }
export interface ProcurementState { suppliers: ProcurementSupplier[]; requisitions: ProcurementRequisition[]; rfqs: ProcurementRfq[]; orders: ProcurementOrder[]; invoices: ProcurementInvoice[]; payments: SupplierPaymentPreview[]; creditNotes: SupplierCreditNotePreview[]; }

export function createProcurementPreview(propertyId: string): ProcurementState {
  return {
    suppliers: [
      { id: "SUP-001", name: "مؤسسة الإمداد الفندقي", contact: "procurement@example.test", categories: ["تشغيل", "ضيافة"], currency: "SAR", paymentTerms: "Net 30", status: "approved" },
      { id: "SUP-002", name: "شركة النور للتوريدات", contact: "sales@example.test", categories: ["صيانة", "قطع غيار"], currency: "SAR", paymentTerms: "Net 15", status: "pending_review" },
    ],
    requisitions: [
      { id: "PR-1001", propertyId, department: "Housekeeping", requesterId: "EMP-REQ-01", lines: [{ description: "منظف متعدد الاستخدام", quantity: 12, unit: "عبوة", estimatedUnitCostMinor: 1800 }], requiredBy: "2026-12-15", deliveryLocation: "المخزن الرئيسي", justification: "إعادة توازن مخزون التشغيل", status: "pending_approval" },
    ],
    rfqs: [], orders: [], invoices: [], payments: [], creditNotes: [],
  };
}
export type ProcurementError =
  | "missing_fields" | "invalid_lines" | "duplicate_supplier" | "supplier_not_approved"
  | "request_not_found" | "invalid_status" | "self_approval" | "missing_reason"
  | "quote_required" | "quote_invalid" | "order_not_found" | "invalid_receipt"
  | "receipt_exceeds_order" | "invoice_not_found" | "actor_required" | "invalid_date"
  | "quote_expired" | "duplicate_quote_supplier" | "duplicate_invoice_reference"
  | "multi_line_quote_unsupported" | "amount_out_of_range" | "invoice_not_matched" | "invoice_already_approved" | "invoice_due_date_invalid" | "invoice_not_approved" | "payment_amount_invalid" | "payment_exceeds_balance" | "payment_reference_required" | "duplicate_payment_reference" | "payment_not_found" | "payment_not_pending" | "payment_reason_required" | "payment_timestamp_invalid" | "invoice_exceeds_received_quantity" | "credit_note_amount_invalid" | "credit_note_reference_required" | "duplicate_credit_note_reference" | "credit_note_reason_required" | "credit_note_not_found" | "credit_note_not_pending" | "credit_note_exceeds_balance";
export type ProcurementResult<T> = { ok: true; state: ProcurementState; value: T } | { ok: false; error: ProcurementError };
const fail = <T,>(error: ProcurementError): ProcurementResult<T> => ({ ok: false, error });
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value + "T00:00:00.000Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};
const validLine = (line: ProcurementLine) => !!line.description.trim() && !!line.unit.trim()
  && Number.isSafeInteger(line.quantity) && line.quantity > 0
  && Number.isSafeInteger(line.estimatedUnitCostMinor) && line.estimatedUnitCostMinor >= 0
  && Number.isSafeInteger(line.quantity * line.estimatedUnitCostMinor);
const nextId = (prefix: string, ids: readonly string[], first: number) => {
  const highest = ids.reduce((max, id) => {
    const match = id.match(new RegExp("^" + prefix + "(\\d+)$"));
    return match ? Math.max(max, Number(match[1])) : max;
  }, first - 1);
  return prefix + String(highest + 1).padStart(3, "0");
};
export function addProcurementSupplier(state: ProcurementState, supplier: Omit<ProcurementSupplier, "id" | "status">): ProcurementResult<ProcurementSupplier> {
  if (state.suppliers.some((item) => item.name.trim().toLocaleLowerCase() === supplier.name.trim().toLocaleLowerCase())) return fail("duplicate_supplier");
  if (!supplier.name.trim() || !supplier.contact.trim() || !/^[A-Z]{3}$/.test(supplier.currency) || !supplier.paymentTerms.trim()) return fail("missing_fields");
  const value = { ...supplier, id: nextId("SUP-", state.suppliers.map((item) => item.id), 1), status: "pending_review" as const };
  return { ok: true, state: { ...state, suppliers: [...state.suppliers, value] }, value };
}
export function reviewProcurementSupplier(state: ProcurementState, input: { supplierId: string; actorId: string; decision: "approve" | "suspend"; reason?: string }): ProcurementResult<ProcurementSupplier> {
  const supplier = state.suppliers.find((item) => item.id === input.supplierId);
  if (!supplier) return fail("request_not_found");
  if (!input.actorId.trim()) return fail("actor_required");
  if (input.decision === "suspend" && !input.reason?.trim()) return fail("missing_reason");
  if (supplier.status === "suspended" && input.decision === "suspend") return fail("invalid_status");
  const value = { ...supplier, status: input.decision === "approve" ? "approved" as const : "suspended" as const };
  return { ok: true, state: { ...state, suppliers: state.suppliers.map((item) => item.id === value.id ? value : item) }, value };
}
export function createProcurementRequisition(state: ProcurementState, input: Omit<ProcurementRequisition, "id" | "status" | "approverId">): ProcurementResult<ProcurementRequisition> {
  if (!input.propertyId.trim() || !input.department.trim() || !input.requesterId.trim() || !input.deliveryLocation.trim() || !input.justification.trim()) return fail("missing_fields");
  if (!validDate(input.requiredBy)) return fail("invalid_date");
  // This preview PO model quotes one line at a time; fail closed instead of applying one unit price to several different items.
  if (input.lines.length !== 1) return fail("multi_line_quote_unsupported");
  if (!input.lines.every(validLine)) return fail("invalid_lines");
  const value: ProcurementRequisition = { ...input, id: nextId("PR-", state.requisitions.map((item) => item.id), 1001), status: "pending_approval" };
  return { ok: true, state: { ...state, requisitions: [value, ...state.requisitions] }, value };
}
export function reviewProcurementRequisition(state: ProcurementState, input: { requisitionId: string; actorId: string; decision: "approve" | "reject"; reason: string }): ProcurementResult<ProcurementRequisition> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  if (request.status !== "pending_approval") return fail("invalid_status");
  if (!input.actorId.trim()) return fail("actor_required");
  if (request.requesterId === input.actorId) return fail("self_approval");
  if (input.decision === "reject" && !input.reason.trim()) return fail("missing_reason");
  const value = { ...request, status: input.decision === "approve" ? "approved" as const : "rejected" as const, approverId: input.actorId };
  return { ok: true, state: { ...state, requisitions: state.requisitions.map((item) => item.id === value.id ? value : item) }, value };
}
function validateQuote(state: ProcurementState, quote: ProcurementQuote, businessDate: string): ProcurementError | null {
  if (!state.suppliers.some((supplier) => supplier.id === quote.supplierId && supplier.status === "approved")
    || !Number.isSafeInteger(quote.unitCostMinor) || quote.unitCostMinor < 0
    || !Number.isSafeInteger(quote.deliveryDays) || quote.deliveryDays < 0
    || !validDate(quote.validUntil) || !validDate(businessDate)) return "quote_invalid";
  if (quote.validUntil < businessDate) return "quote_expired";
  return null;
}
export function createProcurementRfq(state: ProcurementState, input: { requisitionId: string; quotes: ProcurementQuote[]; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  if (request.status !== "approved" || state.rfqs.some((rfq) => rfq.requisitionId === request.id)) return fail("invalid_status");
  if (request.lines.length !== 1) return fail("multi_line_quote_unsupported");
  if (input.quotes.length < 1) return fail("quote_invalid");
  if (new Set(input.quotes.map((quote) => quote.supplierId)).size !== input.quotes.length) return fail("duplicate_quote_supplier");
  for (const quote of input.quotes) {
    const error = validateQuote(state, quote, input.businessDate);
    if (error) return fail(error);
  }
  const value = { id: nextId("RFQ-", state.rfqs.map((item) => item.id), 1001), requisitionId: request.id, quotes: input.quotes };
  return { ok: true, state: { ...state, rfqs: [...state.rfqs, value] }, value };
}
export function addProcurementQuote(state: ProcurementState, input: { requisitionId: string; quote: ProcurementQuote; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request || request.status !== "approved") return fail("invalid_status");
  if (request.lines.length !== 1) return fail("multi_line_quote_unsupported");
  const error = validateQuote(state, input.quote, input.businessDate);
  if (error) return fail(error);
  const existing = state.rfqs.find((item) => item.requisitionId === request.id);
  if (!existing) return createProcurementRfq(state, { requisitionId: request.id, quotes: [input.quote], businessDate: input.businessDate });
  if (existing.selectedSupplierId) return fail("invalid_status");
  if (existing.quotes.some((quote) => quote.supplierId === input.quote.supplierId)) return fail("duplicate_quote_supplier");
  const value = { ...existing, quotes: [...existing.quotes, input.quote] };
  return { ok: true, state: { ...state, rfqs: state.rfqs.map((item) => item.id === value.id ? value : item) }, value };
}
export function selectProcurementQuote(state: ProcurementState, input: { rfqId: string; supplierId: string; reason: string; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const rfq = state.rfqs.find((item) => item.id === input.rfqId);
  if (!rfq) return fail("request_not_found");
  if (rfq.selectedSupplierId) return fail("invalid_status");
  const quote = rfq.quotes.find((item) => item.supplierId === input.supplierId);
  if (!quote) return fail("quote_required");
  const error = validateQuote(state, quote, input.businessDate);
  if (error) return fail(error);
  if (!input.reason.trim()) return fail("missing_reason");
  const value = { ...rfq, selectedSupplierId: input.supplierId };
  return { ok: true, state: { ...state, rfqs: state.rfqs.map((item) => item.id === value.id ? value : item) }, value };
}
export function issueProcurementOrder(state: ProcurementState, input: { requisitionId: string; actorId: string; businessDate: string }): ProcurementResult<ProcurementOrder> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  const rfq = state.rfqs.find((item) => item.requisitionId === request.id);
  if (!input.actorId.trim()) return fail("actor_required");
  if (request.status !== "approved" || !request.approverId || request.approverId === input.actorId || !rfq?.selectedSupplierId) return fail("invalid_status");
  if (request.lines.length !== 1) return fail("multi_line_quote_unsupported");
  const quote = rfq.quotes.find((item) => item.supplierId === rfq.selectedSupplierId);
  if (!quote) return fail("quote_required");
  const supplier = state.suppliers.find((item) => item.id === rfq.selectedSupplierId && item.status === "approved");
  if (!supplier) return fail("supplier_not_approved");
  const error = validateQuote(state, quote, input.businessDate);
  if (error) return fail(error);
  const quantity = request.lines[0]!.quantity;
  if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(quantity * quote.unitCostMinor)) return fail("amount_out_of_range");
  const value: ProcurementOrder = { id: nextId("PO-", state.orders.map((item) => item.id), 1001), requisitionId: request.id, supplierId: supplier.id, orderedQuantity: quantity, receivedQuantity: 0, unitCostMinor: quote.unitCostMinor, currency: supplier.currency, status: "ordered" };
  const nextRequest = { ...request, supplierId: supplier.id, status: "ordered" as const };
  return { ok: true, state: { ...state, orders: [value, ...state.orders], requisitions: state.requisitions.map((item) => item.id === request.id ? nextRequest : item) }, value };
}
export function receiveProcurementOrder(state: ProcurementState, input: { orderId: string; quantity: number }): ProcurementResult<ProcurementOrder> {
  const order = state.orders.find((item) => item.id === input.orderId);
  if (!order) return fail("order_not_found");
  if (order.status === "received" || order.status === "cancelled" || !Number.isSafeInteger(input.quantity) || input.quantity <= 0) return fail("invalid_receipt");
  const receivedQuantity = order.receivedQuantity + input.quantity;
  if (!Number.isSafeInteger(receivedQuantity)) return fail("amount_out_of_range");
  if (receivedQuantity > order.orderedQuantity) return fail("receipt_exceeds_order");
  const value = { ...order, receivedQuantity, status: receivedQuantity === order.orderedQuantity ? "received" as const : "partially_received" as const };
  const requisitions = state.requisitions.map((request) => request.id === order.requisitionId ? { ...request, status: value.status } : request);
  return { ok: true, state: { ...state, orders: state.orders.map((item) => item.id === order.id ? value : item), requisitions }, value };
}
export function recordProcurementInvoice(state: ProcurementState, input: { orderId: string; supplierReference: string; invoicedQuantity: number; invoicedTotalMinor: number; recordedBy?: string; recordedAt?: string }): ProcurementResult<ProcurementInvoice> {
  const order = state.orders.find((item) => item.id === input.orderId);
  if (!order) return fail("order_not_found");
  if (!input.supplierReference.trim() || !Number.isSafeInteger(input.invoicedQuantity) || input.invoicedQuantity <= 0 || !Number.isSafeInteger(input.invoicedTotalMinor) || input.invoicedTotalMinor < 0) return fail("missing_fields");
  if (input.recordedBy !== undefined && (!input.recordedBy.trim() || !input.recordedAt || !Number.isFinite(Date.parse(input.recordedAt)))) return fail("actor_required");
  const duplicateReference = state.invoices.some((invoice) => invoice.supplierReference.trim().toLocaleLowerCase() === input.supplierReference.trim().toLocaleLowerCase()
    && state.orders.find((candidate) => candidate.id === invoice.orderId)?.supplierId === order.supplierId);
  if (duplicateReference) return fail("duplicate_invoice_reference");
  const previouslyInvoicedQuantity = state.invoices.filter((invoice) => invoice.orderId === order.id)
    .reduce((total, invoice) => total + invoice.invoicedQuantity, 0);
  if (!Number.isSafeInteger(previouslyInvoicedQuantity) || !Number.isSafeInteger(previouslyInvoicedQuantity + input.invoicedQuantity)) return fail("amount_out_of_range");
  const uninvoicedReceivedQuantity = order.receivedQuantity - previouslyInvoicedQuantity;
  if (input.invoicedQuantity > uninvoicedReceivedQuantity) return fail("invoice_exceeds_received_quantity");
  const expectedTotal = input.invoicedQuantity * order.unitCostMinor;
  if (!Number.isSafeInteger(expectedTotal)) return fail("amount_out_of_range");
  const status = input.invoicedQuantity <= uninvoicedReceivedQuantity && input.invoicedTotalMinor === expectedTotal ? "matched" as const : "discrepancy" as const;
  const value: ProcurementInvoice = { id: nextId("INV-", state.invoices.map((item) => item.id), 1001), orderId: order.id, supplierReference: input.supplierReference.trim(), invoicedQuantity: input.invoicedQuantity, invoicedTotalMinor: input.invoicedTotalMinor, status, ...(input.recordedBy && input.recordedAt ? { recordedBy: input.recordedBy.trim(), recordedAt: input.recordedAt } : {}) };
  return { ok: true, state: { ...state, invoices: [value, ...state.invoices] }, value };
}

function confirmedSupplierPayments(state: ProcurementState, invoiceId: string): number {
  return state.payments.filter((payment) => payment.invoiceId === invoiceId && payment.status === "confirmed")
    .reduce((total, payment) => total + payment.amountMinor, 0);
}
function approvedSupplierCredits(state: ProcurementState, invoiceId: string): number {
  return state.creditNotes.filter((credit) => credit.invoiceId === invoiceId && credit.status === "approved")
    .reduce((total, credit) => total + credit.amountMinor, 0);
}
function committedSupplierAmounts(state: ProcurementState, invoiceId: string): number {
  const payments = state.payments.filter((payment) => payment.invoiceId === invoiceId
    && (payment.status === "confirmed" || payment.status === "pending_confirmation"))
    .reduce((total, payment) => total + payment.amountMinor, 0);
  const credits = state.creditNotes.filter((credit) => credit.invoiceId === invoiceId
    && (credit.status === "approved" || credit.status === "pending_review"))
    .reduce((total, credit) => total + credit.amountMinor, 0);
  return payments + credits;
}

/** A matched supplier invoice needs independent finance approval before it becomes payable. */
export function approveProcurementInvoice(state: ProcurementState, input: {
  invoiceId: string; actorId: string; dueDate: string; approvedAt: string;
}): ProcurementResult<ProcurementInvoice> {
  const invoice = state.invoices.find((item) => item.id === input.invoiceId);
  if (!invoice) return fail("invoice_not_found");
  if (invoice.status !== "matched") return fail(invoice.status === "approved" || invoice.status === "partially_paid" || invoice.status === "paid" ? "invoice_already_approved" : "invoice_not_matched");
  if (!input.actorId.trim()) return fail("actor_required");
  if (!validDate(input.dueDate)) return fail("invoice_due_date_invalid");
  if (!Number.isFinite(Date.parse(input.approvedAt))) return fail("payment_timestamp_invalid");
  const order = state.orders.find((item) => item.id === invoice.orderId);
  const requisition = order && state.requisitions.find((item) => item.id === order.requisitionId);
  if (!order || !requisition) return fail("order_not_found");
  if (input.actorId.trim() === requisition.requesterId || input.actorId.trim() === invoice.recordedBy) return fail("self_approval");
  const value: ProcurementInvoice = { ...invoice, status: "approved", dueDate: input.dueDate, approvedBy: input.actorId.trim(), approvedAt: input.approvedAt };
  return { ok: true, state: { ...state, invoices: state.invoices.map((item) => item.id === value.id ? value : item) }, value };
}

/** Payment initiation records an instruction only; it does not execute or confirm an external transfer. */
export function createSupplierPaymentDraft(state: ProcurementState, input: {
  invoiceId: string; amountMinor: number; method: SupplierPaymentMethod; reference: string;
  createdBy: string; createdAt: string;
}): ProcurementResult<SupplierPaymentPreview> {
  const invoice = state.invoices.find((item) => item.id === input.invoiceId);
  if (!invoice) return fail("invoice_not_found");
  if (invoice.status !== "approved" && invoice.status !== "partially_paid") return fail("invoice_not_approved");
  if (!input.createdBy.trim()) return fail("actor_required");
  if (!Number.isFinite(Date.parse(input.createdAt))) return fail("payment_timestamp_invalid");
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) return fail("payment_amount_invalid");
  if (!["cash", "bank_transfer", "card_pos", "instapay_wallet"].includes(input.method)) return fail("payment_amount_invalid");
  const reference = input.reference.trim();
  if (input.method !== "cash" && !reference) return fail("payment_reference_required");
  const order = state.orders.find((item) => item.id === invoice.orderId);
  if (!order) return fail("order_not_found");
  const duplicateReference = reference && state.payments.some((payment) => payment.reference.toLocaleLowerCase() === reference.toLocaleLowerCase()
    && state.invoices.find((candidate) => candidate.id === payment.invoiceId)
    && state.orders.find((candidate) => candidate.id === state.invoices.find((candidate) => candidate.id === payment.invoiceId)!.orderId)?.supplierId === order.supplierId);
  if (duplicateReference) return fail("duplicate_payment_reference");
  const alreadyCommitted = committedSupplierAmounts(state, invoice.id);
  if (!Number.isSafeInteger(alreadyCommitted) || !Number.isSafeInteger(alreadyCommitted + input.amountMinor)) return fail("amount_out_of_range");
  if (alreadyCommitted + input.amountMinor > invoice.invoicedTotalMinor) return fail("payment_exceeds_balance");
  const value: SupplierPaymentPreview = {
    id: nextId("SPAY-", state.payments.map((item) => item.id), 1001),
    invoiceId: invoice.id, amountMinor: input.amountMinor, method: input.method, reference,
    status: "pending_confirmation", createdBy: input.createdBy.trim(), createdAt: input.createdAt,
  };
  return { ok: true, state: { ...state, payments: [value, ...state.payments] }, value };
}

/** Independent confirmation/rejection records evidence; only confirmed amounts reduce the payable balance. */
export function reviewSupplierPayment(state: ProcurementState, input: {
  paymentId: string; actorId: string; decision: "confirm" | "reject"; reason?: string; reviewedAt: string;
}): ProcurementResult<SupplierPaymentPreview> {
  const payment = state.payments.find((item) => item.id === input.paymentId);
  if (!payment) return fail("payment_not_found");
  if (payment.status !== "pending_confirmation") return fail("payment_not_pending");
  if (!input.actorId.trim()) return fail("actor_required");
  if (input.actorId.trim() === payment.createdBy) return fail("self_approval");
  if (!Number.isFinite(Date.parse(input.reviewedAt))) return fail("payment_timestamp_invalid");
  if (input.decision === "reject" && !input.reason?.trim()) return fail("payment_reason_required");
  const invoice = state.invoices.find((item) => item.id === payment.invoiceId);
  if (!invoice) return fail("invoice_not_found");
  if (input.decision === "confirm") {
    const alreadyPaid = confirmedSupplierPayments(state, invoice.id);
    const approvedCredits = approvedSupplierCredits(state, invoice.id);
    if (!Number.isSafeInteger(alreadyPaid + payment.amountMinor + approvedCredits) || alreadyPaid + payment.amountMinor + approvedCredits > invoice.invoicedTotalMinor) return fail("payment_exceeds_balance");
  }
  const value: SupplierPaymentPreview = input.decision === "confirm"
    ? { ...payment, status: "confirmed", confirmedBy: input.actorId.trim(), confirmedAt: input.reviewedAt, ...(input.reason?.trim() ? { reviewEvidence: input.reason.trim() } : {}) }
    : { ...payment, status: "rejected", rejectedBy: input.actorId.trim(), rejectedAt: input.reviewedAt, rejectionReason: input.reason!.trim() };
  let invoices = state.invoices;
  if (input.decision === "confirm") {
    const paid = confirmedSupplierPayments(state, invoice.id) + payment.amountMinor;
    const credits = approvedSupplierCredits(state, invoice.id);
    const status = paid + credits === invoice.invoicedTotalMinor
      ? credits > 0 && paid < invoice.invoicedTotalMinor ? "settled" as const : "paid" as const
      : "partially_paid" as const;
    invoices = state.invoices.map((item) => item.id === invoice.id ? { ...item, status } : item);
  }
  return { ok: true, state: { ...state, payments: state.payments.map((item) => item.id === value.id ? value : item), invoices }, value };
}

export function getSupplierInvoiceBalance(state: ProcurementState, invoiceId: string): number | null {
  const invoice = state.invoices.find((item) => item.id === invoiceId);
  if (!invoice) return null;
  return invoice.invoicedTotalMinor - confirmedSupplierPayments(state, invoiceId) - approvedSupplierCredits(state, invoiceId);
}

export function getSupplierPayablesSummary(state: ProcurementState, asOfDate: string) {
  const validAsOfDate = validDate(asOfDate);
  const invoices = state.invoices.filter((invoice) => ["approved", "partially_paid", "paid", "settled"].includes(invoice.status));
  const byCurrency: Record<string, { invoiceCount: number; totalInvoicedMinor: number; totalPaidMinor: number; totalCreditsMinor: number; outstandingMinor: number; overdueMinor: number; notDueMinor: number }> = {};
  for (const invoice of invoices) {
    const order = state.orders.find((item) => item.id === invoice.orderId);
    if (!order) continue;
    const summary = byCurrency[order.currency] ??= { invoiceCount: 0, totalInvoicedMinor: 0, totalPaidMinor: 0, totalCreditsMinor: 0, outstandingMinor: 0, overdueMinor: 0, notDueMinor: 0 };
    const balance = getSupplierInvoiceBalance(state, invoice.id) ?? 0;
    const paid = confirmedSupplierPayments(state, invoice.id);
    const credits = approvedSupplierCredits(state, invoice.id);
    summary.invoiceCount += 1;
    summary.totalInvoicedMinor += invoice.invoicedTotalMinor;
    summary.totalPaidMinor += paid;
    summary.totalCreditsMinor += credits;
    summary.outstandingMinor += balance;
    if (balance > 0 && validAsOfDate && invoice.dueDate && invoice.dueDate < asOfDate) summary.overdueMinor += balance;
    else summary.notDueMinor += balance;
  }
  return { invoiceCount: invoices.length, byCurrency };
}

/** Records a supplier credit note for an approved payable; its amount is reserved pending finance review. */
export function createSupplierCreditNoteDraft(state: ProcurementState, input: {
  invoiceId: string; reference: string; amountMinor: number; reason: string; createdBy: string; createdAt: string;
}): ProcurementResult<SupplierCreditNotePreview> {
  const invoice = state.invoices.find((item) => item.id === input.invoiceId);
  if (!invoice) return fail("invoice_not_found");
  if (!["approved", "partially_paid"].includes(invoice.status)) return fail("invoice_not_approved");
  if (!input.createdBy.trim()) return fail("actor_required");
  if (!Number.isFinite(Date.parse(input.createdAt))) return fail("payment_timestamp_invalid");
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) return fail("credit_note_amount_invalid");
  const reference = input.reference.trim();
  if (!reference) return fail("credit_note_reference_required");
  if (!input.reason.trim()) return fail("credit_note_reason_required");
  const order = state.orders.find((item) => item.id === invoice.orderId);
  if (!order) return fail("order_not_found");
  const duplicate = state.creditNotes.some((credit) => credit.reference.toLocaleLowerCase() === reference.toLocaleLowerCase()
    && state.invoices.find((candidate) => candidate.id === credit.invoiceId)
    && state.orders.find((candidate) => candidate.id === state.invoices.find((candidate) => candidate.id === credit.invoiceId)!.orderId)?.supplierId === order.supplierId);
  if (duplicate) return fail("duplicate_credit_note_reference");
  const committed = committedSupplierAmounts(state, invoice.id);
  if (!Number.isSafeInteger(committed + input.amountMinor)) return fail("amount_out_of_range");
  if (committed + input.amountMinor > invoice.invoicedTotalMinor) return fail("credit_note_exceeds_balance");
  const value: SupplierCreditNotePreview = {
    id: nextId("SCN-", state.creditNotes.map((item) => item.id), 1001),
    invoiceId: invoice.id, reference, amountMinor: input.amountMinor, reason: input.reason.trim(),
    status: "pending_review", createdBy: input.createdBy.trim(), createdAt: input.createdAt,
  };
  return { ok: true, state: { ...state, creditNotes: [value, ...state.creditNotes] }, value };
}

/** Credit-note approval is independent; only an approved note reduces the payable balance. */
export function reviewSupplierCreditNote(state: ProcurementState, input: {
  creditNoteId: string; actorId: string; decision: "approve" | "reject"; reason?: string; reviewedAt: string;
}): ProcurementResult<SupplierCreditNotePreview> {
  const credit = state.creditNotes.find((item) => item.id === input.creditNoteId);
  if (!credit) return fail("credit_note_not_found");
  if (credit.status !== "pending_review") return fail("credit_note_not_pending");
  if (!input.actorId.trim()) return fail("actor_required");
  if (input.actorId.trim() === credit.createdBy) return fail("self_approval");
  if (!Number.isFinite(Date.parse(input.reviewedAt))) return fail("payment_timestamp_invalid");
  if (input.decision === "reject" && !input.reason?.trim()) return fail("payment_reason_required");
  const invoice = state.invoices.find((item) => item.id === credit.invoiceId);
  if (!invoice) return fail("invoice_not_found");
  if (input.decision === "approve") {
    const paid = confirmedSupplierPayments(state, invoice.id);
    const otherCredits = approvedSupplierCredits(state, invoice.id);
    if (!Number.isSafeInteger(paid + otherCredits + credit.amountMinor) || paid + otherCredits + credit.amountMinor > invoice.invoicedTotalMinor) return fail("credit_note_exceeds_balance");
  }
  const value: SupplierCreditNotePreview = input.decision === "approve"
    ? { ...credit, status: "approved", approvedBy: input.actorId.trim(), approvedAt: input.reviewedAt, ...(input.reason?.trim() ? { reviewEvidence: input.reason.trim() } : {}) }
    : { ...credit, status: "rejected", rejectedBy: input.actorId.trim(), rejectedAt: input.reviewedAt, rejectionReason: input.reason!.trim() };
  let invoices = state.invoices;
  if (input.decision === "approve") {
    const paid = confirmedSupplierPayments(state, invoice.id);
    const credits = approvedSupplierCredits(state, invoice.id) + credit.amountMinor;
    const status = paid + credits === invoice.invoicedTotalMinor ? "settled" as const : "partially_paid" as const;
    invoices = state.invoices.map((item) => item.id === invoice.id ? { ...item, status } : item);
  }
  return { ok: true, state: { ...state, creditNotes: state.creditNotes.map((item) => item.id === value.id ? value : item), invoices }, value };
}
