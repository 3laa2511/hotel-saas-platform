import { extendedFinance } from "@/lib/finance-mode";
import { PayrollPanel } from "./payroll-panel";
import { Link } from "@tanstack/react-router";
import { FinanceAccounts } from "./finance-accounts";
import { OperationalFinance } from "./operational-finance";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";

/** Real finance routes intentionally never fall back to demo datasets or preview roles. */
export function LiveFinanceRoute({
  reports = false,
  folioId,
}: {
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
  if (!token || !scope) {
    return (
      <section className="rounded-xl border bg-card p-6 space-y-3" dir={ar ? "rtl" : "ltr"}>
        <h2 className="font-semibold">
          {ar ? "الحسابات المالية الفعلية" : "Live financial accounts"}
        </h2>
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
      key={scope.companyId + ":" + scope.propertyId}
      scope={scope}
      token={token}
      ar={ar}
    />
  ) : (
    <>
      <OperationalFinance
        folioId={folioId}
        key={scope.companyId + ":" + scope.propertyId}
        scope={scope}
        token={token}
        ar={ar}
      />
      {extendedFinance && (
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
