import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, DoorOpen, Search, UserRound, Clock3, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { getFrontDeskQueue, getFrontDeskFolioSummary, type FrontDeskQueue } from "@/services/front-desk";
import { getFrontDeskCheckInReadiness } from "@/fixtures/front-desk-simulation";
import { applyRoomReleaseReadinessToStayRoomStates, mapPhysicalUnitsToStayRoomStates } from "@/services/room-operations";
import { formatMinorUnits } from "@/services/money";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { hasOperationalPreview } from "@/services/properties";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { OperationalFinance } from "@/components/property/operational-finance";

export function FrontDeskWorkflowPage() {
  const { locale } = usePreferences();
  const { canAccess, propertyId, property } = useWorkspace();
  const { reservations } = useStayOperationsPreview();
  const { folios } = useFolioPreview();
  const { getStructure } = usePropertyAccommodation();
  const { verificationRound, housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const { token, session } = useWorkforceSession();
  const accommodation = getStructure(propertyId);
  const roomStates = useMemo(() => accommodation ? applyRoomReleaseReadinessToStayRoomStates({
    roomStates: mapPhysicalUnitsToStayRoomStates(accommodation.units),
    reservations,
    verificationRound,
    housekeepingTasks,
    maintenanceOrders,
  }) : [], [accommodation, reservations, verificationRound, housekeepingTasks, maintenanceOrders]);
  const ar = locale === "ar";
  const businessDate = getPropertyLocalDate(new Date(), property?.timeZone);
  const [queue, setQueue] = useState<FrontDeskQueue>("arrivals");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  useEffect(() => { setQueue("arrivals"); setQuery(""); setSelectedId(""); }, [propertyId]);
  const rows = useMemo(() => getFrontDeskQueue(reservations, queue, businessDate), [reservations, queue, businessDate]);
  const filtered = useMemo(() => rows.filter((stay) =>
    [stay.id, stay.guestName, stay.phone, stay.payerName, ...stay.roomIds].some((value) => value.toLowerCase().includes(query.toLowerCase())),
  ), [rows, query]);
  const selected = filtered.find((stay) => stay.id === selectedId) ?? filtered[0];
  const selectedFolio = selected ? getFrontDeskFolioSummary({ folios, propertyId, reservationId: selected.id, ...(selected.folioId ? { folioId: selected.folioId } : {}) }) : null;
  const checkInReadiness = selected ? getFrontDeskCheckInReadiness(selected, roomStates) : null;
  const money = (amountPiasters: number, currency = "EGP") => formatMinorUnits(amountPiasters, currency, locale);
  const date = (value: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value + "T12:00:00"));
  const title = queue === "arrivals" ? (ar ? "قائمة الوصول" : "Arrival queue") : queue === "in_house" ? (ar ? "النزلاء المقيمون" : "In-house guests") : (ar ? "قائمة المغادرة" : "Departure queue");

  if (!canAccess("frontDesk")) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId) && !(token && session?.scope.propertyId === propertyId)) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد بيانات استقبال تجريبية لهذا العقار" : "No front-desk sample data for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "سجل الوصول والإقامة والمغادرة مستقل لكل عقار. أضف بياناته عند إعداده بدل عرض سجلات فندق آخر." : "Arrival, in-house and departure records are property-specific. Configure this property's records instead of showing another hotel's data."}</p></div>;

  const cards = [
    { key: "arrivals" as const, title: ar ? "الوصول المستحق" : "Arrivals due", count: getFrontDeskQueue(reservations, "arrivals", businessDate).length, icon: CalendarCheck },
    { key: "in_house" as const, title: ar ? "النزلاء المقيمون" : "In-house guests", count: getFrontDeskQueue(reservations, "in_house", businessDate).length, icon: UserRound },
    { key: "departures" as const, title: ar ? "مغادرات اليوم" : "Departures due", count: getFrontDeskQueue(reservations, "departures", businessDate).length, icon: DoorOpen },
  ];
  return <div className="space-y-5 min-w-0">
    <PageHeader crumb={ar ? "الاستقبال" : "Front Desk"} title={ar ? "إدارة حركة النزلاء" : "Guest movement & front desk"} subtitle={ar ? "قوائم الوصول والإقامة والمغادرة من نفس سجل الحجوزات والإقامات." : "Arrival, in-house and departure queues projected from the shared reservation and stay register."} meta={<Badge variant="outline">{ar ? "معاينة مشتركة" : "Shared preview"}</Badge>} />
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm text-muted-foreground">{ar ? "تغييرات الحجز وتسجيل الوصول والمغادرة تتم من مساحة دورة الإقامة." : "Reservation changes, check-in and checkout are performed in the stay lifecycle workspace."}</p><Link to="/stay-operations" className="text-sm font-medium text-primary hover:underline">{ar ? "فتح دورة الحجز والإقامة" : "Open stay lifecycle"} ↗</Link></div>
    <div className="rounded-xl border border-dashed bg-muted/20 p-4"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground"/><p className="text-xs leading-5 text-muted-foreground">{ar ? "هذه قوائم تشغيل تجريبية مشتركة داخل جلسة التطبيق. لا تمثل تسجيلًا خادميًا أو مزامنة بين المستخدمين. لا يتم تخزين مستندات الهوية أو تسجيل دفعات فعلية." : "These are shared in-session operational queues only. They are not server records or cross-user synchronization. Identity documents are not stored and no live payments are recorded."}</p></div></div>
    <div className="grid gap-3 sm:grid-cols-3">{cards.map((item) => <button key={item.key} type="button" onClick={() => { setQueue(item.key); setSelectedId(""); }} className={"rounded-xl border bg-card p-4 text-start transition-colors hover:bg-muted/30 " + (queue === item.key ? "border-primary ring-1 ring-primary" : "")}><div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{item.title}</span><item.icon className="size-4 text-muted-foreground"/></div><p className="mt-2 text-2xl font-semibold tabular-nums">{item.count}</p></button>)}</div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
      <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "اختر حجزًا لمراجعة بيانات الإقامة" : "Select a reservation to review stay details"}</p></div><div className="relative w-full sm:w-56"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "بحث بالنزيل أو الحجز أو الغرفة" : "Search guest, booking or room"} className="w-full ps-9"/></div></div>
        <div className="divide-y">{filtered.map((stay) => <button key={stay.id} type="button" onClick={() => setSelectedId(stay.id)} className={"w-full min-w-0 p-4 text-start transition-colors hover:bg-muted/30 " + (selected?.id === stay.id ? "bg-primary/5" : "")}><div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="break-words text-sm font-semibold">{stay.guestName}</span><Badge variant={stay.status === "checkedIn" ? "default" : "outline"}>{stay.status === "checkedIn" ? (ar ? "مقيم" : "In house") : (ar ? "وصول متوقع" : "Expected arrival")}</Badge></div><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{stay.id}</span><span>{ar ? "الغرف" : "Rooms"}: {stay.roomIds.join(", ") || (ar ? "غير مخصصة" : "Unassigned")}</span><span>{date(stay.arrival)} → {date(stay.departure)}</span></div></button>)}{filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد سجلات مطابقة" : "No matching reservations"}</p>}</div>
      </section>
      <section className="min-w-0 rounded-xl border bg-card p-4">
        {!selected || !rows.some((stay) => stay.id === selected.id) ? <div className="py-12 text-center text-sm text-muted-foreground">{ar ? "اختر نزيلًا من القائمة لعرض التفاصيل" : "Select a guest to view details"}</div> : <div className="space-y-4">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">{selected.id}</p><h2 className="mt-1 break-words text-base font-semibold">{selected.guestName}</h2><p className="mt-1 text-xs text-muted-foreground">{date(selected.arrival)} → {date(selected.departure)}</p></div><Badge variant="outline">{selected.status === "checkedIn" ? (ar ? "مقيم" : "In house") : (ar ? "مؤكد" : "Confirmed")}</Badge></div>
          {selected.status === "confirmed" && checkInReadiness && <div className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{ar ? "قائمة جاهزية تسجيل الوصول" : "Check-in readiness checklist"}</p><Badge variant={checkInReadiness.ready ? "default" : "outline"}>{checkInReadiness.ready ? (ar ? "جاهز للمراجعة النهائية" : "Ready for final check") : (ar ? "توجد متطلبات ناقصة" : "Action required")}</Badge></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{([{ key: "reservationConfirmed", label: ar ? "الحجز مؤكد" : "Reservation confirmed" }, { key: "roomAssigned", label: ar ? "تم تخصيص غرفة" : "Room assigned" }, { key: "identityReviewed", label: ar ? "تمت مراجعة بيانات الهوية" : "Identity details reviewed" }, { key: "roomsReady", label: ar ? "الغرف شاغرة ونظيفة وجاهزة" : "Rooms vacant, clean and ready" }] as const).map((item) => <div key={item.key} className="flex items-center justify-between gap-2 rounded-md bg-muted/30 px-3 py-2 text-xs"><span>{item.label}</span><Badge variant={checkInReadiness[item.key] ? "default" : "outline"}>{checkInReadiness[item.key] ? (ar ? "مكتمل" : "Complete") : (ar ? "مطلوب" : "Required")}</Badge></div>)}</div><p className="mt-2 text-xs leading-5 text-muted-foreground">{ar ? "هذه القائمة تقرأ حالة الوحدات الفعلية ومهام التدبير والصيانة ومراجعة الهوية. تنفيذ تسجيل الوصول يظل من شاشة دورة الإقامة." : "This checklist reads physical room state, housekeeping and maintenance tasks, and identity review. Check-in itself remains in the stay lifecycle screen."}</p></div>}
          <div className="grid grid-cols-2 gap-2 text-sm"><div className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{ar ? "الغرف" : "Rooms"}</p><p className="mt-1 break-words font-medium">{selected.roomIds.join(", ") || "—"}</p></div><div className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{ar ? "عدد النزلاء" : "Guests"}</p><p className="mt-1 font-medium">{selected.guestCount}</p></div><div className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{ar ? "الدافع" : "Payer"}</p><p className="mt-1 break-words font-medium">{selected.payerName}</p></div><div className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{ar ? "الحساب المرتبط" : "Linked folio"}</p><p className="mt-1 break-words font-medium">{selectedFolio?.folio.id ?? (ar ? "لم يُنشأ بعد" : "Not opened")}</p></div></div>
          <div className="rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{ar ? "ملخص الحساب الفعلي في المعاينة" : "Linked folio preview"}</p><Badge variant="outline">{selectedFolio ? (ar ? "مرتبط بالحجز" : "Reservation linked") : (ar ? "غير متاح" : "Unavailable")}</Badge></div>{selectedFolio ? <div className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><p className="text-xs text-muted-foreground">{ar ? "إجمالي الرسوم" : "Charges"}</p><p className="mt-1 font-semibold tabular-nums">{money(selectedFolio.totals.chargesPiasters, selectedFolio.folio.currency)}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "المحصّل المؤكد" : "Collected"}</p><p className="mt-1 font-semibold tabular-nums">{money(selectedFolio.totals.collectedPiasters, selectedFolio.folio.currency)}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "تحويلات معلقة" : "Pending transfers"}</p><p className="mt-1 font-semibold tabular-nums">{money(selectedFolio.totals.pendingPiasters, selectedFolio.folio.currency)}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "المتبقي" : "Balance due"}</p><p className="mt-1 font-semibold tabular-nums">{money(selectedFolio.totals.balanceDuePiasters, selectedFolio.folio.currency)}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "حالة السداد" : "Payment state"}</p><p className="mt-1 font-semibold">{({ unpaid: ar ? "غير مسدد" : "Unpaid", partial: ar ? "سداد جزئي" : "Partially paid", paid: ar ? "مسدد بالكامل" : "Paid", refunded: ar ? "تم الاسترداد" : "Refunded", notApplicable: ar ? "لا توجد رسوم" : "No charges" })[selectedFolio.paymentState]}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "المبالغ المستردة" : "Refunded"}</p><p className="mt-1 font-semibold tabular-nums">{money(selectedFolio.totals.refundedPiasters, selectedFolio.folio.currency)}</p></div></div> : <p className="mt-2 text-xs text-muted-foreground">{ar ? "لا يوجد حساب مرتبط بهذا الحجز في المعاينة. لن ننشئ حسابًا تلقائيًا أو نخمن رسومًا." : "No folio is linked to this reservation in the preview. No folio or charges will be invented automatically."}</p>}<p className="mt-3 text-xs leading-5 text-muted-foreground">{ar ? "التحويلات المعلقة لا تُحسب ضمن المبالغ المحصلة حتى التحقق منها." : "Pending transfers are excluded from collected amounts until verified."}</p></div>
          <div className="flex flex-wrap gap-2"><Link to="/stay-operations" className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">{ar ? "إدارة تسجيل الوصول / المغادرة" : "Manage check-in / checkout"}</Link>{selectedFolio ? <Link to="/folios" search={{ folioId: selectedFolio.folio.id }} className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium">{ar ? "فتح حساب هذا الحجز" : "Open this guest folio"}</Link> : <Link to="/folios" search={{ folioId: undefined }} className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium">{ar ? "فتح الحسابات والتحصيل" : "Open folios & cashiering"}</Link>}</div>
        </div>}
      </section>
    </div>
    {token && session?.scope.propertyId === propertyId && <OperationalFinance scope={session.scope} token={token} ar={ar} />}
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3.5"/>{ar ? "تُحسب قوائم الوصول والإقامة والمغادرة حسب التاريخ المحلي للفندق (" + businessDate + ")." : "Arrival, in-house and departure queues use the property's local business date (" + businessDate + ")."}</p>
  </div>;
}
