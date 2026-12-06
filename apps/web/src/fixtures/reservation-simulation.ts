import { createPropertyStructureFixture } from "@/fixtures/property-structure";

const propertyStructure = createPropertyStructureFixture();

export const SAMPLE_RESERVATION_BLOCKS = [
  { reservationId: "RSV-SAMPLE-01", roomId: "0102", checkIn: "2026-12-01", checkOut: "2026-12-03" },
  { reservationId: "RSV-SAMPLE-02", roomId: "A101", checkIn: "2026-12-02", checkOut: "2026-12-04" },
] as const;

/** Illustrative nightly amounts only; the published rate-plan service is the quote source. */
export const SAMPLE_NIGHTLY_RATES: Record<string, number> = {
  "RT-STD-K": 1800,
  "RT-DLX-T": 2200,
  "RT-DLX-K": 2450,
  "RT-SUITE": 4200,
};

export const SAMPLE_STAY_RESTRICTIONS = {
  minimumNights: 1,
  maximumNights: 14,
} as const;

function parseCalendarDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(value + "T00:00:00.000Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) return null;
  return timestamp;
}

export function isValidCalendarDate(value: string): boolean {
  return parseCalendarDate(value) !== null;
}

/** New reservations may start today or later in the property's business calendar, never in the past. */
export function isBookingArrivalAllowed(input: { arrival: string; businessDate: string }): boolean {
  return isValidCalendarDate(input.arrival)
    && isValidCalendarDate(input.businessDate)
    && input.arrival >= input.businessDate;
}

export function countNights(checkIn: string, checkOut: string): number {
  const start = parseCalendarDate(checkIn);
  const end = parseCalendarDate(checkOut);
  if (start === null || end === null || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

/** Hotel stays use [arrival, departure): checkout day does not consume the room night. */
export function datesOverlap(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
): boolean {
  if ([firstStart, firstEnd, secondStart, secondEnd].some((value) => !isValidCalendarDate(value))) return false;
  return firstStart < secondEnd && secondStart < firstEnd;
}

const roomTypes = propertyStructure.categories.map((category) => ({
  id: category.id,
  name: category.name,
  baseOccupancy: category.baseCapacity,
  maxOccupancy: category.maxCapacity,
  beds: { ar: category.bedConfiguration, en: category.bedConfiguration },
  amenities: category.amenities,
  sampleCount: propertyStructure.units.filter((unit) => unit.categoryId === category.id).length,
}));

const rooms = propertyStructure.units.map((unit) => ({
  id: unit.code,
  buildingId: unit.buildingId ?? "",
  floor: unit.floor ?? 0,
  roomTypeId: unit.categoryId,
  occupancy: unit.inventory !== "active" ? "blocked" as const : unit.occupancy === "occupied" ? "occupied" as const : "vacant" as const,
  housekeeping: unit.housekeeping === "inProgress" ? "in_progress" as const : unit.housekeeping === "notApplicable" ? "inspection" as const : unit.housekeeping,
  maintenance: unit.maintenance === "outOfOrder" ? "out_of_order" as const : unit.maintenance === "notApplicable" ? "reported" as const : unit.maintenance,
  maxOccupancy: unit.capacity,
}));

export function findSampleAvailableRooms(input: {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}) {
  const roomType = roomTypes.find((item) => item.id === input.roomTypeId);
  const nights = countNights(input.checkIn, input.checkOut);
  if (!roomType || nights < SAMPLE_STAY_RESTRICTIONS.minimumNights || nights > SAMPLE_STAY_RESTRICTIONS.maximumNights) return [];
  if (input.adults < 1 || input.children < 0 || input.adults + input.children > roomType.maxOccupancy) return [];

  return rooms.filter((room) => {
    if (room.roomTypeId !== input.roomTypeId) return false;
    if (room.occupancy !== "vacant" || room.housekeeping !== "clean" || room.maintenance !== "clear") return false;
    return !SAMPLE_RESERVATION_BLOCKS.some((block) =>
      block.roomId === room.id && datesOverlap(input.checkIn, input.checkOut, block.checkIn, block.checkOut),
    );
  });
}

export type PayerDetails = { sameAsPrimaryGuest: boolean; payerType: "individual" | "company"; payerName: string; payerContact: string };
export function validatePayerDetails(payer: PayerDetails): string[] {
  if (payer.sameAsPrimaryGuest) return [];
  const errors: string[] = [];
  if (!payer.payerName.trim()) errors.push("payer_name_required");
  if (!payer.payerContact.trim()) errors.push("payer_contact_required");
  return errors;
}
