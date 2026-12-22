import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  Hotel,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/platform-control")({
  head: () => moduleHead("platformControl"),
  component: PlatformControlPage,
});

function StatusCard({
  icon: Icon,
  title,
  description,
  status,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  status: string;
}) {
  return (
    <article className="panel min-w-0 space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <Badge variant="outline">{status}</Badge>
      </div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="text-xs leading-5 text-muted-foreground">{description}</p>
    </article>
  );
}

function PlatformControlPage() {
  const { locale } = usePreferences();
  const { canAccess, workspace } = useWorkspace();
  const ar = locale === "ar";

  if (workspace !== "platform" || !canAccess("platformControl")) {
    return (
      <div className="panel">
        <PermissionDenied />
      </div>
    );
  }

  const unavailable = ar ? "غير متصل" : "Not connected";

  return (
    <div className="space-y-5">
      <PageHeader
        crumb={ar ? "إدارة المنصة" : "Platform control"}
        title={ar ? "مركز التحكم بالمنصة" : "Platform Control Plane"}
        subtitle={
          ar
            ? "إدارة الشركات المستقلة والفنادق التابعة والمستقلة من خلال بيانات موثوقة ونطاقات معزولة."
            : "Govern company tenants and independent hotels using authoritative data and isolated tenant scopes."
        }
        meta={
          <Badge variant="outline">
            {ar ? "بانتظار ربط الخادم المعتمد" : "Awaiting approved server integration"}
          </Badge>
        }
      />

      <section className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            {ar ? "لا توجد بيانات منصة مباشرة متاحة" : "Live platform data is unavailable"}
          </p>
          <p className="leading-6 text-muted-foreground">
            {ar
              ? "أزلنا سجلات الشركات والفنادق والأرقام التوضيحية من هذه الشاشة حتى لا تظهر كأنها بيانات حقيقية. مسار الخادم الحالي يعتمد على Supabase، وهو غير مسموح به في نطاق الاستعادة. لن تُعرض بيانات أو تُنفذ تغييرات حتى يُعتمد بديل آمن للمصادقة والاتصال بقاعدة البيانات."
              : "Illustrative company, hotel and metric records have been removed so they cannot be mistaken for live data. The current server path depends on Supabase, which is not permitted for this recovery. No records or mutations will be shown until a permitted identity and database connection design is approved."}
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          icon={Building2}
          title={ar ? "سجل الشركات والعملاء" : "Company tenant registry"}
          description={ar ? "لا توجد قراءة موثقة من مصدر بيانات معتمد." : "No verified read from an approved data source."}
          status={unavailable}
        />
        <StatusCard
          icon={Hotel}
          title={ar ? "الفنادق المستقلة والتابعة" : "Independent and managed hotels"}
          description={ar ? "نموذج المستأجر المستقل يحتاج إلى استكمال قبل العرض." : "The independent-hotel tenant model must be completed before it can be displayed."}
          status={unavailable}
        />
        <StatusCard
          icon={Users}
          title={ar ? "مديرو الشركات والفنادق" : "Company and hotel managers"}
          description={ar ? "لا توجد جلسة وهوية موثقتان في هذه الشاشة." : "No authenticated identity or session is available to this screen."}
          status={unavailable}
        />
        <StatusCard
          icon={ClipboardList}
          title={ar ? "الدعم وسجل التدقيق" : "Support and audit"}
          description={ar ? "لن تُعرض أحداث أو طلبات دعم تجريبية." : "No sample support requests or audit events are displayed."}
          status={unavailable}
        />
      </section>

      <section className="panel space-y-3 p-4 md:p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="font-semibold">
            {ar ? "متطلبات التفعيل الآمن" : "Requirements before activation"}
          </h2>
        </div>
        <ol className="list-decimal space-y-2 ps-5 text-sm leading-6 text-muted-foreground">
          <li>
            {ar
              ? "اعتماد بديل للمصادقة والجلسات واتصال PostgreSQL دون Supabase."
              : "Approve a non-Supabase identity/session design and PostgreSQL connection path."}
          </li>
          <li>
            {ar
              ? "إنشاء نموذج مستأجر يدعم شركة متعددة الفنادق وفندقًا مستقلًا دون سجل أب غير حقيقي."
              : "Establish a tenant model for multi-property companies and independent hotels without a fictitious parent record."}
          </li>
          <li>
            {ar
              ? "فرض صلاحيات المنصة والشركة والفندق والموظف والنزيل داخل الخادم واختبار العزل."
              : "Enforce platform, tenant, property, staff and guest authorization on the server and test isolation."}
          </li>
        </ol>
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <Link
            to="/accommodation-setup"
            className="inline-flex h-9 items-center rounded-md border border-input bg-card px-3 text-xs font-medium transition-colors hover:bg-accent"
          >
            {ar ? "فتح شاشة إعداد الإقامة (معاينة)" : "Open accommodation setup (preview)"}
          </Link>
          <p className="text-xs text-muted-foreground">
            {ar
              ? "هذه الشاشة تستخدم معاينة الدور المحلية لأغراض العرض فقط؛ لا تمنح صلاحية فعلية."
              : "This page still uses local role preview for display only; it grants no real authority."}
          </p>
        </div>
      </section>
    </div>
  );
}
