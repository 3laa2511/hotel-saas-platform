import { WorkspaceTabs } from "@/components/common/workspace-tabs";
import { MESSAGES } from "@/i18n/config";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkspaceChoices } from "@/components/common/workspace-choices";
import { useEffect, useState } from "react";
import { GroupBillingConsole } from "./group-billing-console";
import { CorporateAgingConsole } from "./corporate-aging-console";
import { CorporateAccountConsole } from "./corporate-account-console";
import { GroupStayConsole } from "./group-stay-console";
import { StaffGroupConsole } from "./staff-group-console";
import { StaffOfferConsole } from "./staff-offer-console";
import { ClipboardCheck, Wrench, Clock3, Users, Wallet, Tags } from "lucide-react";
import { operationsCapabilities, type OperationsCapabilities } from "@/lib/operations-access";
import { CleaningTasksConsole } from "./cleaning-tasks-console";
import { CleaningDispatch } from "./cleaning-dispatch";
import { HousekeepingReadinessConsole } from "./housekeeping-readiness-console";
import { HousekeepingPerformance } from "./housekeeping-performance";
import { MaintenanceConsole } from "./maintenance-console";
import { MaintenanceAssignments } from "./maintenance-assignments";
import { MaintenanceAnalytics } from "./maintenance-analytics";
import { OperationalTeamsConsole } from "./operational-teams-console";
import { RoomHistoryReport } from "./room-history-report";
import { PreventiveMaintenance } from "./preventive-maintenance";
import { WorkforceConsole } from "./workforce-console";
import { DevelopmentConsole } from "./development-console";
import { HrDocumentsConsole } from "./hr-documents-console";
import { WorkforcePushSettings } from "./workforce-push-settings";

type Scope = { companyId: string; propertyId: string };
type Area = "cleaning" | "maintenance" | "workforce" | "groups" | "receivables" | "offers";

export function LiveOperations({scope, token, ar, onExpired}: {
  scope: Scope; token: string; ar: boolean; onExpired: () => void;
}) {
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  const [permissions, setPermissions] = useState<OperationsCapabilities | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  const { companyId, propertyId } = scope;

  useEffect(() => {
    const controller = new AbortController();
    setPermissions(null);
    setArea(null);
    setFailed(false);
    void (async () => {
      try {
        const response = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ action: "operationsAccess", companyId, propertyId }),
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw Error("unavailable");
        const value = operationsCapabilities.parse(await response.json());
        if (value.companyId !== companyId || value.propertyId !== propertyId) throw Error("scope");
        if (!controller.signal.aborted) setPermissions(value);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    })();
    return () => controller.abort();
  }, [token, companyId, propertyId, revision]);

  const common = {scope, token, ar};
  const options = permissions ? [
    {id:"groups" as const,allowed:permissions.groups,icon:Users,label:ar?"الحجوزات الجماعية":"Group bookings"},
    {id:"receivables" as const,allowed:permissions.receivables,icon:Wallet,label:ar?"حسابات الشركات والتحصيل":"Corporate accounts and collections"},
    {id:"offers" as const,allowed:permissions.offers,icon:Tags,label:ar?"العروض الخاصة":"Special offers"},
    {id: "cleaning" as const, allowed: permissions.cleaning || permissions.frontDesk, icon: ClipboardCheck, label: ar ? "النظافة وجاهزية الغرف" : "Housekeeping & readiness"},
    {id: "maintenance" as const, allowed: permissions.maintenanceManager || permissions.technician || permissions.cleaning || permissions.frontDesk, icon: Wrench, label: ar ? "الصيانة وبلاغات الأعطال" : "Maintenance & defects"},
    {id: "workforce" as const, allowed: permissions.workforceManager || permissions.workforceSelf, icon: Clock3, label: ar ? "العمل والحضور والموارد البشرية" : "Work, attendance & HR"},
  ].filter((option) => option.allowed) : [];

  if (failed) return <section className="rounded-xl border p-4 text-sm">
    <p role="status">{ar ? "تعذر التحقق من صلاحيات التشغيل لهذا الفندق." : "Could not verify operating permissions for this hotel."}</p>
    <button type="button" className="mt-2 rounded-md border px-3 py-2" onClick={() => refresh((n) => n + 1)}>{ar ? "إعادة المحاولة" : "Retry"}</button>
  </section>;
  if (!permissions) return <p role="status" className="text-sm text-muted-foreground">{ar ? "جارٍ التحقق من صلاحيات التشغيل..." : "Checking operating permissions..."}</p>;
  if (!options.length) return <section className="rounded-2xl border border-dashed bg-card p-6 sm:p-8">
    <div className="mx-auto max-w-xl text-center">
      <h2 className="text-lg font-semibold">{ar ? "لا توجد أدوات تشغيل مفعّلة لهذا الحساب بعد" : "No operational tools are enabled for this account yet"}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{ar ? "يحتاج مدير الفندق إلى إسناد القسم والدور التشغيلي الصحيح لهذا الحساب من إدارة فريق العمل. إذا كان الحساب جديدًا، تأكد أيضًا من إعداد الغرف والوحدات أولًا. موظفو الاستقبال يستخدمون تبويب الاستقبال والحجوزات." : "The hotel manager must assign the correct department and operational role in Team & Access. For a new hotel, configure rooms and units before expecting live work queues. Front-desk employees should use Reception & bookings."}</p>
      <button type="button" className="mt-4 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted" onClick={() => refresh((n) => n + 1)}>{ar ? "إعادة التحقق من الصلاحيات" : "Recheck access"}</button>
    </div>
  </section>;

  return <section className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">{ar ? "تشغيل الفندق" : "Hotel operations"}</h2>
      <button type="button" className="rounded-md border px-3 py-2 text-xs" onClick={() => refresh((n) => n + 1)}>{ar ? "تحديث الصلاحيات" : "Refresh permissions"}</button>
    </div>
    <WorkspaceChoices label={messages.operationsWorkspaces} choices={options}
      selected={area} onSelect={id => setArea(current => current === id ? null : id)} />
    {!area && <p className="rounded-xl border border-dashed bg-muted/30 p-5 text-sm text-muted-foreground">{messages.chooseDepartment}</p>}
    {area==="groups" && permissions.groups && <WorkspaceTabs ar={ar} label={messages.groupBookings} panels={[
      {id:"bookings",label:messages.groupBookings,content:<StaffGroupConsole {...common}/>},
      {id:"stays",label:messages.groupStays,allowed:permissions.frontDesk,content:<GroupStayConsole {...common}/>},
    ]}/>}
    {area==="receivables" && permissions.receivables && <WorkspaceTabs ar={ar} label={messages.corporateAccounts} panels={[
      {id:"accounts",label:messages.corporateAccounts,content:<CorporateAccountConsole {...common}/>},
      {id:"billing",label:messages.groupBilling,content:<GroupBillingConsole {...common}/>},
      {id:"aging",label:messages.aging,content:<CorporateAgingConsole {...common}/>},
    ]}/> }
    {area==="offers" && permissions.offers && <StaffOfferConsole {...common}/>}
    {area === "cleaning" && (permissions.cleaning || permissions.frontDesk) && (
      <Tabs
        key={companyId + ":" + propertyId + ":cleaning"}
        defaultValue={permissions.cleaningManager || permissions.frontDesk ? "readiness" : "tasks"}
        dir={ar ? "rtl" : "ltr"}
        className="min-w-0"
      >
        <TabsList aria-label={messages.cleaningWorkspace} className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl border bg-muted/40 p-1">
          {(permissions.cleaningManager || permissions.frontDesk) && <TabsTrigger value="readiness" className="min-h-10">{messages.roomReadiness}</TabsTrigger>}
          {permissions.cleaning && <TabsTrigger value="tasks" className="min-h-10">{messages.cleaningTasks}</TabsTrigger>}
          {permissions.cleaningManager && <TabsTrigger value="dispatch" className="min-h-10">{messages.staffDistribution}</TabsTrigger>}
          {permissions.cleaningManager && <TabsTrigger value="quality" className="min-h-10">{messages.qualityReports}</TabsTrigger>}
        </TabsList>
        {(permissions.cleaningManager || permissions.frontDesk) && <TabsContent value="readiness"><HousekeepingReadinessConsole {...common} /></TabsContent>}
        {permissions.cleaning && <TabsContent value="tasks"><CleaningTasksConsole {...common} onExpired={onExpired}/></TabsContent>}
        {permissions.cleaningManager && <TabsContent value="dispatch"><CleaningDispatch {...common}/></TabsContent>}
        {permissions.cleaningManager && <TabsContent value="quality"><WorkspaceTabs ar={ar} label={messages.qualityReports} panels={[
          {id:"performance",label:messages.performance,content:<HousekeepingPerformance {...common}/>},
          {id:"history",label:messages.cleaningHistory,content:<OperationalTeamsConsole {...common} showMaintenance={false}/>},
        ]}/></TabsContent>}
      </Tabs>
    )}
    {area === "maintenance" && (
      <Tabs
        key={companyId + ":" + propertyId + ":maintenance"}
        defaultValue={permissions.maintenanceManager || permissions.cleaning || permissions.frontDesk ? "requests" : "assignments"}
        dir={ar ? "rtl" : "ltr"}
      >
        <TabsList aria-label={messages.maintenanceWorkspace} className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl border bg-muted/40 p-1">
          {(permissions.maintenanceManager || permissions.cleaning || permissions.frontDesk) && <TabsTrigger className="min-h-10" value="requests">{messages.maintenanceRequests}</TabsTrigger>}
          {(permissions.maintenanceManager || permissions.technician) && <TabsTrigger className="min-h-10" value="assignments">{messages.maintenanceAssignments}</TabsTrigger>}
          {permissions.maintenanceManager && <>
            <TabsTrigger className="min-h-10" value="preventive">{messages.preventiveMaintenance}</TabsTrigger>
            <TabsTrigger className="min-h-10" value="reports">{messages.qualityReports}</TabsTrigger>
          </>}
        </TabsList>
        {(permissions.maintenanceManager || permissions.cleaning || permissions.frontDesk) && <TabsContent value="requests"><MaintenanceConsole {...common}/></TabsContent>}
        {(permissions.maintenanceManager || permissions.technician) && <TabsContent value="assignments"><MaintenanceAssignments {...common}/></TabsContent>}
        {permissions.maintenanceManager && <>
          <TabsContent value="preventive"><PreventiveMaintenance {...common}/></TabsContent>
          <TabsContent value="reports"><WorkspaceTabs ar={ar} label={messages.qualityReports} panels={[
            {id:"analytics",label:messages.performance,content:<MaintenanceAnalytics {...common}/>},
            {id:"history",label:messages.maintenanceHistory,content:<RoomHistoryReport {...common}/>},
            {id:"teams",label:messages.teams,content:<OperationalTeamsConsole {...common} showCleaning={false}/>},
          ]}/></TabsContent>
        </>}
      </Tabs>
    )}
    {area === "workforce" && (permissions.workforceSelf || permissions.workforceManager) && <WorkspaceTabs ar={ar} label={messages.employeeWorkspace} panels={[
      {id:"attendance",label:messages.workAndAttendance,content:<WorkforceConsole scope={scope} token={token} language={ar ? "ar" : "en"} manager={permissions.workforceManager} onExpired={onExpired}/>},
      {id:"notifications",label:messages.notifications,allowed:permissions.workforceSelf,content:<WorkforcePushSettings {...common}/>},
      {id:"development",label:messages.development,content:<DevelopmentConsole {...common} manager={permissions.workforceManager} onExpired={onExpired}/>},
      {id:"documents",label:messages.documents,content:<HrDocumentsConsole {...common} manager={permissions.workforceManager} onExpired={onExpired}/>},
    ]}/> }
  </section>;
}
