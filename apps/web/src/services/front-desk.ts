import { getFrontDeskQueue as getQueue, type FrontDeskQueue } from "@/fixtures/front-desk-simulation";
import { calculateFolioTotals, type FolioRecord, type FolioTotals } from "@/fixtures/folio-simulation";
import { getFolioPaymentState, type FolioPaymentState } from "@/services/folios";
import type { StayReservation } from "@/fixtures/stay-operations";

export type { FrontDeskQueue };

export function getFrontDeskQueue(reservations: readonly StayReservation[], queue: FrontDeskQueue, today: string): StayReservation[] {
  return getQueue(reservations, queue, today);
}

export type FrontDeskFolioSummary = { folio: FolioRecord; totals: FolioTotals; paymentState: FolioPaymentState } | null;

/** Resolve the folio by both property and reservation; never fall back to another guest's folio. */
export function getFrontDeskFolioSummary(input: {
  folios: readonly FolioRecord[];
  propertyId: string;
  reservationId: string;
}): FrontDeskFolioSummary {
  const folio = input.folios.find((item) =>
    item.propertyId === input.propertyId && item.reservationId === input.reservationId,
  );
  return folio ? { folio, totals: calculateFolioTotals(folio.charges, folio.payments), paymentState: getFolioPaymentState(folio) } : null;
}
