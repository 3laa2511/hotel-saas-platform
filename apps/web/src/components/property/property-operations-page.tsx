import { BedDouble, Building2, CalendarCheck, ClipboardCheck, CreditCard, DoorOpen, ReceiptText, Search, ShieldCheck, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { PermissionDenied } from "@/components/states";
import { PageHeader } from "@/components/common/page-header";
import { getModule } from "@/config/navigation";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

type Copy = { title: string; description: string; label: string; value: string; note: string };
type Row = { id: string; cells: string[]; status: string };
type PropertyScreenKey = "settings" | "rooms" | "reservations" | "frontDesk" | "folios";
type Screen = { title: string; description: string; metrics: Copy[]; tableTitle: string; columns: string[]; rows: Row[]; note: string };

const screens: Record<PropertyScreenKey, { ar: Screen; en: Screen }> = {
  settings: {
    ar: {
      title: "إعداد الفندق", description: "البيانات الأساسية للفندق، إعدادات الإقامة، أنواع الغرف، وسياسات التشغيل.",
      metrics: [
        { title: "بيانات الفندق", description: "الاسم والرمز والموقع والمنطقة الزمنية", label: "الحالة", value: "تجريبي", note: "غير متصل بقاعدة بيانات" },
        { title: "سياسات الإقامة", description: "مواعيد الوصول والمغادرة والحدود التشغيلية", label: "الإعداد", value: "قيد المراجعة", note: "تحتاج اعتماد الإدارة" },
        { title: "أنواع الغرف", description: "التصنيفات والسعة والتجهيزات", label: "التصنيفات", value: "4", note: "أمثلة توضيحية" },
        { title: "المستخدمون والأدوار", description: "الحسابات وتعيينات الوصول على مستوى الفندق", label: "الربط", value: "غير متصل", note: "لا توجد صلاحيات فعلية" },
      ],
      tableTitle: "بيانات الفندق التجريبي", columns: ["الحقل", "القيمة", "ملاحظة"],
      rows: [
        { id: "name", cells: ["اسم الفندق", "الفندق التجريبي", "اسم توضيحي"], status: "Sample" },
        { id: "code", cells: ["رمز الفندق", "PILOT-01", "رمز تجريبي"], status: "Sample" },
        { id: "rooms", cells: ["عدد الغرف", "120", "سعة افتراضية"], status: "Sample" },
        { id: "policy", cells: ["سياسة الوصول والمغادرة", "تحتاج اعتماد", "لا تؤثر على الحجوزات"], status: "Pending" },
      ],
      note: "هذه شاشة تأسيسية للقراءة فقط. تعديل بيانات الفندق أو اعتماد السياسات يتطلب واجهة API وسجل تدقيق وموافقة مخولة.",
    },
    en: {
      title: "Property Setup", description: "Property profile, stay settings, room types and operating policies.",
      metrics: [
        { title: "Property Profile", description: "Name, code, location and timezone", label: "Status", value: "Sample", note: "Not connected to a database" },
        { title: "Stay Policies", description: "Check-in/out times and operating limits", label: "Setup", value: "Under review", note: "Requires management approval" },
        { title: "Room Types", description: "Categories, occupancy and amenities", label: "Categories", value: "4", note: "Illustrative examples" },
        { title: "Users & Roles", description: "Accounts and property-level access assignments", label: "Connection", value: "Not connected", note: "No real permissions" },
      ],
      tableTitle: "Sample property profile", columns: ["Field", "Value", "Note"],
      rows: [
        { id: "name", cells: ["Property name", "Pilot Property", "Illustrative name"], status: "Sample" },
        { id: "code", cells: ["Property code", "PILOT-01", "Sample code"], status: "Sample" },
        { id: "rooms", cells: ["Room count", "120", "Illustrative capacity"], status: "Sample" },
        { id: "policy", cells: ["Arrival/departure policy", "Needs approval", "Does not affect reservations"], status: "Pending" },
      ],
      note: "This is a read-only foundation. Updating property details or approving policies requires APIs, audit logging and authorized approval.",
    },
  },
  rooms: {
    ar: {
      title: "الغرف وأنواع الإقامة", description: "مخطط الغرف وحالات الجاهزية والتصنيفات والسعة.",
      metrics: [
        { title: "إجمالي الغرف", description: "سعة الفندق المسجلة", label: "غرفة", value: "120", note: "بيانات تجريبية" },
        { title: "جاهزة للبيع", description: "نظيفة وتم فحصها", label: "غرفة", value: "58", note: "تحتاج تأكيدًا من التدبير" },
        { title: "تحتاج تجهيزًا", description: "تنظيف أو فحص", label: "غرفة", value: "56", note: "حالة تجريبية" },
        { title: "خارج الخدمة", description: "عطل أو إيقاف مؤقت", label: "غرفة", value: "6", note: "لا يوجد تكامل صيانة" },
      ],
      tableTitle: "عينة من سجل الغرف", columns: ["الغرفة", "النوع", "الدور", "الإشغال", "التدبير الفندقي", "الصيانة"],
      rows: [
        { id: "0305", cells: ["0305", "ديلوكس مزدوجة", "الثالث", "شاغرة", "نظيفة — بانتظار الفحص", "لا يوجد بلاغ مفتوح"], status: "Inspection" },
        { id: "0412", cells: ["0412", "ستاندرد كينج", "الرابع", "مشغولة", "نظيفة", "لا يوجد بلاغ مفتوح"], status: "Occupied" },
        { id: "0516", cells: ["0516", "جناح", "الخامس", "محجوبة عن البيع", "تحتاج مراجعة", "عطل تكييف — أمر عمل مفتوح"], status: "Out of order" },
        { id: "0610", cells: ["0610", "ديلوكس مزدوجة", "السادس", "شاغرة", "نظيفة وجاهزة", "لا يوجد بلاغ مفتوح"], status: "Available" },
      ],
      note: "الحالات المعروضة لا تحجز الغرف ولا تغيّر جاهزيتها. يجب ربط حالة الغرفة بالحجوزات والتدبير والصيانة مع سجل زمني.",
    },
    en: {
      title: "Rooms & Accommodation", description: "Room rack, readiness, room types and occupancy capacity.",
      metrics: [
        { title: "Total Rooms", description: "Registered property capacity", label: "Rooms", value: "120", note: "Sample data" },
        { title: "Ready to Sell", description: "Clean and inspected", label: "Rooms", value: "58", note: "Requires housekeeping confirmation" },
        { title: "Needs Preparation", description: "Cleaning or inspection", label: "Rooms", value: "56", note: "Sample status" },
        { title: "Out of Service", description: "Fault or temporary closure", label: "Rooms", value: "6", note: "No maintenance integration" },
      ],
      tableTitle: "Sample room register", columns: ["Room", "Type", "Floor", "Occupancy", "Housekeeping", "Maintenance"],
      rows: [
        { id: "0305", cells: ["0305", "Deluxe Twin", "3", "Vacant", "Clean — inspection due", "No open work order"], status: "Inspection" },
        { id: "0412", cells: ["0412", "Standard King", "4", "Occupied", "Clean", "No open work order"], status: "Occupied" },
        { id: "0516", cells: ["0516", "Suite", "5", "Blocked from sale", "Review required", "AC fault — work order open"], status: "Out of order" },
        { id: "0610", cells: ["0610", "Deluxe Twin", "6", "Vacant", "Clean and ready", "No open work order"], status: "Available" },
      ],
      note: "Displayed statuses do not reserve rooms or change readiness. Room status must be coordinated with reservations, housekeeping and maintenance with an audit trail.",
    },
  },
  reservations: {
    ar: {
      title: "الحجوزات", description: "متابعة الحجوزات والإتاحة وتفاصيل النزيل والإقامة.",
      metrics: [
        { title: "حجوزات اليوم", description: "وصول متوقع", label: "حجز", value: "23", note: "بيانات تجريبية" },
        { title: "تم الوصول", description: "تم تسجيل الوصول", label: "حجز", value: "9", note: "حالة توضيحية" },
        { title: "بانتظار الوصول", description: "لم يصل النزيل بعد", label: "حجز", value: "14", note: "لا يوجد تأكيد فعلي" },
        { title: "مغادرات اليوم", description: "مغادرة متوقعة", label: "حجز", value: "19", note: "بيانات تجريبية" },
      ],
      tableTitle: "سجل الحجوزات التجريبي", columns: ["رقم الحجز", "النزيل", "الإقامة", "الغرفة", "الحالة"],
      rows: [
        { id: "RSV-26031", cells: ["RSV-26031", "ضيف تجريبي أ", "30 نوفمبر – 3 ديسمبر", "0412", "مقيم"], status: "In house" },
        { id: "RSV-26032", cells: ["RSV-26032", "ضيف تجريبي ب", "30 نوفمبر – 2 ديسمبر", "—", "وصول متوقع"], status: "Expected" },
        { id: "RSV-26033", cells: ["RSV-26033", "ضيف تجريبي ج", "1 – 4 ديسمبر", "—", "مؤكد"], status: "Confirmed" },
        { id: "RSV-26034", cells: ["RSV-26034", "ضيف تجريبي د", "30 نوفمبر", "0718", "مغادرة متأخرة"], status: "Late checkout" },
      ],
      note: "لا يمكن إنشاء أو تعديل أو تأكيد حجز من هذه المعاينة. التوافر الفعلي يتطلب قواعد تمنع الحجز المزدوج وتتحقق من الأسعار والقيود.",
    },
    en: {
      title: "Reservations", description: "Track reservations, availability, guest details and stays.",
      metrics: [
        { title: "Today's Arrivals", description: "Expected arrivals", label: "Bookings", value: "23", note: "Sample data" },
        { title: "Checked In", description: "Arrival recorded", label: "Bookings", value: "9", note: "Illustrative status" },
        { title: "Awaiting Arrival", description: "Guest not yet checked in", label: "Bookings", value: "14", note: "No live confirmation" },
        { title: "Today's Departures", description: "Expected departures", label: "Bookings", value: "19", note: "Sample data" },
      ],
      tableTitle: "Sample reservation register", columns: ["Booking ID", "Guest", "Stay", "Room", "Status"],
      rows: [
        { id: "RSV-26031", cells: ["RSV-26031", "Sample Guest A", "Nov 30 – Dec 3", "0412", "In house"], status: "In house" },
        { id: "RSV-26032", cells: ["RSV-26032", "Sample Guest B", "Nov 30 – Dec 2", "—", "Expected arrival"], status: "Expected" },
        { id: "RSV-26033", cells: ["RSV-26033", "Sample Guest C", "Dec 1 – 4", "—", "Confirmed"], status: "Confirmed" },
        { id: "RSV-26034", cells: ["RSV-26034", "Sample Guest D", "Nov 30", "0718", "Late checkout"], status: "Late checkout" },
      ],
      note: "Reservations cannot be created, amended or confirmed from this preview. Live availability needs double-booking prevention and rate/restriction validation.",
    },
  },
  frontDesk: {
    ar: {
      title: "الاستقبال والوصول والمغادرة", description: "قائمة الوصول والمغادرة وتخصيص الغرف ومتابعة حالة الإقامة.",
      metrics: [
        { title: "وصول متوقع", description: "قائمة اليوم", label: "نزيل", value: "23", note: "عينة" },
        { title: "مغادرة متوقعة", description: "قائمة اليوم", label: "نزيل", value: "19", note: "عينة" },
        { title: "تسجيل وصول مكتمل", description: "من إجمالي الوصول", label: "نزيل", value: "9", note: "عينة" },
        { title: "طلبات خاصة", description: "وصول مبكر / مغادرة متأخرة", label: "طلب", value: "5", note: "تحتاج مراجعة" },
      ],
      tableTitle: "لوحة حركة النزلاء", columns: ["النزيل", "الغرفة", "الحركة", "الوقت", "الحالة"],
      rows: [
        { id: "g1", cells: ["ضيف تجريبي أ", "0412", "مغادرة", "12:00", "مستحقة"], status: "Due out" },
        { id: "g2", cells: ["ضيف تجريبي ب", "—", "وصول", "14:30", "متوقع"], status: "Expected" },
        { id: "g3", cells: ["ضيف تجريبي ج", "0305", "وصول", "15:00", "بانتظار تجهيز الغرفة"], status: "Room pending" },
        { id: "g4", cells: ["ضيف تجريبي د", "0718", "مغادرة", "14:00", "مغادرة متأخرة"], status: "Late checkout" },
      ],
      note: "تسجيل الوصول والمغادرة وتأكيد الهوية وتسليم الغرف غير مفعّل هنا. يجب التحقق من حالة الحجز والغرفة والرصيد وسياسات الفندق قبل أي إجراء فعلي.",
    },
    en: {
      title: "Front Desk — Arrivals & Departures", description: "Arrival/departure lists, room assignment and stay status.",
      metrics: [
        { title: "Expected Arrivals", description: "Today's list", label: "Guests", value: "23", note: "Sample" },
        { title: "Expected Departures", description: "Today's list", label: "Guests", value: "19", note: "Sample" },
        { title: "Checked In", description: "Of expected arrivals", label: "Guests", value: "9", note: "Sample" },
        { title: "Special Requests", description: "Early arrival / late checkout", label: "Requests", value: "5", note: "Requires review" },
      ],
      tableTitle: "Guest movement board", columns: ["Guest", "Room", "Movement", "Time", "Status"],
      rows: [
        { id: "g1", cells: ["Sample Guest A", "0412", "Departure", "12:00", "Due out"], status: "Due out" },
        { id: "g2", cells: ["Sample Guest B", "—", "Arrival", "14:30", "Expected"], status: "Expected" },
        { id: "g3", cells: ["Sample Guest C", "0305", "Arrival", "15:00", "Room preparation pending"], status: "Room pending" },
        { id: "g4", cells: ["Sample Guest D", "0718", "Departure", "14:00", "Late checkout"], status: "Late checkout" },
      ],
      note: "Check-in/out, identity verification and room handover are not enabled. Real actions must validate reservation, room, balance and property policies.",
    },
  },
  folios: {
    ar: {
      title: "حساب النزيل والفواتير والتحصيل", description: "حساب موحد للإقامة والخدمات والمأكولات والرسوم والضرائب والخصومات والمدفوعات.",
      metrics: [
        { title: "إجمالي الحساب", description: "غرفة + خدمات + ضرائب ورسوم", label: "جنيه", value: "8,450.00", note: "عينة توضيحية" },
        { title: "المحصل", description: "دفعات مسجلة في العينة", label: "جنيه", value: "5,000.00", note: "ليست حركة مالية فعلية" },
        { title: "الرصيد المتبقي", description: "المبلغ غير المسدد", label: "جنيه", value: "3,450.00", note: "حساب تجريبي" },
        { title: "طرق الدفع", description: "نقدي وبطاقة وتحويل", label: "طرق", value: "3", note: "دون بوابة دفع إلكترونية" },
      ],
      tableTitle: "تفاصيل حساب النزيل — FOL-26031", columns: ["البند", "التصنيف", "المبلغ", "الحالة"],
      rows: [
        { id: "f1", cells: ["إقامة 3 ليالٍ", "غرف", "6,000.00", "مضاف للحساب"], status: "Charge" },
        { id: "f2", cells: ["مطعم الفندق", "أطعمة ومشروبات", "1,200.00", "مضاف للحساب"], status: "Charge" },
        { id: "f3", cells: ["خدمة غسيل", "خدمات", "250.00", "مضاف للحساب"], status: "Charge" },
        { id: "f4", cells: ["ضريبة ورسوم", "ضرائب ورسوم", "1,000.00", "مضاف للحساب"], status: "Charge" },
        { id: "f5", cells: ["خصم معتمد", "خصم", "-0.00", "للمراجعة"], status: "Adjustment" },
      ],
      note: "مثال التحصيل الجزئي: 3,000 جنيه نقدًا + 2,000 جنيه بطاقة = 5,000 جنيه محصل، ويتبقى 3,450 جنيه. يمكن تسجيل دافع مختلف عن النزيل وتقسيم التحصيل بين طرق فعلية. لا توجد بوابة دفع عن بُعد في الإصدار الأول، ولا يتم تسجيل أي دفعة هنا.",
    },
    en: {
      title: "Guest Folios, Billing & Cashiering", description: "A unified account for room, services, F&B, fees, taxes, discounts and payments.",
      metrics: [
        { title: "Folio Total", description: "Room + services + taxes and fees", label: "EGP", value: "8,450.00", note: "Illustrative sample" },
        { title: "Collected", description: "Payments shown in sample", label: "EGP", value: "5,000.00", note: "Not a real financial transaction" },
        { title: "Balance Due", description: "Outstanding amount", label: "EGP", value: "3,450.00", note: "Sample account" },
        { title: "Payment Methods", description: "Cash, card and transfer", label: "Methods", value: "3", note: "No online gateway" },
      ],
      tableTitle: "Guest folio detail — FOL-26031", columns: ["Item", "Category", "Amount", "Status"],
      rows: [
        { id: "f1", cells: ["3 room nights", "Room", "6,000.00", "Posted to folio"], status: "Charge" },
        { id: "f2", cells: ["Hotel restaurant", "Food & beverage", "1,200.00", "Posted to folio"], status: "Charge" },
        { id: "f3", cells: ["Laundry service", "Services", "250.00", "Posted to folio"], status: "Charge" },
        { id: "f4", cells: ["Taxes & fees", "Taxes and fees", "1,000.00", "Posted to folio"], status: "Charge" },
        { id: "f5", cells: ["Approved discount", "Discount", "-0.00", "For review"], status: "Adjustment" },
      ],
      note: "Partial collection example: EGP 3,000 cash + EGP 2,000 card = EGP 5,000 collected, leaving EGP 3,450 due. A payer may differ from the guest and tender may be split across actual methods. Remote online gateway is out of initial scope; no payment is recorded here.",
    },
  },
};

const iconMap = [Building2, BedDouble, CalendarCheck, DoorOpen, ReceiptText, Users, CreditCard, ClipboardCheck, ShieldCheck];

export function PropertyOperationsPage({ moduleKey }: { moduleKey: PropertyScreenKey }) {
  const { locale } = usePreferences();
  const { canAccess } = useWorkspace();
  const ar = locale === "ar";
  const module = getModule(moduleKey);
  const screen = screens[moduleKey][locale];
  const [query, setQuery] = useState("");
  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale === "ar" ? "ar" : "en");
    if (!normalized) return screen.rows;
    return screen.rows.filter((row) => [row.id, row.status, ...row.cells].some((value) => value.toLocaleLowerCase(locale === "ar" ? "ar" : "en").includes(normalized)));
  }, [locale, query, screen.rows]);
  if (!canAccess(moduleKey)) return <div className="panel"><PermissionDenied /></div>;
  const Icon = module.icon;

  return (
    <div className="space-y-5">
      <PageHeader crumb={screen.title} title={screen.title} subtitle={screen.description} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "بيانات تجريبية" : "Sample data"}</span>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {screen.metrics.map((metric, index) => {
          const MetricIcon = iconMap[index % iconMap.length] ?? Icon;
          return <article key={metric.title} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-muted-foreground">{metric.title}</p><MetricIcon className="size-4 text-muted-foreground" aria-hidden="true" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{metric.value}<span className="ms-1 text-xs font-normal text-muted-foreground">{metric.label}</span></p><p className="mt-1 text-xs text-muted-foreground">{metric.description}</p><p className="mt-3 border-t pt-2 text-[11px] text-muted-foreground">{metric.note}</p></article>;
        })}
      </div>
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"><h2 className="text-sm font-semibold">{screen.tableTitle}</h2><span className="rounded-full bg-muted px-2.5 py-1 text-[10px] text-muted-foreground">{ar ? "عرض توضيحي" : "Illustrative view"}</span></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3"><label className="relative min-w-[220px] flex-1 sm:max-w-sm"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث في السجلات..." : "Search records..."} aria-label={ar ? "ابحث في السجلات" : "Search records"} className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" /></label><span className="text-xs text-muted-foreground">{ar ? `${filteredRows.length} من ${screen.rows.length} سجل` : `${filteredRows.length} of ${screen.rows.length} records`}</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead className="bg-muted/40"><tr>{screen.columns.map((column) => <th key={column} className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">{column}</th>)}</tr></thead><tbody>{filteredRows.map((row) => <tr key={row.id} className="border-t"><td className="px-4 py-3 text-xs font-medium">{row.cells[0]}</td>{row.cells.slice(1).map((cell, index) => <td key={index} className="px-4 py-3 text-xs text-muted-foreground">{cell}</td>)}</tr>)}</tbody></table>{filteredRows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد سجلات مطابقة للبحث." : "No matching records found."}</p>}</div>
      </section>
      <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-6 text-muted-foreground"><strong className="font-semibold text-foreground">{ar ? "حدود المعاينة: " : "Preview boundary: "}</strong>{screen.note}</div>
    </div>
  );
}
