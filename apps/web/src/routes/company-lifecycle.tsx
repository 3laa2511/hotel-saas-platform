import { useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle, ArrowLeftRight, Building2, CheckCircle2, Circle, ClipboardCheck,
  Clock3, GitBranch, Hotel, LockKeyhole, ShieldCheck, Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { moduleHead } from "@/config/head";
import {
  canTransitionCompany, canTransitionProperty, COMPANY_LIFECYCLE_LABELS, COMPANY_TRANSITIONS,
  PROPERTY_LIFECYCLE_LABELS, PROPERTY_TRANSITIONS, SAMPLE_COMPANY_READINESS, SAMPLE_PROPERTY_READINESS,
  type CompanyLifecycleStatus, type CompanyReadiness, type PropertyLifecycleStatus, type PropertyReadiness,
} from "@/fixtures/company-lifecycle";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/company-lifecycle")({
  head: () => moduleHead("companyPortfolio"),
  component: CompanyLifecyclePage,
});

type ChecklistItem<T extends string> = { key: T; ar: string; en: string };
const companyItems: ChecklistItem<keyof CompanyReadiness>[] = [
  { key: "companyIdentity", ar: "بيانات الشركة ونطاق التشغيل معتمدان", en: "Company identity and operating scope reviewed" },
  { key: "adminContact", ar: "مسؤول الشركة ووسيلة التواصل محددان", en: "Company administrator and contact identified" },
  { key: "accessReviewed", ar: "مراجعة أدوار الإدارة المركزية والوصول", en: "Head Office roles and access reviewed" },
  { key: "initialPropertyCreated", ar: "إنشاء سجل الفندق الأول", en: "Initial property record created" },
  { key: "pilotReadiness", ar: "جاهزية الفندق التجريبي للإطلاق التدريجي", en: "Pilot property ready for rollout" },
  { key: "pilotPropertyActive", ar: "الفندق الأول وصل إلى حالة التشغيل", en: "First property reached active operation" },
  { key: "rolloutApproved", ar: "اعتماد خطة الإطلاق من المسؤول المخول", en: "Rollout plan approved by the authorized owner" },
  { key: "pauseReasonRecorded", ar: "تسجيل سبب الإيقاف الإداري", en: "Administrative hold reason recorded" },
  { key: "resumeApproved", ar: "اعتماد استئناف الشركة", en: "Company reactivation approved" },
  { key: "propertiesDecommissioned", ar: "كل الفنادق خرجت من التشغيل بأمان", en: "All properties safely decommissioned" },
  { key: "dataRetentionApproved", ar: "اعتماد تصدير البيانات والاحتفاظ بها", en: "Data export and retention reviewed" },
];
const propertyItems: ChecklistItem<keyof PropertyReadiness>[] = [
  { key: "profileCreated", ar: "الملف الأساسي والعنوان والمنطقة الزمنية", en: "Property profile, address and time zone" },
  { key: "accommodationCategory", ar: "فئة الإقامة محددة (فندق / شقق / وحدات / نزل)", en: "Accommodation category selected (hotel / apartments / units / guesthouse)" },
  { key: "roomInventory", ar: "المباني والوحدات والغرف والأسِرّة مُراجعة", en: "Buildings, units, rooms and beds reviewed" },
  { key: "departmentsConfigured", ar: "الأقسام المناسبة للفئة مهيأة", en: "Applicable departments configured" },
  { key: "managerAssigned", ar: "مدير الفندق ونطاقه محددان", en: "Property manager and scope assigned" },
  { key: "financePolicies", ar: "العملة والسياسات المالية ومواعيد التشغيل معتمدة", en: "Currency, finance policies and operating times approved" },
  { key: "safetyReview", ar: "متطلبات السلامة والتشغيل تمت مراجعتها", en: "Safety and operational requirements reviewed" },
  { key: "operationalSignoff", ar: "اعتماد الجاهزية التشغيلية", en: "Operational readiness signed off" },
  { key: "userAccessReviewed", ar: "مراجعة حسابات الدخول والصلاحيات", en: "User accounts and permissions reviewed" },
  { key: "frontDeskReady", ar: "الاستقبال والحجوزات جاهزان", en: "Front desk and reservations ready" },
  { key: "reopeningChecklist", ar: "مراجعة قائمة إعادة الفتح", en: "Reopening checklist completed" },
  { key: "activeStaysClosed", ar: "لا توجد إقامات جارية غير مغلقة", en: "No active stays remain open" },
  { key: "foliosSettled", ar: "الفواتير والأرصدة تمت تسويتها أو معالجتها", en: "Folios and balances settled or formally handled" },
  { key: "recordsRetentionApproved", ar: "السجلات والأصول خضعت لمراجعة الاحتفاظ", en: "Records and assets passed retention review" },
];
const companyStatusOrder: CompanyLifecycleStatus[] = ["draft", "provisioning", "onboarding", "rollout", "active", "paused", "archived"];
const propertyStatusOrder: PropertyLifecycleStatus[] = ["draft", "configuring", "ready", "active", "temporarilyClosed", "decommissioned"];

function CompanyLifecyclePage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess } = useWorkspace();
  const ar = locale === "ar";
  const [companyStatus, setCompanyStatus] = useState<CompanyLifecycleStatus>("rollout");
  const [propertyStatus, setPropertyStatus] = useState<PropertyLifecycleStatus>("configuring");
  const [companyReadiness, setCompanyReadiness] = useState<CompanyReadiness>(SAMPLE_COMPANY_READINESS);
  const [propertyReadiness, setPropertyReadiness] = useState<PropertyReadiness>(SAMPLE_PROPERTY_READINESS);
  const [holdReason, setHoldReason] = useState("");
  const [history, setHistory] = useState<string[]>([
    ar ? "بدء تجهيز الشركة للإطلاق التدريجي — حدث توضيحي" : "Company entered rollout preparation — illustrative event",
    ar ? "إنشاء سجل الفندق التجريبي — حدث توضيحي" : "Pilot property record created — illustrative event",
  ]);
  const canManage = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector"].includes(previewRole);
  const allowed = ["platform", "company", "owner"].includes(workspace) && canAccess("companyPortfolio");
  const nextCompany = COMPANY_TRANSITIONS[companyStatus][0];
  const nextProperty = PROPERTY_TRANSITIONS[propertyStatus][0];
  const companyCanAdvance = nextCompany !== undefined && canTransitionCompany(companyStatus, nextCompany, companyReadiness);
  const propertyCanAdvance = nextProperty !== undefined && canTransitionProperty(propertyStatus, nextProperty, propertyReadiness);

  const companyChecklist = useMemo(() => companyItems.filter((item) => {
    if (companyStatus === "rollout") return ["pilotPropertyActive", "rolloutApproved"].includes(item.key);
    if (companyStatus === "paused") return ["resumeApproved", "propertiesDecommissioned", "dataRetentionApproved"].includes(item.key);
    if (companyStatus === "active") return ["pauseReasonRecorded"].includes(item.key);
    return true;
  }), [companyStatus]);
  const propertyChecklist = useMemo(() => propertyItems.filter((item) => {
    if (propertyStatus === "configuring") return ["accommodationCategory", "roomInventory", "departmentsConfigured", "managerAssigned", "financePolicies", "safetyReview"].includes(item.key);
    if (propertyStatus === "ready") return ["operationalSignoff", "userAccessReviewed", "frontDeskReady"].includes(item.key);
    if (propertyStatus === "temporarilyClosed") return ["reopeningChecklist", "activeStaysClosed", "foliosSettled", "recordsRetentionApproved"].includes(item.key);
    if (propertyStatus === "active") return ["reopeningChecklist"].includes(item.key);
    return ["profileCreated"].includes(item.key);
  }), [propertyStatus]);

  if (!allowed) return <div className="panel"><PermissionDenied /></div>;

  const record = (messageAr: string, messageEn: string) => setHistory((items) => [ar ? messageAr : messageEn, ...items].slice(0, 8));
  const updateCompany = (key: keyof CompanyReadiness, checked: boolean) => setCompanyReadiness((current) => ({ ...current, [key]: checked }));
  const updateProperty = (key: keyof PropertyReadiness, checked: boolean) => setPropertyReadiness((current) => ({ ...current, [key]: checked }));
  const advanceProperty = () => {
    if (!nextProperty || !canManage || !canTransitionProperty(propertyStatus, nextProperty, propertyReadiness)) return;
    setPropertyStatus(nextProperty);
    record("تم نقل الفندق إلى حالة " + PROPERTY_LIFECYCLE_LABELS[nextProperty].ar + " — محاكاة محلية", "Property moved to " + PROPERTY_LIFECYCLE_LABELS[nextProperty].en + " — local simulation");
    if (nextProperty === "active") setCompanyReadiness((current) => ({ ...current, pilotPropertyActive: true }));
  };
  const advanceCompany = () => {
    if (!nextCompany || !canManage || !canTransitionCompany(companyStatus, nextCompany, companyReadiness)) return;
    setCompanyStatus(nextCompany);
    record("تم نقل الشركة إلى حالة " + COMPANY_LIFECYCLE_LABELS[nextCompany].ar + " — محاكاة محلية", "Company moved to " + COMPANY_LIFECYCLE_LABELS[nextCompany].en + " — local simulation");
  };
  const holdCompany = () => {
    if (!canManage || !holdReason.trim() || !canTransitionCompany(companyStatus, "paused", { ...companyReadiness, pauseReasonRecorded: true })) return;
    setCompanyReadiness((current) => ({ ...current, pauseReasonRecorded: true }));
    setCompanyStatus("paused");
    record("تم تسجيل إيقاف إداري للشركة: " + holdReason.trim() + " — محاكاة فقط، لا يوقف التشغيل", "Administrative hold recorded: " + holdReason.trim() + " — preview only; operations are not stopped");
    setHoldReason("");
  };
  const resumeCompany = () => {
    if (!canManage || !canTransitionCompany(companyStatus, "active", companyReadiness)) return;
    setCompanyReadiness((current) => ({ ...current, resumeApproved: true }));
    setCompanyStatus("active");
    record("تمت محاكاة استئناف الشركة", "Company resume simulated");
  };
  const archiveCompany = () => {
    if (!canManage || !canTransitionCompany(companyStatus, "archived", companyReadiness)) return;
    setCompanyStatus("archived");
    record("تمت محاكاة أرشفة الشركة", "Company archival simulated");
  };

  const companyLabel = COMPANY_LIFECYCLE_LABELS[companyStatus][locale];
  const propertyLabel = PROPERTY_LIFECYCLE_LABELS[propertyStatus][locale];

  return (
    <div className="space-y-5">
      <PageHeader
        crumb={ar ? "الشركة ومحفظة الفنادق" : "Company & property portfolio"}
        title={ar ? "دورة حياة الشركة والفنادق" : "Company & Property Lifecycle"}
        subtitle={ar ? "إدارة انتقال الشركة والفنادق التابعة لها من التأسيس والتجهيز إلى الإطلاق والتشغيل والإيقاف الإداري أو الخروج الآمن." : "Govern company and property transitions from provisioning and onboarding through rollout, operations, administrative hold and safe exit."}
        meta={<Badge variant="outline">{ar ? "محاكاة محلية — بيانات تجريبية" : "Local simulation — sample data"}</Badge>}
      />
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">{ar ? "هذه ليست إدارة تشغيل فعلية" : "This is not live lifecycle administration"}</p>
          <p className="mt-1 text-muted-foreground">{ar ? "التغييرات تُحفظ داخل حالة الصفحة مؤقتًا وتختفي عند إعادة التحميل. لا توجد قاعدة بيانات أو صلاحيات خادمية أو إشعارات أو إيقاف خدمة." : "Changes exist only in this page's temporary state and reset on reload. There is no database, server authorization, notification or service suspension."}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Building2} label={ar ? "الشركة" : "Operating company"} value={ar ? "شركة تشغيل الفنادق" : "Hotel Operating Company"} detail={ar ? "شركة تشغيل واحدة تدير محفظتها" : "One operating company managing its portfolio"} />
        <Metric icon={Hotel} label={ar ? "الفندق الأول" : "First property"} value={ar ? "الفندق التجريبي" : "Pilot Property"} detail={ar ? "PILOT-01 · أول مرحلة إطلاق" : "PILOT-01 · First rollout property"} />
        <Metric icon={Workflow} label={ar ? "حالة الشركة" : "Company status"} value={companyLabel} detail={ar ? "مستقلة عن حالة كل فندق" : "Independent from each property status"} />
        <Metric icon={ClipboardCheck} label={ar ? "حالة الفندق" : "Property status"} value={propertyLabel} detail={ar ? "لكل فندق دورة مستقلة" : "Each property has its own lifecycle"} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div><p className="font-semibold">{ar ? "إدارة عدة فنادق داخل الشركة" : "Manage multiple properties under the company"}</p><p className="mt-1 text-sm text-muted-foreground">{ar ? "افتح محفظة العقارات لإضافة فنادق وشقق ووحدات ومتابعة إعداد كل منها." : "Open the property portfolio to add hotels, apartments or units and track each setup independently."}</p></div><Button asChild><Link to="/property-portfolio">{ar ? "فتح محفظة الفنادق" : "Open property portfolio"} <ArrowLeftRight className="ms-2 size-4" /></Link></Button></div>
      <section className="panel space-y-4 p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="flex items-center gap-2"><GitBranch className="size-4 text-muted-foreground" /><h2 className="font-semibold">{ar ? "الهيكل الإداري" : "Operating hierarchy"}</h2></div><p className="mt-1 text-sm text-muted-foreground">{ar ? "شركة واحدة ← مجموعات أو قطاعات اختيارية ← فنادق ووحدات إقامة ← أقسام وموظفون." : "One company → optional groups or divisions → properties and accommodation units → departments and employees."}</p></div>
          <Badge variant="outline">{ar ? "توسع متعدد الفنادق" : "Multi-property ready"}</Badge>
        </div>
        <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
          <HierarchyNode icon={Building2} title={ar ? "شركة التشغيل" : "Operating company"} detail="COMP-DEMO-001" />
          <ArrowLeftRight className="hidden size-4 text-muted-foreground md:block" />
          <HierarchyNode icon={GitBranch} title={ar ? "المجموعات / القطاعات" : "Groups / divisions"} detail={ar ? "اختيارية وقابلة للتهيئة" : "Optional and configurable"} />
          <ArrowLeftRight className="hidden size-4 text-muted-foreground md:block" />
          <HierarchyNode icon={Hotel} title={ar ? "الفنادق والخصائص" : "Properties"} detail={ar ? "PILOT-01 · الفندق الأول" : "PILOT-01 · First property"} />
        </div>
        <p className="text-xs text-muted-foreground">{ar ? "الأقسام المركزية وأقسام كل فندق قابلة للتكوين حسب فئة الإقامة. لا يؤدي تغيير قالب مركزي إلى تعديل الفنادق القائمة دون اعتماد صريح." : "Head Office and property departments are configurable by accommodation category. Central template changes do not silently alter existing properties."}</p>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <LifecyclePanel title={ar ? "دورة حياة الشركة" : "Company lifecycle"} subtitle={ar ? "تسلسل الشركة على مستوى الإدارة المركزية والمنصة." : "Company-level state across Head Office and platform governance."} status={companyStatus} labels={COMPANY_LIFECYCLE_LABELS} order={companyStatusOrder} currentLabel={companyLabel} ar={ar}>
          <Checklist title={ar ? "بوابات الانتقال التالية" : "Next transition gates"} items={companyChecklist} values={companyReadiness} onChange={updateCompany} ar={ar} disabled={!canManage} />
          {companyStatus === "rollout" && <TransitionButton label={ar ? "اعتماد الشركة للتشغيل" : "Activate company"} disabled={!companyCanAdvance || !canManage} hint={ar ? "يتطلب تفعيل الفندق الأول واعتماد خطة الإطلاق." : "Requires the first property to be active and rollout approval."} onClick={advanceCompany} />}
          {companyStatus === "active" && canManage && <div className="space-y-2 rounded-lg border p-3"><label className="text-sm font-medium" htmlFor="hold-reason">{ar ? "سبب الإيقاف الإداري (إن لزم)" : "Administrative hold reason (if needed)"}</label><Input id="hold-reason" value={holdReason} onChange={(event) => setHoldReason(event.target.value)} placeholder={ar ? "اكتب سببًا واضحًا ومحددًا" : "Enter a clear, specific reason"} /><Button variant="outline" size="sm" disabled={!holdReason.trim()} onClick={holdCompany}>{ar ? "تسجيل إيقاف إداري تجريبي" : "Simulate administrative hold"}</Button><p className="text-xs text-muted-foreground">{ar ? "حالة إدارية فقط؛ لا توقف الإقامات أو الحجوزات أو الوصول التشغيلي في هذه المعاينة." : "Administrative state only; this preview does not stop stays, reservations or operational access."}</p></div>}
          {companyStatus === "paused" && <div className="flex flex-wrap gap-2"><Button size="sm" disabled={!canManage || !companyReadiness.resumeApproved} onClick={resumeCompany}>{ar ? "محاكاة الاستئناف" : "Simulate resume"}</Button><Button size="sm" variant="outline" disabled={!canManage || !canTransitionCompany("paused", "archived", companyReadiness)} onClick={archiveCompany}>{ar ? "أرشفة الشركة" : "Archive company"}</Button></div>}
          {companyStatus === "archived" && <p className="rounded-lg border p-3 text-sm text-muted-foreground">{ar ? "الأرشفة النهائية يجب أن تحافظ على السجلات والتقارير وسجل التدقيق وفق سياسة الاحتفاظ المعتمدة." : "Final archival must preserve records, reports and audit history under the approved retention policy."}</p>}
        </LifecyclePanel>
        <LifecyclePanel title={ar ? "دورة حياة الفندق" : "Property lifecycle"} subtitle={ar ? "كل فندق له إعداد وتفعيل وإغلاق مستقل داخل محفظة الشركة." : "Each property has independent setup, activation and closure within the company portfolio."} status={propertyStatus} labels={PROPERTY_LIFECYCLE_LABELS} order={propertyStatusOrder} currentLabel={propertyLabel} ar={ar}>
          <Checklist title={ar ? "قائمة جاهزية الفندق" : "Property readiness checklist"} items={propertyChecklist} values={propertyReadiness} onChange={updateProperty} ar={ar} disabled={!canManage} />
          {propertyStatus === "configuring" && <TransitionButton label={ar ? "اعتماد جاهزية الفندق" : "Mark property ready"} disabled={!propertyCanAdvance || !canManage} hint={ar ? "يجب استكمال ملف الفندق والمخزون والأقسام والسلامة." : "Complete the property profile, inventory, departments and safety review."} onClick={advanceProperty} />}
          {propertyStatus === "ready" && <TransitionButton label={ar ? "تفعيل الفندق (محاكاة)" : "Activate property (simulate)"} disabled={!propertyCanAdvance || !canManage} hint={ar ? "يتطلب اعتماد التشغيل والاستقبال ومراجعة الوصول." : "Requires operational sign-off, front desk readiness and access review."} onClick={advanceProperty} />}
          {propertyStatus === "active" && canManage && <div className="rounded-lg border p-3 text-sm"><p className="font-medium">{ar ? "إغلاق مؤقت" : "Temporary closure"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "الإغلاق لا يلغي الحجوزات أو الإقامات القائمة تلقائيًا." : "Closure never automatically cancels existing reservations or in-progress stays."}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => { setPropertyStatus("temporarilyClosed"); setPropertyReadiness((current) => ({ ...current, reopeningChecklist: false })); record("تم إغلاق الفندق مؤقتًا — محاكاة فقط", "Property temporarily closed — preview only"); }}>{ar ? "محاكاة الإغلاق المؤقت" : "Simulate temporary closure"}</Button></div>}
          {propertyStatus === "temporarilyClosed" && <div className="space-y-2"><TransitionButton label={ar ? "إعادة فتح الفندق" : "Reopen property"} disabled={!canManage || !propertyReadiness.reopeningChecklist} hint={ar ? "يتطلب مراجعة قائمة إعادة الفتح." : "Requires the reopening checklist."} onClick={() => { setPropertyStatus("active"); record("تمت محاكاة إعادة فتح الفندق", "Property reopening simulated"); }} /><Button size="sm" variant="outline" disabled={!canManage || !canTransitionProperty(propertyStatus, "decommissioned", propertyReadiness)} onClick={() => { setPropertyStatus("decommissioned"); setCompanyReadiness((current) => ({ ...current, propertiesDecommissioned: true })); record("تم إخراج الفندق من التشغيل بعد مراجعة الإقامات والفواتير والسجلات — محاكاة", "Property decommissioned after stay, folio and records review — preview"); }}>{ar ? "إخراج الفندق من التشغيل" : "Decommission property"}</Button></div>}
          {propertyStatus === "decommissioned" && <p className="rounded-lg border p-3 text-sm text-muted-foreground">{ar ? "لا يمكن إعادة تفعيل سجل خارج التشغيل؛ يلزم مسار إعادة تأسيس ومراجعة منفصل." : "A decommissioned property cannot be reactivated; a separate re-provisioning and review path is required."}</p>}
        </LifecyclePanel>
      </div>
      <section className="panel space-y-3 p-4 md:p-5">
        <div className="flex items-center gap-2"><Clock3 className="size-4 text-muted-foreground" /><h2 className="font-semibold">{ar ? "سجل أحداث دورة الحياة" : "Lifecycle event history"}</h2></div>
        <div className="space-y-2">{history.map((event, index) => <div key={String(index) + event} className="flex items-start gap-3 rounded-lg border p-3 text-sm"><span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted"><CheckCircle2 className="size-3.5" /></span><p>{event}</p><span className="ms-auto shrink-0 text-[10px] text-muted-foreground">{ar ? "معاينة" : "Preview"}</span></div>)}</div>
      </section>
      <section className="flex items-start gap-3 rounded-xl border p-4 text-sm text-muted-foreground"><LockKeyhole className="mt-0.5 size-4 shrink-0" /><p>{ar ? "قبل التشغيل الفعلي: يجب تنفيذ انتقالات الحالة على الخادم بمعاملات آمنة وسجل تدقيق غير قابل للتلاعب، والتحقق من عدم وجود إقامات أو أرصدة مفتوحة قبل إخراج أي فندق من التشغيل. حالة الشركة التجارية لا توقف الفندق تلقائيًا." : "Before production: transitions must be enforced server-side with safe transactions and tamper-resistant audit records. Verify no active stays or open balances before decommissioning a property. A company's commercial status must never automatically stop a property."}</p></section>
    </div>
  );
}

function Metric({ icon: Icon, label, value, detail }: { icon: typeof Building2; label: string; value: string; detail: string }) {
  return <article className="panel min-w-0 p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 shrink-0 text-muted-foreground" /></div><p className="mt-3 truncate text-lg font-semibold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></article>;
}
function HierarchyNode({ icon: Icon, title, detail }: { icon: typeof Building2; title: string; detail: string }) {
  return <div className="rounded-lg border bg-card p-3"><div className="flex items-center gap-2"><Icon className="size-4 text-muted-foreground" /><p className="text-sm font-semibold">{title}</p></div><p className="mt-2 text-xs text-muted-foreground">{detail}</p></div>;
}
function LifecyclePanel<T extends string>({ title, subtitle, status, labels, order, currentLabel, ar, children }: {
  title: string; subtitle: string; status: T; labels: Record<T, { ar: string; en: string }>;
  order: T[]; currentLabel: string; ar: boolean; children: ReactNode;
}) {
  const currentIndex = order.indexOf(status);
  return <section className="panel min-w-0 space-y-4 p-4 md:p-5"><div><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{title}</h2><Badge variant="outline">{currentLabel}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{order.map((step, index) => <div key={step} className={"rounded-lg border p-2 " + (index === currentIndex ? "border-primary bg-primary/5" : index < currentIndex ? "bg-muted/40" : "")}><div className="flex items-center gap-1.5">{index < currentIndex ? <CheckCircle2 className="size-3.5 text-emerald-600" /> : <Circle className="size-3.5 text-muted-foreground" />}<span className="text-[10px] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span></div><p className="mt-2 text-xs font-medium">{labels[step][ar ? "ar" : "en"]}</p></div>)}</div>{children}</section>;
}
function Checklist<T extends string>({ title, items, values, onChange, ar, disabled }: {
  title: string; items: ChecklistItem<T>[]; values: Record<T, boolean>;
  onChange: (key: T, checked: boolean) => void; ar: boolean; disabled: boolean;
}) {
  return <div className="space-y-2 rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3><Badge variant="outline">{items.filter((item) => values[item.key]).length}/{items.length}</Badge></div><div className="space-y-2">{items.map((item) => <label key={item.key} className="flex cursor-pointer items-start gap-2.5 text-sm"><Checkbox checked={values[item.key]} disabled={disabled} onCheckedChange={(checked) => onChange(item.key, checked === true)} className="mt-0.5" /><span className={values[item.key] ? "text-muted-foreground" : ""}>{item[ar ? "ar" : "en"]}</span></label>)}</div></div>;
}
function TransitionButton({ label, disabled, hint, onClick }: { label: string; disabled: boolean; hint: string; onClick: () => void }) {
  return <div className="space-y-2 rounded-lg border bg-muted/20 p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" />{hint}</div><Button size="sm" disabled={disabled} onClick={onClick}>{label}</Button></div>;
}
