import { createFileRoute } from "@tanstack/react-router";
import { Building2, Clock3, KeyRound, ShieldCheck, UserRound, Users } from "lucide-react";

import { StateFrame } from "@/components/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getRoleDefinition } from "@/config/access";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { IntegrationReadinessPanel } from "@/components/property/integration-readiness-panel";

export const Route = createFileRoute("/administration")({
  component: AdministrationPage,
});

type Section = "portfolio" | "people" | "assignments" | "platform" | "integrations";
type SampleRecord = { id: string; primary: string; secondary: string; status: string; note: string };

const properties: SampleRecord[] = [
  { id: "PILOT-01", primary: "الفندق التجريبي / Pilot Property", secondary: "موقع تجريبي · 120 غرفة", status: "Pilot", note: "خاصية تجريبية — ليست سجلًا فعليًا" },
];
const employees: SampleRecord[] = [
  { id: "EMP-DEMO-001", primary: "موظف تجريبي", secondary: "الإدارة التشغيلية · الفندق التجريبي", status: "Employee record", note: "ملف موظف فقط — لا يوجد حساب دخول مرتبط" },
  { id: "EMP-DEMO-002", primary: "موظف استقبال تجريبي", secondary: "الاستقبال · الفندق التجريبي", status: "Employee record", note: "ملف موظف فقط — لا يوجد حساب دخول مرتبط" },
];
const assignments: SampleRecord[] = [
  { id: "ASN-DEMO-001", primary: "مدير الفندق العام", secondary: "نطاق الفندق التجريبي", status: "Preview only", note: "تعيين دور تجريبي — ليس صلاحية فعلية" },
  { id: "ASN-DEMO-002", primary: "مشرف الموارد البشرية", secondary: "نطاق الشركة", status: "Preview only", note: "تعيين دور تجريبي — ليس صلاحية فعلية" },
];
const platformRecords: SampleRecord[] = [
  { id: "COMP-DEMO-001", primary: "شركة تجريبية", secondary: "شركة تشغيل الفنادق", status: "Draft", note: "سجل توضيحي — لا يمثل عميلًا حقيقيًا" },
  { id: "TRIAL-DEMO-001", primary: "تجربة تشغيلية تجريبية", secondary: "14 يوم تجربة + 7 أيام سماح (سياسة مقترحة)", status: "Not activated", note: "لا يوجد تفعيل أو احتساب مدة فعلي" },
  { id: "SUP-DEMO-001", primary: "طلب دعم تجريبي", secondary: "طلب وصول مؤقت لمراجعة مشكلة", status: "Needs review", note: "لا يوجد وصول دعم أو تغيير بيانات فعلي" },
];

function AdministrationPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, scope, propertyId } = useWorkspace();
  const allowed = workspace === "platform" || workspace === "company";
  const role = getRoleDefinition(previewRole);
  const ar = locale === "ar";

  if (!allowed) {
    return <div className="panel"><StateFrame icon={ShieldCheck} title={ar ? "هذه المساحة غير متاحة في المعاينة الحالية" : "This workspace is not available in the current preview"} body={ar ? "اختر دورًا من الإدارة المركزية أو مشرف المنصة لمراجعة هذه الشاشات. هذا الاختيار لا يمثل تحققًا أمنيًا." : "Choose a company administration or platform preview role to review these screens. This selection is not an authorization check."} /></div>;
  }

  const sections: { id: Section; label: string }[] = workspace === "platform"
    ? [{ id: "platform", label: ar ? "الشركات والتفعيل" : "Companies & activation" }, { id: "portfolio", label: ar ? "الفنادق" : "Properties" }, { id: "people", label: ar ? "الموظفون" : "Employees" }, { id: "assignments", label: ar ? "الأدوار" : "Role assignments" }, { id: "integrations", label: ar ? "التكاملات والذكاء الاصطناعي" : "Integrations & AI" }]
    : [{ id: "portfolio", label: ar ? "محفظة الفنادق" : "Property portfolio" }, { id: "people", label: ar ? "دليل الموظفين" : "Employee directory" }, { id: "assignments", label: ar ? "حسابات الدخول والأدوار" : "Accounts & roles" }, { id: "platform", label: ar ? "الإدارات المركزية" : "Central departments" }, { id: "integrations", label: ar ? "التكاملات والذكاء الاصطناعي" : "Integrations & AI" }];

  return (
    <div className="space-y-5">
      <header className="rounded-xl border bg-card p-5 md:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full border border-dashed px-2.5 py-1">{ar ? "بيانات تجريبية" : "Sample data"}</span>
          <span className="rounded-full border px-2.5 py-1">{role.name[locale]}</span>
          <span className="rounded-full border px-2.5 py-1">{scope}</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold">{workspace === "platform" ? (ar ? "إدارة المنصة والشركات" : "Platform & company administration") : (ar ? "الإدارة المركزية ومحفظة الفنادق" : "Head Office & property portfolio")}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{ar ? "تأسيس سجلات الشركات والفنادق والموظفين وحسابات الدخول وتعيينات الأدوار. كل العناصر المعروضة بيانات توضيحية غير متصلة بقاعدة بيانات." : "Foundational records for companies, properties, employees, login accounts and role assignments. Everything shown is illustrative and not connected to a database."}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Building2} label={ar ? "الفنادق المسجلة" : "Properties"} value="1" hint={ar ? "سجل تجريبي واحد" : "One sample record"} />
        <Metric icon={Users} label={ar ? "ملفات الموظفين" : "Employee records"} value="2" hint={ar ? "منفصلة عن حسابات الدخول" : "Separate from login accounts"} />
        <Metric icon={KeyRound} label={ar ? "تعيينات الأدوار" : "Role assignments"} value="2" hint={ar ? "معاينة فقط" : "Preview only"} />
        <Metric icon={Clock3} label={ar ? "التفعيل" : "Activation"} value={ar ? "غير مفعل" : "Not active"} hint={ar ? "لا يوجد اشتراك فعلي" : "No live subscription"} />
      </div>

      <Tabs defaultValue={sections[0]!.id}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {sections.map((section) => <TabsTrigger key={section.id} value={section.id}>{section.label}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="portfolio"><RecordList title={ar ? "الفنادق والخصائص" : "Properties"} records={properties} empty={ar ? "لا توجد فنادق" : "No properties"} /></TabsContent>
        <TabsContent value="people">
          <div className="mb-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{ar ? "مهم: ملف الموظف كيان مستقل. إنشاء موظف لا ينشئ تلقائيًا حساب دخول." : "Important: an employee record is a separate entity. Creating an employee does not automatically create a login account."}</div>
          <RecordList title={ar ? "دليل الموظفين" : "Employee directory"} records={employees} empty={ar ? "لا يوجد موظفون" : "No employees"} />
        </TabsContent>
        <TabsContent value="assignments"><RecordList title={ar ? "حسابات الدخول وتعيينات الأدوار" : "Login accounts & role assignments"} records={assignments} empty={ar ? "لا توجد تعيينات" : "No assignments"} /></TabsContent>
        <TabsContent value="platform"><RecordList title={workspace === "platform" ? (ar ? "الشركات والتفعيل والدعم" : "Companies, activation & support") : (ar ? "الإدارات المركزية والسياسات" : "Central departments & policies")} records={platformRecords} empty={ar ? "لا توجد سجلات" : "No records"} /></TabsContent>
        <TabsContent value="integrations"><IntegrationReadinessPanel key={propertyId} locale={locale} propertyId={propertyId} enabled={true} /></TabsContent>
      </Tabs>
      <p className="text-xs text-muted-foreground">{ar ? "المعاينة لا تنشئ أو تعدل سجلات، ولا تنفذ تفعيلًا أو تمنح صلاحيات. التنفيذ الفعلي يتطلب API وقواعد تحقق من الخادم." : "This preview does not create or modify records, activate subscriptions or grant permissions. Real operations require backend APIs and server-side authorization."}</p>
    </div>
  );
}

function Metric({ icon: Icon, label, value, hint }: { icon: typeof Building2; label: string; value: string; hint: string }) {
  return <div className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-muted-foreground" aria-hidden="true" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></div>;
}

function RecordList({ title, records, empty }: { title: string; records: SampleRecord[]; empty: string }) {
  return <section className="mt-3 overflow-hidden rounded-xl border bg-card"><div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2></div>{records.length ? <div className="divide-y">{records.map((record) => <article key={record.id} className="flex flex-wrap items-start justify-between gap-3 p-4"><div className="min-w-0"><p className="text-sm font-medium">{record.primary}</p><p className="mt-1 text-xs text-muted-foreground">{record.id} · {record.secondary}</p><p className="mt-2 text-xs text-muted-foreground">{record.note}</p></div><span className="shrink-0 rounded-full border px-2.5 py-1 text-[10px] text-muted-foreground">{record.status}</span></article>)}</div> : <div className="p-6 text-sm text-muted-foreground">{empty}</div>}</section>;
}
