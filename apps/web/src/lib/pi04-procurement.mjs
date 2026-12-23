// PI-04 exact arithmetic and domain guards. No I/O, authorization or persistence here.
// All monetary and quantity values use canonical base-10 strings; no floating-point arithmetic.
function integer(value, max, positive = false) {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(value))
    throw new Error("invalid_integer");
  const n = BigInt(value);
  if (n > max || (positive && n === 0n)) throw new Error("integer_out_of_range");
  return n;
}

function rate(value) {
  return integer(value, 10000n);
}

function round(n, d) {
  return (n + d / 2n) / d;
}

function money(n) {
  if (n < 0n || n > 9223372036854775807n) throw new Error("money_overflow");
  return n.toString();
}

function currency(value) {
  if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value))
    throw new Error("invalid_currency");
  return value;
}

function identifier(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 160)
    throw new Error("invalid_identifier");
  return value;
}

function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new Error("invalid_date");
  const t = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(t.getTime()) || t.toISOString().slice(0, 10) !== value)
    throw new Error("invalid_date");
  return value;
}

export function priceQuote(input, policy) {
  const c = currency(input.currency);
  if (c !== currency(policy.currency)) throw new Error("currency_mismatch");
  identifier(policy.version);
  const maxDiscount = rate(policy.maxDiscountBps);
  if (!Array.isArray(policy.allowedTaxBps) || !policy.allowedTaxBps.length)
    throw new Error("tax_policy_required");
  const taxRates = new Set(policy.allowedTaxBps.map((r) => rate(r).toString()));
  if (!Array.isArray(input.lines) || input.lines.length < 1 || input.lines.length > 100)
    throw new Error("invalid_lines");
  const ids = new Set();
  const scale = 1000000n;
  const max = 9223372036854775807n;
  let gross = 0n, discount = 0n, tax = 0n, net = 0n;
  const lines = input.lines.map((line) => {
    const id = identifier(line.lineId);
    if (ids.has(id)) throw new Error("duplicate_line");
    ids.add(id);
    identifier(line.itemId);
    identifier(line.unitId);
    const q = integer(line.quantityMicros, max, true);
    const price = integer(line.unitPriceMinor, max);
    const d = rate(line.discountBps), v = rate(line.taxBps);
    if (d > maxDiscount || !taxRates.has(v.toString())) throw new Error("policy_violation");
    const g = round(q * price, scale);
    const a = round(g * d, 10000n);
    const b = g - a;
    const t = round(b * v, 10000n);
    gross += g; discount += a; net += b; tax += t;
    return { ...line, grossMinor: money(g), discountMinor: money(a), netMinor: money(b),
      taxMinor: money(t), totalMinor: money(b + t) };
  });
  // Delivery charge is tax-exclusive and must use an explicitly allowed rate.
  const delivery = integer(input.deliveryMinor, max);
  const deliveryRate = rate(input.deliveryTaxBps);
  if (!taxRates.has(deliveryRate.toString())) throw new Error("policy_violation");
  const deliveryTax = round(delivery * deliveryRate, 10000n);
  return { currency: c, policyVersion: policy.version, lines,
    grossMinor: money(gross), discountMinor: money(discount), netMinor: money(net),
    deliveryMinor: money(delivery), taxMinor: money(tax + deliveryTax),
    deliveryTaxMinor: money(deliveryTax), totalMinor: money(net + delivery + tax + deliveryTax) };
}

export function compareOffers(requisition, offers, policy, businessDate) {
  const today = date(businessDate);
  if (requisition.status !== "approved") throw new Error("requisition_not_approved");
  if (requisition.currency !== policy.currency) throw new Error("currency_mismatch");
  identifier(requisition.id); identifier(requisition.companyId); identifier(requisition.propertyId);
  if (!Array.isArray(requisition.lines) || requisition.lines.length < 1 || requisition.lines.length > 100)
    throw new Error("invalid_lines");
  const expected = new Map(requisition.lines.map((line) => [identifier(line.lineId), line]));
  if (expected.size !== requisition.lines.length) throw new Error("duplicate_line");
  if (!Array.isArray(offers) || offers.length < 1 || offers.length > 50)
    throw new Error("invalid_offers");
  const ids = new Set(), suppliers = new Set();
  const rows = offers.map((offer) => {
    identifier(offer.id); identifier(offer.supplierId);
    if (ids.has(offer.id) || suppliers.has(offer.supplierId)) throw new Error("duplicate_offer");
    ids.add(offer.id); suppliers.add(offer.supplierId);
    if (offer.requisitionId !== requisition.id || offer.companyId !== requisition.companyId ||
        offer.propertyId !== requisition.propertyId) throw new Error("scope_mismatch");
    if (date(offer.validUntil) < today) throw new Error("offer_expired");
    if (!offer.paymentTerms.trim() || !offer.deliveryTerms.trim() || !offer.qualityEvidence.trim())
      throw new Error("missing_terms");
    integer(offer.deliveryDays, 3650n);
    integer(offer.qualityScore, 100n);
    if (!Array.isArray(offer.lines) || offer.lines.length !== expected.size)
      throw new Error("line_mismatch");
    for (const line of offer.lines) {
      const req = expected.get(line.lineId);
      if (!req || line.itemId !== req.itemId || line.unitId !== req.unitId ||
          line.quantityMicros !== req.quantityMicros) throw new Error("line_mismatch");
    }
    return { offer, totals: priceQuote(offer, policy) };
  });
  return rows.sort((a, b) => {
    const left = BigInt(a.totals.totalMinor), right = BigInt(b.totals.totalMinor);
    return left < right ? -1 : left > right ? 1 : a.offer.id.localeCompare(b.offer.id);
  });
}

export function assertSelection(rows, choice, authorization) {
  const row = rows.find((r) => r.offer.id === choice.offerId);
  if (!row) throw new Error("offer_not_found");
  identifier(choice.actorId);
  if (typeof choice.reason !== "string" || !choice.reason.trim() || choice.reason.length > 500)
    throw new Error("selection_reason_required");
  if (authorization.supplierId !== row.offer.supplierId ||
      authorization.companyId !== row.offer.companyId ||
      authorization.propertyId !== row.offer.propertyId ||
      authorization.status !== "qualified" ||
      date(authorization.validUntil) < date(authorization.businessDate) ||
      date(row.offer.validUntil) < date(authorization.businessDate))
    throw new Error("supplier_not_eligible");
  const minimum = integer(authorization.minimumOffers, 50n, true);
  const exception = BigInt(rows.length) < minimum ||
    BigInt(row.totals.totalMinor) > BigInt(rows[0].totals.totalMinor);
  if (exception) {
    const approval = authorization.exceptionApproval;
    if (!approval || approval.offerId !== row.offer.id || approval.requisitionId !== row.offer.requisitionId ||
        approval.approvedBy === choice.actorId || !approval.approvedBy ||
        !approval.reason.trim() || approval.status !== "approved" ||
        approval.policyVersion !== row.totals.policyVersion)
      throw new Error("independent_exception_required");
  }
  return row;
}

export function receiptStatus(lines) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 100) throw new Error("invalid_lines");
  const ids = new Set();
  let any = false, complete = true;
  for (const line of lines) {
    const id = identifier(line.lineId);
    if (ids.has(id)) throw new Error("duplicate_line");
    ids.add(id);
    const ordered = integer(line.orderedMicros, 9223372036854775807n, true);
    const accepted = integer(line.acceptedMicros, 9223372036854775807n);
    if (accepted > ordered) throw new Error("over_receipt");
    if (accepted > 0n) any = true;
    if (accepted !== ordered) complete = false;
  }
  return complete ? "received" : any ? "partially_received" : "issued";
}

export function assertOrderChange(order, change) {
  if (change.expectedVersion !== order.version) throw new Error("stale_version");
  if (!change.actorId || !change.reason.trim() || change.reason.length > 500)
    throw new Error("change_reason_required");
  if (change.kind !== "amend" && change.kind !== "cancel") throw new Error("invalid_change");
  if (order.status !== "draft" && order.status !== "issued") throw new Error("invalid_status");
  if (receiptStatus(order.lines) !== "issued") throw new Error("receipt_exists");
  if (order.status === "issued") {
    const a = change.approval;
    if (!a || a.status !== "approved" || a.approvedBy === change.actorId || !a.approvedBy ||
      a.orderId !== order.id || a.version !== order.version || a.kind !== change.kind)
      throw new Error("independent_change_approval_required");
  }
  return true;
}
