import { describe, expect, it } from "vitest";

import { calculateFolioTotals, getPaymentPreviewStatus, sampleFolioCharges, sampleFolioPayments, validatePaymentPreview } from "@/fixtures/folio-simulation";

describe("guest folio calculations", () => {
  it("calculates charges, received amounts, pending transfers and remaining balance in integer piasters", () => {
    expect(calculateFolioTotals(sampleFolioCharges, sampleFolioPayments)).toEqual({
      chargesPiasters: 870000,
      collectedPiasters: 500000,
      pendingPiasters: 0,
      balanceDuePiasters: 370000,
      unallocatedPiasters: 370000,
    });
  });

  it("does not treat bank transfer or Instapay as collected before verification", () => {
    expect(getPaymentPreviewStatus("bank_transfer")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("instapay_wallet")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("cash")).toBe("received_preview");
    expect(getPaymentPreviewStatus("card_pos")).toBe("received_preview");
  });

  it("keeps pending transfer in the amount allocated but not in collected balance", () => {
    const payments = [...sampleFolioPayments, { id: "P3", method: "bank_transfer" as const, amountPiasters: 100000, payerType: "company" as const, payerName: "Sample Co", status: "pending_verification" as const }];
    expect(calculateFolioTotals(sampleFolioCharges, payments)).toMatchObject({
      collectedPiasters: 500000,
      pendingPiasters: 100000,
      balanceDuePiasters: 370000,
      unallocatedPiasters: 270000,
    });
  });

  it("rejects invalid, over-allocated and unattributed third-party payments", () => {
    expect(validatePaymentPreview({ amountPiasters: 0, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("invalid_amount");
    expect(validatePaymentPreview({ amountPiasters: 10001, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("exceeds_available");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "company", payerName: " " })).toBe("payer_required");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "person", payerName: "Alaa" })).toBeNull();
  });
});
