import type { ComparisonRow } from "../../lib/pi04-procurement.mjs";

type Props = {
  rows: readonly ComparisonRow[];
  supplierNames: Readonly<Record<string, string>>;
  language: "ar" | "en";
};

/**
 * Presentational only. Mount inside an authenticated procurement register after
 * server-side scope, supplier eligibility and policy checks are implemented.
 * No demo fallback and no financial mutations.
 */
export function Pi04QuotationComparison({ rows, supplierNames, language }: Props) {
  const ar = language === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const currency = rows[0]?.totals.currency;
  const comparable = rows.every((row) => row.totals.currency === currency);
  return (
    <section dir={ar ? "rtl" : "ltr"} className="space-y-4 rounded-xl border bg-card p-4 md:p-6">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">{t("Quotation comparison", "مقارنة عروض الأسعار")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("Amounts are shown in exact currency minor units. Comparison is not approval.",
            "المبالغ معروضة بالوحدات الصغرى الدقيقة للعملة. المقارنة لا تُعد اعتمادًا.")}
        </p>
      </header>
      {!comparable ? (
        <p role="alert" className="text-sm text-destructive">
          {t("Different currencies cannot be compared.", "لا يمكن مقارنة عملات مختلفة.")}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("No comparable offers.", "لا توجد عروض قابلة للمقارنة.")}</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map(({ offer, totals }) => (
            <article key={offer.id} className="min-w-0 space-y-3 rounded-lg border p-4">
              <h3 className="break-words font-medium">{supplierNames[offer.supplierId] ?? offer.supplierId}</h3>
              <div className="break-all text-xl font-semibold tabular-nums" dir="ltr">
                {totals.totalMinor} {totals.currency}
              </div>
              <dl className="space-y-2 text-sm">
                {[
                  [t("Net", "الصافي"), totals.netMinor],
                  [t("Discount", "الخصم"), totals.discountMinor],
                  [t("Tax", "الضريبة"), totals.taxMinor],
                  [t("Delivery charge", "تكلفة التوريد"), totals.deliveryMinor],
                  [t("Lead time (days)", "مدة التوريد (أيام)"), offer.deliveryDays],
                  [t("Quality (out of 100)", "الجودة (من 100)"), offer.qualityScore],
                  [t("Quality evidence", "دليل الجودة"), offer.qualityEvidence],
                  [t("Payment terms", "شروط الدفع"), offer.paymentTerms],
                  [t("Delivery terms", "شروط التسليم"), offer.deliveryTerms],
                  [t("Valid until", "صالح حتى"), offer.validUntil],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-2 gap-2 border-b pb-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
