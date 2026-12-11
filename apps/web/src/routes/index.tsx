import { useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import {
  Building2, CalendarClock, ClipboardList, FileBarChart, FileCheck2, FileText,
  Headset, Hotel, KeyRound, LayoutDashboard, MessageSquare, ShieldCheck,
  Sparkles, Users, Wallet, Warehouse,
} from "lucide-react";

import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { OperationsDashboard } from "@/components/dashboard/operations-dashboard";
import { ErrorState, PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { getRoleDefinition } from "@/config/access";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { dashboardQueryOptions } from "@/services/dashboard";
import { DEFAULT_PROPERTY_ID } from "@/services/properties";
import type { WorkspaceKind } from "@/types";
import { STAFF_DEPARTMENTS, type StaffTaskStatus } from "@/fixtures/staff-work";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";

export const Route = createFileRoute("/")({
  head: () => moduleHead("overview"),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(dashboardQueryOptions(DEFAULT_PROPERTY_ID)),
  component: OverviewPage,
  pendingComponent: DashboardSkeleton,
  errorComponent: OverviewError,
});

function OverviewPage() {
  const { workspace, canAccess } = useWorkspace();
  if (!canAccess("overview")) {
    return <div className="panel"><PermissionDenied showHomeLink={false} /></div>;
  }
  if (workspace === "employee") return <EmployeeOverview />;
  if (workspace !== "property") return <WorkspaceLanding workspace={workspace} />;
  return <PropertyOverview />;
}

function EmployeeOverview() {
  const { locale } = usePreferences();
  const { propertyId, properties, setPropertyId } = useWorkspace();
  const { activeEmployeeId, setActiveEmployeeId, tasks, staff } = useStaffWorkPreview();
  const ar = locale === "ar";
  const staffAccounts = staff.filter((item) => item.employmentStatus === "active" && item.accountStatus === "active");
  const employee = staffAccounts.find((item) => item.employeeId === activeEmployeeId);
  const employeeProperty = properties.find((item) => item.id === employee?.propertyId);
  useEffect(() => { if (employee && propertyId !== employee.propertyId) setPropertyId(employee.propertyId); }, [employee?.propertyId, propertyId, setPropertyId]);
  if (!employee || !employeeProperty) return <div className="panel space-y-3 p-6"><h1 className="text-xl font-semibold">{ar ? "مساحة الموظف" : "Employee workspace"}</h1><p className="text-sm text-muted-foreground">{ar ? "لا يوجد حساب موظف مرتبط ونشط بالعقار الحالي في بيانات المعاينة. اربط حساب الدخول بسجل الموظف وتعيين الدور والعقار من إدارة الموظفين." : "No active employee account is linked to the current property in preview data. Link the login identity to an employee record, role assignment and property in People & Access."}</p><Link to="/my-work" className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium">{ar ? "فتح مساحة المهام" : "Open My Work"}</Link></div>;
  const department = STAFF_DEPARTMENTS.find((item) => item.id === employee.departmentId);
  const assigned = tasks.filter((task) => task.propertyId === employee.propertyId && task.assignedEmployeeId === employee.employeeId);
  const active = assigned.filter((task) => !["verified", "cancelled"].includes(task.status));
  const urgent = active.filter((task) => task.priority === "urgent" || task.priority === "high");
  const recent = [...assigned].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const statusName = (status: StaffTaskStatus) => ({
    assigned: ar ? "مسندة" : "Assigned", accepted: ar ? "تم الاستلام" : "Accepted",
    inProgress: ar ? "قيد التنفيذ" : "In progress", blocked: ar ? "متوقفة" : "Blocked",
    completed: ar ? "مكتملة" : "Completed", verified: ar ? "تم التحقق" : "Verified",
    cancelled: ar ? "ملغاة" : "Cancelled",
  })[status] ?? status;
  return <main className="space-y-5">
    <section className="rounded-xl border bg-card p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-medium text-muted-foreground">{ar ? "بوابة الموظف" : "Employee portal"}</p><h1 className="mt-2 text-2xl font-semibold">{ar ? "أهلاً " + employee.name.ar : "Welcome, " + employee.name.en}</h1><p className="mt-2 text-sm text-muted-foreground">{employee.jobTitle[locale]} · {department?.[locale] ?? employee.departmentId}</p></div><div className="min-w-56"><label className="mb-1 block text-[11px] text-muted-foreground">{ar ? "حساب الموظف التجريبي" : "Preview employee account"}</label><select value={employee.employeeId} onChange={(event) => setActiveEmployeeId(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-2 text-xs">{staffAccounts.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[locale]} · {item.email}</option>)}</select></div></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/40 p-3"><p className="text-[11px] text-muted-foreground">{ar ? "الفندق المخصص" : "Assigned property"}</p><p className="mt-1 text-sm font-semibold">{employeeProperty.name[locale]}</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-[11px] text-muted-foreground">{ar ? "حساب الدخول" : "Login identity"}</p><p className="mt-1 text-sm font-semibold">{employee.email}</p></div></div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{ar ? "تعرض هذه المساحة مهام الموظف ضمن الفندق والقسم المرتبطين بحسابه فقط. اختيار الهوية تجريبي؛ التحقق الفعلي من البريد والجلسة ونطاق الفندق يتم في Backend." : "This workspace shows tasks only within the property and department linked to this employee. Identity selection is preview-only; email authentication, session issuance and property isolation must be enforced by the backend."}</p>
    </section>
    <div className="grid gap-3 sm:grid-cols-3">
      <article className="panel p-4"><p className="text-xs text-muted-foreground">{ar ? "مهام نشطة" : "Active tasks"}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{active.length}</p></article>
      <article className="panel p-4"><p className="text-xs text-muted-foreground">{ar ? "أولوية مرتفعة" : "High priority"}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{urgent.length}</p></article>
      <article className="panel p-4"><p className="text-xs text-muted-foreground">{ar ? "مكتملة" : "Completed"}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{assigned.filter((task) => task.status === "completed" || task.status === "verified").length}</p></article>
    </div>
    <section className="panel space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{ar ? "أحدث المهام المسندة لي" : "My recent assigned tasks"}</h2><Link to="/my-work" search={(previous) => previous} className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium"><ClipboardList className="size-4" />{ar ? "فتح صندوق المهام" : "Open task inbox"}</Link></div>
      {recent.length ? <div className="divide-y">{recent.map((task) => <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-medium">{task.title}</p><p className="mt-1 text-xs text-muted-foreground">{task.id} · {task.location} · {task.priority}</p></div><span className="rounded-full border px-2.5 py-1 text-[11px]">{statusName(task.status)}</span></div>)}</div> : <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">{ar ? "لا توجد مهام مسندة لهذا الحساب حاليًا." : "No tasks are assigned to this account right now."}</p>}
    </section>
  </main>;
}

function PropertyOverview() {
  const { propertyId } = useWorkspace();
  const initial = Route.useLoaderData();
  const options = dashboardQueryOptions(propertyId);
  const { data } = useSuspenseQuery(
    initial && initial.propertyId === propertyId ? { ...options, initialData: initial } : options,
  );
  return <OperationsDashboard snapshot={data} />;
}

const workspaceContent: Record<WorkspaceKind, {
  ar: { title: string; subtitle: string; cards: { title: string; detail: string }[] };
  en: { title: string; subtitle: string; cards: { title: string; detail: string }[] };
}> = {
  platform: {
    ar: { title: "مركز التحكم بالمنصة", subtitle: "إدارة الشركات والخصائص والاشتراكات التشغيلية والدعم على مستوى المنصة.", cards: [
      { title: "الشركات والفنادق", detail: "سجل الشركات والخصائص التابعة لها" },
      { title: "التفعيل والفترة التجريبية", detail: "حالة التفعيل وفترات التجربة والسماح" },
      { title: "الخصائص والباقات", detail: "حدود الاستخدام والخصائص المتاحة" },
      { title: "وصول فريق الدعم", detail: "طلبات الوصول المؤقت والمراجع" },
      { title: "سجل تدقيق المنصة", detail: "الأحداث الإدارية والتغييرات الحساسة" },
    ] },
    en: { title: "Platform Control Plane", subtitle: "Manage companies, properties, operational entitlements and support at platform level.", cards: [
      { title: "Companies & Properties", detail: "Company registry and managed properties" },
      { title: "Activation & Trial", detail: "Activation, trial and grace-period status" },
      { title: "Entitlements", detail: "Usage limits and enabled capabilities" },
      { title: "Support Access", detail: "Temporary support access requests and review" },
      { title: "Platform Audit", detail: "Administrative events and sensitive changes" },
    ] },
  },
  company: {
    ar: { title: "الإدارة المركزية ومكتب الشركة", subtitle: "رؤية موحدة لمحفظة الفنادق والإدارات المركزية والأشخاص والسياسات.", cards: [
      { title: "محفظة الفنادق", detail: "مقارنة الأداء ومتابعة حالة كل فندق" },
      { title: "الإدارات المركزية", detail: "المالية والموارد البشرية والمشتريات والخدمات المشتركة" },
      { title: "الأشخاص وإمكانية الوصول", detail: "حسابات الدخول والتعيينات ونطاقات العمل" },
      { title: "دليل الموظفين", detail: "ملفات الموظفين منفصلة عن حسابات الدخول" },
      { title: "تعيينات الأدوار", detail: "الأدوار والعضويات وخطوط التقارير" },
      { title: "تقارير المحفظة", detail: "تقارير تشغيلية ومالية على النطاق المصرح" },
    ] },
    en: { title: "Company & Head Office", subtitle: "A consolidated view of the hotel portfolio, central departments, people and policies.", cards: [
      { title: "Property Portfolio", detail: "Compare performance and monitor each property" },
      { title: "Central Departments", detail: "Finance, HR, procurement and shared services" },
      { title: "People & Access", detail: "Login accounts, assignments and work scopes" },
      { title: "Employee Directory", detail: "Employee records remain separate from login accounts" },
      { title: "Role Assignments", detail: "Roles, memberships and reporting relationships" },
      { title: "Portfolio Reports", detail: "Operational and financial reports within assigned scope" },
    ] },
  },
  property: {
    ar: { title: "عمليات الفندق", subtitle: "إدارة التشغيل اليومي للفندق.", cards: [] },
    en: { title: "Property Operations", subtitle: "Manage day-to-day hotel operations.", cards: [] },
  },
  employee: {
    ar: { title: "بوابة الموظف", subtitle: "مساحة شخصية للموظف لمتابعة بياناته وطلباته ومهامه.", cards: [
      { title: "ملفي الوظيفي", detail: "بيانات الملف الوظيفي المعتمدة" },
      { title: "طلباتي", detail: "طلبات الإجازة والموارد البشرية والخدمات" },
      { title: "الورديات والحضور", detail: "جدول الورديات وسجل الحضور بعد الربط" },
      { title: "المهام المسندة", detail: "المهام المرتبطة بدورك وإدارتك" },
    ] },
    en: { title: "Employee Self-service", subtitle: "A personal space for employee details, requests and assigned work.", cards: [
      { title: "My Employment Profile", detail: "Your approved employment record" },
      { title: "My Requests", detail: "Leave, HR and service requests" },
      { title: "Shifts & Attendance", detail: "Shift schedule and attendance after integration" },
      { title: "Assigned Tasks", detail: "Work assigned to your role and department" },
    ] },
  },
  guest: {
    ar: { title: "بوابة النزيل", subtitle: "كل ما يخص إقامة النزيل وطلباته وخدمات الفندق.", cards: [
      { title: "إقامتي", detail: "تفاصيل الحجز والإقامة الحالية" },
      { title: "خدمات الفندق", detail: "استعراض الخدمات وإرسال الطلبات" },
      { title: "الرسائل", detail: "التواصل مع فريق الفندق" },
      { title: "التقييم والملاحظات", detail: "مشاركة تجربة الإقامة" },
    ] },
    en: { title: "Guest Portal", subtitle: "Everything related to the guest stay, requests and hotel services.", cards: [
      { title: "My Stay", detail: "Current reservation and stay details" },
      { title: "Hotel Services", detail: "Explore services and submit requests" },
      { title: "Messages", detail: "Communicate with the property team" },
      { title: "Feedback", detail: "Share your stay experience" },
    ] },
  },
  owner: {
    ar: { title: "تقارير المالك والمستثمر", subtitle: "متابعة مؤشرات المحفظة والنتائج المالية دون الوصول إلى تفاصيل تشغيلية غير مصرح بها.", cards: [
      { title: "محفظة الاستثمارات", detail: "نظرة مجمعة على الفنادق التابعة" },
      { title: "الأداء التشغيلي", detail: "مؤشرات الإشغال والإيرادات والكفاءة" },
      { title: "التقارير المالية", detail: "ملخصات مالية معتمدة للنطاق المصرح" },
      { title: "المستندات", detail: "تقارير ومحاضر ومستندات مجلس الإدارة" },
    ] },
    en: { title: "Owner & Investor Reporting", subtitle: "Review portfolio indicators and financial results without exposing unauthorized operational details.", cards: [
      { title: "Investment Portfolio", detail: "Consolidated view of managed properties" },
      { title: "Operating Performance", detail: "Occupancy, revenue and efficiency indicators" },
      { title: "Financial Reports", detail: "Approved financial summaries within authorized scope" },
      { title: "Documents", detail: "Reports, minutes and board materials" },
    ] },
  },
};

const icons = [Building2, CalendarClock, ShieldCheck, Headset, FileCheck2, FileBarChart, Users, Hotel, Wallet, Warehouse, ClipboardList, MessageSquare, Sparkles, FileText, KeyRound, LayoutDashboard];

function WorkspaceLanding({ workspace }: { workspace: WorkspaceKind }) {
  const { locale } = usePreferences();
  const { previewRole, scope } = useWorkspace();
  const content = workspaceContent[workspace][locale];
  const role = getRoleDefinition(previewRole);
  const scopeLabel = {
    ar: { platform: "نطاق المنصة", company: "نطاق الشركة", group: "نطاق المجموعة / المنطقة", property: "نطاق الفندق", department: "نطاق الإدارة", self: "النطاق الشخصي", guest: "نطاق النزيل", owner: "نطاق المالك" },
    en: { platform: "Platform scope", company: "Company scope", group: "Group / region scope", property: "Property scope", department: "Department scope", self: "Personal scope", guest: "Guest scope", owner: "Owner scope" },
  }[locale][scope];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5 md:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="rounded-full border border-dashed px-2.5 py-1">{locale === "ar" ? "معاينة واجهة فقط" : "UI preview only"}</span>
          <span className="rounded-full border px-2.5 py-1">{scopeLabel}</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{content.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{content.subtitle}</p>
        <p className="mt-3 text-xs text-muted-foreground">{role.name[locale]} · {role.description[locale]}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{locale === "ar" ? "استكشف وحدات مساحة العمل" : "Explore workspace modules"}</p>
        {workspace === "property" && <Link to="/operations" className="inline-flex h-9 items-center rounded-md border border-input bg-card px-3 text-xs font-medium transition-colors hover:bg-accent">{locale === "ar" ? "فتح مركز العمليات" : "Open operations"}</Link>}
        {(workspace==="platform"||workspace==="company")&&<Link to="/administration" className="inline-flex h-9 items-center rounded-md border border-input bg-card px-3 text-xs font-medium transition-colors hover:bg-accent">
          {locale === "ar" ? "فتح مركز الإدارة" : "Open administration"}
        </Link>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {content.cards.map((card, index) => {
          const Icon = icons[index % icons.length] ?? Building2;
          return (
            <div key={card.title} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-foreground"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">{locale === "ar" ? "غير متصل" : "Not connected"}</span>
              </div>
              <h2 className="mt-4 text-sm font-semibold">{card.title}</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{card.detail}</p>
              <p className="mt-4 border-t pt-3 text-[11px] text-muted-foreground">{locale === "ar" ? "واجهة تأسيسية — لا توجد بيانات تشغيل حقيقية" : "Screen foundation — no live operating data"}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OverviewError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <div className="panel"><ErrorState onRetry={() => { void router.invalidate(); reset(); }} /></div>;
}
