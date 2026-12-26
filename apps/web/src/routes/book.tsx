import { useMemo, useState } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BedDouble, CalendarDays, CarFront, Check, Coffee, MapPin, Minus, Plus, Search, ShieldCheck, Sparkles, Users, Utensils, Waves, Dumbbell, PartyPopper, BriefcaseBusiness, Clock3 } from "lucide-react";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { usePreferences } from "@/providers/preferences-provider";
import { useBookingRequestPreview } from "@/providers/booking-request-preview-provider";
import { buildBookingCatalog, listBookableProperties } from "@/services/booking-catalog";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { useRatePlanPreview } from "@/providers/rate-plan-preview-provider";
import { usePropertyChargePolicies } from "@/providers/property-charge-policy-provider";
import { calculateRatePlanQuote, calculateStayQuote, ratePlanCoversStay } from "@/fixtures/revenue-management";

export const Route = createFileRoute("/book")({
  head: () => ({ meta: [{ title: "Discover & book · Hotel Platform" }] }),
  component: BookingPage,
});

type Kind = "hotel" | "resort" | "apartment" | "boutique";
type Mode = "stay" | "service";
type RoomGuestSelection = { roomId: string; adults: number; children: number; childAges: number[]; ratePlanId?: string };
const kinds: Record<Kind, { ar: string; en: string }> = {
  hotel: { ar: "فندق", en: "Hotel" }, resort: { ar: "منتجع", en: "Resort" },
  apartment: { ar: "شقة فندقية", en: "Serviced apartment" }, boutique: { ar: "دار ضيافة / بوتيك", en: "Boutique / guesthouse" },
};
const properties = listBookableProperties();
const services = [
  { id: "spa", icon: Waves, ar: "سبا وعناية", en: "Spa & wellness", descAr: "جلسات مساج وعناية واسترخاء", descEn: "Massage, treatments and relaxation" },
  { id: "dining", icon: Utensils, ar: "مطاعم وحجز طاولات", en: "Dining & table reservations", descAr: "احجز وجبة أو طاولة داخل الفندق", descEn: "Reserve a meal or table at the property" },
  { id: "transfer", icon: CarFront, ar: "انتقالات ومواصلات", en: "Transfers & transport", descAr: "انتقال من وإلى المطار أو أي وجهة", descEn: "Airport pickup, drop-off or local transfer" },
  { id: "activities", icon: PartyPopper, ar: "أنشطة وتجارب", en: "Activities & experiences", descAr: "رحلات وجولات وتجارب محلية", descEn: "Tours, trips and local experiences" },
  { id: "fitness", icon: Dumbbell, ar: "جيم وأنشطة رياضية", en: "Gym & fitness", descAr: "جلسات تدريب أو دخول المرافق الرياضية", descEn: "Training sessions or fitness access" },
  { id: "meeting", icon: BriefcaseBusiness, ar: "قاعات اجتماعات ومناسبات", en: "Meetings & events", descAr: "قاعات اجتماعات أو مناسبات وفعاليات", descEn: "Meeting rooms, celebrations and events" },
];
const serviceProviders = [
  { id: "sp1", service: "spa", name: { ar: "سبا منتجع الواحة التجريبي", en: "Oasis Resort Spa Demo" }, city: { ar: "العين السخنة", en: "Ain Sokhna" }, type: { ar: "داخل منتجع", en: "Inside a resort" } },
  { id: "sp2", service: "dining", name: { ar: "مطعم فندق المدينة التجريبي", en: "City Hotel Restaurant Demo" }, city: { ar: "القاهرة", en: "Cairo" }, type: { ar: "مطعم فندقي", en: "Hotel restaurant" } },
  { id: "sp3", service: "transfer", name: { ar: "خدمة انتقالات القاهرة التجريبية", en: "Cairo Transfer Service Demo" }, city: { ar: "القاهرة", en: "Cairo" }, type: { ar: "مزود خدمة مستقل", en: "Independent provider" } },
  { id: "sp4", service: "activities", name: { ar: "تجارب الإسكندرية التجريبية", en: "Alexandria Experiences Demo" }, city: { ar: "الإسكندرية", en: "Alexandria" }, type: { ar: "أنشطة وجولات", en: "Tours & experiences" } },
  { id: "sp5", service: "fitness", name: { ar: "مركز اللياقة التجريبي", en: "Fitness Studio Demo" }, city: { ar: "المنصورة", en: "Mansoura" }, type: { ar: "مركز رياضي", en: "Fitness venue" } },
  { id: "sp6", service: "meeting", name: { ar: "قاعات مناسبات المدينة التجريبية", en: "City Events Venue Demo" }, city: { ar: "القاهرة", en: "Cairo" }, type: { ar: "قاعات واجتماعات", en: "Venues & meetings" } },
];

const extras = [
  { id: "breakfast", icon: Coffee, ar: "إفطار يومي", en: "Daily breakfast", subAr: "عدد الأفراد والأيام يحدد لاحقًا", subEn: "Guest count and service days configured later" },
  { id: "transfer", icon: CarFront, ar: "استقبال أو توصيل", en: "Airport transfer", subAr: "إضافة تفاصيل الرحلة وموعد الوصول", subEn: "Add flight and pickup details" },
  { id: "spa", icon: Waves, ar: "جلسة سبا", en: "Spa session", subAr: "اختيار نوع الجلسة والموعد لاحقًا", subEn: "Choose treatment and time later" },
  { id: "parking", icon: BedDouble, ar: "موقف سيارة", en: "Parking", subAr: "حسب التوافر وسياسة العقار", subEn: "Subject to property availability and policy" },
  { id: "late", icon: Clock3, ar: "مغادرة متأخرة", en: "Late checkout", subAr: "تأكيد الوقت والرسوم قبل الاعتماد", subEn: "Time and fee confirmed before approval" },
];

// GuestEntry also renders this component outside the /book route split.
export function BookingPage() {
  const query = useLocation({ select: location => location.searchStr });
  const scope = new URLSearchParams(query);
  const { locale } = usePreferences();
  const { addRequest } = useBookingRequestPreview();
  const { ratePlans: configuredRatePlans } = useRatePlanPreview();
  const { getPolicy } = usePropertyChargePolicies();
  const { getStructure } = usePropertyAccommodation();
  const ar = locale === "ar";
  const [mode, setMode] = useState<Mode>("stay");
  const [step, setStep] = useState(1);
  const [destination, setDestination] = useState("");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [arrival, setArrival] = useState("2026-12-10");
  const [departure, setDeparture] = useState("2026-12-12");
  const [roomCount, setRoomCount] = useState(1);
  const [roomGuests, setRoomGuests] = useState<RoomGuestSelection[]>([{ roomId: "RT-STD-K", adults: 2, children: 0, childAges: [] }]);
  const [propertyId, setPropertyId] = useState("demo-pilot-property");

  const [serviceId, setServiceId] = useState("spa");
  const [providerId, setProviderId] = useState("sp1");
  const [serviceDate, setServiceDate] = useState("2026-12-10");
  const [serviceTime, setServiceTime] = useState("15:00");
  const [participants, setParticipants] = useState(2);
  const [chosenExtras, setChosenExtras] = useState<string[]>([]);
  const [guestName, setGuestName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("property");
  const [requests, setRequests] = useState("");
  const [notice, setNotice] = useState("");
  const adults = roomGuests.reduce((sum, room) => sum + room.adults, 0);
  const children = roomGuests.reduce((sum, room) => sum + room.children, 0);
  const nights = Math.max(0, Math.round((new Date(departure).getTime() - new Date(arrival).getTime()) / 86400000));
  const filtered = useMemo(() => properties.filter((p) => {
    const q = destination.trim().toLocaleLowerCase(ar ? "ar" : "en");
    const text = (p.name[locale] + " " + p.city[locale]).toLocaleLowerCase(ar ? "ar" : "en");
    return (!q || text.includes(q)) && (kind === "all" || p.kind === kind);
  }), [ar, destination, kind, locale]);
  const livePreviewCatalog = buildBookingCatalog(propertyId, getStructure(propertyId));
  const property = livePreviewCatalog ? {
    ...(properties.find((p) => p.id === propertyId) ?? properties[0]!),
    rooms: livePreviewCatalog.roomTypes.map((room) => ({ id: room.id, ar: room.name.ar, en: room.name.en, cap: room.maxOccupancy, baseOccupancy: room.baseOccupancy, size: "—" })),
    amenities: [...new Set(livePreviewCatalog.roomTypes.flatMap((room) => room.amenities))],
  } : (properties.find((p) => p.id === propertyId) ?? properties[0]!);
  const service = services.find((s) => s.id === serviceId) ?? services[0]!;
  const availableProviders = serviceProviders.filter((p) => p.service === serviceId && (!destination.trim() || (p.name[locale] + " " + p.city[locale]).toLocaleLowerCase(ar ? "ar" : "en").includes(destination.trim().toLocaleLowerCase(ar ? "ar" : "en"))));
  const provider = availableProviders.find((p) => p.id === providerId) ?? availableProviders[0];
  const publishedPlansForRoom = (roomTypeId: string) => configuredRatePlans.filter((plan) => plan.propertyId === propertyId && plan.roomTypeId === roomTypeId && plan.status === "published" && ratePlanCoversStay(plan, arrival, departure));
  const chargePolicy = getPolicy(propertyId);
  const pricingPreview = (() => {
    const allocations = roomGuests.map((allocation) => {
      const roomType = property.rooms.find((room) => room.id === allocation.roomId);
      const ratePlan = publishedPlansForRoom(allocation.roomId).find((plan) => plan.id === allocation.ratePlanId);
      return roomType && ratePlan ? {
        roomTypeId: allocation.roomId,
        adults: allocation.adults,
        children: allocation.children,
        childAges: allocation.childAges,
        baseOccupancy: roomType.baseOccupancy,
        maxOccupancy: roomType.cap,
        ratePlan,
      } : null;
    });
    if (allocations.some((allocation) => allocation === null)) return null;
    return calculateStayQuote({
      propertyId,
      propertyCurrency: property?.currency ?? "",
      chargePolicyCurrency: chargePolicy?.currency ?? null,
      arrival,
      departure,
      rooms: allocations.filter((allocation): allocation is NonNullable<typeof allocation> => allocation !== null),
      taxes: chargePolicy?.taxes ?? null,
      fees: chargePolicy?.fees ?? null,
    });
  })();
  const publicRoomRateQuote = roomGuests.length === 1 ? (() => {
    const allocation = roomGuests[0]!;
    const roomType = property.rooms.find((room) => room.id === allocation.roomId);
    const plan = publishedPlansForRoom(allocation.roomId).find((item) => item.id === allocation.ratePlanId);
    return roomType && plan ? calculateRatePlanQuote(plan, {
      arrival, departure, adults: allocation.adults, children: allocation.children, baseOccupancy: roomType.baseOccupancy,
    }) : null;
  })() : null;
  const labels = ar ? ["البحث", "الاختيار", "الإضافات", "المراجعة"] : ["Search", "Choose", "Extras", "Review"];
  const toggleExtra = (id: string) => setChosenExtras((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  const validate = () => {
    if (step === 1 && mode === "stay" && (nights < 1 || adults < 1 || roomCount < 1 || roomGuests.some((room) => room.adults < 1 || room.children !== room.childAges.length || room.adults + room.children > (property.rooms.find((candidate) => candidate.id === room.roomId)?.cap ?? 6)))) { setNotice(ar ? "راجع التواريخ وعدد الغرف والنزلاء." : "Check dates, rooms and guests."); return false; }
    if (step === 2 && mode === "stay" && roomGuests.some((allocation) => allocation.adults + allocation.children > (property.rooms.find((r) => r.id === allocation.roomId)?.cap ?? 6))) { setNotice(ar ? "عدد النزلاء في إحدى الغرف يتجاوز السعة المحددة لفئتها." : "Guest count exceeds the selected room capacity."); return false; }
    if (step === 2 && mode === "stay" && !filtered.some((p) => p.id === propertyId)) { setNotice(ar ? "اختر فندقًا من النتائج." : "Choose a property from the results."); return false; }
    if (step === 2 && mode === "service" && !provider) { setNotice(ar ? "لا يوجد مزود لهذه الخدمة في الوجهة المختارة. غيّر الوجهة أو نوع الخدمة." : "No provider matches this service and destination. Change the destination or service."); return false; }
    if (step === 4 && (!guestName.trim() || !email.trim() || !phone.trim())) { setNotice(ar ? "أكمل بيانات التواصل المطلوبة." : "Complete the required contact details."); return false; }
    setNotice(""); return true;
  };
  const next = () => {
    if (!validate()) return;
    if (step === 2 && mode === "service") { setStep(4); return; }
    if (step < 4) { setStep(step + 1); return; }
    const requestId = addRequest(mode === "stay" ? {
      kind: "stay", guestName: guestName.trim(), email: email.trim(), phone: phone.trim(), destination,
      propertyId: property.id, propertyName: property.name[locale], arrival, departure,
      rooms: roomGuests.map((allocation) => ({ roomTypeId: allocation.roomId, roomName: property.rooms.find((r) => r.id === allocation.roomId)?.[locale === "ar" ? "ar" : "en"] ?? allocation.roomId, adults: allocation.adults, children: allocation.children, childAges: allocation.childAges })),
      roomRatePlans: roomGuests.flatMap((allocation) => { const plan = publishedPlansForRoom(allocation.roomId).find((item) => item.id === allocation.ratePlanId); return plan ? [{ roomTypeId: allocation.roomId, ratePlanId: plan.id, mealPlanId: plan.mealPlanId ?? "", refundable: plan.refundable, cancellationDeadlineHours: plan.cancellationDeadlineHours, depositPiasters: plan.depositPiasters }] : []; }),
      ...(pricingPreview?.complete && roomGuests.length === 1 && pricingPreview.roomSubtotalsPiasters[0] !== null
        && publicRoomRateQuote !== null && publicRoomRateQuote.subtotalPiasters !== null
        && publicRoomRateQuote.subtotalPiasters === pricingPreview.roomSubtotalsPiasters[0] ? { quoteSnapshot: {
        version: 1 as const, currency: pricingPreview.currency, arrival, departure,
        ratePlanId: roomGuests[0]!.ratePlanId!, nightlyRatesPiasters: [...publicRoomRateQuote.nightlyRatesPiasters],
        roomSubtotalPiasters: pricingPreview.roomSubtotalsPiasters[0]!,
        taxesPiasters: pricingPreview.taxesPiasters!, feesPiasters: pricingPreview.feesPiasters!,
        totalPiasters: pricingPreview.totalPiasters!, capturedAt: new Date().toISOString(),
      } } : {}),
      extraIds: [...chosenExtras],
      extras: chosenExtras.map((id) => { const extra = extras.find((item) => item.id === id); return extra ? extra[locale] : id; }),
      paymentPreference: payment, specialRequests: requests.trim(),
    } : {
      kind: "service", guestName: guestName.trim(), email: email.trim(), phone: phone.trim(), destination,
      serviceName: service[locale], ...(provider ? { providerName: provider.name[locale] } : {}), serviceDate, serviceTime, participants,
      paymentPreference: payment, specialRequests: requests.trim(),
    });
    setNotice(ar ? "تم إرسال طلب تجريبي إلى قائمة الحجوزات الداخلية. رقم الطلب: " + requestId + " — لا يوجد حجز مؤكد أو تحصيل." : "Demo request sent to the internal reservations queue. Reference: " + requestId + " — no reservation or payment was confirmed.");
  };
  const back = () => { setNotice(""); setStep(step === 4 && mode === "service" ? 2 : Math.max(1, step - 1)); };

  if (scope.has("companyId") || scope.has("propertyId")) return <main className="mx-auto max-w-3xl p-5"><CustomerOfferInbox ar={ar} /><Link to="/access">{ar ? "رجوع" : "Back"}</Link></main>;
  return <div className="mx-auto max-w-6xl space-y-6 pb-8">
    <Link to="/access" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{ar ? "بوابة الحسابات" : "Account access"}</Link>
    <CustomerOfferInbox ar={ar} />
    <header className="overflow-hidden rounded-2xl border bg-card">
      <div className="grid gap-5 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div><p className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="size-4" />{ar ? "اكتشف واحجز" : "Discover & book"}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{ar ? "إقامتك وتجربتك… في مكان واحد" : "Your stay and experiences, in one place"}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{ar ? "ابحث عن فندق أو منتجع أو شقة فندقية، أو احجز خدمة منفصلة مثل السبا والمطاعم والانتقالات والأنشطة." : "Find a hotel, resort or serviced apartment—or book standalone spa, dining, transfers and activities."}</p></div>
        <div className="rounded-xl border bg-muted/40 p-3 text-xs leading-6 text-muted-foreground"><ShieldCheck className="mb-1 size-4 text-primary" />{ar ? "بيانات توضيحية فقط؛ لا يوجد توافر أو أسعار حقيقية متصلة." : "Illustrative demo data only; live availability and approved rates are not connected."}</div>
      </div>
      <div className="grid grid-cols-4 gap-2 border-t bg-muted/20 px-5 py-4 sm:px-8">{labels.map((label, i) => <div key={label} className={"rounded-lg border px-1 py-2.5 text-center text-[11px] sm:text-xs " + (step === i + 1 ? "border-primary bg-primary/10 font-semibold text-primary" : step > i + 1 ? "border-primary/30 text-foreground" : "text-muted-foreground")}><span className="me-1">{step > i + 1 ? "✓" : (i + 1) + "."}</span>{label}</div>)}</div>
    </header>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <main className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7">
        {step === 1 && <div className="space-y-5">
          <div><h2 className="text-xl font-semibold">{ar ? "ماذا تريد أن تحجز؟" : "What would you like to book?"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "إقامة كاملة أو خدمة مستقلة." : "A complete stay or a standalone service."}</p></div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setMode("stay")} className={"rounded-xl border p-4 text-start " + (mode === "stay" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/40")}><BedDouble className="mb-3 size-6 text-primary" /><strong className="block text-sm">{ar ? "حجز إقامة" : "Book a stay"}</strong><span className="mt-1 block text-xs text-muted-foreground">{ar ? "فندق، منتجع، شقة فندقية أو دار ضيافة" : "Hotel, resort, serviced apartment or guesthouse"}</span></button>
            <button type="button" onClick={() => setMode("service")} className={"rounded-xl border p-4 text-start " + (mode === "service" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/40")}><Sparkles className="mb-3 size-6 text-primary" /><strong className="block text-sm">{ar ? "حجز خدمة فقط" : "Book a service only"}</strong><span className="mt-1 block text-xs text-muted-foreground">{ar ? "سبا، مطعم، انتقالات، أنشطة أو قاعات" : "Spa, dining, transfers, activities or venues"}</span></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "المدينة أو المنطقة" : "City or destination"} value={destination} onChange={setDestination} placeholder={ar ? "مثال: القاهرة، الإسكندرية..." : "e.g. Cairo, Alexandria..."} />
            {mode === "stay" ? <label className="space-y-1.5 text-sm"><span>{ar ? "نوع مكان الإقامة" : "Accommodation type"}</span><select value={kind} onChange={(e) => setKind(e.target.value as Kind | "all")} className="h-11 w-full rounded-lg border bg-background px-3"><option value="all">{ar ? "كل الأنواع" : "All types"}</option>{(Object.keys(kinds) as Kind[]).map((k) => <option key={k} value={k}>{kinds[k][locale]}</option>)}</select></label> : <Field label={ar ? "تاريخ الخدمة" : "Service date"} type="date" value={serviceDate} onChange={setServiceDate} />}
          </div>
          {mode === "stay" ? <>
            <div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "تاريخ الوصول" : "Check-in"} type="date" value={arrival} onChange={setArrival} /><Field label={ar ? "تاريخ المغادرة" : "Check-out"} type="date" value={departure} onChange={setDeparture} min={arrival} /></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Counter label={ar ? "الغرف" : "Rooms"} value={roomCount} min={1} max={8} onChange={(value) => { setRoomCount(value); setRoomGuests((old) => Array.from({ length: value }, (_, index) => old[index] ?? { roomId: property.rooms[0]!.id, adults: 1, children: 0, childAges: [] })); }} /><div className="col-span-1 flex items-end sm:col-span-2"><p className="w-full rounded-lg bg-muted/50 px-3 py-3 text-center text-xs text-muted-foreground">{adults} {ar ? "بالغون موزعون" : "adults assigned"} · {children} {ar ? "أطفال موزعون" : "children assigned"}</p></div><div className="flex items-end"><p className="w-full rounded-lg bg-muted/50 px-3 py-3 text-center text-xs text-muted-foreground">{nights} {ar ? "ليالٍ" : "nights"}</p></div></div>
          </> : <div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "الوقت المفضل" : "Preferred time"} type="time" value={serviceTime} onChange={setServiceTime} /><Counter label={ar ? "عدد المشاركين" : "Participants"} value={participants} min={1} max={30} onChange={setParticipants} /></div>}
        </div>}
        {step === 2 && mode === "stay" && <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-semibold">{ar ? "اختر مكان الإقامة" : "Choose your property"}</h2><p className="mt-1 text-sm text-muted-foreground">{filtered.length} {ar ? "نتائج توضيحية" : "illustrative results"}</p></div><span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-4" />{destination || (ar ? "كل الوجهات" : "All destinations")}</span></div>
          <div className="flex flex-wrap gap-2">{(["all", "hotel", "resort", "apartment", "boutique"] as const).map((k) => <button key={k} type="button" onClick={() => setKind(k)} className={"rounded-full border px-3 py-1.5 text-xs " + (kind === k ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground")}>{k === "all" ? (ar ? "الكل" : "All") : kinds[k][locale]}</button>)}</div>
          {filtered.length === 0 && <div className="rounded-xl border border-dashed p-8 text-center"><Search className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 font-medium">{ar ? "لا توجد نتائج في البيانات التجريبية" : "No matches in demo data"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "جرّب مدينة أو نوع إقامة آخر." : "Try another destination or property type."}</p></div>}
          <div className="grid gap-3">{filtered.map((p) => <button key={p.id} type="button" onClick={() => { setPropertyId(p.id); setRoomGuests((old) => old.map((allocation) => ({ ...allocation, roomId: p.rooms[0]!.id }))); }} className={"rounded-xl border p-4 text-start " + (propertyId === p.id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/30")}><div className="flex items-start justify-between gap-3"><div><span className="text-[11px] font-medium text-primary">{kinds[p.kind][locale]}</span><h3 className="mt-1 font-semibold">{p.name[locale]}</h3><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{p.city[locale]}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{p.desc[locale]}</p></div><span className={"grid size-6 place-items-center rounded-full border " + (propertyId === p.id ? "border-primary bg-primary text-primary-foreground" : "text-transparent")}><Check className="size-4" /></span></div><div className="mt-3 flex flex-wrap gap-1.5">{p.amenities.map((a) => <span key={a} className="rounded-md bg-muted px-2 py-1 text-[10px] text-muted-foreground">{a}</span>)}</div></button>)}</div>
          {filtered.some((p) => p.id === propertyId) && <div className="space-y-4 rounded-xl border p-4"><div><h3 className="font-semibold">{ar ? "توزيع الغرف والنزلاء" : "Room & guest allocation"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "حدد فئة الإقامة وعدد البالغين والأطفال وأعمار الأطفال لكل غرفة على حدة." : "Choose the room category, adults, children and each child's age for every room."}</p></div>{roomGuests.map((allocation, index) => <div key={index} className="space-y-3 rounded-lg border bg-muted/10 p-3"><div className="flex items-center justify-between"><strong className="text-sm">{ar ? "الغرفة" : "Room"} {index + 1}</strong><span className="text-xs text-muted-foreground">{property.rooms.find((r) => r.id === allocation.roomId)?.size}</span></div><label className="block space-y-1"><span className="text-xs font-medium">{ar ? "فئة الغرفة" : "Room category"}</span><select value={allocation.roomId} onChange={(event) => setRoomGuests((old) => old.map((item, i) => { if (i !== index) return item; const { ratePlanId: _ratePlanId, ...rest } = item; return { ...rest, roomId: event.target.value }; }))} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{property.rooms.map((r) => <option key={r.id} value={r.id}>{ar ? r.ar : r.en} · {ar ? "حتى" : "up to"} {r.cap}</option>)}</select></label><div className="grid grid-cols-2 gap-3"><Counter label={ar ? "البالغون" : "Adults"} value={allocation.adults} min={1} max={property.rooms.find((r) => r.id === allocation.roomId)?.cap ?? 6} onChange={(value) => setRoomGuests((old) => old.map((item, i) => i === index ? { ...item, adults: value } : item))} /><Counter label={ar ? "الأطفال" : "Children"} value={allocation.children} min={0} max={5} onChange={(value) => setRoomGuests((old) => old.map((item, i) => i === index ? { ...item, children: value, childAges: Array.from({ length: value }, (_, childIndex) => item.childAges[childIndex] ?? 5) } : item))} /></div>{allocation.children > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{allocation.childAges.map((age, childIndex) => <label key={childIndex} className="space-y-1"><span className="text-xs">{ar ? "عمر الطفل" : "Child age"} {childIndex + 1}</span><select value={age} onChange={(event) => setRoomGuests((old) => old.map((item, i) => i === index ? { ...item, childAges: item.childAges.map((v, j) => j === childIndex ? Number(event.target.value) : v) } : item))} className="h-9 w-full rounded-lg border bg-background px-2 text-sm">{Array.from({ length: 18 }, (_, value) => <option key={value} value={value}>{value} {ar ? "سنة" : "years"}</option>)}</select></label>)}</div>}</div>)}</div>}
          <div className="space-y-3 rounded-xl border p-4"><div><h3 className="font-semibold">{ar ? "خطة السعر لكل غرفة" : "Rate plan per room"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "تظهر فقط الخطط المنشورة المرتبطة بفئة الغرفة وتواريخ الإقامة." : "Only published plans matching each room type and stay dates are listed."}</p></div>{roomGuests.map((allocation, index) => { const plans = publishedPlansForRoom(allocation.roomId); return <div key={index} className="rounded-lg border p-3"><p className="text-sm font-medium">{ar ? "الغرفة" : "Room"} {index + 1}</p><label className="mt-2 block space-y-1"><span className="text-xs text-muted-foreground">{ar ? "الخطة المنشورة" : "Published plan"}</span><select value={allocation.ratePlanId ?? ""} onChange={(event) => setRoomGuests((old) => old.map((item, i) => { if (i !== index) return item; if (event.target.value) return { ...item, ratePlanId: event.target.value }; const { ratePlanId: _ratePlanId, ...rest } = item; return rest; }))} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="">{ar ? "لا توجد خطة مختارة" : "No plan selected"}</option>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.mealPlanId ?? (ar ? "الوجبات غير محددة" : "Meal basis not configured")}</option>)}</select></label>{plans.length === 0 && <p className="mt-2 text-xs text-muted-foreground">{ar ? "لا توجد خطة منشورة تغطي هذه الفئة والتواريخ. يمكنك إرسال استفسار فقط، وليس طلب عرض سعر." : "No published plan covers this room type and dates. You can send an inquiry, not request a priced quote."}</p>}</div>; })}</div>
          <div className="space-y-3 rounded-xl border p-4"><div><h3 className="font-semibold">{ar ? "سياسة الإلغاء والدفع المسبق" : "Cancellation & deposit policy"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "اختر نوع الشروط المفضلة؛ المهلة والمبالغ لا تُعتمد إلا من العرض الفعلي." : "Choose the preferred terms; deadlines and amounts are only authoritative when supplied by the live offer."}</p></div><p className="rounded-lg bg-muted/40 p-3 text-xs leading-6 text-muted-foreground">{ar ? "شروط الإلغاء والعربون تأتي من الخطة المنشورة المختارة لكل غرفة. لا نعرض سياسة عامة غير مرتبطة بعرض فعلي." : "Cancellation and deposit terms come from each room’s selected published plan; no generic policy is presented as an actual offer."}</p></div>
          <div className="rounded-lg border bg-muted/30 p-3 text-xs leading-6 text-muted-foreground">{pricingPreview?.complete ? <><p>{ar ? "عرض السعر التجريبي المكتمل" : "Complete preview quote"}</p><p className="mt-1 text-lg font-semibold text-foreground">{new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP" }).format((pricingPreview.totalPiasters ?? 0) / 100)}</p><p>{ar ? "الإقامة: " : "Accommodation: "}{new Intl.NumberFormat(ar ? "ar-EG" : "en-EG").format((pricingPreview.subtotalPiasters ?? 0) / 100)} · {ar ? "الضرائب: " : "Taxes: "}{new Intl.NumberFormat(ar ? "ar-EG" : "en-EG").format((pricingPreview.taxesPiasters ?? 0) / 100)} · {ar ? "الرسوم: " : "Fees: "}{new Intl.NumberFormat(ar ? "ar-EG" : "en-EG").format((pricingPreview.feesPiasters ?? 0) / 100)}</p><p>{ar ? "معاينة سعر فقط؛ لا يوجد حجز أو تحصيل مؤكد." : "Preview quote only; no reservation or payment is confirmed."}</p></> : pricingPreview ? (ar ? "تم فحص الخطط المختارة، لكن لا يمكن إصدار إجمالي نهائي حتى تُستكمل سياسة الضرائب والرسوم وباقي شروط الخطة. لن نعرض مبلغًا جزئيًا كعرض سعر." : "Selected plans were checked, but a final total is unavailable until tax/fee policies and all plan terms are configured. No partial amount is presented as a quote.") : (ar ? "اختر خطة منشورة لكل غرفة حتى يبدأ فحص التسعير. إذا لم توجد خطة، يمكنك إرسال استفسار فقط." : "Select a published plan for each room to validate pricing. If no plan exists, you can send an inquiry only.")}</div>
        </div>}
        {step === 2 && mode === "service" && <div className="space-y-4"><div><h2 className="text-xl font-semibold">{ar ? "اختر الخدمة" : "Choose a service"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "يمكن حجز الخدمة بشكل مستقل أو ربطها بإقامة." : "Book a service standalone or attach it to a stay."}</p></div><div className="grid gap-3 sm:grid-cols-2">{services.map((s) => { const Icon = s.icon; return <button key={s.id} type="button" onClick={() => setServiceId(s.id)} className={"rounded-xl border p-4 text-start " + (serviceId === s.id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/30")}><div className="flex items-center justify-between"><span className="rounded-lg bg-primary/10 p-2 text-primary"><Icon className="size-5" /></span>{serviceId === s.id && <Check className="size-4 text-primary" />}</div><h3 className="mt-3 text-sm font-semibold">{ar ? s.ar : s.en}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? s.descAr : s.descEn}</p></button>; })}</div><div className="space-y-3 rounded-xl border p-4"><h3 className="font-semibold">{ar ? "اختر الفندق أو مزود الخدمة" : "Choose a hotel or service provider"}</h3>{availableProviders.length === 0 ? <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">{ar ? "لا توجد نتائج لهذه الخدمة في الوجهة المحددة." : "No providers found for this service in the selected destination."}</p> : availableProviders.map((p) => <button key={p.id} type="button" onClick={() => setProviderId(p.id)} className={"flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-start " + (providerId === p.id ? "border-primary bg-primary/5" : "hover:bg-muted/30")}><span><strong className="block text-sm">{p.name[locale]}</strong><span className="mt-1 block text-xs text-muted-foreground">{p.city[locale]} · {p.type[locale]}</span></span>{providerId === p.id && <Check className="size-4 text-primary" />}</button>)}</div><p className="rounded-lg bg-muted/50 p-3 text-xs leading-6 text-muted-foreground">{ar ? "الموعد والسعة والتسعير ستتم مراجعتها من جدول مزود الخدمة قبل التأكيد." : "Time slots, capacity and pricing must be checked against the selected provider schedule before confirmation."}</p></div>}
        {step === 3 && mode === "stay" && <div className="space-y-4"><div><h2 className="text-xl font-semibold">{ar ? "أضف خدمات إلى إقامتك" : "Personalize your stay"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "اختياري — يمكنك إضافة أكثر من خدمة في نفس الحجز." : "Optional—you can add multiple extras to one reservation."}</p></div><div className="grid gap-3 sm:grid-cols-2">{extras.map((x) => { const Icon = x.icon; const active = chosenExtras.includes(x.id); return <button key={x.id} type="button" onClick={() => toggleExtra(x.id)} className={"flex items-start gap-3 rounded-xl border p-4 text-start " + (active ? "border-primary bg-primary/5" : "hover:bg-muted/30")}><span className="rounded-lg bg-muted p-2"><Icon className="size-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm">{ar ? x.ar : x.en}</strong><span className="mt-1 block text-xs leading-5 text-muted-foreground">{ar ? x.subAr : x.subEn}</span></span><span className={"grid size-5 shrink-0 place-items-center rounded border " + (active ? "border-primary bg-primary text-primary-foreground" : "")}>{active && <Check className="size-3.5" />}</span></button>; })}</div><p className="rounded-lg bg-muted/50 p-3 text-xs leading-6 text-muted-foreground">{ar ? "لكل خدمة قواعد تسعير وسعة وموعد وسياسة إلغاء مستقلة، وسيظهر الإجمالي بعد اعتماد هذه البيانات." : "Each extra has its own pricing, capacity, schedule and cancellation rules. The total appears after these are configured."}</p></div>}
        {step === 4 && <div className="space-y-5"><div><h2 className="text-xl font-semibold">{ar ? "بيانات التواصل ومراجعة الطلب" : "Contact details & review"}</h2><p className="mt-1 text-sm text-muted-foreground">{ar ? "أدخل بيانات الشخص المسؤول عن الطلب." : "Enter the details of the person responsible for this request."}</p></div><div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "الاسم الكامل" : "Full name"} value={guestName} onChange={setGuestName} required /><Field label={ar ? "البريد الإلكتروني" : "Email"} type="email" value={email} onChange={setEmail} required /><Field label={ar ? "رقم الهاتف" : "Phone"} type="tel" value={phone} onChange={setPhone} required /><label className="space-y-1.5 text-sm"><span>{ar ? "تفضيل الدفع" : "Payment preference"}</span><select value={payment} onChange={(e) => setPayment(e.target.value)} className="h-11 w-full rounded-lg border bg-background px-3"><option value="property">{ar ? "الدفع في الفندق / عند تقديم الخدمة" : "Pay at property / service location"}</option><option value="link">{ar ? "طلب رابط دفع لاحقًا" : "Request a payment link later"}</option><option value="corporate">{ar ? "جهة أو شركة ستتولى الدفع" : "A company / third party will pay"}</option></select></label></div><label className="block space-y-1.5 text-sm"><span>{ar ? "طلبات أو ملاحظات خاصة (اختياري)" : "Special requests (optional)"}</span><textarea value={requests} onChange={(e) => setRequests(e.target.value)} rows={3} className="w-full rounded-lg border bg-background p-3" placeholder={ar ? "وقت الوصول، احتياجات خاصة، تفاصيل إضافية..." : "Arrival time, accessibility needs, additional details..."} /></label><div className="rounded-xl border p-4"><h3 className="font-semibold">{ar ? "مراجعة مختصرة" : "Review summary"}</h3>{mode === "stay" ? <><p className="mt-2 text-sm">{property.name[locale]}</p><p className="mt-1 text-xs text-muted-foreground">{arrival} – {departure} · {nights} {ar ? "ليالٍ" : "nights"} · {roomCount} {ar ? "غرف" : "rooms"}</p><div className="mt-2 space-y-1">{roomGuests.map((allocation, index) => { const selectedRoom = property.rooms.find((r) => r.id === allocation.roomId) ?? property.rooms[0]!; return <p key={index} className="text-xs text-muted-foreground">{ar ? "الغرفة" : "Room"} {index + 1}: {ar ? selectedRoom.ar : selectedRoom.en} · {allocation.adults} {ar ? "بالغين" : "adults"} · {allocation.children} {ar ? "أطفال" : "children"}{allocation.childAges.length ? " (" + allocation.childAges.join("، ") + ")" : ""}</p>; })}</div><div className="mt-2 space-y-1 text-xs text-muted-foreground">{roomGuests.map((allocation, index) => { const plan = publishedPlansForRoom(allocation.roomId).find((item) => item.id === allocation.ratePlanId); return <p key={index}>{ar ? "الغرفة" : "Room"} {index + 1}: {plan ? plan.name + " · " + (plan.refundable === null ? (ar ? "الإلغاء غير محدد" : "Cancellation unset") : plan.refundable ? (ar ? "قابل للاسترداد" : "Refundable") : (ar ? "غير قابل للاسترداد" : "Non-refundable")) : (ar ? "استفسار دون خطة سعر منشورة" : "Inquiry — no published plan")}</p>; })}</div><p className="mt-2 text-xs text-muted-foreground">{ar ? "الخدمات الإضافية: " : "Extras: "}{chosenExtras.length ? chosenExtras.map((id) => { const x = extras.find((e) => e.id === id); return x ? (ar ? x.ar : x.en) : id; }).join("، ") : (ar ? "لا يوجد" : "None")}</p></> : <><p className="mt-2 text-sm">{ar ? service.ar : service.en}</p><p className="mt-1 text-xs text-muted-foreground">{provider ? provider.name[locale] + " · " + provider.city[locale] : (ar ? "لم يتم اختيار مزود" : "No provider selected")}</p><p className="mt-1 text-xs text-muted-foreground">{serviceDate} · {serviceTime} · {participants} {ar ? "مشاركين" : "participants"}</p></>}<p className="mt-3 text-xs leading-6 text-muted-foreground">{ar ? "السعر النهائي والضرائب والرسوم وسياسة الإلغاء ستظهر بعد اعتماد إعدادات العقار أو الخدمة. هذا الطلب لا يثبت حجزًا." : "Final price, taxes, fees and cancellation terms appear after property/service setup is approved. This request does not secure a booking."}</p></div></div>}
        {notice && <p role="status" className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm leading-6">{notice}</p>}
        <div className="mt-7 flex items-center justify-between border-t pt-5"><button type="button" onClick={back} disabled={step === 1} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm disabled:opacity-40"><ArrowLeft className="size-4" />{ar ? "رجوع" : "Back"}</button><button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">{step === 4 ? (ar ? "إرسال طلب تجريبي" : "Submit demo request") : (ar ? "متابعة" : "Continue")}<ArrowRight className="size-4" /></button></div>
      </main>
      <aside className="h-fit space-y-4 rounded-2xl border bg-card p-5 lg:sticky lg:top-5"><div><h2 className="font-semibold">{ar ? "ملخص اختيارك" : "Your selection"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "يتحدث مع كل خطوة" : "Updates as you go"}</p></div><div className="space-y-3 text-sm"><div className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 text-muted-foreground" /><span>{mode === "stay" ? arrival + " – " + departure : serviceDate}</span></div>{mode === "stay" ? <><div className="flex items-start gap-2"><Users className="mt-0.5 size-4 text-muted-foreground" /><span>{roomCount} {ar ? "غرف" : "rooms"} · {adults} {ar ? "بالغون" : "adults"} · {children} {ar ? "أطفال" : "children"}</span></div><div className="flex items-start gap-2"><BedDouble className="mt-0.5 size-4 text-muted-foreground" /><span>{property.name[locale]}<small className="block text-xs text-muted-foreground">{roomCount} {ar ? "غرف" : "rooms"} · {roomGuests.filter((allocation) => publishedPlansForRoom(allocation.roomId).some((plan) => plan.id === allocation.ratePlanId)).length} {ar ? "خطط منشورة مختارة" : "published plans selected"}</small></span></div><div className="flex items-start gap-2"><Sparkles className="mt-0.5 size-4 text-muted-foreground" /><span>{chosenExtras.length} {ar ? "خدمات إضافية" : "extras selected"}</span></div></> : <><div className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 text-muted-foreground" /><span>{serviceTime} · {participants} {ar ? "مشاركين" : "participants"}</span></div><div className="flex items-start gap-2"><Sparkles className="mt-0.5 size-4 text-muted-foreground" /><span>{ar ? service.ar : service.en}<small className="block text-xs text-muted-foreground">{provider ? provider.name[locale] : (ar ? "اختر مزود الخدمة" : "Choose a provider")}</small></span></div></>}</div><div className="rounded-lg bg-muted/60 p-3"><p className="text-xs font-medium">{ar ? "السعر والإتاحة" : "Price & availability"}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "بانتظار ربط الأسعار والمخزون والجداول؛ لن نعرض أرقامًا غير معتمدة." : "Awaiting approved rates, inventory and service schedules; unapproved amounts are not displayed."}</p></div><div className="border-t pt-3 text-xs leading-6 text-muted-foreground"><ShieldCheck className="mb-1 size-4 text-primary" />{ar ? "يمكنك البدء كضيف دون حساب. ربط الحجز بحساب لاحقًا يتطلب تحققًا منفصلًا." : "Start as a guest. Linking a reservation to an account later requires separate verification."}</div><Link to="/access" className="block text-xs text-primary hover:underline">{ar ? "لديك حساب؟ تسجيل الدخول" : "Have an account? Sign in"}</Link></aside>
    </div>
    <p className="text-center text-xs text-muted-foreground">{ar ? "كل أسماء الفنادق والبيانات أمثلة توضيحية وليست منشآت أو عروضًا فعلية." : "All property names and records are illustrative demo content, not real properties or offers."}</p>
  </div>;
}

function Field({ label, value, onChange, placeholder, type = "text", min, required }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; min?: string; required?: boolean }) {
  return <label className="block space-y-1.5 text-sm"><span>{label}</span><input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} min={min} required={required} className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" /></label>;
}
function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return <div className="space-y-1.5"><span className="block text-sm">{label}</span><div className="flex h-11 items-center justify-between rounded-lg border px-2"><button type="button" aria-label={label + " minus"} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className="grid size-7 place-items-center rounded-md hover:bg-muted disabled:opacity-30"><Minus className="size-3.5" /></button><span className="text-sm font-semibold tabular-nums">{value}</span><button type="button" aria-label={label + " plus"} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="grid size-7 place-items-center rounded-md hover:bg-muted disabled:opacity-30"><Plus className="size-3.5" /></button></div></div>;
}


// Kept as a compatibility entry for the separately routed guest sign-in page.
// The public booking experience remains the approved booking page above.
export function GuestEntry({ companyId, propertyId }: { companyId?: string; propertyId?: string }) {
  const { locale } = usePreferences();
  if (companyId && propertyId) {
    return <CustomerOfferInbox key={companyId + propertyId} ar={locale === "ar"} />;
  }
  return <BookingPage />;
}
