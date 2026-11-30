export type FolioChargeCategory = "room" | "food_beverage" | "services" | "fees" | "taxes" | "discount";
export type PaymentMethod = "cash" | "card_pos" | "bank_transfer" | "instapay_wallet";
export type PaymentStatus = "received_preview" | "pending_verification";
export type PayerType = "guest" | "person" | "company";

export type FolioCharge = {
  id: string;
  description: { ar: string; en: string };
  category: FolioChargeCategory;
  amountPiasters: number;
};

export type FolioPayment = {
  id: string;
  method: PaymentMethod;
  amountPiasters: number;
  payerType: PayerType;
  payerName: string;
  status: PaymentStatus;
  reference?: string;
};

export type FolioTotals = {
  chargesPiasters: number;
  collectedPiasters: number;
  pendingPiasters: number;
  balanceDuePiasters: number;
  unallocatedPiasters: number;
};

export const sampleFolioCharges: readonly FolioCharge[] = [
  { id: "CH-001", description: { ar: "إقامة 3 ليالٍ", en: "3 room nights" }, category: "room", amountPiasters: 600000 },
  { id: "CH-002", description: { ar: "مطعم الفندق", en: "Hotel restaurant" }, category: "food_beverage", amountPiasters: 120000 },
  { id: "CH-003", description: { ar: "خدمة غسيل", en: "Laundry service" }, category: "services", amountPiasters: 25000 },
  { id: "CH-004", description: { ar: "رسوم مغادرة متأخرة — مثال", en: "Late checkout fee — sample" }, category: "fees", amountPiasters: 50000 },
  { id: "CH-005", description: { ar: "ضرائب", en: "Taxes" }, category: "taxes", amountPiasters: 100000 },
  { id: "CH-006", description: { ar: "خصم معتمد — مثال صفري", en: "Approved discount — zero-value example" }, category: "discount", amountPiasters: -25000 },
];

export const sampleFolioPayments: readonly FolioPayment[] = [
  { id: "PAY-001", method: "cash", amountPiasters: 300000, payerType: "guest", payerName: "Sample Guest — Mohamed", status: "received_preview" },
  { id: "PAY-002", method: "card_pos", amountPiasters: 200000, payerType: "company", payerName: "Sample Nile Travel Co.", status: "received_preview", reference: "POS-SAMPLE-002" },
];

export function calculateFolioTotals(charges: readonly FolioCharge[], payments: readonly FolioPayment[]): FolioTotals {
  const chargesPiasters = charges.reduce((total, charge) => total + charge.amountPiasters, 0);
  const collectedPiasters = payments.reduce((total, payment) => total + (payment.status === "received_preview" ? payment.amountPiasters : 0), 0);
  const pendingPiasters = payments.reduce((total, payment) => total + (payment.status === "pending_verification" ? payment.amountPiasters : 0), 0);
  return {
    chargesPiasters,
    collectedPiasters,
    pendingPiasters,
    balanceDuePiasters: Math.max(0, chargesPiasters - collectedPiasters),
    unallocatedPiasters: Math.max(0, chargesPiasters - collectedPiasters - pendingPiasters),
  };
}

export function getPaymentPreviewStatus(method: PaymentMethod): PaymentStatus {
  return method === "cash" || method === "card_pos" ? "received_preview" : "pending_verification";
}

export function validatePaymentPreview(input: {
  amountPiasters: number;
  availablePiasters: number;
  payerType: PayerType;
  payerName: string;
}): "invalid_amount" | "exceeds_available" | "payer_required" | null {
  if (!Number.isSafeInteger(input.amountPiasters) || input.amountPiasters <= 0) return "invalid_amount";
  if (input.amountPiasters > input.availablePiasters) return "exceeds_available";
  if (input.payerType !== "guest" && input.payerName.trim().length < 2) return "payer_required";
  return null;
}
