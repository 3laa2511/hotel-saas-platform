import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarDays, CheckCircle2, Clock3, DoorOpen, Hotel, Plus, ShieldCheck, UserRound, Wallet } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { moduleHead } from "@/config/head";
import { countNights, getPropertyLocalDate, isBookingArrivalAllowed, ratePlanCoversStay } from "@/services/reservation-booking";
import { formatMajorUnits, formatMinorUnits, getCurrencyMetadata } from "@/services/money";
import { createStayEventId, applyRoomReleaseReadinessToStayRoomStates, canReserveStayRooms, canCheckOutStayRooms, isCheckInDateAllowed, isNoShowDateAllowed, isStayDateAmendmentNoop, canTransitionReservation, findAvailableStayRooms, hasRoomConflict, mapPhysicalUnitsToStayRoomStates, validatePublicStayRequestAllocation, type BookingSource, type PayerKind, type ReservationStatus, type StayReservation, type StayRoomState } from "@/services/stay-operations";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { hasOperationalPreview } from "@/services/properties";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { useBookingRequestPreview, type PublicBookingRequest } from "@/providers/booking-request-preview-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useGuestDirectoryPreview } from "@/providers/guest-directory-preview-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { appendFolioReservationEvent, buildCheckoutRoomNightCharges, findReservationFolio, replaceFolioRecord, createEmptyFolioForReservation, createFolioEventId, getFolioPaymentState, getFolioTotals, synchronizeFolioWithReservation } from "@/services/folios";
import { useRatePlanPreview } from "@/providers/rate-plan-preview-provider";
import { usePropertyChargePolicies } from "@/providers/property-charge-policy-provider";
import { buildPublicBookingConversion } from "@/fixtures/booking-request-conversion";
import { canManageStayReservations, canOperateFrontDesk } from "@/config/access";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { planLocalRoomMove, reviewLocalStayExtension, approveLocalStayExtension, canApproveStayExtensionPreview, type StayExtensionReview, type StayChangeFailure } from "@/services/stay-change-preview";
import { validateIndividualStay, validateStayCheckIn, type IndividualStayFailure } from "@/services/individual-stay-preview";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";
import { listPropertyStayRequests } from "@/fixtures/booking-request-workflow";
import { buildDepartureCleaningTasks } from "@/services/housekeeping";

export const Route = createFileRoute("/stay-operations")({
  head: () => moduleHead("reservations"),
  component: StayOperationsPage,
});

function StayOperationsPage() {
  const { locale } = usePreferences();
  const { canAccess, previewRole, propertyId, property } = useWorkspace();
  const ar = locale === "ar";
  const businessDate = getPropertyLocalDate(new Date(), property?.timeZone); 
  const { reservations, setReservations } = useStayOperationsPreview();
  const { ratePlans } = useRatePlanPreview();
  const { getPolicy } = usePropertyChargePolicies();
  const propertyChargePolicy = getPolicy(propertyId);
  const { profiles } = useGuestDirectoryPreview();
  const propertyGuestProfiles = profiles.filter((profile) => profile.propertyId === propertyId);
  const { verificationRound, housekeepingTasks, setHousekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const [seed] = useState(() => ({ roomStates: [] as StayRoomState[] }));
  const { folios: allFolios, setFolios } = useFolioPreview();
  const propertyFolios = useMemo(() => allFolios.filter((folio) => folio.propertyId === propertyId), [allFolios, propertyId]);
  const { getStructure, updateStructure } = usePropertyAccommodation();
  const { requests: publicRequests, updateRequestStatus } = useBookingRequestPreview();
  const propertyStayRequests = useMemo(() => listPropertyStayRequests(publicRequests, propertyId), [publicRequests, propertyId]);
  const [selectedPublicRequestId, setSelectedPublicRequestId] = useState<string | null>(null);
  const accommodation = getStructure(propertyId);
  const roomStates = useMemo(() => accommodation ? applyRoomReleaseReadinessToStayRoomStates({
    roomStates: mapPhysicalUnitsToStayRoomStates(accommodation.units), reservations, verificationRound, housekeepingTasks, maintenanceOrders,
  }) : seed.roomStates, [accommodation, seed.roomStates, reservations, verificationRound, housekeepingTasks, maintenanceOrders]);
  const [selectedId, setSelectedId] = useState("RSV-26001");
  const [filter, setFilter] = useState<"all" | ReservationStatus>("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestProfileId, setGuestProfileId] = useState("");
  const [phone, setPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [arrival, setArrival] = useState(() => getPropertyLocalDate(new Date(), property?.timeZone));
  const [departure, setDeparture] = useState(() => getPropertyLocalDate(new Date(), property?.timeZone, 1));
  const [roomTypeId, setRoomTypeId] = useState("RT-STD-K");
  const [selectedRatePlanId, setSelectedRatePlanId] = useState("");
  const [roomCount, setRoomCount] = useState("1");
  const [guestCount, setGuestCount] = useState("2");
  const [source, setSource] = useState<BookingSource>("direct");
  const [payerKind, setPayerKind] = useState<PayerKind>("guest");
  const [payerName, setPayerName] = useState("");
  const [availableSelection, setAvailableSelection] = useState<string[]>([]);
  const [identityReviewed, setIdentityReviewed] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [amendmentReason, setAmendmentReason] = useState("");
  const [moveReason, setMoveReason] = useState("");
  const [moveEffectiveNight, setMoveEffectiveNight] = useState(() => getPropertyLocalDate(new Date(), property?.timeZone));
  const [extensionReason, setExtensionReason] = useState("");
  const [amendedArrival, setAmendedArrival] = useState("");
  const [amendedDeparture, setAmendedDeparture] = useState("");
  const [extensionDeparture, setExtensionDeparture] = useState("");
  const [extensionReview, setExtensionReview] = useState<StayExtensionReview | null>(null);
  const { activeEmployeeId, staff } = useStaffWorkPreview();
  const extensionActor = staff.some((member) => member.propertyId === propertyId && member.employeeId === activeEmployeeId && member.accountStatus === "active" && member.employmentStatus === "active") ? activeEmployeeId : "";
  const [moveFrom, setMoveFrom] = useState("");
  const [moveTo, setMoveTo] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Never carry a reservation selection, search result or guest draft across property scope.
    setSelectedId("RSV-26001"); setFilter("all"); setSearch("");
    setShowCreate(false); setGuestProfileId(""); setGuestName(""); setPhone(""); setGuestEmail("");
    setArrival(getPropertyLocalDate(new Date(), property?.timeZone)); setDeparture(getPropertyLocalDate(new Date(), property?.timeZone, 1)); setRoomTypeId("RT-STD-K");
    setSelectedRatePlanId(""); setRoomCount("1"); setGuestCount("2");
    setSource("direct"); setPayerKind("guest"); setPayerName("");
    setAvailableSelection([]); setIdentityReviewed(false); setSelectedPublicRequestId(null);
    setCancelReason(""); setAmendmentReason(""); setMoveReason(""); setMoveEffectiveNight(getPropertyLocalDate(new Date(), property?.timeZone));
    setExtensionReason(""); setAmendedArrival(""); setAmendedDeparture(""); setExtensionDeparture("");
    setMoveFrom(""); setMoveTo(""); setNotice(""); setError("");
  }, [propertyId]);
  const canManage = canManageStayReservations(previewRole);
  const canOperateFrontDeskActions = canOperateFrontDesk(previewRole);
  const allowed = previewRole !== "guest" && (canAccess("reservations") || canAccess("frontDesk"));

  const selected = reservations.find((item) => item.id === selectedId);
  const selectedFolio = selected
    ? findReservationFolio(propertyFolios, { propertyId, reservationId: selected.id, ...(selected.folioId ? { folioId: selected.folioId } : {}) })
    : undefined;
  const selectedFolioTotals = selectedFolio ? getFolioTotals(selectedFolio) : null;
  const selectedFolioPaymentState = selectedFolio ? getFolioPaymentState(selectedFolio) : selected?.paymentState ?? "unpaid";
  const selectedFolioBalance = selectedFolio && selectedFolioTotals ? formatMinorUnits(selectedFolioTotals.balanceDuePiasters, selectedFolio.currency, locale) : formatMajorUnits(selected?.folioBalance ?? 0, property?.currency ?? "", locale);
  const roomTypes = accommodation?.categories ?? [];
  const buildings = accommodation?.buildings ?? [];
  const physicalUnits = accommodation?.units ?? [];
  const t = (value: { ar: string; en: string }) => value[locale];
  const buildingLabel = (id: string) => buildings.find((item) => item.id === id)?.name[locale] ?? id;
  const roomTypeLabel = (id: string) => roomTypes.find((item) => item.id === id)?.name[locale] ?? id;
  const statusLabel = (status: ReservationStatus) => ({
    inquiry: ar ? "استفسار" : "Inquiry", hold: ar ? "حجز مؤقت" : "Temporary hold",
    pendingConfirmation: ar ? "بانتظار التأكيد" : "Pending confirmation", confirmed: ar ? "مؤكد" : "Confirmed",
    checkedIn: ar ? "مقيم" : "Checked in", checkedOut: ar ? "غادر" : "Checked out",
    cancelled: ar ? "ملغي" : "Cancelled", noShow: ar ? "لم يحضر" : "No-show", expired: ar ? "منتهي" : "Expired",
  })[status];
  const sourceLabel = (value: BookingSource) => ({
    website: ar ? "الموقع الإلكتروني" : "Website", direct: ar ? "مباشر" : "Direct", phone: ar ? "هاتف" : "Phone",
    walkIn: ar ? "حجز فوري" : "Walk-in", corporate: ar ? "شركة" : "Corporate",
    travelAgent: ar ? "وكيل سفر" : "Travel agent",
  })[value];
  const filtered = useMemo(() => reservations.filter((item) =>
    (filter === "all" || item.status === filter) &&
    (!search.trim() || [item.id, item.guestName, item.phone, item.payerName].some((v) => v.toLowerCase().includes(search.toLowerCase())))
  ), [filter, reservations, search]);

  useEffect(() => {
    if (!filtered.some((item) => item.id === selectedId)) setSelectedId(filtered[0]?.id ?? "");
  }, [filtered, selectedId]);

  useEffect(() => {
    if (!allowed || !canManage || !hasOperationalPreview(propertyId)) return;
    const missing = reservations.filter((reservation) => !propertyFolios.some((folio) => folio.reservationId === reservation.id));
    if (!missing.length) return;
    setFolios((current) => {
      const existingIds = new Set(current.filter((folio) => folio.propertyId === propertyId).map((folio) => folio.reservationId));
      const additions = missing.filter((reservation) => !existingIds.has(reservation.id)).map((reservation) =>
        createEmptyFolioForReservation({ propertyId, currency: property?.currency ?? "", reservationId: reservation.id, guestName: reservation.guestName, arrival: reservation.arrival, departure: reservation.departure }),
      );
      return [...additions, ...current];
    });
  }, [allowed, canManage, propertyId, property?.currency, propertyFolios, reservations, setFolios]);
  const selectedRooms = selected?.roomIds.map((id) => roomStates.find((room) => room.id === id)).filter((room): room is StayRoomState => Boolean(room)) ?? [];
  const selectedRoomReady = Boolean(selected && canReserveStayRooms({
    roomIds: selected.roomIds, roomTypeId: selected.roomTypeId, guestCount: selected.guestCount, roomStates,
  }));
  const selectedCheckInDateAllowed = Boolean(selected && isCheckInDateAllowed({
    arrival: selected.arrival, departure: selected.departure, businessDate,
  }));
  const checkInConflict = Boolean(selected && hasRoomConflict({ roomIds: selected.roomIds, arrival: businessDate, departure: selected.departure, reservations, excludeReservationId: selected.id }));
  const checkInBlockReasons = selected?.status === "confirmed" ? [
    ...(checkInConflict ? [ar ? "توجد حجوزات متعارضة على الغرف المخصصة." : "The assigned rooms conflict with another reservation."] : []),
    ...(!canOperateFrontDeskActions ? [ar ? "لا تملك صلاحية تنفيذ إجراءات الاستقبال." : "You do not have permission to perform front-desk operations."] : []),
    ...(!selectedCheckInDateAllowed ? [ar ? "تاريخ الفندق الحالي خارج فترة الإقامة المحجوزة." : "The current property business date is outside the reserved stay."] : []),
    ...(!selected.identityReviewed ? [ar ? "يجب تأكيد مراجعة هوية النزيل وفق سياسة الفندق." : "Confirm that the guest identity was reviewed under hotel policy."] : []),
    ...(!selectedRoomReady ? [ar ? "تخصيص الغرف غير جاهز: تحقق من وجود كل غرفة مرة واحدة، ونوعها وسعتها، وشغورها ونظافتها وسلامة الصيانة." : "Room allocation is not ready: verify every unit exists exactly once, matches type and capacity, is vacant and clean, and has clear maintenance."] : []),
  ] : [];
  const newAvailable = findAvailableStayRooms({ roomTypeId, arrival, departure, count: Math.max(1, Number(roomCount) || 1), minCapacity: Math.max(1, Number(guestCount) || 1), reservations, roomStates });
  const selectedPublicRequest = propertyStayRequests.find((request) => request.id === selectedPublicRequestId);
  const selectedPublicRoom = selectedPublicRequest?.rooms?.length === 1 ? selectedPublicRequest.rooms[0] : undefined;
  const requestedPublicPlanId = selectedPublicRequest?.roomRatePlans?.length === 1 ? selectedPublicRequest.roomRatePlans[0]!.ratePlanId : undefined;
  const matchingRatePlans = useMemo(() => ratePlans.filter((plan) => plan.propertyId === propertyId && plan.roomTypeId === roomTypeId
    && plan.currency === (property?.currency ?? "") && plan.status === "published" && ratePlanCoversStay(plan, arrival, departure)),
  [ratePlans, propertyId, roomTypeId, property?.currency, arrival, departure]);
  const effectiveRatePlanId = selectedRatePlanId || requestedPublicPlanId;
  const selectedRatePlan = matchingRatePlans.find((plan) => plan.id === effectiveRatePlanId);
  const selectedRoomType = roomTypes.find((item) => item.id === roomTypeId);
  const quoteAdults = selectedPublicRoom?.adults ?? Number(guestCount);
  const quoteChildren = selectedPublicRoom?.children ?? 0;
  const rateSnapshotPreview = selectedRatePlan && selectedRoomType && Number(roomCount) === 1
    ? buildReservationRateSnapshot({ propertyId, propertyCurrency: property?.currency ?? "", roomTypeId, arrival, departure, adults: quoteAdults, children: quoteChildren, baseOccupancy: selectedRoomType.baseCapacity, ratePlan: selectedRatePlan })
    : null;
  const currencyMetadata = getCurrencyMetadata(property?.currency ?? "");
  const formatMinorMoney = (amountPiasters: number) => currencyMetadata && property?.currency
    ? new Intl.NumberFormat(ar ? "ar-EG" : "en", { style: "currency", currency: property.currency, minimumFractionDigits: currencyMetadata.minorUnitExponent, maximumFractionDigits: currencyMetadata.minorUnitExponent }).format(amountPiasters / (10 ** currencyMetadata.minorUnitExponent))
    : "—";
  useEffect(() => {
    if (!selectedRatePlanId && requestedPublicPlanId && matchingRatePlans.some((plan) => plan.id === requestedPublicPlanId)) {
      setSelectedRatePlanId(requestedPublicPlanId);
      return;
    }
    if (selectedRatePlanId && !matchingRatePlans.some((plan) => plan.id === selectedRatePlanId)) {
      setSelectedRatePlanId(matchingRatePlans.length === 1 ? matchingRatePlans[0]!.id : "");
    } else if (!selectedRatePlanId && matchingRatePlans.length === 1) {
      setSelectedRatePlanId(matchingRatePlans[0]!.id);
    }
  }, [matchingRatePlans, requestedPublicPlanId, selectedRatePlanId]);
  const moveAvailable = selected ? findAvailableStayRooms({ roomTypeId: selected.roomTypeId, arrival: moveEffectiveNight, departure: selected.departure, count: 12, minCapacity: selected.guestCount, reservations, roomStates, excludeReservationId: selected.id }).filter((room) => !selected.roomIds.includes(room.id)) : [];

  if (!allowed) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId)) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد حجوزات أو إقامات تجريبية لهذا العقار" : "No reservation or stay sample records for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "بيانات الحجوزات والغرف في المعاينة مرتبطة بالعقار التجريبي فقط." : "Reservation and room fixtures in this preview belong to the pilot property only."}</p></div>;

  const updateReservation = (id: string, patch: Partial<StayReservation>, action: string, reason?: string) => {
    const current = reservations.find((item) => item.id === id);
    const nextArrival = patch.arrival ?? current?.arrival;
    const nextDeparture = patch.departure ?? current?.departure;
    const stayDatesChanged = Boolean(current && (patch.arrival !== undefined || patch.departure !== undefined));
    const guestNameChanged = patch.guestName !== undefined && patch.guestName !== current?.guestName;
    setReservations((items) => items.map((item) => item.id === id ? { ...item, ...patch, events: [...item.events, { id: createStayEventId(item), at: new Date().toISOString(), action, ...(reason ? { reason } : {}) }] } : item));
    if (current && patch.status && patch.status !== current.status) {
      setFolios((items) => appendFolioReservationEvent(items, { propertyId, reservationId: id, ...(current?.folioId ? { folioId: current.folioId } : {}), status: patch.status!, ...(reason !== undefined ? { reason } : {}) }));
    }
    if ((stayDatesChanged || guestNameChanged) && nextArrival && nextDeparture && (patch.guestName ?? current?.guestName)) {
      setFolios((items) => synchronizeFolioWithReservation(items, {
        propertyId,
        reservationId: id,
        ...(current?.folioId ? { folioId: current.folioId } : {}),
        guestName: patch.guestName ?? current!.guestName,
        arrival: nextArrival,
        departure: nextDeparture,
      }));
    }
  };
  const validationMessages: Record<IndividualStayFailure, [string, string]> = {
    forbidden: ["ليست لديك صلاحية إدارة الحجز.", "Reservation management permission required."],
    missing_details: ["أكمل بيانات النزيل والتواصل والدافع.", "Complete guest, contact and payer details."],
    invalid_dates: ["راجع تاريخ تشغيل الفندق وفترة الإقامة.", "Review the property business date and stay dates."],
    invalid_occupancy: ["راجع عدد النزلاء وتخصيص غرفة واحدة لكل حجز فردي.", "Review guest count and allocate one room per individual booking."],
    unavailable: ["الغرفة غير جاهزة أو غير متاحة؛ أعد البحث.", "Room is no longer ready or available; search again."],
    conflict: ["توجد حجوزات متعارضة على الغرف المخصصة.", "The assigned rooms conflict with another reservation."],
    identity_required: ["راجع هوية النزيل أولًا.", "Review the guest identity first."],
    invalid_status: ["حالة الحجز لا تسمح بهذا الإجراء.", "Reservation status does not allow this action."],
  };
  const searchAvailable = () => {
    if (!canManage) return;
    setError("");
    setAvailableSelection([]);
    if (!guestName.trim() || !phone.trim() || !arrival || !departure || (payerKind !== "guest" && !payerName.trim())) { setError(ar ? "أكمل بيانات النزيل والتواصل والدافع والتواريخ." : "Complete guest, contact, payer and stay dates."); return; }
    if (!isBookingArrivalAllowed({ arrival, businessDate })) { setError(ar ? "تاريخ الوصول غير صالح أو سابق لتاريخ تشغيل الفندق الحالي." : "Arrival date is invalid or earlier than the current property business date."); return; }
    if (Number(roomCount) !== 1) { setError(ar ? "التسعير الحالي يحفظ عرض سعر واحدًا لكل حجز. أنشئ حجزًا مستقلًا لكل غرفة حتى ندعم توزيع النزلاء وخطط الأسعار لكل غرفة داخل الحجز الجماعي." : "This booking flow captures one room quote per reservation. Create a separate reservation per room until per-room guest and rate-plan allocation is supported for group bookings."); return; }
    if (!selectedRatePlan || !rateSnapshotPreview) { setError(ar ? "اختر خطة أسعار منشورة وصالحة لكل فترة الإقامة وبعملة الفندق، وتأكد أن التسعير مكتمل." : "Select a published rate plan valid for the full stay and property's currency, with a complete quote."); return; }
    const rooms = newAvailable;
    const type = roomTypes.find((item) => item.id === roomTypeId);
    if (!type || !Number.isInteger(Number(guestCount)) || Number(guestCount) < 1 || Number(guestCount) > Number(roomCount) * type.maxCapacity || rooms.length < Number(roomCount) || countNights(arrival, departure) < 1) { setError(ar ? "لا توجد وحدات كافية أو أن السعة / التواريخ غير صالحة." : "Insufficient units or invalid capacity / dates."); return; }
    setAvailableSelection(rooms.map((room) => room.id));
  };
  const preparePublicRequest = (request: PublicBookingRequest) => {
    setError(""); setNotice("");
    const allocation = validatePublicStayRequestAllocation({ request, reservations, roomStates, roomTypes: roomTypes.map((item) => ({ id: item.id, maxOccupancy: item.maxCapacity })) });
    if (!allocation.ok) {
      const messages: Record<typeof allocation.reason, [string, string]> = {
        alreadyConverted: ["تم تحويل هذا الطلب من قبل.", "This request has already been converted."],
        notStay: ["هذا ليس طلب إقامة مكتملًا.", "This is not a complete stay request."],
        multiRoom: ["الطلبات متعددة الغرف تحتاج مراجعة وتوزيعًا منفصلين.", "Multi-room requests need a separate allocation review."],
        invalidDates: ["تواريخ الإقامة غير مكتملة أو غير صالحة.", "Stay dates are missing or invalid."],
        invalidGuests: ["عدد النزلاء أو سعة فئة الغرفة غير صالح.", "Guest count or room-category capacity is invalid."],
        categoryMismatch: ["فئة الغرفة المطلوبة غير موجودة ضمن مخزون العقار النشط.", "The requested room category is not in this property's active inventory."],
        unavailable: ["لا توجد وحدة فعلية جاهزة وبسعة كافية لهذه الفترة.", "No ready physical unit with sufficient capacity is available for these dates."],
      };
      setError(messages[allocation.reason][ar ? 0 : 1]); return;
    }
    const requestedRoom = request.rooms![0]!;
    setSelectedPublicRequestId(request.id); setGuestName(request.guestName); setPhone(request.phone);
    setGuestProfileId(""); setGuestEmail(request.email ?? "");
    setPayerName(request.guestName); setPayerKind("guest"); setRoomTypeId(requestedRoom.roomTypeId);
    setRoomCount("1"); setGuestCount(String(requestedRoom.adults + requestedRoom.children));
    setArrival(request.arrival!); setDeparture(request.departure!); setSource("website");
    setAvailableSelection([allocation.room.id]);
    setNotice(ar ? "تم تجهيز وحدة فعلية: " + allocation.room.id + ". راجع الطلب ثم حوّله إلى استفسار حجز." : "Physical unit " + allocation.room.id + " is proposed. Review the request, then convert it to an inquiry reservation.");
  };
  const createBooking = (status: "hold" | "confirmed") => {
    if (!canManage) return;
    if (selectedPublicRequest) {
      const conversion = buildPublicBookingConversion({
        request: selectedPublicRequest,
        propertyId,
        currency: property?.currency ?? "",
        reservations,
        folios: propertyFolios,
        roomStates,
        roomTypes: roomTypes.map((item) => ({ id: item.id, maxOccupancy: item.maxCapacity, baseOccupancy: item.baseCapacity })),
        ratePlans,
        chargePolicy: propertyChargePolicy ?? null,
      });
      if (!conversion.ok) {
        const messages: Record<typeof conversion.reason, [string, string]> = {
          not_ready: ["يجب أن يكون الطلب جاهزًا بعد المراجعة.", "The request must be marked ready after review."],
          wrong_property: ["الطلب لا يتبع العقار الحالي.", "The request does not belong to the active property."],
          already_converted: ["تم تحويل هذا الطلب بالفعل.", "This request has already been converted."],
          multi_room: ["تحويل الطلبات متعددة الغرف غير متاح قبل اعتماد توزيع كل غرفة.", "Multi-room conversion is unavailable until per-room allocation is defined."],
          invalid_request: ["بيانات الطلب غير مكتملة أو غير صالحة.", "The request contains incomplete or invalid details."],
          invalid_rate_plan: ["خطة السعر المختارة لم تعد صالحة أو منشورة.", "The selected rate plan is no longer valid or published."],
          stale_quote: ["تغير عرض السعر أو سياسة الضرائب والرسوم منذ إرسال الطلب؛ اطلب مراجعة سعر جديدة.", "The quote or tax/fee policy changed since submission; request a fresh quote review."],
          unavailable: ["لم تعد هناك وحدة جاهزة ومتاحة لهذه الإقامة؛ أعد مراجعة الإتاحة.", "No ready unit remains available for this stay; review availability again."],
          missing_currency: ["عملة العقار غير صالحة.", "The property's currency is invalid."],
        };
        setError(messages[conversion.reason][ar ? 0 : 1]);
        setAvailableSelection([]);
        return;
      }
      setReservations((items) => [conversion.reservation, ...items]);
      setFolios((items) => [conversion.folio, ...items]);
      updateRequestStatus(selectedPublicRequest.id, "converted");
      setSelectedPublicRequestId(null);
      setSelectedId(conversion.reservation.id);
      setShowCreate(false);
      setNotice(ar
        ? "تم تحويل الطلب إلى استفسار حجز وربطه بحساب نزيل فارغ. لم يتم تأكيد الحجز أو تسجيل أي دفعة."
        : "The request was converted to an inquiry and linked to an empty guest folio. No reservation confirmation or payment was recorded.");
      setGuestName(""); setGuestProfileId(""); setPhone(""); setGuestEmail(""); setPayerName("");
      setAvailableSelection([]); setSelectedRatePlanId("");
      setError("");
      return;
    }
    const resolvedPayerName = payerKind === "guest" ? guestName.trim() : payerName.trim();
    if (guestProfileId && !propertyGuestProfiles.some((profile) => profile.id === guestProfileId)) {
      setGuestProfileId(""); setError(ar ? "ملف النزيل المختار لا يتبع العقار الحالي؛ اختر ملفًا آخر أو أدخل البيانات يدويًا." : "The selected guest profile does not belong to the active property; choose another profile or enter the guest manually."); return;
    }
    const failure = validateIndividualStay({
      role: previewRole, businessDate, arrival, departure, guestName, phone, payerKind, payerName: resolvedPayerName,
      roomTypeId, roomIds: availableSelection, roomCount: Number(roomCount), guestCount: Number(guestCount),
      maxOccupancy: roomTypes.find((item) => item.id === roomTypeId)?.maxCapacity ?? 0,
      reservations, roomStates, asOf: new Date().toISOString(),
    });
    if (failure) { setError(validationMessages[failure][ar ? 0 : 1]); setAvailableSelection([]); return; }
    const id = "RSV-" + crypto.randomUUID();
     const effectivePlanId = selectedRatePlanId || requestedPublicPlanId;
    const effectivePlan = matchingRatePlans.find((plan) => plan.id === effectivePlanId);
    const roomType = roomTypes.find((item) => item.id === roomTypeId);
    const rateSnapshot = effectivePlan && roomType
      ? buildReservationRateSnapshot({
          propertyId, propertyCurrency: property?.currency ?? "", roomTypeId,
          arrival, departure, adults: Number(guestCount), children: 0,
          baseOccupancy: roomType.baseCapacity, ratePlan: effectivePlan,
        })
      : null;
    if (!rateSnapshot) { setError(ar ? "لم يتم إنشاء الحجز: تعذر تكوين نسخة سعر تاريخية صالحة." : "Reservation not created: a valid historical rate snapshot could not be captured."); return; }
    const next: StayReservation = {
      id, folioId: "FOL-" + id, guestName: guestName.trim(), phone: phone.trim(), guestCount: Number(guestCount),
      ...(guestProfileId ? { guestProfileId } : {}), ...(guestEmail.trim() ? { guestEmail: guestEmail.trim() } : {}),
      adults: Number(guestCount), children: 0, roomTypeId, roomIds: availableSelection,
      arrival, departure, source, status, payerKind, payerName: resolvedPayerName,
       selectedRatePlanId: rateSnapshot.ratePlanId, rateSnapshot,
      paymentState: "unpaid", folioBalance: 0, identityReviewed: false,
      // No expiry timestamp is fabricated: until the property configures a hold-duration policy, staff must expire holds explicitly with a reason.
      events: [{ id: "EV-1", at: new Date().toISOString(), action: status === "hold" ? "Temporary hold created — local preview" : "Reservation confirmed — local preview" }],
    };
    setReservations((items) => [next, ...items]);
    setFolios((items) => items.some((folio) => folio.propertyId === propertyId && folio.reservationId === id)
      ? items
      : [createEmptyFolioForReservation({ propertyId, currency: property?.currency ?? "", reservationId: id, guestName: next.guestName, arrival, departure }), ...items]);
     setSelectedPublicRequestId(null);
    setSelectedId(id); setShowCreate(false); setNotice(ar ? "تم إنشاء سجل حجز تجريبي محلي؛ لم يتم حفظه على الخادم." : "Sample reservation record created locally; nothing was saved to a server.");
    setGuestName(""); setGuestProfileId(""); setPhone(""); setGuestEmail(""); setPayerName(""); setAvailableSelection([]); setSelectedRatePlanId("");
  };
  const transition = (next: ReservationStatus, reason?: string) => {
    if (!selected || !canManage || !canTransitionReservation(selected.status, next)) return;
    if (next === "noShow" && !isNoShowDateAllowed({ arrival: selected.arrival, departure: selected.departure, businessDate })) { setError(ar ? "لا يمكن تسجيل عدم الحضور خارج فترة الإقامة؛ يجب أن يكون تاريخ تشغيل الفندق من يوم الوصول وحتى اليوم السابق للمغادرة." : "No-show can only be recorded during the reserved stay, from arrival through the day before departure."); return; }
    if (next === "confirmed") {
      if (!canReserveStayRooms({ roomIds: selected.roomIds, roomTypeId: selected.roomTypeId, guestCount: selected.guestCount, roomStates })) { setError(ar ? "لا يمكن التأكيد: تحقق من تخصيص وحدات فريدة وجاهزة، ومن تطابق الفئة وكفاية السعة الإجمالية." : "Cannot confirm: verify unique, ready room assignments, matching category and sufficient aggregate capacity."); return; }
      if (hasRoomConflict({ roomIds: selected.roomIds, arrival: selected.arrival, departure: selected.departure, reservations, excludeReservationId: selected.id })) { setError(ar ? "الوحدات لم تعد متاحة؛ لا يمكن تأكيد الحجز." : "Units are no longer available; booking cannot be confirmed."); return; }
    }
    if ((next === "cancelled" || next === "expired") && !reason?.trim()) { setError(ar ? "سبب الإلغاء أو الانتهاء مطلوب." : "A cancellation / expiry reason is required."); return; }
    updateReservation(selected.id, { status: next, ...(next === "cancelled" ? { cancellationReason: reason! } : {}) }, "Status changed to " + next, reason);
    setCancelReason(""); setNotice(next === "cancelled" || next === "noShow" ? (ar ? "تم تحديث حالة الحجز. لم يتم تسجيل رد أموال أو رسوم إلغاء أو عدم حضور تلقائيًا؛ راجع الـFolio وطبّق السياسة المعتمدة بشكل منفصل." : "Reservation status updated. No refund, cancellation fee, or no-show charge was posted automatically; review the Folio and apply the approved policy separately.") : (ar ? "تم تحديث الحالة في المعاينة." : "Status updated in preview.")); setError("");
  };
  const saveAmendment = () => {
    const nextArrival = amendedArrival || selected?.arrival || "";
    const nextDeparture = amendedDeparture || selected?.departure || "";
    if (selected && isStayDateAmendmentNoop(selected, { arrival: nextArrival, departure: nextDeparture })) {
      setAmendedArrival(""); setAmendedDeparture(""); setAmendmentReason("");
      setNotice(ar ? "لا توجد تغييرات على تواريخ الإقامة." : "There are no changes to the stay dates.");
      setError("");
      return;
    }
    if (!selected || !canManage || !["confirmed", "hold", "pendingConfirmation"].includes(selected.status) || !amendmentReason.trim() || !isBookingArrivalAllowed({ arrival: nextArrival, businessDate }) || countNights(nextArrival, nextDeparture) < 1) {
      setError(ar ? "راجع تواريخ التعديل واكتب السبب." : "Check amended dates and provide a reason.");
      return;
    }
    const capturedRate = selected.rateSnapshot;
    const ratePlan = capturedRate
      ? ratePlans.find((plan) => plan.id === capturedRate.ratePlanId && plan.propertyId === propertyId
        && plan.roomTypeId === selected.roomTypeId && plan.currency === (property?.currency ?? "")
        && plan.status === "published" && ratePlanCoversStay(plan, nextArrival, nextDeparture))
      : undefined;
    const roomType = roomTypes.find((item) => item.id === selected.roomTypeId);
    if (!capturedRate || !ratePlan || !roomType) {
      setError(ar
        ? "لا يمكن تعديل الإقامة: خطة السعر الأصلية غير متاحة أو غير صالحة للفترة الجديدة. راجع التسعير واعتمد خطة منشورة مناسبة أولًا."
        : "Stay amendment blocked: the original rate plan is unavailable or invalid for the new dates. Review pricing and publish a valid plan first.");
      return;
    }
    const nextRateSnapshot = buildReservationRateSnapshot({
      propertyId, propertyCurrency: property?.currency ?? "", roomTypeId: selected.roomTypeId,
      arrival: nextArrival, departure: nextDeparture, adults: selected.adults, children: selected.children,
      baseOccupancy: roomType.baseCapacity, ratePlan,
    });
    if (!nextRateSnapshot) {
      setError(ar ? "تعذر إنشاء عرض سعر تاريخي جديد صالح؛ لم يتم تعديل الحجز." : "A valid new historical quote could not be captured; the reservation was not changed.");
      return;
    }
    if (!canReserveStayRooms({ roomIds: selected.roomIds, roomTypeId: selected.roomTypeId, guestCount: selected.guestCount, roomStates })) {
      setError(ar ? "لا يمكن تعديل الإقامة لأن تخصيص الغرف الحالي لم يعد جاهزًا أو أن سعته غير كافية." : "The current room allocation is no longer ready or has insufficient capacity.");
      return;
    }
    if (hasRoomConflict({ roomIds: selected.roomIds, arrival: nextArrival, departure: nextDeparture, reservations, excludeReservationId: selected.id })) {
      setError(ar ? "التواريخ الجديدة تتعارض مع حجز آخر للوحدة." : "The new dates conflict with another reservation.");
      return;
    }
    updateReservation(selected.id, {
      arrival: nextArrival, departure: nextDeparture, rateSnapshot: nextRateSnapshot,
    }, "Stay dates amended and historical rate requoted", amendmentReason.trim());
    setAmendedArrival(""); setAmendedDeparture(""); setAmendmentReason("");
    setNotice(ar
      ? "تم تحديث تواريخ الإقامة وحفظ نسخة سعر تاريخية جديدة من خطة السعر المنشورة. الضرائب والرسوم والخصومات لم تتغير تلقائيًا."
      : "Stay dates updated with a new historical quote from the published rate plan. Taxes, fees and discounts were not changed automatically.");
    setError("");
  };
  const checkIn = () => {
    if (!selected) return;
    const failure = validateStayCheckIn({ reservation: selected, role: previewRole, businessDate, roomStates, reservations, asOf: new Date().toISOString() });
    if (failure) { setError(validationMessages[failure][ar ? 0 : 1]); return; }
    updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => selected.roomIds.includes(unit.id) ? { ...unit, occupancy: "occupied" } : unit) }));
    updateReservation(selected.id, { status: "checkedIn" }, "Guest checked in — local preview");
    setNotice(ar ? "تمت محاكاة تسجيل الوصول." : "Check-in simulated."); setError("");
  };
  const checkOut = () => {
    if (!selected || selected.status !== "checkedIn" || !canOperateFrontDeskActions) return;
    if (!canCheckOutStayRooms({ roomIds: selected.roomIds, roomStates })) {
      setError(ar ? "لا يمكن إتمام المغادرة: راجع الغرف المخصصة وتأكد أنها موجودة ومسجلة كمشغولة." : "Checkout cannot complete: verify every assigned room exists and is marked occupied.");
      return;
    }
    const linkedFolio = selectedFolio;
    let checkoutNote = "";
    if (selected.rateSnapshot && !linkedFolio) {
      setError(ar
        ? "تعذر إتمام المغادرة: لا يوجد حساب نزيل وحيد مرتبط بهذا الحجز. راجع ربط الحسابات أو عالج التكرار قبل تسجيل المغادرة."
        : "Checkout is blocked: this reservation does not resolve to exactly one linked guest folio. Repair the folio link or resolve duplicates before departure.");
      return;
    }
    if (selected.rateSnapshot && linkedFolio) {
      const posting = buildCheckoutRoomNightCharges({ folio: linkedFolio, reservation: selected });
      if (!posting.ok) {
        setError(ar ? "تعذر إتمام المغادرة قبل مراجعة رسوم الإقامة: " + posting.reason : "Checkout blocked because room-night charges need review: " + posting.reason);
        return;
      }
      const nextFolio = posting.charges.length ? {
        ...linkedFolio,
        charges: [...linkedFolio.charges, ...posting.charges],
        events: [...linkedFolio.events, {
          id: createFolioEventId(linkedFolio), at: new Date().toISOString(),
          action: "All unposted room nights posted from captured reservation quote — local preview",
          reason: posting.charges.length + " room-night charge(s)",
        }],
      } : linkedFolio;
      if (posting.charges.length) setFolios((items) => replaceFolioRecord(items, linkedFolio, nextFolio));
      const totals = getFolioTotals(nextFolio);
      updateReservation(selected.id, {
        status: "checkedOut", folioBalance: totals.balanceDuePiasters, paymentState: getFolioPaymentState(nextFolio),
      }, "Guest checked out; room-night posting evaluated and outstanding balance retained — departure cleaning queued");
      checkoutNote = posting.charges.length
        ? (ar ? ` تم ترحيل ${posting.charges.length} ليلة من عرض السعر التاريخي.` : ` ${posting.charges.length} room night(s) posted from the captured quote.`)
        : posting.skippedAlreadyPosted
          ? (ar ? " كل ليالي الإقامة كانت مرحلة بالفعل؛ لم تتم إضافة رسوم مكررة." : " All room nights were already posted; no duplicate charges were added.")
          : (ar ? " لم تكن هناك رسوم ليالٍ جديدة للترحيل." : " No new room-night charges needed posting.");
    } else {
      // Legacy sample stays without a captured quote keep their existing folio untouched.
      updateReservation(selected.id, { status: "checkedOut" }, "Guest checked out; existing folio balance retained; historical room-night quote unavailable");
      checkoutNote = !linkedFolio
        ? (ar ? " لم يوجد حساب مرتبط؛ لم يتم إنشاء رسوم تلقائيًا." : " No linked folio existed; no charges were invented.")
        : (ar ? " لا توجد نسخة سعر تاريخية؛ راجع الحساب يدويًا." : " No captured historical quote exists; review the folio manually.");
    }
    updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => selected.roomIds.includes(unit.id) ? { ...unit, occupancy: "vacant", housekeeping: "dirty" } : unit) }));
    setHousekeepingTasks((items) => [...items, ...buildDepartureCleaningTasks({ reservationId: selected.id, roomIds: selected.roomIds, existingTasks: items })]);
    setNotice((ar ? "تمت محاكاة المغادرة. تم الاحتفاظ بأي رصيد مستحق وإضافة مهمة تنظيف للغرف المغادرة." : "Checkout simulated. Any outstanding balance was retained and departure cleaning was queued.") + checkoutNote);
    setError("");
  };
  const changeMessages: Record<StayChangeFailure, [string, string]> = {
    forbidden: ["صلاحية الإدارة المطلوبة غير متاحة.", "Management permission required."],
    invalid_details: ["راجع تاريخ تشغيل الفندق والتواريخ والسبب والموظف.", "Review business date, stay dates, reason and staff actor."],
    invalid_status: ["هذا الإجراء متاح فقط لإقامة فردية نشطة وفق شروطه.", "This action requires an eligible in-house stay."],
    folio_mismatch: ["راجع ربط حساب النزيل والعملة.", "Review the linked folio and currency."],
    unavailable: ["الغرفة غير جاهزة أو غير متاحة للعملية.", "Room is not eligible or ready for this operation."],
    conflict: ["توجد حجوزات متعارضة على الغرف المخصصة.", "The assigned rooms conflict with another reservation."],
    rate_unavailable: ["لا يوجد سعر منشور صالح أو نسخة تاريخية متطابقة.", "A valid published rate or matching historical quote is unavailable."],
    quote_changed: ["تغير السعر أو التخصيص؛ أعد مراجعة التمديد.", "Quote or allocation changed; review extension again."],
    financial_review: ["توجد رسوم مرحلة أو بيانات مالية تتطلب مراجعة مستقلة.", "Posted charges or commercial records require separate financial review."],
    invalid_history: ["راجع سجل تخصيص الغرف.", "Review room assignment history."],
  };
  const changeContext = (reservation: StayReservation) => ({ reservation, propertyId, currency: property?.currency ?? "", role: previewRole, businessDate, asOf: new Date().toISOString(), reservations, roomStates, folios: propertyFolios });
  const moveRoom = () => {
    if (!selected) return;
    const result = planLocalRoomMove({ ...changeContext(selected), fromRoomId: moveFrom, toRoomId: moveTo, effectiveNight: moveEffectiveNight, reason: moveReason });
    if (!result.ok) { setError(changeMessages[result.reason][ar ? 0 : 1]); return; }
    updateStructure(propertyId, (structure) => ({ ...structure, units: structure.units.map((unit) => unit.id === moveFrom ? { ...unit, occupancy: "vacant", housekeeping: "dirty" } : unit.id === moveTo ? { ...unit, occupancy: "occupied" } : unit) }));
    setHousekeepingTasks((items) => [...items, ...buildDepartureCleaningTasks({ reservationId: selected.id, roomIds: [moveFrom], existingTasks: items, trigger: "roomMove", triggerReference: moveEffectiveNight + "-" + selected.events.length })]);
    updateReservation(selected.id, { roomIds: result.roomIds, roomAssignmentHistory: result.roomAssignmentHistory }, "Room moved from " + moveFrom + " to " + moveTo + " effective night " + moveEffectiveNight + "; released room cleaning queued", moveReason.trim());
    setExtensionReview(null); setError(""); setMoveFrom(""); setMoveTo(""); setMoveReason(""); setNotice(ar ? "تم نقل الغرفة وحفظ سجل الليالي وإضافة مهمة تنظيف للغرفة القديمة." : "Room move simulated; nightly assignment history was retained and cleaning was queued for the released room.");
  };
  const extensionInput = (reservation: StayReservation) => ({ ...changeContext(reservation), departure: extensionDeparture, reason: extensionReason, actorId: extensionActor, ratePlans, baseOccupancy: roomTypes.find((item) => item.id === reservation.roomTypeId)?.baseCapacity ?? 0 });
  const extendStay = () => {
    setExtensionReview(null);
    if (!selected) return;
    const result = reviewLocalStayExtension(extensionInput(selected));
    if (!result.ok) { setError(changeMessages[result.reason][ar ? 0 : 1]); return; }
    setExtensionReview(result.review); setError("");
    setNotice(ar ? "تمت مراجعة سعر الليالي الإضافية؛ لم يتغير الحجز بعد." : "Additional-night quote reviewed; the reservation has not changed.");
  };
  const approveExtension = () => {
    if (!selected || !extensionReview) return;
    const result = approveLocalStayExtension(extensionInput(selected), extensionReview);
    if (!result.ok) { setError(changeMessages[result.reason][ar ? 0 : 1]); setExtensionReview(null); return; }
    updateReservation(selected.id, result.patch, "Additional nights approved locally; original nightly rates preserved", extensionReason.trim() + " · actor: " + extensionActor);
    setFolios((items) => items.map((item) => item.propertyId === propertyId && item.id === extensionReview.folioId && item.reservationId === selected.id ? { ...item, events: [...item.events, { id: createFolioEventId(item), at: new Date().toISOString(), action: "Extension quote approved locally; no charges posted", reason: extensionReview.additional.arrival + " → " + extensionReview.additional.departure + " · " + extensionReview.additional.subtotalPiasters + " " + extensionReview.additional.currency + " minor units · actor: " + extensionActor }] } : item));
    setExtensionReview(null); setExtensionDeparture(""); setExtensionReason(""); setError("");
    setNotice(ar ? "تم اعتماد التمديد محليًا؛ الأسعار الأصلية محفوظة ولم تُرحّل رسوم تلقائيًا." : "Extension approved locally; original rates preserved and no charges posted automatically.");
  };
  const sourceOptions: [string, string][] = [["website", ar ? "الموقع الإلكتروني" : "Website"], ["direct", ar ? "مباشر" : "Direct"], ["phone", ar ? "هاتف" : "Phone"], ["walkIn", ar ? "حجز فوري" : "Walk-in"], ["corporate", ar ? "شركة" : "Corporate"], ["travelAgent", ar ? "وكيل سفر" : "Travel agent"]];
  const payerOptions: [string, string][] = [["guest", ar ? "النزيل" : "Guest"], ["individual", ar ? "شخص آخر" : "Other individual"], ["company", ar ? "شركة" : "Company"]];
  const labelForPayment = (value: StayReservation["paymentState"]) => ({ unpaid: ar ? "غير مدفوع" : "Unpaid", partial: ar ? "مدفوع جزئيًا" : "Partially paid", paid: ar ? "مدفوع" : "Paid", refunded: ar ? "مسترد" : "Refunded", notApplicable: ar ? "لا ينطبق" : "N/A" })[value];

  return (
    <div className="space-y-5">
      <PageHeader crumb={ar ? "الحجوزات والاستقبال" : "Reservations & Front Desk"} title={ar ? "دورة الحجز والإقامة" : "Reservation-to-Stay Lifecycle"} subtitle={ar ? "إدارة الإتاحة والحجز المؤقت والتأكيد والتعديل والإلغاء والوصول والإقامة ونقل الغرف والتمديد والمغادرة." : "Manage availability, temporary holds, confirmation, amendments, cancellation, arrival, in-house stays, room moves, extensions and checkout."} meta={<Badge variant="outline">{ar ? "محاكاة محلية" : "Local simulation"}</Badge>} />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground"><p>{ar ? "كل السجلات والإتاحة محلية وتجريبية. لا يتم حجز وحدة أو إرسال تأكيد أو تسجيل دفعة فعلية." : "All records and availability are local sample state. No unit is held, confirmation sent or payment recorded in a live system."}</p><Link to="/reservations" className="text-primary hover:underline">{ar ? "واجهة إنشاء الحجز" : "Booking form"} ↗</Link></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label={ar ? "إجمالي الحجوزات" : "Reservations"} value={reservations.length} /><Metric label={ar ? "مؤكدة" : "Confirmed"} value={reservations.filter((item) => item.status === "confirmed").length} /><Metric label={ar ? "إقامات جارية" : "In-house"} value={reservations.filter((item) => item.status === "checkedIn").length} /><Metric label={ar ? "حجوزات مؤقتة" : "Holds"} value={reservations.filter((item) => item.status === "hold").length} /></div>
      {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      {propertyStayRequests.some((request) => request.status !== "declined") && <section className="space-y-3 rounded-xl border p-4">
        <div><h2 className="font-semibold">{ar ? "طلبات الإقامة من الموقع العام" : "Public website stay requests"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "الطلب لا يصبح حجزًا مؤكدًا أو مدفوعًا تلقائيًا. راجع التفاصيل والإتاحة ثم حوّله إلى استفسار حجز." : "Requests never become confirmed or paid bookings automatically. Review details and availability, then convert to an inquiry reservation."}</p></div>
        {propertyStayRequests.filter((request) => request.status !== "declined").map((request) => <article key={request.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{request.guestName} · {request.id}</p><p className="mt-1 text-xs text-muted-foreground">{request.propertyName ?? request.destination} · {request.arrival ?? "—"} → {request.departure ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{request.rooms?.map((room) => room.roomName + " · " + room.adults + " " + (ar ? "بالغ" : "adults") + " + " + room.children + " " + (ar ? "طفل" : "children")).join(" / ")}</p><p className="mt-1 text-xs text-muted-foreground">{request.email} · {request.phone}</p></div><Badge variant="outline">{request.status}</Badge></div>
          <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={request.status !== "new"} onClick={() => updateRequestStatus(request.id, "reviewing")}>{ar ? "بدء المراجعة" : "Start review"}</Button><Button size="sm" disabled={!["reviewing", "ready"].includes(request.status)} onClick={() => preparePublicRequest(request)}>{ar ? "مراجعة الإتاحة وتخصيص وحدة" : "Review availability & allocate unit"}</Button></div>
          {selectedPublicRequestId === request.id && <div className="mt-3 rounded-md bg-muted/30 p-3"><p className="text-sm">{ar ? "الوحدة المختارة مبدئيًا" : "Proposed physical unit"}: <strong>{availableSelection.join(", ") || "—"}</strong></p><p className="mt-1 text-xs text-muted-foreground">{ar ? "المصدر: الموقع الإلكتروني. التحويل ينشئ استفسارًا فقط، ولا يؤكد الحجز أو يسجل دفعة." : "Source: website. Conversion creates an inquiry only; it does not confirm the stay or record payment."}</p><div className="mt-2 flex flex-wrap gap-2">{request.status === "reviewing" && <Button size="sm" onClick={() => updateRequestStatus(request.id, "ready")}>{ar ? "اعتماد الطلب كجاهز" : "Mark request ready"}</Button>}<Button size="sm" disabled={request.status !== "ready" || availableSelection.length !== 1} onClick={() => createBooking("hold")}>{ar ? "تحويل إلى استفسار حجز" : "Convert to inquiry"}</Button><Button size="sm" variant="ghost" onClick={() => { setSelectedPublicRequestId(null); setAvailableSelection([]); }}>{ar ? "إلغاء المراجعة" : "Cancel review"}</Button></div></div>}
        </article>)}
      </section>}
      <Tabs defaultValue="reservations" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="reservations">{ar ? "سجل الحجوزات" : "Reservation register"}</TabsTrigger><TabsTrigger value="create">{ar ? "حجز جديد / حجز فوري" : "New / walk-in booking"}</TabsTrigger><TabsTrigger value="frontdesk">{ar ? "تشغيل الإقامة" : "Stay operations"}</TabsTrigger></TabsList>
        <TabsContent value="reservations" data-testid="stay-reservation-register" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ar ? "ابحث برقم الحجز أو النزيل أو الدافع..." : "Search reservation, guest or payer..."} className="max-w-sm" /><div className="flex flex-wrap gap-1">{(["all", "inquiry", "hold", "pendingConfirmation", "confirmed", "checkedIn", "checkedOut", "cancelled", "noShow", "expired"] as const).map((value) => <Button key={value} size="sm" variant={filter === value ? "default" : "outline"} onClick={() => setFilter(value)}>{value === "all" ? (ar ? "الكل" : "All") : statusLabel(value)}</Button>)}</div></div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]"><div className="space-y-2">{filtered.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedId(item.id); setMoveFrom(""); setMoveTo(""); setMoveReason(""); setMoveEffectiveNight(item.arrival > businessDate ? item.arrival : businessDate); setExtensionReview(null); setExtensionDeparture(""); setExtensionReason(""); setCancelReason(""); setAmendmentReason(""); setAmendedArrival(""); setAmendedDeparture(""); setError(""); }} aria-pressed={selectedId === item.id} className={"w-full rounded-lg border p-3 text-start " + (selectedId === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{item.guestName}</p><p className="mt-1 text-xs text-muted-foreground">{item.id} · {sourceLabel(item.source)} · {roomTypeLabel(item.roomTypeId)}</p></div><Badge variant={item.status === "confirmed" || item.status === "checkedIn" ? "default" : "outline"}>{statusLabel(item.status)}</Badge></div><div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>{item.arrival} → {item.departure}</span><span>{item.roomIds.join(", ") || (ar ? "دون تخصيص وحدة" : "No unit assigned")}</span><span>{item.guestCount} {ar ? "نزيل" : "guests"}</span></div></button>)}</div>
            {selected && <div className="space-y-3 rounded-lg border p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs text-muted-foreground">{selected.id}</p><h3 className="mt-1 font-semibold">{selected.guestName}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.phone}</p></div><Badge variant="outline">{statusLabel(selected.status)}</Badge></div><div className="grid grid-cols-2 gap-2"><Detail label={ar ? "الإقامة" : "Stay"} value={selected.arrival + " → " + selected.departure} /><Detail label={ar ? "الوحدات" : "Units"} value={selected.roomIds.join(", ") || "—"} /><Detail label={ar ? "الدافع" : "Payer"} value={selected.payerName + " · " + selected.payerKind} /><Detail label={ar ? "حالة الدفع" : "Payment state"} value={labelForPayment(selectedFolioPaymentState)} />{selected.guestProfileId && <Detail label={ar ? "ملف النزيل المرتبط" : "Linked guest profile"} value={selected.guestProfileId} />}</div><p className="text-xs text-muted-foreground">{selectedFolio ? (ar ? "الرصيد المستحق في حساب النزيل" : "Linked folio balance due") : (ar ? "رصيد توضيحي" : "Illustrative folio balance")}: <strong className="text-foreground">{selectedFolioBalance}</strong> · {ar ? "لا يحدد حالة الحجز." : "Independent of reservation status."} {selectedFolio && <Link to="/folios" search={{ folioId: selectedFolio.id }} className="font-medium text-primary underline-offset-4 hover:underline">{ar ? "فتح مساحة حساب النزيل" : "Open guest folio workspace"} · {selectedFolio.id}</Link>}</p>
              <div className="flex flex-wrap gap-2">{selected.status === "hold" && <><Button size="sm" onClick={() => transition("confirmed")}>{ar ? "تأكيد الحجز" : "Confirm reservation"}</Button><Button size="sm" variant="outline" disabled={!cancelReason.trim()} onClick={() => transition("expired", cancelReason)}>{ar ? "إنهاء الحجز المؤقت" : "Expire hold"}</Button></>}{selected.status === "confirmed" && <Button size="sm" onClick={() => transition("noShow")}>{ar ? "تسجيل عدم الحضور" : "Mark no-show"}</Button>}{["inquiry", "pendingConfirmation"].includes(selected.status) && <Button size="sm" onClick={() => transition("confirmed")}>{ar ? "تأكيد" : "Confirm"}</Button>}{["inquiry", "hold", "pendingConfirmation", "confirmed"].includes(selected.status) && <Button size="sm" variant="outline" onClick={() => transition("cancelled", cancelReason)} disabled={!cancelReason.trim()}>{ar ? "إلغاء الحجز" : "Cancel reservation"}</Button>}</div>
              {["inquiry", "confirmed", "hold", "pendingConfirmation"].includes(selected.status) && <Field label={ar ? "سبب الإلغاء / الانتهاء" : "Cancellation / expiry reason"} value={cancelReason} onChange={setCancelReason} placeholder={ar ? "سبب واضح مطلوب للإلغاء" : "Reason required for cancellation"} />}
              {["confirmed", "hold", "pendingConfirmation"].includes(selected.status) && <div className="grid grid-cols-2 gap-2"><Field label={ar ? "وصول جديد" : "Amended arrival"} value={amendedArrival || selected.arrival} onChange={setAmendedArrival} type="date" /><Field label={ar ? "مغادرة جديدة" : "Amended departure"} value={amendedDeparture || selected.departure} onChange={setAmendedDeparture} type="date" /><Field label={ar ? "سبب تعديل الإقامة" : "Amendment reason"} value={amendmentReason} onChange={setAmendmentReason} /><Button size="sm" variant="outline" className="col-span-2" disabled={!amendmentReason.trim()} onClick={saveAmendment}>{ar ? "حفظ تعديل التواريخ" : "Save date amendment"}</Button></div>}
              <div className="space-y-2 border-t pt-3"><p className="text-xs font-semibold">{ar ? "سجل الأحداث" : "Event history"}</p>{selected.events.map((event) => <div key={event.id} className="rounded bg-muted/40 p-2 text-xs"><p>{event.action}</p><p className="mt-1 text-[10px] text-muted-foreground">{event.at} {event.reason ? " · " + event.reason : ""}</p></div>)}</div>
            </div>}
          </div>
        </TabsContent>
        <TabsContent value="create" data-testid="stay-create" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{ar ? "إنشاء حجز فردي أو متعدد الوحدات" : "Create individual or multi-unit booking"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "يمكن أن يدفع النزيل أو شخص آخر أو شركة." : "The guest, another individual or a company may be the payer."}</p></div><Badge variant="outline">{ar ? "Walk-in مدعوم" : "Walk-in supported"}</Badge></div>
          <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-3"><SelectField label={ar ? "ملف النزيل من دليل النزلاء (اختياري)" : "Guest Directory profile (optional)"} value={guestProfileId} onChange={(id) => { setGuestProfileId(id); const profile = propertyGuestProfiles.find((item) => item.id === id); if (profile) { setGuestName(profile.displayName); setPhone(profile.phone); setGuestEmail(profile.email); if (payerKind === "guest") setPayerName(profile.displayName); } }} options={[["", ar ? "إدخال يدوي — دون ربط ملف" : "Manual entry — no profile link"], ...propertyGuestProfiles.map((profile) => [profile.id, profile.displayName] as [string, string])]} /><Field label={ar ? "اسم النزيل الرئيسي" : "Primary guest"} value={guestName} onChange={(value) => { setGuestName(value); if (guestProfileId) setGuestProfileId(""); if (payerKind === "guest") setPayerName(value); }} /><Field label={ar ? "رقم التواصل" : "Contact"} value={phone} onChange={setPhone} /><Field label={ar ? "البريد الإلكتروني" : "Email"} value={guestEmail} onChange={setGuestEmail} /><SelectField label={ar ? "مصدر الحجز" : "Booking source"} value={source} onChange={(v) => setSource(v as BookingSource)} options={sourceOptions} /><Field label={ar ? "تاريخ الوصول" : "Arrival"} value={arrival} onChange={setArrival} type="date" /><Field label={ar ? "تاريخ المغادرة" : "Departure"} value={departure} onChange={setDeparture} type="date" /><SelectField label={ar ? "فئة الغرفة" : "Room category"} value={roomTypeId} onChange={setRoomTypeId} options={roomTypes.map((item) => [item.id, item.name[locale]])} /><Field label={ar ? "عدد الوحدات" : "Number of units"} value={roomCount} onChange={setRoomCount} type="number" /><Field label={ar ? "عدد النزلاء" : "Guest count"} value={guestCount} onChange={setGuestCount} type="number" /><SelectField label={ar ? "خطة الأسعار المنشورة" : "Published rate plan"} value={selectedRatePlanId} onChange={(id) => { setSelectedRatePlanId(id); setAvailableSelection([]); }} options={[["", ar ? "اختر خطة أسعار" : "Select a rate plan"], ...matchingRatePlans.map((plan) => [plan.id, plan.name + " · " + plan.currency] as [string, string])]} /><SelectField label={ar ? "نوع الدافع" : "Payer type"} value={payerKind} onChange={(v) => setPayerKind(v as PayerKind)} options={payerOptions} /><Field label={ar ? "اسم الدافع" : "Payer name"} value={payerName} onChange={setPayerName} placeholder={ar ? "اسم النزيل أو الشخص أو الشركة" : "Guest, individual or company name"} /></div>
          <div className="rounded-lg border bg-muted/20 p-3 text-sm">
            {rateSnapshotPreview ? <><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{ar ? "ملخص السعر التاريخي الذي سيُحفظ مع الحجز" : "Historical quote to be captured with this reservation"}</p><Badge variant="outline">{rateSnapshotPreview.ratePlanName}</Badge></div><div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-5"><div><p className="text-xs text-muted-foreground">{ar ? "عدد الليالي" : "Nights"}</p><p className="font-semibold">{rateSnapshotPreview.nightlyRates.length}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "إجمالي الإقامة" : "Stay subtotal"}</p><p className="font-semibold">{formatMinorMoney(rateSnapshotPreview.subtotalPiasters)}</p></div><div><p className="text-xs text-muted-foreground">{ar ? "العملة" : "Currency"}</p><p className="font-semibold">{rateSnapshotPreview.currency}</p></div></div><div className="mt-2 flex flex-wrap gap-2">{rateSnapshotPreview.nightlyRates.map((night) => <span key={night.date} className="rounded-md border bg-background px-2 py-1 text-xs">{night.date}: {formatMinorMoney(night.amountPiasters)}</span>)}</div><p className="mt-2 text-[11px] text-muted-foreground">{ar ? "السعر محفوظ لكل ليلة بوحدة العملة الصغرى، ولا يشمل ضرائب أو رسومًا أو خصومات غير معرّفة." : "Each nightly amount is stored in minor units. Unconfigured taxes, fees and discounts are not inferred."}</p></> : <p className="text-xs text-muted-foreground">{matchingRatePlans.length === 0 ? (ar ? "لا توجد خطة منشورة مطابقة للفندق وفئة الغرفة والعملة وفترة الإقامة. انشر خطة صالحة أولًا." : "No published plan matches this property, room type, currency and stay dates. Publish a valid plan first.") : Number(roomCount) !== 1 ? (ar ? "الحجز متعدد الغرف يحتاج توزيعًا مستقلًا للنزلاء وخطة السعر لكل غرفة؛ لن نستخدم سعر غرفة واحدة لكل الوحدات." : "Multi-room booking needs per-room guest allocation and a rate plan for each room; one room's rate will not be copied across units.") : (ar ? "اختر خطة أسعار منشورة صالحة، أو أكمل إعداد التسعير داخل إدارة الإيرادات." : "Choose a valid published rate plan, or finish pricing setup in Revenue Management.")}</p>}
          </div>
          <Button onClick={searchAvailable} disabled={!canManage}><Hotel className="me-1 size-4" />{ar ? "البحث عن وحدات متاحة" : "Find available units"}</Button>
          {availableSelection.length > 0 && <div className="space-y-3 rounded-lg border bg-muted/20 p-4"><div className="flex items-center justify-between"><p className="font-semibold">{ar ? "وحدات متاحة للاختيار" : "Available units to allocate"}</p><Badge variant="outline">{availableSelection.length}/{roomCount}</Badge></div><div className="grid gap-2 sm:grid-cols-2">{newAvailable.map((room) => <label key={room.id} className="flex items-center gap-2 rounded border bg-background p-3 text-sm"><input type="checkbox" checked={availableSelection.includes(room.id)} onChange={(event) => setAvailableSelection((ids) => event.target.checked ? [...ids, room.id] : ids.filter((item) => item !== room.id))} /><span>{room.id} · {buildingLabel(physicalUnits.find((unit) => unit.id === room.id)?.buildingId ?? "")}</span></label>)}</div><div className="flex flex-wrap gap-2"><Button onClick={() => createBooking("hold")} disabled={!canManage || availableSelection.length !== Number(roomCount)}>{ar ? "إنشاء حجز مؤقت" : "Create temporary hold"}</Button><Button variant="outline" onClick={() => createBooking("confirmed")} disabled={!canManage || availableSelection.length !== Number(roomCount)}>{ar ? "إنشاء حجز مؤكد" : "Create confirmed reservation"}</Button></div><p className="text-xs text-muted-foreground">{ar ? "الحجز المؤقت لا يملك مؤقتًا آليًا في المعاينة؛ انتهاؤه يدوي حتى اعتماد سياسة مدة الحجز." : "Holds do not auto-expire in this preview; manual expiry is used until a hold-duration policy is approved."}</p></div>}
        </TabsContent>
        <TabsContent value="frontdesk" data-testid="stay-frontdesk" className="space-y-4">
          {!selected ? <p className="text-sm text-muted-foreground">{ar ? "اختر حجزًا من السجل أولًا." : "Select a reservation from the register first."}</p> : <div className="space-y-4 rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{selected.guestName}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.id} · {selected.arrival} → {selected.departure}</p></div><Badge variant="outline">{statusLabel(selected.status)}</Badge></div>
            <div className="grid gap-2 sm:grid-cols-2"><Detail label={ar ? "النزيل" : "Guest"} value={selected.guestName} /><Detail label={ar ? "الدافع" : "Payer"} value={(selected.payerKind === "guest" ? (ar ? "النزيل" : "Guest") : selected.payerKind === "company" ? (ar ? "شركة" : "Company") : (ar ? "شخص آخر" : "Other individual")) + " · " + selected.payerName} /><Detail label={ar ? "حالة الحساب" : "Folio payment state"} value={labelForPayment(selectedFolioPaymentState)} /><Detail label={ar ? "الرصيد المستحق" : "Balance due"} value={selectedFolioBalance} /></div>
            {selected.status === "confirmed" && <div className="space-y-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.identityReviewed} disabled={!canOperateFrontDeskActions} onChange={(event) => updateReservation(selected.id, { identityReviewed: event.target.checked }, "Identity review flag changed — sample")} />{ar ? "تمت مراجعة الهوية حسب سياسة العقار (دون تخزين مستند)" : "Identity reviewed under property policy (no document stored)"}</label><div className="grid grid-cols-2 gap-2">{selected.roomIds.map((id) => { const room = roomStates.find((item) => item.id === id); return <Detail key={id} label={ar ? "جاهزية" : "Readiness"} value={room ? id + " · " + room.occupancy + " · " + room.housekeeping + " · " + room.maintenance : id + (ar ? " · الوحدة غير موجودة" : " · unit missing")} />; })}</div>{checkInBlockReasons.length > 0 && <div role="status" className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm"><p className="font-medium">{ar ? "لا يمكن تسجيل الوصول للأسباب التالية:" : "Check-in is blocked for these reasons:"}</p><ul className="mt-2 list-disc space-y-1 ps-5">{checkInBlockReasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}<Button onClick={checkIn} disabled={checkInBlockReasons.length > 0}><DoorOpen className="me-1 size-4" />{ar ? "تسجيل الوصول تجريبيًا" : "Simulate check-in"}</Button></div>}
            {selected.status === "checkedIn" && <div className="space-y-3"><div className="rounded-lg bg-muted/40 p-3 text-sm">{ar ? "الغرف المخصصة" : "Assigned units"}: {selected.roomIds.join(", ")}</div><label className="flex items-start gap-2 rounded-lg border p-3 text-sm"><Checkbox checked={selected.doNotDisturb === true} disabled={!canOperateFrontDeskActions} onCheckedChange={(checked) => updateReservation(selected.id, { doNotDisturb: checked === true }, checked === true ? "Guest requested do not disturb" : "Guest do not disturb request cleared")} /><span><span className="font-medium">{ar ? "طلب النزيل عدم الإزعاج" : "Guest requested do not disturb"}</span><span className="mt-1 block text-xs text-muted-foreground">{ar ? "يُحجب عن البيع أثناء الإقامة فقط، وينتهي تلقائيًا عند تسجيل المغادرة." : "Blocks the assigned room(s) only during this checked-in stay and ends automatically at checkout."}</span></span></label><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5"><SelectField label={ar ? "الغرفة المراد نقلها" : "Move from"} value={moveFrom} onChange={setMoveFrom} options={[["", ar ? "اختر الغرفة" : "Select room"], ...selected.roomIds.map((id) => [id, id])]} /><SelectField label={ar ? "الغرفة الجديدة" : "Move to"} value={moveTo} onChange={setMoveTo} options={[["", ar ? "اختر الغرفة البديلة" : "Select replacement room"], ...moveAvailable.map((room) => [room.id, room.id])]} /><Field label={ar ? "أول ليلة على الغرفة الجديدة" : "First night in new room"} value={moveEffectiveNight} onChange={setMoveEffectiveNight} type="date" /><div className="flex items-end"><Field label={ar ? "سبب نقل الغرفة" : "Room move reason"} value={moveReason} onChange={setMoveReason} /></div><div className="flex items-end"><Button size="sm" onClick={moveRoom} disabled={!canOperateFrontDeskActions || !moveFrom || !moveTo || !moveReason.trim() || !moveEffectiveNight}>{ar ? "تنفيذ نقل تجريبي" : "Simulate room move"}</Button></div></div><div className="grid gap-2 sm:grid-cols-2"><Field label={ar ? "تاريخ المغادرة الجديد للتمديد" : "New departure date for extension"} value={extensionDeparture} onChange={(value) => { setExtensionDeparture(value); setExtensionReview(null); }} type="date" /><Field label={ar ? "سبب التمديد" : "Extension reason"} value={extensionReason} onChange={(value) => { setExtensionReason(value); setExtensionReview(null); }} /><div className="flex items-end"><Button size="sm" variant="outline" disabled={!canApproveStayExtensionPreview(previewRole) || !extensionActor || !extensionReason.trim() || !extensionDeparture} onClick={extendStay}>{ar ? "مراجعة التمديد" : "Review extension"}</Button></div></div><p className="text-xs text-muted-foreground">{ar ? "اعتماد محلي من مدير الفندق أو الاستقبال، مع موظف نشط. سعر الليالي الأصلية محفوظ؛ تُراجع الليالي الإضافية فقط بنفس الخطة المنشورة. لا يُرحّل مبلغ تلقائيًا." : "Local property/front-desk manager approval with an active staff actor. Original rates stay unchanged; additional nights are reviewed using the same published plan. No automatic posting."}</p>{extensionReview?.reservationId === selected.id && <section data-testid="stay-extension-review" className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-semibold">{ar ? "عرض سعر الليالي الإضافية" : "Additional-night quote"}</h3><p className="text-xs" dir="ltr">{extensionReview.additional.arrival} → {extensionReview.additional.departure}</p>{extensionReview.additional.nightlyRates.map((night) => <p key={night.date} className="text-xs">{night.date}: {formatMinorMoney(night.amountPiasters)}</p>)}<p className="text-sm font-medium">{ar ? "إجمالي التمديد" : "Extension subtotal"}: {formatMinorMoney(extensionReview.additional.subtotalPiasters)}</p><Button type="button" disabled={!canApproveStayExtensionPreview(previewRole) || !extensionActor} onClick={approveExtension}>{ar ? "اعتماد التمديد محليًا" : "Approve extension locally"}</Button><Button type="button" variant="outline" onClick={() => setExtensionReview(null)}>{ar ? "إلغاء المراجعة" : "Discard review"}</Button></section>}<Button variant="outline" onClick={checkOut} disabled={!canOperateFrontDeskActions}>{ar ? "تسجيل المغادرة تجريبيًا" : "Simulate checkout"}</Button><p className="text-xs text-muted-foreground">{ar ? "المغادرة لا تصفر رصيد الحساب ولا تسجل دفعة. ينتقل وضع الغرفة إلى شاغرة وتحتاج تنظيفًا." : "Checkout does not zero the folio or record payment. Room occupancy becomes vacant and housekeeping becomes dirty."}</p></div>}
            {selected.status === "checkedOut" && <p className="rounded-lg border p-3 text-sm">{ar ? "تم تسجيل المغادرة بالعينة. الرصيد المتبقي محفوظ ومستقل عن حالة الحجز." : "Sample checkout is complete. Any outstanding folio balance remains preserved and independent of reservation status."}</p>}
            <div className="flex flex-wrap items-center gap-3 border-t pt-3"><Detail label={ar ? "حالة الدفع من الحساب" : "Payment state from folio"} value={labelForPayment(selectedFolioPaymentState)} /><Detail label={ar ? "الرصيد المستحق من الحساب" : "Balance due from folio"} value={selectedFolioBalance} /></div>
          </div>}
          <p className="text-xs text-muted-foreground">{ar ? "التسجيل الفعلي يتطلب معاملة ذرية تربط الحجز والغرف والإقامة والحساب والتدبير وسجل التدقيق." : "Live execution requires an atomic transaction across reservation, units, stay, folio, housekeeping and audit records."}</p>
        </TabsContent>
      </Tabs>
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>{ar ? "هذه الشاشة توضح تدفق MVP فقط. منع الحجز المزدوج يجب أن يكون بقيود قاعدة البيانات وإعادة تحقق داخل المعاملة، لا بفحص الواجهة. لا توجد هنا بوابة دفع أو إرسال رسائل أو قفل حقيقي للمخزون." : "This page demonstrates the MVP workflow only. Double-booking prevention must use database constraints and transaction-time revalidation, not UI checks. No payment gateway, messaging or real inventory lock is active."}</p></section>
    </div>
  );
}
function Metric({ label, value }: { label: string; value: number }) {
  return <article className="panel p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></article>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 break-words text-xs font-medium">{value}</p></div>;
}
function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input aria-label={label} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
}
