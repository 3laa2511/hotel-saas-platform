import { describe, expect, it } from "vitest";
import {
  independentInvoiceReviewer,
  matchSupplierInvoice,
  normalizeSupplierInvoiceReference,
  type InvoiceCandidate,
  type OrderSnapshot,
} from "@/services/supplier-invoice-matching";

const order = (): OrderSnapshot => ({
  companyId: "c1", propertyId: "h1", supplierId: "s1", orderId: "p1",
  currency: "SAR", authorized: true, commitmentMinor: 310,
  lines: [{ id: "l1", costCentreId: "cc1", unitId: "each", ordered: 3,
    accepted: 3, returned: 0, unitPriceMinor: 100, discountMinor: 2, taxMinor: 12,
    allocatedQuantity: 0, allocated: { net: 0, discount: 0, tax: 0 } }],
});
const invoice = (): InvoiceCandidate => ({
  companyId: "c1", propertyId: "h1", supplierId: "s1", orderId: "p1",
  currency: "SAR", reference: " INV-1 ", totalMinor: 103,
  lines: [{ orderLineId: "l1", unitId: "each", quantity: 1, unitPriceMinor: 100,
    discountMinor: 1, taxMinor: 4 }],
});
describe("PI-08 three-way matching", () => {
  it("matches a partial invoice and derives the cost centre from the PO", () => {
    expect(matchSupplierInvoice(order(), invoice(), [])).toEqual({
      ok: true, reference: "inv-1", totalMinor: 103,
      lines: [{ orderLineId: "l1", costCentreId: "cc1", quantity: 1,
        net: 100, discount: 1, tax: 4 }],
    });
  });
  it("allocates the rounding residual exactly across partial invoices", () => {
    const src = order();
    const line = src.lines[0]!;
    const second = { ...src, lines: [{ ...line, allocatedQuantity: 1,
      allocated: { net: 100, discount: 1, tax: 4 } }] };
    const candidate = invoice();
    candidate.lines = [{ ...candidate.lines[0]!, quantity: 2, discountMinor: 1, taxMinor: 8 }];
    candidate.totalMinor = 207;
    expect(matchSupplierInvoice(second, candidate, ["inv-0"]).ok).toBe(true);
  });
  it("normalizes duplicate references including Unicode width and whitespace", () => {
    expect(normalizeSupplierInvoiceReference(" ＩＮＶ-1 ")).toBe("inv-1");
    expect(matchSupplierInvoice(order(), invoice(), ["ＩＮＶ-1"])).toEqual({
      ok: false, issues: ["duplicate_reference"],
    });
  });
  it.each(["companyId", "propertyId", "supplierId", "orderId", "currency"] as const)(
    "denies mismatched %s", (key) => {
      expect(matchSupplierInvoice(order(), { ...invoice(), [key]: "other" }, []).ok).toBe(false);
    },
  );
  it("rejects unauthorized purchase orders", () => {
    expect(matchSupplierInvoice({ ...order(), authorized: false }, invoice(), []).ok).toBe(false);
  });
  it("rejects returned or unaccepted quantities", () => {
    const src = order();
    expect(matchSupplierInvoice({ ...src, lines: [{ ...src.lines[0]!, accepted: 1,
      returned: 1 }] }, invoice(), []).ok).toBe(false);
  });
  it("rejects a quantity already allocated by other invoices", () => {
    const src = order();
    expect(matchSupplierInvoice({ ...src, lines: [{ ...src.lines[0]!,
      allocatedQuantity: 3, allocated: { net: 300, discount: 2, tax: 12 } }] },
      invoice(), []).ok).toBe(false);
  });
  it.each(["unitPriceMinor", "taxMinor", "discountMinor", "quantity", "unitId"] as const)(
    "rejects invalid %s", (key) => {
      const inv = invoice();
      inv.lines = [{ ...inv.lines[0]!, [key]: key === "unitId" ? "kg" : 99 }];
      expect(matchSupplierInvoice(order(), inv, []).ok).toBe(false);
    },
  );
  it("rejects duplicated order line allocations", () => {
    const inv = invoice();
    inv.lines = [inv.lines[0]!, inv.lines[0]!];
    expect(matchSupplierInvoice(order(), inv, []).ok).toBe(false);
  });
  it("rejects unknown PO lines", () => {
    const inv = invoice();
    inv.lines = [{ ...inv.lines[0]!, orderLineId: "unknown" }];
    expect(matchSupplierInvoice(order(), inv, []).ok).toBe(false);
  });
  it("rejects manipulated totals and inconsistent PO commitments", () => {
    expect(matchSupplierInvoice(order(), { ...invoice(), totalMinor: 104 }, []).ok).toBe(false);
    expect(matchSupplierInvoice({ ...order(), commitmentMinor: 309 }, invoice(), []).ok).toBe(false);
  });
  it("rejects noninteger and unsafe amounts", () => {
    expect(matchSupplierInvoice(order(), { ...invoice(), totalMinor: 103.5 }, []).ok).toBe(false);
    expect(matchSupplierInvoice(order(), { ...invoice(), totalMinor: Number.MAX_SAFE_INTEGER + 1 }, []).ok).toBe(false);
  });
  it("requires a distinct finance reviewer and complete exclusion evidence", () => {
    expect(independentInvoiceReviewer("receiver", ["buyer", "receiver"])).toBe(false);
    expect(independentInvoiceReviewer("finance", [])).toBe(false);
    expect(independentInvoiceReviewer("finance", ["buyer", "receiver"])).toBe(true);
  });
});
