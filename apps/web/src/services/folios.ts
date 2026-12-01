import { calculateFolioTotals as calculateTotals, canVerifyTransfer, createManualChargeSourceReference, getPaymentPreviewStatus, validatePaymentPreview, type FolioCharge, type FolioChargeCategory, type FolioPayment, type FolioRecord, type FolioTotals, type PaymentMethod, type PayerType } from "@/fixtures/folio-simulation";
export type { FolioCharge, FolioChargeCategory, FolioPayment, FolioRecord, FolioTotals, PaymentMethod, PayerType };
export { canVerifyTransfer };
export function getPropertyFolios(folios: readonly FolioRecord[], propertyId: string): FolioRecord[] { return folios.filter((folio) => folio.propertyId === propertyId); }
export function getFolioTotals(folio: Pick<FolioRecord, "charges" | "payments">): FolioTotals { return calculateTotals(folio.charges, folio.payments); }
export type FolioPaymentDraftResult = { ok: true; payment: FolioPayment } | { ok: false; reason: "invalid_amount" | "exceeds_available" | "payer_required" | "reference_required" };
export function buildFolioPaymentDraft(input: { folio: Pick<FolioRecord, "guestName" | "payments">; id: string; method: PaymentMethod; amountPiasters: number; availablePiasters: number; payerType: PayerType; payerName: string; reference?: string }): FolioPaymentDraftResult {
 const validation = validatePaymentPreview({ amountPiasters: input.amountPiasters, availablePiasters: input.availablePiasters, payerType: input.payerType, payerName: input.payerName });
 if (validation) return { ok: false, reason: validation };
 const reference = input.reference?.trim();
 if ((input.method === "bank_transfer" || input.method === "instapay_wallet") && !reference) return { ok: false, reason: "reference_required" };
 return { ok: true, payment: { id: input.id, method: input.method, amountPiasters: input.amountPiasters, payerType: input.payerType, payerName: input.payerType === "guest" ? input.folio.guestName : input.payerName.trim(), status: getPaymentPreviewStatus(input.method), ...(reference ? { reference } : {}) } };
}
export type ManualFolioChargeDraftResult = { ok: true; charge: FolioCharge } | { ok: false; reason: "invalid_amount" | "description_required" | "discount_reason_required" | "duplicate_source" };
export function buildManualFolioChargeDraft(input: { folioId: string; existingCharges: readonly FolioCharge[]; id: string; description: string; category: FolioChargeCategory; amountPiasters: number; source?: string; reason?: string }): ManualFolioChargeDraftResult {
 if (!Number.isSafeInteger(input.amountPiasters) || input.amountPiasters <= 0) return { ok: false, reason: "invalid_amount" };
 const description = input.description.trim(); if (!description) return { ok: false, reason: "description_required" };
 const reason = input.reason?.trim(); if (input.category === "discount" && !reason) return { ok: false, reason: "discount_reason_required" };
 const sourceReference = createManualChargeSourceReference(input.folioId, input.id);
 if (input.existingCharges.some((charge) => charge.sourceReference === sourceReference)) return { ok: false, reason: "duplicate_source" };
 return { ok: true, charge: { id: input.id, description: { ar: description, en: description }, category: input.category, amountPiasters: input.category === "discount" ? -input.amountPiasters : input.amountPiasters, ...(input.source?.trim() ? { source: input.source.trim() } : {}), sourceReference, ...(reason ? { reason } : {}) } };
}
export function transitionFolioPayment(input: { payment: FolioPayment; action: "verify" | "void" | "refund"; reason?: string }): FolioPayment | null {
 const reason = input.reason?.trim();
 if (input.action === "verify") return canVerifyTransfer(input.payment) ? { ...input.payment, status: "verified_preview" } : null;
 if (!reason) return null;
 if (input.action === "refund") return input.payment.status === "received_preview" || input.payment.status === "verified_preview" ? { ...input.payment, status: "refunded_preview", reason } : null;
 if (input.payment.status === "voided_preview" || input.payment.status === "refunded_preview") return null;
 return { ...input.payment, status: "voided_preview", reason };
}
