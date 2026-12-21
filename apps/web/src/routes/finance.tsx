import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/page-header";
import { OperationalFinance } from "@/components/property/operational-finance";
import { PayrollPanel } from "@/components/property/payroll-panel";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";

export const Route = createFileRoute("/finance")({
  head: () => moduleHead("finance"),
  component: FinancePage,
});

function FinancePage() {
  const { locale, t } = usePreferences();
  const { canAccess } = useWorkspace();
  const canManageFunds = canAccess("folios");
  const { token, session } = useWorkforceSession();
  const ar = locale === "ar";

  if (!canAccess("finance")) {
    return <div className="panel p-6"><PermissionDenied /></div>;
  }

  if (!token || !session?.scope.companyId || !session.scope.propertyId) {
    return (
      <main className="mx-auto max-w-4xl space-y-4">
        <PageHeader
          crumb={t.nav.groups.finance}
          title={ar ? "المركز المالي" : "Financial Control Center"}
          subtitle={ar
            ? "يلزم تسجيل الدخول من بوابة الموظفين واختيار الفندق المصرح به لعرض الحسابات والحركات المالية."
            : "Sign in through the staff portal and select an authorized property to view funds and financial movements."}
        />
        <section className="panel p-5">
          <p className="text-sm text-muted-foreground">
            {ar
              ? "لا نعرض بيانات مالية تجريبية هنا. ستظهر الأرصدة والتقارير بعد التحقق من جلسة العمل ونطاق الفندق على الخادم."
              : "No sample financial balances are shown here. Accounts and reports appear only after the server verifies your work session and property scope."}
          </p>
          <Link
            to="/access"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {ar ? "تسجيل الدخول واختيار الفندق" : "Sign in and select property"}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-5">
      <PageHeader
        crumb={t.nav.groups.finance}
        title={ar ? "المركز المالي" : "Financial Control Center"}
        subtitle={ar
          ? "إدارة أرصدة الفندق والصناديق والتحويلات ومصروفات العهدة، ومراجعة التقارير من سجل الحركات الفعلي."
          : "Manage this property's accounts, funds, transfers and petty-cash expenses, with reports derived from persisted financial movements."}
      />
      {canManageFunds && <OperationalFinance scope={session.scope} token={token} ar={ar} />}
      <PayrollPanel scope={session.scope} token={token} ar={ar} />
    </main>
  );
}
