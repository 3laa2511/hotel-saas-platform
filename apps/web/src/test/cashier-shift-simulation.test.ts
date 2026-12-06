import { describe, expect, it } from "vitest";
import { calculateCashierShiftTotals, getCashierShiftPayments, getCashierShiftPaymentStatuses, getCashierShiftRefunds, parseEgpToPiasters, validateCashDrop, validateShiftClose, validateCashierShiftTotals } from "@/fixtures/cashier-shift-simulation";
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
  it("records a cash refund during the shift even when the original payment predates opening", () => {
    const original = sampleFolioRecords[0]!.payments[0]!;
    const openingStatuses = getCashierShiftPaymentStatuses([original]);
    const refunded = { ...original, status: "refunded_preview" as const, reason: "Guest cancellation" };
    const refunds = getCashierShiftRefunds([refunded], openingStatuses);
    expect(refunds).toEqual([{ id: "REFUND-" + original.id, amountPiasters: original.amountPiasters, note: "Guest cancellation" }]);
    const totals = calculateCashierShiftTotals({
      openingFloatPiasters: 400000,
      payments: getCashierShiftPayments([refunded], [original.id]),
      cashDrops: [],
      cashRefunds: refunds,
    });
    expect(totals.cashReceiptsPiasters).toBe(0);
    expect(totals.cashRefundsPiasters).toBe(300000);
    expect(totals.expectedClosingCashPiasters).toBe(100000);
  });
  it("does not treat payments already refunded at opening as new shift refunds", () => {
    const refunded = { ...sampleFolioRecords[0]!.payments[0]!, status: "refunded_preview" as const };
    const openingStatuses = getCashierShiftPaymentStatuses([refunded]);
    expect(getCashierShiftRefunds([refunded], openingStatuses)).toEqual([]);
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
  it("rejects unsafe, negative or out-of-range drawer calculations before close", () => {
    const payment = sampleFolioRecords[0]!.payments[0]!;
    expect(validateCashierShiftTotals({ openingFloatPiasters: -1, payments: [], cashDrops: [] })).toBe("invalid_opening_float");
    expect(validateCashierShiftTotals({ openingFloatPiasters: 0, payments: [{ ...payment, amountPiasters: Number.NaN }], cashDrops: [] })).toBe("invalid_payment_amount");
    expect(validateCashierShiftTotals({ openingFloatPiasters: 0, payments: [], cashDrops: [{ id: "BAD", amountPiasters: 1.5, note: "Invalid" }] })).toBe("invalid_cash_movement");
    expect(validateCashierShiftTotals({ openingFloatPiasters: Number.MAX_SAFE_INTEGER, payments: [{ ...payment, amountPiasters: 1 }], cashDrops: [] })).toBe("calculation_out_of_range");
    expect(validateCashierShiftTotals({ openingFloatPiasters: Number.MAX_SAFE_INTEGER, payments: [{ ...payment, amountPiasters: 1 }], cashDrops: [{ id: "DROP", amountPiasters: 1, note: "Offsets gross overflow" }] })).toBe("calculation_out_of_range");
    expect(validateCashierShiftTotals({ openingFloatPiasters: 100, payments: [], cashDrops: [{ id: "DROP", amountPiasters: 101, note: "Overdraw" }] })).toBe("cash_shortage");
    expect(validateCashierShiftTotals({ openingFloatPiasters: 100, payments: [], cashDrops: [], countedClosingCashPiasters: -1 })).toBe("invalid_count");
    expect(validateCashierShiftTotals({ openingFloatPiasters: 100, payments: [], cashDrops: [] })).toBeNull();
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
