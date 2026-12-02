import type { FolioPayment } from "@/fixtures/folio-simulation";
export interface CashMovementPreview { id: string; amountPiasters: number; note: string; }
export interface CashierShiftTotals {
  openingFloatPiasters: number; cashReceiptsPiasters: number; cashDropsPiasters: number;
  cashPayoutsPiasters: number; cashRefundsPiasters: number; expectedClosingCashPiasters: number;
  countedClosingCashPiasters: number | null; variancePiasters: number | null;
}
/** Excludes payments that already existed when this preview shift was opened. */
export function getCashierShiftPayments(payments: readonly FolioPayment[], openingPaymentIds: readonly string[]): FolioPayment[] {
  const openingIds = new Set(openingPaymentIds);
  return payments.filter((payment) => !openingIds.has(payment.id));
}

/** Cash-only drawer calculation. Card, bank and wallet tender never enters the drawer. */
export function calculateCashierShiftTotals(input: {
  openingFloatPiasters: number; payments: readonly FolioPayment[]; cashDrops: readonly CashMovementPreview[];
  cashPayouts?: readonly CashMovementPreview[]; countedClosingCashPiasters?: number | null;
}): CashierShiftTotals {
  const cashReceiptsPiasters = input.payments.filter((p) => p.method === "cash" && (p.status === "received_preview" || p.status === "refunded_preview")).reduce((sum, p) => sum + p.amountPiasters, 0);
  const cashRefundsPiasters = input.payments.filter((p) => p.method === "cash" && p.status === "refunded_preview").reduce((sum, p) => sum + p.amountPiasters, 0);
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
