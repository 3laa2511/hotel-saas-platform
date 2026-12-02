import { describe, expect, it } from "vitest";
import { calculateCashierShiftTotals, getCashierShiftPayments, parseEgpToPiasters, validateCashDrop, validateShiftClose } from "@/fixtures/cashier-shift-simulation";
import { sampleFolioRecords } from "@/fixtures/folio-simulation";

describe("cashier shift preview", () => {
  it("parses EGP into integer piasters", () => {
    expect(parseEgpToPiasters("10.25")).toBe(1025);
    expect(parseEgpToPiasters("10.257")).toBeNull();
    expect(parseEgpToPiasters("-1.00")).toBeNull();
  });
  it("excludes payments that existed before the shift opened", () => {
    const payments = sampleFolioRecords.flatMap((folio) => folio.payments);
    const openingIds = payments.map((payment) => payment.id);
    const afterOpening = { ...payments[0]!, id: "PAY-AFTER-OPEN", amountPiasters: 12500 };
    expect(getCashierShiftPayments([...payments, afterOpening], openingIds)).toEqual([afterOpening]);
    expect(getCashierShiftPayments(payments, openingIds)).toEqual([]);
  });
  it("keeps card and bank transfers out of physical drawer cash", () => {
    const payments = sampleFolioRecords.flatMap((folio) => folio.payments);
    const totals = calculateCashierShiftTotals({ openingFloatPiasters: 100000, payments, cashDrops: [] });
    expect(totals.cashReceiptsPiasters).toBe(550000);
    expect(totals.expectedClosingCashPiasters).toBe(650000);
  });
  it("subtracts deposits, cash payouts and cash refunds from expected drawer cash", () => {
    const payment = sampleFolioRecords[0]!.payments[0]!;
    const totals = calculateCashierShiftTotals({
      openingFloatPiasters: 100000, payments: [{ ...payment, status: "refunded_preview" }],
      cashDrops: [{ id: "D", amountPiasters: 50000, note: "Safe" }],
      cashPayouts: [{ id: "P", amountPiasters: 25000, note: "Petty cash" }],
    });
    expect(totals.cashReceiptsPiasters).toBe(300000);
    expect(totals.cashRefundsPiasters).toBe(300000);
    expect(totals.cashDropsPiasters).toBe(50000);
    expect(totals.cashPayoutsPiasters).toBe(25000);
    expect(totals.expectedClosingCashPiasters).toBe(25000);
  });
  it("validates cash movement amounts against available drawer cash", () => {
    expect(validateCashDrop({ amountPiasters: 100, availableCashPiasters: 100 })).toBeNull();
    expect(validateCashDrop({ amountPiasters: 101, availableCashPiasters: 100 })).toBe("exceeds_available");
    expect(validateCashDrop({ amountPiasters: 0, availableCashPiasters: 100 })).toBe("invalid_amount");
  });
  it("requires a valid count and an opened shift before close", () => {
    expect(validateShiftClose({ openingFloatPiasters: null, countedClosingCashPiasters: 100 })).toBe("shift_not_open");
    expect(validateShiftClose({ openingFloatPiasters: 100, countedClosingCashPiasters: -1 })).toBe("invalid_count");
    expect(validateShiftClose({ openingFloatPiasters: 100, countedClosingCashPiasters: 100 })).toBeNull();
  });
});
