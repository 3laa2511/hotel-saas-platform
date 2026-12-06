import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Network, Plus, ShieldCheck, Workflow } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { moduleHead } from "@/config/head";
import { createOrganizationFixture, DEPARTMENT_TEMPLATES, validateOrganizationDepartment, validateSharedService, type DepartmentDeliveryModel, type DepartmentScope, type OrganizationDepartment, type SharedService } from "@/services/organization-structure";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/organization-structure")({
  head: () => moduleHead("centralDepartments"),
  component: OrganizationStructurePage,
});

function OrganizationStructurePage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess } = useWorkspace();
  const ar = locale === "ar";
  const [seed] = useState(createOrganizationFixture);
  const [departments, setDepartments] = useState(seed.departments);
  const [services, setServices] = useState(seed.services);
  const [propertyId, setPropertyId] = useState("PILOT-01");
  const [selectedId, setSelectedId] = useState("HQ-FIN");
  const [scopeFilter, setScopeFilter] = useState<"all" | DepartmentScope>("all");
  const [showAddDepartment, setShowAddDepartment] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftCode, setDraftCode] = useState("");
  const [draftTemplate, setDraftTemplate] = useState("finance");
  const [draftScope, setDraftScope] = useState<DepartmentScope>("central");
  const [draftProperty, setDraftProperty] = useState("PILOT-01");
  const [draftManager, setDraftManager] = useState("");
  const [draftAdminLine, setDraftAdminLine] = useState("");
  const [draftFunctionalLine, setDraftFunctionalLine] = useState("");
  const [draftDelivery, setDraftDelivery] = useState<DepartmentDeliveryModel>("local");
  const [serviceName, setServiceName] = useState("");
  const [serviceOwner, setServiceOwner] = useState("HQ-OPS");
  const [serviceModel, setServiceModel] = useState<DepartmentDeliveryModel>("shared");
  const [serviceProperties, setServiceProperties] = useState<string[]>(["PILOT-01"]);
  const [notice, setNotice] = useState("");
  const canManage = ["companyOwner", "headOfficeAdmin", "operationsDirector"].includes(previewRole);
  const allowed = workspace === "company" && canAccess("centralDepartments");
  const selected = departments.find((item) => item.id === selectedId);
  const t = (value: { ar: string; en: string }) => value[locale];
  const visibleDepartments = useMemo(() => departments.filter((item) =>
    (scopeFilter === "all" || item.scope === scopeFilter) &&
    (item.scope === "central" || item.propertyId === propertyId)
  ), [departments, propertyId, scopeFilter]);
  const centralCount = departments.filter((item) => item.scope === "central" && item.status === "active").length;
  const localCount = departments.filter((item) => item.scope === "property" && item.status === "active").length;

  if (!allowed) return <div className="panel"><PermissionDenied /></div>;

  const updateDepartment = (id: string, patch: Partial<OrganizationDepartment>) => {
    if (!canManage) return;
    setDepartments((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };
  const addDepartment = () => {
    const name = draftName.trim();
    const code = draftCode.trim().toUpperCase();
    if (!name || !code || departments.some((item) => item.code.toLowerCase() === code.toLowerCase())) {
      setNotice(ar ? "أدخل اسمًا ورمزًا فريدًا للقسم." : "Enter a department name and a unique code.");
      return;
    }
    const template = DEPARTMENT_TEMPLATES.find((item) => item.id === draftTemplate);
    const next: OrganizationDepartment = {
      id: code, code, templateId: template?.id ?? "custom", scope: draftScope,
      name: { ar: name, en: name }, status: "active", deliveryModel: draftDelivery,
      manager: draftManager.trim() || (ar ? "غير معيّن" : "Unassigned"),
      ...(draftScope === "property" ? { propertyId: draftProperty, ...(seed.properties.find((item) => item.id === draftProperty)?.groupName ? { groupName: seed.properties.find((item) => item.id === draftProperty)!.groupName! } : {}) } : {}),
      ...(draftAdminLine.trim() ? { administrativeReportsTo: draftAdminLine.trim() } : {}),
      ...(draftFunctionalLine.trim() ? { functionalReportsTo: draftFunctionalLine.trim() } : {}),
    };
    const validationError = validateOrganizationDepartment(next, departments, seed.properties.map((item) => item.id));
    if (validationError) {
      const messages = {
        duplicate_department_code: ar ? "رمز القسم مستخدم بالفعل." : "That department code is already in use.",
        unknown_department_template: ar ? "قالب القسم غير معروف." : "The department template is not recognized.",
        department_template_scope_mismatch: ar ? "القالب لا يتوافق مع نطاق القسم." : "The template does not match the department scope.",
        property_required: ar ? "يجب تحديد العقار للقسم المحلي." : "A property is required for a property-level department.",
        unknown_property: ar ? "العقار المحدد غير موجود." : "The selected property does not exist.",
        central_department_cannot_be_property_bound: ar ? "القسم المركزي لا يرتبط بعقار واحد." : "A central department cannot be bound to one property.",
        service_name_required: ar ? "أدخل اسم الخدمة باللغتين." : "Enter the service name in both languages.",
        service_owner_must_be_active_central_department: ar ? "مالك الخدمة يجب أن يكون قسمًا مركزيًا نشطًا." : "The service owner must be an active central department.",
        service_property_required: ar ? "حدد عقارًا واحدًا على الأقل." : "Select at least one eligible property.",
        duplicate_service_property: ar ? "يوجد عقار مكرر في نطاق الخدمة." : "The service contains a duplicate property.",
        unknown_service_property: ar ? "نطاق الخدمة يحتوي على عقار غير معروف." : "The service includes an unknown property.",
      };
      setNotice(messages[validationError]);
      return;
    }
    setDepartments((items) => [...items, next]);
    setSelectedId(next.id);
    setScopeFilter("all");
    setNotice(ar ? "تمت إضافة القسم إلى المعاينة المحلية." : "Department added to the local preview.");
    setShowAddDepartment(false);
    setDraftName(""); setDraftCode(""); setDraftManager(""); setDraftAdminLine(""); setDraftFunctionalLine("");
  };
  const addService = () => {
    if (!serviceName.trim() || !serviceProperties.length) {
      setNotice(ar ? "أدخل اسم الخدمة وحدد عقارًا واحدًا على الأقل." : "Enter a service name and select at least one property.");
      return;
    }
    const next: SharedService = {
      id: "SVC-" + String(services.length + 1).padStart(3, "0"),
      name: { ar: serviceName.trim(), en: serviceName.trim() }, owner: serviceOwner,
      deliveryModel: serviceModel, eligiblePropertyIds: serviceProperties, status: "active",
      serviceHours: "Not configured", sla: "Not configured",
    };
    const validationError = validateSharedService(next, departments, seed.properties.map((item) => item.id));
    if (validationError) {
      const messages = {
        duplicate_department_code: ar ? "رمز القسم مستخدم بالفعل." : "That department code is already in use.",
        unknown_department_template: ar ? "قالب القسم غير معروف." : "The department template is not recognized.",
        department_template_scope_mismatch: ar ? "القالب لا يتوافق مع نطاق القسم." : "The template does not match the department scope.",
        property_required: ar ? "يجب تحديد العقار للقسم المحلي." : "A property is required for a property-level department.",
        unknown_property: ar ? "العقار المحدد غير موجود." : "The selected property does not exist.",
        central_department_cannot_be_property_bound: ar ? "القسم المركزي لا يرتبط بعقار واحد." : "A central department cannot be bound to one property.",
        service_name_required: ar ? "أدخل اسم الخدمة باللغتين." : "Enter the service name in both languages.",
        service_owner_must_be_active_central_department: ar ? "مالك الخدمة يجب أن يكون قسمًا مركزيًا نشطًا." : "The service owner must be an active central department.",
        service_property_required: ar ? "حدد عقارًا واحدًا على الأقل." : "Select at least one eligible property.",
        duplicate_service_property: ar ? "يوجد عقار مكرر في نطاق الخدمة." : "The service contains a duplicate property.",
        unknown_service_property: ar ? "نطاق الخدمة يحتوي على عقار غير معروف." : "The service includes an unknown property.",
      };
      setNotice(messages[validationError]);
      return;
    }
    setServices((items) => [...items, next]);
    setNotice(ar ? "تمت إضافة الخدمة إلى المعاينة." : "Service added to the preview.");
    setServiceName(""); setShowAddService(false);
  };
  const deliveryLabel = (value: DepartmentDeliveryModel) => ({
    central: ar ? "مركزي" : "Central", shared: ar ? "مشترك" : "Shared team",
    local: ar ? "محلي" : "Local", external: ar ? "مزود خارجي" : "External provider",
  })[value];

  return (
    <div className="space-y-5">
      <PageHeader crumb={ar ? "الشركة والإدارة المركزية" : "Company & Head Office"} title={ar ? "الهيكل التنظيمي والإدارات" : "Organization & Departments"} subtitle={ar ? "إدارة قوالب الإدارات المركزية وأقسام كل عقار، وخدمات الشركة المشتركة، وخطوط الإشراف الإداري والوظيفي." : "Configure central department templates, property-level teams, company shared services, and separate administrative and functional reporting."} meta={<Badge variant="outline">{ar ? "معاينة ببيانات تجريبية" : "Sample-data preview"}</Badge>} />
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "هذه شاشة تنظيمية تجريبية. التعديلات محلية، ولا تنشئ عضويات أو صلاحيات أو موافقات فعلية. اسم المدير أو خط الإشراف لا يمنح صلاحية وصول تلقائيًا." : "This is an organizational preview. Changes are local and do not create real memberships, permissions or approvals. A manager name or reporting line never grants access by itself."}</div>
      <div className="grid gap-3 sm:grid-cols-3"><Metric icon={Network} label={ar ? "الإدارات المركزية" : "Central departments"} value={centralCount} detail={ar ? "قوالب على مستوى الشركة" : "Company-level templates"} /><Metric icon={Building2} label={ar ? "الأقسام المحلية" : "Property departments"} value={localCount} detail={ar ? "حسب احتياج كل عقار" : "Configured per property"} /><Metric icon={Workflow} label={ar ? "الخدمات المشتركة" : "Shared services"} value={services.length} detail={ar ? "تغطية عقارات قابلة للتحديد" : "Property eligibility is configurable"} /></div>
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      <Tabs defaultValue="departments" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="departments">{ar ? "الإدارات والأقسام" : "Departments"}</TabsTrigger><TabsTrigger value="shared">{ar ? "الخدمات المشتركة" : "Shared services"}</TabsTrigger><TabsTrigger value="reporting">{ar ? "خطوط الإشراف" : "Reporting lines"}</TabsTrigger></TabsList>
        <TabsContent value="departments" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3"><div className="min-w-56"><label className="mb-1 block text-xs font-medium">{ar ? "العقار" : "Property"}</label><select value={propertyId} onChange={(event) => setPropertyId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{seed.properties.map((item) => <option key={item.id} value={item.id}>{t(item.name)} · {item.code}</option>)}</select></div><div className="flex flex-wrap gap-2"><Button size="sm" variant={scopeFilter === "all" ? "default" : "outline"} onClick={() => setScopeFilter("all")}>{ar ? "الكل" : "All"}</Button><Button size="sm" variant={scopeFilter === "central" ? "default" : "outline"} onClick={() => setScopeFilter("central")}>{ar ? "مركزي" : "Central"}</Button><Button size="sm" variant={scopeFilter === "property" ? "default" : "outline"} onClick={() => setScopeFilter("property")}>{ar ? "محلي" : "Property"}</Button><Button size="sm" onClick={() => setShowAddDepartment((value) => !value)} disabled={!canManage}><Plus className="me-1 size-4" />{ar ? "إضافة قسم" : "Add department"}</Button></div></div>
          {showAddDepartment && <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 md:grid-cols-2">
            <h3 className="font-semibold md:col-span-2">{ar ? "قسم جديد" : "New department"}</h3>
            <Field label={ar ? "اسم القسم" : "Department name"} value={draftName} onChange={setDraftName} placeholder={ar ? "اسم مخصص" : "Custom department name"} /><Field label={ar ? "رمز فريد" : "Unique code"} value={draftCode} onChange={setDraftCode} placeholder="HQ-NEW-01" />
            <SelectField label={ar ? "نطاق القسم" : "Department scope"} value={draftScope} onChange={(v) => { setDraftScope(v as DepartmentScope); setDraftTemplate(v === "central" ? "finance" : "frontOffice"); }} options={[["central", ar ? "الإدارة المركزية" : "Head Office"], ["property", ar ? "عقار محدد" : "Specific property"]]} />
            <SelectField label={ar ? "القالب الوظيفي" : "Functional template"} value={draftTemplate} onChange={setDraftTemplate} options={DEPARTMENT_TEMPLATES.filter((item) => item.scope === draftScope).map((item) => [item.id, item.name[locale]])} />
            {draftScope === "property" && <SelectField label={ar ? "العقار" : "Property"} value={draftProperty} onChange={setDraftProperty} options={seed.properties.map((item) => [item.id, t(item.name)])} />}
            <SelectField label={ar ? "نموذج تقديم الخدمة" : "Delivery model"} value={draftDelivery} onChange={(v) => setDraftDelivery(v as DepartmentDeliveryModel)} options={[["central", ar ? "مركزي" : "Central"], ["shared", ar ? "فريق مشترك" : "Shared team"], ["local", ar ? "محلي" : "Local"], ["external", ar ? "مزود خارجي" : "External provider"]]} />
            <Field label={ar ? "المسؤول / المدير" : "Manager / owner"} value={draftManager} onChange={setDraftManager} placeholder={ar ? "غير معيّن" : "Unassigned"} />
            <Field label={ar ? "الإشراف الإداري (اختياري)" : "Administrative reporting (optional)"} value={draftAdminLine} onChange={setDraftAdminLine} placeholder="Property General Manager" />
            <Field label={ar ? "الإشراف الوظيفي (اختياري)" : "Functional reporting (optional)"} value={draftFunctionalLine} onChange={setDraftFunctionalLine} placeholder="Head Office functional lead" />
            <div className="flex flex-wrap gap-2 md:col-span-2"><Button size="sm" onClick={addDepartment}>{ar ? "حفظ في المعاينة" : "Save to preview"}</Button><Button size="sm" variant="outline" onClick={() => setShowAddDepartment(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div>
          </div>}
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.75fr)]"><div className="space-y-2">{visibleDepartments.map((item) => <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} aria-pressed={selectedId === item.id} className={"w-full rounded-lg border p-3 text-start " + (selectedId === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex items-start justify-between gap-2"><div><p className="font-medium">{t(item.name)}</p><p className="mt-1 text-xs text-muted-foreground">{item.code} · {item.scope === "central" ? (ar ? "الإدارة المركزية" : "Head Office") : seed.properties.find((p) => p.id === item.propertyId)?.name[locale]}</p></div><Badge variant={item.status === "active" ? "default" : "outline"}>{item.status === "active" ? (ar ? "نشط" : "Active") : (ar ? "غير نشط" : "Inactive")}</Badge></div><div className="mt-2 text-xs text-muted-foreground">{deliveryLabel(item.deliveryModel)} · {ar ? "المدير:" : "Manager:"} {item.manager}</div></button>)}{visibleDepartments.length === 0 && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد أقسام في هذا النطاق." : "No departments in this scope."}</p>}</div>
            {selected && <div className="space-y-3 rounded-lg border p-4"><div><p className="text-xs text-muted-foreground">{ar ? "تفاصيل القسم" : "Department details"}</p><h3 className="mt-1 font-semibold">{t(selected.name)}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.code} · {selected.templateId}</p></div><Field label={ar ? "اسم العرض المحلي" : "Local display name"} value={selected.name[locale]} onChange={(value) => updateDepartment(selected.id, { name: { ...selected.name, [locale]: value } })} /><Field label={ar ? "المدير / المسؤول" : "Department manager"} value={selected.manager} onChange={(value) => updateDepartment(selected.id, { manager: value })} /><SelectField label={ar ? "نموذج تقديم الخدمة" : "Delivery model"} value={selected.deliveryModel} onChange={(value) => updateDepartment(selected.id, { deliveryModel: value as DepartmentDeliveryModel })} options={[["central", ar ? "مركزي" : "Central"], ["shared", ar ? "مشترك" : "Shared"], ["local", ar ? "محلي" : "Local"], ["external", ar ? "مزود خارجي" : "External"]]} /><div className="flex items-center gap-2"><Checkbox checked={selected.status === "active"} disabled={!canManage} onCheckedChange={(checked) => updateDepartment(selected.id, { status: checked ? "active" : "inactive" })} /><span className="text-sm">{ar ? "القسم نشط" : "Department active"}</span></div><p className="text-xs text-muted-foreground">{ar ? "تعطيل القسم لا يحذف سجلاته التاريخية. لا يغيّر القالب المركزي الأقسام الحالية تلقائيًا." : "Deactivation preserves historical records. Central template changes do not silently update existing property departments."}</p></div>}</div>
        </TabsContent>
        <TabsContent value="shared" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "كتالوج الخدمات المشتركة" : "Shared services catalogue"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "الخدمة قد تكون مركزية أو مشتركة أو محلية أو لدى مزود خارجي." : "A service may be centrally delivered, shared, local or externally provided."}</p></div><Button size="sm" onClick={() => setShowAddService((value) => !value)} disabled={!canManage}><Plus className="me-1 size-4" />{ar ? "إضافة خدمة" : "Add service"}</Button></div>
          {showAddService && <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 md:grid-cols-2"><Field label={ar ? "اسم الخدمة" : "Service name"} value={serviceName} onChange={setServiceName} /><SelectField label={ar ? "المالك / القسم المسؤول" : "Service owner"} value={serviceOwner} onChange={setServiceOwner} options={departments.filter((d) => d.scope === "central").map((d) => [d.id, d.name[locale]])} /><SelectField label={ar ? "نموذج التقديم" : "Delivery model"} value={serviceModel} onChange={(v) => setServiceModel(v as DepartmentDeliveryModel)} options={[["central", ar ? "مركزي" : "Central"], ["shared", ar ? "فريق مشترك" : "Shared team"], ["local", ar ? "محلي" : "Local"], ["external", ar ? "مزود خارجي" : "External"]]} /><div className="space-y-2"><p className="text-xs font-medium">{ar ? "العقارات المؤهلة" : "Eligible properties"}</p>{seed.properties.map((p) => <label key={p.id} className="flex items-center gap-2 text-sm"><Checkbox checked={serviceProperties.includes(p.id)} onCheckedChange={(checked) => setServiceProperties((ids) => checked ? [...ids, p.id] : ids.filter((id) => id !== p.id))} />{t(p.name)}</label>)}</div><div className="flex items-end"><Button size="sm" onClick={addService}>{ar ? "إضافة الخدمة" : "Add service"}</Button></div></div>}
          <div className="grid gap-3 md:grid-cols-2">{services.map((service) => <article key={service.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-2"><div><h4 className="font-semibold">{t(service.name)}</h4><p className="mt-1 text-xs text-muted-foreground">{service.id} · {service.owner}</p></div><Badge variant="outline">{deliveryLabel(service.deliveryModel)}</Badge></div><div className="mt-3 flex flex-wrap gap-1.5">{service.eligiblePropertyIds.map((id) => <span key={id} className="rounded-md bg-muted px-2 py-1 text-[10px]">{seed.properties.find((p) => p.id === id)?.code ?? id}</span>)}</div><div className="mt-3 grid grid-cols-2 gap-2 text-xs"><p className="text-muted-foreground">{ar ? "ساعات الخدمة" : "Service hours"}: <strong className="font-medium text-foreground">{service.serviceHours}</strong></p><p className="text-muted-foreground">SLA: <strong className="font-medium text-foreground">{service.sla}</strong></p></div><label className="mt-3 flex items-center gap-2 border-t pt-3 text-xs"><Checkbox checked={service.status === "active"} disabled={!canManage} onCheckedChange={(checked) => setServices((items) => items.map((item) => item.id === service.id ? { ...item, status: checked ? "active" : "inactive" } : item))} />{ar ? "الخدمة مفعّلة" : "Service enabled"}</label></article>)}</div>
        </TabsContent>
        <TabsContent value="reporting" className="space-y-3">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">{ar ? "خطوط الإشراف الإداري والوظيفي بيانات تنظيمية مستقلة عن الصلاحيات. أي وصول لعقار آخر يحتاج تعيين نطاق وصلاحية صريحة." : "Administrative and functional reporting lines are organizational data, separate from permissions. Cross-property access requires an explicit scoped permission assignment."}</div>
          <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[700px] text-sm"><thead className="bg-muted/40"><tr>{[ar ? "القسم" : "Department", ar ? "العقار / النطاق" : "Property / scope", ar ? "المدير الإداري" : "Administrative manager", ar ? "المدير الوظيفي" : "Functional manager", ar ? "نموذج التقديم" : "Delivery model"].map((label) => <th key={label} className="px-3 py-3 text-start text-xs text-muted-foreground">{label}</th>)}</tr></thead><tbody>{departments.map((item) => <tr key={item.id} className="border-t"><td className="px-3 py-3 font-medium">{t(item.name)}</td><td className="px-3 py-3 text-xs">{item.scope === "central" ? (ar ? "الشركة" : "Company") : seed.properties.find((p) => p.id === item.propertyId)?.code}</td><td className="px-3 py-3 text-xs">{item.administrativeReportsTo ?? (item.scope === "central" ? (ar ? "إدارة الشركة" : "Company governance") : "—")}</td><td className="px-3 py-3 text-xs">{item.functionalReportsTo ?? "—"}</td><td className="px-3 py-3 text-xs">{deliveryLabel(item.deliveryModel)}</td></tr>)}</tbody></table></div>
        </TabsContent>
      </Tabs>
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>{ar ? "القوالب الوظيفية مستقرة للتقارير، والأسماء قابلة للتخصيص محليًا. لا تفترض الشاشة أن كل عقار يحتاج جميع الأقسام. حدود الموافقات وصلاحيات المديرين وخطوط التصعيد ما زالت تحتاج اعتمادًا؛ لم نضع مبالغ أو SLA أو صلاحيات تلقائية." : "Functional template IDs support comparable reporting while display names remain locally configurable. The UI does not assume every property needs every department. Approval limits, manager permissions and escalation lines still require approval; no monetary thresholds, SLAs or automatic permissions are invented."}</p></section>
    </div>
  );
}
function Metric({ icon: Icon, label, value, detail }: { icon: typeof Building2; label: string; value: number; detail: string }) {
  return <article className="panel p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></article>;
}
function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}
