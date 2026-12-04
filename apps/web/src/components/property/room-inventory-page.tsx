import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BedDouble, Building2, Search } from "lucide-react";

import { PermissionDenied } from "@/components/states";
import { PageHeader } from "@/components/common/page-header";
import type { RoomOccupancy } from "@/services/property-structure";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { PhysicalInventoryWorkflow } from "@/components/property/physical-inventory-workflow";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { evaluateSampleRoomReadiness } from "@/services/room-operations";
import { hasOperationalPreview } from "@/services/properties";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { getActiveDoNotDisturbRoomIds } from "@/services/stay-operations";

type Filter = "all" | RoomOccupancy;

export function RoomInventoryPage() {
  const { locale } = usePreferences();
  const { canAccess, propertyId } = useWorkspace();
  const { verificationRound, housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const { reservations } = useStayOperationsPreview();
  const doNotDisturbRoomIds = getActiveDoNotDisturbRoomIds(reservations);
  const { getStructure } = usePropertyAccommodation();
  const structure = getStructure(propertyId);
  const buildings = structure?.buildings ?? [];
  const categories = structure?.categories ?? [];
  const rooms = (structure?.units ?? []).map((unit) => ({
    id: unit.id, buildingId: unit.buildingId ?? "", floor: unit.floor ?? 0, roomTypeId: unit.categoryId,
    occupancy: (unit.occupancy === "occupied" ? "occupied" : unit.occupancy === "reserved" ? "blocked" : "vacant") as RoomOccupancy,
    housekeeping: (unit.housekeeping === "inProgress" ? "in_progress" : unit.housekeeping === "notApplicable" ? "clean" : unit.housekeeping) as "clean" | "dirty" | "inspection" | "in_progress",
    maintenance: (unit.maintenance === "outOfOrder" ? "out_of_order" : unit.maintenance === "notApplicable" ? "clear" : unit.maintenance) as "clear" | "reported" | "out_of_order",
    inventory: unit.inventory,
    maxOccupancy: unit.capacity,
  }));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  useEffect(() => { setQuery(""); setFilter("all"); }, [propertyId]);
  const ar = locale === "ar";

  const buildingName = (id: string) => {
    const building = buildings.find((item) => item.id === id);
    return building ? building.name[locale] : id;
  };
  const roomTypeName = (id: string) => {
    const type = categories.find((item) => item.id === id);
    return type ? type.name[locale] : id;
  };
  const occupancyLabel = (value: RoomOccupancy) => ({
    vacant: ar ? "شاغرة" : "Vacant",
    occupied: ar ? "مشغولة" : "Occupied",
    blocked: ar ? "محجوبة عن البيع" : "Blocked from sale",
  })[value];
  const housekeepingLabel = (value: string) => ({
    clean: ar ? "نظيفة" : "Clean",
    dirty: ar ? "تحتاج تنظيفًا" : "Needs cleaning",
    inspection: ar ? "بانتظار الفحص" : "Inspection due",
    in_progress: ar ? "جارٍ العمل" : "In progress",
  })[value] ?? value;
  const inventoryLabel = (value: string) => ({
    active: ar ? "نشطة" : "Active",
    outOfService: ar ? "خارج الخدمة مؤقتًا" : "Out of service",
    outOfOrder: ar ? "خارج الخدمة" : "Out of order",
  })[value] ?? value;
  const maintenanceLabel = (value: string) => ({
    clear: ar ? "لا يوجد بلاغ" : "No open issue",
    reported: ar ? "بلاغ مفتوح" : "Issue reported",
    out_of_order: ar ? "خارج الخدمة" : "Out of order",
  })[value] ?? value;

  const term = query.trim().toLocaleLowerCase(ar ? "ar" : "en");
  const filteredRooms = (hasOperationalPreview(propertyId) ? rooms : []).filter((room) => {
    const matchesFilter = filter === "all" || room.occupancy === filter;
    const searchable = [room.id, buildingName(room.buildingId), roomTypeName(room.roomTypeId), String(room.floor), occupancyLabel(room.occupancy), housekeepingLabel(room.housekeeping), maintenanceLabel(room.maintenance), inventoryLabel(room.inventory)];
    return matchesFilter && (!term || searchable.some((value) => value.toLocaleLowerCase(ar ? "ar" : "en").includes(term)));
  });
  const scopedHousekeepingTasks = hasOperationalPreview(propertyId) ? housekeepingTasks : [];
  const roomReadiness = filteredRooms.map((room) => {
    const gate = evaluateSampleRoomReadiness({ room, verificationRound, housekeepingTasks: scopedHousekeepingTasks, maintenanceOrders, doNotDisturbRoomIds });
    return { room, gate };
  });
  const blockerText = (code: string) => {
    const labels: Record<string, string> = {
      room_occupied: ar ? "الغرفة مشغولة" : "Room is occupied", room_blocked: ar ? "الغرفة محجوبة" : "Room is blocked",
      inventory_not_active: ar ? "وحدة الإقامة خارج الخدمة بالمخزون" : "Accommodation unit is not active in inventory",
      housekeeping_not_clean: ar ? "النظافة غير مكتملة" : "Housekeeping is not clean", inspection_not_passed: ar ? "فحص المشرف لم يجتز" : "Supervisor inspection not passed",
      maintenance_not_clear: ar ? "يوجد حظر صيانة" : "Maintenance is not clear", physical_inventory_not_approved: ar ? "الجرد الفعلي غير معتمد" : "Physical inventory not approved",
      inventory_findings_unresolved: ar ? "ملاحظات الجرد لم تغلق" : "Inventory findings unresolved", critical_inventory_findings: ar ? "ملاحظة جرد حرجة" : "Critical inventory finding",
      do_not_disturb_active: ar ? "عدم الإزعاج مفعل" : "Do not disturb is active",
    };
    return labels[code] ?? code;
  };
  const counts = {
    all: rooms.length,
    vacant: rooms.filter((room) => room.occupancy === "vacant").length,
    occupied: rooms.filter((room) => room.occupancy === "occupied").length,
    blocked: rooms.filter((room) => room.occupancy === "blocked").length,
  };

  if (!canAccess("rooms")) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId) || !structure) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "مخزون الغرف غير مُعد لهذا العقار" : "Room inventory is not configured for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "بيانات الغرف والجرد التجريبية تخص الفندق التجريبي فقط. أضف مخزون هذا العقار قبل تشغيل الاستقبال والحجوزات." : "Room and inventory sample data belongs to the pilot property only. Configure this property inventory before using front desk and reservations."}</p></div>;

  return (
    <div className="w-full min-w-0 max-w-full space-y-5 overflow-x-clip">
      <PageHeader
        crumb={ar ? "مخزون الغرف" : "Room inventory"}
        title={ar ? "سجل الغرف ومخزون الإقامة" : "Room register & accommodation inventory"}
        subtitle={ar ? "كل غرفة مرتبطة بمبنى ودور ونوع وسعة، مع فصل الإشغال عن النظافة والصيانة." : "Each room is linked to a building, floor, type and capacity, while occupancy, housekeeping and maintenance remain independent."}
        meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "عينة تجريبية" : "Sample fixtures"}</span>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm text-muted-foreground">{ar ? "هل تحتاج إلى إضافة مبنى أو نوع إقامة أو وحدة جديدة؟" : "Need to add a building, accommodation category or physical unit?"}</p><Link to="/accommodation-setup" className="text-sm font-medium text-primary hover:underline">{ar ? "إدارة الهيكل والمخزون" : "Manage structure & inventory"} ↗</Link></div>
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Summary icon={BedDouble} label={ar ? "الغرف في العينة" : "Rooms in sample"} value={counts.all} hint={ar ? "لا تمثل إجمالي الفندق" : "Not the full property inventory"} />
        <Summary icon={Building2} label={ar ? "المباني" : "Buildings"} value={buildings.length} hint={ar ? "مبنى رئيسي وملحق" : "Main and annex"} />
        <Summary icon={BedDouble} label={ar ? "شاغرة" : "Vacant"} value={counts.vacant} hint={ar ? "حسب الإشغال فقط" : "Occupancy only"} />
        <Summary icon={BedDouble} label={ar ? "مشغولة" : "Occupied"} value={counts.occupied} hint={ar ? "حسب الإشغال فقط" : "Occupancy only"} />
      </div>

      <section className="min-w-0 w-full max-w-full overflow-hidden rounded-xl border bg-card">
        <div className="flex min-w-0 flex-col items-stretch justify-between gap-3 border-b p-3 sm:flex-row sm:items-center">
          <label className="relative block min-w-0 w-full flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث برقم الغرفة أو المبنى أو النوع..." : "Search room, building or type..."} aria-label={ar ? "البحث في الغرف" : "Search rooms"} className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <span className="shrink-0 text-xs text-muted-foreground">{ar ? filteredRooms.length + " من " + rooms.length + " غرفة" : filteredRooms.length + " of " + rooms.length + " rooms"}</span>
        </div>
        <div className="flex flex-wrap gap-2 border-b p-3" role="group" aria-label={ar ? "تصفية حسب الإشغال" : "Filter by occupancy"}>
          {(["all", "vacant", "occupied", "blocked"] as const).map((key) => (
            <button key={key} type="button" onClick={() => setFilter(key)} aria-pressed={filter === key} className={"rounded-lg border px-3 py-2 text-xs transition-colors " + (filter === key ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted")}>
              {key === "all" ? (ar ? "الكل" : "All") : occupancyLabel(key)} <span className="ms-1 opacity-75">{counts[key]}</span>
            </button>
          ))}
        </div>
        <div className="min-w-0 space-y-2 p-3 2xl:hidden">
          {filteredRooms.map((room) => (
            <article key={room.id} className="min-w-0 rounded-lg border bg-background p-3">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold">{ar ? "غرفة " : "Room "}{room.id}</h3>
                  <p className="mt-1 break-words text-xs text-muted-foreground">{buildingName(room.buildingId)} · {room.floor === 0 ? (ar ? "أرضي" : "Ground") : (ar ? "الدور " : "Floor ") + room.floor}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">{roomTypeName(room.roomTypeId)} · {ar ? "السعة " : "Capacity "}{room.maxOccupancy}</p>
                </div>
                <Status value={occupancyLabel(room.occupancy)} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{ar ? "التدبير الفندقي" : "Housekeeping"}</p>
                  <div className="mt-1"><Status value={housekeepingLabel(room.housekeeping)} /></div>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{ar ? "الصيانة" : "Maintenance"}</p>
                  <div className="mt-1"><Status value={maintenanceLabel(room.maintenance)} /></div>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">{ar ? "حالة المخزون" : "Inventory state"}</p>
                  <div className="mt-1"><Status value={inventoryLabel(room.inventory)} /></div>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden min-w-0 max-w-full overflow-x-auto 2xl:block">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/40"><tr>{[ar ? "الغرفة" : "Room", ar ? "المبنى" : "Building", ar ? "الدور" : "Floor", ar ? "نوع الغرفة" : "Room type", ar ? "السعة" : "Capacity", ar ? "الإشغال" : "Occupancy", ar ? "التدبير الفندقي" : "Housekeeping", ar ? "الصيانة" : "Maintenance", ar ? "حالة المخزون" : "Inventory state"].map((label) => <th key={label} className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">{label}</th>)}</tr></thead>
            <tbody>
              {filteredRooms.map((room) => (
                <tr key={room.id} className="border-t">
                  <td className="px-4 py-3 text-xs font-semibold">{room.id}</td>
                  <td className="px-4 py-3 text-xs">{buildingName(room.buildingId)}</td>
                  <td className="px-4 py-3 text-xs">{room.floor === 0 ? (ar ? "أرضي" : "Ground") : room.floor}</td>
                  <td className="px-4 py-3 text-xs">{roomTypeName(room.roomTypeId)}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">{room.maxOccupancy}</td>
                  <td className="px-4 py-3 text-xs"><Status value={occupancyLabel(room.occupancy)} /></td>
                  <td className="px-4 py-3 text-xs"><Status value={housekeepingLabel(room.housekeeping)} /></td>
                  <td className="px-4 py-3 text-xs"><Status value={maintenanceLabel(room.maintenance)} /></td>
                  <td className="px-4 py-3 text-xs"><Status value={inventoryLabel(room.inventory)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredRooms.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد غرف مطابقة." : "No matching rooms."}</p>}
      </section>

      <section className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "بوابة جاهزية الغرفة للبيع" : "Room release readiness gate"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "تجميع مستقل للإشغال والنظافة والفحص والصيانة واعتماد الجرد." : "Combines occupancy, cleanliness, inspection, maintenance and physical-inventory approval."}</p></div><span className="rounded-md border px-2 py-1 text-xs">{ar ? "تقييم فقط — لا يحرر الغرف" : "Evaluation only — no room release action"}</span></div>
        <div className="mt-3 grid min-w-0 gap-2 md:grid-cols-2 xl:grid-cols-3">{roomReadiness.map(({ room, gate }) => <article key={room.id} className="rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><span className="font-semibold text-sm">{ar ? "غرفة" : "Room"} {room.id}</span><span className={"rounded-md px-2 py-1 text-xs " + (gate.releasable ? "bg-emerald-500/10 text-emerald-700" : "bg-amber-500/10 text-amber-700")}>{gate.releasable ? (ar ? "مستوفية للبوابة" : "Gate passed") : (ar ? "ممنوع البيع" : "Do not sell")}</span></div>{gate.blockers.length ? <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{gate.blockers.map((code) => <li key={code}>• {blockerText(code)}</li>)}</ul> : <p className="mt-2 text-xs text-muted-foreground">{ar ? "كل شروط الجاهزية مستوفاة في بيانات المعاينة." : "All readiness conditions pass in the preview data."}</p>}</article>)}</div>
      </section>
      <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground">
        <strong className="font-semibold text-foreground">{ar ? "قاعدة مهمة: " : "Important rule: "}</strong>
        {ar ? "الإشغال يصف علاقة الغرفة بالإقامة والحجوزات، والتدبير يصف النظافة والفحص، والصيانة تصف الأعطال وأوامر العمل. لا يجوز اعتبار الغرفة جاهزة للبيع لمجرد أنها شاغرة؛ يلزم أيضًا استيفاء حالة النظافة والفحص وعدم وجود حظر صيانة." : "Occupancy describes the room's stay/reservation state; housekeeping describes cleanliness and inspection; maintenance describes faults and work orders. A vacant room is not automatically sellable: housekeeping readiness and maintenance clearance must also pass."}
      </div>
      {hasOperationalPreview(propertyId) ? <PhysicalInventoryWorkflow /> : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{ar ? "لا توجد بيانات جرد أو غرف تشغيلية تجريبية لهذا العقار بعد." : "No sample room or inventory records are configured for this property yet."}</p>}
      <p className="text-xs text-muted-foreground">{ar ? "كل البيانات تجريبية للعرض فقط. لا يتم تعيين غرف أو حجزها أو تغيير حالتها. التنفيذ الحقيقي يتطلب قواعد اتساق ومعاملات ذرية وسجل تدقيق وصلاحيات خادمية." : "All records are illustrative. No room is assigned, reserved or changed. Production workflows require consistency rules, atomic transactions, audit trails and server-side authorization."}</p>
    </div>
  );
}

function Summary({ icon: Icon, label, value, hint }: { icon: typeof BedDouble; label: string; value: number; hint: string }) {
  return <article className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-muted-foreground" aria-hidden="true" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></article>;
}

function Status({ value }: { value: string }) {
  return <span className="inline-flex rounded-md border bg-muted/30 px-2 py-1 text-[11px]">{value}</span>;
}
