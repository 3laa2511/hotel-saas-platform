import {payableDraftStillValid,payableSourcePrefix} from "@/services/payable-gl-mapping";
import {useProcurementPreview} from "@/providers/procurement-preview-provider";
import {collectionDraftStillValid,collectionSourcePrefix} from "@/services/collection-gl-mapping";
import {revenueDraftStillValid,revenueSourcePrefix} from "@/services/revenue-gl-mapping";
import {settlementDraftStillValid,settlementSourcePrefix} from "@/services/settlement-gl-mapping";
import {reconciliationReceipts} from "@/services/bank-reconciliation-preview";
import {useFolioPreview} from "@/providers/folio-preview-provider";
import {useAccountsReceivablePreview} from "@/providers/accounts-receivable-preview-provider";
import { useLocalFinanceLedger } from "@/providers/local-finance-ledger-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { changeLocalPeriod, isLocalPeriodOpen, postControlledJournal, buildLocalTrialBalance, buildLocalLedgerDetail, financeActorAllowed, financeAdministrationAllowed } from "@/services/local-finance-ledger";
import { useState, type ReactNode } from "react";
import { Plus, Scale, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildJournalEntryDraft, buildJournalReversalDraft, createChartAccountPreview, isChartAccountPostingEligible, type ChartAccountPreview, type ChartAccountType, type ChartAccountScope, type ChartAccountError, type JournalEntry, type JournalDraftError, type JournalLineDraft } from "@/services/accounting-ledger";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";

type DraftLineInput = { id: string; accountId: string; memo: string; debit: string; credit: string };
const makeLine = (id: string): DraftLineInput => ({ id, accountId: "", memo: "", debit: "", credit: "" });

export function AccountingJournalPreview(props: {
  locale: "ar" | "en";
  propertyId: string;
  currency: string;
  timeZone?: string;
  actorId: string;
  enabled: boolean;
}) {
  const ar = props.locale === "ar";
  const [entryDate, setEntryDate] = useState(() => getPropertyLocalDate(new Date(), props.timeZone));
  const [description, setDescription] = useState("");
  const [sourceReference, setSourceReference] = useState("");
  const { previewRole } = useWorkspace();
  const { staff } = useStaffWorkPreview();
  const { accounts, setAccounts, entries, setEntries, periods, setPeriods,mappings,revenueMappings,collectionMappings,payableMappings } = useLocalFinanceLedger();
  const {folios,statementRows}=useFolioPreview();
  const {state:arState}=useAccountsReceivablePreview();
  const [periodMonth,setPeriodMonth] = useState(() => getPropertyLocalDate(new Date(), props.timeZone).slice(0,7));
  const [periodReason,setPeriodReason] = useState("");
  const {state:procurement}=useProcurementPreview();
  const context = () => ({ propertyId: props.propertyId, currency: props.currency, role: previewRole, actorId: props.actorId, staff, at: new Date().toISOString() });
  const authorized = financeActorAllowed(context());
  const canAdminister = financeAdministrationAllowed(context());
  const periodOpen = (date: string) => isLocalPeriodOpen(periods, props.propertyId, props.currency, date);
  const [reversalReason, setReversalReason] = useState("");
  const [reversalDate, setReversalDate] = useState(() => getPropertyLocalDate(new Date(), props.timeZone));
  const [accountCode, setAccountCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<ChartAccountType>("asset");
  const [accountScope, setAccountScope] = useState<ChartAccountScope>("property");
  const [accountParentId, setAccountParentId] = useState("");
  const [accountActiveFrom, setAccountActiveFrom] = useState(() => getPropertyLocalDate(new Date(), props.timeZone));
  const [accountActiveTo, setAccountActiveTo] = useState("");
  const [accountPostingAllowed, setAccountPostingAllowed] = useState(true);
  const [lines, setLines] = useState<DraftLineInput[]>([makeLine("L1"), makeLine("L2")]);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  if (!props.enabled) return null;
  const parsedLines = lines.map((line) => ({
    line,
    debit: line.debit.trim() ? parseMoneyToMinorUnits(line.debit, props.currency) : 0,
    credit: line.credit.trim() ? parseMoneyToMinorUnits(line.credit, props.currency) : 0,
  }));
  const debitTotal = parsedLines.reduce((sum, item) => sum + (item.debit ?? 0), 0);
  const creditTotal = parsedLines.reduce((sum, item) => sum + (item.credit ?? 0), 0);
  const money = (value: number) => formatMinorUnits(value, props.currency, props.locale);
  const postingAccounts = accounts.filter((account) => isChartAccountPostingEligible(account, entryDate, props.propertyId));
  const accountParents = accounts.filter((account) => account.status === "active" && account.type === accountType && (account.scope === "company" || (account.scope === "property" && account.propertyId === props.propertyId)) && (accountScope === "property" || account.scope === "company"));
  const updateLine = (id: string, patch: Partial<DraftLineInput>) => setLines((items) => items.map((line) => line.id === id ? { ...line, ...patch } : line));
  const errorText: Record<JournalDraftError, string> = {
    property_required: ar ? "الفندق غير محدد." : "Property is missing.",
    entry_date_invalid: ar ? "تاريخ القيد غير صالح." : "Journal date is invalid.",
    currency_invalid: ar ? "عملة القيد غير صالحة." : "Journal currency is invalid.",
    description_required: ar ? "وصف القيد مطلوب." : "Journal description is required.",
    source_reference_required: ar ? "مرجع المصدر مطلوب لمنع التكرار." : "A source reference is required for idempotency.",
    source_reference_duplicate: ar ? "مرجع المصدر مستخدم في قيد آخر بهذا الفندق." : "This source reference already exists in another journal for this property.",
    entry_id_duplicate: ar ? "معرف القيد مستخدم بالفعل أو غير صالح." : "Journal entry ID is invalid or already exists.",
    actor_required: ar ? "اختر حساب موظف نشط قبل إنشاء القيد." : "Select an active employee account before creating the journal.",
    period_closed: ar ? "أكد أن الفترة مفتوحة قبل إنشاء مسودة القيد." : "Confirm the accounting period is open before creating the draft.",
    too_few_lines: ar ? "القيد يحتاج سطرين على الأقل." : "A journal needs at least two lines.",
    duplicate_line_id: ar ? "معرفات السطور غير صالحة أو مكررة." : "Journal line identifiers are missing or duplicated.",
    account_required: ar ? "حدد حسابًا لكل سطر." : "Every line requires an account identifier.",
    line_amount_invalid: ar ? "مبالغ المدين والدائن يجب أن تكون أعدادًا صحيحة موجبة أو صفرًا." : "Debit and credit amounts must be valid non-negative minor-unit integers.",
    line_side_invalid: ar ? "كل سطر يجب أن يحتوي مدينًا أو دائنًا فقط." : "Each line must contain either a debit or a credit, never both or neither.",
    journal_out_of_range: ar ? "إجمالي القيد تجاوز حدود الحساب الآمن." : "Journal totals exceeded safe integer limits.",
    journal_unbalanced: ar ? "القيد غير متوازن؛ إجمالي المدين يجب أن يساوي إجمالي الدائن." : "Journal is unbalanced; total debits must equal total credits.",
  };

  const createDraft = () => {
    if (!authorized) return;
    if([settlementSourcePrefix,revenueSourcePrefix,collectionSourcePrefix,payableSourcePrefix].some(prefix=>sourceReference.trim().toLowerCase().startsWith(prefix))){setMessage(ar?"مرجع المصدر محجوز للربط المعتمد.":"Operational source references are reserved for approved mapping.");setMessageIsError(true);return;}
    setMessage("");
    setMessageIsError(false);
    if (parsedLines.some((item) => item.debit === null || item.credit === null)) {
      setMessage(ar ? "راجع دقة المبالغ وفق العملة المحددة." : "Check each amount against the currency's minor-unit precision.");
      setMessageIsError(true);
      return;
    }
    if (parsedLines.some(({ line }) => !postingAccounts.some((account) => account.id === line.accountId))) {
      setMessage(ar ? "اختر حسابًا نشطًا قابلًا للترحيل ضمن نطاق الفندق وتاريخ القيد." : "Select an active posting account within this property's scope and the journal date.");
      setMessageIsError(true);
      return;
    }
    const id = "JE-PREVIEW-" + String(entries.length + 1).padStart(4, "0");
    const journalLines: JournalLineDraft[] = parsedLines.map(({ line, debit, credit }) => ({
      id: line.id, accountId: line.accountId, memo: line.memo,
      debitPiasters: debit ?? 0, creditPiasters: credit ?? 0,
    }));
    const result = buildJournalEntryDraft({
      id, propertyId: props.propertyId, entryDate, currency: props.currency,
      description, sourceReference, createdBy: props.actorId,
      createdAt: new Date().toISOString(), periodOpen: periodOpen(entryDate),
      lines: journalLines, existingEntries: entries,
    });
    if (typeof result === "string") {
      setMessage(errorText[result]);
      setMessageIsError(true);
      return;
    }
    setEntries((items) => [result, ...items]);
    setDescription("");
    setSourceReference("");
    setLines([makeLine("L1"), makeLine("L2")]);
    setMessage(ar ? "تم إنشاء مسودة قيد متوازنة في المعاينة المحلية فقط؛ لم يتم ترحيلها." : "A balanced journal draft was created in local preview only; it was not posted.");
  };

  const chartAccountErrors: Record<ChartAccountError, string> = {
    account_id_required: ar ? "معرّف الحساب مفقود أو مكرر." : "Account ID is missing or duplicated.",
    account_code_required: ar ? "كود الحساب مطلوب." : "Account code is required.",
    account_name_required: ar ? "اسم الحساب مطلوب." : "Account name is required.",
    account_type_invalid: ar ? "نوع الحساب غير صالح." : "Account type is invalid.",
    account_scope_invalid: ar ? "نطاق الحساب غير صالح." : "Account scope is invalid.",
    account_property_required: ar ? "حدد الفندق للحساب ذي النطاق العقاري." : "A property is required for a property-scoped account.",
    account_company_scope_invalid: ar ? "الحساب المركزي لا يرتبط بفندق." : "A company account cannot be linked to a property.",
    account_code_duplicate: ar ? "كود الحساب مستخدم بالفعل في النطاق نفسه." : "This account code already exists in the same scope.",
    account_date_invalid: ar ? "تاريخ سريان الحساب غير صالح." : "Account effective date is invalid.",
    account_period_invalid: ar ? "تاريخ نهاية الحساب يسبق تاريخ بدايته." : "Account end date precedes its start date.",
    account_parent_not_found: ar ? "الحساب الأب غير موجود." : "Parent account was not found.",
    account_parent_type_mismatch: ar ? "نوع الحساب الفرعي يجب أن يطابق نوع الحساب الأب." : "Child and parent account types must match.",
    account_parent_scope_mismatch: ar ? "نطاق الحساب الفرعي لا يتوافق مع نطاق الحساب الأب." : "Child account scope is incompatible with its parent.",
    account_parent_period_mismatch: ar ? "فترة الحساب الفرعي تتجاوز فترة الحساب الأب." : "Child account dates exceed the parent account's effective period.",
    account_parent_must_not_post: ar ? "الحساب الذي له حساب أب لا يمكنه استقبال الترحيل." : "Parent posting configuration requires review.",
    account_parent_has_postings: ar ? "الحساب الأب مستخدم في قيود موجودة؛ لا يمكن تحويله إلى حساب تجميعي." : "The parent account already appears in journal entries and cannot become a header account.",
    account_parent_inactive: ar ? "لا يمكن اختيار حساب أب غير نشط." : "An inactive account cannot be used as a parent.",
  };
  const createAccount = () => {
    if (!canAdminister) return;
    const id = "ACC-PREVIEW-" + String(accounts.length + 1).padStart(4, "0");
    const account: ChartAccountPreview = {
      id, code: accountCode, name: accountName, type: accountType, scope: accountScope,
      ...(accountScope === "property" ? { propertyId: props.propertyId } : {}),
      ...(accountParentId ? { parentId: accountParentId } : {}),
      activeFrom: accountActiveFrom, ...(accountActiveTo ? { activeTo: accountActiveTo } : {}),
      status: "active", postingAllowed: accountPostingAllowed,
    };
    const result = createChartAccountPreview({ account, existing: accounts, existingEntries: entries });
    if (typeof result === "string") { setMessage(chartAccountErrors[result]); setMessageIsError(true); return; }
    setAccounts((items) => [...items.map((item) => item.id === accountParentId ? { ...item, postingAllowed: false } : item), result]);
    setAccountCode(""); setAccountName(""); setAccountParentId(""); setAccountActiveTo(""); setAccountPostingAllowed(true);
    setMessage(ar ? "تمت إضافة الحساب إلى دليل المعاينة المحلي." : "Account added to the local preview chart.");
    setMessageIsError(false);
  };

  const postDraft = (entry: JournalEntry) => {
    if(!settlementDraftStillValid(context(),{accounts,mappings,entries,periods,rows:statementRows,receipts:reconciliationReceipts(props.propertyId,props.currency,folios,arState)},entry)){setMessage(ar?"تغير مصدر التسوية أو الربط؛ لا يمكن الترحيل.":"Settlement source or mapping is no longer valid; posting blocked.");setMessageIsError(true);return;}
    if(!revenueDraftStillValid(context(),{accounts,revenueMappings,entries,periods,folios},entry)){setMessage(ar?"تغير مصدر الإيراد أو الربط؛ لا يمكن الترحيل.":"Revenue source or mapping is no longer valid; posting blocked.");setMessageIsError(true);return;}
    if(!collectionDraftStillValid(context(),{accounts,collectionMappings,entries,periods,folios,ar:arState},entry)){setMessage(ar?"تغير مصدر التحصيل أو رصيد الذمم؛ لا يمكن الترحيل.":"Collection source or recognized receivable balance changed; posting blocked.");setMessageIsError(true);return;}
    if(!payableDraftStillValid(context(),{accounts,payableMappings,entries,periods,procurement},entry)){setMessage(ar?"تغير مصدر المورد أو رصيد الذمم؛ لا يمكن الترحيل.":"Supplier source or payable balance changed; posting blocked.");setMessageIsError(true);return;}
    const result = postControlledJournal({ ...context(), entry, entries, accounts, periods });
    if (!result) {
      setMessage(ar ? "يلزم فترة مفتوحة وحسابات صالحة ومراجع مستقل نشط." : "An open period, valid accounts and a distinct active reviewer are required.");
      setMessageIsError(true);
      return;
    }
    setEntries((items) => items.map((item) => item.id === entry.id ? result : item));
    setMessage(ar ? "تم ترحيل القيد داخل المعاينة المحلية فقط؛ لا يوجد ترحيل دائم على الخادم." : "Entry posted in local preview only; no durable server-side posting occurred.");
    setMessageIsError(false);
  };

  const createReversal = (entry: JournalEntry) => {
    if (!authorized) return;
    const result = buildJournalReversalDraft({ original: entry, id: "JE-PREVIEW-REV-" + String(entries.length + 1).padStart(4, "0"), createdBy: props.actorId, createdAt: new Date().toISOString(), reason: reversalReason, reversalDate, periodOpen: periodOpen(reversalDate), existingEntries: entries });
    if (typeof result === "string") {
      setMessage(result === "original_not_posted" ? (ar ? "لا يمكن عكس قيد غير مُرحّل." : "Only a posted entry can be reversed.") : result === "reversal_reason_required" ? (ar ? "سبب العكس مطلوب." : "A reversal reason is required.") : errorText[result]);
      setMessageIsError(true);
      return;
    }
    setEntries((items) => [result, ...items]);
    setReversalReason("");
    setMessage(ar ? "تم إنشاء مسودة عكس مستقلة؛ القيد الأصلي لم يتغير." : "A separate reversal draft was created; the original entry remains unchanged.");
    setMessageIsError(false);
  };

  const changePeriod = (action: "open" | "close" | "reopen") => {
    if (!canAdminister) return;
    const next = changeLocalPeriod({ ...context(), periods, entries, month: periodMonth, action, reason: periodReason });
    setMessageIsError(!next); if (!next) { setMessage(ar ? "راجع الصلاحية والفترة والمسودات وهوية المراجع والسبب." : "Review permission, period, pending drafts, independent actor and reason."); return; }
    setPeriods(next); setPeriodReason(""); setMessage(ar ? "تم تحديث الفترة محليًا." : "Local period updated.");
  };
  const report = buildLocalTrialBalance({ propertyId: props.propertyId, currency: props.currency, month: periodMonth, accounts, entries });
  const detail = buildLocalLedgerDetail({ propertyId: props.propertyId, currency: props.currency, month: periodMonth, accounts, entries });
  const selectedPeriod = periods.find((row) => row.month === periodMonth && row.propertyId === props.propertyId && row.currency === props.currency);
  return <section data-testid="accounting-journal-preview" className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-sm font-semibold"><Scale className="size-4" />{ar ? "مسودة قيد محاسبي مزدوج" : "Double-entry journal draft"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تحقق من توازن المدين والدائن ومرجع المصدر قبل المراجعة المستقلة." : "Validate debit/credit balance and source idempotency before independent review."}</p></div>
      <Badge variant="outline">{ar ? "معاينة فقط" : "Preview only"}</Badge>
    </div>
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "المسودات والترحيل والعكس ودليل الحسابات هنا محاكاة محلية فقط. نطاق الشركة لا تتم مزامنته بين الفنادق، ودليل الحسابات وقفل الفترات والصلاحيات والترحيل الدائم على الخادم غير متصلة؛ لا تعتمد هذه البيانات محاسبيًا." : "Drafts, posting, reversals and the chart of accounts are local simulations only. Company scope is not synchronized across properties, and the chart, period locks, authorization and durable server ledger are not connected. These records are not accounting-authoritative."}</div>
    {authorized && !canAdminister && <p className="text-xs text-muted-foreground">{ar ? "إدارة دليل الحسابات والفترات لمدير الفندق أو مدير المالية فقط." : "Chart and period administration requires a property manager or finance director."}</p>}
    {!authorized && <p role="status" className="rounded-lg border p-3 text-xs">{ar ? "اختر حساب موظف نشط من مساحة عملي قبل إنشاء قيد." : "Select an active employee identity in My Work before creating a journal draft."}</p>}
    <section className="space-y-3 rounded-lg border p-3" data-testid="local-accounting-period"><h3 className="font-semibold text-sm">{ar ? "الفترة المحاسبية المحلية" : "Local accounting period"}</h3><div className="grid gap-2 sm:grid-cols-2"><Field label={ar ? "الشهر" : "Period month"}><Input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} /></Field><Field label={ar ? "سبب تغيير الفترة" : "Period change reason"}><Input value={periodReason} onChange={(e) => setPeriodReason(e.target.value)} /></Field></div><p className="text-xs">{selectedPeriod?.status ?? (ar ? "غير مفتوحة" : "Not opened")} · {selectedPeriod?.events.at(-1)?.actorId ?? "—"}</p><Button size="sm" disabled={!canAdminister || !periodReason.trim()} onClick={() => changePeriod(!selectedPeriod ? "open" : selectedPeriod.status === "open" ? "close" : "reopen")}>{!selectedPeriod ? (ar ? "فتح الفترة محليًا" : "Open local period") : selectedPeriod.status === "open" ? (ar ? "إغلاق الفترة محليًا" : "Close local period") : (ar ? "إعادة فتح الفترة" : "Reopen local period")}</Button>{selectedPeriod?.events.map((event,i) => <p className="text-xs break-words" key={i}>{event.action} · {event.actorId} · {event.at} · {event.reason}</p>)}</section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Field label={ar ? "تاريخ القيد" : "Entry date"}><Input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} /></Field>
      <Field label={ar ? "العملة" : "Currency"}><Input value={props.currency} readOnly /></Field>
      <Field label={ar ? "وصف القيد" : "Journal description"}><Input value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
      <Field label={ar ? "مرجع المصدر الفريد" : "Unique source reference"}><Input value={sourceReference} onChange={(event) => setSourceReference(event.target.value)} placeholder="e.g. folio-payment:PAY-001" /></Field>
    </div>
    <section className="space-y-3 rounded-lg border p-3">
      <div><h3 className="text-sm font-semibold">{ar ? "دليل الحسابات" : "Chart of accounts"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "أنشئ حسابات مركزية أو امتدادات خاصة بالفندق، وحدد الحسابات التجميعية والقابلة للترحيل." : "Create company accounts or property extensions and distinguish header accounts from posting accounts."}</p></div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Field label={ar ? "كود الحساب" : "Account code"}><Input value={accountCode} onChange={(event) => setAccountCode(event.target.value)} /></Field>
        <Field label={ar ? "اسم الحساب" : "Account name"}><Input value={accountName} onChange={(event) => setAccountName(event.target.value)} /></Field>
        <Field label={ar ? "نوع الحساب" : "Account type"}><select aria-label={ar ? "نوع الحساب" : "Account type"} value={accountType} onChange={(event) => { setAccountType(event.target.value as ChartAccountType); setAccountParentId(""); }} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="asset">{ar ? "أصول" : "Asset"}</option><option value="liability">{ar ? "التزامات" : "Liability"}</option><option value="equity">{ar ? "حقوق ملكية" : "Equity"}</option><option value="revenue">{ar ? "إيرادات" : "Revenue"}</option><option value="expense">{ar ? "مصروفات" : "Expense"}</option></select></Field>
        <Field label={ar ? "النطاق" : "Scope"}><select value={accountScope} onChange={(event) => { setAccountScope(event.target.value as ChartAccountScope); setAccountParentId(""); }} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="company">{ar ? "مركزي للشركة" : "Company-wide"}</option><option value="property">{ar ? "خاص بهذا الفندق" : "This property"}</option></select></Field>
        <Field label={ar ? "الحساب الأب (اختياري)" : "Parent account (optional)"}><select value={accountParentId} onChange={(event) => { setAccountParentId(event.target.value); }} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "حساب رئيسي" : "Root account"}</option>{accountParents.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}</select></Field>
        <Field label={ar ? "ساري من" : "Active from"}><Input type="date" value={accountActiveFrom} onChange={(event) => setAccountActiveFrom(event.target.value)} /></Field>
        <Field label={ar ? "ساري حتى (اختياري)" : "Active until (optional)"}><Input type="date" value={accountActiveTo} onChange={(event) => setAccountActiveTo(event.target.value)} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-xs"><input type="checkbox" checked={accountPostingAllowed} onChange={(event) => setAccountPostingAllowed(event.target.checked)} /><span>{ar ? "يسمح بالترحيل" : "Allow posting"}</span></label>
      </div>
      <Button size="sm" variant="outline" disabled={!canAdminister || !accountCode.trim() || !accountName.trim() || !accountActiveFrom} onClick={createAccount}>{ar ? "إضافة حساب" : "Add account"}</Button>
      {accounts.length > 0 ? <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[620px] text-xs"><thead className="bg-muted/40"><tr>{[ar ? "الكود" : "Code", ar ? "الحساب" : "Account", ar ? "النوع" : "Type", ar ? "النطاق" : "Scope", ar ? "الحالة" : "Posting"].map((label) => <th key={label} className="px-3 py-2 text-start">{label}</th>)}</tr></thead><tbody>{accounts.map((account) => <tr key={account.id} className="border-t"><td className="px-3 py-2 font-medium">{account.code}</td><td className="px-3 py-2">{account.name}</td><td className="px-3 py-2">{account.type}</td><td className="px-3 py-2">{account.scope === "company" ? (ar ? "الشركة" : "Company") : (ar ? "الفندق" : "Property")}</td><td className="px-3 py-2">{account.postingAllowed ? (ar ? "قابل للترحيل" : "Posting") : (ar ? "تجميعي" : "Header")}</td></tr>)}</tbody></table></div> : <p className="text-xs text-muted-foreground">{ar ? "ابدأ بإضافة حسابات؛ لا يمكن إنشاء قيد باستخدام معرف حساب حر غير موجود في الدليل." : "Add accounts first. Journals cannot use free-text account identifiers that are absent from the chart."}</p>}
    </section>
    <div className="space-y-2">
      {lines.map((line, index) => <div key={line.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <Field label={(ar ? "الحساب " : "Account ") + (index + 1)}><select aria-label={(ar ? "الحساب " : "Account ") + (index + 1)} value={line.accountId} onChange={(event) => updateLine(line.id, { accountId: event.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "اختر حسابًا قابلًا للترحيل" : "Select posting account"}</option>{postingAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}</select></Field>
        <Field label={ar ? "البيان" : "Memo"}><Input value={line.memo} onChange={(event) => updateLine(line.id, { memo: event.target.value })} /></Field>
        <Field label={ar ? "مدين (" + props.currency + ")" : "Debit (" + props.currency + ")"}><Input inputMode="decimal" value={line.debit} onChange={(event) => updateLine(line.id, { debit: event.target.value, credit: "" })} placeholder="0.00" /></Field>
        <Field label={ar ? "دائن (" + props.currency + ")" : "Credit (" + props.currency + ")"}><Input inputMode="decimal" value={line.credit} onChange={(event) => updateLine(line.id, { credit: event.target.value, debit: "" })} placeholder="0.00" /></Field>
        <div className="flex items-end"><Button size="icon" variant="ghost" disabled={lines.length <= 2} onClick={() => setLines((items) => items.filter((item) => item.id !== line.id))} aria-label={ar ? "حذف السطر" : "Remove line"}><Trash2 className="size-4" /></Button></div>
      </div>)}
      <Button size="sm" variant="outline" onClick={() => setLines((items) => [...items, makeLine("L" + (Math.max(0, ...items.map((item) => Number(item.id.slice(1)) || 0)) + 1))])}><Plus className="me-1 size-4" />{ar ? "إضافة سطر" : "Add line"}</Button>
    </div>
    <div className="grid gap-2 sm:grid-cols-3">
      <Detail label={ar ? "إجمالي المدين" : "Total debit"} value={money(debitTotal)} />
      <Detail label={ar ? "إجمالي الدائن" : "Total credit"} value={money(creditTotal)} />
      <Detail label={ar ? "الفرق" : "Difference"} value={money(Math.abs(debitTotal - creditTotal))} />
    </div>
    <p className="text-xs">{periodOpen(entryDate) ? (ar ? "فترة القيد مفتوحة محليًا." : "Entry period is locally open.") : (ar ? "فترة القيد مغلقة أو غير مهيأة." : "Entry period is closed or not configured.")}</p>
    <div className="flex flex-wrap items-center gap-3"><Button onClick={createDraft} disabled={!authorized || !periodOpen(entryDate)}>{ar ? "إنشاء مسودة متوازنة" : "Create balanced draft"}</Button>{message && <p role="status" className={"text-xs " + (messageIsError ? "text-destructive" : "text-muted-foreground")}>{message}</p>}</div>
    {entries.length > 0 && <div className="space-y-3 border-t pt-3"><h3 className="text-xs font-semibold">{ar ? "القيود وحركة الترحيل في الجلسة" : "Session journals & posting activity"}</h3><div className="grid gap-3 sm:grid-cols-3"><Field label={ar ? "هوية الموظف الحالية (من مهامي)" : "Current actor (from My Work)"}><Input value={props.actorId} readOnly /></Field><Field label={ar ? "تاريخ العكس" : "Reversal date"}><Input type="date" value={reversalDate} onChange={(event) => setReversalDate(event.target.value)} /></Field><Field label={ar ? "سبب العكس" : "Reversal reason"}><Input value={reversalReason} onChange={(event) => setReversalReason(event.target.value)} /></Field></div>{entries.map((entry) => <article key={entry.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-sm font-semibold">{entry.id} · {entry.description}</p><p className="mt-1 text-xs text-muted-foreground">{entry.entryDate} · {entry.sourceReference}{entry.reversedEntryId ? " · " + (ar ? "عكس القيد: " : "Reversal of: ") + entry.reversedEntryId : ""}</p>{entry.postedBy && <p className="mt-1 text-xs text-muted-foreground">{ar ? "رحّله: " : "Posted by: "}{entry.postedBy} · {entry.postedAt ? new Date(entry.postedAt).toLocaleString(ar ? "ar-EG" : "en-US") : ""}</p>}</div><Badge variant="outline">{entry.status}</Badge></div><div className="mt-2 flex flex-wrap gap-4 text-xs"><span>{ar ? "مدين" : "Debit"}: {money(entry.debitTotalPiasters)}</span><span>{ar ? "دائن" : "Credit"}: {money(entry.creditTotalPiasters)}</span></div><div className="mt-3 flex flex-wrap gap-2">{entry.status === "draft" && <Button size="sm" disabled={!authorized || !periodOpen(entry.entryDate) || entry.createdBy === props.actorId} onClick={() => postDraft(entry)}>{ar ? "ترحيل بموافقة مستقلة" : "Post with independent approval"}</Button>}{entry.status === "posted" && <Button size="sm" variant="outline" disabled={!authorized || !periodOpen(reversalDate) || !reversalReason.trim() || !reversalDate} onClick={() => createReversal(entry)}>{ar ? "إنشاء قيد عكس" : "Create reversal draft"}</Button>}</div></article>)}</div>}
    <section data-testid="local-trial-balance" className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-semibold">{ar ? "ميزان مراجعة حركة الفترة" : "Period movement trial balance"}</h3><p className="text-xs text-muted-foreground">{ar ? "القيود المرحلة محليًا فقط؛ لا يشمل أرصدة افتتاحية أو ترحيلًا تلقائيًا أو قوائم قانونية." : "Locally posted journals only; excludes opening balances, automatic postings and statutory statements."}</p>{report ? <><p className="text-xs">{ar ? "عدد القيود" : "Posted entries"}: {report.postedCount} · {periodMonth}</p><div className="overflow-x-auto"><table className="min-w-[480px] w-full text-xs"><thead><tr>{(ar ? ["الحساب","مدين","دائن","صافي مدين"] : ["Account","Debit","Credit","Net debit"]).map((label) => <th key={label} className="p-2 text-start">{label}</th>)}</tr></thead><tbody>{report.rows.map((row) => <tr className="border-t" key={row.accountId}><td className="p-2">{row.code} · {row.name}</td><td className="p-2">{money(row.debit)}</td><td className="p-2">{money(row.credit)}</td><td className="p-2">{money(row.balance)}</td></tr>)}</tbody><tfoot><tr className="border-t font-medium"><td className="p-2">{ar ? "الإجمالي" : "Total"}</td><td className="p-2">{money(report.totalDebit)}</td><td className="p-2">{money(report.totalCredit)}</td><td className="p-2">{money(report.totalDebit-report.totalCredit)}</td></tr></tfoot></table></div></> : <p role="alert">{ar ? "بيانات القيود غير صالحة للمراجعة." : "Ledger data requires review."}</p>}</section>
    {detail && <section className="space-y-3 rounded-lg border p-3" data-testid="local-ledger-detail"><h3 className="text-sm font-semibold">{ar ? "حركة الأستاذ العام ونتيجة الفترة" : "General ledger movements & period result"}</h3><p className="text-xs text-muted-foreground">{ar ? "ملخص من القيود اليدوية المرحلة فقط؛ لا يمثل قائمة دخل أو ميزانية معتمدة." : "Manually posted entries only; not an approved income statement or balance sheet."}</p><div className="grid gap-2 sm:grid-cols-3"><Detail label={ar ? "صافي الإيراد" : "Net revenue"} value={money(detail.revenue)} /><Detail label={ar ? "صافي المصروف" : "Net expense"} value={money(detail.expense)} /><Detail label={ar ? "نتيجة الحركة" : "Movement result"} value={money(detail.net)} /></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-xs"><thead><tr>{(ar ? ["التاريخ","مرجع القيد","الحساب","مدين","دائن"] : ["Date","Journal reference","Account","Debit","Credit"]).map(label=><th className="p-2 text-start" key={label}>{label}</th>)}</tr></thead><tbody>{detail.rows.map(row=><tr key={row.entryId+":"+row.lineId} className="border-t"><td className="p-2">{row.date}</td><td className="p-2">{row.entryId} · {row.reference}</td><td className="p-2">{accounts.find(a=>a.id===row.accountId)?.name ?? row.accountId}</td><td className="p-2">{money(row.debit)}</td><td className="p-2">{money(row.credit)}</td></tr>)}</tbody></table></div></section>}
  </section>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 space-y-1 text-xs font-medium"><span>{label}</span>{children}</label>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>;
}
