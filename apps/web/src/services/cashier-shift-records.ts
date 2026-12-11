import { calculateCashierShiftTotals, validateCashierShiftTotals, type CashierShiftTotals, type CashMovementPreview } from "@/services/cashier-shifts";
import type { FolioPayment } from "@/services/folios";
export type OpenCashierShift = { id: string; propertyId: string; currency: string; openedBy: string; openedAt: string; openingFloatPiasters: number };
export type ClosedCashierShift = OpenCashierShift & { closedBy: string; closedAt: string; totals: CashierShiftTotals; payments: FolioPayment[]; drops: CashMovementPreview[]; payouts: CashMovementPreview[]; refunds: CashMovementPreview[]; varianceReason: string; handoverNote: string };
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
