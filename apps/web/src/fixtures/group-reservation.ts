import { countNights } from "@/fixtures/reservation-simulation";
import type { ReservationRateSnapshot } from "@/fixtures/stay-operations";

export type GroupPayerScope = "group" | "room";

/** Serializes every source that can change a reviewed group preview. */
export function createGroupReservationReviewFingerprint(source: unknown): string {
  return JSON.stringify(source) ?? "";
}

function isCanonicalIsoTimestamp(value: string): boolean {
  const timestamp = new Date(value);
  return Number.isFinite(timestamp.getTime()) && timestamp.toISOString() === value;
}
export interface GroupReservationGuestDraft {
  draftId: string;
  displayName: string;
  profileId?: string;
  occupantType: "adult" | "child";
}

export interface GroupReservationRoomDraft {
  roomTypeId: string;
  adults: number;
  children: number;
  assignedGuests: GroupReservationGuestDraft[];
  payerScope: GroupPayerScope;
  payerId: string;
  payerName?: string;
  payerContact?: string;
  ratePlanId?: string;
  /** Captured room-type occupancy basis used to resolve this room's quote. */
  baseOccupancy?: number;
  quotedAmountMinor?: number;
  currency?: string;
  /** Immutable room-specific rate capture; never shared across group rooms. */
  rateSnapshot?: ReservationRateSnapshot;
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
  | { ok: false; reason: "missingDetails" | "invalidDates" | "emptyGroup" | "invalidOccupancy" | "missingGuestDetails" | "duplicateGuest" | "missingPayer" | "invalidQuote" };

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

  if (input.payerScope !== "group" && input.payerScope !== "room") return { ok: false, reason: "missingPayer" };
  if (input.payerScope === "group" && (!input.groupPayerName?.trim() || !input.groupPayerContact?.trim())) {
    return { ok: false, reason: "missingPayer" };
  }

  const guestIds = new Set<string>();
  const guestProfileIds = new Set<string>();
  let sharedGroupPayerId: string | null = null;
  let guestCount = 0;
  let quoteCurrency: string | null = null;
  let quotedGroupTotal = 0;
  for (const room of input.rooms) {
    if (!room.roomTypeId.trim() || !Number.isSafeInteger(room.adults) || !Number.isSafeInteger(room.children)
      || room.adults < 1 || room.children < 0 || !Number.isSafeInteger(room.adults + room.children) || room.assignedGuests.length !== room.adults + room.children
      || room.assignedGuests.filter((guest) => guest.occupantType === "adult").length !== room.adults
      || room.assignedGuests.filter((guest) => guest.occupantType === "child").length !== room.children) {
      return { ok: false, reason: "invalidOccupancy" };
    }
    for (const guest of room.assignedGuests) {
      if (!guest.draftId.trim() || guestIds.has(guest.draftId)) return { ok: false, reason: "duplicateGuest" };
      if (!guest.displayName.trim()) return { ok: false, reason: "missingGuestDetails" };
      if (guest.profileId !== undefined) {
        const profileId = guest.profileId.trim();
        if (!profileId || guestProfileIds.has(profileId)) return { ok: false, reason: "duplicateGuest" };
        guestProfileIds.add(profileId);
      }
      guestIds.add(guest.draftId);
    }
    if (!room.payerId.trim() || room.payerScope !== input.payerScope) return { ok: false, reason: "missingPayer" };
    if (input.payerScope === "group") {
      if (room.payerName?.trim() !== input.groupPayerName?.trim()
        || room.payerContact?.trim() !== input.groupPayerContact?.trim()
        || (sharedGroupPayerId !== null && room.payerId !== sharedGroupPayerId)) {
        return { ok: false, reason: "missingPayer" };
      }
      sharedGroupPayerId = room.payerId;
    }
    if (room.quotedAmountMinor !== undefined
      && (!Number.isSafeInteger(room.quotedAmountMinor) || room.quotedAmountMinor < 0)) {
      return { ok: false, reason: "invalidQuote" };
    }
    if (room.currency && !/^[A-Z]{3}$/.test(room.currency)) return { ok: false, reason: "invalidQuote" };
    if (room.rateSnapshot) {
      const snapshot = room.rateSnapshot;
      if (quoteCurrency !== null && quoteCurrency !== snapshot.currency) return { ok: false, reason: "invalidQuote" };
      quoteCurrency = snapshot.currency;
      quotedGroupTotal += snapshot.subtotalPiasters;
      if (!Number.isSafeInteger(quotedGroupTotal)) return { ok: false, reason: "invalidQuote" };
      const expectedNights = countNights(input.arrival, input.departure);
      const arrivalEpoch = Date.parse(input.arrival + "T00:00:00Z");
      const nightlyTotal = snapshot.nightlyRates.reduce((sum, night) => sum + night.amountPiasters, 0);
      const nightlyDatesMatch = snapshot.nightlyRates.every((night, index) =>
        night.date === new Date(arrivalEpoch + index * 86_400_000).toISOString().slice(0, 10),
      );
      if (!room.ratePlanId || room.ratePlanId !== snapshot.ratePlanId || room.currency !== snapshot.currency || room.roomTypeId !== snapshot.roomTypeId || snapshot.propertyId !== input.propertyId || snapshot.version !== 1 || snapshot.arrival !== input.arrival || snapshot.departure !== input.departure || snapshot.adults !== room.adults || snapshot.children !== room.children || !Number.isSafeInteger(snapshot.baseOccupancy) || snapshot.baseOccupancy < 1 || room.baseOccupancy !== snapshot.baseOccupancy || !snapshot.ratePlanName.trim() || !isCanonicalIsoTimestamp(snapshot.capturedAt) || room.quotedAmountMinor !== snapshot.subtotalPiasters || !Number.isSafeInteger(snapshot.subtotalPiasters) || snapshot.subtotalPiasters <= 0 || !Number.isSafeInteger(nightlyTotal) || snapshot.nightlyRates.length !== expectedNights || !nightlyDatesMatch || snapshot.nightlyRates.some((night) => !Number.isSafeInteger(night.amountPiasters) || night.amountPiasters <= 0) || nightlyTotal !== snapshot.subtotalPiasters) return { ok: false, reason: "invalidQuote" };
    }
    guestCount += room.adults + room.children;
  }

  return {
    ok: true,
    draft: {
      ...input,
      groupName: input.groupName.trim(),
      contactName: input.contactName.trim(),
      rooms: input.rooms.map((room) => ({
        ...room,
        ...(room.rateSnapshot ? { rateSnapshot: { ...room.rateSnapshot, nightlyRates: room.rateSnapshot.nightlyRates.map((night) => ({ ...night })) } } : {}),
        assignedGuests: room.assignedGuests.map((guest) => ({ ...guest, displayName: guest.displayName.trim() })),
      })),
    },
    guestCount,
    roomCount: input.rooms.length,
  };
}


/** Generates an independent local group reference even across component remounts and equal clocks. */
export function createUniqueGroupReservationPreviewId(): string {
  return "GRP-DRAFT-" + crypto.randomUUID();
}

/** Deterministic timestamp/sequence reference retained for legacy preview fixtures. */
export function createGroupReservationPreviewId(timestamp: number, sequence: number): string {
  if (!Number.isSafeInteger(timestamp) || timestamp < 0 || !Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("A non-negative timestamp and positive safe sequence are required.");
  }
  return "GRP-DRAFT-" + timestamp.toString(36).toUpperCase() + "-" + sequence.toString(36).toUpperCase();
}


export interface GroupBillingInvoicePlan {
  payerId: string;
  payerName: string;
  roomIndexes: number[];
  amountMinor: number;
  currency: string;
}
export interface GroupBillingPreview {
  propertyId: string;
  groupName: string;
  currency: string;
  totalMinor: number;
  invoiceCount: number;
  invoices: GroupBillingInvoicePlan[];
  status: "awaiting_folios_and_account_link";
}

/**
 * Produces a billing handoff plan from immutable room quotes.
 * It deliberately does not create AR invoices: actual receivables require posted folios and a mapped account.
 */
export function buildGroupBillingPreview(input: GroupReservationDraft):
  | { ok: true; preview: GroupBillingPreview }
  | { ok: false; reason: "invalid_group" | "missing_room_quote" | "currency_mismatch" | "invalid_amount" | "inconsistent_payer" } {
  const validated = buildGroupReservationDraft(input);
  if (!validated.ok) return { ok: false, reason: "invalid_group" };
  const invoices: GroupBillingInvoicePlan[] = [];
  const payerNames = new Map<string, string>();
  let currency: string | null = null;
  let totalMinor = 0;
  for (const [index, room] of validated.draft.rooms.entries()) {
    const amount = room.rateSnapshot?.subtotalPiasters ?? room.quotedAmountMinor;
    const roomCurrency = room.rateSnapshot?.currency ?? room.currency;
    if (amount === undefined || !Number.isSafeInteger(amount) || amount <= 0) return { ok: false, reason: "missing_room_quote" };
    if (!roomCurrency || !/^[A-Z]{3}$/.test(roomCurrency)) return { ok: false, reason: "currency_mismatch" };
    if (currency !== null && currency !== roomCurrency) return { ok: false, reason: "currency_mismatch" };
    currency = roomCurrency;
    if (!Number.isSafeInteger(totalMinor + amount)) return { ok: false, reason: "invalid_amount" };
    totalMinor += amount;
    const payerName = room.payerName?.trim() || validated.draft.groupPayerName?.trim() || "";
    const previousPayerName = payerNames.get(room.payerId);
    if (previousPayerName !== undefined && previousPayerName !== payerName) return { ok: false, reason: "inconsistent_payer" };
    payerNames.set(room.payerId, payerName);
    // Receivables are currently folio-scoped, so retain one planned invoice per room.
    // A shared payer is grouped by account in the customer statement, not merged across folios.
    invoices.push({ payerId: room.payerId, payerName, roomIndexes: [index], amountMinor: amount, currency: roomCurrency });
  }
  if (!currency || !Number.isSafeInteger(totalMinor) || totalMinor <= 0) return { ok: false, reason: "invalid_amount" };
  return { ok: true, preview: {
    propertyId: validated.draft.propertyId, groupName: validated.draft.groupName, currency,
    totalMinor, invoiceCount: invoices.length, invoices,
    status: "awaiting_folios_and_account_link",
  } };
}
