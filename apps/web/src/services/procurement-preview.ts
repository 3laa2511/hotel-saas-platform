export type ProcurementStatus = "draft" | "pending_approval" | "approved" | "rejected" | "ordered" | "partially_received" | "received" | "cancelled";
export type SupplierStatus = "pending_review" | "approved" | "suspended";
export interface ProcurementSupplier { id: string; name: string; contact: string; categories: string[]; currency: string; paymentTerms: string; status: SupplierStatus; }
export interface ProcurementLine { description: string; quantity: number; unit: string; estimatedUnitCostMinor: number; }
export interface ProcurementRequisition { id: string; propertyId: string; department: string; requesterId: string; supplierId?: string; lines: ProcurementLine[]; requiredBy: string; deliveryLocation: string; justification: string; status: ProcurementStatus; approverId?: string; }
export interface ProcurementQuote { supplierId: string; unitCostMinor: number; deliveryDays: number; validUntil: string; conditions: string; }
export interface ProcurementRfq { id: string; requisitionId: string; quotes: ProcurementQuote[]; selectedSupplierId?: string; }
export interface ProcurementOrder { id: string; requisitionId: string; supplierId: string; orderedQuantity: number; receivedQuantity: number; unitCostMinor: number; currency: string; status: "ordered" | "partially_received" | "received" | "cancelled"; }
export interface ProcurementInvoice { id: string; orderId: string; supplierReference: string; invoicedQuantity: number; invoicedTotalMinor: number; status: "pending_match" | "matched" | "discrepancy"; }
export interface ProcurementState { suppliers: ProcurementSupplier[]; requisitions: ProcurementRequisition[]; rfqs: ProcurementRfq[]; orders: ProcurementOrder[]; invoices: ProcurementInvoice[]; }
export function createProcurementPreview(propertyId: string): ProcurementState {
  return {
    suppliers: [
      { id: "SUP-001", name: "مؤسسة الإمداد الفندقي", contact: "procurement@example.test", categories: ["تشغيل", "ضيافة"], currency: "SAR", paymentTerms: "Net 30", status: "approved" },
      { id: "SUP-002", name: "شركة النور للتوريدات", contact: "sales@example.test", categories: ["صيانة", "قطع غيار"], currency: "SAR", paymentTerms: "Net 15", status: "pending_review" },
    ],
    requisitions: [
      { id: "PR-1001", propertyId, department: "Housekeeping", requesterId: "EMP-REQ-01", lines: [{ description: "منظف متعدد الاستخدام", quantity: 12, unit: "عبوة", estimatedUnitCostMinor: 1800 }], requiredBy: "2026-12-15", deliveryLocation: "المخزن الرئيسي", justification: "إعادة توازن مخزون التشغيل", status: "pending_approval" },
    ],
    rfqs: [], orders: [], invoices: [],
  };
}
export type ProcurementError = "missing_fields" | "invalid_lines" | "duplicate_supplier" | "supplier_not_approved" | "request_not_found" | "invalid_status" | "self_approval" | "missing_reason" | "quote_required" | "quote_invalid" | "order_not_found" | "invalid_receipt" | "receipt_exceeds_order" | "invoice_not_found" | "actor_required" | "invalid_date" | "quote_expired" | "duplicate_quote_supplier" | "duplicate_invoice_reference" | "multi_line_quote_unsupported" | "amount_out_of_range";
export type ProcurementResult<T> = { ok: true; state: ProcurementState; value: T } | { ok: false; error: ProcurementError };
const fail = <T,>(error: ProcurementError): ProcurementResult<T> => ({ ok: false, error });
const validDate = (value: string) => { if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false; const timestamp = Date.parse(value + "T00:00:00.000Z"); return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value; };\nconst validLine = (line: ProcurementLine) => !!line.description.trim() && !!line.unit.trim() && Number.isSafeInteger(line.quantity) && line.quantity > 0 && Number.isSafeInteger(line.estimatedUnitCostMinor) && line.estimatedUnitCostMinor >= 0 && Number.isSafeInteger(line.quantity * line.estimatedUnitCostMinor);
export function addProcurementSupplier(state: ProcurementState, supplier: Omit<ProcurementSupplier, "id" | "status">): ProcurementResult<ProcurementSupplier> {
  if (!supplier.name.trim() || !supplier.contact.trim() || !supplier.currency.trim()) return fail("missing_fields");
  if (state.suppliers.some((item) => item.name.trim().toLocaleLowerCase() === supplier.name.trim().toLocaleLowerCase())) return fail("duplicate_supplier");
  const value = { ...supplier, id: `SUP-${String(state.suppliers.length + 1).padStart(3, "0")}`, status: "pending_review" as const };
  return { ok: true, state: { ...state, suppliers: [...state.suppliers, value] }, value };
}
export function reviewProcurementSupplier(state: ProcurementState, input: { supplierId: string; actorId: string; decision: "approve" | "suspend"; reason?: string }): ProcurementResult<ProcurementSupplier> {
  const supplier = state.suppliers.find((item) => item.id === input.supplierId);
  if (!supplier) return fail("request_not_found");
  if (supplier.status === "suspended" && input.decision === "suspend") return fail("invalid_status");
  const value = { ...supplier, status: input.decision === "approve" ? "approved" as const : "suspended" as const };
  return { ok: true, state: { ...state, suppliers: state.suppliers.map((item) => item.id === value.id ? value : item) }, value };
}
export function createProcurementRequisition(state: ProcurementState, input: Omit<ProcurementRequisition, "id" | "status" | "approverId">): ProcurementResult<ProcurementRequisition> {
  if (!input.propertyId || !input.department.trim() || !input.requesterId.trim() || !input.requiredBy || !input.deliveryLocation.trim() || !input.justification.trim()) return fail("missing_fields");
  if (!validDate(input.requiredBy)) return fail("invalid_date");\n  if (input.lines.length !== 1) return fail("multi_line_quote_unsupported");\n  if (!input.lines.length || !input.lines.every(validLine)) return fail("invalid_lines");
  const value: ProcurementRequisition = { ...input, id: `PR-${1001 + state.requisitions.length}`, status: "pending_approval" };
  return { ok: true, state: { ...state, requisitions: [value, ...state.requisitions] }, value };
}
export function reviewProcurementRequisition(state: ProcurementState, input: { requisitionId: string; actorId: string; decision: "approve" | "reject"; reason: string }): ProcurementResult<ProcurementRequisition> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  if (request.status !== "pending_approval") return fail("invalid_status");
  if (request.requesterId === input.actorId) return fail("self_approval");
  if (input.decision === "reject" && !input.reason.trim()) return fail("missing_reason");
  const value = { ...request, status: input.decision === "approve" ? "approved" as const : "rejected" as const, approverId: input.actorId };
  return { ok: true, state: { ...state, requisitions: state.requisitions.map((item) => item.id === value.id ? value : item) }, value };
}
export function createProcurementRfq(state: ProcurementState, input: { requisitionId: string; quotes: ProcurementQuote[]; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  if (request.status !== "approved" || state.rfqs.some((rfq) => rfq.requisitionId === request.id)) return fail("invalid_status");
  if (input.quotes.length < 1 || input.quotes.some((quote) => !state.suppliers.some((supplier) => supplier.id === quote.supplierId && supplier.status === "approved") || !Number.isSafeInteger(quote.unitCostMinor) || quote.unitCostMinor < 0 || !Number.isSafeInteger(quote.deliveryDays) || quote.deliveryDays < 0 || !quote.validUntil)) return fail("quote_invalid");
  const value = { id: `RFQ-${1001 + state.rfqs.length}`, requisitionId: request.id, quotes: input.quotes };
  return { ok: true, state: { ...state, rfqs: [...state.rfqs, value] }, value };
}
export function selectProcurementQuote(state: ProcurementState, input: { rfqId: string; supplierId: string; reason: string; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const rfq = state.rfqs.find((item) => item.id === input.rfqId);
  if (!rfq) return fail("request_not_found");
  if (rfq.selectedSupplierId) return fail("invalid_status");
  if (!rfq.quotes.some((quote) => quote.supplierId === input.supplierId)) return fail("quote_required");
  if (!input.reason.trim()) return fail("missing_reason");
  const value = { ...rfq, selectedSupplierId: input.supplierId };
  return { ok: true, state: { ...state, rfqs: state.rfqs.map((item) => item.id === value.id ? value : item) }, value };
}
export function issueProcurementOrder(state: ProcurementState, input: { requisitionId: string; actorId: string; businessDate: string }): ProcurementResult<ProcurementOrder> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request) return fail("request_not_found");
  const rfq = state.rfqs.find((item) => item.requisitionId === request.id);
  if (request.status !== "approved" || !request.approverId || request.approverId === input.actorId || !rfq?.selectedSupplierId) return fail("invalid_status");
  const quote = rfq.quotes.find((item) => item.supplierId === rfq.selectedSupplierId);
  const supplier = state.suppliers.find((item) => item.id === rfq.selectedSupplierId && item.status === "approved");
  if (!quote || !supplier) return fail("supplier_not_approved");
  const quantity = request.lines.reduce((sum, line) => sum + line.quantity, 0);\n  if (!Number.isSafeInteger(quantity)) return fail("amount_out_of_range");
  const value: ProcurementOrder = { id: `PO-${1001 + state.orders.length}`, requisitionId: request.id, supplierId: supplier.id, orderedQuantity: quantity, receivedQuantity: 0, unitCostMinor: quote.unitCostMinor, currency: supplier.currency, status: "ordered" };
  const nextRequest = { ...request, supplierId: supplier.id, status: "ordered" as const };
  return { ok: true, state: { ...state, orders: [value, ...state.orders], requisitions: state.requisitions.map((item) => item.id === request.id ? nextRequest : item) }, value };
}
export function receiveProcurementOrder(state: ProcurementState, input: { orderId: string; quantity: number }): ProcurementResult<ProcurementOrder> {
  const order = state.orders.find((item) => item.id === input.orderId);
  if (!order) return fail("order_not_found");
  if (order.status === "received" || order.status === "cancelled" || !Number.isSafeInteger(input.quantity) || input.quantity <= 0) return fail("invalid_receipt");
  if (order.receivedQuantity + input.quantity > order.orderedQuantity) return fail("receipt_exceeds_order");
  const receivedQuantity = order.receivedQuantity + input.quantity;\n  if (!Number.isSafeInteger(receivedQuantity)) return fail("amount_out_of_range");
  const value = { ...order, receivedQuantity, status: receivedQuantity === order.orderedQuantity ? "received" as const : "partially_received" as const };
  const requisitions = state.requisitions.map((request) => request.id === order.requisitionId ? { ...request, status: value.status } : request);
  return { ok: true, state: { ...state, orders: state.orders.map((item) => item.id === order.id ? value : item), requisitions }, value };
}
export function recordProcurementInvoice(state: ProcurementState, input: { orderId: string; supplierReference: string; invoicedQuantity: number; invoicedTotalMinor: number }): ProcurementResult<ProcurementInvoice> {
  const order = state.orders.find((item) => item.id === input.orderId);
  if (!order) return fail("order_not_found");
  if (!input.supplierReference.trim() || !Number.isSafeInteger(input.invoicedQuantity) || input.invoicedQuantity <= 0 || !Number.isSafeInteger(input.invoicedTotalMinor) || input.invoicedTotalMinor < 0) return fail("missing_fields");
  if (state.invoices.some((invoice) => invoice.supplierReference === input.supplierReference.trim())) return fail("invalid_status");
  const expectedTotal = input.invoicedQuantity * order.unitCostMinor;
  const status = input.invoicedQuantity === order.receivedQuantity && input.invoicedTotalMinor === expectedTotal ? "matched" as const : "discrepancy" as const;
  const value: ProcurementInvoice = { id: `INV-${1001 + state.invoices.length}`, orderId: order.id, supplierReference: input.supplierReference.trim(), invoicedQuantity: input.invoicedQuantity, invoicedTotalMinor: input.invoicedTotalMinor, status };
  return { ok: true, state: { ...state, invoices: [value, ...state.invoices] }, value };
}

export function addProcurementQuote(state: ProcurementState, input: { requisitionId: string; quote: ProcurementQuote; businessDate: string }): ProcurementResult<ProcurementRfq> {
  const request = state.requisitions.find((item) => item.id === input.requisitionId);
  if (!request || request.status !== "approved") return fail("invalid_status");
  const supplier = state.suppliers.find((item) => item.id === input.quote.supplierId && item.status === "approved");
  if (!supplier || !Number.isSafeInteger(input.quote.unitCostMinor) || input.quote.unitCostMinor < 0 || !Number.isSafeInteger(input.quote.deliveryDays) || input.quote.deliveryDays < 0 || !validDate(input.quote.validUntil) || !validDate(input.businessDate)) return fail("quote_invalid");\n  if (input.quote.validUntil < input.businessDate) return fail("quote_expired");
  const existing = state.rfqs.find((item) => item.requisitionId === request.id);
  if (!existing) return createProcurementRfq(state, { requisitionId: request.id, quotes: [input.quote], businessDate: input.businessDate });
  if (existing.selectedSupplierId) return fail("invalid_status");
  if (existing.quotes.some((quote) => quote.supplierId === input.quote.supplierId)) return fail("invalid_status");
  const value = { ...existing, quotes: [...existing.quotes, input.quote] };
  return { ok: true, state: { ...state, rfqs: state.rfqs.map((item) => item.id === value.id ? value : item) }, value };
}
