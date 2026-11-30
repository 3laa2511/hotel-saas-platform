import { describe, expect, it } from "vitest";

import {
  calculateCashierShiftTotals,
  parseEgpToPiasters,
  validateCashDrop,
  validateShiftClose,
} from "@/fixtures/cashier-shift-simulation";
import { sampleFolioPayments } from "@/fixtures/folio-simulation";

describe("cashier shift calculations", () => {
  it("counts only received cash in the drawer and subtracts cash drops", () => {
    expect(
      calculateCashierShiftTotals({
        openingFloatPiasters: 100000,
        payments: sampleFolioPayments,
        cashDrops: [{ id: "DROP-1", amountPiasters: 50000, note: "Sample safe deposit" }],
      }),
    ).toEqual({
      openingFloatPiasters: 100000,
      cashReceiptsPiasters: 300000,
      cashDropsPiasters: 50000,
      expectedClosingCashPiasters: 350000,
      countedClosingCashPiasters: null,
      variancePiasters: null,
    });
  });

  it("excludes card POS and pending bank transfers from expected drawer cash", () => {
    const totals = calculateCashierShiftTotals({
      openingFloatPiasters: 0,
      payments: sampleFolioPayments,
      cashDrops: [],
    });
    expect(totals.cashReceiptsPiasters).toBe(300000);
    expect(totals.expectedClosingCashPiasters).toBe(300000);
  });

  it("reports positive overage and negative shortage against the expected cash", () => {
    const base = { openingFloatPiasters: 100000, payments: sampleFolioPayments, cashDrops: [] };
    expect(
      calculateCashierShiftTotals({ ...base, countedClosingCashPiasters: 410000 }).variancePiasters,
    ).toBe(10000);
    expect(
      calculateCashierShiftTotals({ ...base, countedClosingCashPiasters: 390000 }).variancePiasters,
    ).toBe(-10000);
  });

  it("parses EGP to integer piasters and rejects malformed values", () => {
    expect(parseEgpToPiasters("123.45")).toBe(12345);
    expect(parseEgpToPiasters("10")).toBe(1000);
    expect(parseEgpToPiasters("1.234")).toBeNull();
    expect(parseEgpToPiasters("-5")).toBeNull();
  });

  it("rejects invalid or overdrawn cash drops", () => {
    expect(validateCashDrop({ amountPiasters: null, availableCashPiasters: 1000 })).toBe(
      "invalid_amount",
    );
    expect(validateCashDrop({ amountPiasters: 1001, availableCashPiasters: 1000 })).toBe(
      "exceeds_available",
    );
    expect(validateCashDrop({ amountPiasters: 1000, availableCashPiasters: 1000 })).toBeNull();
  });

  it("requires an opened shift and a non-negative counted amount before closing", () => {
    expect(validateShiftClose({ openingFloatPiasters: null, countedClosingCashPiasters: 0 })).toBe(
      "shift_not_open",
    );
    expect(
      validateShiftClose({ openingFloatPiasters: 1000, countedClosingCashPiasters: null }),
    ).toBe("invalid_count");
    expect(validateShiftClose({ openingFloatPiasters: 1000, countedClosingCashPiasters: -1 })).toBe(
      "invalid_count",
    );
    expect(
      validateShiftClose({ openingFloatPiasters: 1000, countedClosingCashPiasters: 1000 }),
    ).toBeNull();
  });
});
