import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AlertCircle, Building2, FileText, Plus, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addReceivableAccount, createReceivableInvoice,
  createReceivablePaymentDraft, getReceivableUnbilledFolioBalance, transferFolioBalanceToReceivable,
  getReceivableInvoiceBalance, getReceivablesSummary, getReceivableCustomerStatement, getOverdueReceivables,
  updateReceivableAccountControls, recordReceivableCollectionFollowUp, reviewReceivablePayment,
  type ReceivableAccountType,
} from "@/services/accounts-receivable-preview";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";
import { useAccountsReceivablePreview } from "@/providers/accounts-receivable-preview-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { transferLinkedGroupFoliosToReceivables, recordReceivableRefund, voidCancelledGroupInvoices, type LinkedGroupTransferFailure } from "@/services/accounts-receivable-preview";
import type { FolioRecord } from "@/fixtures/folio-simulation";

type Locale = "ar" | "en";
type Props = { propertyId: string; currency: string; folios: readonly FolioRecord[]; setFolios: Dispatch<SetStateAction<FolioRecord[]>>; locale: Locale; actorId: string; canMutate: boolean };

export function AccountsReceivablePanel({ propertyId, currency, folios, setFolios, locale, actorId, canMutate }: Props) {
  const ar = locale === "ar";
  const { state, setState } = useAccountsReceivablePreview();
  const { reservations } = useStayOperationsPreview();
  const { previewRole, property } = useWorkspace();
  const [groupId, setGroupId] = useState("");
  const [groupAccountLinks, setGroupAccountLinks] = useState<Record<string, string>>({});
  const [groupIssueDate, setGroupIssueDate] = useState(() => getPropertyLocalDate(new Date(), property?.timeZone));
  const [groupMessage, setGroupMessage] = useState("");
  const [voidIds, setVoidIds] = useState<string[]>([]);
  const [voidReason, setVoidReason] = useState("");
  const [refundPaymentId, setRefundPaymentId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [groupError, setGroupError] = useState(false);
  const groupReservations = reservations.filter((item) => item.groupPreview?.propertyId === propertyId);
  const groups = [...new Map(groupReservations.map((item) => [item.groupPreview!.id, item.groupPreview!.name])).entries()];
  const groupMembers = groupReservations.filter((item) => item.groupPreview?.id === groupId).sort((a, b) => a.groupPreview!.roomIndex - b.groupPreview!.roomIndex);
  const groupInvoices = state.invoices.filter((invoice) => invoice.groupId === groupId && invoice.propertyId === propertyId);
  const groupAccounts = state.accounts.filter((account) => account.active && account.propertyId === propertyId && account.currency === currency);
  const cancelledInvoices = groupInvoices.filter((invoice) => invoice.status !== "voided" && groupMembers.some((member) => member.id === invoice.reservationId && member.status === "cancelled"));
  const refundablePayments = state.payments.filter((payment) => payment.status === "confirmed" && cancelledInvoices.some((invoice) => invoice.id === payment.invoiceId) && payment.amountMinor > (state.refunds ?? []).filter((refund) => refund.paymentId === payment.id).reduce((sum, refund) => sum + refund.amountMinor, 0));
  const refundSelected = () => {
    if (!canMutate || !actorId.trim() || !refundablePayments.some((payment) => payment.id === refundPaymentId)) return;
    const amountMinor = parseMoneyToMinorUnits(refundAmount, currency);
    const result = recordReceivableRefund(state, { id: "AR-REF-" + crypto.randomUUID(), paymentId: refundPaymentId, amountMinor: amountMinor ?? 0, reason: refundReason, actorId, at: new Date().toISOString() });
    setGroupError(!result.ok);
    setGroupMessage(result.ok ? (ar ? "تم تسجيل الاسترداد محليًا فقط." : "Refund recorded locally only.") : (ar ? "تعذر تسجيل الاسترداد؛ راجع الرصيد والسبب." : "Refund blocked; review remaining refundable amount and reason."));
    if (result.ok) { setState(result.state); setRefundAmount(""); setRefundReason(""); setRefundPaymentId(""); }
  };
  const reverseSelected = () => {
    if (!canMutate || !actorId.trim()) return;
    const result = voidCancelledGroupInvoices(state, { propertyId, groupId, role: previewRole, actorId, reason: voidReason, at: new Date().toISOString(), invoiceIds: voidIds, reservations, folios });
    setGroupError(!result.ok);
    if (!result.ok) {
      setGroupMessage(result.reason === "refund_required" ? (ar ? "يجب تسجيل استرداد الدفعات المؤكدة بالكامل أولًا." : "Record full refunds of confirmed payments first.") : result.reason === "pending_payment_exists" ? (ar ? "راجع الدفعات المعلقة أولًا." : "Resolve pending payments first.") : (ar ? "تعذر عكس الفواتير؛ راجع الربط والحالة والسبب." : "Invoice reversal blocked; review linkage, status and reason."));
      return;
    }
    setState(result.state);
    setFolios((current) => current.map((folio) => result.value.folios.find((updated) => updated.propertyId === folio.propertyId && updated.id === folio.id) ?? folio));
    setVoidIds([]); setVoidReason("");
    setGroupMessage(ar ? "تم عكس الفواتير المختارة وإزالة تخصيصها فقط. الرسوم الأصلية باقية في حساب النزيل للمراجعة." : "Selected invoices reversed and allocations released. Original guest folio charges remain for review.");
  };
  const mappingKey = (payerId: string) => JSON.stringify([propertyId, currency, groupId, payerId]);
  const activeGroupMembers = groupMembers.filter((member) => member.status !== "cancelled");
  const groupPayers = [...new Set(activeGroupMembers.map((member) => member.groupPreview!.payerId))];
  const savedAccountFor = (payerId: string) => {
    const ids = [...new Set(groupMembers.filter((member) => member.groupPreview?.payerId === payerId).map((member) => member.groupPreview?.receivableAccountId).filter((id): id is string => Boolean(id)))];
    return ids.length === 1 && groupAccounts.some((account) => account.id === ids[0]) ? ids[0]! : "";
  };
  const accountIdByPayerId = Object.fromEntries(groupPayers.map((payerId) => [payerId, savedAccountFor(payerId) || groupAccountLinks[mappingKey(payerId)] || ""]));
  const groupRows = activeGroupMembers.map((member) => {
    const folio = folios.find((item) => item.propertyId === propertyId && item.reservationId === member.id && item.id === member.folioId && item.currency === currency);
    return { member, folio, amount: folio ? getReceivableUnbilledFolioBalance(state, folio) : 0 };
  });
  const groupTotal = groupRows.reduce((sum, row) => sum + row.amount, 0);
  const transferGroup = () => {
    if (!canMutate || !groupId || !actorId.trim()) return;
    const result = transferLinkedGroupFoliosToReceivables(state, {
      groupId, propertyId, currency, role: previewRole, actorId, reservations, folios,
      accountIdByPayerId, issueDate: groupIssueDate, at: new Date().toISOString(),
    });
    if (!result.ok) {
      const messages: Partial<Record<LinkedGroupTransferFailure, [string, string]>> = {
        forbidden: ["صلاحية الحسابات مطلوبة.", "Folio permission required."],
        invalid_membership: ["بيانات المجموعة غير مكتملة أو متكررة.", "Group membership is incomplete or duplicated."],
        group_not_confirmed: ["راجع أي نشاط مالي للغرف الملغاة؛ يجب أن تكون الحجوزات المتبقية مؤكدة أو ضمن الإقامة أو مغادرة.", "Review cancelled rooms for financial activity; remaining bookings must be confirmed, in-house or checked out."],
        folio_mismatch: ["ربط حسابات الغرف أو العملة غير صحيح.", "Room folio links or currency do not match."],
        payer_account_missing: ["اختر حسابًا معتمدًا لكل جهة سداد.", "Select an approved account for every payer."],
        account_not_found: ["حساب العميل غير نشط أو غير متاح.", "Customer account is inactive or unavailable."],
        pending_folio_payment: ["راجع المدفوعات المعلقة في الحسابات أولًا.", "Resolve pending folio payments first."],
        existing_folio_invoice: ["يوجد تحويل سابق لإحدى الغرف؛ راجع الحسابات قبل التحويل الجماعي.", "A room already has a receivable transfer; reconcile before batch transfer."],
        invalid_amount: ["كل غرفة تحتاج رصيدًا مرحلًا موجبًا غير مفوتر.", "Every room needs a positive posted, unbilled balance."],
        credit_limit_exceeded: ["التحويل يتجاوز حد ائتمان العميل؛ لم تُنشأ أي فاتورة.", "Credit limit exceeded; no invoices were created."],
        invalid_dates: ["راجع تاريخ الإصدار.", "Review the issue date."],
        already_transferred: ["تم تحويل هذه المجموعة من قبل.", "This group has already been transferred."],
        idempotency_conflict: ["تعارض مع حساب السداد المعتمد؛ راجع الربط.", "Approved payer mapping conflicts; review the link."],
      };
      setGroupError(true);
      setGroupMessage(messages[result.reason]?.[ar ? 0 : 1] ?? (ar ? "تعذر تحويل المجموعة؛ لم يتم تغيير الحسابات." : "Group transfer failed; no ledger changes were made."));
      return;
    }
    setState(result.state);
    setFolios((current) => current.map((folio) => result.value.folios.find((updated) => updated.propertyId === folio.propertyId && updated.id === folio.id) ?? folio));
    setSelectedAccountId(result.value.invoices[0]?.accountId ?? "");
    setStatementFrom(groupIssueDate);
    setStatementTo(groupIssueDate);
    setGroupError(false);
    setGroupMessage(ar ? "تم تحويل المجموعة محليًا، بفاتورة مستقلة لكل غرفة. لم تُسجل دفعة فعلية." : "Group transferred locally, one invoice per room. No actual payment was recorded.");
  };
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<ReceivableAccountType>("corporate");
  const [accountContact, setAccountContact] = useState("");
  const [accountCreditLimit, setAccountCreditLimit] = useState("");
  const [accountPaymentTerms, setAccountPaymentTerms] = useState("30");
  const [controlCreditLimit, setControlCreditLimit] = useState("");
  const [controlPaymentTerms, setControlPaymentTerms] = useState("30");
  const [followUpInvoiceId, setFollowUpInvoiceId] = useState("");
  const [followUpMethod, setFollowUpMethod] = useState<"phone" | "email" | "in_person" | "other">("phone");
  const [followUpOutcome, setFollowUpOutcome] = useState<"reached" | "no_answer" | "promised" | "disputed" | "other">("reached");
  const [followUpSummary, setFollowUpSummary] = useState("");
  const [followUpNextDate, setFollowUpNextDate] = useState("");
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



  const scopedFolios = useMemo(() => folios.filter((folio) => folio.propertyId === propertyId && folio.currency === currency), [folios, propertyId, currency]);
  const selectedFolio = scopedFolios.find((folio) => folio.id === selectedFolioId);
  const selectedInvoice = state.invoices.find((invoice) => invoice.id === selectedInvoiceId);
  const selectedAccount = state.accounts.find((account) => account.id === selectedAccountId);
  const overdue = getOverdueReceivables(state, new Date().toISOString().slice(0, 10));
  const statement = useMemo(() => selectedAccountId ? getReceivableCustomerStatement(state, selectedAccountId, statementFrom, statementTo) : null, [state, selectedAccountId, statementFrom, statementTo]);
  const summary = getReceivablesSummary(state, new Date().toISOString().slice(0, 10));
  const money = (minor: number, code: string) => formatMinorUnits(minor, code, locale);
  const report = (text: string, failed = false) => { setMessage(text); setError(failed); };

  const createAccount = () => {
    if (!canMutate) return;
    if (!actorId.trim()) { report(ar ? "لا يوجد موظف نشط مسجل لتنفيذ العملية." : "No active staff actor is available.", true); return; }
    const result = addReceivableAccount(state, {
      id: "AR-ACC-" + String(state.accounts.length + 1).padStart(3, "0"),
      name: accountName, type: accountType, currency, actorId,
      creditLimitMinor: accountCreditLimit.trim() ? (parseMoneyToMinorUnits(accountCreditLimit, currency) ?? -1) : null,
      paymentTermsDays: Number(accountPaymentTerms),
      ...(accountContact.trim() ? { contactName: accountContact.trim() } : {}),
    });
    if (!result.ok) { report(ar ? "تعذر إنشاء الحساب؛ راجع الاسم والعملة وعدم التكرار." : "Account could not be created. Check its name, currency and duplicates.", true); return; }
    setState(result.state); setSelectedAccountId(result.value.id); setAccountName(""); setAccountContact(""); setAccountCreditLimit(""); setAccountPaymentTerms("30");
    setControlCreditLimit(result.value.creditLimitMinor == null ? "" : formatMinorUnits(result.value.creditLimitMinor, currency, locale));
    setControlPaymentTerms(String(result.value.paymentTermsDays ?? 30));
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
        credit_limit_exceeded: ar ? "الفاتورة ستتجاوز الحد الائتماني المتاح للعميل." : "Invoice would exceed the customer's available credit limit.",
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
  const saveAccountControls = () => {
    if (!canMutate || !selectedAccount || !actorId.trim()) return;
    const parsedLimit = controlCreditLimit.trim() ? parseMoneyToMinorUnits(controlCreditLimit, selectedAccount.currency) : null;
    const result = updateReceivableAccountControls(state, {
      accountId: selectedAccount.id, creditLimitMinor: controlCreditLimit.trim() ? (parsedLimit ?? -1) : null,
      paymentTermsDays: Number(controlPaymentTerms), actorId,
    });
    if (!result.ok) {
      const messages: Record<string, string> = {
        account_not_found: ar ? "الحساب غير موجود." : "Account not found.",
        actor_required: ar ? "الموظف المنفذ مطلوب." : "An acting employee is required.",
        invalid_account: ar ? "راجع الحد الائتماني وعدد أيام السداد." : "Check the credit limit and payment terms.",
        credit_limit_below_exposure: ar ? "لا يمكن خفض الحد عن إجمالي المديونية الحالية." : "Credit limit cannot be lower than current outstanding exposure.",
      };
      report(messages[result.reason] ?? (ar ? "تعذر تحديث الضوابط." : "Could not update account controls."), true); return;
    }
    setState(result.state); report(ar ? "تم تحديث الحد الائتماني وشروط السداد في المعاينة." : "Credit limit and payment terms updated in preview.");
  };
  const saveFollowUp = () => {
    if (!canMutate || !followUpInvoiceId || !actorId.trim()) return;
    const result = recordReceivableCollectionFollowUp(state, {
      id: "AR-FU-" + String(state.followUps.length + 1).padStart(4, "0"),
      invoiceId: followUpInvoiceId, contactMethod: followUpMethod, outcome: followUpOutcome,
      summary: followUpSummary, ...(followUpNextDate ? { nextFollowUpDate: followUpNextDate } : {}),
      assignedTo: actorId, actorId,
    });
    if (!result.ok) { report(ar ? "تعذر حفظ المتابعة؛ تأكد أن الفاتورة متأخرة وأن ملخص المتابعة صحيح." : "Follow-up could not be saved. Check that the invoice is overdue and the summary is valid.", true); return; }
    setState(result.state); setFollowUpSummary(""); setFollowUpNextDate("");
    report(ar ? "تم تسجيل متابعة التحصيل يدويًا في المعاينة." : "Manual collection follow-up recorded in preview.");
  };
  const reviewPayment = (paymentId: string, decision: "confirm" | "reject") => {
    if (!canMutate) return;
    const result = reviewReceivablePayment(state, {
      paymentId, actorId, decision, ...(decision === "reject" ? { reason: "Rejected during preview review" } : {}),
    });
    if (!result.ok) { report(ar ? "تعذرت المراجعة؛ يجب أن ينفذها موظف غير منشئ التحصيل." : "Review failed; a different employee must review the receipt.", true); return; }
    setState(result.state); report(ar ? "تم تحديث حالة التحصيل في المعاينة." : "Receipt review updated in preview.");
  };

  return <section data-testid="accounts-receivable" className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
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
          <Input value={accountCreditLimit} onChange={(event) => setAccountCreditLimit(event.target.value)} placeholder={ar ? "حد ائتماني (اتركه فارغًا بلا حد)" : "Credit limit (blank = unlimited)"} inputMode="decimal" />
          <Input value={accountPaymentTerms} onChange={(event) => setAccountPaymentTerms(event.target.value)} placeholder={ar ? "أيام السداد" : "Payment terms (days)"} inputMode="numeric" />
          <Button onClick={createAccount} disabled={!canMutate || !accountName.trim() || !actorId.trim()}>{ar ? "إنشاء حساب" : "Create account"}</Button>
        </div>
        {selectedAccount && <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
          <p className="text-xs font-semibold">{ar ? "ضوابط الحساب المحدد" : "Selected account controls"}</p>
          <div className="grid grid-cols-2 gap-2">
            <Input value={controlCreditLimit} onChange={(event) => setControlCreditLimit(event.target.value)} placeholder={ar ? "حد ائتماني — فارغ = بلا حد" : "Credit limit — blank = unlimited"} inputMode="decimal" />
            <Input value={controlPaymentTerms} onChange={(event) => setControlPaymentTerms(event.target.value)} placeholder={ar ? "أيام السداد" : "Payment terms (days)"} inputMode="numeric" />
          </div>
          <p className="text-[10px] text-muted-foreground">{ar ? "المديونية القائمة لا تشمل التحصيلات المعلقة؛ لا يتحرر الحد إلا بعد تأكيد التحصيل." : "Pending receipts do not reduce exposure; credit is released only after confirmation."}</p>
          <Button size="sm" variant="outline" onClick={saveAccountControls} disabled={!canMutate || !actorId.trim()}>{ar ? "حفظ الضوابط" : "Save controls"}</Button>
        </div>}
        <div className="space-y-2">{state.accounts.map((account) => <button key={account.id} type="button" onClick={() => { setSelectedAccountId(account.id); setControlCreditLimit(account.creditLimitMinor == null ? "" : formatMinorUnits(account.creditLimitMinor, account.currency, locale)); setControlPaymentTerms(String(account.paymentTermsDays ?? 30)); }} aria-pressed={selectedAccountId === account.id} className={"flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-start " + (selectedAccountId === account.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><span className="min-w-0"><span className="block truncate text-sm font-medium">{account.name}</span><span className="text-[10px] text-muted-foreground">{account.type} · {account.currency}</span></span><Badge variant={account.active ? "outline" : "secondary"}>{account.active ? (ar ? "نشط" : "Active") : (ar ? "موقوف" : "Inactive")}</Badge></button>)}</div>
      </div>
      <div className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2"><FileText className="size-4" /><h3 className="text-sm font-semibold">{ar ? "إصدار فاتورة على جهة" : "Issue invoice to account"}</h3></div>
        <select value={selectedAccountId} onChange={(event) => { const id = event.target.value; setSelectedAccountId(id); const account = state.accounts.find((item) => item.id === id); setControlCreditLimit(account?.creditLimitMinor == null ? "" : formatMinorUnits(account.creditLimitMinor, account.currency, locale)); setControlPaymentTerms(String(account?.paymentTermsDays ?? 30)); if (account) { const due = new Date(issueDate + "T00:00:00.000Z"); due.setUTCDate(due.getUTCDate() + (account.paymentTermsDays ?? 30)); setDueDate(due.toISOString().slice(0, 10)); } }} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر حساب العميل" : "Select customer account"}</option>{state.accounts.filter((account) => account.active && account.currency === currency).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select>
        <select value={selectedFolioId} onChange={(event) => setSelectedFolioId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر حساب النزيل / الحجز" : "Select guest folio / reservation"}</option>{scopedFolios.map((folio) => <option key={folio.id} value={folio.id}>{folio.id} · {folio.guestName} · {money(getReceivableUnbilledFolioBalance(state, folio), folio.currency)}</option>)}</select>
        <Input value={invoiceAmount} onChange={(event) => setInvoiceAmount(event.target.value)} placeholder={ar ? "المبلغ" : "Invoice amount"} inputMode="decimal" />
        <div className="grid grid-cols-2 gap-2"><Input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /><Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div>
        <Button className="w-full" onClick={createInvoice} disabled={!canMutate || !selectedFolio || !selectedAccountId || !invoiceAmount || !actorId.trim()}>{ar ? "إصدار فاتورة مدينة" : "Issue receivable invoice"}</Button>
      </div>
    </div>
    {groups.length > 0 && <section data-testid="group-ar-handoff" className="space-y-3 rounded-xl border p-3">
      <div><h3 className="text-sm font-semibold">{ar ? "تحويل حسابات المجموعة للحسابات المدينة" : "Group folio receivables handoff"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "معاينة محلية: تُحوّل الأرصدة المرحلة غير المفوترة فقط، وليس أسعار الحجوزات. كل الغرف المتبقية أو لا شيء؛ تُستبعد الحسابات الفارغة للغرف الملغاة." : "Local preview: only posted, unbilled balances are transferred, not booking quotes. All remaining rooms or none; cancelled blank folios are excluded."}</p></div>
      <label className="block space-y-1 text-xs"><span>{ar ? "المجموعة" : "Group"}</span><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" aria-label={ar ? "المجموعة" : "Group"} value={groupId} onChange={(event) => { setGroupId(event.target.value); setGroupMessage(""); setGroupError(false); setVoidIds([]); setVoidReason(""); setRefundPaymentId(""); setRefundAmount(""); setRefundReason(""); }}><option value="">{ar ? "اختر المجموعة" : "Select group"}</option>{groups.map(([id, name]) => <option key={id} value={id}>{name} · {id}</option>)}</select></label>
      {groupId && <>
        {groupInvoices.length > 0 ? <div className="space-y-2 rounded-md bg-muted/30 p-3"><p className="text-xs font-medium">{ar ? "فواتير المجموعة المسجلة محليًا" : "Group invoices recorded locally"}</p>{groupInvoices.map((invoice) => <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="break-all">{invoice.folioId} · {invoice.accountName} · {invoice.status}</span><button type="button" className="font-medium text-primary hover:underline" onClick={() => { setSelectedAccountId(invoice.accountId); setStatementFrom(invoice.issueDate); setStatementTo(getPropertyLocalDate(new Date(), property?.timeZone) < invoice.issueDate ? invoice.issueDate : getPropertyLocalDate(new Date(), property?.timeZone)); }}>{money(invoice.amountMinor, invoice.currency)} · {ar ? "كشف الحساب" : "Statement"}</button></div>)}</div> : <>
          <div className="grid gap-2 sm:grid-cols-2">{groupPayers.map((payerId) => <label key={payerId} className="space-y-1 rounded-md border p-2 text-xs"><span>{groupMembers.find((member) => member.groupPreview?.payerId === payerId)?.payerName}</span><select className="h-10 w-full rounded-md border bg-background px-2 text-sm" disabled={!canMutate || Boolean(savedAccountFor(payerId))} value={accountIdByPayerId[payerId] ?? ""} onChange={(event) => { const value = event.target.value; setGroupAccountLinks((current) => ({ ...current, [mappingKey(payerId)]: value })); setGroupMessage(""); }}><option value="">{ar ? "اختر حساب العميل" : "Select customer account"}</option>{groupAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select>{savedAccountFor(payerId) && <span className="block text-muted-foreground">{ar ? "الربط المعتمد عند التأكيد" : "Account linked at confirmation"}</span>}</label>)}</div>
          <div className="space-y-1">{groupRows.map(({ member, folio, amount }) => <div key={member.id} className="flex flex-wrap justify-between gap-2 rounded-md bg-muted/30 p-2 text-xs"><span className="min-w-0 break-all">{member.guestName} · {folio?.id ?? (ar ? "حساب مفقود" : "Folio missing")}</span><strong className="tabular-nums">{money(amount, currency)}</strong></div>)}</div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{ar ? "الإجمالي المؤهل للتحويل" : "Total unbilled balance"}</span><strong className="tabular-nums">{money(groupTotal, currency)}</strong></div>
          <label className="block space-y-1 text-xs"><span>{ar ? "تاريخ الإصدار" : "Issue date"}</span><Input type="date" value={groupIssueDate} onChange={(event) => setGroupIssueDate(event.target.value)} /></label>
          <Button className="w-full" disabled={!canMutate || !actorId.trim() || !groupIssueDate || groupRows.length === 0 || groupRows.some((row) => !row.folio || row.amount <= 0) || groupPayers.some((payer) => !accountIdByPayerId[payer])} onClick={transferGroup}>{ar ? "تحويل كل حسابات المجموعة محليًا" : "Transfer all group folios locally"}</Button>
          {!actorId.trim() && <p className="text-xs text-muted-foreground">{ar ? "اختر موظفًا نشطًا قبل التحويل." : "Select an active staff actor before transfer."}</p>}
        </>}
      </>}
      {cancelledInvoices.length > 0 && <div className="space-y-3 rounded-md border p-3">
        <h4 className="text-sm font-medium">{ar ? "تسوية فواتير الغرف الملغاة" : "Cancelled room invoice review"}</h4>
        <p className="text-xs text-muted-foreground">{ar ? "لا تُرد مبالغ حقيقية ولا تُلغى رسوم الإقامة تلقائيًا. سجّل أي استرداد معتمد أولًا ثم اعكس الفواتير المختارة." : "No real refund or automatic charge waiver. Record approved refunds first, then reverse selected invoices."}</p>
        {refundablePayments.length > 0 && <div className="grid gap-2 rounded-md bg-muted/20 p-2 sm:grid-cols-2">
          <label className="space-y-1 text-xs"><span>{ar ? "الدفعة" : "Payment"}</span><select className="h-10 w-full rounded-md border bg-background px-2" aria-label={ar ? "الدفعة" : "Payment"} value={refundPaymentId} onChange={(event) => setRefundPaymentId(event.target.value)}><option value="">{ar ? "اختر دفعة" : "Select payment"}</option>{refundablePayments.map((payment) => <option key={payment.id} value={payment.id}>{payment.id} · {money(payment.amountMinor - (state.refunds ?? []).filter((refund) => refund.paymentId === payment.id).reduce((sum, refund) => sum + refund.amountMinor, 0), currency)}</option>)}</select></label>
          <label className="space-y-1 text-xs"><span>{ar ? "مبلغ الاسترداد" : "Refund amount"}</span><Input inputMode="decimal" value={refundAmount} onChange={(event) => setRefundAmount(event.target.value)} /></label>
          <label className="space-y-1 text-xs"><span>{ar ? "سبب الاسترداد المعتمد" : "Approved refund reason"}</span><Input value={refundReason} onChange={(event) => setRefundReason(event.target.value)} /></label><Button disabled={!canMutate || !actorId.trim() || !refundPaymentId || !refundAmount || !refundReason.trim()} onClick={refundSelected}>{ar ? "تسجيل استرداد محلي" : "Record local refund"}</Button>
        </div>}
        {cancelledInvoices.map((invoice) => <label key={invoice.id} className="flex flex-wrap items-center gap-2 text-xs"><input type="checkbox" checked={voidIds.includes(invoice.id)} disabled={!canMutate} onChange={(event) => { const checked = event.target.checked; setVoidIds((current) => checked ? [...current, invoice.id] : current.filter((id) => id !== invoice.id)); }} /><span className="break-all">{invoice.id}</span><strong>{money(invoice.amountMinor, invoice.currency)}</strong></label>)}
        <label className="block space-y-1 text-xs"><span>{ar ? "سبب عكس الفواتير" : "Invoice reversal reason"}</span><Input value={voidReason} onChange={(event) => setVoidReason(event.target.value)} /></label>
        <Button variant="outline" disabled={!canMutate || !actorId.trim() || !voidIds.length || !voidReason.trim()} onClick={reverseSelected}>{ar ? "عكس الفواتير المختارة محليًا" : "Reverse selected invoices locally"}</Button>
      </div>}
      {groupMessage && <p role={groupError ? "alert" : "status"} className={groupError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{groupMessage}</p>}
    </section>}
    <section className="space-y-3 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{ar ? "متابعة التحصيلات المتأخرة" : "Overdue collection follow-up"}</h3><Badge variant="outline">{overdue.length}</Badge></div>
      <p className="text-xs text-muted-foreground">{ar ? "قائمة بالفواتير المتأخرة ذات الرصيد المفتوح. سجّل نتيجة التواصل يدويًا؛ لا تُرسل اتصالات أو تذكيرات تلقائية." : "Open overdue invoices. Log contact outcomes manually; no calls or reminders are sent automatically."}</p>
      {overdue.length === 0 ? <p className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">{ar ? "لا توجد فواتير متأخرة." : "No overdue invoices."}</p> : <div className="space-y-2">{overdue.map(({ invoice, outstandingMinor }) => <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs"><div><p className="font-semibold">{invoice.id} · {invoice.accountName}</p><p className="text-muted-foreground">{ar ? "الاستحقاق" : "Due"} {invoice.dueDate} · {money(outstandingMinor, invoice.currency)}</p><p className="text-[10px] text-muted-foreground">{state.followUps.filter((item) => item.invoiceId === invoice.id).length} {ar ? "متابعة مسجلة" : "follow-ups logged"}</p></div><Button size="sm" variant="outline" onClick={() => setFollowUpInvoiceId(invoice.id)}>{ar ? "تسجيل متابعة" : "Log follow-up"}</Button></div>)}</div>}
      {followUpInvoiceId && <div className="grid gap-2 rounded-lg bg-muted/20 p-3 sm:grid-cols-2">
        <p className="text-xs font-semibold sm:col-span-2">{ar ? "متابعة يدوية للفاتورة" : "Manual invoice follow-up"}</p>
        <select value={followUpMethod} onChange={(event) => setFollowUpMethod(event.target.value as typeof followUpMethod)} className="h-10 rounded-md border bg-background px-2 text-xs"><option value="phone">{ar ? "هاتف" : "Phone"}</option><option value="email">Email</option><option value="in_person">{ar ? "مقابلة" : "In person"}</option><option value="other">{ar ? "أخرى" : "Other"}</option></select>
        <select value={followUpOutcome} onChange={(event) => setFollowUpOutcome(event.target.value as typeof followUpOutcome)} className="h-10 rounded-md border bg-background px-2 text-xs"><option value="reached">{ar ? "تم التواصل" : "Reached"}</option><option value="no_answer">{ar ? "لا رد" : "No answer"}</option><option value="promised">{ar ? "وعد بالسداد" : "Payment promised"}</option><option value="disputed">{ar ? "اعتراض" : "Disputed"}</option><option value="other">{ar ? "أخرى" : "Other"}</option></select>
        <Input value={followUpSummary} onChange={(event) => setFollowUpSummary(event.target.value)} placeholder={ar ? "ملخص التواصل" : "Contact summary"} />
        <Input type="date" value={followUpNextDate} onChange={(event) => setFollowUpNextDate(event.target.value)} />
        <div className="flex gap-2 sm:col-span-2"><Button size="sm" onClick={saveFollowUp} disabled={!canMutate || !followUpSummary.trim() || !actorId.trim()}>{ar ? "حفظ المتابعة" : "Save follow-up"}</Button><Button size="sm" variant="ghost" onClick={() => setFollowUpInvoiceId("")}>{ar ? "إلغاء" : "Cancel"}</Button></div>
      </div>}
      {state.followUps.length > 0 && <div className="space-y-1">{state.followUps.map((item) => <p key={item.id} className="rounded bg-muted/30 p-2 text-[10px]">{item.at.slice(0, 10)} · {item.invoiceId} · {item.contactMethod} · {item.outcome} · {item.summary}{item.nextFollowUpDate ? " · " + (ar ? "المتابعة التالية" : "Next") + " " + item.nextFollowUpDate : ""}</p>)}</div>}
    </section>
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-xl border p-3">
        <h3 className="text-sm font-semibold">{ar ? "فواتير العملاء" : "Customer invoices"}</h3>
        {state.invoices.length === 0 && <p className="text-xs text-muted-foreground">{ar ? "لا توجد فواتير مسجلة." : "No invoices recorded."}</p>}
        {state.invoices.map((invoice) => <button key={invoice.id} type="button" onClick={() => setSelectedInvoiceId(invoice.id)} aria-pressed={selectedInvoiceId === invoice.id} className={"w-full rounded-lg border p-3 text-start " + (selectedInvoiceId === invoice.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs">{invoice.id} · {invoice.accountName}</strong><Badge variant="outline">{invoice.status}</Badge></div><p className="mt-1 text-[10px] text-muted-foreground">{invoice.guestName} · {invoice.reservationId} · {ar ? "الاستحقاق" : "Due"} {invoice.dueDate}</p><p className="mt-2 text-sm font-semibold tabular-nums">{money(getReceivableInvoiceBalance(state, invoice.id), invoice.currency)} <span className="text-[10px] font-normal text-muted-foreground">{ar ? "متبقي" : "remaining"}</span></p></button>)}
      </div>
      <div className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2"><Wallet className="size-4" /><h3 className="text-sm font-semibold">{ar ? "تحصيلات ومراجعة" : "Collections & review"}</h3></div>
        <select value={selectedInvoiceId} onChange={(event) => setSelectedInvoiceId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر الفاتورة" : "Select invoice"}</option>{state.invoices.filter((invoice) => invoice.status !== "voided").map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.id} · {invoice.accountName}</option>)}</select>
        <div className="grid grid-cols-2 gap-2"><Input value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder={ar ? "مبلغ التحصيل" : "Collection amount"} inputMode="decimal" /><select aria-label={ar ? "طريقة التحصيل" : "Collection method"} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)} className="h-10 rounded-md border bg-background px-2 text-xs"><option value="cash">{ar ? "نقدي" : "Cash"}</option><option value="bank_transfer">{ar ? "تحويل" : "Transfer"}</option><option value="card_pos">POS</option><option value="instapay_wallet">Instapay / Wallet</option></select></div>
        <Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder={ar ? "مرجع التحويل" : "Transfer reference"} />
        <Button className="w-full" onClick={addPayment} disabled={!canMutate || !selectedInvoice || !paymentAmount || !actorId.trim()}>{ar ? "تسجيل التحصيل" : "Record collection"}</Button>
        <div className="space-y-2">{state.payments.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-2 text-xs"><div><p className="font-medium">{payment.id} · {money(payment.amountMinor, state.invoices.find((invoice) => invoice.id === payment.invoiceId)?.currency ?? currency)}</p><p className="text-[10px] text-muted-foreground">{payment.method} · {payment.status}{payment.reference ? " · " + payment.reference : ""}</p></div>{payment.status === "pending_confirmation" && <div className="flex gap-1"><Button size="sm" variant="outline" disabled={!canMutate || !actorId || payment.createdBy === actorId} onClick={() => reviewPayment(payment.id, "confirm")}>{ar ? "تأكيد" : "Confirm"}</Button><Button size="sm" variant="ghost" disabled={!actorId || payment.createdBy === actorId} onClick={() => reviewPayment(payment.id, "reject")}>{ar ? "رفض" : "Reject"}</Button></div>}</div>)}</div>
      </div>
    </div>
    {selectedAccountId && <section data-testid="customer-statement" className="space-y-3 rounded-xl border p-3">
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
            <div className="min-w-0"><p className="font-medium">{entry.type === "invoice" ? (ar ? "فاتورة مدينة" : "Receivable invoice") : entry.type === "payment" ? (ar ? "تحصيل مؤكد" : "Confirmed collection") : entry.type === "refund" ? (ar ? "استرداد مسجل" : "Recorded refund") : entry.type === "void" ? (ar ? "عكس فاتورة مدينة" : "Receivable invoice reversal") : entry.type === "pending_payment" ? (ar ? "تحصيل معلق — لا يؤثر على الرصيد" : "Pending collection — no balance impact") : (ar ? "تحصيل مرفوض — لا يؤثر على الرصيد" : "Rejected collection — no balance impact")}</p><p className="mt-1 break-words text-[10px] text-muted-foreground">{entry.date} · {entry.description}{entry.reference ? " · " + entry.reference : ""}</p></div>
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
