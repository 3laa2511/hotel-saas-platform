import { useId, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { canManageStayReservations } from "@/config/access";
import { useWorkspace } from "@/providers/workspace-provider";
import { useGroupDraftPreview } from "@/providers/group-draft-preview-provider";
import { findReviewedGroupDraft, upsertLocalGroupDraft, type ReviewedGroupSummary, type SavedGroupDraft } from "@/services/group-draft-preview";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { cancelLinkedGroupReservations } from "@/services/group-cancellation-preview";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { buildGroupConfirmationPreview, type GroupConfirmationResult } from "@/services/group-confirmation-preview";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { getFolioTotals } from "@/services/folios";
import { formatMinorUnits } from "@/services/money";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Users, BedDouble, ShieldCheck, UserRound, CreditCard } from "lucide-react";
import { buildGroupReservationDraft, buildGroupBillingPreview, createUniqueGroupReservationPreviewId, createGroupReservationReviewFingerprint, findGuestNameDuplicateCandidates, planGroupRoomAllocation, type GroupPayerScope, type GroupReservationDraft, type StayReservation, type StayRoomState } from "@/services/group-reservations";
import { useGuestDirectoryPreview } from "@/providers/guest-directory-preview-provider";
import { useRatePlanPreview } from "@/providers/rate-plan-preview-provider";
import { useAccountsReceivablePreview } from "@/providers/accounts-receivable-preview-provider";
import { readGroupPayerAccountLink, writeGroupPayerAccountLink } from "@/services/group-payer-account-links";
import { buildReservationRateSnapshot, ratePlanCoversStay } from "@/services/reservation-quote";

interface RoomTypeOption { id: string; label: string; maxOccupancy: number; baseOccupancy: number }
interface GroupReservationBuilderProps {
  propertyId: string;
  arrival: string;
  departure: string;
  onStayDatesChange: (arrival: string, departure: string) => void;
  roomTypes: RoomTypeOption[];
  roomStates: StayRoomState[];
  reservations: StayReservation[];
  ar: boolean;
  currency: string;
}
interface RoomLine {
  id: number;
  roomTypeId: string;
  adults: number;
  children: number;
  guests: string[];
  guestProfileIds: Array<string | null>;
  payerMode: "guest" | "external";
  externalPayer: string;
  ratePlanId: string;
}

const guestId = (roomId: number, index: number) => "GROUP-ROOM-" + roomId + "-GUEST-" + (index + 1);

export function GroupReservationBuilder({ propertyId, arrival, departure, onStayDatesChange, roomTypes, roomStates, reservations, ar, currency }: GroupReservationBuilderProps) {
  const { previewRole, property, canAccess, propertyId: activePropertyId } = useWorkspace();
  const { setReservations } = useStayOperationsPreview();
  const { folios, setFolios } = useFolioPreview();
  const canConfirm = activePropertyId === propertyId && canAccess("reservations") && canManageStayReservations(previewRole);
  const confirmedGroups = reservations.filter((reservation) => reservation.groupPreview?.propertyId === propertyId);
  const groupIds = [...new Set(confirmedGroups.map((reservation) => reservation.groupPreview!.id))];
  const [confirmationNotice, setConfirmationNotice] = useState("");
  const { activeEmployeeId } = useStaffWorkPreview();
  const [cancelSelections, setCancelSelections] = useState<Record<string, string[]>>({});
  const [cancelReasons, setCancelReasons] = useState<Record<string, string>>({});
  const [cancelNotice, setCancelNotice] = useState<Record<string, string>>({});
  const cancelGroupRooms = (id: string, ids: string[]) => {
    if (!canConfirm) return;
    const result = cancelLinkedGroupReservations({ propertyId, groupId: id, role: previewRole, actorId: activeEmployeeId, reason: cancelReasons[id] ?? "", at: new Date().toISOString(), reservationIds: ids, reservations, folios });
    if (!result.ok) {
      setCancelNotice((current) => ({ ...current, [id]: ar ? "تعذر الإلغاء؛ تحقق من الموظف والسبب وحالة الغرف وربط الحسابات. لم تتغير البيانات." : "Cancellation blocked; review actor, reason, room status and folio links. Nothing changed." }));
      return;
    }
    setReservations((current) => current.map((item) => result.reservations.find((changed) => changed.id === item.id) ?? item));
    setFolios((current) => current.map((item) => result.folios.find((changed) => changed.id === item.id && changed.propertyId === item.propertyId) ?? item));
    setCancelSelections((current) => ({ ...current, [id]: [] }));
    setCancelReasons((current) => ({ ...current, [id]: "" }));
    setCancelNotice((current) => ({ ...current, [id]: ar ? "تم إلغاء الغرف المختارة محليًا. راجع الرسوم والمدفوعات والفواتير بشكل منفصل؛ لم يتم رد أي أموال." : "Selected rooms cancelled locally. Review charges, payments and invoices separately; no refund was made." }));
  };
  const { profiles } = useGuestDirectoryPreview();
  const { ratePlans } = useRatePlanPreview();
  const { state: receivables, payerAccountLinks, setPayerAccountLinks } = useAccountsReceivablePreview();
  const eligibleReceivableAccounts = receivables.accounts.filter((account) => account.propertyId === propertyId && account.currency === currency && account.active);
  const selectableProfiles = profiles.filter((profile) => profile.propertyId === propertyId);
  const [groupName, setGroupName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [payerScope, setPayerScope] = useState<GroupPayerScope>("room");
  const [groupPayerName, setGroupPayerName] = useState("");
  const [groupPayerContact, setGroupPayerContact] = useState("");
  const [rooms, setRooms] = useState<RoomLine[]>([{ id: 1, roomTypeId: roomTypes[0]?.id ?? "", adults: 2, children: 0, guests: ["", ""], guestProfileIds: [null, null], payerMode: "guest", externalPayer: "", ratePlanId: "" }]);
  const [reviewed, setReviewed] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [draftSummary, setDraftSummary] = useState<ReviewedGroupSummary | null>(null);
  const [reviewedSourceKey, setReviewedSourceKey] = useState<string | null>(null);
  const reviewInstance = useId();
  const reviewSequence = useRef(0);
  const [payerReviewId, setPayerReviewId] = useState<string | null>(null);
  const [reviewedDraft, setReviewedDraft] = useState<GroupReservationDraft | null>(null);
  const { drafts: savedDrafts, setDrafts: setSavedDrafts } = useGroupDraftPreview();
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [distinctNameConfirmations, setDistinctNameConfirmations] = useState<Set<string>>(() => new Set());
  const nextId = rooms.reduce((max, room) => Math.max(max, room.id), 0) + 1;
  const roomTypeInputs = useMemo(() => roomTypes.map(({ id, maxOccupancy }) => ({ id, maxOccupancy })), [roomTypes]);
  const allocation = useMemo(() => planGroupRoomAllocation({
    rooms: rooms.map(({ roomTypeId, adults, children }) => ({ roomTypeId, adults, children })),
    arrival, departure, reservations, roomStates, roomTypes: roomTypeInputs,
  }), [rooms, arrival, departure, reservations, roomStates, roomTypeInputs]);
  const totalGuests = rooms.reduce((sum, room) => sum + room.adults + room.children, 0);
  const plansForRoom = (roomTypeId: string) => ratePlans.filter((plan) => plan.propertyId === propertyId && plan.roomTypeId === roomTypeId && plan.currency === currency && plan.status === "published" && ratePlanCoversStay(plan, arrival, departure));
  const quoteForRoom = (room: RoomLine) => {
    const plan = plansForRoom(room.roomTypeId).find((candidate) => candidate.id === room.ratePlanId);
    const type = roomTypes.find((candidate) => candidate.id === room.roomTypeId);
    return plan && type ? buildReservationRateSnapshot({ propertyId, propertyCurrency: currency, roomTypeId: room.roomTypeId, arrival, departure, adults: room.adults, children: room.children, baseOccupancy: type.baseOccupancy, ratePlan: plan }) : null;
  };
  const reviewSourceKey = createGroupReservationReviewFingerprint({
    propertyId, arrival, departure, currency, roomTypes, roomStates, reservations, ratePlans, selectableProfiles,
    rooms, groupName, contactName, contactPhone, payerScope, groupPayerName, groupPayerContact,
    distinctNameConfirmations: [...distinctNameConfirmations].sort(),
  });
  const reviewIsCurrent = Boolean(reviewed && draftSummary && reviewedSourceKey === reviewSourceKey);
  const reviewIsStale = Boolean(reviewed && draftSummary && !reviewIsCurrent);
  const invalidate = () => { setReviewed(false); setDraftSummary(null); setReviewedSourceKey(null); setReviewedDraft(null); setDraftError(""); setDistinctNameConfirmations(new Set()); };
  const updateRoom = (id: number, patch: Partial<RoomLine>) => {
    setRooms((current) => current.map((room) => {
      if (room.id !== id) return room;
      const next = { ...room, ...patch };
      if (patch.roomTypeId !== undefined && patch.roomTypeId !== room.roomTypeId) next.ratePlanId = "";
      if (patch.adults !== undefined || patch.children !== undefined) {
        const count = Math.max(0, next.adults + next.children);
        next.guests = Array.from({ length: count }, (_, index) => next.guests[index] ?? "");
        next.guestProfileIds = Array.from({ length: count }, (_, index) => next.guestProfileIds[index] ?? null);
      }
      return next;
    }));
    invalidate();
  };
  const addRoom = () => {
    setRooms((current) => [...current, { id: nextId, roomTypeId: roomTypes[0]?.id ?? "", adults: 2, children: 0, guests: ["", ""], guestProfileIds: [null, null], payerMode: "guest", externalPayer: "", ratePlanId: "" }]);
    invalidate();
  };
  const removeRoom = (id: number) => {
    setRooms((current) => current.filter((room) => room.id !== id));
    invalidate();
  };
  const validHeader = Boolean(groupName.trim() && contactName.trim() && propertyId && rooms.length);
  const allocationReady = validHeader && allocation.ok;
  const allGuestsNamed = rooms.every((room) => room.guests.length === room.adults + room.children && room.guests.every((name) => name.trim()));
  const duplicateNameCandidates = useMemo(() => findGuestNameDuplicateCandidates(
    rooms.flatMap((room, roomIndex) => room.guests.map((displayName, guestIndex) => ({
      roomId: room.id, roomNumber: roomIndex + 1, guestIndex, displayName,
    }))),
  ), [rooms]);
  const duplicateNamesReviewed = duplicateNameCandidates.every((candidate) => distinctNameConfirmations.has(candidate.key));
  const selectedProfileIds = rooms.flatMap((room) => room.guestProfileIds.filter((id): id is string => Boolean(id)));
  const selectedProfileIdsUnique = new Set(selectedProfileIds).size === selectedProfileIds.length;
  const selectedProfilesBelongToProperty = selectedProfileIds.every((id) => selectableProfiles.some((profile) => profile.id === id));
  const profileAssignmentsValid = selectedProfileIdsUnique && selectedProfilesBelongToProperty;
  const payerReady = payerScope === "group"
    ? Boolean(groupPayerName.trim() && groupPayerContact.trim())
    : rooms.every((room) => room.payerMode === "guest" ? room.guests.some((name) => name.trim()) : Boolean(room.externalPayer.trim()));
  const reviewGroup = () => {
    setDraftError("");
    if (!allGuestsNamed) { setDraftError(ar ? "أدخل أسماء جميع النزلاء أولًا." : "Enter every guest name first."); setReviewed(false); return; }
    if (!profileAssignmentsValid) { setDraftError(ar ? "راجع ملفات النزلاء المختارة: لا يمكن ربط الملف نفسه بأكثر من نزيل، ويجب أن يكون كل ملف تابعًا للعقار الحالي." : "Review selected guest profiles: each profile can be assigned only once and must belong to the active property."); setReviewed(false); setDraftSummary(null); return; }
    if (!duplicateNamesReviewed) { setDraftError(ar ? "راجع الأسماء المتشابهة وأكد أنها لأشخاص مختلفين قبل المتابعة." : "Review matching names and confirm they belong to different people before continuing."); setReviewed(false); return; }
    if (!payerReady) { setDraftError(ar ? "أكمل بيانات جهة السداد المطلوبة." : "Complete the required payer details."); setReviewed(false); return; }
    const roomQuotes = rooms.map((room) => ({ room, snapshot: quoteForRoom(room) }));
    if (roomQuotes.some(({ snapshot }) => !snapshot)) { setDraftError(ar ? "اختر خطة أسعار منشورة وصالحة لكل غرفة؛ لا يمكن استخدام سعر غرفة أخرى بدلًا منها." : "Select a valid published rate plan for every room. A different room’s quote cannot be reused."); setReviewed(false); setDraftSummary(null); return; }
    const roomDrafts = roomQuotes.map(({ room, snapshot }) => {
      const assignedGuests = room.guests.map((displayName, index) => ({
        draftId: guestId(room.id, index),
        displayName,
        ...(room.guestProfileIds[index] ? { profileId: room.guestProfileIds[index]! } : {}),
        occupantType: index < room.adults ? "adult" as const : "child" as const,
      }));
      const ids = assignedGuests.map((guest) => guest.draftId);
      const payerId = payerScope === "group"
        ? "GROUP-PAYER"
        : room.payerMode === "guest"
          ? (ids[0] ?? "")
          : "EXTERNAL-PAYER-ROOM-" + room.id;
      const payerName = payerScope === "group" ? groupPayerName.trim() : room.payerMode === "guest" ? (room.guests[0] ?? "").trim() : room.externalPayer.trim();
      const payerContact = payerScope === "group" ? groupPayerContact.trim() : "";
      return {
        roomTypeId: room.roomTypeId, adults: room.adults, children: room.children,
        assignedGuests, payerScope, payerId,
        ...(payerName ? { payerName } : {}),
        ...(payerContact ? { payerContact } : {}),
        ratePlanId: snapshot!.ratePlanId,
        quotedAmountMinor: snapshot!.subtotalPiasters,
        baseOccupancy: snapshot!.baseOccupancy,
        currency: snapshot!.currency,
        rateSnapshot: snapshot!,
      };
    });
    const result = buildGroupReservationDraft({
      propertyId, groupName, arrival, departure, contactName, contactPhone,
      payerScope,
      ...(payerScope === "group" ? { groupPayerName: groupPayerName.trim(), groupPayerContact: groupPayerContact.trim() } : {}),
      rooms: roomDrafts, source: "direct",
    });
    if (!result.ok) {
      const messages: Record<string, string> = {
        missingDetails: ar ? "أكمل اسم المجموعة ومسؤول التواصل." : "Enter the group name and primary contact.",
        invalidDates: ar ? "تواريخ الإقامة غير صالحة." : "The stay dates are invalid.",
        emptyGroup: ar ? "أضف غرفة واحدة على الأقل." : "Add at least one room.",
        invalidOccupancy: ar ? "راجع أعداد النزلاء وتوزيعهم." : "Review guest counts and assignments.",
        missingGuestDetails: ar ? "أدخل اسم كل نزيل." : "Enter a name for every guest.",
        duplicateGuest: ar ? "هناك نزيل مكرر بين الغرف." : "A guest is assigned more than once.",
        missingPayer: ar ? "حدد جهة السداد لكل الغرف." : "Assign a payer for every room.",
        invalidQuote: ar ? "بيانات السعر غير صالحة." : "The price snapshot is invalid.",
      };
      setDraftError(messages[result.reason] ?? (ar ? "تعذر التحقق من المسودة." : "The draft could not be validated."));
      setReviewed(false);
      setDraftSummary(null);
      return;
    }
    const billing = buildGroupBillingPreview(result.draft);
    if (!billing.ok) {
      const billingMessages: Record<string, string> = {
        invalid_group: ar ? "بيانات المجموعة غير صالحة لخطة الفوترة." : "Group data is invalid for billing.",
        missing_room_quote: ar ? "هناك غرفة بدون عرض سعر معتمد." : "A room is missing a validated quote.",
        currency_mismatch: ar ? "لا يمكن دمج غرف بعملات مختلفة في خطة فوترة واحدة." : "Rooms with different currencies cannot share one billing plan.",
        invalid_amount: ar ? "إجمالي الفوترة غير صالح أو يتجاوز الحدود الآمنة." : "Billing total is invalid or exceeds safe numeric limits.",
        inconsistent_payer: ar ? "بيانات جهة السداد غير متسقة." : "Payer details are inconsistent.",
      };
      setDraftError(billingMessages[billing.reason] ?? (ar ? "تعذر تجهيز خطة الفوترة." : "Could not prepare the billing plan."));
      setReviewed(false); setDraftSummary(null); return;
    }
    if (!allocation.ok) return;
    const allocationByRequest = new Map(allocation.allocations.map(({ requestIndex, room }) => [requestIndex, room.id]));
    setDraftSummary({
      groupName: result.draft.groupName,
      contactName: result.draft.contactName,
      guestCount: result.guestCount,
      roomCount: result.roomCount,
      roomSubtotalPiasters: result.draft.rooms.reduce((sum, room) => sum + (room.rateSnapshot?.subtotalPiasters ?? 0), 0),
      payerScope: result.draft.payerScope,
      ...(result.draft.groupPayerName ? { groupPayerName: result.draft.groupPayerName } : {}),
      rooms: result.draft.rooms.map((room, requestIndex) => ({
        requestIndex,
        roomTypeId: room.roomTypeId,
        physicalRoomId: allocationByRequest.get(requestIndex) ?? "",
        adults: room.adults,
        children: room.children,
        guests: room.assignedGuests.map(({ displayName, occupantType, profileId }) => ({ displayName, occupantType, ...(profileId ? { profileId } : {}) })),
        payerName: result.draft.payerScope === "group" ? result.draft.groupPayerName ?? "" : room.payerName ?? "",
        ratePlanName: room.rateSnapshot?.ratePlanName ?? "",
        rateSnapshot: room.rateSnapshot!,
      })),
    });
    setReviewedSourceKey(reviewSourceKey);
    reviewSequence.current += 1;
    setPayerReviewId(reviewInstance + ":" + reviewSequence.current);
    setReviewedDraft(result.draft);
    setReviewed(true);
  };
  const currentSavedDraft = findReviewedGroupDraft(savedDrafts, { propertyId, currency, sourceKey: reviewedSourceKey, editingId: editingDraftId });
  const alreadySaved = Boolean(currentSavedDraft);
  const confirmGroup = () => {
    if (!canConfirm || !reviewIsCurrent || !reviewedDraft || !draftSummary || !payerReviewId || !currentSavedDraft) return;
    const groupId = currentSavedDraft.id;
    const scope = { propertyId, currency, reviewKey: payerReviewId };
    const accountIdByPayerId: Record<string, string> = {};
    for (const room of reviewedDraft.rooms) {
      const accountId = readGroupPayerAccountLink(payerAccountLinks, scope, room.payerId, eligibleReceivableAccounts);
      if (accountId) accountIdByPayerId[room.payerId] = accountId;
    }
    const now = new Date();
    const result = buildGroupConfirmationPreview({
      groupId, draft: reviewedDraft, propertyId, currency, role: previewRole,
      businessDate: getPropertyLocalDate(now, property?.timeZone), now: now.toISOString(),
      reviewedRoomIds: draftSummary.rooms.map((room) => room.physicalRoomId),
      reservations, folios, roomStates, roomTypes, ratePlans,
      guestProfileIds: selectableProfiles.map((profile) => profile.id),
      accounts: eligibleReceivableAccounts, accountIdByPayerId,
    });
    if (!result.ok) {
      const errors: Record<Extract<GroupConfirmationResult, { ok: false }>["reason"], [string, string]> = {
        forbidden: ["ليس لديك صلاحية تأكيد المجموعة.", "You cannot confirm this group."],
        invalid_group: ["مسودة المجموعة غير صالحة.", "The group draft is invalid."],
        wrong_property: ["المجموعة تخص عقارًا آخر.", "The group belongs to another property."],
        invalid_dates: ["راجع تواريخ الإقامة وتاريخ تشغيل الفندق.", "Review the stay dates and property business date."],
        invalid_currency: ["عملة المجموعة غير صالحة.", "The group currency is invalid."],
        duplicate_group: ["تم تأكيد هذه المجموعة من قبل.", "This group is already confirmed."],
        stale_allocation: ["تغيرت إتاحة الغرف أو جاهزيتها؛ أعد المراجعة.", "Room availability or readiness changed; review again."],
        stale_quote: ["تغيرت خطة الأسعار؛ أعد المراجعة.", "The rate changed; review again."],
        invalid_profile: ["راجع ملفات النزلاء المرتبطة.", "Review linked guest profiles."],
        invalid_account: ["راجع حسابات جهات السداد.", "Review payer accounts."],
      };
      setDraftError(errors[result.reason][ar ? 0 : 1]);
      setConfirmationNotice("");
      return;
    }
    setReservations((current) => current.some((item) => item.groupPreview?.id === groupId) ? current : [...result.reservations, ...current]);
    setFolios((current) => current.some((item) => result.folios.some((folio) => folio.id === item.id && folio.propertyId === item.propertyId)) ? current : [...result.folios, ...current]);
    setSavedDrafts((current) => current.filter((item) => item.id !== groupId));
    setEditingDraftId(null);
    invalidate();
    setConfirmationNotice(ar ? "تم تأكيد المجموعة محليًا وفتح حساب مستقل لكل غرفة. لا يوجد حجز أو تحصيل حقيقي." : "Group confirmed locally with a separate blank folio per room. No live booking or payment was made.");
  };
  const saveGroupDraft = () => {
    if (!reviewIsCurrent || !draftSummary || !reviewedDraft || !reviewedSourceKey || alreadySaved) return;
    const existing = savedDrafts.find((item) => item.id === editingDraftId && item.propertyId === propertyId && item.currency === currency);
    const id = existing?.id ?? createUniqueGroupReservationPreviewId();
    const draft = { id, createdAt: existing?.createdAt ?? new Date().toISOString(), sourceKey: reviewedSourceKey, propertyId, arrival, departure, currency, summary: draftSummary, sourceDraft: reviewedDraft };
    setSavedDrafts((current) => upsertLocalGroupDraft(current, propertyId, draft));
    setEditingDraftId(id);
    setDraftError("");
  };
  const reopenSavedDraft = (saved: SavedGroupDraft) => {
    if (saved.propertyId !== propertyId || saved.currency !== currency) return;
    setEditingDraftId(saved.id);
    onStayDatesChange(saved.arrival, saved.departure);
    const source = saved.sourceDraft;
    setGroupName(source.groupName);
    setContactName(source.contactName);
    setContactPhone(source.contactPhone ?? "");
    setPayerScope(source.payerScope);
    setGroupPayerName(source.groupPayerName ?? "");
    setGroupPayerContact(source.groupPayerContact ?? "");
    setRooms(source.rooms.map((room, index) => ({
      id: index + 1,
      roomTypeId: room.roomTypeId,
      adults: room.adults,
      children: room.children,
      guests: room.assignedGuests.map((guest) => guest.displayName),
      guestProfileIds: room.assignedGuests.map((guest) => guest.profileId ?? null),
      payerMode: room.payerId.startsWith("EXTERNAL-PAYER-ROOM-") ? "external" : "guest",
      externalPayer: room.payerName ?? "",
      ratePlanId: room.ratePlanId ?? "",
    })));
    setReviewed(false);
    setDraftSummary(null);
    setReviewedSourceKey(null);
    setReviewedDraft(null);
    setDraftError("");
    setDistinctNameConfirmations(new Set());
  };
  const canReopenSavedDraft = (saved: SavedGroupDraft) => saved.propertyId === propertyId && saved.currency === currency;
  const startNewDraft = () => {
    setEditingDraftId(null);
    setGroupName(""); setContactName(""); setContactPhone(""); setPayerScope("room"); setGroupPayerName(""); setGroupPayerContact("");
    setRooms([{ id: 1, roomTypeId: roomTypes[0]?.id ?? "", adults: 2, children: 0, guests: ["", ""], guestProfileIds: [null, null], payerMode: "guest", externalPayer: "", ratePlanId: "" }]);
    invalidate(); setConfirmationNotice("");
  };
  const deleteSavedDraft = (id: string) => {
    setSavedDrafts((current) => current.filter((item) => item.id !== id));
    if (editingDraftId === id) startNewDraft();
  };
  const allRoomsQuoted = rooms.every((room) => Boolean(quoteForRoom(room)));
  const canReview = allocationReady && allGuestsNamed && payerReady && duplicateNamesReviewed && profileAssignmentsValid && allRoomsQuoted;

  return <section data-testid="group-reservation-builder" className="overflow-hidden rounded-xl border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
      <div><h2 className="text-sm font-semibold">{ar ? "حجز جماعي / عدة غرف" : "Group reservation / multiple rooms"}</h2>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "وزّع النزلاء وحدد خطة أسعار مستقلة لكل غرفة، ثم راجع مسؤول السداد." : "Assign guests and select an independent rate plan for each room before reviewing payer responsibility."}</p></div>
      <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground">{ar ? "مسودة محلية فقط" : "Local draft only"}</span><button type="button" onClick={startNewDraft} className="min-h-9 rounded-md border px-3 text-xs font-medium">{ar ? "مسودة جديدة" : "New group draft"}</button></div>
    </div>
    {editingDraftId && <p data-testid="editing-group-draft" className="border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">{ar ? "تعديل مسودة محفوظة" : "Editing saved draft"} · {editingDraftId}</p>}
    <div className="grid gap-3 p-4 sm:grid-cols-2">
      <label className="block text-xs font-medium text-muted-foreground">{ar ? "اسم المجموعة" : "Group name"}
        <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={groupName} onChange={(event) => { setGroupName(event.target.value); invalidate(); }} placeholder={ar ? "مثال: وفد مؤتمر" : "e.g. Conference delegation"} />
      </label>
      <label className="block text-xs font-medium text-muted-foreground">{ar ? "مسؤول التواصل" : "Primary contact"}
        <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={contactName} onChange={(event) => { setContactName(event.target.value); invalidate(); }} placeholder={ar ? "اسم منسق المجموعة" : "Group coordinator"} />
      </label>
      <label className="block text-xs font-medium text-muted-foreground sm:col-span-2">{ar ? "هاتف مسؤول التواصل (اختياري)" : "Contact phone (optional)"}
        <input type="tel" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={contactPhone} onChange={(event) => { setContactPhone(event.target.value); invalidate(); }} placeholder="+20 ..." />
      </label>
    </div>
    <div className="space-y-3 px-4 pb-4">
      {rooms.map((room, index) => <article key={room.id} className="rounded-lg border p-3">
        <div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold"><BedDouble className="size-4 text-muted-foreground" />{ar ? "الغرفة المطلوبة" : "Requested room"} {index + 1}</div>
        <button type="button" onClick={() => removeRoom(room.id)} disabled={rooms.length === 1} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted disabled:opacity-40"><Trash2 className="size-3.5" />{ar ? "حذف" : "Remove"}</button></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs text-muted-foreground">{ar ? "نوع الغرفة" : "Room type"}
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm text-foreground" aria-label={ar ? "نوع الغرفة" : "Room type"} value={room.roomTypeId} onChange={(event) => updateRoom(room.id, { roomTypeId: event.target.value })}>
              {roomTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
            </select>
          </label>
          <label className="block text-xs text-muted-foreground">{ar ? "البالغون" : "Adults"}
            <input type="number" min={1} max={10} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={room.adults} onChange={(event) => updateRoom(room.id, { adults: Number(event.target.value) })} />
          </label>
          <label className="block text-xs text-muted-foreground">{ar ? "الأطفال" : "Children"}
            <input type="number" min={0} max={10} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={room.children} onChange={(event) => updateRoom(room.id, { children: Number(event.target.value) })} />
          </label>
        </div>
        <div className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">{ar ? "خطة أسعار الغرفة" : "Room rate plan"}
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm text-foreground" aria-label={ar ? "خطة أسعار الغرفة" : "Room rate plan"} value={room.ratePlanId} onChange={(event) => updateRoom(room.id, { ratePlanId: event.target.value })}>
              <option value="">{ar ? "اختر خطة منشورة لهذه الغرفة" : "Select a published plan for this room"}</option>
              {plansForRoom(room.roomTypeId).map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.currency}</option>)}
            </select>
          </label>
          <div className="rounded-lg bg-muted/30 p-2 text-xs"><p className="text-muted-foreground">{ar ? "معاينة سعر الغرفة" : "Room quote preview"}</p>{quoteForRoom(room) ? <><p className="mt-1 font-semibold tabular-nums">{quoteForRoom(room)!.subtotalPiasters.toLocaleString()} {currency}</p><p className="mt-1 text-muted-foreground">{quoteForRoom(room)!.nightlyRates.length} {ar ? "ليالٍ · بوحدة العملة الصغرى" : "nights · minor currency units"}</p></> : <p className="mt-1 text-muted-foreground">{ar ? "لا يوجد عرض سعر صالح. اختر خطة منشورة مكتملة ومطابقة." : "No valid quote. Select a complete matching published plan."}</p>}</div>
        </div>
        <div className="mt-4 space-y-2 border-t pt-3">
          <p className="flex items-center gap-2 text-xs font-semibold"><UserRound className="size-4" />{ar ? "بيانات النزلاء" : "Guest details"}</p>
          {room.guests.map((name, guestIndex) => <div key={guestIndex} className="space-y-1.5">
            <label className="block text-xs text-muted-foreground">
              {ar ? (guestIndex < room.adults ? "اسم البالغ" : "اسم الطفل") : (guestIndex < room.adults ? "Adult guest" : "Child guest")} {guestIndex + 1}
              <select className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm text-foreground" value={room.guestProfileIds[guestIndex] ?? ""} onChange={(event) => {
                const profileId = event.target.value || null;
                const profile = selectableProfiles.find((candidate) => candidate.id === profileId);
                updateRoom(room.id, {
                  guestProfileIds: room.guestProfileIds.map((value, i) => i === guestIndex ? profileId : value),
                  guests: room.guests.map((value, i) => i === guestIndex ? (profile?.displayName ?? value) : value),
                });
              }}>
                <option value="">{ar ? "إدخال اسم يدوي / بدون ملف" : "Enter manually / no profile"}</option>
                {selectableProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName}</option>)}
              </select>
            </label>
            <input className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={name} onChange={(event) => updateRoom(room.id, {
              guests: room.guests.map((value, i) => i === guestIndex ? event.target.value : value),
              guestProfileIds: room.guestProfileIds.map((value, i) => i === guestIndex ? null : value),
            })} placeholder={ar ? "الاسم الكامل" : "Full name"} />
            {room.guestProfileIds[guestIndex] && <p className="text-[11px] text-muted-foreground">{ar ? "مرتبط بملف نزيل موجود في هذا العقار (معاينة مؤقتة)." : "Linked to an existing guest profile in this property (temporary preview)."}</p>}
          </div>)}
          {!room.guests.length && <p className="text-xs text-destructive">{ar ? "أدخل عدد نزلاء صحيحًا." : "Enter a valid guest count."}</p>}
        </div>
        {payerScope === "room" && <div className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">{ar ? "جهة سداد الغرفة" : "Room payer"}
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm text-foreground" value={room.payerMode} onChange={(event) => updateRoom(room.id, { payerMode: event.target.value as "guest" | "external" })}>
              <option value="guest">{ar ? "النزيل الأول في الغرفة" : "First guest in this room"}</option>
              <option value="external">{ar ? "شخص / جهة خارجية" : "External person / organization"}</option>
            </select>
          </label>
          {room.payerMode === "external" && <label className="block text-xs text-muted-foreground">{ar ? "اسم جهة السداد الخارجية" : "External payer name"}
            <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={room.externalPayer} onChange={(event) => updateRoom(room.id, { externalPayer: event.target.value })} placeholder={ar ? "الاسم أو اسم الشركة" : "Person or company name"} />
          </label>}
        </div>}
      </article>)}
      {!profileAssignmentsValid && <p role="alert" className="mx-4 mb-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{ar ? "يوجد ملف نزيل مكرر أو ملف لا يتبع العقار الحالي. اختر ملفًا مختلفًا أو أزل الربط قبل المتابعة." : "A guest profile is assigned more than once or does not belong to the active property. Choose a different profile or clear the stale link before continuing."}</p>}\n      {duplicateNameCandidates.length > 0 && <div className="mx-4 mb-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
        <p className="text-xs font-semibold">{ar ? "مراجعة أسماء متشابهة" : "Matching names need review"}</p>
        <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{ar ? "التطابق في الاسم مجرد تنبيه للمراجعة، وليس دليلًا أن النزلاء نفس الشخص. لا يتم دمج أي ملفات." : "A matching name is only a review signal, not proof that guests are the same person. No profiles are merged."}</p>
        <div className="mt-3 space-y-3">
          {duplicateNameCandidates.map((candidate) => <label key={candidate.key} className="flex items-start gap-2 rounded-md border bg-background p-2.5 text-xs">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={distinctNameConfirmations.has(candidate.key)} onChange={(event) => {
              const checked = event.target.checked;
              setDistinctNameConfirmations((current) => {
                const next = new Set(current);
                if (checked) next.add(candidate.key);
                else next.delete(candidate.key);
                return next;
              });
              setReviewed(false); setDraftSummary(null); setDraftError("");
            }} />
            <span className="min-w-0">
              <strong>{candidate.displayName}</strong>
              <span className="mt-1 block text-muted-foreground">{candidate.entries.map((entry) => (ar ? "الغرفة " : "Room ") + entry.roomNumber + " · " + (ar ? (entry.guestIndex < (rooms.find((room) => room.id === entry.roomId)?.adults ?? 0) ? "بالغ" : "طفل") : (entry.guestIndex < (rooms.find((room) => room.id === entry.roomId)?.adults ?? 0) ? "Adult" : "Child"))).join(" / ")}</span>
              <span className="mt-1 block">{ar ? "أؤكد بعد المراجعة أن هذه أسماء لأشخاص مختلفين." : "I confirm after review that these names belong to different people."}</span>
            </span>
          </label>)}
        </div>
      </div>}
      <button type="button" onClick={addRoom} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 text-sm font-medium hover:bg-muted/40"><Plus className="size-4" />{ar ? "إضافة غرفة للمجموعة" : "Add room to group"}</button>
    </div>
    <div className="mx-4 mb-4 rounded-lg border p-3">
      <p className="flex items-center gap-2 text-xs font-semibold"><CreditCard className="size-4" />{ar ? "مسؤولية السداد" : "Payment responsibility"}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="flex min-h-10 items-center gap-2 rounded-lg border p-2 text-xs"><input type="radio" name="group-payer-scope" checked={payerScope === "group"} onChange={() => { setPayerScope("group"); invalidate(); }} />{ar ? "جهة واحدة مسؤولة عن المجموعة كلها" : "One payer for the whole group"}</label>
        <label className="flex min-h-10 items-center gap-2 rounded-lg border p-2 text-xs"><input type="radio" name="group-payer-scope" checked={payerScope === "room"} onChange={() => { setPayerScope("room"); invalidate(); }} />{ar ? "جهة سداد مستقلة لكل غرفة" : "Separate payer per room"}</label>
      </div>
      {payerScope === "group" && <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-muted-foreground">{ar ? "اسم جهة السداد للمجموعة" : "Group payer name"}
          <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={groupPayerName} onChange={(event) => { setGroupPayerName(event.target.value); invalidate(); }} />
        </label>
        <label className="block text-xs text-muted-foreground">{ar ? "وسيلة التواصل" : "Payer contact"}
          <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={groupPayerContact} onChange={(event) => { setGroupPayerContact(event.target.value); invalidate(); }} placeholder={ar ? "هاتف أو بريد إلكتروني" : "Phone or email"} />
        </label>
      </div>}
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{ar ? "اختيار جهة السداد هنا يحدد المسؤولية فقط، ولا يعني تقسيم الفاتورة أو تسجيل تحصيل. بيانات الدافع هنا مرجعية مؤقتة حتى ربط ملفات العملاء والشركات." : "This assigns responsibility only; it does not split a bill or record a payment. Payer references remain draft-only until guest and company records are connected."}</p>
    </div>
    <div className="mx-4 mb-4 rounded-lg bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2 text-muted-foreground"><Users className="size-4" />{ar ? "إجمالي المجموعة" : "Group total"}</span><strong>{rooms.length} {ar ? "غرف" : "rooms"} · {totalGuests} {ar ? "نزلاء" : "guests"}</strong></div>
      <p className="mt-2 text-xs text-muted-foreground">{arrival} → {departure}</p>
      {allocation.ok ? <div className="mt-3 space-y-1.5">{allocation.allocations.map(({ requestIndex, room: assigned }) => <div key={requestIndex} className="flex items-center justify-between gap-2 text-xs"><span>{ar ? "الغرفة المطلوبة" : "Request"} {requestIndex + 1}</span><strong>{assigned.id}</strong></div>)}</div> : <p role="alert" className="mt-3 text-xs text-destructive">{allocation.reason === "unavailable" ? (ar ? "لا يمكن تخصيص كل الغرف المطلوبة من المخزون الجاهز والمتاح." : "The complete group cannot be allocated from ready available inventory.") : allocation.reason === "invalidGuests" ? (ar ? "راجع أعداد النزلاء وسعة كل نوع غرفة." : "Check guest counts and room-type occupancy limits.") : (ar ? "راجع عدد الغرف وتواريخ الإقامة." : "Check the room count and stay dates.")}</p>}
      {draftError && <p role="alert" className="mt-3 text-xs text-destructive">{draftError}</p>}
    </div>
    <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{ar ? "معاينة مسودة فقط. لا تنشئ حجوزات أو Folios أو تحصيلات ولا تحتفظ بالغرف." : "Draft preview only. It creates no reservations, folios or payments and does not hold inventory."}</p>
      <button type="button" disabled={!canReview} onClick={reviewGroup} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">{ar ? "مراجعة المجموعة والأسعار" : "Review group & rates"}</button>
    </div>
    {reviewIsStale && <p role="alert" className="border-t bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300">{ar ? "تغيرت بيانات الغرف أو الحجوزات أو الأسعار أو بيانات المجموعة بعد المراجعة. الملخص السابق لم يعد صالحًا؛ أعد المراجعة قبل المتابعة." : "Room, reservation, rate or group data changed after review. The previous summary is stale; review the group again before continuing."}</p>}
    {reviewIsCurrent && draftSummary && <div role="status" className="space-y-3 border-t bg-muted/20 p-4 text-xs">
      <div>
        <p className="font-semibold">{ar ? "مراجعة تفاصيل المجموعة" : "Review group details"}</p>
        <p className="mt-1 text-muted-foreground">{draftSummary.groupName} · {draftSummary.contactName} · {draftSummary.roomCount} {ar ? "غرف" : "rooms"} · {draftSummary.guestCount} {ar ? "نزلاء" : "guests"}</p>
        <p className="mt-1 text-muted-foreground">{arrival} → {departure} · {draftSummary.payerScope === "group" ? (ar ? "دافع المجموعة" : "Group payer") + ": " + (draftSummary.groupPayerName ?? "") : (ar ? "دافع مستقل لكل غرفة" : "Separate payer per room")}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3"><span className="font-semibold">{ar ? "إجمالي أسعار الغرف قبل الضرائب والرسوم" : "Room subtotal before taxes and fees"}</span><strong className="tabular-nums">{draftSummary.roomSubtotalPiasters.toLocaleString()} {currency}</strong></div>
      <div className="grid gap-2 sm:grid-cols-2">
        {draftSummary.rooms.map((room) => <article key={room.requestIndex} className="rounded-lg border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span>{ar ? "الغرفة المطلوبة" : "Requested room"} {room.requestIndex + 1}</span>
            <span>{ar ? "الوحدة المخصصة" : "Allocated unit"}: {room.physicalRoomId}</span>
          </div>
          <p className="mt-1 text-muted-foreground">{roomTypes.find((type) => type.id === room.roomTypeId)?.label ?? room.roomTypeId} · {room.adults} {ar ? "بالغ" : "adults"} · {room.children} {ar ? "طفل" : "children"}</p>
          <div className="mt-2 rounded-md bg-muted/30 p-2"><p className="font-medium">{room.ratePlanName}</p><p className="mt-1 tabular-nums">{room.rateSnapshot.subtotalPiasters.toLocaleString()} {room.rateSnapshot.currency}</p><div className="mt-1 flex flex-wrap gap-1">{room.rateSnapshot.nightlyRates.map((night) => <span key={night.date} className="rounded border bg-background px-1.5 py-1 text-[10px]">{night.date}: {night.amountPiasters.toLocaleString()}</span>)}</div></div>
          <div className="mt-2 space-y-1">
            {room.guests.map((guest, guestIndex) => <p key={guestIndex}>{guest.displayName} <span className="text-muted-foreground">({guest.occupantType === "adult" ? (ar ? "بالغ" : "Adult") : (ar ? "طفل" : "Child")})</span></p>)}
          </div>
          <p className="mt-2 border-t pt-2 text-muted-foreground">{ar ? "جهة السداد" : "Payer"}: {room.payerName}</p>
        </article>)}
      </div>
      {reviewedDraft && payerReviewId && (() => {
        const payerLinkScope = { propertyId, currency, reviewKey: payerReviewId };
        const billing = buildGroupBillingPreview(reviewedDraft);
        if (!billing.ok) return <p role="alert" className="text-destructive">{ar ? "خطة الفوترة غير صالحة؛ أعد مراجعة المجموعة." : "Billing plan is invalid; review the group again."}</p>;
        return <div className="space-y-2 rounded-lg border border-dashed p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{ar ? "خطة الفوترة والتحويل للحسابات المدينة" : "Billing plan & receivables handoff"}</p><Badge variant="outline">{ar ? "بانتظار Folios وربط الحساب" : "Awaiting folios & account link"}</Badge></div>
          <p className="text-muted-foreground">{billing.preview.invoiceCount} {ar ? "فواتير مخططة (فاتورة لكل غرفة)" : "planned invoices (one per room)"} · {ar ? "الإجمالي" : "Total"}: <strong className="text-foreground tabular-nums">{billing.preview.totalMinor.toLocaleString()} {billing.preview.currency}</strong></p>
          {billing.preview.invoices.map((invoice) => <div key={JSON.stringify([invoice.payerId, invoice.roomIndexes])} className="grid gap-2 rounded-md bg-muted/30 p-2 sm:grid-cols-[1fr_auto] sm:items-center"><div><span>{invoice.payerName} · {ar ? "الغرفة" : "Room"} {invoice.roomIndexes.map((index) => index + 1).join(", ")}</span><label className="mt-2 block text-[11px] text-muted-foreground">{ar ? "ربط بحساب العميل في الحسابات المدينة" : "Map to receivables customer account"}</label><select aria-label={ar ? "حساب العميل لجهة السداد " + invoice.payerName : "Receivables account for " + invoice.payerName} className="mt-1 min-h-9 w-full rounded-md border bg-background px-2 text-xs" value={readGroupPayerAccountLink(payerAccountLinks, payerLinkScope, invoice.payerId, eligibleReceivableAccounts)} onChange={(event) => { const accountId = event.target.value; setPayerAccountLinks((current) => writeGroupPayerAccountLink(current, payerLinkScope, invoice.payerId, accountId, eligibleReceivableAccounts)); }}><option value="">{ar ? "اختر حسابًا معتمدًا" : "Select an approved account"}</option>{eligibleReceivableAccounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></div><strong className="tabular-nums">{invoice.amountMinor.toLocaleString()} {invoice.currency}</strong></div>)}
          <p className="text-[11px] leading-5 text-muted-foreground">{ar ? "الخطة تُبقي فاتورة مستقلة لكل غرفة. اختيار الحساب يخص هذه المراجعة المحلية فقط؛ عند إعادة المراجعة اختر الحساب من جديد. لم يتم إنشاء أي فاتورة أو تحويل مالي." : "The plan keeps one invoice per room. Account links belong to this local review only; select the accounts again after a new review. No invoice or financial transfer has been created."}</p>
        </div>;
      })()}
      <p className="text-muted-foreground">{ar ? "هذه مراجعة لمسودة محلية فقط؛ لم يتم حفظ أي بيانات أو إنشاء حجز فعلي أو حجز مخزون." : "This is a local draft review only; no server data, live reservation or inventory hold has been created."}</p>
      {alreadySaved && <div className="space-y-2 rounded-lg border bg-card p-3">
        <p className="font-medium">{ar ? "تأكيد المجموعة — معاينة محلية" : "Confirm group — local preview"}</p>
        <p className="text-muted-foreground">{ar ? "يُعاد فحص الغرف والأسعار، ثم تُنشأ حجوزات محلية وحسابات فارغة لكل غرفة. لن تُرحّل رسوم أو مدفوعات أو فواتير تلقائيًا." : "Rooms and prices are revalidated, then one local reservation and blank folio are created per room. No charges, payments or invoices are posted automatically."}</p>
        {!canConfirm && <p role="status" className="text-muted-foreground">{ar ? "صلاحية تأكيد الحجوزات مطلوبة." : "Reservation management permission required."}</p>}
        <button type="button" disabled={!canConfirm} onClick={confirmGroup} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">{ar ? "تأكيد المجموعة وفتح الحسابات محليًا" : "Confirm group & open folios locally"}</button>
      </div>}
      <button type="button" onClick={saveGroupDraft} disabled={!reviewIsCurrent || alreadySaved} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">{alreadySaved ? (ar ? "المسودة محفوظة بالفعل" : "Draft already saved") : ar ? "حفظ مسودة المجموعة محليًا" : "Save local group draft"}</button>
    </div>}
    {confirmationNotice && <p role="status" className="border-t bg-muted/20 p-4 text-sm">{confirmationNotice}</p>}
    {groupIds.length > 0 && <div data-testid="group-confirmed-review" className="space-y-3 border-t p-4">
      <h3 className="text-sm font-semibold">{ar ? "مراجعة حجوزات وحسابات المجموعات المحلية" : "Local group reservation & folio review"}</h3>
      <p className="text-xs text-muted-foreground">{ar ? "تعرض هذه القائمة الحالة المشتركة الحالية. أسعار الغرف المتفق عليها لا تُعد مبالغ مرحلة، ولا توجد فواتير مدينة تلقائية." : "This list reflects the current shared preview state. Quoted rates are not posted charges, and no receivable invoices are created automatically."}</p>
      {groupIds.map((id) => {
        const members = confirmedGroups.filter((item) => item.groupPreview?.id === id).sort((a, b) => a.groupPreview!.roomIndex - b.groupPreview!.roomIndex);
        return <article key={id} className="space-y-2 rounded-lg border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{members[0]?.groupPreview?.name}</strong><Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge></div>
          <p className="text-xs text-muted-foreground">{id} · {members.length} {ar ? "غرف" : "rooms"}</p>
          <div className="grid gap-2 sm:grid-cols-2">{members.map((member) => {
            const folio = folios.find((item) => item.propertyId === propertyId && item.reservationId === member.id && item.id === member.folioId);
            const account = eligibleReceivableAccounts.find((item) => item.id === member.groupPreview?.receivableAccountId);
            const totals = folio ? getFolioTotals(folio) : null;
            return <div key={member.id} className="space-y-1 rounded-md bg-muted/30 p-3 text-xs">
              <p className="font-medium">{member.guestName} · {member.roomIds.join(", ")}</p>
              <p className="break-all text-muted-foreground">{member.id}</p>
              <p>{ar ? "الحالة" : "Status"}: {member.status === "confirmed" ? (ar ? "مؤكد محليًا" : "Confirmed locally") : member.status}</p>
              <p>{ar ? "جهة السداد" : "Payer"}: {member.payerName}</p>
              {member.groupPreview?.receivableAccountId && <p>{account ? account.name : (ar ? "الحساب المرتبط لم يعد متاحًا" : "Linked account is no longer available")}</p>}
              <p>{ar ? "السعر المتفق عليه" : "Captured room quote"}: {member.rateSnapshot ? formatMinorUnits(member.rateSnapshot.subtotalPiasters, currency, ar ? "ar" : "en") : "—"}</p>
              {folio && totals && canAccess("folios") ? <><p>{ar ? "الرصيد المرحل المستحق" : "Posted balance due"}: {formatMinorUnits(totals.balanceDuePiasters, folio.currency, ar ? "ar" : "en")}</p><Link to="/folios" search={{ folioId: folio.id }} className="block break-all font-medium text-primary hover:underline">{ar ? "فتح الحساب" : "Open folio"} · {folio.id}</Link></> : <p className="text-muted-foreground">{!canAccess("folios") ? (ar ? "صلاحية الحسابات مطلوبة" : "Folio permission required") : (ar ? "الحساب غير موجود؛ راجع الربط" : "Folio missing; review linkage")}</p>}
            </div>;
          })}</div>
          {members.some((member) => member.status === "confirmed") && <div className="space-y-2 rounded-md border p-3 text-xs">
            <p className="font-medium">{ar ? "إلغاء غرف المجموعة — معاينة" : "Cancel group rooms — preview"}</p>
            <p className="text-muted-foreground">{ar ? "الإلغاء يحرر تخصيص الغرف المؤكدة محليًا فقط. لا يحذف الرسوم أو يحول الأموال؛ الغرف التي بدأت إقامتها لا تُلغى من هنا." : "Cancellation releases confirmed room allocations locally only. No charges are erased or money moved; in-house stays cannot be cancelled here."}</p>
            {members.filter((member) => member.status === "confirmed").map((member) => <label key={member.id} className="flex items-center gap-2"><input type="checkbox" disabled={!canConfirm} checked={(cancelSelections[id] ?? []).includes(member.id)} onChange={(event) => { const checked = event.target.checked; setCancelSelections((current) => ({ ...current, [id]: checked ? [...(current[id] ?? []), member.id] : (current[id] ?? []).filter((value) => value !== member.id) })); }} />{member.guestName} · {member.roomIds.join(", ")}</label>)}
            <label className="block space-y-1"><span>{ar ? "سبب الإلغاء" : "Cancellation reason"}</span><input className="h-10 w-full rounded-md border bg-background px-3" value={cancelReasons[id] ?? ""} onChange={(event) => setCancelReasons((current) => ({ ...current, [id]: event.target.value }))} /></label>
            <div className="flex flex-wrap gap-2"><button type="button" disabled={!canConfirm || !activeEmployeeId.trim() || !(cancelReasons[id] ?? "").trim() || !(cancelSelections[id] ?? []).length} onClick={() => cancelGroupRooms(id, cancelSelections[id] ?? [])} className="min-h-10 rounded-md border px-3 font-medium disabled:opacity-40">{ar ? "إلغاء الغرف المختارة" : "Cancel selected rooms"}</button><button type="button" disabled={!canConfirm || !activeEmployeeId.trim() || !(cancelReasons[id] ?? "").trim() || members.some((member) => member.status !== "confirmed" && member.status !== "cancelled")} onClick={() => cancelGroupRooms(id, members.filter((member) => member.status === "confirmed").map((member) => member.id))} className="min-h-10 rounded-md border px-3 font-medium disabled:opacity-40">{ar ? "إلغاء كل الغرف المتبقية" : "Cancel all remaining rooms"}</button></div>
            {!activeEmployeeId.trim() && <p className="text-muted-foreground">{ar ? "اختر موظفًا نشطًا لتنفيذ الإلغاء." : "Select an active staff actor before cancellation."}</p>}
          </div>}
          {cancelNotice[id] && <p role="status" className="text-xs text-muted-foreground">{cancelNotice[id]}</p>}
          {members.some((member) => member.status === "cancelled") && canAccess("folios") && <Link to="/folios" search={{ folioId: members.find((member) => member.status === "cancelled")?.folioId }} className="block text-xs font-medium text-primary hover:underline">{ar ? "مراجعة الفواتير والاسترداد في الحسابات المدينة" : "Review invoices and refunds in receivables"}</Link>}
          <Link to="/stay-operations" className="text-xs font-medium text-primary hover:underline">{ar ? "فتح دورة الحجز والإقامة" : "Open reservation-to-stay workspace"}</Link>
        </article>;
      })}
    </div>}
    {savedDrafts.length > 0 && <div className="space-y-2 border-t p-4"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{ar ? "مسودات المجموعات المحفوظة في هذه الجلسة" : "Group drafts saved in this session"}</p><span className="text-xs text-muted-foreground">{savedDrafts.length}</span></div>{savedDrafts.map((draft) => <article key={draft.id} className="space-y-3 rounded-lg border p-3 text-xs"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{draft.summary.groupName}</p><p className="mt-1 text-muted-foreground">{draft.id} · {new Date(draft.createdAt).toLocaleString(ar ? "ar-EG" : "en-GB")}</p><p className="mt-1 text-muted-foreground">{draft.propertyId} · {draft.arrival} → {draft.departure} · {draft.summary.roomCount} {ar ? "غرف" : "rooms"} · {draft.summary.guestCount} {ar ? "نزلاء" : "guests"}</p><p className="mt-1 font-medium tabular-nums">{draft.summary.roomSubtotalPiasters.toLocaleString()} {draft.currency} · {ar ? "قبل الضرائب والرسوم" : "before taxes & fees"}</p></div><div className="flex items-center gap-2"><span className="rounded-full border px-2 py-1 text-muted-foreground">{ar ? "مسودة محلية" : "Local draft"}</span><button type="button" onClick={() => reopenSavedDraft(draft)} disabled={!canReopenSavedDraft(draft)} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-primary hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40" title={!canReopenSavedDraft(draft) ? (ar ? "المسودة تخص عقارًا أو عملة مختلفة" : "Draft belongs to a different property or currency") : undefined}>{ar ? "فتح للتعديل" : "Reopen to edit"}</button><button type="button" onClick={() => deleteSavedDraft(draft.id)} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-muted-foreground hover:bg-muted" aria-label={ar ? "حذف المسودة" : "Delete draft"}><Trash2 className="size-3.5" /><span>{ar ? "حذف" : "Delete"}</span></button></div></div><details className="rounded-md bg-muted/30 p-3"><summary className="cursor-pointer font-medium">{ar ? "تفاصيل الغرف والنزلاء والأسعار" : "Room, guest and rate details"}</summary><div className="mt-3 grid gap-2 sm:grid-cols-2">{draft.summary.rooms.map((room) => <div key={room.requestIndex} className="rounded-md border bg-card p-3"><p className="font-semibold">{ar ? "الغرفة" : "Room"} {room.requestIndex + 1} · {room.physicalRoomId}</p><p className="mt-1 text-muted-foreground">{roomTypes.find((type) => type.id === room.roomTypeId)?.label ?? room.roomTypeId} · {room.adults} {ar ? "بالغ" : "adults"} · {room.children} {ar ? "طفل" : "children"}</p><p className="mt-1 font-medium">{room.ratePlanName} · {room.rateSnapshot.subtotalPiasters.toLocaleString()} {draft.currency}</p><p className="mt-1 text-muted-foreground">{ar ? "جهة السداد" : "Payer"}: {room.payerName}</p><div className="mt-2 space-y-1 border-t pt-2">{room.guests.map((guest, guestIndex) => <p key={guestIndex}>{guest.displayName} <span className="text-muted-foreground">({guest.occupantType === "adult" ? (ar ? "بالغ" : "Adult") : (ar ? "طفل" : "Child")})</span></p>)}</div><div className="mt-2 flex flex-wrap gap-1 border-t pt-2">{room.rateSnapshot.nightlyRates.map((night) => <span key={night.date} className="rounded border bg-muted/30 px-1.5 py-1">{night.date}: {night.amountPiasters.toLocaleString()}</span>)}</div></div>)}</div><p className="mt-2 text-muted-foreground">{ar ? "المسودة محفوظة في معاينة العقار أثناء التنقل؛ تحديث الصفحة أو تغيير العقار يمسح الجلسة المحلية." : "Saved in the current property preview across navigation. Refreshing the page or switching property clears the local session."}</p></details></article>)}</div>}
    {!allGuestsNamed && <p className="px-4 pb-3 text-[11px] text-muted-foreground">{ar ? "أكمل أسماء جميع النزلاء قبل اعتماد مراجعة المسودة." : "Enter every guest name before reviewing the draft."}</p>}
  </section>;
}
