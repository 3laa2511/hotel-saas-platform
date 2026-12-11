import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

export type FolioChargeCategory = "room" | "food_beverage" | "services" | "fees" | "taxes" | "discount";
export type PaymentMethod = "cash" | "card_pos" | "bank_transfer" | "instapay_wallet";
export type PaymentStatus = "received_preview" | "pending_verification" | "verified_preview" | "voided_preview" | "refunded_preview";
export type PayerType = "guest" | "person" | "company";

export type FolioCharge = {
  id: string; description: { ar: string; en: string }; category: FolioChargeCategory;
  amountPiasters: number; source?: string; sourceReference?: string; reason?: string;
};
export type FolioPayment = {
  id: string; method: PaymentMethod; amountPiasters: number; payerType: PayerType;
  payerName: string; status: PaymentStatus; reference?: string; reason?: string;
  recordedBy?: string; recordedAt?: string; reviewedBy?: string; reviewedAt?: string; reviewEvidence?: string;
  audit?: { action: "recorded" | "verify" | "void" | "refund"; actorId: string; at: string; reason?: string }[];
};
export type FolioEvent = { id: string; action: string; reason?: string; at: string; };
export type FolioReceivableAllocation = { id: string; invoiceId: string; accountId: string; accountName: string; amountPiasters: number; actorId: string; at: string; };
export type FolioRecord = {
  propertyId: string;
  /** Currency is snapshotted on the folio so historical values are never reinterpreted. */
  currency: string;
  id: string; reservationId: string; guestName: string; stayDates: string;
  charges: FolioCharge[]; payments: FolioPayment[]; events: FolioEvent[]; receivableAllocations?: FolioReceivableAllocation[];
};
export type FolioTotals = {
  chargesPiasters: number; collectedPiasters: number; pendingPiasters: number;
  refundedPiasters: number; receivableTransferredPiasters: number; balanceDuePiasters: number; unallocatedPiasters: number; creditBalancePiasters: number;
};

export const sampleFolioCharges: readonly FolioCharge[] = [
  { id: "CH-001", description: { ar: "إقامة 3 ليالٍ", en: "3 room nights" }, category: "room", amountPiasters: 600000, source: "Front Office" },
  { id: "CH-002", description: { ar: "مطعم الفندق", en: "Hotel restaurant" }, category: "food_beverage", amountPiasters: 120000, source: "Food & Beverage" },
  { id: "CH-003", description: { ar: "خدمة غسيل", en: "Laundry service" }, category: "services", amountPiasters: 25000, source: "Laundry" },
  { id: "CH-004", description: { ar: "رسوم مغادرة متأخرة — مثال", en: "Late checkout fee — sample" }, category: "fees", amountPiasters: 50000, source: "Front Office" },
  { id: "CH-005", description: { ar: "ضرائب — قيمة توضيحية", en: "Taxes — illustrative amount" }, category: "taxes", amountPiasters: 100000, source: "Finance" },
  { id: "CH-006", description: { ar: "خصم معتمد — مثال صفري", en: "Approved discount — zero-value example" }, category: "discount", amountPiasters: -25000, source: "Finance", reason: "Sample approved discount" },
];
export const sampleFolioPayments: readonly FolioPayment[] = [
  { id: "PAY-001", method: "cash", amountPiasters: 300000, payerType: "guest", payerName: "Sample Guest — Mohamed", status: "received_preview" },
  { id: "PAY-002", method: "card_pos", amountPiasters: 200000, payerType: "company", payerName: "Sample Nile Travel Co.", status: "received_preview", reference: "POS-SAMPLE-002" },
];
export const sampleFolioRecords: readonly FolioRecord[] = [
  { propertyId: "demo-pilot-property", currency: "EGP", id: "FOL-26031", reservationId: "RSV-26001", guestName: "Sample Guest — Mohamed", stayDates: "2026-12-01 → 2026-12-03", charges: [...sampleFolioCharges], payments: [...sampleFolioPayments], events: [{ id: "FE-1", at: "2026-12-01T09:00", action: "Sample folio opened" }] },
  { propertyId: "demo-pilot-property", currency: "EGP", id: "FOL-26032", reservationId: "RSV-26002", guestName: "Sample Guest — Sarah", stayDates: "2026-12-02 → 2026-12-04", charges: [
    { id: "CH-101", description: { ar: "إقامة ليلتين", en: "Two room nights" }, category: "room", amountPiasters: 440000, source: "Front Office" },
    { id: "CH-102", description: { ar: "خدمة نقل", en: "Transport service" }, category: "services", amountPiasters: 35000, source: "Guest Services" },
  ], payments: [{ id: "PAY-101", method: "bank_transfer", amountPiasters: 100000, payerType: "person", payerName: "Sample Third-party Payer", status: "pending_verification", reference: "BANK-REF-SAMPLE" }], events: [{ id: "FE-2", at: "2026-12-01T08:00", action: "Sample folio opened" }] },
  { propertyId: "demo-pilot-property", currency: "EGP", id: "FOL-26033", reservationId: "RSV-26003", guestName: "Sample Guest — Ali", stayDates: "2026-11-30 → 2026-12-03", charges: [
    { id: "CH-201", description: { ar: "إقامة وخدمات", en: "Accommodation and services" }, category: "room", amountPiasters: 520000, source: "Front Office" },
    { id: "CH-202", description: { ar: "مطعم ومشروبات", en: "Food and beverage" }, category: "food_beverage", amountPiasters: 85000, source: "Restaurant" },
  ], payments: [{ id: "PAY-201", method: "cash", amountPiasters: 250000, payerType: "company", payerName: "Sample Corporate Payer", status: "received_preview" }], events: [{ id: "FE-3", at: "2026-11-30T15:00", action: "Sample folio opened" }] },
];


/** Opens a blank preview folio for one reservation; no unapproved charges or payments are invented. */
export function createEmptyFolioForReservation(input: {
  propertyId: string; currency: string; reservationId: string; guestName: string; arrival: string; departure: string;
}): FolioRecord {
  return {
    propertyId: input.propertyId,
    currency: input.currency,
    id: "FOL-" + input.reservationId,
    reservationId: input.reservationId,
    guestName: input.guestName,
    stayDates: input.arrival + " → " + input.departure,
    charges: [],
    payments: [],
    events: [{ id: "FE-1", at: new Date().toISOString(), action: "Folio opened for reservation — local preview" }],
  };
}

export function calculateFolioTotals(charges: readonly FolioCharge[], payments: readonly FolioPayment[], receivableAllocations: readonly FolioReceivableAllocation[] = []): FolioTotals {
  const chargesPiasters = charges.reduce((total, charge) => total + charge.amountPiasters, 0);
  const collectedPiasters = payments.reduce((total, payment) => total + (payment.status === "received_preview" || payment.status === "verified_preview" ? payment.amountPiasters : 0), 0);
  const pendingPiasters = payments.reduce((total, payment) => total + (payment.status === "pending_verification" ? payment.amountPiasters : 0), 0);
  const refundedPiasters = payments.reduce((total, payment) => total + (payment.status === "refunded_preview" ? payment.amountPiasters : 0), 0);
  const receivableTransferredPiasters = receivableAllocations.reduce((total, allocation) => total + allocation.amountPiasters, 0);
  return {
    chargesPiasters, collectedPiasters, pendingPiasters, refundedPiasters, receivableTransferredPiasters,
    balanceDuePiasters: Math.max(0, chargesPiasters - collectedPiasters - receivableTransferredPiasters),
    unallocatedPiasters: Math.max(0, chargesPiasters - collectedPiasters - pendingPiasters - receivableTransferredPiasters),
    creditBalancePiasters: Math.max(0, collectedPiasters - chargesPiasters),
  };
}
export function getPaymentPreviewStatus(method: PaymentMethod): PaymentStatus {
  return method === "cash" || method === "card_pos" ? "received_preview" : "pending_verification";
}
export function validatePaymentPreview(input: {
  amountPiasters: number; availablePiasters: number; payerType: PayerType; payerName: string;
}): "invalid_amount" | "exceeds_available" | "payer_required" | null {
  if (!Number.isSafeInteger(input.amountPiasters) || input.amountPiasters <= 0) return "invalid_amount";
  if (input.amountPiasters > input.availablePiasters) return "exceeds_available";
  if (input.payerType !== "guest" && input.payerName.trim().length < 2) return "payer_required";
  return null;
}
export function canVerifyTransfer(payment: FolioPayment): boolean {
  return (payment.method === "bank_transfer" || payment.method === "instapay_wallet")
    && payment.status === "pending_verification"
    && Boolean(payment.reference?.trim());
}

export function getSampleFoliosForProperty(propertyId: string): FolioRecord[] {
  return sampleFolioRecords.filter((folio) => folio.propertyId === propertyId);
}

/** Returns a fresh, property-scoped in-memory folio state; non-pilot properties start empty. */
export function createFolioPreviewState(propertyId: string): FolioRecord[] {
  return getSampleFoliosForProperty(propertyId).map((folio) => ({
    ...folio,
    charges: [...folio.charges],
    payments: [...folio.payments],
    events: [...folio.events],
  }));
}

export const FOLIO_SAMPLE_PROPERTY_ID = DEMO_PILOT_PROPERTY_ID;

/** Payments visible to the active property's cashier preview; includes folio edits made in this session. */
export function getFolioPaymentsForProperty(folios: readonly FolioRecord[], propertyId: string): FolioPayment[] {
  return folios.filter((folio) => folio.propertyId === propertyId).flatMap((folio) => folio.payments);
}


export type RoomNightPostingInput = {
  folio: FolioRecord;
  reservation: { id: string; propertyId: string; status: "checkedIn" | "checkedOut" | string; arrival: string; departure: string; roomIds: readonly string[] };
  nightDate: string;
  physicalUnitId: string;
  approvedRate: { id: string; published: boolean; nightlyRatePiasters: number };
};
export type ChargePostingResult =
  | { ok: true; charge: FolioCharge }
  | { ok: false; reason: "folio_mismatch" | "stay_not_eligible" | "unit_not_assigned" | "invalid_night_date" | "rate_not_published" | "invalid_rate" | "duplicate_source" | "service_not_fulfilled" | "service_not_chargeable" | "price_not_approved" | "invalid_price" };

/** Stable trace reference for a manually entered preview charge. */
export function createManualChargeSourceReference(folioId: string, chargeId: string): string {
  return "manual-charge:" + folioId + ":" + chargeId;
}

function makePostingId(prefix: string, sourceReference: string): string {
  return prefix + "-" + sourceReference.replace(/[^a-zA-Z0-9-]/g, "-");
}

/** Builds, but does not persist, one idempotent room-night charge from an explicitly published rate. */
export function buildRoomNightCharge(input: RoomNightPostingInput): ChargePostingResult {
  const { folio, reservation, nightDate, physicalUnitId, approvedRate } = input;
  if (folio.propertyId !== reservation.propertyId || folio.reservationId !== reservation.id) return { ok: false, reason: "folio_mismatch" };
  if (reservation.status !== "checkedIn" && reservation.status !== "checkedOut") return { ok: false, reason: "stay_not_eligible" };
  if (!physicalUnitId.trim() || !reservation.roomIds.includes(physicalUnitId)) return { ok: false, reason: "unit_not_assigned" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nightDate) || nightDate < reservation.arrival || nightDate >= reservation.departure) return { ok: false, reason: "invalid_night_date" };
  if (!approvedRate.id.trim() || !approvedRate.published) return { ok: false, reason: "rate_not_published" };
  if (!Number.isSafeInteger(approvedRate.nightlyRatePiasters) || approvedRate.nightlyRatePiasters <= 0) return { ok: false, reason: "invalid_rate" };
  const sourceReference = "room-night:" + reservation.id + ":" + nightDate + ":" + physicalUnitId;
  if (folio.charges.some((charge) => charge.sourceReference === sourceReference)) return { ok: false, reason: "duplicate_source" };
  return { ok: true, charge: {
    id: makePostingId("CH-NIGHT", sourceReference), description: { ar: "ليلة إقامة " + nightDate, en: "Room night " + nightDate },
    category: "room", amountPiasters: approvedRate.nightlyRatePiasters, source: "Published rate plan " + approvedRate.id,
    sourceReference,
  } };
}

export type FulfilledServicePostingInput = {
  folio: FolioRecord;
  request: { id: string; propertyId: string; reservationRef: string; service: string; status: string };
  priceType: "complimentary" | "requestOnly" | "subjectToConfirmation";
  priceApproved: boolean;
  approvedPricePiasters: number;
};

/** Builds a service charge only after fulfilment and explicit price approval; duplicate source refs are rejected. */
export function buildFulfilledServiceCharge(input: FulfilledServicePostingInput): ChargePostingResult {
  const { folio, request } = input;
  if (folio.propertyId !== request.propertyId || folio.reservationId !== request.reservationRef) return { ok: false, reason: "folio_mismatch" };
  if (request.status !== "completed") return { ok: false, reason: "service_not_fulfilled" };
  if (input.priceType === "complimentary") return { ok: false, reason: "service_not_chargeable" };
  if (!input.priceApproved) return { ok: false, reason: "price_not_approved" };
  if (!Number.isSafeInteger(input.approvedPricePiasters) || input.approvedPricePiasters <= 0) return { ok: false, reason: "invalid_price" };
  const sourceReference = "guest-service:" + request.id;
  if (folio.charges.some((charge) => charge.sourceReference === sourceReference)) return { ok: false, reason: "duplicate_source" };
  return { ok: true, charge: {
    id: makePostingId("CH-SERVICE", sourceReference), description: { ar: request.service, en: request.service },
    category: "services", amountPiasters: input.approvedPricePiasters, source: "Guest service " + request.id, sourceReference,
  } };
}
