import type { FolioRecord, FolioReceivableAllocation } from "@/fixtures/folio-simulation";
import type { StayReservation } from "@/fixtures/stay-operations";
import type { Role } from "@/types";
import { canMutateFolioPreview } from "@/config/access";
import { buildGroupReservationDraft, buildGroupBillingPreview } from "@/fixtures/group-reservation";
export type ReceivableAccountType = "corporate" | "travel_agent" | "partner" | "other";
export type ReceivableInvoiceStatus = "open" | "partially_paid" | "paid" | "voided";
export type ReceivablePaymentMethod = "cash" | "bank_transfer" | "card_pos" | "instapay_wallet";
export type ReceivablePaymentStatus = "pending_confirmation" | "confirmed" | "rejected";

export interface ReceivableAccount {
  id: string;
  propertyId: string;
  name: string;
  type: ReceivableAccountType;
  currency: string;
  active: boolean;
  creditLimitMinor?: number | null;
  paymentTermsDays?: number;
  contactName?: string;
  email?: string;
  phone?: string;
}
export interface ReceivableInvoice {
  groupId?: string;
  groupTransferKey?: string;
  voidedAt?: string;
  voidReason?: string;
  id: string;
  propertyId: string;
  accountId: string;
  accountName: string;
  reservationId: string;
  folioId: string;
  guestName: string;
  currency: string;
  amountMinor: number;
  issueDate: string;
  dueDate: string;
  status: ReceivableInvoiceStatus;
  createdBy: string;
  createdAt: string;
}
export interface ReceivablePayment {
  id: string;
  invoiceId: string;
  method: ReceivablePaymentMethod;
  amountMinor: number;
  reference?: string;
  status: ReceivablePaymentStatus;
  createdBy: string;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}
export interface ReceivableCollectionFollowUp {
  id: string;
  propertyId: string;
  accountId: string;
  invoiceId: string;
  contactMethod: "phone" | "email" | "in_person" | "other";
  outcome: "reached" | "no_answer" | "promised" | "disputed" | "other";
  summary: string;
  nextFollowUpDate?: string;
  assignedTo: string;
  actorId: string;
  at: string;
}
export interface ReceivableRefund { id: string; invoiceId: string; paymentId: string; amountMinor: number; reason: string; actorId: string; createdAt: string; }
export interface ReceivableEvent {
  id: string;
  entityType: "account" | "invoice" | "payment" | "follow_up";
  entityId: string;
  action: string;
  actorId: string;
  at: string;
  reason?: string;
}
export interface ReceivablesPreviewState {
  refunds?: ReceivableRefund[];
  propertyId: string;
  accounts: ReceivableAccount[];
  invoices: ReceivableInvoice[];
  payments: ReceivablePayment[];
  followUps: ReceivableCollectionFollowUp[];
  events: ReceivableEvent[];
}
export interface ReceivableFolioSource {
  propertyId: string;
  id: string;
  reservationId: string;
  guestName: string;
  currency: string;
  charges: readonly { amountPiasters: number }[];
  payments: readonly { amountPiasters: number; status: string }[];
  receivableAllocations?: readonly Pick<FolioReceivableAllocation, "invoiceId" | "amountPiasters">[];
}
export type ReceivableResult<T, R extends string> = { ok: true; state: ReceivablesPreviewState; value: T } | { ok: false; reason: R };

const validDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const receivedFolioPayment = (status: string) => status === "received_preview" || status === "verified_preview";

/** Derives the unpaid folio amount without counting pending or refunded receipts as settled. */
export function getReceivableEligibleFolioBalance(folio: ReceivableFolioSource): number {
  const charges = folio.charges.reduce((sum, charge) => sum + charge.amountPiasters, 0);
  const collected = folio.payments.reduce((sum, payment) => sum + (receivedFolioPayment(payment.status) ? payment.amountPiasters : 0), 0);
  return Math.max(0, charges - collected);
}
export function createReceivablesPreview(propertyId: string): ReceivablesPreviewState {
  return { propertyId, accounts: [], invoices: [], payments: [], refunds: [], followUps: [], events: [] };
}
function event(state: ReceivablesPreviewState, input: Omit<ReceivableEvent, "id">): ReceivablesPreviewState {
  return { ...state, events: [...state.events, { ...input, id: "AR-EVT-" + (state.events.length + 1) }] };
}
export function addReceivableAccount(
  state: ReceivablesPreviewState,
  input: Omit<ReceivableAccount, "id" | "propertyId" | "active"> & { id: string; actorId: string; at?: string },
): ReceivableResult<ReceivableAccount, "invalid_account" | "duplicate_account" | "invalid_currency" | "actor_required" | "invalid_account"> {
  const name = input.name.trim();
  if (!name || name.length < 2 || !input.id.trim() || !input.currency.trim()) return { ok: false, reason: "invalid_account" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!/^[A-Z]{3}$/.test(input.currency)) return { ok: false, reason: "invalid_currency" };
  if (state.accounts.some((account) => account.id === input.id || (account.name.toLocaleLowerCase() === name.toLocaleLowerCase() && account.type === input.type))) return { ok: false, reason: "duplicate_account" };
  const creditLimitMinor = input.creditLimitMinor ?? null;
  const paymentTermsDays = input.paymentTermsDays ?? 30;
  if (creditLimitMinor !== null && (!Number.isSafeInteger(creditLimitMinor) || creditLimitMinor < 0)) return { ok: false, reason: "invalid_account" };
  if (!Number.isSafeInteger(paymentTermsDays) || paymentTermsDays < 0 || paymentTermsDays > 3650) return { ok: false, reason: "invalid_account" };
  const account: ReceivableAccount = { ...input, creditLimitMinor, paymentTermsDays, name, propertyId: state.propertyId, active: true };
  const next = { ...state, accounts: [...state.accounts, account] };
  return { ok: true, state: event(next, { entityType: "account", entityId: account.id, action: "Receivable account created — preview only", actorId: input.actorId, at: input.at ?? new Date().toISOString() }), value: account };
}
export function setReceivableAccountActive(
  state: ReceivablesPreviewState,
  input: { accountId: string; active: boolean; actorId: string; reason: string; at?: string },
): ReceivableResult<ReceivableAccount, "account_not_found" | "actor_required" | "reason_required"> {
  const account = state.accounts.find((item) => item.id === input.accountId);
  if (!account) return { ok: false, reason: "account_not_found" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.reason.trim()) return { ok: false, reason: "reason_required" };
  const updated = { ...account, active: input.active };
  const next = { ...state, accounts: state.accounts.map((item) => item.id === account.id ? updated : item) };
  return { ok: true, state: event(next, { entityType: "account", entityId: account.id, action: input.active ? "Receivable account activated" : "Receivable account suspended", actorId: input.actorId, at: input.at ?? new Date().toISOString(), reason: input.reason.trim() }), value: updated };
}
export type CreateReceivableInvoiceInput = {
  id: string; accountId: string; folio: ReceivableFolioSource; amountMinor: number;
  issueDate: string; dueDate: string; actorId: string; at?: string;
};
/** Amount of a folio not already allocated to active receivable invoices in this property ledger. */
export function getReceivableUnbilledFolioBalance(state: ReceivablesPreviewState, folio: ReceivableFolioSource): number {
  if (folio.propertyId !== state.propertyId) return 0;
  const invoiceAllocations = state.invoices
    .filter((invoice) => invoice.propertyId === folio.propertyId && invoice.folioId === folio.id && invoice.status !== "voided")
    .reduce((sum, invoice) => sum + invoice.amountMinor, 0);
  const folioAllocations = (folio.receivableAllocations ?? []).reduce((sum, allocation) => sum + allocation.amountPiasters, 0);
  // Both ledgers record the same transfer; subtract the larger total, never both totals.
  return Math.max(0, getReceivableEligibleFolioBalance(folio) - Math.max(invoiceAllocations, folioAllocations));
}
export function createReceivableInvoice(
  state: ReceivablesPreviewState,
  input: CreateReceivableInvoiceInput,
): ReceivableResult<ReceivableInvoice, "account_not_found" | "account_inactive" | "scope_mismatch" | "currency_mismatch" | "invalid_amount" | "invalid_dates" | "duplicate_invoice" | "exceeds_folio_balance" | "credit_limit_exceeded" | "actor_required"> {
  const account = state.accounts.find((item) => item.id === input.accountId);
  if (!account) return { ok: false, reason: "account_not_found" };
  if (!account.active) return { ok: false, reason: "account_inactive" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (input.folio.propertyId !== state.propertyId || input.folio.propertyId !== account.propertyId) return { ok: false, reason: "scope_mismatch" };
  if (input.folio.currency !== account.currency) return { ok: false, reason: "currency_mismatch" };
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) return { ok: false, reason: "invalid_amount" };
  if (!validDate(input.issueDate) || !validDate(input.dueDate) || input.dueDate < input.issueDate) return { ok: false, reason: "invalid_dates" };
  if (!input.id.trim() || state.invoices.some((invoice) => invoice.id === input.id)) return { ok: false, reason: "duplicate_invoice" };
  const unbilledBalance = getReceivableUnbilledFolioBalance(state, input.folio);
  if (input.amountMinor > unbilledBalance) return { ok: false, reason: "exceeds_folio_balance" };
  const currentExposure = state.invoices
    .filter((invoice) => invoice.accountId === account.id && invoice.propertyId === account.propertyId && invoice.currency === account.currency && invoice.status !== "voided")
    .reduce((sum, invoice) => sum + getReceivableInvoiceBalance(state, invoice.id), 0);
  if (account.creditLimitMinor !== null && account.creditLimitMinor !== undefined && currentExposure + input.amountMinor > account.creditLimitMinor) {
    return { ok: false, reason: "credit_limit_exceeded" };
  }
  const invoice: ReceivableInvoice = {
    id: input.id, propertyId: state.propertyId, accountId: account.id, accountName: account.name,
    reservationId: input.folio.reservationId, folioId: input.folio.id, guestName: input.folio.guestName,
    currency: account.currency, amountMinor: input.amountMinor, issueDate: input.issueDate, dueDate: input.dueDate,
    status: "open", createdBy: input.actorId, createdAt: input.at ?? new Date().toISOString(),
  };
  const next = { ...state, invoices: [...state.invoices, invoice] };
  return { ok: true, state: event(next, { entityType: "invoice", entityId: invoice.id, action: "Corporate folio receivable issued — preview only; source folio balance must be reconciled by the operational posting", actorId: input.actorId, at: invoice.createdAt }), value: invoice };
}
export type FolioReceivableTransferFailure = "account_not_found" | "account_inactive" | "scope_mismatch" | "currency_mismatch" | "invalid_amount" | "invalid_dates" | "duplicate_invoice" | "exceeds_folio_balance" | "credit_limit_exceeded" | "actor_required";

/** Creates the corporate invoice and matching guest-folio allocation in one preview state transition. */
export function transferFolioBalanceToReceivable(
  state: ReceivablesPreviewState,
  input: { id: string; accountId: string; folio: FolioRecord; amountMinor: number; issueDate: string; dueDate: string; actorId: string; at?: string },
): ReceivableResult<{ invoice: ReceivableInvoice; folio: FolioRecord }, FolioReceivableTransferFailure> {
  const source: ReceivableFolioSource = {
    propertyId: input.folio.propertyId, id: input.folio.id, reservationId: input.folio.reservationId,
    guestName: input.folio.guestName, currency: input.folio.currency,
    charges: input.folio.charges, payments: input.folio.payments,
    receivableAllocations: input.folio.receivableAllocations ?? [],
  };
  const invoiceResult = createReceivableInvoice(state, {
    id: input.id, accountId: input.accountId, folio: source, amountMinor: input.amountMinor,
    issueDate: input.issueDate, dueDate: input.dueDate, actorId: input.actorId, ...(input.at ? { at: input.at } : {}),
  });
  if (!invoiceResult.ok) return invoiceResult;
  const at = input.at ?? invoiceResult.value.createdAt;
  const allocation: FolioReceivableAllocation = {
    id: "FOLIO-AR-" + invoiceResult.value.id, invoiceId: invoiceResult.value.id,
    accountId: invoiceResult.value.accountId, accountName: invoiceResult.value.accountName,
    amountPiasters: input.amountMinor, actorId: input.actorId, at,
  };
  const updatedFolio: FolioRecord = {
    ...input.folio,
    receivableAllocations: [...(input.folio.receivableAllocations ?? []), allocation],
    events: [...input.folio.events, { id: "FE-AR-" + invoiceResult.value.id, at,
      action: "Folio balance transferred to corporate receivable — preview only",
      reason: "Invoice " + invoiceResult.value.id + " · " + invoiceResult.value.accountName }],
  };
  const next = event(invoiceResult.state, {
    entityType: "invoice", entityId: invoiceResult.value.id,
    action: "Guest folio and corporate receivable allocated together — preview only",
    actorId: input.actorId, at,
  });
  return { ok: true, state: next, value: { invoice: invoiceResult.value, folio: updatedFolio } };
}

export function getReceivableInvoiceBalance(state: ReceivablesPreviewState, invoiceId: string): number {
  const invoice = state.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status === "voided") return 0;
  const confirmed = state.payments.filter((payment) => payment.invoiceId === invoiceId && payment.status === "confirmed").reduce((sum, payment) => sum + payment.amountMinor, 0);
  const refunded = (state.refunds ?? []).filter((refund) => refund.invoiceId === invoiceId).reduce((sum, refund) => sum + refund.amountMinor, 0);
  return Math.max(0, invoice.amountMinor - confirmed + refunded);
}
export function createReceivablePaymentDraft(
  state: ReceivablesPreviewState,
  input: { id: string; invoiceId: string; method: ReceivablePaymentMethod; amountMinor: number; reference?: string; actorId: string; at?: string },
): ReceivableResult<ReceivablePayment, "invoice_not_found" | "invoice_voided" | "invalid_amount" | "exceeds_balance" | "reference_required" | "duplicate_reference" | "actor_required"> {
  const invoice = state.invoices.find((item) => item.id === input.invoiceId);
  if (!invoice) return { ok: false, reason: "invoice_not_found" };
  if (invoice.status === "voided") return { ok: false, reason: "invoice_voided" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.id.trim() || !Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) return { ok: false, reason: "invalid_amount" };
  const reference = input.reference?.trim();
  if ((input.method === "bank_transfer" || input.method === "instapay_wallet") && !reference) return { ok: false, reason: "reference_required" };
  if (reference && state.payments.some((payment) => payment.reference?.toLocaleLowerCase() === reference.toLocaleLowerCase() && payment.status !== "rejected")) return { ok: false, reason: "duplicate_reference" };
  const reserved = state.payments.filter((payment) => payment.invoiceId === invoice.id && payment.status === "pending_confirmation").reduce((sum, payment) => sum + payment.amountMinor, 0);
  if (input.amountMinor > getReceivableInvoiceBalance(state, invoice.id) - reserved) return { ok: false, reason: "exceeds_balance" };
  const payment: ReceivablePayment = {
    id: input.id, invoiceId: invoice.id, method: input.method, amountMinor: input.amountMinor,
    status: input.method === "cash" || input.method === "card_pos" ? "confirmed" : "pending_confirmation",
    createdBy: input.actorId, createdAt: input.at ?? new Date().toISOString(), ...(reference ? { reference } : {}),
    ...(input.method === "cash" || input.method === "card_pos" ? { reviewedBy: input.actorId, reviewedAt: input.at ?? new Date().toISOString() } : {}),
  };
  let next = { ...state, payments: [...state.payments, payment] };
  if (payment.status === "confirmed") next = { ...next, invoices: next.invoices.map((item) => item.id === invoice.id ? { ...item, status: getReceivableInvoiceBalance({ ...next, payments: [...next.payments] }, invoice.id) === 0 ? "paid" : "partially_paid" } : item) };
  next = event(next, { entityType: "payment", entityId: payment.id, action: payment.status === "confirmed" ? "Cash/POS receipt recorded — preview only" : "Payment submitted for independent confirmation", actorId: input.actorId, at: payment.createdAt });
  return { ok: true, state: next, value: payment };
}
export function reviewReceivablePayment(
  state: ReceivablesPreviewState,
  input: { paymentId: string; actorId: string; decision: "confirm" | "reject"; reason?: string; at?: string },
): ReceivableResult<ReceivablePayment, "payment_not_found" | "not_pending" | "self_review" | "actor_required" | "reason_required" | "exceeds_balance"> {
  const payment = state.payments.find((item) => item.id === input.paymentId);
  if (!payment) return { ok: false, reason: "payment_not_found" };
  if (payment.status !== "pending_confirmation") return { ok: false, reason: "not_pending" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (payment.createdBy === input.actorId) return { ok: false, reason: "self_review" };
  if (input.decision === "reject" && !input.reason?.trim()) return { ok: false, reason: "reason_required" };
  const invoice = state.invoices.find((item) => item.id === payment.invoiceId);
  if (!invoice || invoice.status === "voided") return { ok: false, reason: "not_pending" };
  if (input.decision === "confirm") {
    const otherConfirmed = state.payments.filter((item) => item.invoiceId === invoice.id && item.id !== payment.id && item.status === "confirmed")
      .reduce((sum, item) => sum + item.amountMinor - (state.refunds ?? []).filter((refund) => refund.paymentId === item.id).reduce((refundSum, refund) => refundSum + refund.amountMinor, 0), 0);
    if (otherConfirmed + payment.amountMinor > invoice.amountMinor) return { ok: false, reason: "exceeds_balance" };
  }
  const at = input.at ?? new Date().toISOString();
  const updated: ReceivablePayment = input.decision === "confirm"
    ? { ...payment, status: "confirmed", reviewedBy: input.actorId, reviewedAt: at }
    : { ...payment, status: "rejected", reviewedBy: input.actorId, reviewedAt: at, rejectionReason: input.reason!.trim() };
  let next = { ...state, payments: state.payments.map((item) => item.id === payment.id ? updated : item) };
  if (input.decision === "confirm") {
    const paid = next.payments.filter((item) => item.invoiceId === invoice.id && item.status === "confirmed").reduce((sum, item) => sum + item.amountMinor, 0);
    next = { ...next, invoices: next.invoices.map((item) => item.id === invoice.id ? { ...item, status: paid >= item.amountMinor ? "paid" : "partially_paid" } : item) };
  }
  next = event(next, { entityType: "payment", entityId: payment.id, action: input.decision === "confirm" ? "Receivable payment independently confirmed" : "Receivable payment rejected", actorId: input.actorId, at, ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}) });
  return { ok: true, state: next, value: updated };
}
export function getReceivablesSummary(state: ReceivablesPreviewState, asOfDate: string) {
  const byCurrency: Record<string, { invoiceCount: number; openMinor: number; currentMinor: number; days1To30Minor: number; days31To60Minor: number; days61To90Minor: number; over90Minor: number }> = {};
  if (!validDate(asOfDate)) return { byCurrency };
  for (const invoice of state.invoices) {
    if (invoice.status === "voided") continue;
    const outstanding = getReceivableInvoiceBalance(state, invoice.id);
    if (!outstanding) continue;
    const bucket = byCurrency[invoice.currency] ??= { invoiceCount: 0, openMinor: 0, currentMinor: 0, days1To30Minor: 0, days31To60Minor: 0, days61To90Minor: 0, over90Minor: 0 };
    bucket.invoiceCount += 1;
    bucket.openMinor += outstanding;
    const due = new Date(invoice.dueDate + "T00:00:00.000Z");
    const asOf = new Date(asOfDate + "T00:00:00.000Z");
    const daysOverdue = Math.max(0, Math.floor((asOf.getTime() - due.getTime()) / 86400000));
    if (daysOverdue === 0) bucket.currentMinor += outstanding;
    else if (daysOverdue <= 30) bucket.days1To30Minor += outstanding;
    else if (daysOverdue <= 60) bucket.days31To60Minor += outstanding;
    else if (daysOverdue <= 90) bucket.days61To90Minor += outstanding;
    else bucket.over90Minor += outstanding;
  }
  return { byCurrency };
}

export type ReceivableStatementEntryType = "invoice" | "payment" | "refund" | "pending_payment" | "rejected_payment" | "void";
export interface ReceivableStatementEntry {
  id: string; date: string; type: ReceivableStatementEntryType; description: string;
  debitMinor: number; creditMinor: number; balanceMinor: number;
  reference?: string;
}
export interface ReceivableCustomerStatement {
  account: ReceivableAccount; fromDate: string; toDate: string;
  openingBalanceMinor: number; closingBalanceMinor: number; entries: ReceivableStatementEntry[];
}

/** Builds a date-bounded customer statement; pending/rejected receipts are visible but never change the balance. */
export function getReceivableCustomerStatement(
  state: ReceivablesPreviewState, accountId: string, fromDate: string, toDate: string,
): ReceivableCustomerStatement | null {
  const account = state.accounts.find((item) => item.id === accountId && item.propertyId === state.propertyId);
  if (!account || !validDate(fromDate) || !validDate(toDate) || toDate < fromDate) return null;
  type RawEntry = Omit<ReceivableStatementEntry, "balanceMinor">;
  const rows: RawEntry[] = [];
  const accountInvoices = state.invoices.filter((invoice) => invoice.accountId === account.id && invoice.propertyId === account.propertyId && (invoice.status !== "voided" || Boolean(invoice.voidedAt)));
  const invoiceIds = new Set(accountInvoices.map((invoice) => invoice.id));
  for (const invoice of accountInvoices) rows.push({
    id: "invoice:" + invoice.id, date: invoice.issueDate, type: "invoice",
    description: invoice.id + " · " + invoice.reservationId + " · " + invoice.guestName,
    debitMinor: invoice.amountMinor, creditMinor: 0,
  });
  for (const payment of state.payments) {
    if (!invoiceIds.has(payment.invoiceId)) continue;
    const effectiveDate = payment.status === "confirmed"
      ? (payment.reviewedAt ?? payment.createdAt).slice(0, 10)
      : payment.createdAt.slice(0, 10);
    const type: ReceivableStatementEntryType = payment.status === "confirmed"
      ? "payment" : payment.status === "pending_confirmation" ? "pending_payment" : "rejected_payment";
    const methodLabel = payment.method.replaceAll("_", " ");
    rows.push({
      id: "payment:" + payment.id, date: effectiveDate, type,
      description: payment.id + " · " + methodLabel,
      debitMinor: 0, creditMinor: payment.status === "confirmed" ? payment.amountMinor : 0,
      ...(payment.reference ? { reference: payment.reference } : {}),
    });
  }
  for (const refund of state.refunds ?? []) {
    if (!invoiceIds.has(refund.invoiceId)) continue;
    rows.push({ id: "refund:" + refund.id, date: refund.createdAt.slice(0, 10), type: "refund", description: refund.id + " · refund for " + refund.paymentId, debitMinor: refund.amountMinor, creditMinor: 0, reference: refund.paymentId });
  }
  for (const invoice of accountInvoices) {
    if (invoice.status === "voided" && invoice.voidedAt) rows.push({
      id: "void:" + invoice.id, date: invoice.voidedAt.slice(0, 10), type: "void",
      description: invoice.id + " · void / reversal · " + (invoice.voidReason ?? ""),
      debitMinor: 0, creditMinor: invoice.amountMinor, reference: invoice.id,
    });
  }
  const before = rows.filter((row) => row.date < fromDate);
  const openingBalanceMinor = before.reduce((balance, row) => balance + row.debitMinor - row.creditMinor, 0);
  const ordered = rows.filter((row) => row.date >= fromDate && row.date <= toDate).sort((a, b) =>
    a.date.localeCompare(b.date) || (a.type === "invoice" ? -1 : b.type === "invoice" ? 1 : 0) || a.id.localeCompare(b.id));
  let running = openingBalanceMinor;
  const entries = ordered.map((row) => {
    running += row.debitMinor - row.creditMinor;
    return { ...row, balanceMinor: running };
  });
  return { account, fromDate, toDate, openingBalanceMinor, closingBalanceMinor: running, entries };
}


export function updateReceivableAccountControls(
  state: ReceivablesPreviewState,
  input: { accountId: string; creditLimitMinor: number | null; paymentTermsDays: number; actorId: string; at?: string },
): ReceivableResult<ReceivableAccount, "account_not_found" | "actor_required" | "invalid_account" | "credit_limit_below_exposure"> {
  const account = state.accounts.find((item) => item.id === input.accountId && item.propertyId === state.propertyId);
  if (!account) return { ok: false, reason: "account_not_found" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (input.creditLimitMinor !== null && (!Number.isSafeInteger(input.creditLimitMinor) || input.creditLimitMinor < 0)) return { ok: false, reason: "invalid_account" };
  if (!Number.isSafeInteger(input.paymentTermsDays) || input.paymentTermsDays < 0 || input.paymentTermsDays > 3650) return { ok: false, reason: "invalid_account" };
  const exposure = state.invoices.filter((invoice) => invoice.accountId === account.id && invoice.propertyId === account.propertyId && invoice.currency === account.currency && invoice.status !== "voided")
    .reduce((sum, invoice) => sum + getReceivableInvoiceBalance(state, invoice.id), 0);
  if (input.creditLimitMinor !== null && input.creditLimitMinor < exposure) return { ok: false, reason: "credit_limit_below_exposure" };
  const updated = { ...account, creditLimitMinor: input.creditLimitMinor, paymentTermsDays: input.paymentTermsDays };
  const next = { ...state, accounts: state.accounts.map((item) => item.id === account.id ? updated : item) };
  return { ok: true, state: event(next, { entityType: "account", entityId: account.id, action: "Receivable credit controls updated — preview only", actorId: input.actorId, at: input.at ?? new Date().toISOString() }), value: updated };
}

export function getOverdueReceivables(state: ReceivablesPreviewState, asOfDate: string) {
  if (!validDate(asOfDate)) return [];
  return state.invoices.filter((invoice) => invoice.propertyId === state.propertyId && invoice.status !== "voided" && invoice.dueDate < asOfDate)
    .map((invoice) => ({ invoice, outstandingMinor: getReceivableInvoiceBalance(state, invoice.id), account: state.accounts.find((account) => account.id === invoice.accountId) }))
    .filter((item) => item.outstandingMinor > 0 && item.account)
    .sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));
}

export function recordReceivableCollectionFollowUp(
  state: ReceivablesPreviewState,
  input: { id: string; invoiceId: string; contactMethod: ReceivableCollectionFollowUp["contactMethod"]; outcome: ReceivableCollectionFollowUp["outcome"]; summary: string; nextFollowUpDate?: string; assignedTo: string; actorId: string; at?: string },
): ReceivableResult<ReceivableCollectionFollowUp, "invoice_not_found" | "invoice_not_overdue" | "invalid_follow_up" | "actor_required" | "duplicate_follow_up"> {
  const invoice = state.invoices.find((item) => item.id === input.invoiceId && item.propertyId === state.propertyId);
  if (!invoice) return { ok: false, reason: "invoice_not_found" };
  const date = (input.at ?? new Date().toISOString()).slice(0, 10);
  if (invoice.status === "voided" || getReceivableInvoiceBalance(state, invoice.id) <= 0 || invoice.dueDate >= date) return { ok: false, reason: "invoice_not_overdue" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.id.trim() || state.followUps.some((item) => item.id === input.id) || !input.summary.trim() || !input.assignedTo.trim() ||
      (input.nextFollowUpDate !== undefined && (!validDate(input.nextFollowUpDate) || input.nextFollowUpDate < date))) return { ok: false, reason: "invalid_follow_up" };
  if (state.followUps.some((item) => item.invoiceId === invoice.id && item.at === (input.at ?? item.at) && item.summary.trim().toLocaleLowerCase() === input.summary.trim().toLocaleLowerCase())) return { ok: false, reason: "duplicate_follow_up" };
  const followUp: ReceivableCollectionFollowUp = {
    id: input.id, propertyId: state.propertyId, accountId: invoice.accountId, invoiceId: invoice.id,
    contactMethod: input.contactMethod, outcome: input.outcome, summary: input.summary.trim(),
    ...(input.nextFollowUpDate ? { nextFollowUpDate: input.nextFollowUpDate } : {}),
    assignedTo: input.assignedTo.trim(), actorId: input.actorId, at: input.at ?? new Date().toISOString(),
  };
  const next = { ...state, followUps: [...state.followUps, followUp] };
  return { ok: true, state: event(next, { entityType: "follow_up", entityId: followUp.id, action: "Collection follow-up recorded — manual preview only", actorId: input.actorId, at: followUp.at, reason: followUp.summary }), value: followUp };
}

export interface GroupReceivableFolioInput { roomIndex: number; folio: FolioRecord; }
export interface GroupReceivableTransferInput {
  groupId: string; confirmed: boolean; idempotencyKey: string;
  draft: import("@/fixtures/group-reservation").GroupReservationDraft;
  folios: GroupReceivableFolioInput[];
  accountIdByPayerId: Readonly<Record<string, string>>;
  issueDate: string; actorId: string; at?: string;
}
export type GroupReceivableTransferFailure =
  | "group_not_confirmed" | "invalid_group" | "invalid_idempotency_key"
  | "folio_count_mismatch" | "invalid_room_index" | "duplicate_folio"
  | "folio_mismatch" | "payer_account_missing" | "idempotency_conflict" | FolioReceivableTransferFailure;

/** Atomic all-room preview handoff. Each invoice remains attached to exactly one folio. */
export function transferConfirmedGroupFoliosToReceivables(
  state: ReceivablesPreviewState,
  input: GroupReceivableTransferInput,
): ReceivableResult<{ groupId: string; invoices: ReceivableInvoice[]; folios: FolioRecord[]; replayed: boolean }, GroupReceivableTransferFailure> {
  if (!input.confirmed) return { ok: false, reason: "group_not_confirmed" };
  if (!input.actorId.trim() || !input.groupId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.idempotencyKey.trim() || input.idempotencyKey.length > 160) return { ok: false, reason: "invalid_idempotency_key" };
  const marker = "group-transfer:" + input.groupId + ":" + input.idempotencyKey;
  const prior = state.events.find((item) => item.action === "Confirmed group folios transferred to receivables — preview only" && item.reason === marker);
  if (prior) {
    const invoices = state.invoices.filter((invoice) => invoice.groupId === input.groupId && invoice.groupTransferKey === input.idempotencyKey);
    const expected = [...input.folios].sort((a, b) => a.roomIndex - b.roomIndex);
    const matches = invoices.length === expected.length && expected.every((item) => {
      const room = input.draft.rooms[item.roomIndex];
      const invoice = invoices.find((candidate) => candidate.folioId === item.folio.id);
      return Boolean(room && invoice && invoice.accountId === input.accountIdByPayerId[room.payerId]
        && invoice.propertyId === item.folio.propertyId && invoice.currency === item.folio.currency);
    });
    if (!matches) return { ok: false, reason: "idempotency_conflict" };
    return { ok: true, state, value: {
      groupId: input.groupId, invoices, folios: expected.map(({ folio }) => folio), replayed: true,
    } };
  }
  if (state.invoices.some((invoice) => invoice.groupId === input.groupId)) return { ok: false, reason: "idempotency_conflict" };
  const validated = buildGroupReservationDraft(input.draft);
  const billing = buildGroupBillingPreview(input.draft);
  if (!validated.ok || !billing.ok || input.draft.propertyId !== state.propertyId) return { ok: false, reason: "invalid_group" };
  if (input.folios.length !== validated.roomCount) return { ok: false, reason: "folio_count_mismatch" };
  const indexes = new Set<number>();
  const folioIds = new Set<string>();
  for (const item of input.folios) {
    if (!Number.isSafeInteger(item.roomIndex) || item.roomIndex < 0 || item.roomIndex >= validated.roomCount || indexes.has(item.roomIndex)) return { ok: false, reason: "invalid_room_index" };
    indexes.add(item.roomIndex);
    if (!item.folio.id.trim() || folioIds.has(item.folio.id)) return { ok: false, reason: "duplicate_folio" };
    folioIds.add(item.folio.id);
    const room = validated.draft.rooms[item.roomIndex];
    if (!room || item.folio.propertyId !== input.draft.propertyId || item.folio.currency !== (room.rateSnapshot?.currency ?? room.currency) || !item.folio.reservationId.trim()) return { ok: false, reason: "folio_mismatch" };
    if (!input.accountIdByPayerId[room.payerId]?.trim()) return { ok: false, reason: "payer_account_missing" };
  }
  if (!validDate(input.issueDate)) return { ok: false, reason: "invalid_dates" };
  return transferGroupFolioBatch(state, {
    groupId: input.groupId, idempotencyKey: input.idempotencyKey, issueDate: input.issueDate,
    actorId: input.actorId, ...(input.at ? { at: input.at } : {}),
    folios: input.folios.map((item) => ({ ...item, accountId: input.accountIdByPayerId[validated.draft.rooms[item.roomIndex]!.payerId]! })),
  });
}

type GroupTransferValue = { groupId: string; invoices: ReceivableInvoice[]; folios: FolioRecord[]; replayed: boolean };
function transferGroupFolioBatch(state: ReceivablesPreviewState, input: {
  groupId: string; idempotencyKey: string; issueDate: string; actorId: string; at?: string;
  folios: Array<GroupReceivableFolioInput & { accountId: string }>;
}): ReceivableResult<GroupTransferValue, GroupReceivableTransferFailure> {
  const marker = "group-transfer:" + input.groupId + ":" + input.idempotencyKey;
  let working = state;
  const transferred: Array<{ invoice: ReceivableInvoice; folio: FolioRecord }> = [];
  for (const item of [...input.folios].sort((a, b) => a.roomIndex - b.roomIndex)) {
    const source: ReceivableFolioSource = {
      propertyId: item.folio.propertyId, id: item.folio.id, reservationId: item.folio.reservationId,
      guestName: item.folio.guestName, currency: item.folio.currency, charges: item.folio.charges,
      payments: item.folio.payments, receivableAllocations: item.folio.receivableAllocations ?? [],
    };
    const amountMinor = getReceivableUnbilledFolioBalance(working, source);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return { ok: false, reason: "invalid_amount" };
    const accountId = item.accountId;
    const account = working.accounts.find((candidate) => candidate.id === accountId);
    if (!account) return { ok: false, reason: "account_not_found" };
    const invoiceId = ("AR-GRP-" + input.groupId + "-" + item.folio.id).replace(/[^a-zA-Z0-9-]/g, "-").slice(0, 120);
    const result = transferFolioBalanceToReceivable(working, {
      id: invoiceId, accountId, folio: item.folio, amountMinor, issueDate: input.issueDate,
      dueDate: addDays(input.issueDate, account.paymentTermsDays ?? 30),
      actorId: input.actorId, ...(input.at ? { at: input.at } : {}),
    });
    if (!result.ok) return result;
    const invoice = { ...result.value.invoice, groupId: input.groupId, groupTransferKey: input.idempotencyKey };
    working = { ...result.state, invoices: result.state.invoices.map((entry) => entry.id === invoice.id ? invoice : entry) };
    transferred.push({ invoice, folio: result.value.folio });
  }
  const completed = event(working, {
    entityType: "invoice", entityId: input.groupId,
    action: "Confirmed group folios transferred to receivables — preview only",
    actorId: input.actorId, at: input.at ?? new Date().toISOString(), reason: marker,
  });
  return { ok: true, state: completed, value: {
    groupId: input.groupId, invoices: transferred.map((item) => item.invoice),
    folios: transferred.map((item) => item.folio), replayed: false,
  } };
}
export type LinkedGroupTransferFailure = GroupReceivableTransferFailure | "forbidden" | "already_transferred" | "invalid_membership" | "pending_folio_payment" | "existing_folio_invoice";

/** Resolve the authoritative local reservation-to-folio linkage before planning a batch.
 * Rates are deliberately not used as posted charges. Both resulting ledgers are staged
 * in memory, with no mutation of the inputs and no real payment or financial posting.
 */
export function transferLinkedGroupFoliosToReceivables(state: ReceivablesPreviewState, input: {
  groupId: string; propertyId: string; currency: string; role: Role; actorId: string;
  reservations: readonly StayReservation[]; folios: readonly FolioRecord[];
  accountIdByPayerId: Readonly<Record<string, string>>; issueDate: string; at?: string;
}): ReceivableResult<GroupTransferValue, LinkedGroupTransferFailure> {
  if (!canMutateFolioPreview(input.role)) return { ok: false, reason: "forbidden" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.propertyId || state.propertyId !== input.propertyId || !/^[A-Z]{3}$/.test(input.currency)) return { ok: false, reason: "scope_mismatch" };
  if (!/^[A-Za-z0-9-]{1,100}$/.test(input.groupId)) return { ok: false, reason: "invalid_membership" };
  if (state.invoices.some((invoice) => invoice.groupId === input.groupId && invoice.propertyId === input.propertyId)) return { ok: false, reason: "already_transferred" };
  if (!validDate(input.issueDate)) return { ok: false, reason: "invalid_dates" };
  const members = input.reservations.filter((item) => item.groupPreview?.id === input.groupId && item.groupPreview.propertyId === input.propertyId);
  const count = members[0]?.groupPreview?.roomCount;
  if (!count || !Number.isSafeInteger(count) || count !== members.length) return { ok: false, reason: "invalid_membership" };
  const indexes = new Set<number>(), reservationIds = new Set<string>(), folioIds = new Set<string>();
  const rows: Array<GroupReceivableFolioInput & { accountId: string }> = [];
  for (const member of members) {
    const group = member.groupPreview!;
    if (group.roomCount !== count || group.name !== members[0]!.groupPreview!.name || !group.payerId.trim() || !Number.isSafeInteger(group.roomIndex)
      || group.roomIndex < 0 || group.roomIndex >= count || indexes.has(group.roomIndex) || reservationIds.has(member.id)) return { ok: false, reason: "invalid_membership" };
    if (!["confirmed", "checkedIn", "checkedOut", "cancelled"].includes(member.status)) return { ok: false, reason: "group_not_confirmed" };
    indexes.add(group.roomIndex); reservationIds.add(member.id);
    const linked = input.folios.filter((folio) => folio.propertyId === input.propertyId && folio.reservationId === member.id);
    const folio = linked.length === 1 ? linked[0] : undefined;
    if (!folio || folio.id !== member.folioId || folio.currency !== input.currency || folioIds.has(folio.id)) return { ok: false, reason: "folio_mismatch" };
    folioIds.add(folio.id);
    // A cancelled room can be omitted only when its financial state needs no further review.
    if (member.status === "cancelled") {
      if (folio.charges.length || folio.payments.length || (folio.receivableAllocations ?? []).length || state.invoices.some((invoice) => invoice.propertyId === input.propertyId && invoice.folioId === folio.id)) return { ok: false, reason: "group_not_confirmed" };
      continue;
    }
    if (folio.payments.some((payment) => payment.status === "pending_verification")) return { ok: false, reason: "pending_folio_payment" };
    if ((folio.receivableAllocations ?? []).length || state.invoices.some((invoice) => invoice.propertyId === input.propertyId && invoice.folioId === folio.id && invoice.status !== "voided")) return { ok: false, reason: "existing_folio_invoice" };
    const accountId = input.accountIdByPayerId[group.payerId];
    if (!accountId?.trim()) return { ok: false, reason: "payer_account_missing" };
    // A previously approved, active mapping cannot be silently replaced at handoff.
    const saved = state.accounts.find((account) => account.id === group.receivableAccountId && account.active && account.propertyId === input.propertyId && account.currency === input.currency);
    if (saved && saved.id !== accountId) return { ok: false, reason: "idempotency_conflict" };
    const account = state.accounts.find((candidate) => candidate.id === accountId && candidate.propertyId === input.propertyId && candidate.currency === input.currency && candidate.active);
    if (!account) return { ok: false, reason: "account_not_found" };
    if (!Number.isSafeInteger(getReceivableUnbilledFolioBalance(state, folio)) || getReceivableUnbilledFolioBalance(state, folio) <= 0) return { ok: false, reason: "invalid_amount" };
    rows.push({ roomIndex: group.roomIndex, folio, accountId });
  }
  if (!rows.length) return { ok: false, reason: "group_not_confirmed" };
  return transferGroupFolioBatch(state, { groupId: input.groupId, idempotencyKey: "linked-local-v1", issueDate: input.issueDate, actorId: input.actorId, ...(input.at ? { at: input.at } : {}), folios: rows });
}

function addDays(date: string, days: number): string {
  const value = new Date(date + "T00:00:00.000Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function recordReceivableRefund(
  state: ReceivablesPreviewState,
  input: { id: string; paymentId: string; amountMinor: number; reason: string; actorId: string; at?: string },
): ReceivableResult<ReceivableRefund, "payment_not_found" | "payment_not_confirmed" | "invalid_refund" | "refund_exceeds_payment" | "actor_required"> {
  const payment = state.payments.find((item) => item.id === input.paymentId);
  if (!payment) return { ok: false, reason: "payment_not_found" };
  if (payment.status !== "confirmed") return { ok: false, reason: "payment_not_confirmed" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.id.trim() || !input.reason.trim() || !Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0
    || (state.refunds ?? []).some((refund) => refund.id === input.id)) return { ok: false, reason: "invalid_refund" };
  const alreadyRefunded = (state.refunds ?? []).filter((refund) => refund.paymentId === payment.id).reduce((sum, refund) => sum + refund.amountMinor, 0);
  if (alreadyRefunded + input.amountMinor > payment.amountMinor) return { ok: false, reason: "refund_exceeds_payment" };
  const invoice = state.invoices.find((item) => item.id === payment.invoiceId);
  if (!invoice || invoice.status === "voided") return { ok: false, reason: "payment_not_confirmed" };
  const refund: ReceivableRefund = { id: input.id, invoiceId: invoice.id, paymentId: payment.id, amountMinor: input.amountMinor, reason: input.reason.trim(), actorId: input.actorId, createdAt: input.at ?? new Date().toISOString() };
  let next: ReceivablesPreviewState = { ...state, refunds: [...(state.refunds ?? []), refund] };
  const outstanding = getReceivableInvoiceBalance(next, invoice.id);
  next = { ...next, invoices: next.invoices.map((item) => item.id === invoice.id ? { ...item, status: outstanding === 0 ? "paid" : outstanding >= item.amountMinor ? "open" : "partially_paid" } : item) };
  next = event(next, { entityType: "payment", entityId: payment.id, action: "Receivable refund recorded — preview only; no payment-provider refund executed", actorId: input.actorId, at: refund.createdAt, reason: refund.reason });
  return { ok: true, state: next, value: refund };
}

export function cancelGroupReceivableInvoices(
  state: ReceivablesPreviewState,
  input: { groupId: string; actorId: string; reason: string; at?: string },
): ReceivableResult<ReceivableInvoice[], "group_invoice_not_found" | "actor_required" | "reason_required" | "pending_payment_exists" | "refund_required"> {
  const invoices = state.invoices.filter((invoice) => invoice.groupId === input.groupId && invoice.propertyId === state.propertyId);
  if (invoices.length === 0) return { ok: false, reason: "group_invoice_not_found" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.reason.trim()) return { ok: false, reason: "reason_required" };
  for (const invoice of invoices) {
    if (invoice.status === "voided") continue;
    const payments = state.payments.filter((payment) => payment.invoiceId === invoice.id);
    if (payments.some((payment) => payment.status === "pending_confirmation")) return { ok: false, reason: "pending_payment_exists" };
    for (const payment of payments.filter((item) => item.status === "confirmed")) {
      const refunded = (state.refunds ?? []).filter((refund) => refund.paymentId === payment.id).reduce((sum, refund) => sum + refund.amountMinor, 0);
      if (refunded !== payment.amountMinor) return { ok: false, reason: "refund_required" };
    }
  }
  const at = input.at ?? new Date().toISOString();
  const voided = invoices.map((invoice) => ({ ...invoice, status: "voided" as const }));
  let next = { ...state, invoices: state.invoices.map((invoice) => voided.find((item) => item.id === invoice.id) ?? invoice) };
  next = event(next, { entityType: "invoice", entityId: input.groupId, action: "Group receivable invoices canceled — preview only", actorId: input.actorId, at, reason: input.reason.trim() });
  return { ok: true, state: next, value: voided };
}

export type LinkedGroupVoidFailure = "forbidden" | "actor_required" | "reason_required" | "invalid_selection" | "not_cancelled" | "folio_mismatch" | "pending_payment_exists" | "refund_required" | "invalid_dates";
/** Explicit finance-only preview reversal; preserves invoices, payments, charges and audit history. */
export function voidCancelledGroupInvoices(state: ReceivablesPreviewState, input: {
  propertyId: string; groupId: string; role: Role; actorId: string; reason: string; at: string;
  invoiceIds: readonly string[]; reservations: readonly StayReservation[]; folios: readonly FolioRecord[];
}): ReceivableResult<{ invoices: ReceivableInvoice[]; folios: FolioRecord[] }, LinkedGroupVoidFailure> {
  if (!canMutateFolioPreview(input.role)) return { ok: false, reason: "forbidden" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.reason.trim()) return { ok: false, reason: "reason_required" };
  if (!validDate(input.at.slice(0, 10))) return { ok: false, reason: "invalid_dates" };
  const ids = new Set(input.invoiceIds);
  if (!input.groupId.trim() || !input.propertyId.trim() || state.propertyId !== input.propertyId || !ids.size || ids.size !== input.invoiceIds.length) return { ok: false, reason: "invalid_selection" };
  const invoices = state.invoices.filter((invoice) => ids.has(invoice.id) && invoice.groupId === input.groupId && invoice.propertyId === input.propertyId && invoice.status !== "voided");
  if (invoices.length !== ids.size || new Set(invoices.map((invoice) => invoice.id)).size !== ids.size || new Set(invoices.map((invoice) => invoice.folioId)).size !== ids.size) return { ok: false, reason: "invalid_selection" };
  const folios: FolioRecord[] = [];
  for (const invoice of invoices) {
    if (input.at.slice(0, 10) < invoice.issueDate) return { ok: false, reason: "invalid_dates" };
    const members = input.reservations.filter((member) => member.id === invoice.reservationId && member.groupPreview?.id === input.groupId && member.groupPreview.propertyId === input.propertyId);
    if (members.length !== 1 || members[0]!.status !== "cancelled") return { ok: false, reason: "not_cancelled" };
    const linked = input.folios.filter((folio) => folio.id === invoice.folioId && folio.propertyId === input.propertyId && folio.reservationId === invoice.reservationId && folio.currency === invoice.currency);
    if (linked.length !== 1 || members[0]!.folioId !== invoice.folioId) return { ok: false, reason: "folio_mismatch" };
    const folio = linked[0]!;
    const allocations = (folio.receivableAllocations ?? []).filter((allocation) => allocation.invoiceId === invoice.id);
    if (allocations.length !== 1 || allocations[0]!.amountPiasters !== invoice.amountMinor || allocations[0]!.accountId !== invoice.accountId) return { ok: false, reason: "folio_mismatch" };
    const payments = state.payments.filter((payment) => payment.invoiceId === invoice.id);
    if (payments.some((payment) => payment.status === "pending_confirmation")) return { ok: false, reason: "pending_payment_exists" };
    if (payments.some((payment) => payment.status === "confirmed" && (state.refunds ?? []).filter((refund) => refund.paymentId === payment.id && refund.invoiceId === invoice.id).reduce((sum, refund) => sum + refund.amountMinor, 0) !== payment.amountMinor)) return { ok: false, reason: "refund_required" };
    const eventId = "FE-VOID-" + invoice.id;
    if (folio.events.some((entry) => entry.id === eventId)) return { ok: false, reason: "folio_mismatch" };
    folios.push({ ...folio, receivableAllocations: (folio.receivableAllocations ?? []).filter((allocation) => allocation.invoiceId !== invoice.id), events: [...folio.events, { id: eventId, at: input.at, action: "Corporate receivable allocation reversed — local preview", reason: invoice.id + " · " + input.reason.trim() }] });
  }
  const voided = invoices.map((invoice) => ({ ...invoice, status: "voided" as const, voidedAt: input.at, voidReason: input.reason.trim() }));
  let next = { ...state, invoices: state.invoices.map((invoice) => voided.find((item) => item.id === invoice.id) ?? invoice) };
  for (const invoice of voided) next = event(next, { entityType: "invoice", entityId: invoice.id, action: "Cancelled group room invoice reversed — preview only", actorId: input.actorId, at: input.at, reason: input.reason.trim() });
  return { ok: true, state: next, value: { invoices: voided, folios } };
}
