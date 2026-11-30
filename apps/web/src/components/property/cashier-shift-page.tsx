import { useMemo, useState } from "react";
import { ArrowDownToLine, Banknote, ClipboardCheck, LockKeyhole, Wallet } from "lucide-react";

import { PermissionDenied } from "@/components/states";
import {
  calculateCashierShiftTotals,
  formatPiastersAsEgp,
  parseEgpToPiasters,
  validateCashDrop,
  validateShiftClose,
} from "@/fixtures/cashier-shift-simulation";
import { sampleFolioPayments } from "@/fixtures/folio-simulation";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export function CashierShiftPage() {
  const { locale } = usePreferences();
  const { canAccess, workspace } = useWorkspace();
  const ar = locale === "ar";
  const [opening, setOpening] = useState("1000.00");
  const [cashDrop, setCashDrop] = useState("500.00");
  const [counted, setCounted] = useState("3500.00");
  const [opened, setOpened] = useState(false);
  const [closed, setClosed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [handoverNote, setHandoverNote] = useState("");
  const openingPiasters = parseEgpToPiasters(opening);
  const dropPiasters = parseEgpToPiasters(cashDrop);
  const countedPiasters = parseEgpToPiasters(counted);
  const availableBeforeDrop =
    (openingPiasters ?? 0) +
    sampleFolioPayments
      .filter((payment) => payment.method === "cash" && payment.status === "received_preview")
      .reduce((sum, payment) => sum + payment.amountPiasters, 0);
  const cashDropError = validateCashDrop({
    amountPiasters: dropPiasters,
    availableCashPiasters: availableBeforeDrop,
  });
  const movements = useMemo(
    () =>
      dropPiasters !== null && dropPiasters > 0 && cashDropError === null
        ? [
            {
              id: "DROP-01",
              note: "Sample safe deposit / توريد تجريبي",
              amountPiasters: dropPiasters,
            },
          ]
        : [],
    [dropPiasters, cashDropError],
  );
  const totals = calculateCashierShiftTotals({
    openingFloatPiasters: opened && openingPiasters !== null ? openingPiasters : 0,
    payments: opened ? sampleFolioPayments : [],
    cashDrops: opened ? movements : [],
    countedClosingCashPiasters: countedPiasters,
  });

  if (!canAccess("folios"))
    return (
      <div className="panel p-6">
        <PermissionDenied />
      </div>
    );
  if (workspace !== "property")
    return (
      <div className="panel p-6">
        {ar
          ? "اختر مساحة الفندق لمراجعة وردية الخزينة."
          : "Select the property workspace to review the cashier shift."}
      </div>
    );

  const money = (value: number) => `${formatPiastersAsEgp(value)} ${ar ? "ج.م" : "EGP"}`;
  const closeError =
    validateShiftClose({
      openingFloatPiasters: opened ? openingPiasters : null,
      countedClosingCashPiasters: countedPiasters,
    }) ?? cashDropError;
  const variance = totals.variancePiasters ?? 0;

  function openShift() {
    if (openingPiasters === null) {
      setNotice(ar ? "أدخل رصيد افتتاحي صحيحًا." : "Enter a valid opening float.");
      return;
    }
    setOpened(true);
    setClosed(false);
    setNotice(ar ? "تم فتح الوردية في المعاينة فقط." : "Shift opened in preview only.");
  }

  function startNextShift() {
    setOpened(false);
    setClosed(false);
    setOpening("1000.00");
    setCashDrop("0.00");
    setCounted("3500.00");
    setHandoverNote("");
    setNotice(
      ar
        ? "ابدأ وردية جديدة بعد مراجعة التسليم السابق."
        : "Ready to open a new preview shift after reviewing the previous handover.",
    );
  }

  function closeShift() {
    if (closeError) {
      setNotice(
        ar
          ? "لا يمكن إغلاق الوردية قبل فتحها وإدخال جرد صحيح."
          : "Open the shift and enter a valid cash count before closing.",
      );
      return;
    }
    setClosed(true);
    setNotice(ar ? "تم إغلاق الوردية في المعاينة فقط." : "Shift closed in preview only.");
  }

  return (
    <main className="space-y-5">
      <header className="rounded-xl border bg-card p-5 md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {ar ? "المالية والخزينة" : "Finance & cashiering"}
            </p>
            <h1 className="mt-2 text-2xl font-semibold">
              {ar ? "وردية الخزينة والتسوية" : "Cashier shift & reconciliation"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {ar
                ? "متابعة النقدية الفعلية المتوقعة، التوريد للخزنة، وجرد نهاية الوردية."
                : "Track expected physical cash, safe deposits and the end-of-shift count."}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${closed ? "bg-muted text-muted-foreground" : "bg-emerald-500/10 text-emerald-700"}`}
          >
            {closed
              ? ar
                ? "مغلقة — معاينة"
                : "Closed — preview"
              : opened
                ? ar
                  ? "مفتوحة — معاينة"
                  : "Open — preview"
                : ar
                  ? "غير مفتوحة"
                  : "Not opened"}
          </span>
        </div>
        <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
          {ar
            ? "بيانات تجريبية فقط: لا يتم فتح درج نقدية حقيقي أو تسجيل توريد أو إغلاق مالي فعلي."
            : "Sample data only: no physical cash drawer, safe deposit, or financial close is being recorded."}
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: ar ? "الرصيد الافتتاحي" : "Opening float",
            value: money(totals.openingFloatPiasters),
            icon: Wallet,
          },
          {
            label: ar ? "مقبوضات نقدية" : "Cash receipts",
            value: money(totals.cashReceiptsPiasters),
            icon: Banknote,
          },
          {
            label: ar ? "توريد الخزنة" : "Cash drops",
            value: money(totals.cashDropsPiasters),
            icon: ArrowDownToLine,
          },
          {
            label: ar ? "النقدية المتوقعة" : "Expected drawer cash",
            value: money(totals.expectedClosingCashPiasters),
            icon: ClipboardCheck,
          },
        ].map((item) => (
          <article key={item.label} className="panel p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{item.label}</span>
              <item.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-xl font-semibold tabular-nums">{item.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="panel space-y-4 p-5">
          <div>
            <h2 className="font-semibold">
              {ar ? "فتح الوردية والحركات النقدية" : "Shift opening & cash movements"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {ar
                ? "الرصيد الافتتاحي والتوريد فقط يؤثران على درج النقدية."
                : "Only opening float and cash drops affect drawer cash."}
            </p>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              {ar ? "الرصيد الافتتاحي (ج.م)" : "Opening float (EGP)"}
            </span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              inputMode="decimal"
              value={opening}
              onChange={(event) => setOpening(event.target.value)}
              disabled={closed}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              {ar ? "توريد نقدي للخزنة (ج.م)" : "Cash drop to safe (EGP)"}
            </span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              inputMode="decimal"
              value={cashDrop}
              onChange={(event) => setCashDrop(event.target.value)}
              disabled={closed}
            />
          </label>
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <span>{ar ? "حركة توريد تجريبية" : "Sample safe deposit"}</span>
              <strong>{money(totals.cashDropsPiasters)}</strong>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {cashDropError === "exceeds_available"
                ? ar
                  ? "قيمة التوريد أكبر من النقدية المتاحة."
                  : "Cash drop exceeds available drawer cash."
                : cashDropError
                  ? ar
                    ? "أدخل قيمة توريد صحيحة."
                    : "Enter a valid cash drop amount."
                  : ar
                    ? "لا توجد مدفوعات خارجة أو مرتجعات ضمن هذه المعاينة."
                    : "No cash payouts or refunds are included in this preview."}
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
            onClick={openShift}
            disabled={closed}
          >
            {closed
              ? ar
                ? "بدء وردية جديدة"
                : "Start next shift"
              : ar
                ? "فتح الوردية"
                : "Open shift"}
          </button>
        </article>

        <article className="panel space-y-4 p-5">
          <div>
            <h2 className="font-semibold">
              {ar ? "جرد وإغلاق الوردية" : "Cash count & shift close"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {ar
                ? "أدخل النقدية التي تم عدّها فعليًا لمقارنة الفرق."
                : "Enter the physical cash count to calculate the variance."}
            </p>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              {ar ? "النقدية المعدودة (ج.م)" : "Counted cash (EGP)"}
            </span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              inputMode="decimal"
              value={counted}
              onChange={(event) => setCounted(event.target.value)}
              disabled={closed}
            />
          </label>
          <div className="rounded-lg border p-4">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                {ar ? "المتوقع في الدرج" : "Expected in drawer"}
              </span>
              <strong>{money(totals.expectedClosingCashPiasters)}</strong>
            </div>
            <div className="mt-3 flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                {ar ? "الجرد الفعلي" : "Physical count"}
              </span>
              <strong>{countedPiasters === null ? "—" : money(countedPiasters)}</strong>
            </div>
            <div className="mt-3 border-t pt-3">
              <div className="flex justify-between gap-3">
                <span className="font-medium">{ar ? "الفرق" : "Variance"}</span>
                <strong
                  className={
                    variance < 0 ? "text-destructive" : variance > 0 ? "text-emerald-700" : ""
                  }
                >
                  {totals.variancePiasters === null
                    ? "—"
                    : `${variance > 0 ? "+" : ""}${money(variance)}`}
                </strong>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {variance < 0
                  ? ar
                    ? "عجز نقدي"
                    : "Cash shortage"
                  : variance > 0
                    ? ar
                      ? "زيادة نقدية"
                      : "Cash overage"
                    : ar
                      ? "مطابق للمتوقع"
                      : "Balanced with expected cash"}
              </p>
            </div>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              {ar ? "ملاحظات التسليم بين أمناء الخزينة" : "Cashier handover notes"}
            </span>
            <textarea
              className="min-h-24 w-full rounded-lg border bg-background px-3 py-2"
              value={handoverNote}
              onChange={(event) => setHandoverNote(event.target.value)}
              disabled={closed}
            />
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={closeShift}
            disabled={closed || !opened || closeError !== null}
          >
            <LockKeyhole className="h-4 w-4" />
            {ar ? "إغلاق الوردية (معاينة)" : "Close shift (preview)"}
          </button>
        </article>
      </section>

      <section className="panel p-5">
        <h2 className="font-semibold">
          {ar ? "ما يدخل درج النقدية" : "What counts as drawer cash"}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-muted/50 p-3">
            <strong className="text-sm">{ar ? "نقدي" : "Cash"}</strong>
            <p className="mt-1 text-xs text-muted-foreground">
              {ar ? "يُضاف للمقبوضات عند الاستلام." : "Added to receipts when received."}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <strong className="text-sm">{ar ? "بطاقة POS" : "POS card"}</strong>
            <p className="mt-1 text-xs text-muted-foreground">
              {ar ? "لا يدخل درج النقدية." : "Excluded from the cash drawer."}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <strong className="text-sm">
              {ar ? "تحويل / إنستاباي معلق" : "Pending transfer / Instapay"}
            </strong>
            <p className="mt-1 text-xs text-muted-foreground">
              {ar
                ? "لا يدخل الدرج قبل التحقق والتحصيل النقدي غير وارد."
                : "Excluded until verified; never treated as physical cash."}
            </p>
          </div>
        </div>
        {notice && (
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm" role="status">
            {notice}
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          {ar ? "ملاحظة التسليم محفوظة في هذه المعاينة فقط:" : "Handover note is preview-only:"}{" "}
          {handoverNote || (ar ? "لا توجد ملاحظات." : "No notes.")}
        </p>
      </section>
    </main>
  );
}
