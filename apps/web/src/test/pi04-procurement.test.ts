import { describe, expect, it } from "vitest";
import {
  assertOrderChange,
  assertSelection,
  compareOffers,
  priceQuote,
  receiptStatus,
  type Offer,
  type PricePolicy,
  type Requisition,
  type SelectionAuthorization,
} from "../lib/pi04-procurement.mjs";

const policy: PricePolicy = {
  currency: "SAR",
  version: "policy-1",
  maxDiscountBps: "1000",
  allowedTaxBps: ["0", "1500"],
};
const line = {
  lineId: "l1",
  itemId: "item1",
  unitId: "u1",
  quantityMicros: "2500000",
  unitPriceMinor: "101",
  discountBps: "1000",
  taxBps: "1500",
};
const offer: Offer = {
  id: "a",
  supplierId: "s",
  requisitionId: "r",
  companyId: "c",
  propertyId: "p",
  validUntil: "2026-12-31",
  paymentTerms: "30 days",
  deliveryTerms: "at hotel",
  qualityEvidence: "inspection",
  qualityScore: "90",
  deliveryDays: "3",
  currency: "SAR",
  deliveryMinor: "100",
  deliveryTaxBps: "1500",
  lines: [line],
};
const req: Requisition = {
  id: "r",
  companyId: "c",
  propertyId: "p",
  status: "approved",
  currency: "SAR",
  lines: [line],
};
const today = "2026-12-18";
const auth: SelectionAuthorization = {
  supplierId: "s",
  companyId: "c",
  propertyId: "p",
  status: "qualified",
  validUntil: "2027-01-01",
  businessDate: today,
  minimumOffers: "2",
};
const choice = { offerId: "a", actorId: "actor", reason: "quality" };
const approval = {
  offerId: "a",
  requisitionId: "r",
  approvedBy: "other",
  reason: "emergency",
  status: "approved",
  policyVersion: "policy-1",
};
const rows = () => compareOffers(req, [offer], policy, today);

describe("PI-04 quotation arithmetic", () => {
  it("rounds quantity, discount, tax and freight in integer minor units", () => {
    expect(priceQuote(offer, policy)).toMatchObject({
      grossMinor: "253", discountMinor: "25", netMinor: "228",
      taxMinor: "49", totalMinor: "377",
    });
  });
  it("preserves values beyond Number.MAX_SAFE_INTEGER", () => {
    expect(priceQuote({ ...offer, deliveryMinor: "0", lines: [{
      ...line, quantityMicros: "1000000", unitPriceMinor: "9007199254740993",
      discountBps: "0", taxBps: "0",
    }] }, policy).totalMinor).toBe("9007199254740993");
  });
  it("rejects a foreign currency", () => {
    expect(() => priceQuote({ ...offer, currency: "USD" }, policy)).toThrow("currency_mismatch");
  });
  it("rejects an unapproved tax", () => {
    expect(() => priceQuote({ ...offer, lines: [{ ...line, taxBps: "123" }] }, policy)).toThrow("policy_violation");
  });
  it("rejects an excessive discount", () => {
    expect(() => priceQuote({ ...offer, lines: [{ ...line, discountBps: "1001" }] }, policy)).toThrow("policy_violation");
  });
  it("rejects a numeric wire amount", () => {
    expect(() => priceQuote({ ...offer, lines: [{ ...line, unitPriceMinor: 101 as unknown as string }] }, policy)).toThrow("invalid_integer");
  });
  it("rejects bigint overflow", () => {
    expect(() => priceQuote({ ...offer, lines: [{ ...line, quantityMicros: "2000000", unitPriceMinor: "9223372036854775807" }] }, policy)).toThrow("money_overflow");
  });
  it("rejects repeated lines", () => {
    expect(() => priceQuote({ ...offer, lines: [line, line] }, policy)).toThrow("duplicate_line");
  });
});
describe("PI-04 sourcing and award guards", () => {
  it("rejects cross-property offers", () => {
    expect(() => compareOffers(req, [{ ...offer, propertyId: "else" }], policy, today)).toThrow("scope_mismatch");
  });
  it("rejects unapproved requisitions", () => {
    expect(() => compareOffers({ ...req, status: "draft" }, [offer], policy, today)).toThrow("requisition_not_approved");
  });
  it("rejects expired offers", () => {
    expect(() => compareOffers(req, [offer], policy, "2027-01-01")).toThrow("offer_expired");
  });
  it("rejects offers with different quantities", () => {
    expect(() => compareOffers(req, [{ ...offer, lines: [{ ...line, quantityMicros: "1000000" }] }], policy, today)).toThrow("line_mismatch");
  });
  it("requires independent approval for single sourcing", () => {
    expect(() => assertSelection(rows(), choice, auth)).toThrow("independent_exception_required");
  });
  it("rejects self-approved exceptions", () => {
    expect(() => assertSelection(rows(), choice, { ...auth, exceptionApproval: { ...approval, approvedBy: "actor" } })).toThrow("independent_exception_required");
  });
  it("accepts a distinct approval bound to the offer and policy", () => {
    expect(assertSelection(rows(), choice, { ...auth, exceptionApproval: approval }).offer.id).toBe("a");
  });
  it("rejects a suspended supplier", () => {
    expect(() => assertSelection(rows(), choice, { ...auth, status: "suspended" })).toThrow("supplier_not_eligible");
  });
});
describe("PI-04 order change and receiving guards", () => {
  const receipt = (acceptedMicros: string) => [{ lineId: "l", orderedMicros: "100", acceptedMicros }];
  it("recognizes partial receiving", () => {
    expect(receiptStatus(receipt("99"))).toBe("partially_received");
  });
  it("recognizes complete receiving", () => {
    expect(receiptStatus(receipt("100"))).toBe("received");
  });
  it("rejects over-receiving", () => {
    expect(() => receiptStatus(receipt("101"))).toThrow("over_receipt");
  });
  it("rejects stale amendments", () => {
    expect(() => assertOrderChange({ id: "o", version: 2, status: "issued", lines: receipt("0") }, {
      expectedVersion: 1, actorId: "a", reason: "why", kind: "amend",
    })).toThrow("stale_version");
  });
  it("rejects cancelling a partially received order", () => {
    expect(() => assertOrderChange({ id: "o", version: 2, status: "partially_received", lines: receipt("99") }, {
      expectedVersion: 2, actorId: "a", reason: "why", kind: "cancel",
    })).toThrow("invalid_status");
  });
});
