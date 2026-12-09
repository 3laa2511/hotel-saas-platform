import { buildFulfilledServiceCharge, buildRoomNightCharge, calculateFolioTotals as calculateTotals, canVerifyTransfer, createManualChargeSourceReference, getPaymentPreviewStatus, validatePaymentPreview, type FolioCharge, type FolioChargeCategory, type FolioPayment, type FolioRecord, type FolioTotals, type PaymentMethod, type PayerType, type FolioReceivableAllocation } from "@/fixtures/folio-simulation";
import type { GuestServiceRequest } from "@/fixtures/guest-services";
import type { StayReservation } from "@/fixtures/stay-operations";
export type { FolioCharge, FolioChargeCategory, FolioPayment, FolioRecord, FolioTotals, PaymentMethod, PayerType };
export { canVerifyTransfer, createEmptyFolioForReservation } from "@/fixtures/folio-simulation";

/** Resolve one exact folio for a reservation; ambiguity fails closed. */
export function findReservationFolio(
 folios: readonly FolioRecord[],
 input: { propertyId: string; reservationId: string; folioId?: string },
): FolioRecord | undefined {
 const candidates = folios.filter((folio) => folio.propertyId === input.propertyId && folio.reservationId === input.reservationId);
 if (input.folioId) return candidates.find((folio) => folio.id === input.folioId);
 return candidates.length === 1 ? candidates[0] : undefined;
}
/** Generates a collision-free event identifier within one folio preview record. */
export function createFolioEventId(folio: Pick<FolioRecord, "events">): string {
 const existing = new Set(folio.events.map((event) => event.id));
 let sequence = folio.events.length + 1;
 let candidate = "FE-" + sequence;
 while (existing.has(candidate)) {
  sequence += 1;
  candidate = "FE-" + sequence;
 }
 return candidate;
}

/** Keep the linked folio's guest and stay labels aligned with a reservation without changing financial entries. */
export function synchronizeFolioWithReservation(
  folios: FolioRecord[],
  input: { propertyId: string; reservationId: string; folioId?: string; guestName: string; arrival: string; departure: string; at?: string },
): FolioRecord[] {
  const stayDates = input.arrival + " → " + input.departure;
  const candidates = folios.filter((folio) => folio.propertyId === input.propertyId && folio.reservationId === input.reservationId);
  const target = input.folioId
    ? candidates.find((folio) => folio.id === input.folioId)
    : candidates.length === 1 ? candidates[0] : undefined;
  if (!target) return folios;
  let changed = false;
  const next = folios.map((folio) => {
    // Folio IDs are only unique within a property; preserve same-ID records in other properties.
    if (folio !== target) return folio;
    const guestChanged = folio.guestName !== input.guestName;
    const datesChanged = folio.stayDates !== stayDates;
    if (!guestChanged && !datesChanged) return folio;
    changed = true;
    return {
      ...folio,
      guestName: input.guestName,
      stayDates,
      events: [...folio.events, {
        id: createFolioEventId(folio),
        at: input.at ?? new Date().toISOString(),
        action: guestChanged && datesChanged
          ? "Guest name and stay dates synchronized from reservation"
          : datesChanged ? "Stay dates synchronized from reservation" : "Guest name synchronized from reservation",
      }],
    };
  });
  return changed ? next : folios;
}

/** Replaces only the exact selected folio record; folio IDs are not globally unique across properties. */
export function replaceFolioRecord(folios: FolioRecord[], target: FolioRecord, replacement: FolioRecord): FolioRecord[] {
  let changed = false;
  const next = folios.map((folio) => {
    if (folio !== target) return folio;
    changed = true;
    return replacement;
  });
  return changed ? next : folios;
}

/** Adds a reservation lifecycle audit event to its linked folio without changing charges or payments. */
export function appendFolioReservationEvent(
  folios: FolioRecord[],
  input: { propertyId: string; reservationId: string; folioId?: string; status: string; reason?: string; at?: string },
): FolioRecord[] {
  const candidates = folios.filter((folio) => folio.propertyId === input.propertyId && folio.reservationId === input.reservationId);
  const target = input.folioId
    ? candidates.find((folio) => folio.id === input.folioId)
    : candidates.length === 1 ? candidates[0] : undefined;
  if (!target) return folios;
  let changed = false;
  const next = folios.map((folio) => {
    // Folio IDs are only unique within a property; preserve same-ID records in other properties.
    if (folio !== target) return folio;
    changed = true;
    return {
      ...folio,
      events: [...folio.events, {
        id: createFolioEventId(folio),
        at: input.at ?? new Date().toISOString(),
        action: "Reservation status changed to " + input.status,
        ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
      }],
    };
  });
  return changed ? next : folios;
}

/** Generates a payment identifier unique across folios within the property-scoped preview ledger. */
/** Generates a collision-free manual charge identifier within one folio preview record. */
export function createManualFolioChargeId(folio: Pick<FolioRecord, "charges">): string {
 const existing = new Set(folio.charges.map((charge) => charge.id));
 let sequence = folio.charges.length + 1;
 let candidate = "CH-" + String(sequence).padStart(3, "0");
 while (existing.has(candidate)) {
  sequence += 1;
  candidate = "CH-" + String(sequence).padStart(3, "0");
 }
 return candidate;
}

export function createFolioPaymentId(folio: Pick<FolioRecord, "id" | "propertyId" | "payments">): string {
 const scope = (value: string) => value.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "unknown";
 const prefix = "PAY-" + scope(folio.propertyId) + "-" + scope(folio.id) + "-";
 let sequence = folio.payments.length + 1;
 let candidate = prefix + String(sequence).padStart(3, "0");
 const existing = new Set(folio.payments.map((payment) => payment.id));
 while (existing.has(candidate)) {
  sequence += 1;
  candidate = prefix + String(sequence).padStart(3, "0");
 }
 return candidate;
}

export function getPropertyFolios(folios: readonly FolioRecord[], propertyId: string): FolioRecord[] { return folios.filter((folio) => folio.propertyId === propertyId); }
export function getFolioTotals(folio: Pick<FolioRecord, "charges" | "payments" | "receivableAllocations">): FolioTotals { return calculateTotals(folio.charges, folio.payments, folio.receivableAllocations ?? []); }
export type FolioPaymentState = "unpaid" | "partial" | "paid" | "billed_to_company" | "refunded" | "notApplicable";
/** Derives the reservation-facing payment state from its folio, never from a separate editable flag. */
export function getFolioPaymentState(folio: Pick<FolioRecord, "charges" | "payments" | "receivableAllocations">): FolioPaymentState {
 const totals = getFolioTotals(folio);
 if (totals.chargesPiasters <= 0) return "notApplicable";
 if (totals.balanceDuePiasters === 0 && totals.receivableTransferredPiasters > 0) return "billed_to_company";
 if (totals.collectedPiasters >= totals.chargesPiasters) return "paid";
 if (totals.collectedPiasters > 0 || totals.receivableTransferredPiasters > 0) return "partial";
 if (totals.refundedPiasters > 0) return "refunded";
 return "unpaid";
}

export type FolioPaymentDraftResult = { ok: true; payment: FolioPayment } | { ok: false; reason: "invalid_amount" | "exceeds_available" | "payer_required" | "reference_required" | "duplicate_reference" };
export function buildFolioPaymentDraft(input: { folio: Pick<FolioRecord, "guestName" | "payments">; id: string; method: PaymentMethod; amountPiasters: number; availablePiasters: number; payerType: PayerType; payerName: string; reference?: string; existingPayments?: readonly FolioPayment[] }): FolioPaymentDraftResult {
 const validation = validatePaymentPreview({ amountPiasters: input.amountPiasters, availablePiasters: input.availablePiasters, payerType: input.payerType, payerName: input.payerName });
 if (validation) return { ok: false, reason: validation };
 const reference = input.reference?.trim();
 if ((input.method === "bank_transfer" || input.method === "instapay_wallet") && !reference) return { ok: false, reason: "reference_required" };
 if (reference && (input.method === "bank_transfer" || input.method === "instapay_wallet") && (input.existingPayments ?? input.folio.payments).some((payment) => payment.reference?.trim().toLocaleLowerCase() === reference.toLocaleLowerCase())) return { ok: false, reason: "duplicate_reference" };
 return { ok: true, payment: { id: input.id, method: input.method, amountPiasters: input.amountPiasters, payerType: input.payerType, payerName: input.payerType === "guest" ? input.folio.guestName : input.payerName.trim(), status: getPaymentPreviewStatus(input.method), ...(reference ? { reference } : {}) } };
}
export type ManualFolioChargeDraftResult = { ok: true; charge: FolioCharge } | { ok: false; reason: "invalid_amount" | "description_required" | "discount_reason_required" | "duplicate_source" };
export function buildManualFolioChargeDraft(input: { folioId: string; existingCharges: readonly FolioCharge[]; id: string; description: string; category: FolioChargeCategory; amountPiasters: number; source?: string; reason?: string }): ManualFolioChargeDraftResult {
 if (!Number.isSafeInteger(input.amountPiasters) || input.amountPiasters <= 0) return { ok: false, reason: "invalid_amount" };
 const description = input.description.trim(); if (!description) return { ok: false, reason: "description_required" };
 const reason = input.reason?.trim(); if (input.category === "discount" && !reason) return { ok: false, reason: "discount_reason_required" };
 const sourceReference = createManualChargeSourceReference(input.folioId, input.id);
 if (input.existingCharges.some((charge) => charge.sourceReference === sourceReference)) return { ok: false, reason: "duplicate_source" };
 return { ok: true, charge: { id: input.id, description: { ar: description, en: description }, category: input.category, amountPiasters: input.category === "discount" ? -input.amountPiasters : input.amountPiasters, ...(input.source?.trim() ? { source: input.source.trim() } : {}), sourceReference, ...(reason ? { reason } : {}) } };
}
export function transitionFolioPayment(input: { payment: FolioPayment; action: "verify" | "void" | "refund"; reason?: string }): FolioPayment | null {
 const reason = input.reason?.trim();
 if (input.action === "verify") return canVerifyTransfer(input.payment) ? { ...input.payment, status: "verified_preview" } : null;
 if (!reason) return null;
 if (input.action === "refund") return input.payment.status === "received_preview" || input.payment.status === "verified_preview" ? { ...input.payment, status: "refunded_preview", reason } : null;
 if (input.payment.status !== "pending_verification") return null;
 return { ...input.payment, status: "voided_preview", reason };
}


export type ReservationRoomNightPostingResult =
 | { ok: true; charge: FolioCharge }
 | { ok: false; reason: "rate_snapshot_missing" | "rate_snapshot_mismatch" | "currency_mismatch" | "night_not_quoted" | "folio_mismatch" | "stay_not_eligible" | "unit_not_assigned" | "invalid_night_date" | "rate_not_published" | "invalid_rate" | "duplicate_source" | "service_not_fulfilled" | "service_not_chargeable" | "price_not_approved" | "invalid_price" };

/** Uses the reservation's immutable quote; it never reads the current mutable rate plan. */
export function buildReservationRoomNightCharge(input: {
 folio: FolioRecord; reservation: StayReservation; nightDate: string; physicalUnitId: string;
}): ReservationRoomNightPostingResult {
 const { folio, reservation } = input;
 const snapshot = reservation.rateSnapshot;
 if (!snapshot) return { ok: false, reason: "rate_snapshot_missing" };
 if (snapshot.roomTypeId !== reservation.roomTypeId || snapshot.arrival !== reservation.arrival || snapshot.departure !== reservation.departure)
  return { ok: false, reason: "rate_snapshot_mismatch" };
 if (folio.currency !== snapshot.currency || folio.propertyId !== snapshot.propertyId) return { ok: false, reason: "currency_mismatch" };
 const nightlyRate = snapshot.nightlyRates.find((night) => night.date === input.nightDate);
 if (!nightlyRate) return { ok: false, reason: "night_not_quoted" };
 const historicalAssignment = reservation.roomAssignmentHistory
  ? reservation.roomAssignmentHistory.filter((period) =>
    period.physicalUnitId === input.physicalUnitId
    && period.fromDate <= input.nightDate
    && (!period.toDate || input.nightDate < period.toDate),
  ).length === 1
  : reservation.roomIds.includes(input.physicalUnitId);
 return buildRoomNightCharge({
  folio, reservation: { id: reservation.id, propertyId: snapshot.propertyId, status: reservation.status, arrival: reservation.arrival, departure: reservation.departure, roomIds: historicalAssignment ? [input.physicalUnitId] : [] },
  nightDate: input.nightDate, physicalUnitId: input.physicalUnitId,
  approvedRate: { id: snapshot.ratePlanId, published: true, nightlyRatePiasters: nightlyRate.amountPiasters },
 });
}

/** Requires an exact reservation folio, a completed request and an explicitly approved price. */
export function buildGuestServiceChargeDraft(input: { folio: FolioRecord; request: GuestServiceRequest; priceApproved: boolean; approvedPricePiasters: number }) {
 return buildFulfilledServiceCharge({ folio: input.folio, request: input.request, priceType: input.request.priceType, priceApproved: input.priceApproved, approvedPricePiasters: input.approvedPricePiasters });
}

/** Returns only payments belonging to the requested property folios. */
export function getFolioPaymentsForProperty(folios: readonly FolioRecord[], propertyId: string): FolioPayment[] {
 return getPropertyFolios(folios, propertyId).flatMap((folio) => folio.payments);
}


export type CheckoutRoomNightPostingResult =
 | { ok: true; charges: FolioCharge[]; skippedAlreadyPosted: number }
 | { ok: false; reason: Extract<ReservationRoomNightPostingResult, { ok: false }>["reason"] | "invalid_stay_dates" | "invalid_room_assignment_history" | "ambiguous_room_assignment" };

/** Prepare all unposted room-night charges from the captured quote and historical unit assignments. */
export function buildCheckoutRoomNightCharges(input: { folio: FolioRecord; reservation: StayReservation }): CheckoutRoomNightPostingResult {
 const { folio, reservation } = input;
 const snapshot = reservation.rateSnapshot;
 if (folio.reservationId !== reservation.id || (snapshot && folio.propertyId !== snapshot.propertyId)) return { ok: false, reason: "folio_mismatch" };
 if (!snapshot) return { ok: false, reason: "rate_snapshot_missing" };
 if (snapshot.roomTypeId !== reservation.roomTypeId || snapshot.arrival !== reservation.arrival || snapshot.departure !== reservation.departure) return { ok: false, reason: "rate_snapshot_mismatch" };
 if (folio.currency !== snapshot.currency || folio.propertyId !== snapshot.propertyId) return { ok: false, reason: "currency_mismatch" };
 const parseDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value ? null : parsed;
 };
 const arrival = parseDate(reservation.arrival), departure = parseDate(reservation.departure);
 if (!arrival || !departure || departure <= arrival) return { ok: false, reason: "invalid_stay_dates" };
 const history = reservation.roomAssignmentHistory;
 if (history) {
  for (const period of history) {
   const from = parseDate(period.fromDate);
   const to = period.toDate ? parseDate(period.toDate) : departure;
   if (!period.physicalUnitId.trim() || !from || !to || from < arrival || from >= departure || to <= from || to > departure) {
    return { ok: false, reason: "invalid_room_assignment_history" };
   }
  }
 }
 const charges: FolioCharge[] = [];
 let skippedAlreadyPosted = 0;
 for (let night = new Date(arrival); night < departure; night.setUTCDate(night.getUTCDate() + 1)) {
  const nightDate = night.toISOString().slice(0, 10);
  const units = history
   ? history.filter((period) => period.fromDate <= nightDate && (!period.toDate || nightDate < period.toDate)).map((period) => period.physicalUnitId)
   : reservation.roomIds;
  if (!units.length) return { ok: false, reason: "unit_not_assigned" };
  // The current booking quote represents one room. Never silently charge multiple overlapping
  // physical units for the same night; group-room quotes need per-room pricing before enabling this.
  if (units.length !== 1 || new Set(units).size !== 1) return { ok: false, reason: "ambiguous_room_assignment" };
  for (const physicalUnitId of units) {
   const sourceReference = "room-night:" + reservation.id + ":" + nightDate + ":" + physicalUnitId;
   if (folio.charges.some((charge) => charge.sourceReference === sourceReference) || charges.some((charge) => charge.sourceReference === sourceReference)) {
    skippedAlreadyPosted += 1;
    continue;
   }
   const result = buildReservationRoomNightCharge({ folio, reservation, nightDate, physicalUnitId });
   if (!result.ok) return { ok: false, reason: result.reason === "duplicate_source" ? "unit_not_assigned" : result.reason };
   charges.push(result.charge);
  }
 }
 return { ok: true, charges, skippedAlreadyPosted };
}
