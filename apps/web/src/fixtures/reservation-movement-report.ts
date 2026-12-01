export type SampleReservationMovementStatus = "confirmed" | "checked_in" | "checked_out" | "cancelled" | "no_show";

export type SampleReservationMovement = {
  id: string;
  arrivalDate: string;
  departureDate: string;
  status: SampleReservationMovementStatus;
};

/**
 * Illustrative reservation events for the reporting preview only.
 * Cancellation and no-show counts are attributed to the originally planned arrival date.
 */
export const sampleReservationMovements: readonly SampleReservationMovement[] = [
  { id: "FD-26001", arrivalDate: "2026-11-30", departureDate: "2026-12-03", status: "confirmed" },
  { id: "FD-26002", arrivalDate: "2026-11-30", departureDate: "2026-12-02", status: "confirmed" },
  { id: "FD-26003", arrivalDate: "2026-11-27", departureDate: "2026-11-30", status: "checked_in" },
  { id: "FD-26004", arrivalDate: "2026-11-28", departureDate: "2026-12-01", status: "checked_in" },
  { id: "FD-26005", arrivalDate: "2026-12-01", departureDate: "2026-12-03", status: "cancelled" },
  { id: "FD-26006", arrivalDate: "2026-12-02", departureDate: "2026-12-04", status: "no_show" },
  { id: "FD-26007", arrivalDate: "2026-11-26", departureDate: "2026-11-29", status: "checked_out" },
];

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function buildSampleReservationMovementReport(input: { fromDate: string; toDate: string }) {
  const validRange = isValidIsoDate(input.fromDate) && isValidIsoDate(input.toDate) && input.fromDate <= input.toDate;
  if (!validRange) {
    return { validRange: false, fromDate: input.fromDate, toDate: input.toDate, totals: { arrivals: 0, departures: 0, cancellations: 0, noShows: 0 }, dailyRows: [] as Array<{ date: string; arrivals: number; departures: number; cancellations: number; noShows: number }> };
  }

  const dailyRows: Array<{ date: string; arrivals: number; departures: number; cancellations: number; noShows: number }> = [];
  const cursor = new Date(input.fromDate + "T00:00:00.000Z");
  const end = new Date(input.toDate + "T00:00:00.000Z");
  while (cursor <= end) {
    const date = cursor.toISOString().slice(0, 10);
    const arrivals = sampleReservationMovements.filter((item) => item.arrivalDate === date && item.status === "confirmed").length;
    const departures = sampleReservationMovements.filter((item) => item.departureDate === date && item.status === "checked_in").length;
    const cancellations = sampleReservationMovements.filter((item) => item.arrivalDate === date && item.status === "cancelled").length;
    const noShows = sampleReservationMovements.filter((item) => item.arrivalDate === date && item.status === "no_show").length;
    dailyRows.push({ date, arrivals, departures, cancellations, noShows });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const totals = dailyRows.reduce((sum, row) => ({
    arrivals: sum.arrivals + row.arrivals,
    departures: sum.departures + row.departures,
    cancellations: sum.cancellations + row.cancellations,
    noShows: sum.noShows + row.noShows,
  }), { arrivals: 0, departures: 0, cancellations: 0, noShows: 0 });

  return { validRange: true, fromDate: input.fromDate, toDate: input.toDate, totals, dailyRows };
}
