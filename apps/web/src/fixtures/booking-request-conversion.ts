import { createEmptyFolioForReservation, type FolioRecord } from "@/fixtures/folio-simulation";
import { validatePublicStayRequestAllocation, type ReservationRateSnapshot, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";
import type { PublicBookingRequest } from "@/providers/booking-request-preview-provider";
import { calculateStayQuote, ratePlanCoversStay, type QuoteChargeRule, type RatePlanDraft } from "@/fixtures/revenue-management";
import { getCurrencyMetadata } from "@/fixtures/money";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";

export type PublicBookingConversionResult =
  | { ok: true; reservation: StayReservation; folio: FolioRecord }
  | { ok: false; reason: "not_ready" | "wrong_property" | "already_converted" | "multi_room" | "invalid_request" | "invalid_rate_plan" | "stale_quote" | "unavailable" | "missing_currency" };

/** Creates an inquiry reservation and an empty folio; it never confirms payment or invents charges. */
export function buildPublicBookingConversion(input: {
  request: PublicBookingRequest;
  propertyId: string;
  currency: string;
  reservations: readonly StayReservation[];
  folios?: readonly FolioRecord[];
  roomStates: readonly StayRoomState[];
  roomTypes: readonly { id: string; maxOccupancy: number; baseOccupancy?: number }[];
  ratePlans?: readonly RatePlanDraft[];
  chargePolicy?: { currency: string; taxes: QuoteChargeRule[] | null; fees: QuoteChargeRule[] | null } | null;
  now?: string;
}): PublicBookingConversionResult {
  const { request, propertyId, currency, reservations, roomStates, roomTypes } = input;
  if (request.status !== "ready") return { ok: false, reason: "not_ready" };
  if (!propertyId || request.propertyId !== propertyId || request.kind !== "stay") return { ok: false, reason: "wrong_property" };
  const reservationId = "RSV-WEB-" + encodeURIComponent(request.id);
  const expectedFolioId = "FOL-" + reservationId;
  if (reservations.some((item) => item.sourceRequestId === request.id || item.id === reservationId)
    || input.folios?.some((folio) => folio.propertyId === propertyId
      && (folio.id === expectedFolioId || folio.reservationId === reservationId))) {
    return { ok: false, reason: "already_converted" };
  }
  if (!currency.trim() || !getCurrencyMetadata(currency)) return { ok: false, reason: "missing_currency" };
  const email = request.email.trim();
  if (!request.id.trim() || request.id !== request.id.trim() || request.id.length > 120
    || request.guestName.trim().length < 2 || request.phone.trim().length < 3
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !request.arrival || !request.departure || (request.rooms?.length ?? 0) !== 1) {
    return { ok: false, reason: (request.rooms?.length ?? 0) > 1 ? "multi_room" : "invalid_request" };
  }
  if (request.roomRatePlans && request.roomRatePlans.length > 1) return { ok: false, reason: "invalid_rate_plan" };

  const requestedRoom = request.rooms![0]!;
  if (!Array.isArray(requestedRoom.childAges) || requestedRoom.childAges.length !== requestedRoom.children
    || requestedRoom.childAges.some((age) => !Number.isInteger(age) || age < 0 || age > 17)) {
    return { ok: false, reason: "invalid_request" };
  }
  if (request.extraIds?.length && request.extraIds.some((id) => !id.trim())) return { ok: false, reason: "invalid_request" };

  const allocation = validatePublicStayRequestAllocation({
    request, reservations, roomStates, roomTypes,
  });
  if (!allocation.ok) {
    return { ok: false, reason: allocation.reason === "alreadyConverted" ? "already_converted" : allocation.reason === "multiRoom" ? "multi_room" : allocation.reason === "notStay" || allocation.reason === "invalidDates" || allocation.reason === "invalidGuests" ? "invalid_request" : "unavailable" };
  }

  const guestCount = requestedRoom.adults + requestedRoom.children;
  const at = input.now ?? new Date().toISOString();
  try {
    if (new Date(at).toISOString() !== at) return { ok: false, reason: "invalid_request" };
  } catch {
    return { ok: false, reason: "invalid_request" };
  }
  const requestedPlan = request.roomRatePlans?.length === 1
    ? input.ratePlans?.find((plan) => plan.id === request.roomRatePlans![0]!.ratePlanId)
    : undefined;
  const roomType = roomTypes.find((item) => item.id === requestedRoom.roomTypeId);
  let rateSnapshot: ReservationRateSnapshot | null = null;
  if (request.roomRatePlans?.length === 1) {
    const selected = request.roomRatePlans[0]!;
    if (!requestedPlan || selected.roomTypeId !== requestedRoom.roomTypeId
      || requestedPlan.propertyId !== propertyId || requestedPlan.roomTypeId !== requestedRoom.roomTypeId
      || requestedPlan.currency !== currency || requestedPlan.status !== "published"
      || selected.mealPlanId !== requestedPlan.mealPlanId
      || selected.refundable !== requestedPlan.refundable
      || selected.cancellationDeadlineHours !== requestedPlan.cancellationDeadlineHours
      || selected.depositPiasters !== requestedPlan.depositPiasters
      || !roomType || !Number.isSafeInteger(roomType.baseOccupancy) || roomType.baseOccupancy! < 1
      || !ratePlanCoversStay(requestedPlan, request.arrival!, request.departure!)) {
      return { ok: false, reason: "invalid_rate_plan" };
    }
    rateSnapshot = buildReservationRateSnapshot({
      propertyId, propertyCurrency: currency, roomTypeId: requestedRoom.roomTypeId,
      arrival: request.arrival!, departure: request.departure!, adults: requestedRoom.adults,
      children: requestedRoom.children, baseOccupancy: roomType.baseOccupancy!,
      ratePlan: requestedPlan, capturedAt: at,
    });
    if (!rateSnapshot) return { ok: false, reason: "invalid_rate_plan" };
  }
  if (request.quoteSnapshot) {
    const submitted = request.quoteSnapshot;
    const policy = input.chargePolicy;
    const currentQuote = requestedPlan && roomType && policy ? calculateStayQuote({
      propertyId, propertyCurrency: currency, chargePolicyCurrency: policy.currency,
      arrival: request.arrival!, departure: request.departure!,
      rooms: [{ roomTypeId: requestedRoom.roomTypeId, adults: requestedRoom.adults, children: requestedRoom.children,
        childAges: [...requestedRoom.childAges], baseOccupancy: roomType.baseOccupancy ?? 0,
        maxOccupancy: roomType.maxOccupancy, ratePlan: requestedPlan }],
      taxes: policy.taxes, fees: policy.fees,
    }) : null;
    const canonicalCaptureTime = (() => {
      try { return new Date(submitted.capturedAt).toISOString() === submitted.capturedAt; }
      catch { return false; }
    })();
    const submittedNightlyRatesValid = Array.isArray(submitted.nightlyRatesPiasters) && submitted.nightlyRatesPiasters.length > 0
      && submitted.nightlyRatesPiasters.every((amount) => Number.isSafeInteger(amount) && amount > 0);
    const submittedAmountsValid = Number.isSafeInteger(submitted.roomSubtotalPiasters) && submitted.roomSubtotalPiasters > 0
      && Number.isSafeInteger(submitted.taxesPiasters) && submitted.taxesPiasters >= 0
      && Number.isSafeInteger(submitted.feesPiasters) && submitted.feesPiasters >= 0
      && Number.isSafeInteger(submitted.totalPiasters)
      && submitted.totalPiasters === submitted.roomSubtotalPiasters + submitted.taxesPiasters + submitted.feesPiasters;
    if (submitted.version !== 1 || submitted.currency !== currency || submitted.arrival !== request.arrival
      || submitted.departure !== request.departure || !canonicalCaptureTime || !submittedNightlyRatesValid || !submittedAmountsValid
      || !rateSnapshot || rateSnapshot.ratePlanId !== submitted.ratePlanId
      || rateSnapshot.nightlyRates.length !== submitted.nightlyRatesPiasters.length
      || rateSnapshot.nightlyRates.some((night, index) => night.amountPiasters !== submitted.nightlyRatesPiasters[index])
      || rateSnapshot.subtotalPiasters !== submitted.roomSubtotalPiasters
      || !currentQuote?.complete || currentQuote.subtotalPiasters !== submitted.roomSubtotalPiasters
      || currentQuote.taxesPiasters !== submitted.taxesPiasters || currentQuote.feesPiasters !== submitted.feesPiasters
      || currentQuote.totalPiasters !== submitted.totalPiasters) {
      return { ok: false, reason: "stale_quote" };
    }
  }
  const reservation: StayReservation = {
    id: reservationId,
    guestName: request.guestName.trim(),
    phone: request.phone.trim(),
    ...(request.email.trim() ? { guestEmail: request.email.trim() } : {}),
    guestCount,
    adults: requestedRoom.adults,
    children: requestedRoom.children,
    childAges: [...requestedRoom.childAges],
    guestSpecialRequests: request.specialRequests.trim(),
    ...(request.extraIds?.length ? { requestedExtraIds: [...request.extraIds] } : {}),
    ...(request.extras?.length ? { requestedExtras: [...request.extras] } : {}),
    requestedPaymentPreference: request.paymentPreference,
    roomTypeId: requestedRoom.roomTypeId,
    roomIds: [allocation.room.id],
    arrival: request.arrival!,
    departure: request.departure!,
    source: "website",
    sourceRequestId: request.id,
    status: "inquiry",
    payerKind: "guest",
    payerName: request.guestName.trim(),
    paymentState: "unpaid",
    folioBalance: 0,
    identityReviewed: false,
    ...(rateSnapshot ? { selectedRatePlanId: rateSnapshot.ratePlanId, rateSnapshot } : {}),
    ...(request.quoteSnapshot ? { publicQuoteSnapshot: { ...request.quoteSnapshot } } : {}),
    events: [{ id: "EV-" + request.id, at, action: "Public website request converted to an inquiry reservation — no confirmation or payment recorded" }],
  };
  const folio = createEmptyFolioForReservation({
    propertyId, currency, reservationId, guestName: reservation.guestName,
    arrival: reservation.arrival, departure: reservation.departure,
  });
  reservation.folioId = folio.id;
  return { ok: true, reservation, folio };
}
