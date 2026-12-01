/**
 * Application boundary for the reservation booking journey.
 * These adapters are fixture-backed previews until the Reservations API is approved.
 */
export { countNights, validatePayerDetails } from "@/fixtures/reservation-simulation";
export { calculateRatePlanQuote, ratePlanCoversStay, type RatePlanDraft } from "@/fixtures/revenue-management";
export { getCurrencyMetadata } from "@/fixtures/money";
export { hasOperationalPreview } from "@/fixtures/properties";
export { listPropertyStayRequests } from "@/fixtures/booking-request-workflow";
export { buildPublicBookingConversion } from "@/fixtures/booking-request-conversion";
