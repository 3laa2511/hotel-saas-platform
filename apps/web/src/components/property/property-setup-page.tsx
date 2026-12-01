import { Building2, Clock3, MapPin, ShieldCheck, Tags } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { PermissionDenied } from "@/components/states";
import { PageHeader } from "@/components/common/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { hasOperationalPreview } from "@/fixtures/properties";

export function PropertySetupPage() {
  const { locale } = usePreferences();
  const { canAccess, property, propertyId } = useWorkspace();
  const { getStructure } = usePropertyAccommodation();
  const structure = getStructure(propertyId);
  const ar = locale === "ar";
  if (!canAccess("settings")) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId) || !structure) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "بيانات إعداد العقار" : "Property setup"}</h2><p className="mt-2 text-sm">{property?.name[locale] ?? "—"}</p><p className="mt-2 text-sm text-muted-foreground">{ar ? "لا توجد بيانات مبانٍ أو غرف تجريبية لهذا العقار بعد. أكمل الإعداد من شاشة هيكل الإقامة." : "No sample building or room setup exists for this property yet. Continue from Accommodation Structure."}</p></div>;

  const notConfigured = ar ? "غير مُعدّ" : "Not configured";
  const text = (value: { ar: string; en: string }) => value[locale];

  return (
    <div className="space-y-5">
      <PageHeader
        crumb={ar ? "إعداد العقار" : "Property setup"}
        title={ar ? "إعداد العقار وهيكله" : "Property profile & structure"}
        subtitle={ar ? "تعريف الفندق والمباني والأدوار وأنواع الغرف قبل إدخال المخزون التشغيلي." : "Define the property, buildings, floors and room types before maintaining the operational room inventory."}
        meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "بيانات توضيحية" : "Illustrative data"}</span>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div><p className="font-semibold">{ar ? "إدارة الهيكل المادي للإقامة" : "Manage physical accommodation structure"}</p><p className="mt-1 text-sm text-muted-foreground">{ar ? "أضف المباني والفئات والوحدات وسمات الوصول." : "Add buildings, accommodation categories, physical units and accessibility features."}</p></div><Link to="/accommodation-setup" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{ar ? "فتح إعداد الإقامة" : "Open accommodation setup"} <span aria-hidden="true">↗</span></Link></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary icon={Building2} label={ar ? "العقار" : "Property"} value={property?.code ?? "—"} hint={property?.name[locale] ?? notConfigured} />
        <Summary icon={MapPin} label={ar ? "المباني" : "Buildings"} value={String(structure.buildings.length)} hint={ar ? "من سجل هيكل الإقامة المشترك" : "From the shared accommodation register"} />
        <Summary icon={Tags} label={ar ? "أنواع الغرف" : "Room types"} value={String(structure.categories.length)} hint={ar ? "من كتالوج الفئات المشترك" : "From the shared category catalogue"} />
        <Summary icon={ShieldCheck} label={ar ? "حالة الإعداد" : "Setup status"} value={ar ? "معاينة" : "Preview"} hint={ar ? "من سجل العقار المختار" : "From the selected property record"} />
      </div>

      <Tabs defaultValue="profile" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="profile">{ar ? "بيانات الفندق" : "Property profile"}</TabsTrigger>
          <TabsTrigger value="buildings">{ar ? "المباني والأدوار" : "Buildings & floors"}</TabsTrigger>
          <TabsTrigger value="types">{ar ? "أنواع الغرف" : "Room types"}</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">{ar ? "البيانات الأساسية" : "Property details"}</h2></div>
            <div className="grid gap-px bg-border sm:grid-cols-2">
              <Detail label={ar ? "اسم الفندق" : "Property name"} value={property?.name[locale] ?? notConfigured} />
              <Detail label={ar ? "رمز العقار" : "Property code"} value={property?.code ?? "—"} />
              <Detail label={ar ? "الموقع" : "Location"} value={property?.location[locale] ?? notConfigured} />
              <Detail label={ar ? "المنطقة الزمنية" : "Time zone"} value={property?.timeZone ?? notConfigured} />
              <Detail label={ar ? "العملة المحاسبية" : "Accounting currency"} value={property?.currency ?? notConfigured} />
              <Detail label={ar ? "بداية اليوم التشغيلي" : "Operating day start"} value={notConfigured} />
              <Detail label={ar ? "موعد الوصول" : "Check-in time"} value={notConfigured} />
              <Detail label={ar ? "موعد المغادرة" : "Check-out time"} value={notConfigured} />
            </div>
            <div className="flex items-start gap-2 border-t bg-muted/20 p-4 text-xs leading-6 text-muted-foreground">
              <Clock3 className="mt-1 size-4 shrink-0" aria-hidden="true" />
              <p>{ar ? "العملة والمنطقة الزمنية تُقرآن من سجل العقار المختار. تظل بداية اليوم التشغيلي ومواعيد الوصول والمغادرة غير مُعدة حتى اعتمادها صراحةً." : "Currency and timezone are read from the selected property master record. Operating-day and arrival/departure policies remain unconfigured until explicitly approved."}</p>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="buildings">
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">{ar ? "هيكل المباني والأدوار" : "Building & floor structure"}</h2></div>
            <div className="grid gap-3 p-4 lg:grid-cols-2">
              {structure.buildings.map((building) => (
                <article key={building.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><h3 className="font-semibold">{text(building.name)}</h3><p className="mt-1 text-xs text-muted-foreground">{building.id}</p></div>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{building.floors.length} {ar ? "أدوار" : "floors"}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {building.floors.map((floor) => <span key={floor} className="rounded-md border px-3 py-2 text-xs">{floor === 0 ? (ar ? "أرضي" : "Ground") : (ar ? "الدور" : "Floor")} {floor === 0 ? "" : floor}</span>)}
                  </div>
                </article>
              ))}
            </div>
            <p className="border-t bg-muted/20 p-4 text-xs leading-6 text-muted-foreground">{ar ? "المباني والأدوار هنا أمثلة فقط. التكوين الفعلي يجب أن يدعم أسماء ورموزًا قابلة للتخصيص، وترتيبًا واضحًا، وعدم تكرار رمز الغرفة داخل نطاق العقار." : "Buildings and floors are examples only. The real model should support configurable names/codes, explicit ordering and unique room identifiers within a property."}</p>
          </section>
        </TabsContent>

        <TabsContent value="types">
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">{ar ? "كتالوج أنواع الغرف" : "Room type catalogue"}</h2></div>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {structure.categories.map((type) => (
                <article key={type.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{text(type.name)}</h3><p className="mt-1 text-xs text-muted-foreground">{type.id}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{structure.units.filter((unit) => unit.categoryId === type.id).length} {ar ? "وحدة" : "units"}</span></div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div><p className="text-muted-foreground">{ar ? "السعة الأساسية" : "Base occupancy"}</p><p className="mt-1 font-medium">{type.baseCapacity}</p></div>
                    <div><p className="text-muted-foreground">{ar ? "الحد الأقصى" : "Maximum occupancy"}</p><p className="mt-1 font-medium">{type.maxCapacity}</p></div>
                    <div className="col-span-2"><p className="text-muted-foreground">{ar ? "ترتيب الأسرّة" : "Bed configuration"}</p><p className="mt-1 font-medium">{type.bedConfiguration}</p></div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{type.amenities.map((amenity) => <span key={amenity} className="rounded-md border px-2 py-1 text-[10px] text-muted-foreground">{amenity}</span>)}</div>
                </article>
              ))}
            </div>
            <p className="border-t bg-muted/20 p-4 text-xs leading-6 text-muted-foreground">{ar ? "لا توجد أسعار أو خطط أسعار نهائية هنا. نوع الغرفة يصف المنتج والسعة والتجهيزات؛ أما الأسعار والمواسم والقيود فتدار لاحقًا في وحدة الإيرادات." : "No final rates or rate plans are defined here. A room type describes the product, capacity and amenities; rates, seasons and restrictions belong to the revenue module."}</p>
          </section>
        </TabsContent>
      </Tabs>

      <p className="rounded-xl border border-dashed p-4 text-xs leading-6 text-muted-foreground">{ar ? "هذه شاشة قراءة فقط تعرض نفس سجل هيكل الإقامة المستخدم في شاشة الإعداد والكتالوج والحصر التشغيلي. لا يتم إنشاء مبانٍ أو غرف أو تعديل إعدادات حقيقية. يلزم اعتماد نموذج البيانات وسياسات التشغيل وواجهات API والصلاحيات على الخادم قبل تفعيل أي تعديل." : "Read-only shared preview screen. No real buildings, rooms or settings are created or changed. The data model, operating policies, APIs and server-side permissions must be approved before enabling mutations."}</p>
    </div>
  );
}

function Summary({ icon: Icon, label, value, hint }: { icon: typeof Building2; label: string; value: string; hint: string }) {
  return <article className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-muted-foreground" aria-hidden="true" /></div><p className="mt-3 text-xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></article>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value}</p></div>;
}
