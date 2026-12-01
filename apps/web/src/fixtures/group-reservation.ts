import { countNights } from "@/fixtures/reservation-simulation";

export type GroupPayerScope = "group" | "room";
export interface GroupReservationRoomDraft {
  roomTypeId: string;
  adults: number;
  children: number;
  assignedGuestIds: string[];
  payerScope: GroupPayerScope;
  payerId: string;
  payerName?: string;
  payerContact?: string;
  ratePlanId?: string;
  quotedAmountMinor?: number;
  currency?: string;
}
export interface GroupReservationDraft {
  propertyId: string;
  groupName: string;
  arrival: string;
  departure: string;
  contactName: string;
  contactEmail?: string;
  contactPhone?: string;
  payerScope: GroupPayerScope;
  groupPayerName?: string;
  groupPayerContact?: string;
  rooms: GroupReservationRoomDraft[];
  source: "direct" | "corporate" | "travelAgent" | "website";
}
export type GroupReservationDraftResult =
  | { ok: true; draft: GroupReservationDraft; guestCount: number; roomCount: number }
  | { ok: false; reason: "missingDetails" | "invalidDates" | "emptyGroup" | "invalidOccupancy" | "duplicateGuest" | "missingPayer" | "invalidQuote" };

/**
 * Validates a group booking draft without creating reservations, inventory holds,
 * folios, charges, or payments. Persistence is owned by the future Reservations backend.
 */
export function buildGroupReservationDraft(input: GroupReservationDraft): GroupReservationDraftResult {
  if (!input.propertyId.trim() || !input.groupName.trim() || !input.contactName.trim()) {
    return { ok: false, reason: "missingDetails" };
  }
  if (countNights(input.arrival, input.departure) < 1) return { ok: false, reason: "invalidDates" };
  if (input.rooms.length === 0) return { ok: false, reason: "emptyGroup" };

  const guestIds = new Set<string>();
  let guestCount = 0;
  for (const room of input.rooms) {
    if (!room.roomTypeId.trim() || !Number.isInteger(room.adults) || !Number.isInteger(room.children)
      || room.adults < 1 || room.children < 0 || room.assignedGuestIds.length > room.adults + room.children) {
      return { ok: false, reason: "invalidOccupancy" };
    }
    for (const guestId of room.assignedGuestIds) {
      if (!guestId.trim() || guestIds.has(guestId)) return { ok: false, reason: "duplicateGuest" };
      guestIds.add(guestId);
    }
    if (!room.payerId.trim()) return { ok: false, reason: "missingPayer" };
    if (room.quotedAmountMinor !== undefined
      && (!Number.isSafeInteger(room.quotedAmountMinor) || room.quotedAmountMinor < 0)) {
      return { ok: false, reason: "invalidQuote" };
    }
    if (room.currency && !/^[A-Z]{3}$/.test(room.currency)) return { ok: false, reason: "invalidQuote" };
    guestCount += room.adults + room.children;
  }

  return {
    ok: true,
    draft: {
      ...input,
      groupName: input.groupName.trim(),
      contactName: input.contactName.trim(),
      rooms: input.rooms.map((room) => ({ ...room, assignedGuestIds: [...room.assignedGuestIds] })),
    },
    guestCount,
    roomCount: input.rooms.length,
  };
}
