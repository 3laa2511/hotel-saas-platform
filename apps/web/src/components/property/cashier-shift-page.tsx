import { useCashierShiftPreview } from "@/providers/cashier-shift-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { isActivePaymentActor } from "@/services/folio-payment-controls";
import { createClosedCashierShift, signOffCashierShift } from "@/services/cashier-shift-records";
import { Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Banknote, ClipboardCheck, LockKeyhole, Wallet } from "lucide-react";
import { PermissionDenied } from "@/components/states";
import { canOperateCashierShift } from "@/config/access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateCashierShiftTotals, getCashierShiftPayments, getCashierShiftPaymentStatuses, getCashierShiftRefunds, validateCashDrop, validateShiftClose, validateCashierShiftTotals, type CashMovementPreview, type PaymentStatus } from "@/services/cashier-shifts";
import { formatMinorUnits, getCurrencyMetadata, parseMoneyToMinorUnits } from "@/services/money";
import { getFolioPaymentsForProperty } from "@/services/folios";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export function CashierShiftPage() {
  const { locale } = usePreferences();
  const { canAccess, previewRole, workspace, propertyId, property } = useWorkspace();
  const canOperateShift = canOperateCashierShift(previewRole);
  const { folios } = useFolioPreview();
  const ar = locale === "ar";
  const currency = property?.currency ?? "";
  const currencyMetadata = getCurrencyMetadata(currency);
  const minorUnitExponent = currencyMetadata?.minorUnitExponent ?? 2;
  const defaultMoney = (major: number) => major.toFixed(minorUnitExponent);
  const { opening, setOpening, counted, setCounted, dropAmount, setDropAmount, dropNote, setDropNote, payoutAmount, setPayoutAmount, payoutReason, setPayoutReason, varianceReason, setVarianceReason, handoverNote, setHandoverNote, cashDrops, setCashDrops, cashPayouts, setCashPayouts, opened, setOpened, openingPaymentIds, setOpeningPaymentIds, openingPaymentStatuses, setOpeningPaymentStatuses, closed, setClosed, notice, setNotice, openingRecord, setOpeningRecord, history, setHistory, closedRecord, setClosedRecord } = useCashierShiftPreview();
  const { staff, activeEmployeeId } = useStaffWorkPreview();
  const actorActive = isActivePaymentActor(staff, propertyId, activeEmployeeId);
  const [signoffEvidence, setSignoffEvidence] = useState("");
  const canSign = Boolean(closedRecord && !closedRecord.signoff && actorActive && ["propertyManager", "frontDeskManager"].includes(previewRole) && closedRecord.openedBy !== activeEmployeeId && closedRecord.closedBy !== activeEmployeeId);
  const propertyFolios = useMemo(() => folios.filter((folio) => folio.propertyId === propertyId), [folios, propertyId]);
  const folioCurrencyMismatch = propertyFolios.some((folio) => folio.currency !== currency);
  const payments = useMemo(() => getFolioPaymentsForProperty(folios, propertyId), [folios, propertyId]);
  const openingPiasters = parseMoneyToMinorUnits(opening, currency);
  const countedPiasters = parseMoneyToMinorUnits(counted, currency);
  const dropPiasters = parseMoneyToMinorUnits(dropAmount, currency);
  const payoutPiasters = parseMoneyToMinorUnits(payoutAmount, currency);
  const shiftCalculationInput = {
    openingFloatPiasters: opened && openingPiasters !== null ? openingPiasters : 0,
    payments: opened ? getCashierShiftPayments(payments, openingPaymentIds) : [],
    cashDrops: opened ? cashDrops : [],
    cashPayouts: opened ? cashPayouts : [],
    cashRefunds: opened ? getCashierShiftRefunds(payments, openingPaymentStatuses) : [],
    countedClosingCashPiasters: countedPiasters,
  };
  const shiftCalculationError = validateCashierShiftTotals(shiftCalculationInput);
  const totals = closedRecord?.totals ?? calculateCashierShiftTotals(shiftCalculationInput);
  const availableCash = totals.expectedClosingCashPiasters;
  const dropError = dropAmount.trim() ? validateCashDrop({ amountPiasters: dropPiasters, availableCashPiasters: availableCash }) : null;
  const payoutError = payoutAmount.trim() ? validateCashDrop({ amountPiasters: payoutPiasters, availableCashPiasters: availableCash }) : null;
  const variance = totals.variancePiasters ?? 0;
  const closeValidation = validateShiftClose({ openingFloatPiasters: opened ? openingPiasters : null, countedClosingCashPiasters: countedPiasters });
  const pendingDraft = Boolean(dropAmount.trim() || payoutAmount.trim());
  const closeError = closed ? null : shiftCalculationError ?? closeValidation ?? dropError ?? payoutError ?? (pendingDraft ? "pending_movement" : null) ?? (variance !== 0 && !varianceReason.trim() ? "variance_reason_required" : null);
  const money = (value: number) => formatMinorUnits(value, currency, locale);
  const cashRefundMovements = useMemo(() => closedRecord?.refunds ?? (opened ? getCashierShiftRefunds(payments, openingPaymentStatuses) : []), [closedRecord, opened, payments, openingPaymentStatuses]);
  const movements = useMemo(() => [
    ...cashDrops.map((item) => ({ ...item, direction: "drop" as const })),
    ...cashPayouts.map((item) => ({ ...item, direction: "payout" as const })),
    ...cashRefundMovements.map((item) => ({ ...item, direction: "refund" as const })),
  ], [cashDrops, cashPayouts, cashRefundMovements]);

  if (!canAccess("folios") || !canOperateShift) return <div className="panel p-6"><PermissionDenied /></div>;
  if (!["property", "company"].includes(workspace)) return <div className="panel p-6">{ar ? "اختر مساحة الفندق أو الإدارة المركزية وحدد الفندق لمراجعة وردية الخزينة." : "Select the property or company workspace and an active property to review the cashier shift."}</div>;

  function openShift() {
    if (!canOperateShift || opened || !actorActive) return;
    if (!currencyMetadata) { setNotice(ar ? "عملة العقار غير محددة أو غير مدعومة." : "Property currency is missing or unsupported."); return; }
    if (folioCurrencyMismatch) { setNotice(ar ? "توجد فواتير بعملة مختلفة عن عملة العقار الحالية؛ تم إيقاف فتح الوردية حتى مراجعة الأرصدة." : "Some folios use a different currency from the current property currency. Shift opening is blocked until balances are reviewed."); return; }
    if (openingPiasters === null || openingPiasters < 0) { setNotice(ar ? "أدخل رصيدًا افتتاحيًا صحيحًا." : "Enter a valid opening float."); return; }
    setOpeningRecord({ id: "SHIFT-" + crypto.randomUUID(), propertyId, currency, openedBy: activeEmployeeId, openedAt: new Date().toISOString(), openingFloatPiasters: openingPiasters });
    setClosedRecord(null);
    setOpeningPaymentIds(payments.map((payment) => payment.id));
    setOpeningPaymentStatuses(getCashierShiftPaymentStatuses(payments));
    setOpened(true); setClosed(false); setNotice(ar ? "تم فتح الوردية في المعاينة فقط؛ ستُحسب الدفعات الجديدة بعد الفتح فقط." : "Preview shift opened; only payments added after opening will be counted.");
  }
  function addDrop() {
    if (!canOperateShift || !actorActive || folioCurrencyMismatch) return;
    if (!opened || closed || dropError || !dropNote.trim() || dropPiasters === null) { setNotice(ar ? "راجع مبلغ التوريد وسببه." : "Check the deposit amount and note."); return; }
    setCashDrops((items) => [...items, { id: "DROP-" + (items.length + 1), amountPiasters: dropPiasters, note: dropNote.trim(), actorId: activeEmployeeId, at: new Date().toISOString() }]);
    setDropAmount(""); setDropNote(""); setNotice(ar ? "أضيف توريد نقدي تجريبي." : "Sample cash deposit added.");
  }
  function addPayout() {
    if (!canOperateShift || !actorActive || folioCurrencyMismatch) return;
    if (!opened || closed || payoutError || !payoutReason.trim() || payoutPiasters === null) { setNotice(ar ? "راجع مبلغ الصرف وسبب الصرف." : "Check the payout amount and reason."); return; }
    setCashPayouts((items) => [...items, { id: "PAY-" + (items.length + 1), amountPiasters: payoutPiasters, note: payoutReason.trim(), actorId: activeEmployeeId, at: new Date().toISOString() }]);
    setPayoutAmount(""); setPayoutReason(""); setNotice(ar ? "أضيف صرف نقدي تجريبي مع السبب." : "Sample cash payout added with a reason.");
  }
  function closeShift() {
    if (!canOperateShift || !actorActive || !openingRecord || !opened || closed || folioCurrencyMismatch) return;
    if (closeError) { setNotice(ar ? "لا يمكن إغلاق الوردية قبل استكمال الجرد وأسباب الفروقات." : "Complete the count and variance explanation before closing."); return; }
    const record = createClosedCashierShift({ opening: openingRecord, propertyId, currency, actorId: activeEmployeeId, at: new Date().toISOString(), payments: shiftCalculationInput.payments, drops: cashDrops, payouts: cashPayouts, refunds: cashRefundMovements, countedClosingCashPiasters: countedPiasters, varianceReason, handoverNote });
    if (!record) { setNotice(ar ? "تعذر تثبيت سجل الإغلاق؛ راجع القيم." : "Unable to freeze shift close; review entered values."); return; }
    setClosedRecord(record); setHistory((items) => [record, ...items]);
    setClosed(true); setNotice(ar ? "تم إغلاق الوردية في المعاينة فقط." : "Shift closed in preview only.");
  }
  function signOff() {
    if (!closedRecord) return;
    const signed = signOffCashierShift({ record: closedRecord, propertyId, currency, role: previewRole, staff, actorId: activeEmployeeId, at: new Date().toISOString(), evidence: signoffEvidence });
    if (!signed) { setNotice(ar ? "يلزم مراجع مستقل ودليل مراجعة." : "Independent reviewer and evidence required."); return; }
    setClosedRecord(signed); setHistory((items) => items.map((item) => item.id === signed.id ? signed : item)); setSignoffEvidence("");
    setNotice(ar ? "تم اعتماد الإغلاق محليًا." : "Shift signed off locally.");
  }
  function startNextShift() {
    if (!canOperateShift || !actorActive || !closed || !closedRecord?.signoff) return;
    setOpeningRecord(null); setClosedRecord(null);
    setOpened(false); setClosed(false); setOpeningPaymentIds([]); setOpeningPaymentStatuses({}); setOpening(defaultMoney(1000)); setCounted(defaultMoney(1000));
    setDropAmount(""); setDropNote(""); setPayoutAmount(""); setPayoutReason("");
    setVarianceReason(""); setHandoverNote(""); setCashDrops([]); setCashPayouts([]);
    setNotice(ar ? "تم تجهيز معاينة وردية جديدة." : "A new preview shift is ready.");
  }

  return <main className="space-y-5" data-testid="cashier-shift-preview">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><Link to="/folios" search={{ folioId: undefined }} className="font-medium text-primary hover:underline">{ar ? "العودة إلى حسابات النزلاء" : "Return to folios"}</Link><span>{ar ? "الموظف الحالي: " : "Current staff actor: "}{actorActive ? activeEmployeeId : "—"} {canAccess("myWork") && <Link to="/my-work" className="text-primary hover:underline">{ar ? "اختيار الموظف" : "Select staff actor"}</Link>}</span></div>
    <header className="rounded-xl border bg-card p-5 md:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar ? "المالية والخزينة" : "Finance & cashiering"}</p><h1 className="mt-2 text-2xl font-semibold">{ar ? "وردية الخزينة والتسوية" : "Cashier shift & reconciliation"}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{ar ? "متابعة نقدية حسابات النزلاء والتوريدات والمصروفات والجرد؛ تحصيلات الشركات لا تدخل هذه المعاينة." : "Track property folio cash receipts, safe deposits, cash payouts and end-of-shift count. Corporate AR collections are not included in this drawer preview."}</p></div><Badge variant="outline">{closed ? (ar ? "مغلقة — معاينة" : "Closed — preview") : opened ? (ar ? "مفتوحة — معاينة" : "Open — preview") : (ar ? "غير مفتوحة" : "Not opened")}</Badge></div><div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "بيانات تجريبية فقط: لا يتم فتح درج نقدية حقيقي أو تسجيل توريد أو صرف أو إغلاق مالي فعلي." : "Sample data only: no physical cash drawer, deposit, payout or financial close is recorded."}</div></header>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Summary icon={Wallet} label={ar ? "الرصيد الافتتاحي" : "Opening float"} value={money(totals.openingFloatPiasters)} />
      <Summary icon={Banknote} label={ar ? "مقبوضات نقدية" : "Cash receipts"} value={money(totals.cashReceiptsPiasters)} />
      <Summary icon={ArrowDownToLine} label={ar ? "توريدات الخزنة" : "Safe deposits"} value={money(totals.cashDropsPiasters)} />
      <Summary icon={ArrowUpFromLine} label={ar ? "مصروفات واستردادات نقدية" : "Cash payouts & refunds"} value={money(totals.cashPayoutsPiasters + totals.cashRefundsPiasters)} />
      <Summary testId="expected-drawer-cash" icon={ClipboardCheck} label={ar ? "النقدية المتوقعة" : "Expected drawer cash"} value={money(totals.expectedClosingCashPiasters)} />
    </section>
    <section className="grid gap-5 lg:grid-cols-2">
      <article className="panel space-y-4 p-5"><div><h2 className="font-semibold">{ar ? "فتح الوردية والحركات النقدية" : "Shift opening & cash movements"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "البطاقة والتحويل والمحفظة لا تدخل درج النقدية." : "Card, bank transfer and wallet tender never enter the cash drawer."}</p></div>
        <Field label={ar ? "الرصيد الافتتاحي (" + currency + ")" : "Opening float (" + currency + ")"}><Input inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} disabled={opened || closed || !currencyMetadata || folioCurrencyMismatch} step={1 / 10 ** minorUnitExponent} /></Field>
        {!opened && <Button onClick={openShift} disabled={!actorActive || !currencyMetadata || folioCurrencyMismatch}>{ar ? "فتح الوردية" : "Open shift"}</Button>}
        {opened && !closed && <div className="space-y-3 rounded-lg border p-3"><h3 className="text-sm font-semibold">{ar ? "توريد نقدي للخزنة" : "Cash deposit to safe"}</h3><Field label={ar ? "المبلغ" : "Amount"}><Input inputMode="decimal" value={dropAmount} onChange={(e) => setDropAmount(e.target.value)} step={1 / 10 ** minorUnitExponent} /></Field><Field label={ar ? "السبب / المرجع" : "Reason / reference"}><Input value={dropNote} onChange={(e) => setDropNote(e.target.value)} /></Field>{dropError && <p className="text-xs text-destructive">{dropError === "exceeds_available" ? (ar ? "المبلغ أكبر من النقدية المتاحة." : "Amount exceeds available cash.") : (ar ? "أدخل مبلغًا صحيحًا." : "Enter a valid amount.")}</p>}<Button size="sm" onClick={addDrop} disabled={!actorActive || folioCurrencyMismatch || !dropAmount.trim() || !dropNote.trim() || Boolean(dropError)}>{ar ? "إضافة توريد" : "Add deposit"}</Button>
          <div className="border-t pt-3"><h3 className="text-sm font-semibold">{ar ? "صرف نقدي من الدرج" : "Cash payout from drawer"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "يجب تسجيل سبب كل صرف؛ لا توجد حدود اعتماد مفترضة." : "Every payout needs a reason; no approval threshold is assumed."}</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><Field label={ar ? "المبلغ" : "Amount"}><Input inputMode="decimal" value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} step={1 / 10 ** (currencyMetadata?.minorUnitExponent ?? 2)} /></Field><Field label={ar ? "سبب الصرف" : "Payout reason"}><Input value={payoutReason} onChange={(e) => setPayoutReason(e.target.value)} /></Field></div>{payoutError && <p className="mt-1 text-xs text-destructive">{payoutError === "exceeds_available" ? (ar ? "المبلغ أكبر من النقدية المتاحة." : "Amount exceeds available cash.") : (ar ? "أدخل مبلغًا صحيحًا." : "Enter a valid amount.")}</p>}<Button size="sm" variant="outline" className="mt-2" onClick={addPayout} disabled={!actorActive || folioCurrencyMismatch || !payoutAmount.trim() || !payoutReason.trim() || Boolean(payoutError)}>{ar ? "تسجيل الصرف" : "Record payout"}</Button></div></div>}
        <div className="rounded-lg bg-muted/40 p-3 text-xs"><p>{ar ? "التحصيل النقدي بالعينة" : "Sample cash receipts"}: <strong>{money(totals.cashReceiptsPiasters)}</strong></p><p className="mt-1">{ar ? "الاستردادات النقدية" : "Cash refunds"}: <strong>{money(totals.cashRefundsPiasters)}</strong></p></div>
      </article>
      <article className="panel space-y-4 p-5"><div><h2 className="font-semibold">{ar ? "جرد وإغلاق الوردية" : "Cash count & shift close"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "يجب تفسير أي عجز أو زيادة قبل الإغلاق." : "Any cash shortage or overage must be explained before close."}</p></div>
        <Field label={ar ? "النقدية المعدودة (" + currency + ")" : "Counted cash (" + currency + ")"}><Input inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} disabled={closed} step={1 / 10 ** minorUnitExponent} /></Field>
        <div className="rounded-lg border p-4"><div className="flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{ar ? "المتوقع في الدرج" : "Expected in drawer"}</span><strong>{money(totals.expectedClosingCashPiasters)}</strong></div><div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{ar ? "الجرد الفعلي" : "Physical count"}</span><strong>{countedPiasters === null ? "—" : money(countedPiasters)}</strong></div><div className="mt-3 border-t pt-3"><div className="flex justify-between gap-3"><span className="font-medium">{ar ? "الفرق" : "Variance"}</span><strong className={variance < 0 ? "text-destructive" : variance > 0 ? "text-emerald-700" : ""}>{totals.variancePiasters === null ? "—" : (variance > 0 ? "+" : "") + money(variance)}</strong></div><p className="mt-1 text-xs text-muted-foreground">{variance < 0 ? (ar ? "عجز نقدي" : "Cash shortage") : variance > 0 ? (ar ? "زيادة نقدية" : "Cash overage") : (ar ? "مطابق للمتوقع" : "Balanced with expected cash")}</p></div></div>
        {variance !== 0 && <Field label={ar ? "سبب فرق الجرد (مطلوب)" : "Variance explanation (required)"}><Input value={varianceReason} disabled={closed} onChange={(e) => setVarianceReason(e.target.value)} /></Field>}
        <Field label={ar ? "ملاحظات التسليم بين أمناء الخزينة" : "Cashier handover notes"}><textarea className="min-h-20 w-full rounded-lg border bg-background px-3 py-2 text-sm" value={handoverNote} onChange={(e) => setHandoverNote(e.target.value)} disabled={closed} /></Field>
        {opened && !closed && <Button onClick={closeShift} disabled={!actorActive || folioCurrencyMismatch || Boolean(closeError)}><LockKeyhole className="me-1 size-4" />{ar ? "إغلاق الوردية (معاينة)" : "Close shift (preview)"}</Button>}
        {closed && closedRecord && !closedRecord.signoff && <div className="space-y-2 rounded-lg border p-3"><p className="text-xs">{ar ? "يلزم اعتماد مدير مستقل عن الفتح والإغلاق قبل بدء وردية جديدة." : "A manager independent of opening and closing must review before the next shift."}</p><Field label={ar ? "دليل مراجعة الإغلاق" : "Shift review evidence"}><Input value={signoffEvidence} onChange={(event) => setSignoffEvidence(event.target.value)} /></Field><Button onClick={signOff} disabled={!canSign || !signoffEvidence.trim()}>{ar ? "اعتماد الإغلاق محليًا" : "Sign off shift locally"}</Button></div>}
        {closed && <Button variant="outline" onClick={startNextShift} disabled={!actorActive || !closedRecord?.signoff}>{ar ? "بدء وردية جديدة" : "Start next shift"}</Button>}
        {closeError && <p className="text-xs text-destructive">{closeError === "variance_reason_required" ? (ar ? "سبب فرق الجرد مطلوب." : "A variance explanation is required.") : closeError === "pending_movement" ? (ar ? "أضف أو امسح الحركة النقدية غير المسجلة قبل الإغلاق." : "Add or clear the unposted cash movement before closing.") : closeError === "cash_shortage" ? (ar ? "النقدية المتوقعة سالبة؛ راجع المرتجعات والتوريدات والمصروفات." : "Expected drawer cash is negative; review refunds, deposits and payouts.") : closeError === "calculation_out_of_range" ? (ar ? "تجاوزت إحدى المجاميع حدود الحساب الآمن؛ راجع مبالغ الحركات." : "A cash total exceeded safe calculation limits; review movement amounts.") : closeError === "invalid_payment_amount" || closeError === "invalid_cash_movement" || closeError === "invalid_opening_float" || closeError === "invalid_count" ? (ar ? "يوجد مبلغ غير صالح في الوردية؛ راجع القيم المدخلة." : "The shift contains an invalid amount; review entered values.") : ar ? "أكمل فتح الوردية والجرد والحركات النقدية أولًا." : "Complete shift opening, count and cash movements first."}</p>}
      </article>
    </section>
    <section className="panel space-y-3 p-5"><h2 className="font-semibold">{ar ? "سجل الحركات النقدية" : "Cash movement log"}</h2>{movements.length ? <div className="divide-y">{movements.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><div><p className="font-medium">{item.direction === "drop" ? (ar ? "توريد للخزنة" : "Safe deposit") : item.direction === "refund" ? (ar ? "استرداد نقدي" : "Cash refund") : (ar ? "صرف نقدي" : "Cash payout")}</p><p className="text-xs text-muted-foreground">{item.note} · {item.id}</p></div><strong>{money(item.amountPiasters)}</strong></div>)}</div> : <p className="text-sm text-muted-foreground">{ar ? "لا توجد حركات مسجلة في هذه الوردية بعد." : "No movements have been recorded for this shift yet."}</p>}{notice && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{notice}</p>}<p className="text-xs text-muted-foreground">{ar ? "ملاحظة التسليم:" : "Handover note:"} {handoverNote || (ar ? "لا توجد." : "None.")}</p></section>
    <section className="panel space-y-3 p-5" data-testid="closed-shift-history"><h2 className="font-semibold">{ar ? "سجل الورديات المغلقة" : "Closed shift history"}</h2>{history.length === 0 && <p className="text-xs text-muted-foreground">{ar ? "لا توجد ورديات مغلقة في هذه الجلسة." : "No closed shifts in this session."}</p>}{history.map((record) => <article key={record.id} className="rounded-lg border p-3 text-xs space-y-1"><p className="break-all font-medium">{record.id}</p><p>{ar ? "فتح بواسطة" : "Opened by"}: {record.openedBy} · {record.openedAt}</p><p>{ar ? "إغلاق بواسطة" : "Closed by"}: {record.closedBy} · {record.closedAt}</p><p>{ar ? "المتوقع" : "Expected"}: {money(record.totals.expectedClosingCashPiasters)} · {ar ? "المعدود" : "Counted"}: {money(record.totals.countedClosingCashPiasters ?? 0)} · {ar ? "الفرق" : "Variance"}: {money(record.totals.variancePiasters ?? 0)}</p>{record.varianceReason && <p>{record.varianceReason}</p>}{record.handoverNote && <p>{record.handoverNote}</p>}<p>{record.signoff ? (ar ? "اعتماد: " : "Signed off by: ") + record.signoff.actorId + " · " + record.signoff.at + " · " + record.signoff.evidence : (ar ? "بانتظار اعتماد مستقل" : "Awaiting independent sign-off")}</p></article>)}</section>
    <section className="grid gap-3 sm:grid-cols-3"><Info title={ar ? "نقدي" : "Cash"} body={ar ? "يدخل الدرج عند الاستلام، وتخصم الاستردادات النقدية." : "Adds to drawer on receipt; cash refunds reduce it."} /><Info title={ar ? "بطاقة POS" : "POS card"} body={ar ? "لا تدخل درج النقدية." : "Excluded from physical drawer cash."} /><Info title={ar ? "تحويل / محفظة" : "Transfer / wallet"} body={ar ? "لا تدخل الدرج؛ تبقى معلقة حتى التحقق." : "Never enters the drawer; pending until verified."} /></section>
    <p className="text-xs text-muted-foreground">{ar ? "وردية تجريبية فقط. الإغلاق الحقيقي يحتاج ربط كل حركة نقدية بالمستخدم والدرج والحساب وسجل تدقيق خادمي." : "Preview only. A real close must link each movement to the cashier, drawer, folio and server-side audit trail."}</p>
  </main>;
}
function Summary({ icon: Icon, label, value, testId }: { icon: typeof Wallet; label: string; value: string; testId?: string }) {
  return <article data-testid={testId} className="panel p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-xl font-semibold tabular-nums">{value}</p></article>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-xs font-medium"><span>{label}</span>{children}</label>;
}
function Info({ title, body }: { title: string; body: string }) {
  return <article className="rounded-xl border p-4"><h3 className="text-sm font-semibold">{title}</h3><p className="mt-2 text-xs text-muted-foreground">{body}</p></article>;
}
