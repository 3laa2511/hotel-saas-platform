import { describe, expect, it } from "vitest";
import { calculateCashierShiftTotals } from "@/fixtures/cashier-shift-simulation";

import { calculateFolioTotals, canVerifyTransfer, createEmptyFolioForReservation, getPaymentPreviewStatus, sampleFolioRecords, getSampleFoliosForProperty, getFolioPaymentsForProperty, validatePaymentPreview } from "@/fixtures/folio-simulation";

describe("guest folio calculations", () => {

  it("opens an empty folio linked to a reservation without inventing charges or payments", () => {
    const folio = createEmptyFolioForReservation({ propertyId: "PROP-001", reservationId: "RSV-NEW", guestName: "Preview Guest", arrival: "2026-12-10", departure: "2026-12-12" });
    expect(folio).toMatchObject({ propertyId: "PROP-001", id: "FOL-RSV-NEW", reservationId: "RSV-NEW", guestName: "Preview Guest", stayDates: "2026-12-10 → 2026-12-12", charges: [], payments: [] });
    expect(folio.events).toHaveLength(1);
  });
\n  it("calculates charges, received amounts, pending transfers and remaining balance in integer piasters", () => {
    const folio = sampleFolioRecords[0]!;
    expect(calculateFolioTotals(folio.charges, folio.payments)).toMatchObject({
      chargesPiasters: 870000, collectedPiasters: 500000, pendingPiasters: 0,
      balanceDuePiasters: 370000, unallocatedPiasters: 370000,
    });
  });
  it("does not treat bank transfer or local wallet as collected before verification", () => {
    expect(getPaymentPreviewStatus("bank_transfer")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("instapay_wallet")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("cash")).toBe("received_preview");
    expect(getPaymentPreviewStatus("card_pos")).toBe("received_preview");
  });
  it("keeps pending transfers allocated but not collected until verified", () => {
    const folio = sampleFolioRecords[1]!;
    expect(calculateFolioTotals(folio.charges, folio.payments)).toMatchObject({ collectedPiasters: 0, pendingPiasters: 100000, balanceDuePiasters: 475000, unallocatedPiasters: 375000 });
    expect(canVerifyTransfer(folio.payments[0]!)).toBe(true);
  });
  it("counts verified transfer as collected and keeps refunded/voided rows out of collected totals", () => {
    const folio = sampleFolioRecords[1]!;
    const verified = { ...folio.payments[0]!, status: "verified_preview" as const };
    expect(calculateFolioTotals(folio.charges, [verified]).collectedPiasters).toBe(100000);
    expect(calculateFolioTotals(folio.charges, [{ ...verified, status: "refunded_preview" }]).collectedPiasters).toBe(0);
    expect(calculateFolioTotals(folio.charges, [{ ...verified, status: "voided_preview" }]).collectedPiasters).toBe(0);
  });
  it("requires a reference before transfer verification", () => {
    expect(canVerifyTransfer({ id: "P", method: "bank_transfer", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification" })).toBe(false);
  });
  it("rejects invalid, over-allocated and unattributed third-party payments", () => {
    expect(validatePaymentPreview({ amountPiasters: 0, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("invalid_amount");
    expect(validatePaymentPreview({ amountPiasters: 10001, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("exceeds_available");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "company", payerName: " " })).toBe("payer_required");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "person", payerName: "Sample Payer" })).toBeNull();
  });
  it("scopes sample folios to the active property", () => {
    expect(getSampleFoliosForProperty("demo-pilot-property")).toHaveLength(3);
    expect(getSampleFoliosForProperty("another-property")).toEqual([]);
  });
  it("feeds newly received folio cash payments into the active property cashier totals", () => {
    const original = sampleFolioRecords[0]!;
    const added = { id: "PAY-LIVE-PREVIEW", method: "cash" as const, amountPiasters: 12500, payerType: "guest" as const, payerName: original.guestName, status: "received_preview" as const };
    const updated = { ...original, payments: [...original.payments, added] };
    const payments = getFolioPaymentsForProperty([updated, sampleFolioRecords[1]!], "demo-pilot-property");
    const totals = calculateCashierShiftTotals({ openingFloatPiasters: 0, payments, cashDrops: [] });
    expect(totals.cashReceiptsPiasters).toBe(312500);
    expect(getFolioPaymentsForProperty([updated], "PROP-002")).toEqual([]);
  });
  it("provides independent folios for multiple reservation references", () => {
    expect(sampleFolioRecords).toHaveLength(3);
    expect(new Set(sampleFolioRecords.map((item) => item.reservationId)).size).toBe(3);
  });
});
