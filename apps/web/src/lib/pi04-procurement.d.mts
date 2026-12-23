/** Wire values are canonical unsigned decimal strings. */
export interface PricePolicy {
  currency: string;
  version: string;
  maxDiscountBps: string;
  allowedTaxBps: string[];
}
export interface RequestedLine {
  lineId: string;
  itemId: string;
  unitId: string;
  quantityMicros: string;
}
export interface QuoteLine extends RequestedLine {
  unitPriceMinor: string;
  discountBps: string;
  taxBps: string;
}
export interface QuoteInput {
  currency: string;
  deliveryMinor: string;
  deliveryTaxBps: string;
  lines: QuoteLine[];
}
export interface Requisition {
  id: string;
  companyId: string;
  propertyId: string;
  status: string;
  currency: string;
  lines: RequestedLine[];
}
export interface Offer extends QuoteInput {
  id: string;
  supplierId: string;
  requisitionId: string;
  companyId: string;
  propertyId: string;
  validUntil: string;
  paymentTerms: string;
  deliveryTerms: string;
  qualityEvidence: string;
  qualityScore: string;
  deliveryDays: string;
}
export interface Totals {
  currency: string;
  policyVersion: string;
  lines: (QuoteLine & {
    grossMinor: string;
    discountMinor: string;
    netMinor: string;
    taxMinor: string;
    totalMinor: string;
  })[];
  grossMinor: string;
  discountMinor: string;
  netMinor: string;
  deliveryMinor: string;
  taxMinor: string;
  deliveryTaxMinor: string;
  totalMinor: string;
}
export interface ComparisonRow { offer: Offer; totals: Totals; }
export interface Selection { offerId: string; actorId: string; reason: string; }
export interface SelectionAuthorization {
  supplierId: string;
  companyId: string;
  propertyId: string;
  status: string;
  validUntil: string;
  businessDate: string;
  minimumOffers: string;
  exceptionApproval?: {
    offerId: string;
    requisitionId: string;
    approvedBy: string;
    reason: string;
    status: string;
    policyVersion: string;
  };
}
export interface ReceiptLine { lineId: string; orderedMicros: string; acceptedMicros: string; }
export interface Order { id: string; version: number; status: string; lines: ReceiptLine[]; }
export interface OrderChange {
  expectedVersion: number;
  actorId: string;
  reason: string;
  kind: "amend" | "cancel";
  approval?: { status: string; approvedBy: string; orderId: string; version: number; kind: string };
}
export function priceQuote(input: QuoteInput, policy: PricePolicy): Totals;
export function compareOffers(requisition: Requisition, offers: Offer[], policy: PricePolicy, businessDate: string): ComparisonRow[];
export function assertSelection(rows: ComparisonRow[], choice: Selection, authorization: SelectionAuthorization): ComparisonRow;
export function receiptStatus(lines: ReceiptLine[]): "issued" | "partially_received" | "received";
export function assertOrderChange(order: Order, change: OrderChange): true;
