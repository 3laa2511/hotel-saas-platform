import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, CheckCircle2, CircleAlert, Clock3, Hotel, Search, ShieldCheck, UserRound } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { GroupReservationBuilder } from "@/components/property/group-reservation-builder";
import { PermissionDenied } from "@/components/states";
import { buildBookingCatalog } from "@/services/booking-catalog";
import {
  buildPublicBookingConversion,
  calculateRatePlanQuote,
  countNights,
  getCurrencyMetadata,
  getPropertyLocalDate,
  listPropertyStayRequests,
  ratePlanCoversStay,
  validatePayerDetails,
} from "@/services/reservation-booking";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useRatePlanPreview } from "@/providers/rate-plan-preview-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { useBookingRequestPreview } from "@/providers/booking-request-preview-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useGuestDirectoryPreview } from "@/providers/guest-directory-preview-provider";
import { usePropertyChargePolicies } from "@/providers/property-charge-policy-provider";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { applyRoomReleaseReadinessToStayRoomStates, findAvailableStayRooms, hasOperationalPreview, mapPhysicalUnitsToStayRoomStates } from "@/services/room-operations";

function localDateOffset(days: number, timeZone?: string): string {
  return getPropertyLocalDate(new Date(), timeZone, days);
}

const inputClass = "mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const labelClass = "block text-xs font-medium text-muted-foreground";

export function ReservationBookingPage() {
  const { locale } = usePreferences();
  const { canAccess, property, propertyId, workspace } = useWorkspace();
  const { profiles } = useGuestDirectoryPreview();
  const propertyGuestProfiles = profiles.filter((profile) => profile.propertyId === propertyId);
  const { ratePlans } = useRatePlanPreview();
  const { getPolicy } = usePropertyChargePolicies();
  const chargePolicy = getPolicy(propertyId);
  const { verificationRound, housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const { requests, updateRequestStatus } = useBookingRequestPreview();
  const propertyRequests = useMemo(() => listPropertyStayRequests(requests, propertyId), [requests, propertyId]);
  const { reservations, setReservations } = useStayOperationsPreview();
  const { folios, setFolios } = useFolioPreview();
  const [conversionErrors, setConversionErrors] = useState<Record<string, string>>({});
  const { getStructure } = usePropertyAccommodation();
  const accommodation = getStructure(propertyId);
  const ar = locale === "ar";
  const catalog = useMemo(() => buildBookingCatalog(propertyId, accommodation), [propertyId, accommodation]);
  const roomStates = useMemo(() => applyRoomReleaseReadinessToStayRoomStates({
    roomStates: mapPhysicalUnitsToStayRoomStates(accommodation?.units ?? []), reservations, verificationRound, housekeepingTasks, maintenanceOrders,
  }), [accommodation, reservations, verificationRound, housekeepingTasks, maintenanceOrders]);
  const convertPublicRequest = (request: (typeof propertyRequests)[number]) => {
    const result = buildPublicBookingConversion({
      request, propertyId, currency: property?.currency ?? "",
      reservations,
      folios,
      roomStates: roomStates.filter((room) => !room.releaseBlocked),
      roomTypes: roomTypes.map((room) => ({ id: room.id, maxOccupancy: room.maxOccupancy, baseOccupancy: room.baseOccupancy })),
      ratePlans,
      chargePolicy: chargePolicy ?? null,
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        not_ready: { ar: "يجب مراجعة الطلب وتجهيزه أولًا.", en: "Review and mark the request ready first." },
        wrong_property: { ar: "الطلب لا يتبع الفندق الحالي.", en: "This request does not belong to the active property." },
        already_converted: { ar: "تم تحويل هذا الطلب من قبل.", en: "This request has already been converted." },
        multi_room: { ar: "التحويل الحالي يدعم غرفة واحدة فقط؛ لم يتم إنشاء حجز جزئي.", en: "This conversion currently supports one room only; no partial reservation was created." },
        invalid_request: { ar: "بيانات التواريخ أو النزلاء غير صالحة.", en: "The stay dates or guest details are invalid." },
        invalid_rate_plan: { ar: "خطة السعر المختارة غير صالحة أو لا تطابق الفندق أو الغرفة أو العملة أو فترة الإقامة.", en: "The selected rate plan is invalid or does not match the property, room type, currency or stay dates." },
        stale_quote: { ar: "تغير السعر أو الضرائب أو الرسوم منذ إرسال الطلب. لم يتم إنشاء الحجز؛ راجع السعر مع النزيل أولًا.", en: "The rate, taxes or fees changed after the request was submitted. No reservation was created; review the updated quote first." },
        unavailable: { ar: "لا توجد غرفة جاهزة ومتاحة لهذه الفترة.", en: "No ready room is available for these dates." },
        missing_currency: { ar: "عملة الفندق غير محددة.", en: "The property's accounting currency is missing." },
      };
      setConversionErrors((current) => ({ ...current, [request.id]: messages[result.reason]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تحويل الطلب." : "The request could not be converted.") }));
      return;
    }
    setReservations((current) => current.some((item) => item.sourceRequestId === request.id) ? current : [result.reservation, ...current]);
    setFolios((current) => current.some((folio) => folio.id === result.folio.id) ? current : [result.folio, ...current]);
    updateRequestStatus(request.id, "converted");
    setConversionErrors((current) => ({ ...current, [request.id]: "" }));
  };
  const roomTypes = catalog?.roomTypes ?? [];
  const defaultRoomTypeId = roomTypes[0]?.id ?? "";
  const buildings = catalog?.buildings ?? [];
  const [checkIn, setCheckIn] = useState(() => localDateOffset(1, property?.timeZone));
  const [checkOut, setCheckOut] = useState(() => localDateOffset(3, property?.timeZone));
  const [roomTypeId, setRoomTypeId] = useState<string>("RT-STD-K");
  const [selectedRatePlanId, setSelectedRatePlanId] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestProfileId, setGuestProfileId] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [payerSameAsGuest, setPayerSameAsGuest] = useState(true);
  const [payerType, setPayerType] = useState<"individual" | "company">("individual");
  const [payerName, setPayerName] = useState("");
  const [payerContact, setPayerContact] = useState("");
  const [payerErrors, setPayerErrors] = useState<string[]>([]);
  const [reviewedDraftFingerprint, setReviewedDraftFingerprint] = useState("");

  useEffect(() => {
    setCheckIn(localDateOffset(1, property?.timeZone)); setCheckOut(localDateOffset(3, property?.timeZone));
    setAdults(2); setChildren(0);
    setGuestProfileId(""); setGuestName(""); setGuestPhone(""); setGuestEmail("");
    setPayerSameAsGuest(true); setPayerType("individual"); setPayerName(""); setPayerContact(""); setPayerErrors([]);
    setReviewedDraftFingerprint(""); setConversionErrors({});
    setSelectedRatePlanId("");
    if (defaultRoomTypeId) setRoomTypeId(defaultRoomTypeId);
    setSearched(false); setSearchError(""); setSelectedRoomId("");
  }, [propertyId, defaultRoomTypeId, property?.timeZone]);

  const nights = countNights(checkIn, checkOut);
  const roomType = roomTypes.find((item) => item.id === roomTypeId);
  const availableRooms = useMemo(() => {
    if (!searched || !hasOperationalPreview(propertyId) || !catalog) return [];
    const available = findAvailableStayRooms({
      roomTypeId, arrival: checkIn, departure: checkOut, count: catalog.units.length,
      reservations, roomStates,
    });
    return available
      .filter((room) => room.capacity >= adults + children)
      .map((room) => catalog.units.find((unit) => unit.id === room.id))
      .filter((unit): unit is NonNullable<typeof unit> => Boolean(unit));
  }, [searched, roomTypeId, checkIn, checkOut, adults, children, propertyId, catalog, reservations, roomStates, verificationRound, housekeepingTasks, maintenanceOrders]);
  const selectedRoom = availableRooms.find((room) => room.id === selectedRoomId);
  const matchingPlans = ratePlans.filter((plan) => plan.propertyId === propertyId && plan.roomTypeId === roomTypeId && plan.status === "published" && ratePlanCoversStay(plan, checkIn, checkOut));
  const selectedRatePlan = matchingPlans.length === 1 ? matchingPlans[0] : matchingPlans.find((plan) => plan.id === selectedRatePlanId);
  const currency = property?.currency ?? "";
  const currencyMetadata = getCurrencyMetadata(currency);
  const planCurrencyMatches = Boolean(selectedRatePlan && selectedRatePlan.currency === currency);
  const quote = selectedRatePlan && planCurrencyMatches ? calculateRatePlanQuote(selectedRatePlan, { arrival: checkIn, departure: checkOut, adults, children, baseOccupancy: roomType?.baseOccupancy ?? 1 }) : { subtotalPiasters: null, nightlyRatesPiasters: [], errors: matchingPlans.length > 1 ? ["multiple_published_rate_plans"] : selectedRatePlan ? ["rate_plan_currency_mismatch"] : ["published_rate_plan_not_found"] };
  const minorUnitScale = 10 ** (currencyMetadata?.minorUnitExponent ?? 2);
  const rate = quote.subtotalPiasters === null || nights < 1 || !currencyMetadata ? null : quote.subtotalPiasters / minorUnitScale / nights;
  const subtotal = quote.subtotalPiasters === null || !currencyMetadata ? null : quote.subtotalPiasters / minorUnitScale;
  // A review is valid only for the exact inputs and source data that were reviewed.
  // This also catches provider-side changes (rates, room readiness, reservations) while the page is open.
  const draftReviewFingerprint = JSON.stringify({
    propertyId, currency, checkIn, checkOut, roomTypeId, adults, children, selectedRoomId,
    selectedRatePlan, quote, guestProfileId, guestName, guestPhone, guestEmail,
    payerSameAsGuest, payerType, payerName, payerContact, reservations, roomStates,
  });
  const draftReady = Boolean(reviewedDraftFingerprint) && reviewedDraftFingerprint === draftReviewFingerprint;
  const formatMoney = (amount: number) => currencyMetadata ? new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en", { style: "currency", currency, maximumFractionDigits: currencyMetadata.minorUnitExponent }).format(amount) : "—";
  const dateLabel = (value: string) => value;
  const buildingLabel = (id: string) => buildings.find((item) => item.id === id)?.name[locale] ?? id;
  const roomTypeLabel = (id: string) => roomTypes.find((item) => item.id === id)?.name[locale] ?? id;

  const resetResults = () => {
    setSearched(false);
    setSearchError("");
    setSelectedRoomId("");
    setReviewedDraftFingerprint("");
  };

  const runAvailabilitySearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSelectedRoomId("");
    setReviewedDraftFingerprint("");
    if (!hasOperationalPreview(propertyId) || !catalog || roomStates.length === 0) { setSearchError(ar ? "لا توجد بيانات مخزون غرف لهذا العقار في المعاينة بعد." : "No sample room inventory is configured for this property yet."); setSearched(false); return; }
    if (!checkIn || !checkOut || nights < 1) {
      setSearchError(ar ? "تأكد من أن تاريخ المغادرة بعد تاريخ الوصول." : "Departure must be later than arrival.");
      setSearched(false);
      return;
    }
    if (selectedRatePlan && calculateRatePlanQuote(selectedRatePlan, { arrival: checkIn, departure: checkOut, adults, children, baseOccupancy: roomType?.baseOccupancy ?? 1 }).errors.length) {
      setSearchError(ar ? "فترة الإقامة لا تجتاز قيود خطة الأسعار المنشورة أو توجد بيانات تسعير ناقصة." : "The stay fails the published rate plan restrictions or required pricing is not configured.");
      setSearched(false);
      return;
    }
    if (adults < 1 || children < 0 || !roomType || adults + children > roomType.maxOccupancy) {
      setSearchError(ar ? "عدد النزلاء يتجاوز سعة نوع الغرفة أو غير صالح." : "Guest count is invalid or exceeds this room type's maximum occupancy.");
      setSearched(false);
      return;
    }
    setSearchError("");
    setSearched(true);
  };

  const prepareDraftPreview = () => {
    const currentAvailability = selectedRoom && findAvailableStayRooms({ roomTypeId, arrival: checkIn, departure: checkOut, count: catalog?.units.length ?? 0, reservations, roomStates }).some((room) => room.id === selectedRoom.id && room.capacity >= adults + children && !room.releaseBlocked);
    if (!selectedRoom || !currentAvailability) {
      setSelectedRoomId(""); setReviewedDraftFingerprint("");
      setSearchError(ar ? "الغرفة لم تعد متاحة أو لم تعد جاهزة؛ أعد البحث قبل المتابعة." : "This room is no longer available or ready; search again before continuing.");
      return;
    }
    if (!guestName.trim() || !guestPhone.trim() || !selectedRatePlan || quote.subtotalPiasters === null || quote.errors.length > 0) {
      setReviewedDraftFingerprint("");
      setSearchError(ar ? "لا يمكن إعداد مسودة الحجز دون خطة أسعار منشورة وسعر صالح لهذه الإقامة." : "A booking draft requires one published rate plan and a valid price for these dates and guests.");
      return;
    }
    const nextPayerErrors = validatePayerDetails({ sameAsPrimaryGuest: payerSameAsGuest, payerType, payerName, payerContact });
    setPayerErrors(nextPayerErrors);
    if (nextPayerErrors.length) { setReviewedDraftFingerprint(""); return; }
    setReviewedDraftFingerprint(draftReviewFingerprint);
  };

  if (!canAccess("reservations") || workspace==="guest") return <div className="panel"><PermissionDenied /></div>;

  return (
    <div className="space-y-5">
      {propertyRequests.length > 0 && <section className="space-y-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "طلبات الحجز القادمة من الموقع العام" : "Public website booking requests"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "طلبات محلية مشتركة بين صفحة الحجز وقائمة الاستقبال — الطلبات تخص هذا الفندق فقط ولم تتحول إلى حجوزات مؤكدة." : "Shared local requests from the public booking page — not confirmed reservations."}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{propertyRequests.length} {ar ? "طلبات" : "requests"}</span></div>
        <div className="space-y-2">{propertyRequests.map((request) => <article key={request.id} className="rounded-lg border bg-muted/10 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{request.guestName} · {request.id}</p><p className="mt-1 text-xs text-muted-foreground">{request.kind === "stay" ? request.propertyName : request.serviceName + " · " + request.providerName} · {request.destination}</p><p className="mt-1 text-xs text-muted-foreground">{request.arrival ? request.arrival + " → " + request.departure : request.serviceDate + " · " + request.serviceTime}</p><p className="mt-1 text-xs text-muted-foreground">{request.email} · {request.phone}</p>{request.roomRatePlans && request.roomRatePlans.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{ar ? "خطط الأسعار المختارة: " : "Selected rate plans: "}{request.roomRatePlans.map((plan) => plan.ratePlanId).join(", ")}</p>}{request.kind === "stay" && (!request.roomRatePlans || request.roomRatePlans.length === 0) && <p className="mt-1 text-xs text-amber-700">{ar ? "استفسار بدون خطة سعر منشورة أو عرض سعر." : "Inquiry only — no published rate plan or priced offer."}</p>}</div><span className="rounded-full border px-2 py-1 text-xs">{({ new: ar ? "جديد" : "New", reviewing: ar ? "قيد المراجعة" : "Reviewing", ready: ar ? "جاهز للتحويل" : "Ready to convert", converted: ar ? "تم إنشاء الحجز" : "Reservation created", declined: ar ? "مرفوض" : "Declined" })[request.status]}</span></div><div className="mt-3 flex flex-wrap gap-2">{conversionErrors[request.id] && <p role="alert" className="w-full text-xs text-destructive">{conversionErrors[request.id]}</p>}<button type="button" onClick={() => updateRequestStatus(request.id, "reviewing")} className="rounded-md border px-3 py-1.5 text-xs">{ar ? "بدء المراجعة" : "Start review"}</button><button type="button" onClick={() => updateRequestStatus(request.id, "ready")} disabled={request.status !== "reviewing"} className="rounded-md border px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50">{ar ? "تجهيز للتحويل" : "Mark ready for conversion"}</button><button type="button" onClick={() => updateRequestStatus(request.id, "declined")} className="rounded-md border px-3 py-1.5 text-xs">{ar ? "رفض الطلب" : "Decline request"}</button>{request.status === "ready" && <button type="button" onClick={() => convertPublicRequest(request)} className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground">{ar ? "إنشاء حجز مبدئي" : "Create inquiry reservation"}</button>}</div></article>)}</div>
      </section>}
      <PageHeader
        crumb={ar ? "الحجوزات" : "Reservations"}
        title={ar ? "إنشاء حجز — معاينة دورة الحجز" : "Create reservation — booking workflow preview"}
        subtitle={ar ? "ابحث عن الإتاحة، وراجع خطة الأسعار المنشورة والقيود، ثم اختر غرفة وراجع بيانات النزيل." : "Search availability, review a published rate plan and its restrictions, then select a room and review guest details."}
        meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "محاكاة محلية" : "Local simulation"}</span>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm text-muted-foreground">{ar ? "تابع الحجوزات المؤكدة والإقامات وتعديلات الغرف من شاشة دورة الإقامة." : "Manage confirmed reservations, in-house stays and room changes in the lifecycle workspace."}</p><Link to="/stay-operations" className="text-sm font-medium text-primary hover:underline">{ar ? "فتح دورة الحجز والإقامة" : "Open reservation-to-stay workspace"} ↗</Link></div>
      <div className="rounded-xl border border-dashed bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="space-y-1 text-xs leading-5 text-muted-foreground">
            <p className="font-semibold text-foreground">{ar ? "تنبيه: لا يتم إنشاء حجز فعلي" : "Notice: no real reservation is created"}</p>
            <p>{ar ? "الإتاحة والأسعار والقيود هنا بيانات محاكاة داخل الواجهة فقط. النتيجة ليست تأكيدًا أو عرض سعر، ولا يتم حفظ بيانات النزيل أو حجز غرفة. يلزم ربط خدمة الإتاحة والتسعير وقاعدة البيانات قبل التشغيل." : "Availability, rates and restrictions are UI-only sample data. Results are not a confirmation or quote; guest details are not saved and no room is held. Availability, pricing and database services must be integrated before operations."}</p>
          </div>
        </div>
      </div>

      <form onSubmit={runAvailabilitySearch} className="rounded-xl border bg-card">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold">{ar ? "1. تفاصيل البحث والإقامة" : "1. Stay & search criteria"}</h2>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className={labelClass}>{ar ? "تاريخ الوصول" : "Arrival date"}
            <input className={inputClass} type="date" min={localDateOffset(0, property?.timeZone)} value={checkIn} onChange={(event) => { setCheckIn(event.target.value); resetResults(); }} required />
          </label>
          <label className={labelClass}>{ar ? "تاريخ المغادرة" : "Departure date"}
            <input className={inputClass} type="date" min={checkIn || localDateOffset(0, property?.timeZone)} value={checkOut} onChange={(event) => { setCheckOut(event.target.value); resetResults(); }} required />
          </label>
          <label className={labelClass}>{ar ? "نوع الغرفة" : "Room type"}
            <select className={inputClass} value={roomTypeId} onChange={(event) => { setRoomTypeId(event.target.value); setSelectedRatePlanId(""); resetResults(); }}>
              {roomTypes.map((item) => <option key={item.id} value={item.id}>{item.name[locale]}</option>)}
            </select>
          </label>
          <label className={labelClass}>{ar ? "خطة الأسعار المنشورة" : "Published rate plan"}
            <select className={inputClass} value={selectedRatePlan?.id ?? ""} onChange={(event) => { setSelectedRatePlanId(event.target.value); setReviewedDraftFingerprint(""); }} disabled={matchingPlans.length === 0}>
              {matchingPlans.length === 0
                ? <option value="">{ar ? "لا توجد خطة منشورة صالحة للفترة" : "No published plan covers these dates"}</option>
                : matchingPlans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.currency}</option>)}
            </select>
            {selectedRatePlan && !planCurrencyMatches && <p role="alert" className="mt-1 text-[11px] text-destructive">{ar ? "عملة خطة السعر (" + selectedRatePlan.currency + ") لا تطابق عملة الفندق (" + currency + ")." : "Rate plan currency (" + selectedRatePlan.currency + ") does not match the property's currency (" + currency + ")."}</p>}
          </label>
          <label className={labelClass}>{ar ? "البالغون" : "Adults"}
            <input className={inputClass} type="number" min={1} max={10} value={adults} onChange={(event) => { setAdults(Number(event.target.value)); resetResults(); }} />
          </label>
          <label className={labelClass}>{ar ? "الأطفال" : "Children"}
            <input className={inputClass} type="number" min={0} max={10} value={children} onChange={(event) => { setChildren(Number(event.target.value)); resetResults(); }} />
          </label>
          <div className="flex items-end">
            <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
              <Search className="size-4" aria-hidden="true" />{ar ? "تحقق من الإتاحة" : "Check availability"}
            </button>
          </div>
        </div>
        {matchingPlans.length > 1 && !selectedRatePlan && <p className="border-t px-4 py-2 text-xs text-amber-700">{ar ? "اختر خطة الأسعار المناسبة قبل مراجعة سعر الحجز." : "Choose a rate plan before reviewing the booking price."}</p>}
        <div className="border-t bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
          {ar ? "مدة الإقامة" : "Stay length"}: <strong className="text-foreground">{nights > 0 ? nights : "—"} {ar ? "ليلة" : "nights"}</strong>
          <span className="mx-2">·</span>
          {ar ? "العقار" : "Property"}: <strong className="text-foreground">{property?.name[locale] ?? (ar ? "العقار الحالي" : "Current property")}</strong>
        </div>
        {searchError && <p role="alert" className="flex items-center gap-2 px-4 py-3 text-xs text-destructive"><CircleAlert className="size-4" />{searchError}</p>}
      </form>

      {searched && (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
            <div><h2 className="text-sm font-semibold">{ar ? "2. الغرف المتاحة في العينة" : "2. Sample available rooms"}</h2><p className="mt-1 text-xs text-muted-foreground">{dateLabel(checkIn)} → {dateLabel(checkOut)} · {roomType ? roomType.name[locale] : ""}</p></div>
            <span className="rounded-full bg-muted px-3 py-1.5 text-xs">{availableRooms.length} {ar ? "غرفة مطابقة" : "matching rooms"}</span>
          </div>
          {availableRooms.length ? (
            <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
              {availableRooms.map((room) => (
                <button key={room.id} type="button" onClick={() => { setSelectedRoomId(room.id); setReviewedDraftFingerprint(""); }} aria-pressed={selectedRoomId === room.id} className={"rounded-xl border p-4 text-start transition-colors " + (selectedRoomId === room.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/40")}>
                  <div className="flex items-start justify-between gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-muted"><Hotel className="size-4" aria-hidden="true" /></span><span className="text-xs font-semibold">{room.id}</span></div>
                  <p className="mt-3 text-sm font-semibold">{roomTypeLabel(room.roomTypeId)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{buildingLabel(room.buildingId)} · {ar ? "الدور" : "Floor"} {room.floor}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs"><span className="text-muted-foreground">{ar ? "السعة القصوى" : "Maximum occupancy"}</span><span>{room.maxOccupancy} {ar ? "نزلاء" : "guests"}</span></div>
                  <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs"><span className="text-muted-foreground">{ar ? "متوسط السعر الليلي من الخطة المنشورة" : "Average nightly rate from published plan"}</span><strong>{rate === null ? (ar ? "غير متاح" : "Unavailable") : formatMoney(rate)}</strong></div>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><CheckCircle2 className="size-3.5" />{ar ? "نظيفة ولا يوجد حظر صيانة بالعينة" : "Sample is clean with no maintenance block"}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center"><Hotel className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm font-medium">{ar ? "لا توجد غرفة مطابقة في بيانات العينة" : "No matching room in the sample data"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "جرّب نوع غرفة آخر أو غيّر التواريخ أو عدد النزلاء." : "Try another room type, dates or guest count."}</p></div>
          )}
        </section>
      )}

      {selectedRoom && (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-3"><UserRound className="size-4 text-muted-foreground" /><h2 className="text-sm font-semibold">{ar ? "3. بيانات النزيل ومراجعة الحجز" : "3. Guest details & booking review"}</h2></div>
          <div className="grid gap-4 p-4 md:grid-cols-3">
            <label className={labelClass}>{ar ? "ملف من دليل النزلاء (اختياري)" : "Guest Directory profile (optional)"}<select className={inputClass} value={guestProfileId} onChange={(event) => { const id = event.target.value; setGuestProfileId(id); const profile = propertyGuestProfiles.find((item) => item.id === id); if (profile) { setGuestName(profile.displayName); setGuestPhone(profile.phone); setGuestEmail(profile.email); } setReviewedDraftFingerprint(""); }}><option value="">{ar ? "إدخال يدوي — دون ربط ملف" : "Manual entry — no profile link"}</option>{propertyGuestProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName}</option>)}</select></label>
            <label className={labelClass}>{ar ? "اسم النزيل الرئيسي" : "Primary guest name"}<input className={inputClass} value={guestName} onChange={(event) => { setGuestName(event.target.value); if (guestProfileId) setGuestProfileId(""); setReviewedDraftFingerprint(""); }} placeholder={ar ? "الاسم كما سيظهر في الحجز" : "Name as it should appear on the booking"} /></label>
            <label className={labelClass}>{ar ? "رقم الهاتف" : "Phone number"}<input className={inputClass} type="tel" value={guestPhone} onChange={(event) => { setGuestPhone(event.target.value); setReviewedDraftFingerprint(""); }} placeholder="+20 ..." /></label>
            <label className={labelClass}>{ar ? "البريد الإلكتروني (اختياري)" : "Email (optional)"}<input className={inputClass} type="email" value={guestEmail} onChange={(event) => { setGuestEmail(event.target.value); setReviewedDraftFingerprint(""); }} placeholder="guest@example.com" /></label>
          </div>
          <div className="mx-4 mb-4 rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold">{ar ? "بيانات جهة السداد" : "Payer details"}</h3><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={payerSameAsGuest} onChange={(event) => { setPayerSameAsGuest(event.target.checked); setPayerErrors([]); setReviewedDraftFingerprint(""); }} />{ar ? "النزيل الرئيسي هو جهة السداد" : "Primary guest is the payer"}</label></div>
            {!payerSameAsGuest && <div className="mt-3 grid gap-3 md:grid-cols-3"><label className={labelClass}>{ar ? "نوع جهة السداد" : "Payer type"}<select className={inputClass} value={payerType} onChange={(event) => setPayerType(event.target.value as "individual" | "company")}><option value="individual">{ar ? "فرد" : "Individual"}</option><option value="company">{ar ? "شركة / جهة" : "Company / organization"}</option></select></label><label className={labelClass}>{ar ? "اسم جهة السداد" : "Payer name"}<input className={inputClass} value={payerName} onChange={(event) => setPayerName(event.target.value)} /></label><label className={labelClass}>{ar ? "وسيلة التواصل" : "Payer contact"}<input className={inputClass} value={payerContact} onChange={(event) => setPayerContact(event.target.value)} placeholder={ar ? "هاتف أو بريد إلكتروني" : "Phone or email"} /></label></div>}
            {payerErrors.length > 0 && <p role="alert" className="mt-2 text-xs text-destructive">{payerErrors.map((error) => error === "payer_name_required" ? (ar ? "اسم جهة السداد مطلوب" : "Payer name is required") : (ar ? "وسيلة تواصل جهة السداد مطلوبة" : "Payer contact is required")).join(" · ")}</p>}
            <p className="mt-3 text-xs text-muted-foreground">{ar ? "السداد في الإصدار الأول يتم لدى الاستقبال بوسائل الدفع المعتمدة؛ لا يوجد دفع إلكتروني عن بُعد هنا." : "In the initial release, payment is collected at reception using approved methods; remote online payment is not part of this flow."}</p>
          </div>
          <div className="mx-4 mb-4 rounded-lg border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{ar ? "ملخص الإقامة والسعر من خطة الأسعار" : "Stay & rate plan price summary"}</h3><span className="text-xs text-muted-foreground">{ar ? "غير نهائي" : "Not final"}</span></div>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
              <Detail label={ar ? "الغرفة" : "Room"} value={selectedRoom.id + " · " + roomTypeLabel(selectedRoom.roomTypeId)} />
              <Detail label={ar ? "تواريخ الإقامة" : "Stay dates"} value={checkIn + " → " + checkOut} />
              <Detail label={ar ? "عدد النزلاء" : "Guests"} value={adults + children + " (" + adults + " " + (ar ? "بالغ" : "adults") + ", " + children + " " + (ar ? "طفل" : "children") + ")"} />
              <Detail label={ar ? "السعر الليلي × الليالي" : "Nightly rate × nights"} value={(rate === null ? (ar ? "غير متاح" : "Unavailable") : formatMoney(rate)) + " × " + nights} />\n              <Detail label={ar ? "جهة السداد" : "Payer"} value={payerSameAsGuest ? guestName || (ar ? "النزيل الرئيسي" : "Primary guest") : payerName || (ar ? "جهة سداد خارجية" : "Third-party payer")} />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><span className="text-xs text-muted-foreground">{ar ? "إجمالي الإقامة قبل الضرائب والرسوم والإضافات غير المهيأة" : "Stay subtotal before unconfigured taxes, fees and extras"}</span><strong className="text-lg tabular-nums">{subtotal === null ? (ar ? "غير متاح" : "Unavailable") : formatMoney(subtotal)}</strong></div>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{ar ? "السعر محسوب من خطة منشورة في المعاينة المحلية فقط. الضرائب والرسوم والخصومات غير مهيأة، ولا يمثل هذا عرض سعر نهائيًا." : "The amount is resolved from a locally published preview rate plan only. Taxes, fees and discounts are not configured; this is not a final quote."}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
            <p className="flex max-w-2xl items-start gap-2 text-xs leading-5 text-muted-foreground"><Clock3 className="mt-0.5 size-4 shrink-0" />{ar ? "التحقق النهائي يجب أن يتم مرة أخرى داخل معاملة قاعدة البيانات عند حفظ الحجز لتجنب الحجز المزدوج إذا حجز مستخدم آخر الغرفة في نفس اللحظة." : "Availability must be rechecked inside the database transaction when a booking is saved, preventing a race if another user books the room at the same time."}</p>
            <button type="button" onClick={prepareDraftPreview} disabled={!guestName.trim() || !guestPhone.trim()} className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{ar ? "مراجعة مسودة الحجز" : "Review booking draft"}</button>
          </div>
          {draftReady && (
            <div role="status" className="border-t bg-muted/30 p-4">
              <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><div><p className="text-sm font-semibold">{ar ? "اكتملت معاينة المسودة محليًا" : "Local draft preview is ready"}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "تم تجميع بيانات النزيل والغرفة والتواريخ وخطة الأسعار المنشورة في حالة الواجهة فقط. " + (guestProfileId ? "تم الاحتفاظ بمرجع ملف النزيل المختار منفصلًا عن جهة السداد. " : "لا يوجد ربط بملف نزيل. ") + "لم يتم حفظ الحجز أو حجز الغرفة أو إرسال تأكيد." : "Guest, room, dates and published preview rate plan are assembled in UI state only. " + (guestProfileId ? "The selected guest profile reference is retained separately from the payer. " : "No guest profile is linked. ") + "Nothing was persisted, no room was held and no confirmation was sent."}</p></div></div>
            </div>
          )}
        </section>
      )}

      {hasOperationalPreview(propertyId) && catalog && (
        <GroupReservationBuilder
          propertyId={propertyId}
          arrival={checkIn}
          departure={checkOut}
          onStayDatesChange={(nextArrival, nextDeparture) => { setCheckIn(nextArrival); setCheckOut(nextDeparture); resetResults(); }}
          roomTypes={roomTypes.map((item) => ({ id: item.id, label: item.name[locale], maxOccupancy: item.maxOccupancy, baseOccupancy: item.baseOccupancy }))}
          roomStates={roomStates.filter((room) => !room.releaseBlocked)}
          reservations={reservations}
          ar={ar}
          currency={property?.currency ?? ""}
        />
      )}

      <section className="rounded-xl border p-4">
        <h2 className="text-sm font-semibold">{ar ? "قواعد الحجز التي يجب تثبيتها قبل Backend" : "Booking rules to lock before backend"}</h2>
        <div className="mt-3 grid gap-3 text-xs leading-5 text-muted-foreground md:grid-cols-2">
          <Rule title={ar ? "منع التداخل" : "No overlapping room stays"} text={ar ? "تاريخ المغادرة غير مشمول في ليالي الإقامة؛ يسمح بوصول حجز جديد في يوم مغادرة السابق بعد تطبيق قواعد التنظيف والتجهيز." : "Departure is excluded from occupied nights; a new arrival may use the checkout date after housekeeping/readiness rules are satisfied."} />
          <Rule title={ar ? "إعادة التحقق الذرّي" : "Atomic revalidation"} text={ar ? "إعادة فحص الإتاحة والسعة والسعر داخل معاملة قاعدة البيانات عند التأكيد، مع قيد يمنع التداخل المتزامن." : "Revalidate availability, capacity and price in the confirmation transaction, backed by a database constraint against concurrent overlaps."} />
          <Rule title={ar ? "السعر والقيود" : "Rates & restrictions"} text={ar ? "الأسعار والمواسم والحد الأدنى للإقامة وقيود الوصول والمغادرة وسياسة الإلغاء يجب أن تكون مؤرخة وقابلة للتدقيق." : "Rates, seasons, minimum stay, arrival/departure restrictions and cancellation policy must be effective-dated and auditable."} />
          <Rule title={ar ? "حالة الغرفة" : "Room readiness"} text={ar ? "نوع الغرفة والسعة والإشغال والنظافة والصيانة أبعاد منفصلة، ويجب ألا تباع غرفة محجوبة أو غير جاهزة." : "Room type/capacity, occupancy, housekeeping and maintenance are separate dimensions; blocked or unready rooms must not be sold."} />
        </div>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-muted-foreground">{label}</p><p className="mt-1 font-medium text-foreground">{value}</p></div>;
}

function Rule({ title, text }: { title: string; text: string }) {
  return <article className="rounded-lg bg-muted/30 p-3"><p className="font-semibold text-foreground">{title}</p><p className="mt-1">{text}</p></article>;
}
