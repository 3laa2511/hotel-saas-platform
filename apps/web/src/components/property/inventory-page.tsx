import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Boxes, Package, ShieldCheck, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { createInventoryItem, createInventorySubStore, createInventoryPreview, availableQuantity, postInventoryMovement, type InventoryMovementType, type InventoryPreviewState } from "@/services/inventory-preview";

const MANAGER_ROLES = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "inventoryManager"];

export function InventoryPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess, propertyId } = useWorkspace();
  const { staff, activeEmployeeId } = useStaffWorkPreview();
  const ar = locale === "ar";
  const [stored, setStored] = useState<{ propertyId: string; state: InventoryPreviewState }>(() => ({ propertyId, state: createInventoryPreview(propertyId) }));
  const state = stored.propertyId === propertyId ? stored.state : createInventoryPreview(propertyId);
  const [movementType, setMovementType] = useState<InventoryMovementType>("receipt");
  const [itemId, setItemId] = useState("ITM-HSK-002");
  const [unitCode, setUnitCode] = useState("litre");
  const [locationId, setLocationId] = useState("LOC-MAIN");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newNameAr, setNewNameAr] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [newBaseUnit, setNewBaseUnit] = useState("piece");
  const [newBaseUnitAr, setNewBaseUnitAr] = useState("قطعة");
  const [newBaseUnitEn, setNewBaseUnitEn] = useState("Piece");
  const [newAltCode, setNewAltCode] = useState("");
  const [newAltNameAr, setNewAltNameAr] = useState("");
  const [newAltNameEn, setNewAltNameEn] = useState("");
  const [newAltFactor, setNewAltFactor] = useState("1");
  const [newLocationAr, setNewLocationAr] = useState("");
  const [newLocationEn, setNewLocationEn] = useState("");
  const [newLocationParent, setNewLocationParent] = useState("LOC-MAIN");


  const actor = staff.find((employee) =>
    employee.employeeId === activeEmployeeId &&
    employee.propertyId === propertyId &&
    employee.employmentStatus === "active" &&
    employee.accountStatus === "active"
  );
  const manager = MANAGER_ROLES.includes(previewRole);
  const allowed = canAccess("inventory");
  const items = state.items;
  const locations = state.locations;
  const selectedItem = items.find((item) => item.id === itemId);
  const itemName = (id: string) => {
    const item = items.find((candidate) => candidate.id === id);
    return item ? item.name[ar ? "ar" : "en"] : id;
  };
  const locationName = (id: string) => {
    const location = locations.find((candidate) => candidate.id === id);
    return location ? location.name[ar ? "ar" : "en"] : id;
  };
  const balances = useMemo(() => state.balances.map((balance) => ({
    ...balance,
    item: items.find((item) => item.id === balance.itemId),
    location: locations.find((location) => location.id === balance.locationId),
    available: availableQuantity(balance),
  })), [state.balances, items, locations]);
  const movementCount = state.movements.length;

  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;
  if (workspace !== "property") return <main className="space-y-4"><PageHeader crumb={ar ? "سلسلة الإمداد" : "Supply chain"} title={ar ? "المخازن وحركة الأصناف" : "Stores & Inventory"} subtitle={ar ? "مستودع الشركة المركزي وإدارة المخزون متعدد العقارات." : "Company central warehouse and multi-property inventory."} /><div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground">{ar ? "واجهة المخازن المركزية متعددة العقارات لم تُنفذ بعد. الشاشة التشغيلية الحالية مخصصة لمخازن العقار المحدد فقط، ولن تعرض بيانات عقار على أنها مخزون مركزي." : "The multi-property central warehouse workspace is not implemented yet. The current operational screen is limited to the selected property's stores and will not misrepresent property stock as central inventory."}</div></main>;

  const submitMovement = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const parsedQuantity = Number(quantity);
    const result = postInventoryMovement(state, {
      type: movementType,
      itemId,
      locationId,
      quantity: parsedQuantity,
      unitCode,
      actorEmployeeId: actor.employeeId,
      reason,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "الكمية لازم تكون رقمًا موجبًا وصالحًا.", en: "Quantity must be a valid positive number." },
        invalid_unit: { ar: "وحدة القياس غير معتمدة لهذا الصنف.", en: "Unit is not configured for this item." },
        invalid_conversion: { ar: "معامل تحويل الوحدة غير صالح؛ راجع إعدادات الصنف.", en: "Invalid unit conversion factor; review the item configuration." },
        missing_reason: { ar: "اكتب سبب الحركة.", en: "Enter a movement reason." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "الصنف أو الموقع خارج نطاق العقار.", en: "Item or location is outside this property's scope." },
        missing_balance: { ar: "لا يوجد رصيد لهذا الصنف في الموقع المحدد.", en: "No balance exists for this item at the selected location." },
        insufficient_stock: { ar: "الرصيد المتاح لا يكفي بعد استبعاد المحجوز والتالف والمعزول.", en: "Available stock is insufficient after reservations, damaged and quarantined quantities." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تسجيل الحركة." : "Unable to post movement."));
      return;
    }
    setStored({ propertyId, state: result.state });
    setReason("");
    setQuantity("1");
    setNotice(ar ? "تم تسجيل الحركة في المعاينة المحلية فقط." : "Movement recorded in local preview only.");
  };

  const submitCatalogueItem = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const result = createInventoryItem(state, {
      sku: newSku,
      name: { ar: newNameAr, en: newNameEn },
      category: newCategory,
      baseUnit: newBaseUnit,
      baseUnitName: { ar: newBaseUnitAr, en: newBaseUnitEn },
      ...(newAltCode.trim() ? { alternateUnit: { code: newAltCode, name: { ar: newAltNameAr, en: newAltNameEn }, toBaseFactor: Number(newAltFactor) } } : {}),
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        missing_name: { ar: "أدخل اسم الصنف بالعربية والإنجليزية.", en: "Enter the item name in Arabic and English." },
        invalid_sku: { ar: "كود الصنف غير صالح؛ استخدم حروفًا وأرقامًا وشرطة أو نقطة.", en: "Invalid SKU; use letters, numbers, hyphens or periods." },
        duplicate_sku: { ar: "كود الصنف مستخدم بالفعل.", en: "This SKU is already in use." },
        invalid_category: { ar: "رمز التصنيف غير صالح.", en: "Invalid category code." },
        invalid_base_unit: { ar: "أدخل رمز واسم وحدة أساسية صالحين باللغتين.", en: "Enter a valid base unit code and bilingual names." },
        invalid_unit: { ar: "بيانات وحدة التعبئة البديلة غير مكتملة أو غير صالحة.", en: "Alternate unit details are incomplete or invalid." },
        duplicate_unit: { ar: "وحدة التعبئة البديلة يجب أن تختلف عن الوحدة الأساسية.", en: "Alternate unit must differ from the base unit." },
        invalid_conversion: { ar: "معامل التحويل يجب أن يكون رقمًا موجبًا وصالحًا.", en: "Conversion factor must be a valid positive number." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء الصنف." : "Unable to create item."));
      return;
    }
    setStored({ propertyId, state: result.state });
    setItemId(result.item.id);
    setUnitCode(result.item.baseUnit);
    setNewSku("");
    setNewNameAr("");
    setNewNameEn("");
    setNewAltCode("");
    setNewAltNameAr("");
    setNewAltNameEn("");
    setNewAltFactor("1");
    setNotice(ar ? "تمت إضافة الصنف إلى كتالوج المعاينة المحلية دون إنشاء رصيد." : "Item added to the local preview catalogue without creating a stock balance.");
  };

  const submitSubStore = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const result = createInventorySubStore(state, {
      name: { ar: newLocationAr, en: newLocationEn },
      parentId: newLocationParent,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        missing_location_name: { ar: "أدخل اسم موقع التخزين بالعربية والإنجليزية.", en: "Enter the storage location name in Arabic and English." },
        duplicate_location_name: { ar: "اسم موقع التخزين مستخدم بالفعل.", en: "A storage location with this name already exists." },
        unknown_parent: { ar: "المخزن الرئيسي المحدد غير موجود.", en: "Selected parent warehouse was not found." },
        invalid_location_parent: { ar: "المخزن الفرعي يجب أن يتبع مخزنًا رئيسيًا داخل العقار الحالي.", en: "A sub-store must belong to a property warehouse in the current property." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء موقع التخزين." : "Unable to create storage location."));
      return;
    }
    setStored({ propertyId, state: result.state });
    setNewLocationAr("");
    setNewLocationEn("");
    setNotice(ar ? "تمت إضافة المخزن الفرعي إلى المعاينة المحلية." : "Sub-store added to the local preview.");
  };

  return (
    <main className="space-y-5">
      <PageHeader
        crumb={ar ? "سلسلة الإمداد" : "Supply chain"}
        title={ar ? "المخازن وحركة الأصناف" : "Stores & Inventory"}
        subtitle={ar ? "أرصدة العقار ومواقعه، سجل حركات الاستلام والصرف، مع فصل الرصيد المتاح عن المحجوز والتالف." : "Property stock balances and locations, receipt and issue ledger, with available stock separated from reserved and damaged quantities."}
        meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>}
      />
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">
        {ar
          ? "هذه بيانات توضيحية محلية وليست أرصدة حقيقية. الحركات لا تُحفظ على الخادم ولا تُنشئ قيودًا محاسبية أو أوامر شراء. طريقة تقييم المخزون وحدود الاعتماد لم تُحدد بعد."
          : "These are illustrative local records, not real stock balances. Movements are not persisted to a server and do not create accounting entries or purchase orders. Inventory valuation and approval thresholds remain undecided."}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={Warehouse} label={ar ? "مواقع التخزين" : "Storage locations"} value={locations.length} />
        <Metric icon={Boxes} label={ar ? "أصناف الكتالوج" : "Catalogue items"} value={items.length} />
        <Metric icon={Package} label={ar ? "سطور الأرصدة" : "Stock balance lines"} value={state.balances.length} />
      </div>
      <Tabs defaultValue="balances" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="balances">{ar ? "الأرصدة" : "Balances"}</TabsTrigger>
          <TabsTrigger value="catalogue">{ar ? "كتالوج الأصناف" : "Item catalogue"}</TabsTrigger>
          <TabsTrigger value="locations">{ar ? "مواقع التخزين" : "Storage locations"}</TabsTrigger>
          <TabsTrigger value="movements">{ar ? "حركة المخزون" : "Movement ledger"} ({movementCount})</TabsTrigger>
          {manager && <TabsTrigger value="new">{ar ? "تسجيل حركة" : "Post movement"}</TabsTrigger>}
        </TabsList>
        <TabsContent value="balances" className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            {balances.map((balance) => (
              <article key={balance.itemId + balance.locationId} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold">{itemName(balance.itemId)}</p><p className="text-xs text-muted-foreground">{balance.item?.sku} · {locationName(balance.locationId)}</p></div>
                  <Badge variant="outline">{balance.item?.baseUnit}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <StockValue label={ar ? "فعلي" : "On hand"} value={balance.onHand} />
                  <StockValue label={ar ? "متاح" : "Available"} value={balance.available} />
                  <StockValue label={ar ? "محجوز" : "Reserved"} value={balance.reserved} />
                  <StockValue label={ar ? "مستبعد" : "Quarantined / damaged"} value={balance.quarantined + balance.damaged} />
                </div>
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="catalogue" className="space-y-3">
          {manager && <div className="rounded-lg border p-4">
            <div className="mb-3"><p className="font-semibold">{ar ? "إضافة صنف جديد" : "Add catalogue item"}</p><p className="text-xs text-muted-foreground">{ar ? "إنشاء تعريف الصنف لا ينشئ رصيدًا تلقائيًا." : "Creating an item does not create stock automatically."}</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "كود الصنف / SKU" : "Item code / SKU"}><Input value={newSku} onChange={(event) => setNewSku(event.target.value)} placeholder="LIN-004" /></Field>
              <Field label={ar ? "التصنيف (رمز)" : "Category code"}><Input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="linen" /></Field>
              <Field label={ar ? "اسم الصنف بالعربية" : "Item name (Arabic)"}><Input value={newNameAr} onChange={(event) => setNewNameAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الصنف بالإنجليزية" : "Item name (English)"}><Input value={newNameEn} onChange={(event) => setNewNameEn(event.target.value)} /></Field>
              <Field label={ar ? "رمز الوحدة الأساسية" : "Base unit code"}><Input value={newBaseUnit} onChange={(event) => setNewBaseUnit(event.target.value)} placeholder="piece" /></Field>
              <Field label={ar ? "اسم الوحدة الأساسية بالعربية" : "Base unit name (Arabic)"}><Input value={newBaseUnitAr} onChange={(event) => setNewBaseUnitAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة الأساسية بالإنجليزية" : "Base unit name (English)"}><Input value={newBaseUnitEn} onChange={(event) => setNewBaseUnitEn(event.target.value)} /></Field>
              <div className="sm:col-span-2 border-t pt-3"><p className="mb-2 text-sm font-medium">{ar ? "وحدة تعبئة بديلة (اختياري)" : "Alternate packaging unit (optional)"}</p></div>
              <Field label={ar ? "رمز الوحدة البديلة" : "Alternate unit code"}><Input value={newAltCode} onChange={(event) => setNewAltCode(event.target.value)} placeholder="box-12" /></Field>
              <Field label={ar ? "معامل التحويل إلى الوحدة الأساسية" : "Conversion factor to base unit"}><Input inputMode="decimal" value={newAltFactor} onChange={(event) => setNewAltFactor(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة البديلة بالعربية" : "Alternate unit name (Arabic)"}><Input value={newAltNameAr} onChange={(event) => setNewAltNameAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة البديلة بالإنجليزية" : "Alternate unit name (English)"}><Input value={newAltNameEn} onChange={(event) => setNewAltNameEn(event.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `المسجل: ${actor.name.ar}` : `Created by: ${actor.name.en}`) : (ar ? "يلزم تحديد موظف نشط." : "An active employee must be selected.")}</p>
              <Button onClick={submitCatalogueItem} disabled={!manager || !actor}>{ar ? "إضافة الصنف" : "Add item"}</Button>
            </div>
          </div>}
          {items.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div><p className="font-semibold">{item.name[ar ? "ar" : "en"]}</p><p className="text-xs text-muted-foreground">{item.sku} · {item.id}</p><p className="mt-1 text-xs text-muted-foreground">{item.units.map((unit) => `${unit.name[ar ? "ar" : "en"]} = ${unit.toBaseFactor} ${item.baseUnit}`).join(" · ")}</p></div>
              <div className="flex items-center gap-2"><Badge variant="outline">{item.category}</Badge><Badge variant="secondary">{item.baseUnit}</Badge></div>
            </article>
          ))}
        </TabsContent>
        <TabsContent value="locations" className="space-y-3">
          {manager && <div className="rounded-lg border p-4">
            <p className="mb-3 font-semibold">{ar ? "إضافة مخزن فرعي" : "Add sub-store"}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "الاسم بالعربية" : "Name (Arabic)"}><Input value={newLocationAr} onChange={(event) => setNewLocationAr(event.target.value)} /></Field>
              <Field label={ar ? "الاسم بالإنجليزية" : "Name (English)"}><Input value={newLocationEn} onChange={(event) => setNewLocationEn(event.target.value)} /></Field>
              <Field label={ar ? "المخزن الرئيسي التابع له" : "Parent property warehouse"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={newLocationParent} onChange={(event) => setNewLocationParent(event.target.value)}>
                  {locations.filter((location) => location.kind === "propertyWarehouse" && location.propertyId === propertyId).map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
            </div>
            <div className="mt-3 flex justify-end"><Button onClick={submitSubStore} disabled={!manager || !actor}>{ar ? "إضافة المخزن" : "Add store"}</Button></div>
          </div>}
          <div className="grid gap-2 sm:grid-cols-2">
            {locations.map((location) => (
              <article key={location.id} className="rounded-lg border p-3">
                <p className="font-semibold">{location.name[ar ? "ar" : "en"]}</p>
                <p className="text-xs text-muted-foreground">{location.id} · {location.kind === "propertyWarehouse" ? (ar ? "مخزن العقار الرئيسي" : "Property warehouse") : (ar ? "مخزن فرعي" : "Sub-store")}</p>
                {location.parentId && <p className="mt-1 text-xs text-muted-foreground">{ar ? "يتبع: " : "Parent: "}{locationName(location.parentId)}</p>}
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="movements" className="space-y-2">
          {state.movements.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد حركات مسجلة في جلسة المعاينة الحالية." : "No movements have been recorded in this preview session."}</div>
          ) : state.movements.map((movement) => (
            <article key={movement.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-muted p-2">{movement.type === "issue" ? <ArrowUpFromLine className="size-4" /> : <ArrowDownToLine className="size-4" />}</span>
                <div><p className="font-semibold">{movement.id} · {itemName(movement.itemId)}</p><p className="text-xs text-muted-foreground">{locationName(movement.locationId)} · {movement.actorEmployeeId}</p><p className="text-xs text-muted-foreground">{movement.reason}</p></div>
              </div>
              <div className="text-end"><p className="font-semibold tabular-nums">{movement.type === "issue" ? "−" : "+"}{movement.quantity} {movement.unit}</p><p className="text-xs text-muted-foreground">= {movement.baseQuantity} {movement.baseUnit}</p><Badge variant="outline">{movement.type === "receipt" ? (ar ? "استلام" : "Receipt") : movement.type === "issue" ? (ar ? "صرف" : "Issue") : (ar ? "مرتجع - معزول للفحص" : "Return - quarantined")}</Badge></div>
            </article>
          ))}
        </TabsContent>
        {manager && <TabsContent value="new" className="space-y-4">
          <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
            <Field label={ar ? "نوع الحركة" : "Movement type"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={movementType} onChange={(event) => setMovementType(event.target.value as InventoryMovementType)}>
                <option value="receipt">{ar ? "استلام" : "Receipt"}</option><option value="issue">{ar ? "صرف" : "Issue"}</option><option value="return">{ar ? "مرتجع (عزل للفحص)" : "Return (quarantine)"}</option>
              </select>
            </Field>
            <Field label={ar ? "الصنف" : "Item"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const nextItem = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(nextItem?.baseUnit ?? ""); }}>
                {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
              </select>
            </Field>
            <Field label={ar ? "موقع التخزين" : "Storage location"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
                {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
              </select>
            </Field>
            <Field label={ar ? "وحدة الحركة" : "Transaction unit"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
              </select>
            </Field>
            <Field label={ar ? "الكمية بالوحدة المختارة" : "Quantity in selected unit"}>
              <Input inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={ar ? "سبب الحركة / المرجع" : "Movement reason / reference"}>
                <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={ar ? "مثال: استلام توريد أو طلب قسم" : "e.g. supplier receipt or department request"} />
              </Field>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `المسجل: ${actor.name.ar}` : `Recorded by: ${actor.name.en}`) : (ar ? "لا توجد هوية موظف نشطة محددة؛ الحركة متوقفة." : "No active employee identity selected; posting is disabled.")}</p>
              <Button onClick={submitMovement} disabled={!actor || !manager}>{ar ? "تسجيل الحركة" : "Post movement"}</Button>
            </div>
          </div>
        </TabsContent>}
      </Tabs>
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <p>{ar ? "كل تصحيح يجب أن يُسجل كحركة عكسية أو تعويضية، وليس بتعديل الرصيد مباشرة. هذه المعاينة لا تنفذ التحويلات بين المخازن أو الجرد والاعتماد حتى استكمال قواعدها وربطها بالخادم." : "Corrections must be recorded as linked reversal or compensating movements, never by overwriting balances. This preview does not yet execute transfers, stock counts or approvals; those require their own workflows and server integration."}</p>
      </section>
    </main>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Warehouse; label: string; value: number }) {
  return <article className="panel p-4"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p></article>;
}

function StockValue({ label, value }: { label: string; value: number }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{value.toLocaleString()}</p></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span>{children}</label>;
}
