import { calculateRatePlanQuote, type RatePlanDraft } from "@/fixtures/revenue-management";

export interface ReservationRateSnapshot {
  version: 1;
  propertyId: string;
  ratePlanId: string;
  ratePlanName: string;
  currency: string;
  roomTypeId: string;
  arrival: string;
  departure: string;
  adults: number;
  children: number;
  baseOccupancy: number;
  nightlyRates: { date: string; amountPiasters: number }[];
  subtotalPiasters: number;
  capturedAt: string;
}

/**
 * Captures an immutable, serializable room-rate quote for a reservation.
 * Taxes, fees, discounts and deposits are excluded because they require
 * separately configured commercial policies and must not be inferred here.
 */
export function buildReservationRateSnapshot(input: {
  propertyId: string;
  propertyCurrency: string;
  roomTypeId: string;
  arrival: string;
  departure: string;
  adults: number;
  children: number;
  baseOccupancy: number;
  ratePlan: RatePlanDraft;
  capturedAt?: string;
}): ReservationRateSnapshot | null {
  const { ratePlan } = input;
  if (ratePlan.propertyId !== input.propertyId ||
      ratePlan.roomTypeId !== input.roomTypeId ||
      ratePlan.currency !== input.propertyCurrency ||
      ratePlan.status !== "published") return null;

  const quote = calculateRatePlanQuote(ratePlan, {
    arrival: input.arrival,
    departure: input.departure,
    adults: input.adults,
    children: input.children,
    baseOccupancy: input.baseOccupancy,
  });
  if (quote.errors.length || quote.subtotalPiasters === null) return null;

  const start = Date.parse(input.arrival + "T00:00:00Z");
  const nightlyRates = quote.nightlyRatesPiasters.map((amountPiasters, index) => ({
    date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
    amountPiasters,
  }));
  if (nightlyRates.length === 0 || nightlyRates.some((night) => !Number.isSafeInteger(night.amountPiasters) || night.amountPiasters <= 0)) return null;

  return {
    version: 1,
    propertyId: input.propertyId,
    ratePlanId: ratePlan.id,
    ratePlanName: ratePlan.name,
    currency: input.propertyCurrency,
    roomTypeId: input.roomTypeId,
    arrival: input.arrival,
    departure: input.departure,
    adults: input.adults,
    children: input.children,
    baseOccupancy: input.baseOccupancy,
    nightlyRates,
    subtotalPiasters: quote.subtotalPiasters,
    capturedAt: input.capturedAt ?? new Date().toISOString(),
  };
}
