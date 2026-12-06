/**
 * Application boundary for the reservation booking journey.
 * These adapters are fixture-backed previews until the Reservations API is approved.
 */
export { countNights, isBookingArrivalAllowed, validatePayerDetails } from "@/fixtures/reservation-simulation";
export { calculateRatePlanQuote, ratePlanCoversStay, type RatePlanDraft } from "@/fixtures/revenue-management";
export { getCurrencyMetadata } from "@/fixtures/money";
export { hasOperationalPreview } from "@/fixtures/properties";
export { listPropertyStayRequests } from "@/fixtures/booking-request-workflow";
export { buildPublicBookingConversion } from "@/fixtures/booking-request-conversion";

/** Formats a calendar date in the property's timezone, not the operator's device timezone. */
export function getPropertyLocalDate(date: Date, timeZone?: string, offsetDays = 0): string {
  const createFormatter = (zone?: string) => new Intl.DateTimeFormat("en-US", {
    ...(zone ? { timeZone: zone } : {}),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = createFormatter(timeZone).formatToParts(date);
  } catch {
    // A malformed/missing property timezone falls back to the device's local calendar.
    parts = createFormatter().formatToParts(date);
  }
  const part = (type: "year" | "month" | "day") => Number(parts.find((item) => item.type === type)?.value);
  const calendarDate = new Date(Date.UTC(part("year"), part("month") - 1, part("day") + offsetDays));
  const year = calendarDate.getUTCFullYear();
  const month = String(calendarDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(calendarDate.getUTCDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}
