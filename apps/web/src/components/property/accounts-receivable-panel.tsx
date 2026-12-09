import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AlertCircle, Building2, FileText, Plus, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addReceivableAccount, createReceivablesPreview, createReceivableInvoice,
  createReceivablePaymentDraft, getReceivableUnbilledFolioBalance, transferFolioBalanceToReceivable,
  getReceivableInvoiceBalance, getReceivablesSummary, getReceivableCustomerStatement, reviewReceivablePayment,
  type ReceivableAccountType, type ReceivablesPreviewState,
} from "@/services/accounts-receivable-preview";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";
import type { FolioRecord } from "@/fixtures/folio-simulation";

type Locale = "ar" | "en";
type Props = { propertyId: string; currency: string; folios: readonly FolioRecord[]; setFolios: Dispatch<SetStateAction<FolioRecord[]>>; locale: Locale; actorId: string; canMutate: boolean };

export function AccountsReceivablePanel({ propertyId, currency, folios, setFolios, locale, actorId, canMutate }: Props) {
  const ar = locale === "ar";
  const [state, setState] = useState<ReceivablesPreviewState>(() => createReceivablesPreview(propertyId));
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<ReceivableAccountType>("corporate");
  const [accountContact, setAccountContact] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedFolioId, setSelectedFolioId] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [issueDate, setIssueDate] = useState("2026-12-08");
  const [dueDate, setDueDate] = useState("2026-12-22");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank_transfer" | "card_pos" | "instapay_wallet">("bank_transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [statementFrom, setStatementFrom] = useState("2026-12-01");
  const [statementTo, setStatementTo] = useState("2026-12-31");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => { setState(createReceivablesPreview(propertyId)); setSelectedAccountId(""); setSelectedFolioId(""); setSelectedInvoiceId(""); setMessage(null); }, [propertyId]);

  const scopedFolios = useMemo(() => folios.filter((folio) => folio.propertyId === propertyId && folio.currency === currency), [folios, propertyId, currency]);
  const selectedFolio = scopedFolios.find((folio) => folio.id === selectedFolioId);
  const selectedInvoice = state.invoices.find((invoice) => invoice.id === selectedInvoiceId);
  const statement = useMemo(() => selectedAccountId ? getReceivableCustomerStatement(state, selectedAccountId, statementFrom, statementTo) : null, [state, selectedAccountId, statementFrom, statementTo]);
  const summary = getReceivablesSummary(state, new Date().toISOString().slice(0, 10));
  const money = (minor: number, code: string) => formatMinorUnits(minor, code, locale);
  const report = (text: string, failed = false) => { setMessage(text); setError(failed); };

  const createAccount = () => {
    if (!canMutate) return;
    if (!actorId.trim()) { report(ar ? "لا يوجد موظف نشط مسجل لتنفيذ العملية." : "No active staff actor is available.", true); return; }
    const result = addReceivableAccount(state, {
      id: "AR-ACC-" + String(state.accounts.length + 1).padStart(3, "0"),
      name: accountName, type: accountType, currency, actorId, ...(accountContact.trim() ? { contactName: accountContact.trim() } : {}),
    });
    if (!result.ok) { report(ar ? "تعذر إنشاء الحساب؛ راجع الاسم والعملة وعدم التكرار." : "Account could not be created. Check its name, currency and duplicates.", true); return; }
    setState(result.state); setSelectedAccountId(result.value.id); setAccountName(""); setAccountContact("");
    report(ar ? "تم إنشاء حساب العميل في المعاينة المحلية فقط." : "Customer account created in local preview only.");
  };
  const createInvoice = () => {
    if (!canMutate || !selectedFolio || !selectedAccountId || !actorId.trim()) return;
    const amountMinor = parseMoneyToMinorUnits(invoiceAmount, selectedFolio.currency);
    const result = transferFolioBalanceToReceivable(state, {
      id: "AR-INV-" + String(state.invoices.length + 1).padStart(4, "0"),
      accountId: selectedAccountId, folio: selectedFolio, amountMinor: amountMinor ?? 0,
      issueDate, dueDate, actorId,
    });
    if (!result.ok) {
      const errors: Record<string, string> = {
        account_not_found: ar ? "حساب العميل غير موجود." : "Customer account was not found.",
        account_inactive: ar ? "حساب العميل موقوف." : "Customer account is inactive.",
        scope_mismatch: ar ? "الحجز لا يتبع هذا الفندق." : "Reservation folio belongs to another property.",
        currency_mismatch: ar ? "عملة الحساب لا تطابق عملة العميل." : "Account currency does not match the folio.",
        invalid_amount: ar ? "أدخل مبلغًا صحيحًا." : "Enter a valid positive amount.",
        invalid_dates: ar ? "راجع تاريخ الإصدار والاستحقاق." : "Review issue and due dates.",
        duplicate_invoice: ar ? "رقم الفاتورة مستخدم بالفعل." : "Invoice ID already exists.",
        exceeds_folio_balance: ar ? "المبلغ يتجاوز الرصيد المؤهل أو المبلغ الذي لم تتم فوترته بعد." : "Amount exceeds the eligible folio balance or the remaining unbilled amount.",
        actor_required: ar ? "الموظف المنفذ مطلوب." : "An acting employee is required.",
      };
      report(errors[result.reason] ?? (ar ? "تعذر تنفيذ العملية." : "The operation could not be completed."), true); return;
    }
    setState(result.state);
    setFolios((current) => current.map((item) => item.propertyId === result.value.folio.propertyId && item.id === result.value.folio.id ? result.value.folio : item));
    setSelectedInvoiceId(result.value.invoice.id); setInvoiceAmount("");
    report(ar ? "تم تحويل المبلغ من رصيد النزيل إلى حساب الشركة في الدفترين التجريبيين معًا؛ لم يُسجل كتحصيل نقدي." : "The amount was transferred from the guest folio to the company receivable in both preview ledgers; it was not recorded as cash.");
  };
  const addPayment = () => {
    if (!canMutate || !selectedInvoice || !actorId.trim()) return;
    const amountMinor = parseMoneyToMinorUnits(paymentAmount, selectedInvoice.currency);
    const result = createReceivablePaymentDraft(state, {
      id: "AR-PAY-" + String(state.payments.length + 1).padStart(4, "0"),
      invoiceId: selectedInvoice.id, method: paymentMethod, amountMinor: amountMinor ?? 0,
      ...(paymentReference.trim() ? { reference: paymentReference.trim() } : {}), actorId,
    });
    if (!result.ok) {
      const errors: Record<string, string> = {
        invoice_not_found: ar ? "الفاتورة غير موجودة." : "Invoice not found.",
        invoice_voided: ar ? "الفاتورة ملغاة." : "Invoice is voided.",
        invalid_amount: ar ? "أدخل مبلغًا صحيحًا." : "Enter a valid amount.",
        exceeds_balance: ar ? "المبلغ يتجاوز الرصيد بعد احتساب التحصيلات والمبالغ المعلقة." : "Amount exceeds the balance after confirmed and pending receipts.",
        reference_required: ar ? "مرجع التحويل مطلوب." : "Transfer reference is required.",
        duplicate_reference: ar ? "مرجع التحصيل مستخدم مسبقًا." : "Payment reference is already in use.",
        actor_required: ar ? "الموظف المنفذ مطلوب." : "An acting employee is required.",
      };
      report(errors[result.reason] ?? (ar ? "تعذر تنفيذ العملية." : "The operation could not be completed."), true); return;
    }
    setState(result.state); setPaymentAmount(""); setPaymentReference("");
    report(result.value.status === "confirmed"
      ? (ar ? "سجل التحصيل النقدي/POS كعينة مؤكدة فقط." : "Cash/POS receipt recorded as a confirmed sample only.")
      : (ar ? "تم إنشاء تحصيل معلق يحتاج مراجعة موظف آخر." : "Pending receipt created; a different employee must review it."));
  };
  const reviewPayment = (paymentId: string, decision: "confirm" | "reject") => {
    if (!canMutate) return;
    const result = reviewReceivablePayment(state, {
      paymentId, actorId, decision, ...(decision === "reject" ? { reason: "Rejected during preview review" } : {}),
    });
    if (!result.ok) { report(ar ? "تعذرت المراجعة؛ يجب أن ينفذها موظف غير منشئ التحصيل." : "Review failed; a different employee must review the receipt.", true); return; }
    setState(result.state); report(ar ? "تم تحديث حالة التحصيل في المعاينة." : "Receipt review updated in preview.");
  };

  return <section className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-2"><Building2 className="size-5 text-primary" /></div><div><h2 className="font-semibold">{ar ? "الحسابات المدينة والعملاء المؤسسيون" : "Accounts receivable & corporate clients"}</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">{ar ? "فواتير الجهات والشركات المرتبطة بحسابات النزلاء، والتحصيلات الجزئية ومتابعة الاستحقاق." : "Company and agency invoices linked to guest stays, partial collections and due-date follow-up."}</p></div></div>
      <Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>
    </div>
    <div className="rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground"><div className="flex items-center gap-2 font-semibold text-foreground"><AlertCircle className="size-4" />{ar ? "حدود المعاينة الحالية" : "Preview boundary"}</div><p className="mt-1">{ar ? "هذه السجلات مؤقتة داخل الجلسة ولا تُحفظ في قاعدة البيانات. إصدار الفاتورة يحوّل المبلغ في دفتري النزيل والحسابات المدينة معًا؛ ولا يُسجل كتحصيل نقدي أو قيد دائم. لا يوجد إرسال فاتورة أو تحصيل بنكي فعلي." : "These records are session-local and are not persisted. Invoice issuance transfers the amount in both preview ledgers together; it is not a cash receipt or permanent journal posting. No invoice delivery or real bank collection occurs."}</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {Object.entries(summary.byCurrency).map(([code, item]) => <div key={code} className="rounded-xl bg-muted/40 p-3 sm:col-span-1"><p className="text-xs text-muted-foreground">{ar ? "إجمالي المستحق" : "Outstanding"} · {code}</p><p className="mt-2 text-lg font-semibold tabular-nums">{money(item.openMinor, code)}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.invoiceCount} {ar ? "فاتورة" : "invoices"}</p></div>)}
      {Object.keys(summary.byCurrency).length === 0 && <p className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">{ar ? "لا توجد فواتير مدينة بعد." : "No receivable invoices yet."}</p>}
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2"><Plus className="size-4" /><h3 className="text-sm font-semibold">{ar ? "حساب عميل / شركة" : "Customer / company account"}</h3></div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder={ar ? "اسم الشركة أو الوكيل" : "Company or agency name"} />
          <select value={accountType} onChange={(event) => setAccountType(event.target.value as ReceivableAccountType)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="corporate">{ar ? "شركة" : "Corporate"}</option><option value="travel_agent">{ar ? "وكيل سفر" : "Travel agent"}</option><option value="partner">{ar ? "شريك" : "Partner"}</option><option value="other">{ar ? "أخرى" : "Other"}</option></select>
          <Input value={accountContact} onChange={(event) => setAccountContact(event.target.value)} placeholder={ar ? "اسم مسؤول التواصل (اختياري)" : "Contact person (optional)"} />
          <Button onClick={createAccount} disabled={!canMutate || !accountName.trim() || !actorId.trim()}>{ar ? "إنشاء حساب" : "Create account"}</Button>
        </div>
        <div className="space-y-2">{state.accounts.map((account) => <button key={account.id} type="button" onClick={() => setSelectedAccountId(account.id)} aria-pressed={selectedAccountId === account.id} className={"flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-start " + (selectedAccountId === account.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><span className="min-w-0"><span className="block truncate text-sm font-medium">{account.name}</span><span className="text-[10px] text-muted-foreground">{account.type} · {account.currency}</span></span><Badge variant={account.active ? "outline" : "secondary"}>{account.active ? (ar ? "نشط" : "Active") : (ar ? "موقوف" : "Inactive")}</Badge></button>)}</div>
      </div>
      <div className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2"><FileText className="size-4" /><h3 className="text-sm font-semibold">{ar ? "إصدار فاتورة على جهة" : "Issue invoice to account"}</h3></div>
        <select value={selectedAccountId} onChange={(event) => setSelectedAccountId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر حساب العميل" : "Select customer account"}</option>{state.accounts.filter((account) => account.active && account.currency === currency).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select>
        <select value={selectedFolioId} onChange={(event) => setSelectedFolioId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر حساب النزيل / الحجز" : "Select guest folio / reservation"}</option>{scopedFolios.map((folio) => <option key={folio.id} value={folio.id}>{folio.id} · {folio.guestName} · {money(getReceivableUnbilledFolioBalance(state, folio), folio.currency)}</option>)}</select>
        <Input value={invoiceAmount} onChange={(event) => setInvoiceAmount(event.target.value)} placeholder={ar ? "المبلغ" : "Invoice amount"} inputMode="decimal" />
        <div className="grid grid-cols-2 gap-2"><Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /><Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div>
        <Button className="w-full" onClick={createInvoice} disabled={!canMutate || !selectedFolio || !selectedAccountId || !invoiceAmount || !actorId.trim()}>{ar ? "إصدار فاتورة مدينة" : "Issue receivable invoice"}</Button>
      </div>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-xl border p-3">
        <h3 className="text-sm font-semibold">{ar ? "فواتير العملاء" : "Customer invoices"}</h3>
        {state.invoices.length === 0 && <p className="text-xs text-muted-foreground">{ar ? "لا توجد فواتير مسجلة." : "No invoices recorded."}</p>}
        {state.invoices.map((invoice) => <button key={invoice.id} type="button" onClick={() => setSelectedInvoiceId(invoice.id)} aria-pressed={selectedInvoiceId === invoice.id} className={"w-full rounded-lg border p-3 text-start " + (selectedInvoiceId === invoice.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs">{invoice.id} · {invoice.accountName}</strong><Badge variant="outline">{invoice.status}</Badge></div><p className="mt-1 text-[10px] text-muted-foreground">{invoice.guestName} · {invoice.reservationId} · {ar ? "الاستحقاق" : "Due"} {invoice.dueDate}</p><p className="mt-2 text-sm font-semibold tabular-nums">{money(getReceivableInvoiceBalance(state, invoice.id), invoice.currency)} <span className="text-[10px] font-normal text-muted-foreground">{ar ? "متبقي" : "remaining"}</span></p></button>)}
      </div>
      <div className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2"><Wallet className="size-4" /><h3 className="text-sm font-semibold">{ar ? "تحصيلات ومراجعة" : "Collections & review"}</h3></div>
        <select value={selectedInvoiceId} onChange={(event) => setSelectedInvoiceId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر الفاتورة" : "Select invoice"}</option>{state.invoices.filter((invoice) => invoice.status !== "voided").map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.id} · {invoice.accountName}</option>)}</select>
        <div className="grid grid-cols-2 gap-2"><Input value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder={ar ? "مبلغ التحصيل" : "Collection amount"} inputMode="decimal" /><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)} className="h-10 rounded-md border bg-background px-2 text-xs"><option value="cash">{ar ? "نقدي" : "Cash"}</option><option value="bank_transfer">{ar ? "تحويل" : "Transfer"}</option><option value="card_pos">POS</option><option value="instapay_wallet">Instapay / Wallet</option></select></div>
        <Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder={ar ? "مرجع التحويل" : "Transfer reference"} />
        <Button className="w-full" onClick={addPayment} disabled={!canMutate || !selectedInvoice || !paymentAmount || !actorId.trim()}>{ar ? "تسجيل التحصيل" : "Record collection"}</Button>
        <div className="space-y-2">{state.payments.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-2 text-xs"><div><p className="font-medium">{payment.id} · {money(payment.amountMinor, state.invoices.find((invoice) => invoice.id === payment.invoiceId)?.currency ?? currency)}</p><p className="text-[10px] text-muted-foreground">{payment.method} · {payment.status}{payment.reference ? " · " + payment.reference : ""}</p></div>{payment.status === "pending_confirmation" && <div className="flex gap-1"><Button size="sm" variant="outline" disabled={!canMutate || !actorId || payment.createdBy === actorId} onClick={() => reviewPayment(payment.id, "confirm")}>{ar ? "تأكيد" : "Confirm"}</Button><Button size="sm" variant="ghost" disabled={!actorId || payment.createdBy === actorId} onClick={() => reviewPayment(payment.id, "reject")}>{ar ? "رفض" : "Reject"}</Button></div>}</div>)}</div>
      </div>
    </div>
    {selectedAccountId && <section className="space-y-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-sm font-semibold">{ar ? "كشف حساب العميل" : "Customer account statement"}</h3><p className="text-xs text-muted-foreground">{state.accounts.find((item) => item.id === selectedAccountId)?.name}</p></div>
        <Badge variant="outline">{ar ? "حسب الفترة المحددة" : "Selected period"}</Badge>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-1 text-xs"><span className="text-muted-foreground">{ar ? "من تاريخ" : "From"}</span><Input type="date" value={statementFrom} onChange={(event) => setStatementFrom(event.target.value)} /></label>
        <label className="space-y-1 text-xs"><span className="text-muted-foreground">{ar ? "إلى تاريخ" : "To"}</span><Input type="date" value={statementTo} onChange={(event) => setStatementTo(event.target.value)} /></label>
      </div>
      {statement ? <>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">{ar ? "رصيد أول المدة" : "Opening balance"}</p><p className="mt-1 font-semibold tabular-nums">{money(statement.openingBalanceMinor, statement.account.currency)}</p></div>
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">{ar ? "رصيد آخر المدة" : "Closing balance"}</p><p className="mt-1 font-semibold tabular-nums">{money(statement.closingBalanceMinor, statement.account.currency)}</p></div>
        </div>
        <div className="space-y-2">
          {statement.entries.length === 0 && <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">{ar ? "لا توجد حركات في الفترة المحددة." : "No activity in the selected period."}</p>}
          {statement.entries.map((entry) => <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border p-3 text-xs sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center">
            <div className="min-w-0"><p className="font-medium">{entry.type === "invoice" ? (ar ? "فاتورة مدينة" : "Receivable invoice") : entry.type === "payment" ? (ar ? "تحصيل مؤكد" : "Confirmed collection") : entry.type === "pending_payment" ? (ar ? "تحصيل معلق — لا يؤثر على الرصيد" : "Pending collection — no balance impact") : (ar ? "تحصيل مرفوض — لا يؤثر على الرصيد" : "Rejected collection — no balance impact")}</p><p className="mt-1 break-words text-[10px] text-muted-foreground">{entry.date} · {entry.description}{entry.reference ? " · " + entry.reference : ""}</p></div>
            <div><p className="text-[9px] text-muted-foreground">{ar ? "مدين" : "Debit"}</p><p className="font-semibold tabular-nums">{entry.debitMinor ? money(entry.debitMinor, statement.account.currency) : "—"}</p></div>
            <div><p className="text-[9px] text-muted-foreground">{ar ? "دائن" : "Credit"}</p><p className="font-semibold tabular-nums">{entry.creditMinor ? money(entry.creditMinor, statement.account.currency) : "—"}</p></div>
            <div className="col-span-2 sm:col-span-1"><p className="text-[9px] text-muted-foreground">{ar ? "الرصيد" : "Balance"}</p><p className="font-semibold tabular-nums">{money(entry.balanceMinor, statement.account.currency)}</p></div>
          </div>)}
        </div>
      </> : <p role="alert" className="text-xs text-destructive">{ar ? "الحساب أو نطاق التواريخ غير صالح." : "The account or date range is invalid."}</p>}
    </section>}
    {message && <p role="status" className={"rounded-lg border p-3 text-xs " + (error ? "border-destructive/30 text-destructive" : "text-muted-foreground")}>{message}</p>}
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{Object.entries(summary.byCurrency).flatMap(([code, item]) => [
      { label: ar ? "غير مستحق / مستحق اليوم" : "Current", value: item.currentMinor },
      { label: "1–30", value: item.days1To30Minor },
      { label: "31–60", value: item.days31To60Minor },
      { label: "61–90", value: item.days61To90Minor },
      { label: ar ? "أكثر من 90 يومًا" : "Over 90 days", value: item.over90Minor },
    ].map((bucket) => <div key={code + bucket.label} className="rounded-lg border p-2"><p className="text-[10px] text-muted-foreground">{bucket.label} · {code}</p><p className="mt-1 text-sm font-semibold tabular-nums">{money(bucket.value, code)}</p></div>))}</div>
  </section>;
}
