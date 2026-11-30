import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle, ArrowUpRight, Building2, CalendarClock, CheckCircle2, Clock3,
  FileClock, KeyRound, Layers3, LockKeyhole, Search, ShieldCheck, Users,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/platform-control")({
  head: () => moduleHead("platformControl"),
  component: PlatformControlPage,
});

type CompanyStatus = "Rollout" | "Provisioning";
type SupportStatus = "Pending review" | "Expired" | "Not granted";

const companies = [
  {
    id: "COMP-DEMO-001",
    name: "شركة تشغيل الفنادق",
    nameEn: "Hotel Operating Company",
    model: "Single operating company",
    properties: 1,
    status: "Rollout" as CompanyStatus,
    note: "عميل التشغيل الأول — بيانات توضيحية",
  },
];

const properties = [
  { id: "PROP-DEMO-001", name: "الفندق التجريبي", nameEn: "Pilot Property", company: "COMP-DEMO-001", category: "Hotel", status: "Not activated" },
];

const entitlements = [
  { key: "properties", ar: "الفنادق / العقارات", en: "Properties", value: "قابل للتهيئة", valueEn: "Configurable", scope: "Company", note: "تجهيز الفندق الأول ثم التوسع للمحفظة" },
  { key: "rooms", ar: "الغرف والوحدات والأسرّة", en: "Rooms, units & beds", value: "قابل للتهيئة", valueEn: "Configurable", scope: "Property", note: "حسب فئة العقار وطبيعة تشغيله" },
  { key: "users", ar: "مقاعد المستخدمين", en: "User seats", value: "غير محدد تجاريًا", valueEn: "No commercial cap approved", scope: "Company", note: "لا تفرض حدودًا مؤقتة أثناء التجهيز" },
  { key: "employees", ar: "ملفات الموظفين", en: "Employee records", value: "تُتبع منفصلة", valueEn: "Tracked separately", scope: "Company", note: "ملف الموظف لا يساوي حساب دخول" },
  { key: "modules", ar: "الوحدات والخصائص", en: "Modules & features", value: "حسب نطاق التنفيذ", valueEn: "Implementation scope", scope: "Company / Property", note: "تفعيل صريح حسب احتياج التشغيل" },
  { key: "technical", ar: "التخزين والتكاملات وواجهات API", en: "Storage, integrations & API", value: "لم تحدد حصص", valueEn: "Quotas not defined", scope: "Platform", note: "لا توجد حصص تجارية معتمدة" },
];

const supportRequests: { id: string; requester: string; scope: string; purpose: string; duration: string; status: SupportStatus }[] = [
  { id: "SUP-DEMO-001", requester: "فريق الدعم — مثال", scope: "Pilot Property", purpose: "مراجعة مشكلة تشغيلية", duration: "30 minutes requested", status: "Pending review" },
];

const auditEvents = [
  { id: "AUD-DEMO-001", time: "2026-12-01 09:30", actor: "Platform Super Admin (sample)", action: "Company provisioning reviewed", scope: "COMP-DEMO-001", reason: "Initial rollout preparation", change: "No persisted change" },
  { id: "AUD-DEMO-002", time: "2026-12-01 09:10", actor: "Platform Super Admin (sample)", action: "Trial policy inspected", scope: "Platform policy", reason: "Confirm evaluation timeline", change: "14 days + 7 days grace; no automatic lockout" },
  { id: "AUD-DEMO-003", time: "2026-11-30 16:45", actor: "Platform Super Admin (sample)", action: "Support access request reviewed", scope: "Pilot Property", reason: "Least-privilege support workflow", change: "Access not granted" },
];

function Metric({ icon: Icon, label, value, detail }: { icon: typeof Building2; label: string; value: string; detail: string }) {
  return (
    <article className="panel min-w-0 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4 shrink-0 text-muted-foreground" />
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}

function PlatformControlPage() {
  const { locale } = usePreferences();
  const { canAccess, workspace } = useWorkspace();
  const [companyQuery, setCompanyQuery] = useState("");
  const ar = locale === "ar";

  if (workspace !== "platform" || !canAccess("platformControl")) {
    return <div className="panel"><PermissionDenied /></div>;
  }

  const filteredCompanies = useMemo(() => {
    const query = companyQuery.trim().toLocaleLowerCase();
    if (!query) return companies;
    return companies.filter((company) =>
      [company.id, company.name, company.nameEn].some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }, [companyQuery]);

  const status = (value: string) => (
    <Badge variant="outline" className="whitespace-nowrap">{value}</Badge>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        crumb={ar ? "إدارة المنصة" : "Platform control"}
        title={ar ? "مركز التحكم بالمنصة" : "Platform Control Plane"}
        subtitle={ar
          ? "إدارة دورة حياة شركة التشغيل والفنادق التابعة لها، وسياسات التجربة والاستحقاقات والدعم والتدقيق."
          : "Govern the operating company and its properties, evaluation policy, entitlements, support access and platform audit."}
        meta={<Badge variant="outline">{ar ? "معاينة ببيانات تجريبية" : "Sample-data preview"}</Badge>}
      />

      <div className="flex flex-wrap items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">{ar ? "لا توجد تغييرات تشغيلية أو تجارية فعلية" : "No live operational or commercial changes"}</p>
          <p className="mt-1 text-muted-foreground">
            {ar
              ? "هذه شاشة إدارة توضيحية. لا تنشئ شركات أو تمنح وصول دعم أو تعدل الاستحقاقات أو تبدأ مؤقت التجربة أو تصدر فواتير أو توقف الخدمة."
              : "This is an illustrative admin screen. It does not create companies, grant support access, change entitlements, start a trial clock, invoice or suspend service."}
          </p>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Building2} label={ar ? "شركات التشغيل" : "Operating companies"} value="1" detail={ar ? "سجل عميل توضيحي" : "One illustrative customer record"} />
        <Metric icon={Layers3} label={ar ? "الفنادق التابعة" : "Managed properties"} value="1" detail={ar ? "فندق تجريبي غير مفعل" : "One pilot property, not activated"} />
        <Metric icon={CalendarClock} label={ar ? "سياسة التقييم" : "Evaluation policy"} value={ar ? "14 + 7 يومًا" : "14 + 7 days"} detail={ar ? "تجربة + سماح، دون إيقاف تلقائي" : "Trial + grace, no automatic lockout"} />
        <Metric icon={ShieldCheck} label={ar ? "وصول الدعم" : "Support access"} value="0" detail={ar ? "لا توجد صلاحيات دعم ممنوحة" : "No support grants active"} />
      </section>

      <section className="panel space-y-4 p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">{ar ? "دورة التجربة والاستمرارية" : "Trial lifecycle & service continuity"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{ar ? "تبدأ المدة عند تفعيل أول فندق للشركة، وليس عند إنشاء السجل." : "The clock starts when the company's first property is activated, not when the company record is created."}</p>
          </div>
          {status(ar ? "لم تبدأ" : "Not started")}
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
          <TimelineStep number="01" title={ar ? "تفعيل أول فندق" : "First property activation"} detail={ar ? "نقطة بدء احتساب المدة" : "Evaluation clock start event"} />
          <ArrowUpRight className="hidden size-5 text-muted-foreground md:block" />
          <TimelineStep number="14" title={ar ? "فترة التجربة" : "Trial period"} detail={ar ? "14 يومًا افتراضيًا" : "14 days by default"} />
          <ArrowUpRight className="hidden size-5 text-muted-foreground md:block" />
          <TimelineStep number="07" title={ar ? "فترة السماح" : "Grace period"} detail={ar ? "7 أيام إضافية" : "7 additional days"} />
        </div>
        <div className="grid gap-2 rounded-lg border bg-muted/30 p-3 text-sm md:grid-cols-2">
          <p>{ar ? "صلاحيات Super Admin: تمديد أو إيقاف أو إعفاء أو تجاوز المدة، مع تسجيل السبب." : "Super Admin may extend, pause, waive or override the timeline, with a recorded reason."}</p>
          <p className="font-medium text-foreground">{ar ? "لا يوجد إيقاف تلقائي أو فوترة أو تحويل لمدفوعات قبل اعتماد الاتفاق التجاري." : "No automatic suspension, billing or paid conversion before commercial approval."}</p>
        </div>
      </section>

      <Tabs defaultValue="companies" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="companies">{ar ? "الشركات والفنادق" : "Companies & properties"}</TabsTrigger>
          <TabsTrigger value="entitlements">{ar ? "الاستحقاقات والحدود" : "Entitlements & limits"}</TabsTrigger>
          <TabsTrigger value="support">{ar ? "وصول الدعم" : "Support access"}</TabsTrigger>
          <TabsTrigger value="audit">{ar ? "سجل التدقيق" : "Audit log"}</TabsTrigger>
        </TabsList>

        <TabsContent value="companies" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">{ar ? "سجل شركات التشغيل" : "Operating company registry"}</h2>
              <p className="text-sm text-muted-foreground">{ar ? "نموذج التشغيل الحالي لشركة عميلة واحدة تدير محفظة فنادقها." : "The current operating model is one customer company managing its own property portfolio."}</p>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={companyQuery} onChange={(event) => setCompanyQuery(event.target.value)} placeholder={ar ? "ابحث بالاسم أو الرمز" : "Search name or code"} className="ps-9" />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border">
            <div className="hidden grid-cols-[1.2fr_1fr_.7fr_.7fr] gap-3 border-b bg-muted/40 px-4 py-3 text-xs font-medium text-muted-foreground md:grid">
              <span>{ar ? "الشركة" : "Company"}</span><span>{ar ? "نموذج التشغيل" : "Operating model"}</span><span>{ar ? "الفنادق" : "Properties"}</span><span>{ar ? "الحالة" : "Status"}</span>
            </div>
            {filteredCompanies.length ? filteredCompanies.map((company) => (
              <div key={company.id} className="grid gap-2 border-b p-4 last:border-0 md:grid-cols-[1.2fr_1fr_.7fr_.7fr] md:items-center md:gap-3">
                <div><p className="font-medium">{ar ? company.name : company.nameEn}</p><p className="text-xs text-muted-foreground">{company.id}</p></div>
                <p className="text-sm text-muted-foreground">{ar ? "شركة تشغيل واحدة — ليست سوقًا عامًا لشركات فنادق مستقلة" : company.model}</p>
                <p className="text-sm tabular-nums">{company.properties}</p>
                <div>{status(ar ? "تجهيز أولي" : company.status)}</div>
                <p className="text-xs text-muted-foreground md:col-span-4">{company.note}</p>
              </div>
            )) : <p className="p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد نتائج مطابقة" : "No matching companies"}</p>}
          </div>

          <div>
            <h3 className="mb-2 font-semibold">{ar ? "الفنادق التابعة" : "Managed properties"}</h3>
            <div className="overflow-hidden rounded-xl border">
              {properties.map((property) => (
                <div key={property.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div><p className="font-medium">{ar ? property.name : property.nameEn}</p><p className="text-xs text-muted-foreground">{property.id} · {property.category}</p></div>
                  {status(ar ? "بانتظار التفعيل" : property.status)}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="entitlements" className="space-y-3">
          <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            {ar
              ? "الأسعار والباقات التجارية لم تُعتمد. لا تعرض هذه المعاينة باقات Starter أو Growth أو Enterprise ولا تفرض حصصًا افتراضية."
              : "Pricing and commercial packages are not approved. This preview does not invent Starter, Growth or Enterprise tiers or enforce provisional quotas."}
          </div>
          <div className="overflow-hidden rounded-xl border">
            {entitlements.map((item) => (
              <div key={item.key} className="grid gap-2 border-b p-4 last:border-0 md:grid-cols-[1fr_1fr_.8fr] md:items-center">
                <div><p className="font-medium">{ar ? item.ar : item.en}</p><p className="text-xs text-muted-foreground">{ar ? item.note : item.scope + " scope"}</p></div>
                <div><p className="text-sm">{ar ? item.value : item.valueEn}</p><p className="text-xs text-muted-foreground">{ar ? item.scope : item.scope + " scope"}</p></div>
                <Badge variant="outline">{ar ? "لم يُعتمد حد تجاري" : "No commercial limit approved"}</Badge>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{ar ? "يمكن للمنصة مستقبلًا ضبط الحدود والاستثناءات بتاريخ سريان وانتهاء وسبب، مع تسجيل القيم قبل التغيير وبعده." : "The platform can later configure limits and exceptions with effective dates, expiry and reasons, recording before/after values."}</p>
        </TabsContent>

        <TabsContent value="support" className="space-y-3">
          <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            {ar ? "أي وصول دعم يجب أن يكون بموافقة صريحة، محدود النطاق والمدة، وبأقل صلاحية لازمة. لا يتم منح وصول من هذه الشاشة." : "Support access must require explicit approval, a narrow scope and time limit, and least privilege. This screen does not grant access."}
          </div>
          {supportRequests.map((request) => (
            <div key={request.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-medium">{request.id}</p><p className="text-sm text-muted-foreground">{request.requester}</p></div>
                {status(ar ? "بانتظار المراجعة" : request.status)}
              </div>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <Detail label={ar ? "النطاق" : "Scope"} value={request.scope} />
                <Detail label={ar ? "الغرض" : "Purpose"} value={request.purpose} />
                <Detail label={ar ? "المدة المطلوبة" : "Requested duration"} value={request.duration} />
                <Detail label={ar ? "الوصول الفعلي" : "Access granted"} value={ar ? "لا" : "No"} />
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">{ar ? "لا توجد صلاحيات دعم نشطة أو جلسات وصول مفتوحة في بيانات المعاينة." : "There are no active support grants or open access sessions in this preview data."}</p>
        </TabsContent>

        <TabsContent value="audit" className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><FileClock className="size-4" />{ar ? "أمثلة توضيحية للأحداث التي يجب تسجيلها خادميًا." : "Illustrative examples of events that must be recorded server-side."}</div>
          <div className="overflow-hidden rounded-xl border">
            {auditEvents.map((event) => (
              <article key={event.id} className="border-b p-4 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{ar ? event.action === "Company provisioning reviewed" ? "مراجعة تجهيز الشركة" : event.action === "Trial policy inspected" ? "مراجعة سياسة التجربة" : "مراجعة طلب وصول الدعم" : event.action}</p>
                  <span className="text-xs tabular-nums text-muted-foreground">{event.time}</span>
                </div>
                <div className="mt-2 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                  <span>{ar ? "المنفذ" : "Actor"}: {event.actor}</span>
                  <span>{ar ? "النطاق" : "Scope"}: {event.scope}</span>
                  <span>{ar ? "السبب" : "Reason"}: {event.reason}</span>
                  <span>{ar ? "الأثر" : "Change"}: {event.change}</span>
                </div>
              </article>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <footer className="flex flex-wrap items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
        <LockKeyhole className="mt-0.5 size-4 shrink-0" />
        <p>{ar
          ? "التنفيذ الفعلي يتطلب API وصلاحيات خادمية وسجل تدقيق غير قابل للتلاعب. تغيير الحالة التجارية لا يجوز أن يلغي بيانات أو حجوزات مؤكدة أو يقطع إقامة جارية."
          : "Production behavior requires APIs, server-side authorization and tamper-resistant audit records. A commercial status change must never delete data, cancel confirmed reservations or interrupt an in-progress stay."}</p>
      </footer>
    </div>
  );
}

function TimelineStep({ number, title, detail }: { number: string; title: string; detail: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">{number}</span><p className="text-sm font-semibold">{title}</p></div>
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm">{value}</p></div>;
}
