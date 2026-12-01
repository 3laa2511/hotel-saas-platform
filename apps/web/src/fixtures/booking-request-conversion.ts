import { createEmptyFolioForReservation, type FolioRecord } from "@/fixtures/folio-simulation";
import { validatePublicStayRequestAllocation, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";
import type { PublicBookingRequest } from "@/providers/booking-request-preview-provider";
import type { RatePlanDraft } from "@/fixtures/revenue-management";
import { buildReservationRateSnapshot } from "@/services/reservation-quote";

export type PublicBookingConversionResult =
  | { ok: true; reservation: StayReservation; folio: FolioRecord }
  | { ok: false; reason: "not_ready" | "wrong_property" | "already_converted" | "multi_room" | "invalid_request" | "unavailable" | "missing_currency" };

/** Creates an inquiry reservation and an empty folio; it never confirms payment or invents charges. */
export function buildPublicBookingConversion(input: {
  request: PublicBookingRequest;
  propertyId: string;
  currency: string;
  reservations: readonly StayReservation[];
  roomStates: readonly StayRoomState[];
  roomTypes: readonly { id: string; maxOccupancy: number; baseOccupancy?: number }[];
  ratePlans?: readonly RatePlanDraft[];
  now?: string;
}): PublicBookingConversionResult {
  const { request, propertyId, currency, reservations, roomStates, roomTypes } = input;
  if (request.status !== "ready") return { ok: false, reason: "not_ready" };
  if (!propertyId || request.propertyId !== propertyId || request.kind !== "stay") return { ok: false, reason: "wrong_property" };
  if (reservations.some((item) => item.sourceRequestId === request.id)) return { ok: false, reason: "already_converted" };
  if (!currency.trim()) return { ok: false, reason: "missing_currency" };
  if ((request.rooms?.length ?? 0) !== 1) return { ok: false, reason: "multi_room" };

  const allocation = validatePublicStayRequestAllocation({
    request, reservations, roomStates, roomTypes,
  });
  if (!allocation.ok) {
    return { ok: false, reason: allocation.reason === "alreadyConverted" ? "already_converted" : allocation.reason === "multiRoom" ? "multi_room" : allocation.reason === "notStay" || allocation.reason === "invalidDates" || allocation.reason === "invalidGuests" ? "invalid_request" : "unavailable" };
  }

  const requestedRoom = request.rooms![0]!;
  const guestCount = requestedRoom.adults + requestedRoom.children;
  const reservationId = "RSV-WEB-" + request.id.replace(/[^a-zA-Z0-9-]/g, "-");
  const at = input.now ?? new Date().toISOString();
  const requestedPlan = request.roomRatePlans?.length === 1
    ? input.ratePlans?.find((plan) => plan.id === request.roomRatePlans![0]!.ratePlanId)
    : undefined;
  const roomType = roomTypes.find((item) => item.id === requestedRoom.roomTypeId);
  const rateSnapshot = requestedPlan && roomType?.baseOccupancy
    ? buildReservationRateSnapshot({
        propertyId, propertyCurrency: currency, roomTypeId: requestedRoom.roomTypeId,
        arrival: request.arrival!, departure: request.departure!, adults: requestedRoom.adults,
        children: requestedRoom.children, baseOccupancy: roomType.baseOccupancy,
        ratePlan: requestedPlan, capturedAt: at,
      })
    : null;
  const reservation: StayReservation = {
    id: reservationId,
    guestName: request.guestName.trim(),
    phone: request.phone.trim(),
    ...(request.email.trim() ? { guestEmail: request.email.trim() } : {}),
    guestCount,
    adults: requestedRoom.adults,
    children: requestedRoom.children,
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
    events: [{ id: "EV-" + request.id, at, action: "Public website request converted to an inquiry reservation — no confirmation or payment recorded" }],
  };
  const folio = createEmptyFolioForReservation({
    propertyId, currency, reservationId, guestName: reservation.guestName,
    arrival: reservation.arrival, departure: reservation.departure,
  });
  reservation.folioId = folio.id;
  return { ok: true, reservation, folio };
}
