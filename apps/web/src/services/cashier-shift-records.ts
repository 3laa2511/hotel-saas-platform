import { calculateCashierShiftTotals, validateCashierShiftTotals, type CashierShiftTotals, type CashMovementPreview } from "@/services/cashier-shifts";
import type { Role } from "@/types";
import type { PropertyStaffMember } from "@/services/staff";
import { isActivePaymentActor } from "@/services/folio-payment-controls";
import type { FolioPayment } from "@/services/folios";
export type OpenCashierShift = { id: string; propertyId: string; currency: string; openedBy: string; openedAt: string; openingFloatPiasters: number };
export type ClosedCashierShift = OpenCashierShift & { closedBy: string; closedAt: string; totals: CashierShiftTotals; payments: FolioPayment[]; drops: CashMovementPreview[]; payouts: CashMovementPreview[]; refunds: CashMovementPreview[]; varianceReason: string; handoverNote: string; signoff?: { actorId: string; at: string; evidence: string } };
/** Freeze a local shift record so later receipts/refunds cannot rewrite the historical count. */
export function createClosedCashierShift(input: { opening: OpenCashierShift; propertyId: string; currency: string; actorId: string; at: string; payments: readonly FolioPayment[]; drops: readonly CashMovementPreview[]; payouts: readonly CashMovementPreview[]; refunds: readonly CashMovementPreview[]; countedClosingCashPiasters: number | null; varianceReason: string; handoverNote: string }): ClosedCashierShift | null {
  const o = input.opening;
  if (!o.id.trim() || !o.openedBy.trim() || !input.actorId.trim() || !input.propertyId || !input.currency || o.propertyId !== input.propertyId || o.currency !== input.currency || !Number.isFinite(Date.parse(o.openedAt)) || !Number.isFinite(Date.parse(input.at)) || Date.parse(input.at) < Date.parse(o.openedAt) || input.countedClosingCashPiasters === null) return null;
  if (new Set(input.payments.map((row) => row.id)).size !== input.payments.length) return null;
  const calculation = { openingFloatPiasters: o.openingFloatPiasters, payments: input.payments, cashDrops: input.drops, cashPayouts: input.payouts, cashRefunds: input.refunds, countedClosingCashPiasters: input.countedClosingCashPiasters };
  if (validateCashierShiftTotals(calculation)) return null;
  const totals = calculateCashierShiftTotals(calculation);
  if (totals.variancePiasters !== 0 && !input.varianceReason.trim()) return null;
  return { ...o, closedBy: input.actorId, closedAt: input.at, totals, payments: input.payments.map((row) => ({ ...row, ...(row.audit ? { audit: row.audit.map((event) => ({ ...event })) } : {}) })), drops: input.drops.map((row) => ({ ...row })), payouts: input.payouts.map((row) => ({ ...row })), refunds: input.refunds.map((row) => ({ ...row })), varianceReason: input.varianceReason.trim(), handoverNote: input.handoverNote.trim() };
}

export function signOffCashierShift(input: { record: ClosedCashierShift; propertyId: string; currency: string; role: Role; staff: readonly PropertyStaffMember[]; actorId: string; at: string; evidence: string }): ClosedCashierShift | null {
  const { record } = input;
  if (!["propertyManager", "frontDeskManager"].includes(input.role) || !isActivePaymentActor(input.staff, input.propertyId, input.actorId) || record.propertyId !== input.propertyId || record.currency !== input.currency || record.signoff || record.openedBy === input.actorId || record.closedBy === input.actorId || !input.evidence.trim() || !Number.isFinite(Date.parse(input.at)) || Date.parse(input.at) < Date.parse(record.closedAt)) return null;
  return { ...record, signoff: { actorId: input.actorId, at: input.at, evidence: input.evidence.trim() } };
}
