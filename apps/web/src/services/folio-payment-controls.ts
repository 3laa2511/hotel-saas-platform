import { canMutateFolioPreview } from "@/config/access";
import type { Role } from "@/types";
import type { PropertyStaffMember } from "@/services/staff";
import { buildFolioPaymentDraft, canVerifyTransfer, getFolioTotals, transitionFolioPayment, type FolioPayment, type FolioRecord, type PaymentMethod, type PayerType } from "@/services/folios";

type Context = { propertyId: string; currency: string; role: Role; actorId: string; staff: readonly PropertyStaffMember[]; at: string; folio: FolioRecord };
export type PaymentControlFailure = "forbidden" | "actor_required" | "scope_mismatch" | "invalid_details" | "duplicate_id" | "not_found" | "self_review" | "creator_unknown" | "evidence_required" | "invalid_transition" | "exceeds_available" | "invalid_amount" | "payer_required" | "reference_required" | "duplicate_reference";
type Result = { ok: true; payment: FolioPayment } | { ok: false; reason: PaymentControlFailure };
const fail = (reason: PaymentControlFailure): Result => ({ ok: false, reason });
export const canReviewFolioPayment = (role: Role) => ["propertyManager", "frontDeskManager", "financeDirector"].includes(role);
export const isActivePaymentActor = (staff: readonly PropertyStaffMember[], propertyId: string, actorId: string) => Boolean(actorId && staff.some((row) => row.employeeId === actorId && row.propertyId === propertyId && row.accountStatus === "active" && row.employmentStatus === "active"));
function guard(input: Context): PaymentControlFailure | null {
  if (!canMutateFolioPreview(input.role)) return "forbidden";
  if (!input.propertyId || !input.folio.id || input.folio.propertyId !== input.propertyId || !input.currency || input.folio.currency !== input.currency) return "scope_mismatch";
  if (!isActivePaymentActor(input.staff, input.propertyId, input.actorId)) return "actor_required";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_details";
  return null;
}
export function recordControlledFolioPayment(input: Context & { id: string; method: PaymentMethod; amountPiasters: number; payerType: PayerType; payerName: string; reference?: string; propertyFolios: readonly FolioRecord[] }): Result {
  const denied = guard(input); if (denied) return fail(denied);
  if (!["cash", "card_pos", "bank_transfer", "instapay_wallet"].includes(input.method) || !["guest", "individual", "company"].includes(input.payerType)) return fail("invalid_details");
  const payments = input.propertyFolios.filter((row) => row.propertyId === input.propertyId).flatMap((row) => row.payments);
  if (!input.id.trim() || payments.some((row) => row.id === input.id) || input.folio.payments.some((row) => row.id === input.id)) return fail("duplicate_id");
  const totals = getFolioTotals(input.folio);
  if (!Number.isSafeInteger(totals.unallocatedPiasters)) return fail("invalid_amount");
  const draft = buildFolioPaymentDraft({ ...input, availablePiasters: totals.unallocatedPiasters, existingPayments: [...payments, ...input.folio.payments] });
  if (!draft.ok) return draft;
  return { ok: true, payment: { ...draft.payment, recordedBy: input.actorId, recordedAt: input.at, audit: [{ action: "recorded", actorId: input.actorId, at: input.at }] } };
}
/** Independent local review, not bank confirmation or reconciliation. Old un-attributed pending rows require migration/review. */
export function reviewControlledFolioPayment(input: Context & { paymentId: string; action: "verify" | "void" | "refund"; reason: string }): Result {
  const denied = guard(input); if (denied) return fail(denied);
  const matches = input.folio.payments.filter((row) => row.id === input.paymentId);
  if (matches.length !== 1) return fail("not_found");
  const payment = matches[0]!;
  if (input.action !== "void" && !canReviewFolioPayment(input.role)) return fail("forbidden");
  if (input.action === "void" && payment.recordedBy !== input.actorId && !canReviewFolioPayment(input.role)) return fail("forbidden");
  if (!input.reason.trim()) return fail("evidence_required");
  if (input.action === "verify") {
    if (!canVerifyTransfer(payment)) return fail("invalid_transition");
    if (!payment.recordedBy) return fail("creator_unknown");
    if (payment.recordedBy === input.actorId) return fail("self_review");
    const balance = getFolioTotals({ ...input.folio, payments: input.folio.payments.filter((row) => row.id !== payment.id) }).unallocatedPiasters;
    if (!Number.isSafeInteger(balance) || !Number.isSafeInteger(payment.amountPiasters) || payment.amountPiasters <= 0 || payment.amountPiasters > balance) return fail("exceeds_available");
  }
  const next = transitionFolioPayment({ payment, action: input.action, reason: input.reason });
  if (!next) return fail("invalid_transition");
  return { ok: true, payment: { ...next, ...(input.action === "verify" ? { reviewedBy: input.actorId, reviewedAt: input.at, reviewEvidence: input.reason.trim() } : {}), audit: [...(payment.audit ?? []), { action: input.action, actorId: input.actorId, at: input.at, reason: input.reason.trim() }] } };
}
