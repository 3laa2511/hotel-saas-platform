import { Wallet, ChartColumn, Receipt, Clock3 } from "lucide-react";
import { extendedFinance } from "@/lib/finance-mode";
import { PayrollPanel } from "./payroll-panel";
import { Link } from "@tanstack/react-router";
import { FinanceAccounts } from "./finance-accounts";
import { OperationalFinance } from "./operational-finance";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";

/** Real finance routes intentionally never fall back to demo datasets or preview roles. */
export function LiveFinanceRoute({
  view = "finance",
  reports = false,
  folioId,
}: {
  view?: "finance" | "shift" | "folios";
  reports?: boolean;
  folioId?: string | undefined;
}) {
  const { token, choices, selected } = useWorkforceSession();
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const active = choices?.items.find((h) => h.property_id === selected);
  const scope = active
    ? { companyId: active.company_id, propertyId: active.property_id }
    : undefined;
  const title = reports
    ? ar
      ? "التقارير"
      : "Reports"
    : view === "shift"
      ? ar
        ? "وردية الصندوق"
        : "Cashier shift"
      : view === "folios"
        ? ar
          ? "حسابات النزلاء"
          : "Guest folios"
        : ar
          ? "الحسابات"
          : "Finance";
  if (!token || !scope) {
    return (
      <section className="meridian-surface space-y-3 p-6" dir={ar ? "rtl" : "ltr"}>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">
          {ar
            ? "سجل الدخول بحساب الشركة أو الموظف المصرح له واختر الفندق. لن تظهر بيانات افتراضية في الحسابات."
            : "Sign in with an authorized company or staff account and select a property. No sample financial records are displayed."}
        </p>
        <Link
          to="/access"
          search={{}}
          className="inline-flex rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm"
        >
          {ar ? "الانتقال إلى تسجيل الدخول" : "Go to sign in"}
        </Link>
      </section>
    );
  }
  return reports && !extendedFinance ? (
    <FinanceAccounts
      reportsOnly
      key={scope.companyId + ":" + scope.propertyId}
      scope={scope}
      token={token}
      ar={ar}
    />
  ) : (
    <>
      <header className="meridian-hero mb-5 flex flex-wrap items-center gap-4 rounded-2xl p-6">
        <span className="meridian-hero-icon grid size-12 place-items-center rounded-xl">{reports ? <ChartColumn /> : view === "shift" ? <Clock3 /> : view === "folios" ? <Receipt /> : <Wallet />}</span>
        <div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-white/80">{active?.property_name}</p></div>
      </header>
      <OperationalFinance
        view={reports ? "reports" : view}
        folioId={folioId}
        key={scope.companyId + ":" + scope.propertyId}
        scope={scope}
        token={token}
        ar={ar}
      />
      {extendedFinance && !reports && view === "finance" && (
        <PayrollPanel
          key={scope.companyId + scope.propertyId}
          scope={scope}
          token={token}
          ar={ar}
        />
      )}
    </>
  );
}
