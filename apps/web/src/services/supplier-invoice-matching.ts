/**
 * Pure PI-08 matching policy. Inputs must come from a single authoritative,
 * locked database transaction. Never accept the snapshot from an HTTP client.
 * Does not mutate stock, approve invoices, post journals or execute payments.
 */
export type MoneyParts = { net: number; discount: number; tax: number };
export type PurchaseLine = {
  id: string;
  costCentreId: string;
  unitId: string;
  ordered: number;
  accepted: number;
  returned: number;
  unitPriceMinor: number;
  discountMinor: number;
  taxMinor: number;
  allocatedQuantity: number;
  allocated: MoneyParts;
};
export type OrderSnapshot = {
  companyId: string;
  propertyId: string;
  supplierId: string;
  orderId: string;
  currency: string;
  authorized: boolean;
  commitmentMinor: number;
  lines: readonly PurchaseLine[];
};
export type InvoiceCandidate = {
  companyId: string;
  propertyId: string;
  supplierId: string;
  orderId: string;
  currency: string;
  reference: string;
  totalMinor: number;
  lines: readonly {
    orderLineId: string;
    unitId: string;
    quantity: number;
    unitPriceMinor: number;
    discountMinor: number;
    taxMinor: number;
  }[];
};
export type MatchIssue =
  | "scope" | "unauthorized_order" | "invalid_reference" | "duplicate_reference"
  | "invalid_source" | "invalid_invoice" | "duplicate_line" | "unknown_line"
  | "unit" | "quantity" | "price" | "discount" | "tax" | "total" | "commitment";
export type MatchResult =
  | { ok: false; issues: MatchIssue[] }
  | { ok: true; reference: string; totalMinor: number; lines: {
      orderLineId: string; costCentreId: string; quantity: number; net: number;
      discount: number; tax: number;
    }[] };

const nonnegative = (n: number) => Number.isSafeInteger(n) && n >= 0;
const positive = (n: number) => nonnegative(n) && n > 0;
const present = (s: string) => typeof s === "string" && s.trim().length > 0;
export const normalizeSupplierInvoiceReference = (s: string) =>
  s.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();

// Integer half-up, based on cumulative quantities, so a fully invoiced line
// consumes exactly its authorized discount/tax even across multiple invoices.
function prorated(amount: number, quantity: number, ordered: number): number {
  return Number((2n * BigInt(amount) * BigInt(quantity) + BigInt(ordered)) /
    (2n * BigInt(ordered)));
}
const gross = (parts: MoneyParts) => parts.net - parts.discount + parts.tax;

export function matchSupplierInvoice(
  source: OrderSnapshot,
  candidate: InvoiceCandidate,
  existingSupplierReferences: readonly string[],
): MatchResult {
  const issues = new Set<MatchIssue>();
  const fail = (): MatchResult => ({ ok: false, issues: [...issues] });
  if (
    ![source.companyId, source.propertyId, source.supplierId, source.orderId].every(present) ||
    source.companyId !== candidate.companyId || source.propertyId !== candidate.propertyId ||
    source.supplierId !== candidate.supplierId || source.orderId !== candidate.orderId ||
    !/^[A-Z]{3}$/.test(source.currency) || source.currency !== candidate.currency
  ) issues.add("scope");
  if (!source.authorized) issues.add("unauthorized_order");
  const reference = normalizeSupplierInvoiceReference(candidate.reference);
  if (!reference || reference.length > 200) issues.add("invalid_reference");
  if (existingSupplierReferences.some((r) => normalizeSupplierInvoiceReference(r) === reference))
    issues.add("duplicate_reference");
  if (!positive(candidate.totalMinor) || !candidate.lines.length) issues.add("invalid_invoice");
  if (!nonnegative(source.commitmentMinor) || !source.lines.length ||
      new Set(source.lines.map((l) => l.id)).size !== source.lines.length)
    issues.add("invalid_source");
  if (issues.size) return fail();

  let authorizedTotal = 0n;
  let allocatedTotal = 0n;
  for (const line of source.lines) {
    if (![line.id, line.unitId, line.costCentreId].every(present) || !positive(line.ordered) ||
        ![line.accepted, line.returned, line.unitPriceMinor, line.discountMinor, line.taxMinor,
          line.allocatedQuantity, line.allocated.net, line.allocated.discount,
          line.allocated.tax].every(nonnegative) ||
        line.accepted > line.ordered || line.returned > line.accepted ||
        line.allocatedQuantity > line.ordered) {
      issues.add("invalid_source");
      continue;
    }
    const fullNet = line.ordered * line.unitPriceMinor;
    const allocatedNet = line.allocatedQuantity * line.unitPriceMinor;
    if (!nonnegative(fullNet) || !nonnegative(allocatedNet) ||
        line.discountMinor > fullNet || line.allocated.net !== allocatedNet ||
        line.allocated.discount !== prorated(line.discountMinor, line.allocatedQuantity, line.ordered) ||
        line.allocated.tax !== prorated(line.taxMinor, line.allocatedQuantity, line.ordered)) {
      issues.add("invalid_source");
      continue;
    }
    authorizedTotal += BigInt(fullNet) - BigInt(line.discountMinor) + BigInt(line.taxMinor);
    allocatedTotal += BigInt(line.allocated.net) - BigInt(line.allocated.discount) + BigInt(line.allocated.tax);
    if (line.allocatedQuantity > line.accepted - line.returned) issues.add("quantity");
  }
  if (authorizedTotal !== BigInt(source.commitmentMinor)) issues.add("invalid_source");
  if (issues.size) return fail();

  const matched: Extract<MatchResult, { ok: true }>["lines"] = [];
  const seen = new Set<string>();
  let invoiceTotal = 0n;
  for (const invoice of candidate.lines) {
    if (seen.has(invoice.orderLineId)) {
      issues.add("duplicate_line");
      continue;
    }
    seen.add(invoice.orderLineId);
    const line = source.lines.find((l) => l.id === invoice.orderLineId);
    if (!line) {
      issues.add("unknown_line");
      continue;
    }
    if (!positive(invoice.quantity) ||
        ![invoice.unitPriceMinor, invoice.discountMinor, invoice.taxMinor].every(nonnegative)) {
      issues.add("invalid_invoice");
      continue;
    }
    if (invoice.unitId !== line.unitId) issues.add("unit");
    if (invoice.quantity > line.accepted - line.returned - line.allocatedQuantity) {
      issues.add("quantity");
      continue;
    }
    if (invoice.unitPriceMinor !== line.unitPriceMinor) issues.add("price");
    const end = line.allocatedQuantity + invoice.quantity;
    const discount = prorated(line.discountMinor, end, line.ordered) - line.allocated.discount;
    const tax = prorated(line.taxMinor, end, line.ordered) - line.allocated.tax;
    if (invoice.discountMinor !== discount) issues.add("discount");
    if (invoice.taxMinor !== tax) issues.add("tax");
    const net = invoice.quantity * invoice.unitPriceMinor;
    if (!nonnegative(net) || invoice.discountMinor > net) {
      issues.add("invalid_invoice");
      continue;
    }
    const parts = { net, discount: invoice.discountMinor, tax: invoice.taxMinor };
    if (!nonnegative(gross(parts))) {
      issues.add("invalid_invoice");
      continue;
    }
    invoiceTotal += BigInt(net) - BigInt(parts.discount) + BigInt(parts.tax);
    matched.push({ orderLineId: line.id, costCentreId: line.costCentreId,
      quantity: invoice.quantity, ...parts });
  }
  if (invoiceTotal !== BigInt(candidate.totalMinor)) issues.add("total");
  if (allocatedTotal + invoiceTotal > BigInt(source.commitmentMinor)) issues.add("commitment");
  if (issues.size) return fail();
  return { ok: true, reference, totalMinor: candidate.totalMinor, lines: matched };
}

/**
 * Approval prerequisite only, never an authorization grant. The caller must
 * verify signed identity, live finance scope, workflow state and evidence.
 */
export function independentInvoiceReviewer(actorId: string, excludedActorIds: readonly string[]): boolean {
  return present(actorId) && excludedActorIds.length > 0 &&
    excludedActorIds.every(present) && !excludedActorIds.includes(actorId);
}
