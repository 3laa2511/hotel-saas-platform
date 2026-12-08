import { useState, type ReactNode } from "react";
import { Plus, Scale, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildJournalEntryDraft, buildJournalReversalDraft, postJournalEntry, type JournalEntry, type JournalDraftError, type JournalLineDraft } from "@/services/accounting-ledger";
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
  const [periodOpenConfirmed, setPeriodOpenConfirmed] = useState(false);
  const [approverId, setApproverId] = useState("");
  const [reversalReason, setReversalReason] = useState("");
  const [reversalDate, setReversalDate] = useState(() => getPropertyLocalDate(new Date(), props.timeZone));
  const [lines, setLines] = useState<DraftLineInput[]>([makeLine("L1"), makeLine("L2")]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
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
    setMessage("");
    setMessageIsError(false);
    if (parsedLines.some((item) => item.debit === null || item.credit === null)) {
      setMessage(ar ? "راجع دقة المبالغ وفق العملة المحددة." : "Check each amount against the currency's minor-unit precision.");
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
      createdAt: new Date().toISOString(), periodOpen: periodOpenConfirmed,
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
    setPeriodOpenConfirmed(false);
    setMessage(ar ? "تم إنشاء مسودة قيد متوازنة في المعاينة المحلية فقط؛ لم يتم ترحيلها." : "A balanced journal draft was created in local preview only; it was not posted.");
  };

  const postDraft = (entry: JournalEntry) => {
    const result = postJournalEntry({ entry, periodOpen: periodOpenConfirmed, approverId, postedAt: new Date().toISOString() });
    if (typeof result === "string") {
      setMessage(result === "posting_timestamp_invalid" ? (ar ? "توقيت الترحيل غير صالح." : "Posting timestamp is invalid.") : (ar ? "يلزم تأكيد الفترة المفتوحة ومراجع مستقل مختلف عن منشئ القيد." : "An open period and an independent approver different from the creator are required."));
      setMessageIsError(true);
      return;
    }
    setEntries((items) => items.map((item) => item.id === entry.id ? result : item));
    setMessage(ar ? "تم ترحيل القيد داخل المعاينة المحلية فقط؛ لا يوجد ترحيل دائم على الخادم." : "Entry posted in local preview only; no durable server-side posting occurred.");
    setMessageIsError(false);
  };

  const createReversal = (entry: JournalEntry) => {
    const result = buildJournalReversalDraft({ original: entry, id: "JE-PREVIEW-REV-" + String(entries.length + 1).padStart(4, "0"), createdBy: props.actorId, createdAt: new Date().toISOString(), reason: reversalReason, reversalDate, periodOpen: periodOpenConfirmed, existingEntries: entries });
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

  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-sm font-semibold"><Scale className="size-4" />{ar ? "مسودة قيد محاسبي مزدوج" : "Double-entry journal draft"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تحقق من توازن المدين والدائن ومرجع المصدر قبل المراجعة المستقلة." : "Validate debit/credit balance and source idempotency before independent review."}</p></div>
      <Badge variant="outline">{ar ? "معاينة فقط" : "Preview only"}</Badge>
    </div>
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">{ar ? "يمكن إنشاء المسودات وترحيلها وعكسها داخل المعاينة المحلية فقط. دليل الحسابات وقفل الفترات والصلاحيات والترحيل الدائم على الخادم غير متصلة؛ معرفات الحسابات يحددها المستخدم وليست دليل حسابات معتمدًا." : "Draft, posting and reversal actions run in local preview only. The chart of accounts, period lock, authorization and durable server ledger are not connected; account identifiers are user-entered, not an approved chart of accounts."}</div>
    {!props.actorId && <p role="status" className="rounded-lg border p-3 text-xs">{ar ? "اختر حساب موظف نشط من مساحة عملي قبل إنشاء قيد." : "Select an active employee identity in My Work before creating a journal draft."}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Field label={ar ? "تاريخ القيد" : "Entry date"}><Input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} /></Field>
      <Field label={ar ? "العملة" : "Currency"}><Input value={props.currency} readOnly /></Field>
      <Field label={ar ? "وصف القيد" : "Journal description"}><Input value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
      <Field label={ar ? "مرجع المصدر الفريد" : "Unique source reference"}><Input value={sourceReference} onChange={(event) => setSourceReference(event.target.value)} placeholder="e.g. folio-payment:PAY-001" /></Field>
    </div>
    <div className="space-y-2">
      {lines.map((line, index) => <div key={line.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <Field label={(ar ? "الحساب " : "Account ") + (index + 1)}><Input value={line.accountId} onChange={(event) => updateLine(line.id, { accountId: event.target.value })} placeholder={ar ? "معرف الحساب" : "Account ID"} /></Field>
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
    <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={periodOpenConfirmed} onChange={(event) => setPeriodOpenConfirmed(event.target.checked)} /><span>{ar ? "أؤكد أن الفترة المحاسبية مفتوحة — إقرار للمعاينة فقط وليس قفل فترة فعليًا." : "I confirm the accounting period is open — preview acknowledgement only, not an actual period lock."}</span></label>
    <div className="flex flex-wrap items-center gap-3"><Button onClick={createDraft} disabled={!props.actorId || !props.currency}>{ar ? "إنشاء مسودة متوازنة" : "Create balanced draft"}</Button>{message && <p role="status" className={"text-xs " + (messageIsError ? "text-destructive" : "text-muted-foreground")}>{message}</p>}</div>
    {entries.length > 0 && <div className="space-y-3 border-t pt-3"><h3 className="text-xs font-semibold">{ar ? "القيود وحركة الترحيل في الجلسة" : "Session journals & posting activity"}</h3><div className="grid gap-3 sm:grid-cols-3"><Field label={ar ? "معرّف المراجع المستقل" : "Independent approver ID"}><Input value={approverId} onChange={(event) => setApproverId(event.target.value)} placeholder={ar ? "حساب موظف مختلف" : "A different employee identity"} /></Field><Field label={ar ? "تاريخ العكس" : "Reversal date"}><Input type="date" value={reversalDate} onChange={(event) => setReversalDate(event.target.value)} /></Field><Field label={ar ? "سبب العكس" : "Reversal reason"}><Input value={reversalReason} onChange={(event) => setReversalReason(event.target.value)} /></Field></div>{entries.map((entry) => <article key={entry.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-sm font-semibold">{entry.id} · {entry.description}</p><p className="mt-1 text-xs text-muted-foreground">{entry.entryDate} · {entry.sourceReference}{entry.reversedEntryId ? " · " + (ar ? "عكس القيد: " : "Reversal of: ") + entry.reversedEntryId : ""}</p>{entry.postedBy && <p className="mt-1 text-xs text-muted-foreground">{ar ? "رحّله: " : "Posted by: "}{entry.postedBy} · {entry.postedAt ? new Date(entry.postedAt).toLocaleString(ar ? "ar-EG" : "en-US") : ""}</p>}</div><Badge variant="outline">{entry.status}</Badge></div><div className="mt-2 flex flex-wrap gap-4 text-xs"><span>{ar ? "مدين" : "Debit"}: {money(entry.debitTotalPiasters)}</span><span>{ar ? "دائن" : "Credit"}: {money(entry.creditTotalPiasters)}</span></div><div className="mt-3 flex flex-wrap gap-2">{entry.status === "draft" && <Button size="sm" disabled={!periodOpenConfirmed || !approverId.trim()} onClick={() => postDraft(entry)}>{ar ? "ترحيل بموافقة مستقلة" : "Post with independent approval"}</Button>}{entry.status === "posted" && <Button size="sm" variant="outline" disabled={!periodOpenConfirmed || !reversalReason.trim() || !reversalDate} onClick={() => createReversal(entry)}>{ar ? "إنشاء قيد عكس" : "Create reversal draft"}</Button>}</div></article>)}</div>}
  </section>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 space-y-1 text-xs font-medium"><span>{label}</span>{children}</label>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>;
}
