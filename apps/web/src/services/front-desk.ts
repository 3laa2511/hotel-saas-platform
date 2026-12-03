import { getFrontDeskQueue as getQueue, type FrontDeskQueue } from "@/fixtures/front-desk-simulation";
import { calculateFolioTotals, type FolioRecord, type FolioTotals } from "@/fixtures/folio-simulation";
import { getFolioPaymentState, type FolioPaymentState } from "@/services/folios";
import type { StayReservation } from "@/fixtures/stay-operations";

export type { FrontDeskQueue };

export function getFrontDeskQueue(reservations: readonly StayReservation[], queue: FrontDeskQueue, today: string): StayReservation[] {
  return getQueue(reservations, queue, today);
}

export type FrontDeskFolioSummary = { folio: FolioRecord; totals: FolioTotals; paymentState: FolioPaymentState } | null;

/** Resolve a reservation's exact folio; ambiguous legacy links must never select an arbitrary guest account. */
export function getFrontDeskFolioSummary(input: {
  folios: readonly FolioRecord[];
  propertyId: string;
  reservationId: string;
  folioId?: string;
}): FrontDeskFolioSummary {
  const candidates = input.folios.filter((item) =>
    item.propertyId === input.propertyId && item.reservationId === input.reservationId,
  );
  const folio = input.folioId
    ? candidates.find((item) => item.id === input.folioId)
    : candidates.length === 1 ? candidates[0] : undefined;
  return folio ? { folio, totals: calculateFolioTotals(folio.charges, folio.payments), paymentState: getFolioPaymentState(folio) } : null;
}
