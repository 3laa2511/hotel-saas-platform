import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle, ArrowUpRight, BedDouble, Building2, Check, CheckCircle2, ChevronDown,
  Circle, ClipboardCheck, Hotel, MapPin, Plus, Search, SlidersHorizontal, Warehouse,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { moduleHead } from "@/config/head";
import {
  ACCOMMODATION_TYPES, PROPERTY_SETUP_ITEMS, PROPERTY_STATUS_LABELS,
  type AccommodationType, type PortfolioProperty, type PropertySetupKey, type PropertyStatus,
  createSamplePortfolio,
} from "@/fixtures/property-portfolio";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

export const Route = createFileRoute("/property-portfolio")({
  head: () => moduleHead("companyPortfolio"),
  component: PropertyPortfolioPage,
});

const emptyDraft = () => ({
  name: "", code: "", city: "", groupName: "", accommodationType: "hotel" as AccommodationType,
  currency: "EGP", timeZone: "Africa/Cairo", buildings: "1", units: "0", rooms: "0", beds: "0",
});
type Draft = ReturnType<typeof emptyDraft>;

function PropertyPortfolioPage() {
  const { locale } = usePreferences();
  const { workspace, canAccess, previewRole, propertyId, setPropertyId, registerProperty } = useWorkspace();
  const ar = locale === "ar";
  const [properties, setProperties] = useState<PortfolioProperty[]>(createSamplePortfolio());
  const [selectedId, setSelectedId] = useState("demo-pilot-property");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PropertyStatus>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const canManage = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector"].includes(previewRole);
  const allowed = ["platform", "company", "owner"].includes(workspace) && canAccess("companyPortfolio");
  const selected = properties.find((property) => property.id === selectedId) ?? properties[0];
  const text = (value: { ar: string; en: string }) => value[locale];
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase(ar ? "ar" : "en");
    return properties.filter((property) => {
      const matchesStatus = statusFilter === "all" || property.status === statusFilter;
      const searchable = [property.name.ar, property.name.en, property.code, property.city.ar, property.city.en, property.groupName ?? ""];
      return matchesStatus && (!term || searchable.some((value) => value.toLocaleLowerCase(ar ? "ar" : "en").includes(term)));
    });
  }, [ar, properties, query, statusFilter]);
  const totalRooms = properties.reduce((sum, property) => sum + property.rooms, 0);
  const totalUnits = properties.reduce((sum, property) => sum + property.units, 0);
  const activeCount = properties.filter((property) => property.status === "active").length;

  useEffect(() => {
    properties.forEach((item) => registerProperty({ id: item.id, code: item.code, name: item.name, location: item.city, totalRooms: item.rooms, currency: item.currency, timeZone: item.timeZone, accommodationType: item.accommodationType, status: item.status, isPilot: item.id === "demo-pilot-property", isSample: true }));
  }, [properties, registerProperty]);
  useEffect(() => {
    if (properties.some((item) => item.id === propertyId)) setSelectedId(propertyId);
  }, [propertyId, properties]);

  if (!allowed) return <div className="panel"><PermissionDenied /></div>;

  const patchSelected = (patch: Partial<PortfolioProperty>) => {
    if (!selected || !canManage) return;
    setProperties((items) => items.map((property) => property.id === selected.id ? { ...property, ...patch } : property));
  };
  const toggleSetup = (key: PropertySetupKey, checked: boolean) => {
    if (!selected || !canManage) return;
    patchSelected({ setup: { ...selected.setup, [key]: checked } });
  };
  const setupDone = selected ? PROPERTY_SETUP_ITEMS.filter((item) => selected.setup[item.key]).length : 0;
  const setupComplete = selected ? PROPERTY_SETUP_ITEMS.every((item) => selected.setup[item.key]) : false;
  const updateDraft = (key: keyof Draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const createProperty = () => {
    const code = draft.code.trim().toUpperCase();
    if (!draft.name.trim() || !code || !draft.city.trim()) {
      setFormError(ar ? "أدخل اسم العقار ورمزه والمدينة أولًا." : "Enter the property name, code and city.");
      return;
    }
    if (properties.some((property) => property.code.toLocaleLowerCase() === code.toLocaleLowerCase())) {
      setFormError(ar ? "رمز العقار مستخدم بالفعل. اختر رمزًا فريدًا." : "That property code is already in use. Choose a unique code.");
      return;
    }
    const number = (value: string) => Math.max(0, Number.parseInt(value, 10) || 0);
    const property: PortfolioProperty = {
      id: code, code, name: { ar: draft.name.trim(), en: draft.name.trim() },
      city: { ar: draft.city.trim(), en: draft.city.trim() }, ...(draft.groupName.trim() ? { groupName: draft.groupName.trim() } : {}),
      accommodationType: draft.accommodationType, status: "configuring", currency: draft.currency,
      timeZone: draft.timeZone, buildings: number(draft.buildings), units: number(draft.units),
      rooms: number(draft.rooms), beds: number(draft.beds),
      setup: { profile: true, accommodationType: true, location: true, buildings: number(draft.buildings) > 0,
        inventory: false, departments: false, manager: false, finance: false, safety: false, access: false, operations: false },
    };
    setProperties((items) => [...items, property]);
    registerProperty({ id: property.id, code: property.code, name: property.name, location: property.city, totalRooms: property.rooms, currency: property.currency, timeZone: property.timeZone, accommodationType: property.accommodationType, status: property.status, isPilot: false, isSample: true });
    setSelectedId(property.id);
    setPropertyId(property.id);
    setDraft(emptyDraft());
    setShowCreate(false);
    setFormError("");
    setNotice(ar ? "تمت إضافة سجل العقار إلى المعاينة المحلية." : "Property record added to the local preview.");
  };
  const advanceStatus = (status: PropertyStatus) => {
    if (!selected || !canManage) return;
    patchSelected({ status });
    setNotice(ar ? "تم تحديث حالة العقار في المعاينة فقط." : "Property status updated in this preview only.");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        crumb={ar ? "الشركة ومحفظة الفنادق" : "Company & property portfolio"}
        title={ar ? "محفظة الفنادق والعقارات" : "Property Portfolio"}
        subtitle={ar ? "أضف عقارات الشركة، صنّفها، وتابع تجهيز كل عقار ومخزونه بشكل مستقل دون افتراض مدينة أو عدد ثابت للفنادق." : "Add company properties, classify each accommodation type, and track its setup and inventory independently without hard-coded cities or property counts."}
        meta={<Badge variant="outline">{ar ? "بيانات تجريبية — معاينة" : "Sample data — preview"}</Badge>}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
        <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" /><p>{ar ? "الإضافة والتعديلات محلية ومؤقتة، ولا تنشئ عقارًا فعليًا أو صلاحيات أو قاعدة بيانات." : "Create and edit actions are temporary local simulations; they do not provision a real property, permissions or database records."}</p></div>
        <Link to="/company-lifecycle" className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline">{ar ? "دورة حياة الشركة" : "Company lifecycle"} <ArrowUpRight className="size-3.5" /></Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Building2} label={ar ? "إجمالي العقارات" : "Total properties"} value={properties.length} detail={ar ? "داخل شركة التشغيل التجريبية" : "Within the sample operating company"} />
        <Metric icon={CheckCircle2} label={ar ? "عقارات تعمل" : "Active properties"} value={activeCount} detail={ar ? "حالة العقار مستقلة عن الشركة" : "Property state is independent of company state"} />
        <Metric icon={BedDouble} label={ar ? "الغرف المسجلة" : "Rooms configured"} value={totalRooms} detail={ar ? "إجمالي تجريبي عبر المحفظة" : "Sample portfolio total"} />
        <Metric icon={Warehouse} label={ar ? "الوحدات السكنية" : "Accommodation units"} value={totalUnits} detail={ar ? "شقق ووحدات وأنواع أخرى" : "Apartments, units and other inventory"} />
      </div>
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">{notice}</p>}
      <div className="grid gap-4 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.45fr)]">
        <section className="panel min-w-0 space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "عقارات الشركة" : "Company properties"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "اختر عقارًا لعرض إعداده وتفاصيله." : "Select a property to inspect its setup and details."}</p></div><Button size="sm" onClick={() => { setShowCreate((value) => !value); setFormError(""); }} disabled={!canManage}><Plus className="me-1 size-4" />{ar ? "إضافة عقار" : "Add property"}</Button></div>
          {showCreate && <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">{ar ? "سجل عقار جديد" : "New property record"}</h3><button type="button" className="text-xs text-muted-foreground hover:underline" onClick={() => setShowCreate(false)}>{ar ? "إلغاء" : "Cancel"}</button></div>
            <Field label={ar ? "اسم العقار *" : "Property name *"} value={draft.name} onChange={(value) => updateDraft("name", value)} placeholder={ar ? "مثال: فندق وسط المدينة" : "e.g. Downtown Hotel"} />
            <div className="grid grid-cols-2 gap-2"><Field label={ar ? "رمز العقار *" : "Property code *"} value={draft.code} onChange={(value) => updateDraft("code", value)} placeholder="PROP-002" /><Field label={ar ? "المدينة / المنطقة *" : "City / region *"} value={draft.city} onChange={(value) => updateDraft("city", value)} placeholder={ar ? "المدينة" : "City"} /></div>
            <div><label className="mb-1 block text-xs font-medium">{ar ? "فئة الإقامة" : "Accommodation category"}</label><select value={draft.accommodationType} onChange={(event) => updateDraft("accommodationType", event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{ACCOMMODATION_TYPES.map((type) => <option key={type.value} value={type.value}>{type[locale]}</option>)}</select></div>
            <Field label={ar ? "المجموعة / القطاع (اختياري)" : "Group / division (optional)"} value={draft.groupName} onChange={(value) => updateDraft("groupName", value)} placeholder={ar ? "اتركه فارغًا إذا لم توجد مجموعات" : "Leave blank if not applicable"} />
            <div className="grid grid-cols-2 gap-2"><Field label={ar ? "العملة" : "Currency"} value={draft.currency} onChange={(value) => updateDraft("currency", value.toUpperCase())} placeholder="EGP" /><Field label={ar ? "المنطقة الزمنية" : "Time zone"} value={draft.timeZone} onChange={(value) => updateDraft("timeZone", value)} placeholder="Africa/Cairo" /></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><NumberField label={ar ? "المباني" : "Buildings"} value={draft.buildings} onChange={(value) => updateDraft("buildings", value)} /><NumberField label={ar ? "الوحدات" : "Units"} value={draft.units} onChange={(value) => updateDraft("units", value)} /><NumberField label={ar ? "الغرف" : "Rooms"} value={draft.rooms} onChange={(value) => updateDraft("rooms", value)} /><NumberField label={ar ? "الأسِرّة" : "Beds"} value={draft.beds} onChange={(value) => updateDraft("beds", value)} /></div>
            {formError && <p role="alert" className="text-xs text-destructive">{formError}</p>}
            <Button className="w-full" onClick={createProperty}>{ar ? "إضافة إلى المعاينة" : "Add to preview"}</Button>
          </div>}
          <div className="relative"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث بالاسم أو الرمز أو المنطقة..." : "Search name, code or region..."} className="ps-9" /></div>
          <div className="flex flex-wrap gap-1.5"><Button size="sm" variant={statusFilter === "all" ? "default" : "outline"} onClick={() => setStatusFilter("all")}>{ar ? "الكل" : "All"}</Button>{(["draft", "configuring", "ready", "active", "temporarilyClosed", "decommissioned"] as const).map((status) => <Button key={status} size="sm" variant={statusFilter === status ? "default" : "outline"} onClick={() => setStatusFilter(status)}>{PROPERTY_STATUS_LABELS[status][locale]}</Button>)}</div>
          <div className="space-y-2">{filtered.map((property) => {
            const done = PROPERTY_SETUP_ITEMS.filter((item) => property.setup[item.key]).length;
            const active = property.id === selected?.id;
            return <button key={property.id} type="button" onClick={() => { setSelectedId(property.id); setPropertyId(property.id); }} aria-pressed={active} className={"w-full rounded-lg border p-3 text-start transition-colors " + (active ? "border-primary bg-primary/5" : "hover:bg-muted/40")}>
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{text(property.name)}</p><p className="mt-1 text-xs text-muted-foreground">{property.code} · {text(property.city)}</p></div><Badge variant={property.status === "active" ? "default" : "outline"}>{PROPERTY_STATUS_LABELS[property.status][locale]}</Badge></div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground"><span>{ACCOMMODATION_TYPES.find((type) => type.value === property.accommodationType)?.[locale]}</span><span>{property.rooms} {ar ? "غرفة" : "rooms"}</span><span>{property.units} {ar ? "وحدة" : "units"}</span></div>
              <div className="mt-3 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: (done / PROPERTY_SETUP_ITEMS.length * 100) + "%" }} /></div><span className="text-[10px] tabular-nums text-muted-foreground">{done}/{PROPERTY_SETUP_ITEMS.length}</span></div>
            </button>;
          })}{filtered.length === 0 && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد عقارات تطابق البحث." : "No properties match this search."}</p>}</div>
        </section>
        {selected ? <section className="panel min-w-0 space-y-4 p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Hotel className="size-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">{selected.code}</span></div><h2 className="mt-2 text-xl font-semibold">{text(selected.name)}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" />{text(selected.city)}{selected.groupName ? " · " + selected.groupName : ""}</p></div><Badge variant={selected.status === "active" ? "default" : "outline"}>{PROPERTY_STATUS_LABELS[selected.status][locale]}</Badge></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><MiniStat label={ar ? "المباني" : "Buildings"} value={selected.buildings} /><MiniStat label={ar ? "الوحدات" : "Units"} value={selected.units} /><MiniStat label={ar ? "الغرف" : "Rooms"} value={selected.rooms} /><MiniStat label={ar ? "الأسِرّة" : "Beds"} value={selected.beds} /></div>
          <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-3"><Detail label={ar ? "فئة الإقامة" : "Accommodation type"} value={ACCOMMODATION_TYPES.find((type) => type.value === selected.accommodationType)?.[locale] ?? selected.accommodationType} /><Detail label={ar ? "العملة" : "Currency"} value={selected.currency} /><Detail label={ar ? "المنطقة الزمنية" : "Time zone"} value={selected.timeZone} /></div>
          <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "قائمة تجهيز العقار" : "Property onboarding checklist"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "تابع اكتمال الإعداد لهذا العقار فقط." : "Track readiness for this property only."}</p></div><Badge variant="outline">{setupDone}/{PROPERTY_SETUP_ITEMS.length} {ar ? "مكتمل" : "complete"}</Badge></div>
            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: (setupDone / PROPERTY_SETUP_ITEMS.length * 100) + "%" }} /></div>
            <div className="grid gap-2 sm:grid-cols-2">{PROPERTY_SETUP_ITEMS.map((item) => <label key={item.key} className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm"><Checkbox checked={selected.setup[item.key]} disabled={!canManage || selected.status === "active" || selected.status === "decommissioned"} onCheckedChange={(checked) => toggleSetup(item.key, checked === true)} className="mt-0.5" /><span className={selected.setup[item.key] ? "text-muted-foreground" : ""}>{item[locale]}</span></label>)}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            {selected.status === "configuring" && <Button size="sm" disabled={!canManage || !setupComplete} onClick={() => advanceStatus("ready")}><ClipboardCheck className="me-1 size-4" />{ar ? "اعتماد الجاهزية" : "Mark ready"}</Button>}
            {selected.status === "ready" && <Button size="sm" disabled={!canManage} onClick={() => advanceStatus("active")}><Check className="me-1 size-4" />{ar ? "تفعيل العقار تجريبيًا" : "Simulate activation"}</Button>}
            {selected.status === "active" && <Button size="sm" variant="outline" disabled={!canManage} onClick={() => advanceStatus("temporarilyClosed")}>{ar ? "إغلاق مؤقت تجريبي" : "Simulate temporary closure"}</Button>}
            {selected.status === "temporarilyClosed" && <Button size="sm" disabled={!canManage} onClick={() => advanceStatus("active")}>{ar ? "إعادة فتح تجريبية" : "Simulate reopening"}</Button>}
            {selected.status === "draft" && <Button size="sm" disabled={!canManage} onClick={() => advanceStatus("configuring")}>{ar ? "بدء التجهيز" : "Start setup"}</Button>}
            {selected.status === "decommissioned" && <Badge variant="outline">{ar ? "السجل محفوظ للرجوع إليه" : "Record retained for reference"}</Badge>}
            <span className="text-xs text-muted-foreground">{ar ? "تغييرات الحالة لا تبدأ التجربة التجارية ولا توقف الحجوزات أو الإقامات القائمة." : "Status changes do not start a commercial trial or cancel bookings / active stays."}</span>
          </div>
        </section> : <section className="panel flex min-h-64 items-center justify-center p-6 text-sm text-muted-foreground">{ar ? "اختر عقارًا من القائمة." : "Select a property from the list."}</section>}
      </div>
      <section className="flex items-start gap-3 rounded-xl border p-4 text-sm text-muted-foreground"><SlidersHorizontal className="mt-0.5 size-4 shrink-0" /><p>{ar ? "المجموعات والقطاعات اختيارية. يمكن للشركة إدارة عدد غير محدود عمليًا من العقارات بمناطق وفئات إقامة مختلفة؛ أما حدود الاستحقاقات الفعلية فتُقرأ من إعدادات المنصة ولا تُثبت هنا. يجب أن يحتفظ كل عقار بعملة ومنطقة زمنية وإعدادات ومخزون مستقل." : "Groups and divisions are optional. A company can manage a growing portfolio across regions and accommodation types; actual entitlement limits belong to platform configuration, not hard-coded UI constants. Each property retains its own currency, time zone, settings and inventory."}</p></section>
    </div>
  );
}

function Metric({ icon: Icon, label, value, detail }: { icon: typeof Building2; label: string; value: number; detail: string }) {
  return <article className="panel min-w-0 p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 shrink-0 text-muted-foreground" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></article>;
}
function MiniStat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{value}</p></div>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value}</p></div>;
}
function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input type="number" min="0" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
