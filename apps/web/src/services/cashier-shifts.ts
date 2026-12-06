/** Cashier shift calculations and validations; fixture-backed until the finance API is available. */
export {
  calculateCashierShiftTotals,
  getCashierShiftPayments,
  getCashierShiftPaymentStatuses,
  getCashierShiftRefunds,
  validateCashDrop,
  validateShiftClose,
  validateCashierShiftTotals,
  type CashierShiftCalculationError,
  type CashMovementPreview,
  type CashierShiftTotals,
} from "@/fixtures/cashier-shift-simulation";

export type { PaymentStatus } from "@/fixtures/folio-simulation";
