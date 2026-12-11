import type { FolioPayment, PaymentStatus } from "@/fixtures/folio-simulation";
export interface CashMovementPreview { id: string; amountPiasters: number; note: string; actorId?: string; at?: string; }
/** Snapshot of payment states at the moment a preview shift opens. */
export function getCashierShiftPaymentStatuses(payments: readonly FolioPayment[]): Record<string, PaymentStatus> {
  return Object.fromEntries(payments.map((payment) => [payment.id, payment.status]));
}

/** Cash refunds of payments that were already received before this shift opened. */
export function getCashierShiftRefunds(
  payments: readonly FolioPayment[],
  openingPaymentStatuses: Readonly<Record<string, PaymentStatus>>,
): CashMovementPreview[] {
  return payments
    .filter((payment) =>
      payment.method === "cash" &&
      (openingPaymentStatuses[payment.id] === "received_preview" || openingPaymentStatuses[payment.id] === "verified_preview") &&
      payment.status === "refunded_preview"
    )
    .map((payment) => ({
      id: "REFUND-" + payment.id,
      amountPiasters: payment.amountPiasters,
      note: payment.reason?.trim() || "Cash refund for a payment received before this shift",
    }));
}

export interface CashierShiftTotals {
  openingFloatPiasters: number; cashReceiptsPiasters: number; cashDropsPiasters: number;
  cashPayoutsPiasters: number; cashRefundsPiasters: number; expectedClosingCashPiasters: number;
  countedClosingCashPiasters: number | null; variancePiasters: number | null;
}

export type CashierShiftCalculationError = "invalid_opening_float" | "invalid_payment_amount" | "invalid_cash_movement" | "calculation_out_of_range" | "cash_shortage" | "invalid_count";

/** Validate every minor-unit input and the resulting drawer balance before a shift can close. */
export function validateCashierShiftTotals(input: {
  openingFloatPiasters: number; payments: readonly FolioPayment[]; cashDrops: readonly CashMovementPreview[];
  cashPayouts?: readonly CashMovementPreview[]; cashRefunds?: readonly CashMovementPreview[]; countedClosingCashPiasters?: number | null;
}): CashierShiftCalculationError | null {
  if (!Number.isSafeInteger(input.openingFloatPiasters) || input.openingFloatPiasters < 0) return "invalid_opening_float";
  if (input.countedClosingCashPiasters != null
    && (!Number.isSafeInteger(input.countedClosingCashPiasters) || input.countedClosingCashPiasters < 0)) return "invalid_count";
  if (input.payments.some((payment) => !Number.isSafeInteger(payment.amountPiasters) || payment.amountPiasters <= 0)) return "invalid_payment_amount";
  const movements = [...input.cashDrops, ...(input.cashPayouts ?? []), ...(input.cashRefunds ?? [])];
  if (movements.some((movement) => !Number.isSafeInteger(movement.amountPiasters) || movement.amountPiasters <= 0)) return "invalid_cash_movement";
  const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
  const receipts = sum(input.payments.filter((payment) => payment.method === "cash"
    && (payment.status === "received_preview" || payment.status === "refunded_preview")).map((payment) => payment.amountPiasters));
  const paymentRefunds = sum(input.payments.filter((payment) => payment.method === "cash" && payment.status === "refunded_preview").map((payment) => payment.amountPiasters));
  const refunds = paymentRefunds + sum((input.cashRefunds ?? []).map((movement) => movement.amountPiasters));
  const drops = sum(input.cashDrops.map((movement) => movement.amountPiasters));
  const payouts = sum((input.cashPayouts ?? []).map((movement) => movement.amountPiasters));
  const grossCash = input.openingFloatPiasters + receipts;
  const totalOutflows = drops + payouts + refunds;
  const expected = grossCash - totalOutflows;
  if (![receipts, paymentRefunds, refunds, drops, payouts, grossCash, totalOutflows, expected].every(Number.isSafeInteger)) return "calculation_out_of_range";
  if (expected < 0) return "cash_shortage";
  return null;
}
/** Excludes payments that already existed when this preview shift was opened. */
export function getCashierShiftPayments(payments: readonly FolioPayment[], openingPaymentIds: readonly string[]): FolioPayment[] {
  const openingIds = new Set(openingPaymentIds);
  return payments.filter((payment) => !openingIds.has(payment.id));
}

/** Cash-only drawer calculation. Card, bank and wallet tender never enters the drawer. */
export function calculateCashierShiftTotals(input: {
  openingFloatPiasters: number; payments: readonly FolioPayment[]; cashDrops: readonly CashMovementPreview[];
  cashPayouts?: readonly CashMovementPreview[]; cashRefunds?: readonly CashMovementPreview[]; countedClosingCashPiasters?: number | null;
}): CashierShiftTotals {
  const cashReceiptsPiasters = input.payments.filter((p) => p.method === "cash" && (p.status === "received_preview" || p.status === "refunded_preview")).reduce((sum, p) => sum + p.amountPiasters, 0);
  const paymentRefundsPiasters = input.payments.filter((p) => p.method === "cash" && p.status === "refunded_preview").reduce((sum, p) => sum + p.amountPiasters, 0);
  const shiftRefundsPiasters = (input.cashRefunds ?? []).reduce((sum, item) => sum + item.amountPiasters, 0);
  const cashRefundsPiasters = paymentRefundsPiasters + shiftRefundsPiasters;
  const cashDropsPiasters = input.cashDrops.reduce((sum, item) => sum + item.amountPiasters, 0);
  const cashPayoutsPiasters = (input.cashPayouts ?? []).reduce((sum, item) => sum + item.amountPiasters, 0);
  const expectedClosingCashPiasters = input.openingFloatPiasters + cashReceiptsPiasters - cashDropsPiasters - cashPayoutsPiasters - cashRefundsPiasters;
  const countedClosingCashPiasters = input.countedClosingCashPiasters ?? null;
  return { openingFloatPiasters: input.openingFloatPiasters, cashReceiptsPiasters, cashDropsPiasters, cashPayoutsPiasters, cashRefundsPiasters, expectedClosingCashPiasters, countedClosingCashPiasters, variancePiasters: countedClosingCashPiasters === null ? null : countedClosingCashPiasters - expectedClosingCashPiasters };
}
export function parseEgpToPiasters(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [pounds, fraction = ""] = normalized.split(".");
  const amount = Number(pounds) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) ? amount : null;
}
export function formatPiastersAsEgp(amountPiasters: number): string {
  return new Intl.NumberFormat("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amountPiasters / 100);
}
export function validateShiftClose(input: { openingFloatPiasters: number | null; countedClosingCashPiasters: number | null }): "shift_not_open" | "invalid_count" | null {
  if (input.openingFloatPiasters === null) return "shift_not_open";
  if (input.countedClosingCashPiasters === null || !Number.isSafeInteger(input.countedClosingCashPiasters) || input.countedClosingCashPiasters < 0) return "invalid_count";
  return null;
}
export function validateCashDrop(input: { amountPiasters: number | null; availableCashPiasters: number }): "invalid_amount" | "exceeds_available" | null {
  if (input.amountPiasters === null || !Number.isSafeInteger(input.amountPiasters) || input.amountPiasters <= 0) return "invalid_amount";
  if (input.amountPiasters > input.availableCashPiasters) return "exceeds_available";
  return null;
}
