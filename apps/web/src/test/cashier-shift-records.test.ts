import { describe, it, expect } from "vitest";
import { createClosedCashierShift, signOffCashierShift } from "@/services/cashier-shift-records";
import type { FolioPayment } from "@/services/folios";
const payment: FolioPayment = { id: "P1", method: "cash", amountPiasters: 60000, payerType: "guest", payerName: "Guest", status: "received_preview" };
const input = () => ({ opening: { id: "S", propertyId: "hotel", currency: "EGP", openedBy: "A", openedAt: "2026-12-11T09:00:00Z", openingFloatPiasters: 100000 }, propertyId: "hotel", currency: "EGP", actorId: "B", at: "2026-12-11T12:00:00Z", payments: [{ ...payment }], drops: [{ id: "D", amountPiasters: 20000, note: "Safe" }], payouts: [], refunds: [], countedClosingCashPiasters: 140000, varianceReason: "", handoverNote: "Handover" });
describe("closed cashier shift snapshot", () => {
  it("freezes cash receipts, movements and audit actors independently of later state", () => {
    const args = input(), closed = createClosedCashierShift(args);
    expect(closed?.totals.expectedClosingCashPiasters).toBe(140000);
    expect(closed?.totals.variancePiasters).toBe(0);
    expect(closed?.closedBy).toBe("B");
    args.payments[0]!.status = "refunded_preview";
    args.drops[0]!.amountPiasters = 100;
    expect(closed?.payments[0]?.status).toBe("received_preview");
    expect(closed?.drops[0]?.amountPiasters).toBe(20000);
  });
  it("requires a variance explanation and rejects missing counts, duplicate payments and cross-property records", () => {
    expect(createClosedCashierShift({ ...input(), countedClosingCashPiasters: 139000 })).toBeNull();
    expect(createClosedCashierShift({ ...input(), countedClosingCashPiasters: 139000, varianceReason: "Count discrepancy" })?.totals.variancePiasters).toBe(-1000);
    expect(createClosedCashierShift({ ...input(), countedClosingCashPiasters: null })).toBeNull();
    expect(createClosedCashierShift({ ...input(), payments: [payment, payment] })).toBeNull();
    expect(createClosedCashierShift({ ...input(), propertyId: "other" })).toBeNull();
  });
});

 it("requires a third active independent manager preview actor and records evidence once", () => {
  const record = createClosedCashierShift(input())!;
  const staff = ["A", "B", "C"].map((id) => ({ employeeId: id, accountId: id, email: id + "@example.test", name: { ar: id, en: id }, jobTitle: { ar: id, en: id }, role: "frontDesk" as const, propertyId: "hotel", departmentId: "PILOT-FRONT" as const, accountStatus: "active" as const, employmentStatus: "active" as const }));
  const args = { record, staff, propertyId: "hotel", currency: "EGP", role: "propertyManager" as const, actorId: "C", at: "2026-12-11T13:00:00Z", evidence: "Reviewed count" };
  expect(signOffCashierShift({ ...args, actorId: "A" })).toBeNull();
  expect(signOffCashierShift({ ...args, actorId: "B" })).toBeNull();
  expect(signOffCashierShift({ ...args, actorId: "D" })).toBeNull();
  expect(signOffCashierShift({ ...args, evidence: "" })).toBeNull();
  const signed = signOffCashierShift(args)!;
  expect(signed.signoff?.actorId).toBe("C");
  expect(signOffCashierShift({ ...args, record: signed })).toBeNull();
  expect(record.signoff).toBeUndefined();
});
