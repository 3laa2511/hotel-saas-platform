import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BedDouble, CalendarDays, ClipboardCheck, CreditCard, Search, Wallet } from "lucide-react";

import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { hasOperationalPreview } from "@/fixtures/properties";

export const Route = createFileRoute("/operations")({ component: PropertyOperationsPage });

type Area = "rooms" | "reservations" | "frontdesk" | "folios";
type Reservation = { code: string; guest: string; room: string; dates: string; status: string; balance: number };
const reservations: Reservation[] = [
  { code: "RSV-24018", guest: "أحمد محمود", room: "204 · Deluxe", dates: "30 Nov – 03 Dec", status: "Confirmed", balance: 4200 },
  { code: "RSV-24019", guest: "Mariam Hassan", room: "108 · Standard", dates: "30 Nov – 02 Dec", status: "Arriving", balance: 1800 },
  { code: "RSV-24020", guest: "Omar Ali", room: "315 · Suite", dates: "01 Dec – 05 Dec", status: "Tentative", balance: 7600 },
];
const rooms = [
  { number: "101", type: "Standard", floor: "1", state: "Ready", housekeeping: "Clean" },
  { number: "108", type: "Standard", floor: "1", state: "Occupied", housekeeping: "Inspected" },
  { number: "204", type: "Deluxe", floor: "2", state: "Reserved", housekeeping: "Clean" },
  { number: "207", type: "Deluxe", floor: "2", state: "Out of order", housekeeping: "Maintenance" },
  { number: "315", type: "Suite", floor: "3", state: "Ready", housekeeping: "Dirty" },
];
const areas: { id: Area; ar: string; en: string; icon: typeof BedDouble }[] = [
  { id: "rooms", ar: "الغرف", en: "Rooms", icon: BedDouble },
  { id: "reservations", ar: "الحجوزات", en: "Reservations", icon: CalendarDays },
  { id: "frontdesk", ar: "الاستقبال", en: "Front Desk", icon: ClipboardCheck },
  { id: "folios", ar: "الحسابات والتحصيل", en: "Folios & Cashiering", icon: Wallet },
];

function PropertyOperationsPage() {
  const { locale } = usePreferences();
  const { workspace, propertyId } = useWorkspace();
  const ar = locale === "ar";
  const [area, setArea] = useState<Area>("reservations");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => reservations.filter((item) => [item.code, item.guest, item.room].join(" ").toLowerCase().includes(query.toLowerCase())), [query]);
  if (workspace !== "property") return <section className="panel p-6"><h1 className="text-xl font-semibold">{ar ? "عمليات الفندق" : "Property operations"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar ? "هذه المساحة متاحة في معاينة نطاق الفندق فقط." : "This workspace is available in the property-scope preview only."}</p></section>;
  if (!hasOperationalPreview(propertyId)) return <section className="panel p-6"><h1 className="text-xl font-semibold">{ar ? "لا توجد بيانات عمليات تجريبية لهذا العقار" : "No operational sample data for this property"}</h1><p className="mt-2 text-sm text-muted-foreground">{ar ? "بيانات العمليات المعروضة تخص الفندق التجريبي فقط." : "Operational sample records belong to the pilot property only."}</p></section>;

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-card p-5 md:p-7">
        <div><div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{ar ? "تشغيل الفندق" : "Property operations"}</div><h1 className="mt-2 text-2xl font-semibold">{ar ? "مركز العمليات اليومية" : "Daily operations workspace"}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{ar ? "الغرف والحجوزات والاستقبال وحسابات النزلاء في مساحة تشغيل واحدة." : "Rooms, reservations, front desk and guest folios in one operational workspace."}</p></div>
        <span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "بيانات تجريبية · غير متصلة" : "Sample data · Not connected"}</span>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary icon={BedDouble} label={ar ? "إجمالي الغرف" : "Total rooms"} value="120" detail={ar ? "سعة الفندق التجريبية" : "Illustrative property capacity"} />
        <Summary icon={CalendarDays} label={ar ? "حجوزات اليوم" : "Today's arrivals"} value="8" detail={ar ? "بيانات توضيحية" : "Illustrative only"} />
        <Summary icon={ClipboardCheck} label={ar ? "جاهز للتسكين" : "Ready to check in"} value="5" detail={ar ? "من قائمة الوصول" : "From arrival list"} />
        <Summary icon={CreditCard} label={ar ? "أرصدة مفتوحة" : "Open folio balances"} value="EGP 13,600" detail={ar ? "غير محصلة بعد" : "Not collected yet"} />
      </div>
      <section className="rounded-xl border bg-card">
        <div className="flex flex-wrap gap-2 border-b p-3">
          {areas.map(({ id, ar: arLabel, en, icon: Icon }) => <button key={id} onClick={() => setArea(id)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${area === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}><Icon className="h-4 w-4" />{ar ? arLabel : en}</button>)}
        </div>
        <div className="p-4 md:p-6">
          {area === "rooms" && <><SectionTitle title={ar ? "حالة الغرف" : "Room status"} subtitle={ar ? "حالة الإشغال والنظافة والصيانة للغرف." : "Occupancy, housekeeping and maintenance status."} /><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr className="border-b text-start text-muted-foreground"><th className="p-3">{ar ? "الغرفة" : "Room"}</th><th className="p-3">{ar ? "النوع" : "Type"}</th><th className="p-3">{ar ? "الدور" : "Floor"}</th><th className="p-3">{ar ? "الإشغال" : "Occupancy"}</th><th className="p-3">{ar ? "التدبير الفندقي" : "Housekeeping"}</th></tr></thead><tbody>{rooms.map((room) => <tr key={room.number} className="border-b last:border-0"><td className="p-3 font-medium">{room.number}</td><td className="p-3">{room.type}</td><td className="p-3">{room.floor}</td><td className="p-3"><Status value={room.state} /></td><td className="p-3">{room.housekeeping}</td></tr>)}</tbody></table></div></>}
          {area === "reservations" && <><SectionTitle title={ar ? "قائمة الحجوزات" : "Reservations"} subtitle={ar ? "ابحث في الحجوزات التجريبية حسب رقم الحجز أو اسم النزيل أو الغرفة." : "Search sample reservations by reference, guest or room."} /><div className="relative mt-4 max-w-md"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث عن حجز..." : "Search reservations..."} className="w-full rounded-lg border bg-background py-2.5 pe-3 ps-9 text-sm outline-none focus:ring-2 focus:ring-ring" /></div><div className="mt-4 space-y-3">{filtered.map((item) => <div key={item.code} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><div><div className="font-medium">{item.guest}</div><div className="mt-1 text-xs text-muted-foreground">{item.code} · {item.room} · {item.dates}</div></div><div className="flex items-center gap-4"><Status value={item.status} /><div className="text-end"><div className="font-medium tabular-nums">EGP {item.balance.toLocaleString("en-US")}</div><div className="text-xs text-muted-foreground">{ar ? "الرصيد" : "Balance"}</div></div></div></div>)}{filtered.length === 0 && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد نتائج مطابقة." : "No matching reservations."}</p>}</div></>}
          {area === "frontdesk" && <><SectionTitle title={ar ? "مهام الاستقبال" : "Front desk queue"} subtitle={ar ? "نظرة أولية على الوصول والمغادرة والمهام التي تحتاج متابعة." : "A preview of arrivals, departures and tasks requiring attention."} /><div className="mt-4 grid gap-3 md:grid-cols-3"><QueueCard title={ar ? "وصول اليوم" : "Arrivals today"} value="8" detail={ar ? "5 غرف جاهزة للتسكين" : "5 rooms ready for check-in"} /><QueueCard title={ar ? "مغادرة اليوم" : "Departures today"} value="6" detail={ar ? "غرفتان بانتظار الفحص" : "2 rooms awaiting inspection"} /><QueueCard title={ar ? "طلبات معلقة" : "Pending requests"} value="3" detail={ar ? "تحتاج متابعة موظف الاستقبال" : "Require front desk follow-up"} /></div><p className="mt-4 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">{ar ? "إجراءات تسجيل الوصول والمغادرة وتخصيص الغرف غير مفعلة حتى ربط واجهات API وقواعد التحقق." : "Check-in, check-out and room assignment actions remain disabled until API contracts and validations are connected."}</p></>}
          {area === "folios" && <><SectionTitle title={ar ? "حسابات النزلاء والتحصيل" : "Guest folios & cashiering"} subtitle={ar ? "عرض توضيحي للأرصدة والمدفوعات المسجلة داخل الفندق." : "Illustrative view of guest balances and in-property payments."} /><div className="mt-4 grid gap-3 md:grid-cols-2"><QueueCard title={ar ? "إجمالي الأرصدة المفتوحة" : "Open balances"} value="EGP 13,600" detail={ar ? "على 3 حسابات تجريبية" : "Across 3 sample folios"} /><QueueCard title={ar ? "تحصيلات اليوم" : "Collected today"} value="EGP 4,250" detail={ar ? "نقدي وبطاقات وتحويلات مسجلة يدويًا" : "Manually recorded cash, cards and transfers"} /></div><div className="mt-4 rounded-lg border p-4 text-sm"><div className="font-medium">{ar ? "قواعد مالية معتمدة في التصميم" : "Finance rules carried into the design"}</div><ul className="mt-2 list-disc space-y-1 ps-5 text-muted-foreground"><li>{ar ? "حساب النزيل يجمع الإقامة والخدمات والأطعمة والمشروبات والضرائب والخصومات والرسوم." : "A guest folio combines room, service, F&B, tax, discount and fee entries."}</li><li>{ar ? "دعم الدفع الجزئي وتقسيم التحصيل بين النقدي والبطاقات والتحويلات المحلية." : "Partial payments and split tender across cash, cards and local transfers."}</li><li>{ar ? "تسجيل الشخص أو الشركة التي دفعت إذا لم يكن الدافع هو النزيل." : "Record a third-party payer when the payer is not the guest."}</li><li>{ar ? "لا توجد بوابة دفع إلكتروني أو تحصيل عن بُعد في هذا الإصدار." : "No online payment gateway or remote collection in this release."}</li></ul></div></>}
        </div>
      </section>
    </main>
  );
}

function Summary({ icon: Icon, label, value, detail }: { icon: typeof BedDouble; label: string; value: string; detail: string }) {
  return <div className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between text-muted-foreground"><span className="text-xs">{label}</span><Icon className="h-4 w-4" /></div><div className="mt-3 text-2xl font-semibold tabular-nums">{value}</div><div className="mt-1 text-xs text-muted-foreground">{detail}</div></div>;
}
function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) { return <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p></div>; }
function QueueCard({ title, value, detail }: { title: string; value: string; detail: string }) { return <div className="rounded-lg border p-4"><div className="text-sm text-muted-foreground">{title}</div><div className="mt-2 text-2xl font-semibold tabular-nums">{value}</div><div className="mt-1 text-xs text-muted-foreground">{detail}</div></div>; }
function Status({ value }: { value: string }) { return <span className="inline-flex rounded-full border px-2.5 py-1 text-xs">{value}</span>; }
