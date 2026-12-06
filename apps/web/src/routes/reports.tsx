import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Banknote, BedDouble, CalendarCheck, CalendarDays, ClipboardCheck, CreditCard, DoorOpen, Download, FileBarChart, Gauge, Printer, ReceiptText, UserX, Wrench, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { reportsQueryOptions } from "@/services/reports";
import { buildReportsCsv } from "@/services/report-export";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { formatMinorUnits } from "@/fixtures/money";

export const Route = createFileRoute("/reports")({
  head: () => moduleHead("reports"),
  component: ReportsPage,
});

function money(minorUnits: number, locale: "ar" | "en", currency: string) {
  return formatMinorUnits(minorUnits, currency, locale);
}

function Metric({ label, value, icon: Icon, detail }: {
  label: string; value: string; icon: LucideIcon; detail?: string;
}) {
  return (
    <article className="panel min-w-0 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4 shrink-0 text-muted-foreground" />
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
    </article>
  );
}

function getDefaultReportRange(timeZone?: string) {
  const today = getPropertyLocalDate(new Date(), timeZone);
  const start = new Date(today + "T00:00:00.000Z");
  start.setUTCDate(start.getUTCDate() - 6);
  return { from: start.toISOString().slice(0, 10), to: today };
}

function ReportsPage() {
  const { t, locale } = usePreferences();
  const { canAccess, workspace, propertyId, property } = useWorkspace();
  const reportsAllowed = canAccess("reports");
  const ar = locale === "ar";
  const defaultRange = getDefaultReportRange(property?.timeZone);
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [exportNotice, setExportNotice] = useState("");
  useEffect(() => {
    const range = getDefaultReportRange(property?.timeZone);
    setFromDate(range.from); setToDate(range.to); setExportNotice("");
  }, [propertyId, property?.timeZone]);

  const reportsQuery = useQuery({ ...reportsQueryOptions({ propertyId, fromDate, toDate }), enabled: reportsAllowed });
  if (!reportsAllowed) return <div className="panel"><PermissionDenied /></div>;
  if (reportsQuery.isPending) return <div className="panel p-6 text-sm text-muted-foreground">{ar ? "جارٍ تجهيز التقارير..." : "Preparing reports..."}</div>;
  if (reportsQuery.isError || !reportsQuery.data) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد تقارير تشغيلية لهذا العقار" : "No operational reports for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "لن نعرض أرقام الإشغال أو التحصيل الخاصة بعقار آخر." : "Reports from another property are never displayed in this property context."}</p></div>;

  const { operations, finance, movement } = reportsQuery.data;
  const financeCurrencyMatches = finance.currency === property?.currency;
  const fmt = (amount: number) => financeCurrencyMatches ? money(amount, locale, finance.currency) : "—";
  const percent = (operations.occupancyBasisPoints / 100).toLocaleString(ar ? "ar-EG" : "en-EG", { maximumFractionDigits: 1 }) + "%";
  const paymentNames = ar ? ["نقدي", "بطاقة / POS", "تحويل بنكي", "إنستاباي / محفظة"] : ["Cash", "Card / POS", "Bank transfer", "Instapay / wallet"];
  const exportCsv = () => {
    try {
      const csv = buildReportsCsv({ snapshot: reportsQuery.data!, propertyId, fromDate, toDate, financeCurrencyMatches });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "hotel-report-" + propertyId.replace(/[^a-zA-Z0-9-]/g, "-") + "-" + fromDate + "-" + toDate + ".csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setExportNotice(ar ? "تم تجهيز ملف CSV من بيانات المعاينة." : "CSV export created from preview data.");
    } catch (error) {
      setExportNotice(ar ? "تعذر تصدير التقرير: " + (error instanceof Error ? error.message : String(error)) : "Report export failed: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const housekeepingNames = ar
    ? [["نظيفة", operations.housekeeping.clean], ["متسخة", operations.housekeeping.dirty], ["تحت الفحص", operations.housekeeping.inspection], ["قيد التنظيف", operations.housekeeping.inProgress]] as const
    : [["Clean", operations.housekeeping.clean], ["Dirty", operations.housekeeping.dirty], ["Inspection", operations.housekeeping.inspection], ["In progress", operations.housekeeping.inProgress]] as const;

  return (
    <>
      <PageHeader crumb={t.nav.modules.reports} title={ar ? "تقارير التشغيل والمالية" : "Operations & finance reports"}
        subtitle={ar ? "لقطة توضيحية لمؤشرات الغرف والتحصيل وتسوية الخزينة." : "An illustrative snapshot of rooms, collections and cashier reconciliation."} />
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm">
        <AlertTriangle className="size-4 shrink-0 text-amber-600" />
        <strong>{ar ? "بيانات تجريبية وليست تقارير فعلية." : "Sample data — not live reporting."}</strong>
        <span className="text-muted-foreground">{ar ? "مصدرها بيانات الغرف والفاتورة والوردية التجريبية." : "Derived from sample rooms, folio and cashier fixtures."}</span>
      </div>
      {workspace !== "property" ? (
        <div className="mb-5 rounded-xl border p-4 text-sm text-muted-foreground">
          {ar ? "المعاينة تخص عقارًا تجريبيًا واحدًا فقط؛ تقارير المحفظة تحتاج بيانات ونطاقات متعددة العقارات من الخادم." : "This preview covers one sample property only. Portfolio reports require server-backed multi-property data and scopes."}
        </div>
      ) : null}

      <section className="mb-7 space-y-3">
        <div className="flex items-center gap-2"><Gauge className="size-5" /><h2 className="text-lg font-semibold">{ar ? "مؤشرات التشغيل" : "Operations snapshot"}</h2></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label={ar ? "إجمالي الغرف" : "Total rooms"} value={String(operations.totalRooms)} icon={BedDouble} detail={ar ? "الغرف المدرجة في العينة" : "Rooms in sample inventory"} />
          <Metric label={ar ? "الإشغال" : "Occupancy"} value={percent} icon={Gauge} detail={ar ? operations.occupiedRooms + " مشغولة من " + operations.totalRooms : operations.occupiedRooms + " occupied of " + operations.totalRooms} />
          <Metric label={ar ? "الغرف الشاغرة" : "Vacant rooms"} value={String(operations.vacantRooms)} icon={BedDouble} detail={ar ? operations.blockedRooms + " غرف محجوبة" : operations.blockedRooms + " blocked rooms"} />
          <Metric label={ar ? "غرف خارج الخدمة" : "Out of order"} value={String(operations.maintenance.outOfOrder)} icon={Wrench} detail={ar ? operations.maintenance.reported + " بلاغات صيانة" : operations.maintenance.reported + " reported issues"} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="panel p-4">
            <h3 className="mb-3 font-semibold">{ar ? "حالة التدبير الفندقي" : "Housekeeping status"}</h3>
            <div className="space-y-3">
              {housekeepingNames.map(([label, count]) => (
                <div key={label}>
                  <div className="mb-1 flex justify-between gap-3 text-sm"><span>{label}</span><strong className="tabular-nums">{count}</strong></div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: operations.totalRooms ? (count / operations.totalRooms) * 100 + "%" : "0%" }} /></div>
                </div>
              ))}
            </div>
          </article>
          <article className="panel p-4">
            <h3 className="mb-3 font-semibold">{ar ? "حالة الصيانة" : "Maintenance status"}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/50 p-3"><Wrench className="mb-2 size-4 text-muted-foreground" /><p className="text-2xl font-semibold tabular-nums">{operations.maintenance.reported}</p><p className="text-sm text-muted-foreground">{ar ? "بلاغات مسجلة" : "Reported issues"}</p></div>
              <div className="rounded-lg bg-muted/50 p-3"><AlertTriangle className="mb-2 size-4 text-muted-foreground" /><p className="text-2xl font-semibold tabular-nums">{operations.maintenance.outOfOrder}</p><p className="text-sm text-muted-foreground">{ar ? "غرف خارج الخدمة" : "Out of order rooms"}</p></div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{ar ? "الأرقام محسوبة من بيانات الغرف التجريبية فقط." : "Counts are derived from sample room records only."}</p>
          </article>
        </div>
      </section>


      <section className="mb-7 space-y-3">
        <div className="flex items-center gap-2"><CalendarDays className="size-5" /><h2 className="text-lg font-semibold">{ar ? "حركة الحجوزات اليومية" : "Daily reservation movement"}</h2></div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">
          {ar ? "تقرير تجريبي. الإلغاء وعدم الحضور يُنسبان إلى تاريخ الوصول المخطط، والمغادرة تُحسب فقط للإقامة التي بدأت بالفعل." : "Sample report. Cancellations and no-shows are attributed to the planned arrival date; departures count only stays already checked in."}
        </div>
        <div className="panel flex flex-wrap items-end gap-3 p-4">
          <label className="grid gap-1 text-xs text-muted-foreground">{ar ? "من تاريخ" : "From date"}
            <input aria-label={ar ? "من تاريخ" : "From date"} type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); if (event.target.value > toDate) setToDate(event.target.value); }} className="h-10 rounded-lg border bg-background px-3 text-sm text-foreground" />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">{ar ? "إلى تاريخ" : "To date"}
            <input aria-label={ar ? "إلى تاريخ" : "To date"} type="date" value={toDate} min={fromDate} onChange={(event) => setToDate(event.target.value)} className="h-10 rounded-lg border bg-background px-3 text-sm text-foreground" />
          </label>
          <p className="text-xs text-muted-foreground">{ar ? "الفترة شاملة ليومي البداية والنهاية." : "The selected range includes both start and end dates."}</p>
          <div className="ms-auto flex flex-wrap gap-2"><button type="button" onClick={exportCsv} disabled={!movement.validRange || reportsQuery.isFetching} className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm disabled:opacity-50"><Download className="size-4"/>{ar ? "تصدير CSV" : "Export CSV"}</button><button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm"><Printer className="size-4"/>{ar ? "طباعة" : "Print"}</button></div>
        </div>
        {!movement.validRange ? (
          <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{ar ? "نطاق التاريخ غير صالح. اختر تاريخًا صحيحًا، وتأكد أن تاريخ النهاية لا يسبق البداية." : "Invalid date range. Choose valid dates and ensure the end date is not before the start date."}</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label={ar ? "وصول مؤكد" : "Confirmed arrivals"} value={String(movement.totals.arrivals)} icon={CalendarCheck} />
              <Metric label={ar ? "مغادرات" : "Departures"} value={String(movement.totals.departures)} icon={DoorOpen} />
              <Metric label={ar ? "إلغاءات" : "Cancellations"} value={String(movement.totals.cancellations)} icon={XCircle} />
              <Metric label={ar ? "عدم حضور" : "No-shows"} value={String(movement.totals.noShows)} icon={UserX} />
            </div>
            <div className="panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead className="bg-muted/50 text-start text-xs text-muted-foreground"><tr>
                    <th className="p-3 text-start font-medium">{ar ? "التاريخ" : "Date"}</th>
                    <th className="p-3 text-end font-medium">{ar ? "الوصول" : "Arrivals"}</th>
                    <th className="p-3 text-end font-medium">{ar ? "المغادرة" : "Departures"}</th>
                    <th className="p-3 text-end font-medium">{ar ? "الإلغاء" : "Cancelled"}</th>
                    <th className="p-3 text-end font-medium">{ar ? "عدم الحضور" : "No-show"}</th>
                  </tr></thead>
                  <tbody>{movement.dailyRows.map((row) => <tr key={row.date} className="border-t">
                    <td className="p-3 font-medium tabular-nums">{row.date}</td>
                    <td className="p-3 text-end tabular-nums">{row.arrivals}</td>
                    <td className="p-3 text-end tabular-nums">{row.departures}</td>
                    <td className="p-3 text-end tabular-nums">{row.cancellations}</td>
                    <td className="p-3 text-end tabular-nums">{row.noShows}</td>
                  </tr>)}</tbody>
                  <tfoot className="border-t bg-muted/30 font-semibold"><tr>
                    <td className="p-3">{ar ? "الإجمالي" : "Total"}</td>
                    <td className="p-3 text-end tabular-nums">{movement.totals.arrivals}</td>
                    <td className="p-3 text-end tabular-nums">{movement.totals.departures}</td>
                    <td className="p-3 text-end tabular-nums">{movement.totals.cancellations}</td>
                    <td className="p-3 text-end tabular-nums">{movement.totals.noShows}</td>
                  </tr></tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2"><FileBarChart className="size-5" /><h2 className="text-lg font-semibold">{ar ? "ملخص المالية والتحصيل" : "Finance & collections"}</h2></div>
        {!financeCurrencyMatches && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-xs text-destructive">{ar ? "عملة بيانات التقرير " + (finance.currency || "غير محددة") + " لا تطابق عملة العقار " + (property?.currency ?? "—") + ". تم إخفاء الإجماليات بدل إعادة تفسيرها بعملة مختلفة." : "Report source currency " + (finance.currency || "not configured") + " does not match the property currency " + (property?.currency ?? "—") + ". Totals are hidden rather than reinterpreted in another currency."}</p>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Metric label={ar ? "إجمالي بنود الفاتورة" : "Folio charges total"} value={fmt(finance.chargesPiasters)} icon={ReceiptText} detail={ar ? "إقامة وخدمات ورسوم وضرائب وخصومات" : "Room, services, fees, taxes and discounts"} />
          <Metric label={ar ? "المبالغ المحصلة" : "Collected"} value={fmt(finance.collectedPiasters)} icon={Banknote} detail={ar ? "نقدي وبطاقة مستلمة في العينة" : "Received cash and POS in sample"} />
          <Metric label={ar ? "الرصيد المستحق" : "Balance due"} value={fmt(finance.balanceDuePiasters)} icon={ReceiptText} detail={ar ? "الإجمالي ناقص التحصيل المستلم" : "Total charges less received collections"} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="panel p-4">
            <div className="mb-3 flex items-center gap-2"><CreditCard className="size-4" /><h3 className="font-semibold">{ar ? "التحصيل حسب وسيلة الدفع" : "Collections by payment method"}</h3></div>
            <div className="space-y-3">
              {finance.paymentMix.map((item, index) => (
                <div key={item.method} className="flex items-center justify-between gap-3 border-b pb-2 last:border-0">
                  <div><p className="text-sm font-medium">{paymentNames[index]}</p><p className="text-xs text-muted-foreground">{ar ? "تحصيل مستلم في المعاينة فقط" : "Received in preview only"}</p></div>
                  <strong className="tabular-nums">{fmt(item.amountPiasters)}</strong>
                </div>
              ))}
            </div>
          </article>
          <article className="panel p-4">
            <div className="mb-3 flex items-center gap-2"><ClipboardCheck className="size-4" /><h3 className="font-semibold">{ar ? "تسوية وردية الخزينة" : "Cashier shift reconciliation"}</h3></div>
            <div className="space-y-2 text-sm">
              {[
                [ar ? "العهدة الافتتاحية" : "Opening float", finance.shift.openingFloatPiasters],
                [ar ? "مقبوضات نقدية" : "Cash receipts", finance.shift.cashReceiptsPiasters],
                [ar ? "توريد للخزنة" : "Safe deposits", -finance.shift.cashDropsPiasters],
                [ar ? "النقدية المتوقعة" : "Expected closing cash", finance.shift.expectedClosingCashPiasters],
                [ar ? "الجرد الفعلي" : "Counted closing cash", finance.shift.countedClosingCashPiasters ?? 0],
              ].map(([label, amount]) => <div key={String(label)} className="flex justify-between gap-3 border-b pb-2 last:border-0"><span className="text-muted-foreground">{label}</span><strong className="tabular-nums">{fmt(Number(amount))}</strong></div>)}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 p-3"><span className="font-medium">{ar ? "فرق الجرد" : "Cash variance"}</span><strong className="tabular-nums">{fmt(finance.shift.variancePiasters ?? 0)}</strong></div>
            <p className="mt-2 text-xs text-muted-foreground">{ar ? "فرق صفري في المثال؛ لا يمثل إغلاقًا ماليًا حقيقيًا." : "Zero variance in this example; not a real financial close."}</p>
          </article>
        </div>
      </section>
      {exportNotice && <p role="status" className="mt-3 text-xs text-muted-foreground">{exportNotice}</p>}
      <p className="mt-6 text-xs text-muted-foreground">{ar ? "لا يوجد تجميع متعدد العقارات أو اتصال بقاعدة البيانات. حركة الحجوزات فقط تتأثر بالفترة المحددة؛ بقية المؤشرات ما زالت بيانات عينة. لا تستخدم هذه الأرقام لاتخاذ قرارات فعلية." : "Multi-property aggregation and database queries are not implemented. Only reservation movement responds to the selected dates; other metrics remain sample data. Do not use these figures for real decisions."}</p>
    </>
  );
}
