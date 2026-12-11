import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BedDouble, CalendarDays, ClipboardCheck, ConciergeBell, Wallet, Wrench } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/operations")({ component: PropertyOperationsPage });

const destinations = [
  { to: "/rooms", module:"rooms", icon: BedDouble, ar: "الغرف والإقامة", en: "Rooms & accommodation", descriptionAr: "سجل الوحدات وحالات الإشغال والنظافة والصيانة والجرد الفعلي.", descriptionEn: "Physical unit register, occupancy, housekeeping, maintenance and verification." },
  { to: "/reservations", module:"reservations", icon: CalendarDays, ar: "الحجوزات", en: "Reservations", descriptionAr: "البحث عن الإتاحة وإنشاء مسودة الحجز ومراجعة الأسعار والنزلاء.", descriptionEn: "Search availability, prepare booking drafts and review rates and guests." },
  { to: "/front-desk", module:"frontDesk", icon: ClipboardCheck, ar: "الاستقبال", en: "Front desk", descriptionAr: "قوائم الوصول والنزلاء المقيمين والمغادرة من سجل الإقامة المشترك.", descriptionEn: "Arrival, in-house and departure queues from the shared stay register." },
  { to: "/folios", module:"folios", icon: Wallet, ar: "حسابات النزلاء والتحصيل", en: "Guest folios & cashiering", descriptionAr: "مراجعة الحسابات والرسوم والمدفوعات والتحويلات وتسوية التحصيل.", descriptionEn: "Review folios, charges, payments, transfers and cashier settlement." },
  { to: "/housekeeping-operations", module:"housekeeping", icon: ConciergeBell, ar: "التدبير الفندقي", en: "Housekeeping", descriptionAr: "توزيع مهام التنظيف وقوائم التنفيذ والفحص وإعادة التنظيف.", descriptionEn: "Assign cleaning tasks, complete checklists, inspect and request re-cleaning." },
  { to: "/maintenance", module:"maintenance", icon: Wrench, ar: "الصيانة", en: "Maintenance", descriptionAr: "بلاغات الأعطال وأوامر العمل والإسناد ومراجعة الإغلاق.", descriptionEn: "Defect reports, work orders, assignments and closure review." },
] as const;

function PropertyOperationsPage() {
  const { locale } = usePreferences();
  const { workspace,canAccess } = useWorkspace();
  const ar = locale === "ar";

  if (workspace !== "property") {
    return (
      <section className="panel p-6">
        <h1 className="text-xl font-semibold">{ar ? "عمليات الفندق" : "Property operations"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {ar ? "انتقل إلى نطاق فندق محدد لفتح مساحات التشغيل الخاصة به." : "Select a property workspace to open its operational workspaces."}
        </p>
      </section>
    );
  }

  return (
    <main className="min-w-0 space-y-5">
      <PageHeader
        crumb={ar ? "تشغيل الفندق" : "Property operations"}
        title={ar ? "مركز العمليات اليومية" : "Daily operations"}
        subtitle={ar ? "افتح مساحة العمل المتخصصة لكل عملية. كل شاشة تستخدم سجلها المشترك وصلاحياتها بدل عرض أرقام أو سجلات توضيحية منفصلة." : "Open the dedicated workspace for each operation. Each screen uses its shared preview records and access rules instead of a separate illustrative dataset."}
      />
      <section className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {destinations.filter(item=>canAccess(item.module)).map(({ to, icon: Icon, ar: titleAr, en, descriptionAr, descriptionEn }) => (
          <Link
            key={to}
            to={to}
            className="group flex min-w-0 flex-col rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Icon className="size-5 text-foreground" aria-hidden="true" />
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-semibold">{ar ? titleAr : en}</h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{ar ? descriptionAr : descriptionEn}</p>
            <span className="mt-4 text-xs font-medium text-primary">{ar ? "فتح مساحة العمل" : "Open workspace"}</span>
          </Link>
        ))}
      </section>
      <p className="rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground">
        {ar ? "ملاحظة: بعض الوظائف ما زالت معاينة محلية داخل الجلسة. هذه الصفحة مركز تنقل فقط؛ لا تعرض مؤشرات تشغيلية مستقلة أو أرقامًا غير متصلة بسجلات الأقسام." : "Note: some functions remain local in-session previews. This page is a navigation hub only; it does not display separate operational KPIs or disconnected sample records."}
      </p>
    </main>
  );
}
