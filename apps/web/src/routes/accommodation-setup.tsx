import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Accessibility, ArrowUpRight, BedDouble, Building2, Plus, ShieldCheck, Tags } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { moduleHead } from "@/config/head";
import { createPropertyStructureFixture, type AccommodationCategory, type AccommodationKind, type BuildingRecord, type PhysicalUnit } from "@/fixtures/property-structure";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { hasOperationalPreview } from "@/fixtures/properties";

export const Route = createFileRoute("/accommodation-setup")({
  head: () => moduleHead("settings"),
  component: AccommodationSetupPage,
});

const kinds: AccommodationKind[] = ["room", "apartment", "chalet", "villa", "guesthouseRoom", "bed", "other"];
function AccommodationSetupPage() {
  const { locale } = usePreferences();
  const { canAccess, property, propertyId } = useWorkspace();
  const ar = locale === "ar";
  const { getStructure, updateStructure } = usePropertyAccommodation();
  const structure = getStructure(propertyId);
  const profile = structure?.profile ?? createPropertyStructureFixture().profile;
  const buildings = structure?.buildings ?? [];
  const categories = structure?.categories ?? [];
  const units = structure?.units ?? [];
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [showBuildingForm, setShowBuildingForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showUnitForm, setShowUnitForm] = useState(false);
  const [buildingName, setBuildingName] = useState("");
  const [buildingCode, setBuildingCode] = useState("");
  const [buildingFloors, setBuildingFloors] = useState("0,1,2");
  const [buildingBlocks, setBuildingBlocks] = useState("");
  const [buildingWings, setBuildingWings] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [categoryKind, setCategoryKind] = useState<AccommodationKind>("room");
  const [categoryBase, setCategoryBase] = useState("2");
  const [categoryMax, setCategoryMax] = useState("2");
  const [categoryBeds, setCategoryBeds] = useState("");
  const [categoryAmenities, setCategoryAmenities] = useState("");
  const [categoryAccessibility, setCategoryAccessibility] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [unitKind, setUnitKind] = useState<AccommodationKind>("room");
  const [unitBuilding, setUnitBuilding] = useState("BLD-A");
  const [unitBlock, setUnitBlock] = useState("");
  const [unitWing, setUnitWing] = useState("");
  const [unitFloor, setUnitFloor] = useState("1");
  const [unitCategory, setUnitCategory] = useState("RT-STD-K");
  const [unitCapacity, setUnitCapacity] = useState("2");
  const [unitBeds, setUnitBeds] = useState("1");
  const [unitAmenities, setUnitAmenities] = useState("");
  const [unitAccessibility, setUnitAccessibility] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const allowed = canAccess("settings") || canAccess("rooms");
  const text = (value: { ar: string; en: string }) => value[locale];
  const selectedUnit = units.find((item) => item.id === selectedUnitId);
  const selectedCategory = categories.find((item) => item.id === selectedUnit?.categoryId);
  const kindLabel = (kind: AccommodationKind) => ({
    room: ar ? "غرفة" : "Room", apartment: ar ? "شقة فندقية" : "Apartment",
    chalet: ar ? "شاليه" : "Chalet", villa: ar ? "فيلا" : "Villa",
    guesthouseRoom: ar ? "غرفة نُزل" : "Guesthouse room", bed: ar ? "سرير" : "Bed", other: ar ? "نوع آخر" : "Other",
  })[kind];
  const buildingLabel = (id?: string) => id ? (buildings.find((item) => item.id === id)?.name[locale] ?? id) : (ar ? "وحدة مستقلة" : "Standalone unit");
  const filteredUnits = useMemo(() => {
    const term = query.trim().toLocaleLowerCase(ar ? "ar" : "en");
    return units.filter((item) => !term || [item.code, item.id, item.block ?? "", item.wing ?? "", categories.find((cat) => cat.id === item.categoryId)?.name[locale] ?? ""].some((value) => value.toLocaleLowerCase(ar ? "ar" : "en").includes(term)));
  }, [ar, categories, locale, query, units]);
  if (!allowed) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId) || !structure) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "هيكل الإقامة غير مُعد لهذا العقار" : "Accommodation structure is not configured for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "ابدأ إعداد المباني والوحدات والفئات لهذا العقار بدل استخدام هيكل العقار التجريبي." : "Configure buildings, units and categories for this property rather than reusing the pilot property structure."}</p></div>;

  const updateProfile = (key: keyof typeof profile, value: string) => updateStructure(propertyId, (current) => ({ ...current, profile: { ...current.profile, [key]: value } }));
  const unique = (value: string, existing: { code: string }[]) => !existing.some((item) => item.code.toLowerCase() === value.trim().toLowerCase());
  const addBuilding = () => {
    const code = buildingCode.trim().toUpperCase();
    const floors = [...new Set(buildingFloors.split(",").map((v) => Number(v.trim())).filter((v) => Number.isInteger(v) && v >= 0))].sort((a, b) => a - b);
    if (!buildingName.trim() || !code || !unique(code, buildings) || !floors.length) { setError(ar ? "أدخل اسمًا ورمزًا فريدًا ومجموعة أدوار صحيحة." : "Enter a name, unique code and valid floor list."); return; }
    const next: BuildingRecord = { id: code, code, name: { ar: buildingName.trim(), en: buildingName.trim() }, floors, blocks: buildingBlocks.split(",").map((v) => v.trim()).filter(Boolean), wings: buildingWings.split(",").map((v) => v.trim()).filter(Boolean) };
    updateStructure(propertyId, (current) => ({ ...current, buildings: [...current.buildings, next] })); setBuildingName(""); setBuildingCode(""); setShowBuildingForm(false); setError(""); setNotice(ar ? "تمت إضافة المبنى إلى المعاينة." : "Building added to preview.");
  };
  const addCategory = () => {
    const code = categoryCode.trim().toUpperCase();
    const base = Number(categoryBase), max = Number(categoryMax);
    if (!categoryName.trim() || !code || !unique(code, categories) || !categoryBeds.trim() || !Number.isInteger(base) || !Number.isInteger(max) || base < 1 || max < base) { setError(ar ? "راجع الاسم والرمز والسعة وترتيب الأسرّة." : "Check the name, unique code, capacity and bed configuration."); return; }
    const next: AccommodationCategory = { id: code, code, name: { ar: categoryName.trim(), en: categoryName.trim() }, kind: categoryKind, baseCapacity: base, maxCapacity: max, bedConfiguration: categoryBeds.trim(), amenities: categoryAmenities.split(",").map((v) => v.trim()).filter(Boolean), accessibilityFeatures: categoryAccessibility.split(",").map((v) => v.trim()).filter(Boolean) };
    updateStructure(propertyId, (current) => ({ ...current, categories: [...current.categories, next] })); setCategoryName(""); setCategoryCode(""); setCategoryBeds(""); setShowCategoryForm(false); setError(""); setNotice(ar ? "تمت إضافة فئة الإقامة إلى المعاينة." : "Accommodation category added to preview.");
  };
  const addUnit = () => {
    const code = unitCode.trim().toUpperCase();
    const capacity = Number(unitCapacity), beds = Number(unitBeds);
    if (!code || !unique(code, units) || !Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(beds) || beds < 0 || !unitCategory) { setError(ar ? "راجع رمز الوحدة والفئة والسعة وعدد الأسرّة." : "Check the unique unit code, category, capacity and bed count."); return; }
    const next: PhysicalUnit = {
      id: code, code, kind: unitKind, ...(unitBuilding ? { buildingId: unitBuilding } : {}),
      ...(unitBlock.trim() ? { block: unitBlock.trim() } : {}), ...(unitWing.trim() ? { wing: unitWing.trim() } : {}),
      ...(unitBuilding && Number.isInteger(Number(unitFloor)) ? { floor: Number(unitFloor) } : {}),
      categoryId: unitCategory, capacity, bedCount: beds,
      bedConfiguration: categories.find((item) => item.id === unitCategory)?.bedConfiguration ?? "",
      amenities: unitAmenities.split(",").map((v) => v.trim()).filter(Boolean),
      accessibilityFeatures: unitAccessibility.split(",").map((v) => v.trim()).filter(Boolean),
      occupancy: "vacant", housekeeping: "notApplicable", maintenance: "clear", inventory: "active",
    };
    updateStructure(propertyId, (current) => ({ ...current, units: [...current.units, next] })); setSelectedUnitId(code); setUnitCode(""); setShowUnitForm(false); setError(""); setNotice(ar ? "تمت إضافة الوحدة إلى المعاينة." : "Accommodation unit added to preview.");
  };
  const updateUnit = (patch: Partial<PhysicalUnit>) => {
    if (!selectedUnit) return;
    updateStructure(propertyId, (current) => ({ ...current, units: current.units.map((item) => item.id === selectedUnit.id ? { ...item, ...patch } : item) }));
  };
  const statusLabel = (value: string) => ({
    vacant: ar ? "شاغرة" : "Vacant", reserved: ar ? "محجوزة" : "Reserved", occupied: ar ? "مشغولة" : "Occupied",
    clean: ar ? "نظيفة" : "Clean", dirty: ar ? "تحتاج تنظيفًا" : "Dirty", inspection: ar ? "بانتظار الفحص" : "Inspection",
    inProgress: ar ? "جارٍ العمل" : "In progress", notApplicable: ar ? "لا ينطبق" : "Not applicable",
    clear: ar ? "سليمة" : "Clear", reported: ar ? "بلاغ مفتوح" : "Reported", outOfOrder: ar ? "خارج الخدمة" : "Out of order",
    active: ar ? "نشطة" : "Active", outOfService: ar ? "خارج الخدمة مؤقتًا" : "Out of service",
  })[value] ?? value;

  return (
    <div className="space-y-5">
      <PageHeader crumb={ar ? "إعداد العقار" : "Property setup"} title={ar ? "هيكل الإقامة والمخزون المادي" : "Accommodation Structure & Physical Inventory"} subtitle={ar ? "إعداد الملف والمباني والأدوار والكتالوج والوحدات الفعلية، مع فصل الإشغال والنظافة والصيانة وحالة المخزون." : "Configure the property profile, buildings, floors, categories and physical units while keeping occupancy, housekeeping, maintenance and inventory states independent."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground"><p>{ar ? "التعديلات مؤقتة داخل الصفحة ولا تُحفظ في قاعدة بيانات. العقار الحالي:" : "Changes are temporary and are not persisted. Current property:"} <strong className="text-foreground">{property?.code ?? propertyId}</strong></p><Link to="/settings" className="inline-flex items-center gap-1 text-primary hover:underline">{ar ? "إعدادات العقار" : "Property settings"} <ArrowUpRight className="size-3.5" /></Link></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Building2} label={ar ? "المباني" : "Buildings"} value={buildings.length} /><Metric icon={BedDouble} label={ar ? "الوحدات الفعلية" : "Physical units"} value={units.length} /><Metric icon={Tags} label={ar ? "فئات الإقامة" : "Accommodation categories"} value={categories.length} /><Metric icon={Accessibility} label={ar ? "وحدات بها سمات وصول" : "Units with accessibility features"} value={units.filter((item) => item.accessibilityFeatures.length > 0).length} /></div>
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      <Tabs defaultValue="profile" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="profile">{ar ? "الملف" : "Profile"}</TabsTrigger><TabsTrigger value="buildings">{ar ? "المباني والأدوار" : "Buildings & floors"}</TabsTrigger><TabsTrigger value="categories">{ar ? "فئات الإقامة" : "Categories"}</TabsTrigger><TabsTrigger value="units">{ar ? "الوحدات والغرف" : "Units & rooms"}</TabsTrigger></TabsList>
        <TabsContent value="profile" className="space-y-3"><div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"><Field label={ar ? "اسم العقار" : "Property name"} value={profile.name[locale]} onChange={(value) => updateStructure(propertyId, (current) => ({ ...current, profile: { ...current.profile, name: { ...current.profile.name, [locale]: value } } }))} /><Field label={ar ? "العنوان" : "Address"} value={profile.address[locale]} onChange={(value) => updateStructure(propertyId, (current) => ({ ...current, profile: { ...current.profile, address: { ...current.profile.address, [locale]: value } } }))} /><Field label={ar ? "المنطقة الزمنية" : "Time zone"} value={profile.timeZone} onChange={(value) => updateProfile("timeZone", value)} /><Field label={ar ? "العملة" : "Accounting currency"} value={profile.currency} onChange={(value) => updateProfile("currency", value.toUpperCase())} /><Field label={ar ? "بداية اليوم التشغيلي" : "Business day starts"} value={profile.operatingDayStart} onChange={(value) => updateProfile("operatingDayStart", value)} type="time" /><Field label={ar ? "موعد الوصول" : "Check-in time"} value={profile.checkInTime} onChange={(value) => updateProfile("checkInTime", value)} type="time" /><Field label={ar ? "موعد المغادرة" : "Check-out time"} value={profile.checkOutTime} onChange={(value) => updateProfile("checkOutTime", value)} type="time" /><div className="flex items-end"><Badge variant="outline">{ar ? "رمز العقار" : "Property code"}: {profile.code}</Badge></div></div><p className="text-xs text-muted-foreground">{ar ? "يجب اعتماد المنطقة الزمنية والعملة وبداية اليوم التشغيلي ومواعيد الوصول والمغادرة قبل استخدامها في الحسابات والحجوزات." : "Timezone, currency, business-day start and arrival/departure times require approval before affecting reservations or financial calculations."}</p></TabsContent>
        <TabsContent value="buildings" className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "هيكل المباني والكتل والأجنحة والأدوار" : "Buildings, blocks, wings and floors"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "يمكن للعقار أن يحتوي على أكثر من مبنى أو هيكل مستقل." : "A property may contain multiple buildings or standalone structures."}</p></div><Button size="sm" onClick={() => setShowBuildingForm((v) => !v)}><Plus className="me-1 size-4" />{ar ? "إضافة مبنى" : "Add building"}</Button></div>
          {showBuildingForm && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"><Field label={ar ? "اسم المبنى" : "Building name"} value={buildingName} onChange={setBuildingName} /><Field label={ar ? "رمز فريد" : "Unique code"} value={buildingCode} onChange={setBuildingCode} placeholder="BLD-C" /><Field label={ar ? "الأدوار (أرقام مفصولة بفاصلة)" : "Floors (comma-separated numbers)"} value={buildingFloors} onChange={setBuildingFloors} /><Field label={ar ? "الكتل / البلوكات" : "Blocks"} value={buildingBlocks} onChange={setBuildingBlocks} placeholder="A, B" /><Field label={ar ? "الأجنحة" : "Wings"} value={buildingWings} onChange={setBuildingWings} placeholder="East, West" /><div className="flex items-end gap-2"><Button size="sm" onClick={addBuilding}>{ar ? "إضافة" : "Add"}</Button><Button size="sm" variant="outline" onClick={() => setShowBuildingForm(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div></div>}
          <div className="grid gap-3 md:grid-cols-2">{buildings.map((building) => <article key={building.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-2"><div><h4 className="font-semibold">{text(building.name)}</h4><p className="mt-1 text-xs text-muted-foreground">{building.code}</p></div><Badge variant="outline">{building.floors.length} {ar ? "أدوار" : "floors"}</Badge></div><div className="mt-3"><p className="text-[10px] text-muted-foreground">{ar ? "الأدوار" : "Floors"}</p><div className="mt-1 flex flex-wrap gap-1">{building.floors.map((floor) => <span key={floor} className="rounded border px-2 py-1 text-xs">{floor === 0 ? (ar ? "أرضي" : "Ground") : floor}</span>)}</div></div><div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div><p className="text-muted-foreground">{ar ? "الكتل" : "Blocks"}</p><p className="mt-1">{building.blocks.join(", ") || "—"}</p></div><div><p className="text-muted-foreground">{ar ? "الأجنحة" : "Wings"}</p><p className="mt-1">{building.wings.join(", ") || "—"}</p></div></div></article>)}</div>
        </TabsContent>
        <TabsContent value="categories" className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "كتالوج فئات الإقامة" : "Accommodation category catalogue"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "الفئة تصف المنتج والسعة؛ الوحدة الفعلية لها رمز وحالة مستقلة." : "A category defines the accommodation product and capacity; each physical unit has its own code and state."}</p></div><Button size="sm" onClick={() => setShowCategoryForm((v) => !v)}><Plus className="me-1 size-4" />{ar ? "إضافة فئة" : "Add category"}</Button></div>
          {showCategoryForm && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"><Field label={ar ? "اسم الفئة" : "Category name"} value={categoryName} onChange={setCategoryName} /><Field label={ar ? "رمز الفئة" : "Category code"} value={categoryCode} onChange={setCategoryCode} /><SelectField label={ar ? "نوع الإقامة" : "Accommodation kind"} value={categoryKind} onChange={(v) => setCategoryKind(v as AccommodationKind)} options={kinds.map((v) => [v, kindLabel(v)])} /><Field label={ar ? "السعة الأساسية" : "Base capacity"} value={categoryBase} onChange={setCategoryBase} type="number" /><Field label={ar ? "أقصى سعة" : "Maximum capacity"} value={categoryMax} onChange={setCategoryMax} type="number" /><Field label={ar ? "ترتيب الأسرّة" : "Bed configuration"} value={categoryBeds} onChange={setCategoryBeds} /><Field label={ar ? "التجهيزات / Amenities (comma-separated)" : "Amenities (comma-separated)"} value={categoryAmenities} onChange={setCategoryAmenities} /><Field label={ar ? "سمات الوصول (comma-separated)" : "Accessibility features (comma-separated)"} value={categoryAccessibility} onChange={setCategoryAccessibility} /><div className="flex items-end gap-2"><Button size="sm" onClick={addCategory}>{ar ? "إضافة الفئة" : "Add category"}</Button><Button size="sm" variant="outline" onClick={() => setShowCategoryForm(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div></div>}
          <div className="grid gap-3 md:grid-cols-2">{categories.map((category) => <article key={category.id} className="rounded-lg border p-4"><div className="flex items-start justify-between gap-2"><div><h4 className="font-semibold">{text(category.name)}</h4><p className="mt-1 text-xs text-muted-foreground">{category.code} · {kindLabel(category.kind)}</p></div><Badge variant="outline">{category.maxCapacity} {ar ? "حد أقصى" : "max capacity"}</Badge></div><p className="mt-3 text-xs">{category.bedConfiguration}</p><div className="mt-2 flex flex-wrap gap-1">{category.amenities.map((item) => <span key={item} className="rounded border px-2 py-1 text-[10px]">{item}</span>)}</div>{category.accessibilityFeatures.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{category.accessibilityFeatures.map((item) => <span key={item} className="rounded bg-primary/5 px-2 py-1 text-[10px]">{item}</span>)}</div>}</article>)}</div>
        </TabsContent>
        <TabsContent value="units" className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "سجل الوحدات والغرف الفعلية" : "Physical unit register"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "الوحدة قد تكون غرفة أو شقة أو شاليه أو نوع إقامة آخر." : "A sellable unit may be a room, apartment, chalet or another accommodation type."}</p></div><Button size="sm" onClick={() => setShowUnitForm((v) => !v)}><Plus className="me-1 size-4" />{ar ? "إضافة وحدة" : "Add unit"}</Button></div>
          {showUnitForm && <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"><Field label={ar ? "رمز الوحدة" : "Unit code"} value={unitCode} onChange={setUnitCode} placeholder="0203 / APT-101" /><SelectField label={ar ? "نوع الوحدة" : "Unit kind"} value={unitKind} onChange={(v) => { setUnitKind(v as AccommodationKind); const next = categories.find((c) => c.kind === v); if (next) setUnitCategory(next.id); }} options={kinds.map((v) => [v, kindLabel(v)])} /><SelectField label={ar ? "الفئة" : "Category"} value={unitCategory} onChange={setUnitCategory} options={categories.filter((c) => c.kind === unitKind).map((c) => [c.id, text(c.name)])} /><SelectField label={ar ? "المبنى" : "Building"} value={unitBuilding} onChange={setUnitBuilding} options={[["", ar ? "وحدة مستقلة" : "Standalone"], ...buildings.map((b) => [b.id, text(b.name)])]} /><Field label={ar ? "الكتلة / البلوك" : "Block"} value={unitBlock} onChange={setUnitBlock} /><Field label={ar ? "الجناح" : "Wing"} value={unitWing} onChange={setUnitWing} /><Field label={ar ? "الدور" : "Floor"} value={unitFloor} onChange={setUnitFloor} type="number" /><Field label={ar ? "السعة" : "Capacity"} value={unitCapacity} onChange={setUnitCapacity} type="number" /><Field label={ar ? "عدد الأسرّة" : "Bed count"} value={unitBeds} onChange={setUnitBeds} type="number" /><Field label={ar ? "تجهيزات الوحدة (comma-separated)" : "Unit amenities (comma-separated)"} value={unitAmenities} onChange={setUnitAmenities} /><Field label={ar ? "سمات الوصول (comma-separated)" : "Accessibility features (comma-separated)"} value={unitAccessibility} onChange={setUnitAccessibility} /><div className="flex items-end gap-2"><Button size="sm" disabled={!categories.some((c) => c.kind === unitKind)} onClick={addUnit}>{ar ? "إضافة الوحدة" : "Add unit"}</Button><Button size="sm" variant="outline" onClick={() => setShowUnitForm(false)}>{ar ? "إلغاء" : "Cancel"}</Button></div></div>}
          <div className="relative"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث برمز الوحدة أو المبنى أو الكتلة..." : "Search unit, building, block or wing..."} /></div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(270px,0.7fr)]"><div className="space-y-2">{filteredUnits.map((unit) => <button key={unit.id} type="button" onClick={() => setSelectedUnitId(unit.id)} aria-pressed={selectedUnit?.id === unit.id} className={"w-full rounded-lg border p-3 text-start " + (selectedUnit?.id === unit.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex items-center justify-between gap-2"><div><p className="font-semibold">{unit.code}</p><p className="mt-1 text-xs text-muted-foreground">{kindLabel(unit.kind)} · {buildingLabel(unit.buildingId)} · {unit.floor ?? "—"}</p></div><Badge variant="outline">{statusLabel(unit.inventory)}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{categories.find((c) => c.id === unit.categoryId)?.name[locale]} · {unit.capacity} {ar ? "نزيل" : "guests"} · {unit.bedCount} {ar ? "سرير" : "beds"}</p></button>)}</div>
            {selectedUnit && <div className="space-y-3 rounded-lg border p-4"><div><h4 className="font-semibold">{selectedUnit.code}</h4><p className="mt-1 text-xs text-muted-foreground">{kindLabel(selectedUnit.kind)} · {selectedCategory ? text(selectedCategory.name) : selectedUnit.categoryId}</p></div><div className="grid grid-cols-2 gap-2"><Mini label={ar ? "الإشغال" : "Occupancy"} value={statusLabel(selectedUnit.occupancy)} /><Mini label={ar ? "التدبير" : "Housekeeping"} value={statusLabel(selectedUnit.housekeeping)} /><Mini label={ar ? "الصيانة" : "Maintenance"} value={statusLabel(selectedUnit.maintenance)} /><Mini label={ar ? "المخزون" : "Inventory"} value={statusLabel(selectedUnit.inventory)} /></div><SelectField label={ar ? "الإشغال" : "Occupancy"} value={selectedUnit.occupancy} onChange={(v) => updateUnit({ occupancy: v as PhysicalUnit["occupancy"] })} options={["vacant", "reserved", "occupied"].map((v) => [v, statusLabel(v)])} /><SelectField label={ar ? "حالة التدبير" : "Housekeeping state"} value={selectedUnit.housekeeping} onChange={(v) => updateUnit({ housekeeping: v as PhysicalUnit["housekeeping"] })} options={["clean", "dirty", "inspection", "inProgress", "notApplicable"].map((v) => [v, statusLabel(v)])} /><SelectField label={ar ? "حالة الصيانة" : "Maintenance state"} value={selectedUnit.maintenance} onChange={(v) => updateUnit({ maintenance: v as PhysicalUnit["maintenance"] })} options={["clear", "reported", "outOfOrder", "notApplicable"].map((v) => [v, statusLabel(v)])} /><SelectField label={ar ? "حالة المخزون" : "Inventory status"} value={selectedUnit.inventory} onChange={(v) => updateUnit({ inventory: v as PhysicalUnit["inventory"] })} options={["active", "outOfService", "outOfOrder"].map((v) => [v, statusLabel(v)])} /><p className="text-[11px] text-muted-foreground">{ar ? "تغيير حالة الإشغال لا يغير النظافة أو الصيانة تلقائيًا، ولا ينشئ حجزًا أو يحرر مخزونًا فعليًا." : "Changing occupancy does not automatically change housekeeping or maintenance and does not create a reservation or release real inventory."}</p></div>}</div>
        </TabsContent>
      </Tabs>
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>{ar ? "المخزون المادي، حالة الإشغال، النظافة، الصيانة، وجاهزية البيع أبعاد منفصلة. يجب على الخادم منع بيع وحدة خارج الخدمة أو بها حظر، والحفاظ على تاريخ تغييرات الغرف والوحدات. لا تمثل هذه المعاينة فحصًا هندسيًا أو شهادة سلامة." : "Physical inventory, occupancy, housekeeping, maintenance and sellable readiness are separate dimensions. The server must prevent allocation of out-of-service or blocked units and preserve unit history. This preview is not an engineering inspection or safety certification."}</p></section>
    </div>
  );
}
function Metric({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: number }) {
  return <article className="panel p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p></article>;
}
function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}
function Mini({ label, value }: { label: string; value: string }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-xs font-medium">{value}</p></div>;
}
