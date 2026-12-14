import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound, Plus, ShieldCheck, UserRound, Users } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getRoleDefinition, ROLE_DEFINITIONS, ROLE_MODULE_ACCESS } from "@/config/access";
import { moduleHead } from "@/config/head";
import { canTransitionLoginAccountStatus, getAllowedLoginAccountTransitions, getRoleAssignmentLifecycleStatus, validateEmployeePlacement, validateRoleAssignmentPlacement, type AccountStatus, type EmploymentStatus, type EmployeeRecord, type LoginAccount, type RoleAssignment, validateRoleAssignmentEligibility, transitionEmploymentStatus } from "@/services/people-access";
import { canManagePeopleAccessPreview } from "@/config/access";
import { usePreferences } from "@/providers/preferences-provider";
import { createOrganizationFixture } from "@/services/organization-structure";
import { DEFAULT_PROPERTY_ID } from "@/services/properties";
import { useWorkspace } from "@/providers/workspace-provider";
import { usePeopleAccessPreview } from "@/providers/people-access-preview-provider";
import { ROLES, type Role, type ScopeKind } from "@/types";
import {LiveWorkforcePage} from "@/components/property/live-workforce-page";
import { HrDevelopmentPreview } from "@/components/property/hr-development-preview";

export const Route = createFileRoute("/people-access")({
  head: () => moduleHead("peopleAccess"),
  validateSearch:(search:Record<string,unknown>):{preview?:"demo";section?:"hr-development";hrTab?:"documents"}=>({...((search["preview"]==="demo"||search["section"]==="hr-development")?{preview:"demo" as const}:{}),...(search["section"]==="hr-development"?{section:"hr-development" as const,...(search["hrTab"]==="documents"?{hrTab:"documents" as const}:{})}:{})}),
  component: PeopleAccessPageWithLive,
});


const permissionModules = [
  { id: "reservations", ar: "الحجوزات", en: "Reservations" },
  { id: "frontDesk", ar: "الاستقبال والإقامة", en: "Front desk & stays" },
  { id: "rooms", ar: "الغرف والإتاحة", en: "Rooms & availability" },
  { id: "housekeeping", ar: "التدبير الفندقي", en: "Housekeeping" },
  { id: "maintenance", ar: "الصيانة", en: "Maintenance" },
  { id: "folios", ar: "الفواتير والمدفوعات", en: "Folios & payments" },
  { id: "reports", ar: "التقارير", en: "Reports" },
  { id: "peopleAccess", ar: "الموظفون والصلاحيات", en: "People & access" },
  { id: "settings", ar: "إعدادات العقار", en: "Property settings" },
];
const permissionActions = [
  { id: "read", ar: "عرض", en: "Read" },
  { id: "create", ar: "إنشاء", en: "Create" },
  { id: "update", ar: "تعديل", en: "Update" },
  { id: "delete", ar: "حذف", en: "Delete" },
  { id: "approve", ar: "اعتماد", en: "Approve" },
  { id: "export", ar: "تصدير", en: "Export" },
  { id: "manage", ar: "إدارة", en: "Manage" },
];
const permissionScopes = [
  { id: "self", ar: "البيانات الشخصية فقط", en: "Self only" },
  { id: "assigned", ar: "المهام المسندة فقط", en: "Assigned records only" },
  { id: "department", ar: "القسم", en: "Department" },
  { id: "property", ar: "العقار", en: "Property" },
  { id: "group", ar: "مجموعة عقارات", en: "Property group" },
  { id: "company", ar: "الشركة", en: "Company" },
  { id: "platform", ar: "المنصة", en: "Platform" },
];

const employmentStatuses: EmploymentStatus[] = ["applicant", "onboarding", "active", "onLeave", "suspended", "ended"];
const scopes: ScopeKind[] = ["platform", "company", "group", "property", "department", "self", "guest", "owner"];

function PeopleAccessPageWithLive(){
 const {locale}=usePreferences(),{preview}=Route.useSearch(),{previewRole}=useWorkspace();
 const ar=locale==="ar",demo=preview==="demo",allowed=canManagePeopleAccessPreview(previewRole);
 // Actual access is decided by the authenticated server, never by a preview role.
 return <>{demo?<><div role="status" className="m-3 space-y-2 rounded-md border p-3 text-sm"><p className="font-semibold">{ar?"بيانات تجريبية فقط — لا تعدل سجلات الفندق الفعلية":"Demo data only — changes do not affect real hotel records"}</p><Link to="/people-access" search={{}} className="underline">{ar?"العودة للنظام الفعلي":"Return to live staff administration"}</Link></div><PeopleAccessPage/></>:<>{allowed&&<div className="p-3 text-xs"><Link to="/people-access" search={{preview:"demo"}} className="underline">{ar?"عرض بيئة المعاينة التجريبية (غير متصلة بالبيانات الفعلية)":"Open demo-only preview (not connected to live records)"}</Link></div>}<LiveWorkforcePage section="people"/></>}</>;
}
function PeopleAccessPage() {
  const {section,hrTab}=Route.useSearch();
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess } = useWorkspace();
  const ar = locale === "ar";
  const [organization] = useState(createOrganizationFixture);
  const { employees, setEmployees, accounts, setAccounts, assignments, setAssignments, events, setEvents } = usePeopleAccessPreview();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("EMP-1001");
  const [employmentStatusDraft, setEmploymentStatusDraft] = useState<EmploymentStatus>("active");
  const [employmentChangeReason, setEmploymentChangeReason] = useState("");
  const [search, setSearch] = useState("");
  const [showNewEmployee, setShowNewEmployee] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newJob, setNewJob] = useState("");
  const [newDepartment, setNewDepartment] = useState("PILOT-HK");
  const [newProperty, setNewProperty] = useState(DEFAULT_PROPERTY_ID);
  const [identifier, setIdentifier] = useState("");
  const [showAssignment, setShowAssignment] = useState(false);
  const [assignmentRole, setAssignmentRole] = useState<Role>("operationsDirector");
  const [assignmentScope, setAssignmentScope] = useState<ScopeKind>("company");
  const [assignmentScopeRef, setAssignmentScopeRef] = useState("COMP-DEMO-001");
  const [effectiveFrom, setEffectiveFrom] = useState("2026-12-01");
  const [effectiveTo, setEffectiveTo] = useState("");
  const [notice, setNotice] = useState("");
  const [permissionRole, setPermissionRole] = useState<Role>("housekeeping");
  const [permissionScope, setPermissionScope] = useState("assigned");
  const [permissionGrants, setPermissionGrants] = useState<Record<string, boolean>>({});
  const canManage = canManagePeopleAccessPreview(previewRole);
  const allowed = ["platform", "company"].includes(workspace) && canAccess("peopleAccess");
  const selected = employees.find((item) => item.id === selectedEmployeeId) ?? employees[0];
  const account = selected?.accountId ? accounts.find((item) => item.id === selected.accountId) : undefined;
  const selectedAssignments = account ? assignments.filter((item) => item.accountId === account.id) : [];
  const t = (value: { ar: string; en: string }) => value[locale];
  const visibleEmployees = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(ar ? "ar" : "en");
    return employees.filter((item) => !term || [item.id, item.name.ar, item.name.en, item.jobTitle, item.departmentId, item.email ?? "", item.phone ?? "", item.sourceCandidateId ?? "", item.sourceOfferId ?? ""].some((v) => v.toLocaleLowerCase(ar ? "ar" : "en").includes(term)));
  }, [ar, employees, search]);
  const activeEmployees = employees.filter((item) => item.employmentStatus === "active").length;
  const linkedAccounts = employees.filter((item) => Boolean(item.accountId)).length;
  const activeAssignments = assignments.filter((item) => item.status === "active").length;

  if (!allowed) return <div className="panel"><PermissionDenied /></div>;

  const addEvent = (employeeId: string, arText: string, enText: string) => setEvents((items) => [{ id: "EVT-" + Date.now(), employeeId, message: { ar: arText, en: enText } }, ...items].slice(0, 20));
  const updateEmployee = (id: string, patch: Partial<EmployeeRecord>) => {
    if (!canManage) return;
    setEmployees((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };
  const createEmployee = () => {
    if (!canManage) return;
    const code = newCode.trim().toUpperCase();
    if (!newName.trim() || !code || employees.some((item) => item.id.toLowerCase() === code.toLowerCase())) {
      setNotice(ar ? "أدخل اسم الموظف ورمزًا فريدًا." : "Enter an employee name and a unique employee code.");
      return;
    }
    const propertyId = newProperty === "company" ? undefined : newProperty;
    const placementError = validateEmployeePlacement(propertyId, newDepartment, organization.departments);
    if (placementError) {
      setNotice(ar ? "القسم لا يتبع نطاق العقار المختار. اختر قسمًا تابعًا لنفس الفندق أو الإدارة المركزية." : "The department does not belong to the selected scope. Choose a department for this property or the central office.");
      return;
    }
    const next: EmployeeRecord = { id: code, name: { ar: newName.trim(), en: newName.trim() }, jobTitle: newJob.trim() || (ar ? "غير محدد" : "Unspecified"), departmentId: newDepartment, ...(propertyId ? { propertyId } : {}), employmentStatus: "onboarding" };
    setEmployees((items) => [...items, next]);
    setSelectedEmployeeId(code);
    addEvent(code, "تم إنشاء ملف موظف فقط دون حساب دخول", "Employee record created without a login account");
    setNewName(""); setNewCode(""); setNewJob(""); setShowNewEmployee(false);
    setNotice(ar ? "تم إنشاء ملف الموظف في المعاينة فقط." : "Employee record created in preview only.");
  };
  const changeAccountStatus = (item: LoginAccount, nextStatus: AccountStatus) => {
    if (!canManage || !canTransitionLoginAccountStatus(item.status, nextStatus)) return;
    const linkedEmployee = item.employeeId ? employees.find((employee) => employee.id === item.employeeId) : undefined;
    if (nextStatus === "active" && linkedEmployee && linkedEmployee.employmentStatus !== "active") {
      setNotice(ar ? "لا يمكن تفعيل حساب الموظف قبل تحويل حالته الوظيفية إلى نشط." : "Activate the employee's employment status before activating this login account.");
      return;
    }
    setAccounts((list) => list.map((accountItem) => accountItem.id === item.id ? { ...accountItem, status: nextStatus } : accountItem));
    if (nextStatus === "revoked") {
      setAssignments((list) => list.map((assignment) =>
        assignment.accountId === item.id && ["active", "scheduled"].includes(assignment.status)
          ? { ...assignment, status: "revoked" } : assignment
      ));
    }
    if (item.employeeId) {
      const messages: Record<AccountStatus, { ar: string; en: string }> = {
        invited: { ar: "تم إنشاء دعوة دخول تجريبية", en: "Sample login invitation created" },
        active: { ar: "تم تفعيل حساب الدخول في المعاينة", en: "Login account activated in preview" },
        locked: { ar: "تم قفل حساب الدخول في المعاينة", en: "Login account locked in preview" },
        suspended: { ar: "تم إيقاف حساب الدخول في المعاينة", en: "Login account suspended in preview" },
        revoked: { ar: "تم إلغاء الوصول وإبطال التعيينات النشطة والمجدولة", en: "Access revoked; active and scheduled role assignments revoked" },
      };
      addEvent(item.employeeId, messages[nextStatus].ar, messages[nextStatus].en);
    }
    const labels: Record<AccountStatus, { ar: string; en: string }> = {
      invited: { ar: "دعوة معلقة", en: "Invitation pending" },
      active: { ar: "نشط", en: "Active" },
      locked: { ar: "مقفل", en: "Locked" },
      suspended: { ar: "موقوف", en: "Suspended" },
      revoked: { ar: "ملغي", en: "Revoked" },
    };
    setNotice(ar ? "تم تغيير حالة الحساب إلى " + labels[nextStatus].ar + " في المعاينة." : "Account status changed to " + labels[nextStatus].en + " in preview.");
  };
  const createAccount = () => {
    if (!selected || !canManage || !identifier.trim() || selected.accountId) return;
    let nextNumber = accounts.length + 1001;
    while (accounts.some((item) => item.id === "USR-" + String(nextNumber).padStart(4, "0"))) nextNumber += 1;
    const id = "USR-" + String(nextNumber).padStart(4, "0");
    const next: LoginAccount = { id, identifier: identifier.trim(), status: "invited", employeeId: selected.id };
    setAccounts((items) => [...items, next]);
    updateEmployee(selected.id, { accountId: id });
    addEvent(selected.id, "تم إنشاء دعوة حساب تجريبية؛ لم يتم إرسال بريد أو تفعيل دخول", "Sample account invitation created; no email sent and no sign-in activated");
    setIdentifier("");
    setNotice(ar ? "تم إنشاء الدعوة محليًا فقط، ولم يتم إرسالها." : "Invitation created locally only; nothing was sent.");
  };
  const addAssignment = () => {
    if (!selected || !account || !canManage || !assignmentScopeRef.trim()) return;
    const eligibilityError = validateRoleAssignmentEligibility(selected, account);
    if (eligibilityError) {
      setNotice(eligibilityError === "employee_not_active"
        ? (ar ? "لا يمكن منح دور جديد إلا لموظف على رأس العمل." : "A new role can only be granted to an actively employed person.")
        : eligibilityError === "account_not_active"
          ? (ar ? "يجب تفعيل حساب الدخول أولًا قبل إضافة تعيين دور." : "The login account must be active before adding a role assignment.")
          : (ar ? "ارتباط حساب الدخول بالملف الوظيفي غير متطابق." : "The login account is not linked to this employee record."));
      return;
    }
    if (effectiveTo && effectiveTo < effectiveFrom) { setNotice(ar ? "تاريخ الانتهاء يجب ألا يسبق تاريخ البداية." : "The end date cannot be earlier than the start date."); return; }
    const placementError = validateRoleAssignmentPlacement({ scope: assignmentScope, scopeRef: assignmentScopeRef.trim(), employee: selected, roleScope: getRoleDefinition(assignmentRole).scope, properties: organization.properties });
    if (placementError) { setNotice(ar ? "نطاق الدور لا يطابق الموظف أو العقار أو القسم المحدد." : "The selected role scope does not match this employee, property or department."); return; }
    const assignmentProperty = organization.properties.find((property) => property.id === (assignmentScope === "property" ? assignmentScopeRef.trim() : selected.propertyId));
    const businessTimeZone = assignmentProperty?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
    const businessDate = new Intl.DateTimeFormat("en-CA", { timeZone: businessTimeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const lifecycleStatus = getRoleAssignmentLifecycleStatus(effectiveFrom, effectiveTo || undefined, businessDate);
    if (!lifecycleStatus) { setNotice(ar ? "تواريخ سريان التعيين غير صالحة." : "The role assignment effective dates are invalid."); return; }
    const next: RoleAssignment = {
      id: "ASN-" + String(assignments.length + 1001), accountId: account.id, role: assignmentRole,
      scope: assignmentScope, scopeRef: assignmentScopeRef.trim(), effectiveFrom,
      ...(effectiveTo ? { effectiveTo } : {}), status: lifecycleStatus,
    };
    setAssignments((items) => [...items, next]);
    addEvent(selected.id, "تمت إضافة تعيين دور ونطاق تجريبي", "Sample role and scope assignment added");
    setShowAssignment(false);
    setNotice(ar ? "تمت إضافة التعيين إلى المعاينة." : "Assignment added to the preview.");
  };
  const applyEmploymentStatus = () => {
    if (!canManage || !selected) return;
    const result = transitionEmploymentStatus({
      employee: selected,
      nextStatus: employmentStatusDraft,
      reason: employmentChangeReason,
      actorEmployeeId: "preview-manager",
      occurredAt: new Date().toISOString(),
      businessDate: new Intl.DateTimeFormat("en-CA", { timeZone: organization.properties.find((property) => property.id === selected.propertyId)?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()),
      eventId: "EMP-EVT-" + Date.now(),
    });
    if (typeof result === "string") {
      const errors: Record<typeof result, { ar: string; en: string }> = {
        employee_not_found: { ar: "ملف الموظف غير موجود.", en: "Employee record was not found." },
        employment_transition_not_allowed: { ar: "الانتقال بين حالتي العمل غير مسموح. لا يمكن إعادة تفعيل سجل انتهت خدمته؛ أنشئ علاقة عمل جديدة.", en: "This employment transition is not allowed. Ended employment cannot be reactivated; create a new employment relationship." },
        employment_reason_required: { ar: "سبب تغيير حالة العمل إلزامي.", en: "A reason is required to change employment status." },
        employment_timestamp_invalid: { ar: "تعذر تسجيل هوية المنفذ أو توقيت التغيير.", en: "The actor identity or change timestamp is invalid." },
        employment_start_date_invalid: { ar: "تاريخ بدء العمل المسجل غير صالح؛ صحح بيانات العرض قبل التفعيل.", en: "The recorded hire date is invalid; correct the offer data before activation." },
        employment_start_date_not_reached: { ar: "لا يمكن تفعيل الموظف قبل تاريخ بدء العمل المحدد في العرض المقبول.", en: "The employee cannot become active before the accepted offer start date." },
      };
      setNotice(errors[result][locale]);
      return;
    }
    setEmployees((items) => items.map((item) => item.id === selected.id ? result.employee : item));
    setEvents((items) => [result.event, ...items].slice(0, 100));
    setEmploymentChangeReason("");
    setNotice(result.accessReviewRequired
      ? (ar ? "تم تغيير حالة العمل في المعاينة. يلزم مراجعة حساب الدخول وكل تعيينات الأدوار بصورة منفصلة قبل إغلاق الإجراء." : "Employment status changed in preview. Review the login account and every role assignment separately before closing this action.")
      : (ar ? "تم تغيير حالة العمل وتسجيل السبب في سجل الموظف." : "Employment status changed and the reason was added to the employee history."));
  };
  const employmentLabel = (status: EmploymentStatus) => ({
    applicant: ar ? "متقدم" : "Applicant", onboarding: ar ? "قيد التهيئة" : "Onboarding",
    active: ar ? "على رأس العمل" : "Active", onLeave: ar ? "إجازة" : "On leave",
    suspended: ar ? "موقوف مؤقتًا" : "Temporarily suspended", ended: ar ? "انتهت الخدمة" : "Employment ended",
  })[status];
  const accountLabel = (status: AccountStatus) => ({
    invited: ar ? "دعوة معلقة" : "Invitation pending", active: ar ? "نشط" : "Active",
    locked: ar ? "مقفل" : "Locked", suspended: ar ? "موقوف" : "Suspended", revoked: ar ? "ملغي" : "Revoked",
  })[status];
  const roleName = (role: Role) => getRoleDefinition(role).name[locale];

  return (
    <div className="space-y-5">
      <PageHeader crumb={ar ? "الأشخاص والوصول" : "People & access"} title={ar ? "ملفات الموظفين وحسابات الدخول" : "People, Accounts & Access"} subtitle={ar ? "افصل سجل الموظف عن هوية الدخول وتعيينات الأدوار، واحتفظ بتاريخ العمل والصلاحيات ونطاقاتها بشكل مستقل." : "Keep employee records, login identities and scoped role assignments separate, with independent employment and account histories."} meta={<Badge variant="outline">{ar ? "معاينة فقط" : "Preview only"}</Badge>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
        <div><p className="text-sm font-medium">{ar ? "إدارة الإجازات والغياب" : "Leave & absence management"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "أنواع الإجازات وطلبات الموظفين ومراجعة المديرين." : "Leave types, employee requests and manager review."}</p></div>
        <Link to="/leave-management" className="inline-flex min-h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted">{ar ? "فتح إدارة الإجازات" : "Open leave management"}</Link>
      </div>
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "لا توجد مصادقة أو دعوات فعلية أو صلاحيات خادمية. كل التغييرات محلية ومؤقتة. انتهاء العمل لا يحذف السجل، ولا يغيّر الحساب تلقائيًا دون مراجعة وصول." : "There is no real authentication, invitation delivery or server authorization. All changes are temporary local state. Ending employment preserves the record and does not silently change account status without an access review."}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Users} label={ar ? "ملفات الموظفين" : "Employee records"} value={employees.length} detail={ar ? "مستقلة عن حسابات الدخول" : "Separate from login accounts"} /><Metric icon={Users} label={ar ? "موظفون نشطون" : "Active employees"} value={activeEmployees} detail={ar ? "حسب حالة العمل" : "By employment status"} /><Metric icon={KeyRound} label={ar ? "حسابات مرتبطة" : "Linked accounts"} value={linkedAccounts} detail={ar ? "الربط اختياري" : "Link is optional"} /><Metric icon={ShieldCheck} label={ar ? "تعيينات أدوار نشطة" : "Active role assignments"} value={activeAssignments} detail={ar ? "كل تعيين له نطاق مستقل" : "Each assignment has its own scope"} /></div>
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      <Tabs key={section??"employees"} defaultValue={section??"employees"} dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="employees">{ar ? "الموظفون" : "Employees"}</TabsTrigger><TabsTrigger value="accounts">{ar ? "حسابات الدخول" : "Login accounts"}</TabsTrigger><TabsTrigger value="roles">{ar ? "الأدوار" : "Roles"}</TabsTrigger><TabsTrigger value="hr-development">{ar ? "التوظيف والأداء والتدريب والمستندات" : "Recruitment, performance, learning & documents"}</TabsTrigger><TabsTrigger value="permissions">{ar ? "محرر الصلاحيات" : "Permission editor"}</TabsTrigger></TabsList>
        <TabsContent value="employees" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "دليل الموظفين" : "Employee directory"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "إنشاء ملف موظف لا ينشئ حسابًا أو صلاحية." : "Creating an employee never creates a login or grants access."}</p></div><Button size="sm" onClick={() => setShowNewEmployee((v) => !v)} disabled={!canManage}><Plus className="me-1 size-4" />{ar ? "موظف جديد" : "New employee"}</Button></div>
          {showNewEmployee && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"><Field label={ar ? "اسم الموظف" : "Employee name"} value={newName} onChange={setNewName} /><Field label={ar ? "كود الموظف" : "Employee code"} value={newCode} onChange={setNewCode} placeholder="EMP-1005" /><Field label={ar ? "المسمى الوظيفي" : "Job title"} value={newJob} onChange={setNewJob} /><label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "العقار / النطاق الوظيفي" : "Property / employment scope"}</span><select value={newProperty} onChange={(event) => { const value = event.target.value; setNewProperty(value); const firstDepartment = organization.departments.find((item) => item.status === "active" && (value === "company" ? item.scope === "central" : item.scope === "property" && item.propertyId === value)); if (firstDepartment) setNewDepartment(firstDepartment.id); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="company">{ar ? "الإدارة المركزية" : "Head Office"}</option>{organization.properties.map((item) => <option key={item.id} value={item.id}>{item.name[locale]} · {item.code}</option>)}</select></label><label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "القسم" : "Department"}</span><select value={newDepartment} onChange={(event) => setNewDepartment(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{organization.departments.filter((item) => item.status === "active" && (newProperty === "company" ? item.scope === "central" : item.scope === "property" && item.propertyId === newProperty)).map((item) => <option key={item.id} value={item.id}>{item.name[locale]} · {item.code}</option>)}</select></label><div className="flex items-end gap-2"><Button size="sm" onClick={createEmployee}>{ar ? "إنشاء ملف فقط" : "Create employee only"}</Button><Button size="sm" variant="outline" onClick={() => setShowNewEmployee(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div></div>}
          <div className="relative"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ar ? "ابحث بالاسم أو الكود أو الوظيفة..." : "Search name, code or job title..."} /></div>
          <div className="grid gap-3 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]"><div className="space-y-2">{visibleEmployees.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedEmployeeId(item.id); setEmploymentStatusDraft(item.employmentStatus); setEmploymentChangeReason(""); }} aria-pressed={selected?.id === item.id} className={"w-full rounded-lg border p-3 text-start " + (selected?.id === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex items-start justify-between gap-2"><div><p className="font-medium">{t(item.name)}</p><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.jobTitle}</p></div><Badge variant="outline">{employmentLabel(item.employmentStatus)}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{item.departmentId} · {item.propertyId ?? "Company"}</p></button>)}</div>
            {selected && <div className="space-y-4 rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{t(selected.name)}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.id} · {selected.jobTitle}</p></div><Badge variant="outline">{employmentLabel(selected.employmentStatus)}</Badge></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"><Detail label={ar ? "القسم" : "Department"} value={selected.departmentId} /><Detail label={ar ? "العقار" : "Property"} value={selected.propertyId ?? (ar ? "الشركة" : "Company")} /><Detail label={ar ? "حساب الدخول" : "Login account"} value={account ? account.id + " · " + accountLabel(account.status) : (ar ? "لا يوجد حساب مرتبط" : "No linked account")} /><Detail label={ar ? "التعيينات" : "Role assignments"} value={String(selectedAssignments.length)} /><Detail label={ar ? "البريد الإلكتروني" : "Email"} value={selected.email ?? "—"} /><Detail label={ar ? "الهاتف" : "Phone"} value={selected.phone ?? "—"} /><Detail label={ar ? "تاريخ التعيين" : "Hire date"} value={selected.hireDate ?? "—"} /><Detail label={ar ? "نوع التوظيف" : "Employment type"} value={selected.employmentType ?? "—"} /><Detail label={ar ? "المرشح المصدر" : "Source candidate"} value={selected.sourceCandidateId ?? "—"} /><Detail label={ar ? "عرض العمل المصدر" : "Source offer"} value={selected.sourceOfferId ?? "—"} /></div><div className="space-y-2"><label className="block text-xs font-medium">{ar ? "حالة علاقة العمل" : "Employment status"}</label><select value={employmentStatusDraft} disabled={!canManage} onChange={(event) => setEmploymentStatusDraft(event.target.value as EmploymentStatus)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{employmentStatuses.map((status) => <option key={status} value={status}>{employmentLabel(status)}</option>)}</select><Field label={ar ? "سبب التغيير (إلزامي)" : "Change reason (required)"} value={employmentChangeReason} onChange={setEmploymentChangeReason} placeholder={ar ? "اكتب سبب تغيير الحالة" : "Explain why employment status is changing"} /><Button size="sm" disabled={!canManage || !employmentChangeReason.trim() || employmentStatusDraft === selected.employmentStatus} onClick={applyEmploymentStatus}>{ar ? "تأكيد تغيير الحالة وتسجيله" : "Confirm status change & record it"}</Button>{(selected.employmentStatus === "ended" || selected.employmentStatus === "suspended") && <p className="text-xs text-amber-700">{ar ? "تغيير حالة العمل لا يوقف حساب الدخول تلقائيًا. يجب مراجعة الحساب وكل تعيينات الأدوار وإلغاء ما لم يعد مطلوبًا." : "Employment status does not automatically disable login. Review the account and every role assignment and revoke access that is no longer required."}</p>}</div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!canManage || Boolean(account)} onClick={() => setShowAssignment(false)}>{ar ? "لا يوجد حساب؟ أنشئه من تبويب الحسابات" : "No account? Create one in Login Accounts"}</Button></div><div><h4 className="text-sm font-semibold">{ar ? "تاريخ الموظف" : "Employee history"}</h4><div className="mt-2 space-y-2">{events.filter((event) => event.employeeId === selected.id).map((event) => <p key={event.id} className="rounded-md bg-muted/40 p-2 text-xs">{t(event.message)}</p>)}</div></div></div>}
          </div>
        </TabsContent>
        <TabsContent value="accounts" className="space-y-4">
          <div className="flex flex-wrap items-end gap-2"><div className="min-w-56 flex-1"><label className="mb-1 block text-xs font-medium">{ar ? "الموظف" : "Employee"}</label><select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{employees.map((item) => <option key={item.id} value={item.id}>{t(item.name)} · {item.id}</option>)}</select></div><div className="min-w-56 flex-1"><Field label={ar ? "معرّف الدخول (بريد أو اسم مستخدم)" : "Login identifier (email or username)"} value={identifier} onChange={setIdentifier} placeholder="user-id" /></div><Button size="sm" disabled={!canManage || !selected || Boolean(selected.accountId) || !identifier.trim()} onClick={createAccount}>{ar ? "إنشاء دعوة تجريبية" : "Create sample invitation"}</Button></div>
          <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[680px] text-sm"><thead className="bg-muted/40"><tr>{[ar ? "الحساب" : "Account", ar ? "معرّف الدخول" : "Login identifier", ar ? "الموظف المرتبط" : "Linked employee", ar ? "الحالة" : "Status", ar ? "الإجراء" : "Action"].map((label) => <th key={label} className="px-3 py-3 text-start text-xs text-muted-foreground">{label}</th>)}</tr></thead><tbody>{accounts.map((item) => <tr key={item.id} className="border-t"><td className="px-3 py-3 font-medium">{item.id}</td><td className="px-3 py-3">{item.identifier}</td><td className="px-3 py-3 text-xs">{employees.find((employee) => employee.id === item.employeeId)?.name[locale] ?? (ar ? "هوية خارجية" : "External identity")}</td><td className="px-3 py-3"><Badge variant={item.status === "active" ? "default" : "outline"}>{accountLabel(item.status)}</Badge></td><td className="px-3 py-3"><div className="flex flex-wrap gap-1">{getAllowedLoginAccountTransitions(item.status).map((nextStatus) => <Button key={nextStatus} size="sm" variant={nextStatus === "revoked" ? "ghost" : "outline"} disabled={!canManage} onClick={() => changeAccountStatus(item, nextStatus)}>{nextStatus === "active" ? (item.status === "invited" ? (ar ? "تفعيل الدعوة" : "Activate invitation") : (ar ? "إعادة التفعيل" : "Reactivate")) : nextStatus === "locked" ? (ar ? "قفل" : "Lock") : nextStatus === "suspended" ? (ar ? "إيقاف" : "Suspend") : (ar ? "إلغاء الوصول" : "Revoke access")}</Button>)}</div></td></tr>)}</tbody></table></div>
          <p className="text-xs text-muted-foreground">{ar ? "إنشاء الدعوة لا يرسل بريدًا ولا ينشئ جلسة دخول. إيقاف الحساب أو إلغاء الوصول لا يحذف ملف الموظف أو سجلاته." : "Creating an invitation does not send email or create a session. Suspending/revoking an account never deletes the employee record or its history."}</p>
        </TabsContent>
        <TabsContent value="roles" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "مصفوفة الأدوار ونطاق الوصول" : "Role & scope matrix"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "يمكن للحساب حمل عدة أدوار؛ كل تعيين يحدد نطاقه وفترته." : "An account may hold multiple roles; each assignment has its own scope and effective dates."}</p></div><Button size="sm" onClick={() => setShowAssignment((value) => !value)} disabled={!canManage || !account || account.status !== "active"}><Plus className="me-1 size-4" />{ar ? "إضافة تعيين" : "Add assignment"}</Button></div>
          {showAssignment && account && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-2"><SelectField label={ar ? "الدور" : "Role"} value={assignmentRole} onChange={(value) => { const role = value as Role; setAssignmentRole(role); setAssignmentScope(getRoleDefinition(role).scope); }} options={ROLES.map((role) => [role, roleName(role)])} /><SelectField label={ar ? "نطاق التعيين" : "Assignment scope"} value={assignmentScope} onChange={(value) => setAssignmentScope(value as ScopeKind)} options={scopes.map((scope) => [scope, scope])} /><Field label={ar ? "مرجع النطاق" : "Scope reference"} value={assignmentScopeRef} onChange={setAssignmentScopeRef} placeholder="COMP-DEMO-001 / PILOT-01 / DEPT-ID" /><Field label={ar ? "تاريخ البداية" : "Effective from"} value={effectiveFrom} onChange={setEffectiveFrom} type="date" /><Field label={ar ? "تاريخ الانتهاء (اختياري)" : "Effective to (optional)"} value={effectiveTo} onChange={setEffectiveTo} type="date" /><div className="flex items-end gap-2"><Button size="sm" onClick={addAssignment}>{ar ? "حفظ التعيين التجريبي" : "Save sample assignment"}</Button><Button size="sm" variant="outline" onClick={() => setShowAssignment(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div></div>}
          <div className="rounded-lg border p-3"><label className="mb-2 block text-xs font-medium">{ar ? "الحساب المستهدف" : "Target account"}</label><select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{employees.map((item) => <option key={item.id} value={item.id}>{t(item.name)} · {item.accountId ?? (ar ? "لا يوجد حساب" : "No account")}</option>)}</select></div>
          {account ? <div className="space-y-2">{selectedAssignments.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{roleName(item.role)}</p><p className="mt-1 text-xs text-muted-foreground">{item.scope} · {item.scopeRef} · {item.effectiveFrom}{item.effectiveTo ? " → " + item.effectiveTo : ""}</p></div><div className="flex items-center gap-2"><Badge variant="outline">{item.status}</Badge><Button size="sm" variant="ghost" disabled={!canManage || item.status === "revoked"} onClick={() => { if (!canManage || item.status === "revoked") return; setAssignments((list) => list.map((a) => a.id === item.id ? { ...a, status: "revoked" } : a)); }}>{ar ? "إلغاء التعيين" : "Revoke assignment"}</Button></div></div>)}</div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{ar ? "لا يوجد حساب دخول؛ لا يمكن إضافة تعيينات أدوار قبل إنشاء حساب منفصل." : "No login account is linked; role assignments require a separate account first."}</p>}
          <div className="space-y-2"><h3 className="font-semibold">{ar ? "قوالب الأدوار" : "Role templates"}</h3>{ROLE_DEFINITIONS.map((definition) => <div key={definition.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{definition.name[locale]}</p><p className="mt-1 text-xs text-muted-foreground">{definition.description[locale]} · {definition.scope}</p></div><Badge variant="outline">{ROLE_MODULE_ACCESS[definition.id].length} {ar ? "أقسام ظاهرة في المعاينة" : "preview modules"}</Badge></div>)}</div>

        </TabsContent>
        <TabsContent value="hr-development" className="space-y-4"><HrDevelopmentPreview key={hrTab??"recruitment"} initialTab={hrTab??"recruitment"} ar={ar} employees={employees} onEmployeeCreated={(employee) => { setEmployees((items) => [...items, employee]); setEvents((items) => [{ id: "EVT-" + employee.id + "-PREBOARDING", employeeId: employee.id, message: { ar: "تم إنشاء ملف الموظف من تهيئة مرشح مقبول؛ لم يتم إنشاء حساب دخول.", en: "Employee record created from accepted candidate preboarding; no login account was created." } }, ...items]); }} /></TabsContent>
        <TabsContent value="permissions" className="space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-muted-foreground">{ar ? "محرر الصلاحيات في وضع المعاينة المحلية. التغييرات لا تُحفظ في الخادم ولا تمنح وصولًا فعليًا. لا يمكن لأي موظف منح نفسه صلاحيات أو تجاوز نطاق تفويضه." : "Permission editing is a local preview. Changes are not persisted on a server and do not grant real access. Employees cannot grant themselves permissions or exceed their delegation scope."}</div>
          <div className="grid gap-3 rounded-xl border p-4 md:grid-cols-2">
            <SelectField label={ar ? "الدور المستهدف" : "Target role"} value={permissionRole} onChange={(value) => { setPermissionRole(value as Role); setPermissionScope(getRoleDefinition(value as Role).scope); }} options={ROLES.map((role) => [role, roleName(role)])} />
            <SelectField label={ar ? "النطاق الافتراضي" : "Default scope"} value={permissionScope} onChange={setPermissionScope} options={permissionScopes.map((scope) => [scope.id, ar ? scope.ar : scope.en])} />
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[850px] text-sm">
              <thead className="bg-muted/50"><tr><th className="px-3 py-3 text-start">{ar ? "القسم" : "Module"}</th>{permissionActions.map((action) => <th key={action.id} className="px-2 py-3 text-center text-xs">{ar ? action.ar : action.en}</th>)}</tr></thead>
              <tbody>{permissionModules.map((module) => <tr key={module.id} className="border-t"><th className="px-3 py-3 text-start font-medium">{ar ? module.ar : module.en}</th>{permissionActions.map((action) => { const key = permissionRole + ":" + module.id + ":" + action.id; const enabled = permissionGrants[key] ?? (action.id === "read" && ROLE_MODULE_ACCESS[permissionRole].includes(module.id as never)); const sensitive = ["delete", "approve", "manage"].includes(action.id); return <td key={action.id} className="px-2 py-3 text-center"><input type="checkbox" aria-label={(ar ? module.ar : module.en) + " — " + (ar ? action.ar : action.en)} checked={enabled} disabled={!canManage || (sensitive && ["housekeeping", "maintenance", "frontDesk"].includes(permissionRole))} onChange={(event) => setPermissionGrants((old) => ({ ...old, [key]: event.target.checked }))} className="size-4 accent-primary disabled:opacity-30" /></td>; })}</tr>)}</tbody>
            </table>
          </div>
          <div className="rounded-xl border p-4"><h3 className="font-semibold">{ar ? "قواعد النطاق والتفويض" : "Scope & delegation rules"}</h3><ul className="mt-2 list-disc space-y-1 ps-5 text-xs leading-6 text-muted-foreground"><li>{ar ? "موظف التدبير والصيانة يرى المهام المسندة إليه فقط ما لم يمنح المشرف نطاقًا أوسع." : "Housekeeping and maintenance staff see only assigned work unless a supervisor explicitly grants broader scope."}</li><li>{ar ? "صلاحيات الاعتماد والحذف وإدارة المستخدمين عالية الحساسية وتتطلب تفويضًا منفصلًا ومراجعة." : "Approval, deletion and user-management permissions are sensitive and require separate delegation and review."}</li><li>{ar ? "نطاق العقار لا يسمح تلقائيًا بالوصول إلى عقار آخر، ونطاق الشركة لا يمنح تنفيذ معاملات محلية دون تفويض." : "Property scope never grants access to another property; company scope does not automatically authorize local transactions."}</li><li>{ar ? "الصلاحيات الفعلية يجب التحقق منها على الخادم في كل طلب، مع الرفض الافتراضي وسجل تدقيق." : "Real permissions must be checked server-side on every request, with deny-by-default and audit logging."}</li></ul></div>
          <div className="flex justify-end"><Button size="sm" variant="outline" disabled={!canManage} onClick={() => { if (!canManage) return; setPermissionGrants({}); setNotice(ar ? "تمت إعادة محرر الصلاحيات إلى القوالب الافتراضية في المعاينة." : "Permission editor reset to role-template defaults in preview."); }}>{ar ? "إعادة القوالب الافتراضية" : "Reset template defaults"}</Button></div>
        </TabsContent>
      </Tabs>
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>{ar ? "الأدوار هنا قوالب عرض وليست منح صلاحية حقيقية. يجب أن يتحقق الخادم من هوية الحساب وحالته والتعيين ونطاقه وفترته، وأن يمنع الوصول بعد انتهاء أو إلغاء التعيين. العلاقة الإدارية أو الوظيفية لا تنشئ صلاحيات." : "Roles are preview templates, not real grants. The server must validate account identity/status, assignment, scope and effective dates, and deny access after expiry or revocation. Administrative or functional reporting does not create permissions."}</p></section>
    </div>
  );
}
function Metric({ icon: Icon, label, value, detail }: { icon: typeof Users; label: string; value: number; detail: string }) {
  return <article className="panel p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></article>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-md bg-muted/30 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value}</p></div>;
}
function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}
