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
    <div className="grid gap-2 sm:grid-cols-3">
      {options.map(({id, label, icon: Icon}) => <button key={id} type="button" aria-pressed={area === id}
        className={"flex items-center gap-2 rounded-lg border p-3 text-start text-sm font-medium " + (area === id ? "border-primary bg-accent" : "hover:bg-muted")}
        onClick={() => setArea((current) => current === id ? null : id)}>
        <Icon className="size-5 shrink-0 text-primary" />{label}
      </button>)}
    </div>
    {area==="groups" && permissions.groups && <div className="space-y-3"><StaffGroupConsole {...common}/>{permissions.frontDesk && <GroupStayConsole {...common}/>}</div>}
    {area==="receivables" && permissions.receivables && <div className="space-y-3"><CorporateAccountConsole {...common}/><GroupBillingConsole {...common}/><CorporateAgingConsole {...common}/></div>}
    {area==="offers" && permissions.offers && <StaffOfferConsole {...common}/>}
    {area === "cleaning" && (permissions.cleaning || permissions.frontDesk) && <div className="space-y-3">
      {(permissions.cleaningManager || permissions.frontDesk) && <HousekeepingReadinessConsole {...common} />}
      {permissions.cleaning && <CleaningTasksConsole {...common} onExpired={onExpired}/>}
      {permissions.cleaningManager && <>
        <CleaningDispatch {...common}/>
        <HousekeepingPerformance {...common}/>
        <OperationalTeamsConsole {...common} showMaintenance={false}/>
      </>}
    </div>}
    {area === "maintenance" && <div className="space-y-3">
      {(permissions.maintenanceManager || permissions.cleaning || permissions.frontDesk) && <MaintenanceConsole {...common}/>}
      {(permissions.maintenanceManager || permissions.technician) && <MaintenanceAssignments {...common}/>}
      {permissions.maintenanceManager && <>
        <PreventiveMaintenance {...common}/>
        <MaintenanceAnalytics {...common}/>
        <RoomHistoryReport {...common}/>
        <OperationalTeamsConsole {...common} showCleaning={false}/>
      </>}
    </div>}
    {area === "workforce" && (permissions.workforceSelf || permissions.workforceManager) && <div className="space-y-3">
      <WorkforceConsole scope={scope} token={token} language={ar ? "ar" : "en"} manager={permissions.workforceManager} onExpired={onExpired}/>
      {permissions.workforceSelf && <WorkforcePushSettings {...common}/>}
      <DevelopmentConsole {...common} manager={permissions.workforceManager} onExpired={onExpired}/>
      <HrDocumentsConsole {...common} manager={permissions.workforceManager} onExpired={onExpired}/>
    </div>}
  </section>;
}
