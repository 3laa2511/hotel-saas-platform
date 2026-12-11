import { describe, expect, it } from "vitest";
import { recordControlledFolioPayment, reviewControlledFolioPayment } from "@/services/folio-payment-controls";
import { getFolioTotals, type FolioRecord } from "@/services/folios";
import type { PropertyStaffMember } from "@/services/staff";
const at = "2026-12-11T10:00:00Z";
const staff: PropertyStaffMember[] = ["a", "b"].map((id) => ({ employeeId: id, accountId: id, email: id + "@example.test", name: { ar: id, en: id }, jobTitle: { ar: id, en: id }, role: "frontDesk", propertyId: "p", departmentId: "PILOT-FRONT", accountStatus: "active", employmentStatus: "active" }));
const folio: FolioRecord = { id: "F", reservationId: "R", propertyId: "p", currency: "EGP", guestName: "Guest", stayDates: "2026-12-10 → 2026-12-11", charges: [{ id: "C", description: { ar: "Room", en: "Room" }, category: "room", amountPiasters: 100000 }], payments: [], events: [] };
const ctx = { propertyId: "p", currency: "EGP", role: "propertyManager" as const, actorId: "a", staff, at, folio };
const draft = { ...ctx, id: "P", method: "bank_transfer" as const, payerType: "guest" as const, payerName: "", amountPiasters: 40000, reference: "BANK-1", propertyFolios: [folio] };
function pending() {
  const result = recordControlledFolioPayment(draft);
  if (!result.ok) throw Error(result.reason);
  return { ...folio, payments: [result.payment] };
}
const review = () => ({ ...ctx, folio: pending(), paymentId: "P", action: "verify" as const, reason: "Statement line 1" });
describe("controlled local folio payments", () => {
  it("records actor and reserves pending funds without reducing balance due", () => {
    const f = pending();
    expect(f.payments[0]).toMatchObject({ recordedBy: "a", recordedAt: at, status: "pending_verification" });
    expect(getFolioTotals(f)).toMatchObject({ balanceDuePiasters: 100000, unallocatedPiasters: 60000 });
  });
  it("retains the supported third-party person payer without changing the guest", () => {
    const result = recordControlledFolioPayment({ ...draft, payerType: "person", payerName: "Sample sponsor" });
    expect(result.ok && result.payment.payerName).toBe("Sample sponsor");
    expect(folio.guestName).toBe("Guest");
  });
  it("requires a distinct reviewer with review permission and evidence", () => {
    expect(reviewControlledFolioPayment(review())).toEqual({ ok: false, reason: "self_review" });
    expect(reviewControlledFolioPayment({ ...review(), actorId: "b", role: "frontDesk" })).toEqual({ ok: false, reason: "forbidden" });
    expect(reviewControlledFolioPayment({ ...review(), actorId: "b", reason: " " })).toEqual({ ok: false, reason: "evidence_required" });
  });
  it("verifies locally with immutable audit and reduces balance only after review", () => {
    const input = review(), result = reviewControlledFolioPayment({ ...input, actorId: "b" });
    if (!result.ok) throw Error(result.reason);
    expect(result.payment).toMatchObject({ status: "verified_preview", recordedBy: "a", reviewedBy: "b", reviewEvidence: "Statement line 1" });
    expect(result.payment.audit).toHaveLength(2);
    expect(getFolioTotals({ ...input.folio, payments: [result.payment] }).balanceDuePiasters).toBe(60000);
    expect(input.folio.payments[0]?.status).toBe("pending_verification");
  });
  it("blocks wrong property, currency, missing actor and duplicate IDs", () => {
    expect(recordControlledFolioPayment({ ...draft, propertyId: "other" })).toEqual({ ok: false, reason: "scope_mismatch" });
    expect(recordControlledFolioPayment({ ...draft, currency: "SAR" })).toEqual({ ok: false, reason: "scope_mismatch" });
    expect(recordControlledFolioPayment({ ...draft, actorId: "unknown" })).toEqual({ ok: false, reason: "actor_required" });
    expect(recordControlledFolioPayment({ ...draft, propertyFolios: [pending()] })).toEqual({ ok: false, reason: "duplicate_id" });
  });
  it("blocks unattributed legacy payments and stale over-allocation", () => {
    const input = review(), f = input.folio;
    const legacy = { ...f.payments[0]! }; delete legacy.recordedBy;
    expect(reviewControlledFolioPayment({ ...input, actorId: "b", folio: { ...f, payments: [legacy] } })).toEqual({ ok: false, reason: "creator_unknown" });
    expect(reviewControlledFolioPayment({ ...input, actorId: "b", folio: { ...f, charges: [{ ...f.charges[0]!, amountPiasters: 30000 }] } })).toEqual({ ok: false, reason: "exceeds_available" });
  });
  it("preserves audit when voiding a pending row and releasing its allocation", () => {
    const input = review(), result = reviewControlledFolioPayment({ ...input, action: "void", reason: "Incorrect reference" });
    if (!result.ok) throw Error(result.reason);
    expect(result.payment.status).toBe("voided_preview");
    expect(result.payment.audit).toHaveLength(2);
    expect(getFolioTotals({ ...input.folio, payments: [result.payment] }).unallocatedPiasters).toBe(100000);
  });
});
