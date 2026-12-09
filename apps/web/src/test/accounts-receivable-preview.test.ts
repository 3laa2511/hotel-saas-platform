import { describe, expect, it } from "vitest";
import {
  addReceivableAccount, createReceivablesPreview, createReceivableInvoice,
  createReceivablePaymentDraft, getReceivableEligibleFolioBalance,
  getReceivableInvoiceBalance, getReceivablesSummary, getReceivableCustomerStatement, getOverdueReceivables,
  updateReceivableAccountControls, recordReceivableCollectionFollowUp, reviewReceivablePayment, getReceivableUnbilledFolioBalance, transferFolioBalanceToReceivable,
} from "@/services/accounts-receivable-preview";
import type { ReceivableFolioSource } from "@/services/accounts-receivable-preview";
import { getFolioTotals } from "@/services/folios";
import type { FolioRecord } from "@/fixtures/folio-simulation";

const folio: ReceivableFolioSource = {
  propertyId: "PROPERTY-1", id: "FOLIO-1", reservationId: "RES-1", guestName: "Guest A", currency: "SAR",
  charges: [{ amountPiasters: 100000 }, { amountPiasters: 10000 }],
  payments: [{ amountPiasters: 20000, status: "received_preview" }, { amountPiasters: 10000, status: "pending_verification" }],
};
function setup() {
  const initial = createReceivablesPreview("PROPERTY-1");
  const added = addReceivableAccount(initial, { id: "AR-CORP-1", name: "Nile Corporate Travel", type: "corporate", currency: "SAR", actorId: "FINANCE-1" });
  if (!added.ok) throw new Error("Account fixture could not be created");
  return { state: added.state, account: added.value };
}
function invoiceFixture() {
  const { state, account } = setup();
  const result = createReceivableInvoice(state, {
    id: "AR-INV-1", accountId: account.id, folio, amountMinor: 90000,
    issueDate: "2026-12-01", dueDate: "2026-12-15", actorId: "FINANCE-1", at: "2026-12-01T10:00:00.000Z",
  });
  if (!result.ok) throw new Error("Invoice fixture could not be created");
  return { state: result.state, invoice: result.value };
}

describe("accounts receivable preview", () => {
  it("derives eligible folio balance from confirmed receipts only", () => {
    expect(getReceivableEligibleFolioBalance(folio)).toBe(90000);
  });
  it("creates property-scoped corporate accounts and rejects duplicate names", () => {
    const { state, account } = setup();
    expect(account).toMatchObject({ propertyId: "PROPERTY-1", active: true, currency: "SAR" });
    expect(state.events[0]).toMatchObject({ entityType: "account", entityId: account.id, actorId: "FINANCE-1" });
    expect(addReceivableAccount(state, { id: "AR-2", name: "nile corporate travel", type: "corporate", currency: "SAR", actorId: "FINANCE-1" })).toMatchObject({ ok: false, reason: "duplicate_account" });
    expect(addReceivableAccount(state, { id: "AR-3", name: "Other", type: "other", currency: "sar", actorId: "FINANCE-1" })).toMatchObject({ ok: false, reason: "invalid_currency" });
  });
  it("rejects a cross-property folio and currency mismatch", () => {
    const { state, account } = setup();
    expect(createReceivableInvoice(state, { id: "INV-X", accountId: account.id, folio: { ...folio, propertyId: "PROPERTY-2" }, amountMinor: 1000, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" })).toMatchObject({ ok: false, reason: "scope_mismatch" });
    expect(createReceivableInvoice(state, { id: "INV-X", accountId: account.id, folio: { ...folio, currency: "EGP" }, amountMinor: 1000, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" })).toMatchObject({ ok: false, reason: "currency_mismatch" });
  });
  it("rejects invalid amounts, dates, inactive accounts and amounts above the folio's eligible balance", () => {
    const { state, account } = setup();
    const base = { id: "INV-X", accountId: account.id, folio, amountMinor: 1000, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" };
    expect(createReceivableInvoice(state, { ...base, amountMinor: 0 })).toMatchObject({ ok: false, reason: "invalid_amount" });
    expect(createReceivableInvoice(state, { ...base, dueDate: "2026-11-30" })).toMatchObject({ ok: false, reason: "invalid_dates" });
    expect(createReceivableInvoice(state, { ...base, amountMinor: 90001 })).toMatchObject({ ok: false, reason: "exceeds_folio_balance" });
  });
  it("prevents invoicing more than the same folio's unpaid value across invoices", () => {
    const { state, account } = setup();
    const first = createReceivableInvoice(state, { id: "INV-1", accountId: account.id, folio, amountMinor: 50000, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" });
    if (!first.ok) throw new Error("First invoice failed");
    expect(getReceivableUnbilledFolioBalance(first.state, folio)).toBe(40000);
    const second = createReceivableInvoice(first.state, { id: "INV-2", accountId: account.id, folio, amountMinor: 40000, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" });
    expect(second.ok).toBe(true);
    if (second.ok) expect(getReceivableUnbilledFolioBalance(second.state, folio)).toBe(0);
    expect(createReceivableInvoice(first.state, { id: "INV-3", accountId: account.id, folio, amountMinor: 40001, issueDate: "2026-12-01", dueDate: "2026-12-02", actorId: "FIN" })).toMatchObject({ ok: false, reason: "exceeds_folio_balance" });
  });
  it("records cash receipt as confirmed and derives partial invoice balance", () => {
    const { state, invoice } = invoiceFixture();
    const payment = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "cash", amountMinor: 25000, actorId: "CASHIER" });
    if (!payment.ok) throw new Error("Cash receipt failed");
    expect(payment.value.status).toBe("confirmed");
    expect(getReceivableInvoiceBalance(payment.state, invoice.id)).toBe(65000);
    expect(payment.state.invoices[0]?.status).toBe("partially_paid");
  });
  it("reserves pending transfer drafts and blocks over-allocation", () => {
    const { state, invoice } = invoiceFixture();
    const first = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 60000, reference: "BANK-1", actorId: "CASHIER" });
    if (!first.ok) throw new Error("First transfer failed");
    expect(createReceivablePaymentDraft(first.state, { id: "PAY-2", invoiceId: invoice.id, method: "instapay_wallet", amountMinor: 30001, reference: "WALLET-2", actorId: "CASHIER" })).toMatchObject({ ok: false, reason: "exceeds_balance" });
  });
  it("requires a reference for transfers and rejects duplicate references", () => {
    const { state, invoice } = invoiceFixture();
    expect(createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 1000, actorId: "CASHIER" })).toMatchObject({ ok: false, reason: "reference_required" });
    const first = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 1000, reference: "REF-1", actorId: "CASHIER" });
    if (!first.ok) throw new Error("Transfer failed");
    expect(createReceivablePaymentDraft(first.state, { id: "PAY-2", invoiceId: invoice.id, method: "instapay_wallet", amountMinor: 1000, reference: "ref-1", actorId: "CASHIER" })).toMatchObject({ ok: false, reason: "duplicate_reference" });
  });
  it("requires an independent reviewer and rejection reason", () => {
    const { state, invoice } = invoiceFixture();
    const draft = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 40000, reference: "BANK-1", actorId: "CREATOR" });
    if (!draft.ok) throw new Error("Draft failed");
    expect(reviewReceivablePayment(draft.state, { paymentId: "PAY-1", actorId: "CREATOR", decision: "confirm" })).toMatchObject({ ok: false, reason: "self_review" });
    expect(reviewReceivablePayment(draft.state, { paymentId: "PAY-1", actorId: "REVIEWER", decision: "reject" })).toMatchObject({ ok: false, reason: "reason_required" });
  });
  it("confirms a partial collection and retains an immutable review trail", () => {
    const { state, invoice } = invoiceFixture();
    const draft = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 40000, reference: "BANK-1", actorId: "CREATOR" });
    if (!draft.ok) throw new Error("Draft failed");
    const reviewed = reviewReceivablePayment(draft.state, { paymentId: "PAY-1", actorId: "REVIEWER", decision: "confirm", at: "2026-12-02T12:00:00.000Z" });
    if (!reviewed.ok) throw new Error("Review failed");
    expect(reviewed.value).toMatchObject({ status: "confirmed", createdBy: "CREATOR", reviewedBy: "REVIEWER", reviewedAt: "2026-12-02T12:00:00.000Z" });
    expect(getReceivableInvoiceBalance(reviewed.state, invoice.id)).toBe(50000);
  });
  it("rejects a transfer with a reason and releases its reserved balance", () => {
    const { state, invoice } = invoiceFixture();
    const draft = createReceivablePaymentDraft(state, { id: "PAY-1", invoiceId: invoice.id, method: "bank_transfer", amountMinor: 40000, reference: "BANK-1", actorId: "CREATOR" });
    if (!draft.ok) throw new Error("Draft failed");
    const rejected = reviewReceivablePayment(draft.state, { paymentId: "PAY-1", actorId: "REVIEWER", decision: "reject", reason: "Unmatched bank statement" });
    if (!rejected.ok) throw new Error("Rejection failed");
    expect(rejected.value.status).toBe("rejected");
    expect(createReceivablePaymentDraft(rejected.state, { id: "PAY-2", invoiceId: invoice.id, method: "cash", amountMinor: 90000, actorId: "CASHIER" }).ok).toBe(true);
  });
  it("calculates currency-separated aging buckets without mixing balances", () => {
    const { state, account } = setup();
    const first = createReceivableInvoice(state, { id: "INV-SAR", accountId: account.id, folio, amountMinor: 50000, issueDate: "2026-11-01", dueDate: "2026-11-01", actorId: "FIN" });
    if (!first.ok) throw new Error("SAR invoice failed");
    const egpAccount = addReceivableAccount(first.state, { id: "AR-EGP", name: "EGP Client", type: "partner", currency: "EGP", actorId: "FINANCE-1" });
    if (!egpAccount.ok) throw new Error("EGP account failed");
    const egpFolio = { ...folio, id: "FOLIO-EGP", currency: "EGP" };
    const second = createReceivableInvoice(egpAccount.state, { id: "INV-EGP", accountId: egpAccount.value.id, folio: egpFolio, amountMinor: 30000, issueDate: "2026-12-01", dueDate: "2026-12-20", actorId: "FIN" });
    if (!second.ok) throw new Error("EGP invoice failed");
    const summary = getReceivablesSummary(second.state, "2026-12-08");
    expect(summary.byCurrency["SAR"]).toMatchObject({ openMinor: 50000, days31To60Minor: 50000 });
    expect(summary.byCurrency["EGP"]).toMatchObject({ openMinor: 30000, currentMinor: 30000 });
  });
  it("transfers a folio balance to corporate receivables atomically without treating it as cash", () => {
    const { state, account } = setup();
    const fullFolio: FolioRecord = {
      propertyId: "PROPERTY-1", currency: "SAR", id: "FOLIO-1", reservationId: "RES-1",
      guestName: "Guest A", stayDates: "2026-12-01 → 2026-12-03",
      charges: [{ id: "CH-1", description: { ar: "إقامة", en: "Stay" }, category: "room", amountPiasters: 110000 }],
      payments: [{ id: "PAY-1", method: "cash", amountPiasters: 20000, payerType: "guest", payerName: "Guest A", status: "received_preview" }],
      events: [],
    };
    const result = transferFolioBalanceToReceivable(state, {
      id: "AR-ATOMIC-1", accountId: account.id, folio: fullFolio, amountMinor: 90000,
      issueDate: "2026-12-01", dueDate: "2026-12-15", actorId: "FINANCE-1", at: "2026-12-01T10:00:00.000Z",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.invoice).toMatchObject({ folioId: fullFolio.id, accountId: account.id, amountMinor: 90000 });
    expect(result.value.folio.receivableAllocations).toHaveLength(1);
    expect(getFolioTotals(result.value.folio)).toMatchObject({ chargesPiasters: 110000, collectedPiasters: 20000, receivableTransferredPiasters: 90000, balanceDuePiasters: 0 });
    expect(getReceivableUnbilledFolioBalance(result.state, result.value.folio)).toBe(0);
    expect(result.state.events.some((item) => item.action.includes("allocated together"))).toBe(true);
  });
  it("keeps the remaining guest balance after a partial corporate transfer", () => {
    const { state, account } = setup();
    const fullFolio: FolioRecord = {
      propertyId: "PROPERTY-1", currency: "SAR", id: "FOLIO-1", reservationId: "RES-1",
      guestName: "Guest A", stayDates: "2026-12-01 → 2026-12-03",
      charges: [{ id: "CH-1", description: { ar: "إقامة", en: "Stay" }, category: "room", amountPiasters: 110000 }],
      payments: [{ id: "PAY-1", method: "cash", amountPiasters: 20000, payerType: "guest", payerName: "Guest A", status: "received_preview" }],
      events: [],
    };
    const result = transferFolioBalanceToReceivable(state, {
      id: "AR-PARTIAL-1", accountId: account.id, folio: fullFolio, amountMinor: 50000,
      issueDate: "2026-12-01", dueDate: "2026-12-15", actorId: "FINANCE-1",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(getFolioTotals(result.value.folio)).toMatchObject({ receivableTransferredPiasters: 50000, balanceDuePiasters: 40000, unallocatedPiasters: 40000 });
    expect(getReceivableUnbilledFolioBalance(result.state, result.value.folio)).toBe(40000);
  });

  it("enforces account credit limits against confirmed outstanding exposure, not pending receipts", () => {
    const initial = createReceivablesPreview("PROPERTY-1");
    const account = addReceivableAccount(initial, { id: "LIMITED", name: "Limited Corp", type: "corporate", currency: "SAR", creditLimitMinor: 90000, paymentTermsDays: 45, actorId: "FIN" });
    if (!account.ok) throw new Error("Limited account fixture failed");
    const issued = createReceivableInvoice(account.state, { id: "LIMIT-INV-1", accountId: "LIMITED", folio, amountMinor: 80000, issueDate: "2026-12-01", dueDate: "2027-01-15", actorId: "FIN" });
    if (!issued.ok) throw new Error("First limited invoice failed");
    const pending = createReceivablePaymentDraft(issued.state, { id: "LIMIT-PENDING", invoiceId: "LIMIT-INV-1", method: "bank_transfer", amountMinor: 80000, reference: "LIMIT-REF", actorId: "CASH" });
    if (!pending.ok) throw new Error("Pending payment fixture failed");
    const secondFolio = { ...folio, id: "FOLIO-2" };
    expect(createReceivableInvoice(pending.state, { id: "LIMIT-INV-2", accountId: "LIMITED", folio: secondFolio, amountMinor: 10001, issueDate: "2026-12-02", dueDate: "2027-01-16", actorId: "FIN" })).toMatchObject({ ok: false, reason: "credit_limit_exceeded" });
    expect(updateReceivableAccountControls(issued.state, { accountId: "LIMITED", creditLimitMinor: 79999, paymentTermsDays: 30, actorId: "FIN" })).toMatchObject({ ok: false, reason: "credit_limit_below_exposure" });
    expect(updateReceivableAccountControls(issued.state, { accountId: "LIMITED", creditLimitMinor: null, paymentTermsDays: 0, actorId: "FIN" }).ok).toBe(true);
    expect(account.value.paymentTermsDays).toBe(45);
  });
  it("lists overdue open balances and records auditable manual collection follow-ups", () => {
    const { state, account } = setup();
    const issued = createReceivableInvoice(state, { id: "OVERDUE-1", accountId: account.id, folio, amountMinor: 50000, issueDate: "2026-11-01", dueDate: "2026-11-10", actorId: "FIN" });
    if (!issued.ok) throw new Error("Overdue invoice failed");
    expect(getOverdueReceivables(issued.state, "2026-12-01")).toHaveLength(1);
    expect(getOverdueReceivables(issued.state, "2026-11-10")).toHaveLength(0);
    const logged = recordReceivableCollectionFollowUp(issued.state, { id: "FU-1", invoiceId: "OVERDUE-1", contactMethod: "phone", outcome: "promised", summary: "Client promised payment next week", nextFollowUpDate: "2026-12-08", assignedTo: "FIN", actorId: "FIN", at: "2026-12-01T10:00:00.000Z" });
    expect(logged.ok).toBe(true);
    if (logged.ok) expect(logged.state.events.at(-1)).toMatchObject({ entityType: "follow_up", entityId: "FU-1", actorId: "FIN" });
    expect(recordReceivableCollectionFollowUp(issued.state, { id: "FU-2", invoiceId: "OVERDUE-1", contactMethod: "phone", outcome: "reached", summary: " ", assignedTo: "FIN", actorId: "FIN", at: "2026-12-01T10:00:00.000Z" })).toMatchObject({ ok: false, reason: "invalid_follow_up" });
    expect(recordReceivableCollectionFollowUp(issued.state, { id: "FU-3", invoiceId: "OVERDUE-1", contactMethod: "phone", outcome: "reached", summary: "Reached", assignedTo: "FIN", actorId: "FIN", nextFollowUpDate: "2026-11-30", at: "2026-12-01T10:00:00.000Z" })).toMatchObject({ ok: false, reason: "invalid_follow_up" });
  });
  it("builds a customer statement with opening balance, confirmed receipts and non-posting pending rows", () => {
    const { state, account } = setup();
    const issued = createReceivableInvoice(state, {
      id: "AR-STMT-1", accountId: account.id, folio, amountMinor: 90000,
      issueDate: "2026-12-01", dueDate: "2026-12-30", actorId: "FINANCE-1", at: "2026-12-01T09:00:00.000Z",
    });
    if (!issued.ok) throw new Error("Statement invoice could not be issued");
    const cash = createReceivablePaymentDraft(issued.state, {
      id: "AR-STMT-CASH", invoiceId: issued.value.id, method: "cash", amountMinor: 20000,
      actorId: "CASHIER", at: "2026-12-05T10:00:00.000Z",
    });
    if (!cash.ok) throw new Error("Statement cash receipt could not be recorded");
    const transfer = createReceivablePaymentDraft(cash.state, {
      id: "AR-STMT-BANK", invoiceId: issued.value.id, method: "bank_transfer", amountMinor: 10000,
      reference: "BANK-STMT-1", actorId: "CASHIER", at: "2026-12-06T10:00:00.000Z",
    });
    if (!transfer.ok) throw new Error("Statement transfer could not be drafted");
    const reviewed = reviewReceivablePayment(transfer.state, {
      paymentId: "AR-STMT-BANK", actorId: "FINANCE-REVIEWER", decision: "confirm", at: "2026-12-08T10:00:00.000Z",
    });
    if (!reviewed.ok) throw new Error("Statement transfer could not be confirmed");
    const statement = getReceivableCustomerStatement(reviewed.state, account.id, "2026-12-05", "2026-12-08");
    expect(statement).not.toBeNull();
    expect(statement).toMatchObject({ openingBalanceMinor: 90000, closingBalanceMinor: 60000 });
    expect(statement?.entries.map((entry) => entry.type)).toEqual(["payment", "payment"]);
    expect(statement?.entries.map((entry) => entry.balanceMinor)).toEqual([70000, 60000]);
    expect(getReceivableCustomerStatement(reviewed.state, account.id, "2026-12-09", "2026-12-08")).toBeNull();
  });

});
