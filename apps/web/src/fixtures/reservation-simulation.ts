import { sampleRoomTypes, sampleRooms } from "@/fixtures/property-catalog";

export const SAMPLE_RESERVATION_BLOCKS = [
  { reservationId: "RSV-SAMPLE-01", roomId: "0102", checkIn: "2026-12-01", checkOut: "2026-12-03" },
  { reservationId: "RSV-SAMPLE-02", roomId: "A101", checkIn: "2026-12-02", checkOut: "2026-12-04" },
] as const;

/** Clearly illustrative nightly amounts; not approved commercial rates or a quote. */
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

export function countNights(checkIn: string, checkOut: string): number {
  const start = Date.parse(checkIn + "T00:00:00Z");
  const end = Date.parse(checkOut + "T00:00:00Z");
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

/** Hotel stays use [arrival, departure): checkout day does not consume the room night. */
export function datesOverlap(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
): boolean {
  return firstStart < secondEnd && secondStart < firstEnd;
}

export function findSampleAvailableRooms(input: {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}) {
  const roomType = sampleRoomTypes.find((item) => item.id === input.roomTypeId);
  const nights = countNights(input.checkIn, input.checkOut);
  if (!roomType || nights < SAMPLE_STAY_RESTRICTIONS.minimumNights || nights > SAMPLE_STAY_RESTRICTIONS.maximumNights) return [];
  if (input.adults < 1 || input.children < 0 || input.adults + input.children > roomType.maxOccupancy) return [];

  return sampleRooms.filter((room) => {
    if (room.roomTypeId !== input.roomTypeId) return false;
    if (room.occupancy === "blocked" || room.housekeeping !== "clean" || room.maintenance !== "clear") return false;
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
