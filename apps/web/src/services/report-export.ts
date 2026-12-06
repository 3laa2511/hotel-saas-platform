import type { ReportsSnapshot } from "@/services/reports";

type CsvCell = string | number | null | undefined;
function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '""';
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
export function buildReportsCsv(input: {
  snapshot: ReportsSnapshot; propertyId: string; fromDate: string; toDate: string; financeCurrencyMatches: boolean;
}): string {
  const { operations, finance, movement } = input.snapshot;
  const rows: CsvCell[][] = [
    ["Hotel SaaS — sample report export"],
    ["Property ID", input.propertyId],
    ["From date", input.fromDate],
    ["To date", input.toDate],
    ["Source", "Preview fixtures — not live operational data"],
    [],
    ["Operations", "Value"],
    ["Total rooms", operations.totalRooms],
    ["Occupied rooms", operations.occupiedRooms],
    ["Vacant rooms", operations.vacantRooms],
    ["Blocked rooms", operations.blockedRooms],
    ["Occupancy basis points", operations.occupancyBasisPoints],
    ["Housekeeping clean", operations.housekeeping.clean],
    ["Housekeeping dirty", operations.housekeeping.dirty],
    ["Housekeeping inspection", operations.housekeeping.inspection],
    ["Housekeeping in progress", operations.housekeeping.inProgress],
    ["Maintenance reported", operations.maintenance.reported],
    ["Maintenance out of order", operations.maintenance.outOfOrder],
    [],
    ["Reservation movement", "Arrivals", "Departures", "Cancellations", "No-shows"],
    ...movement.dailyRows.map((row) => [row.date, row.arrivals, row.departures, row.cancellations, row.noShows]),
    ["Movement totals", movement.totals.arrivals, movement.totals.departures, movement.totals.cancellations, movement.totals.noShows],
    [],
  ];
  if (input.financeCurrencyMatches) {
    rows.push(
      ["Finance", "Value", "Currency"],
      ["Folio charges", finance.chargesPiasters, finance.currency],
      ["Collected", finance.collectedPiasters, finance.currency],
      ["Balance due", finance.balanceDuePiasters, finance.currency],
      ["Opening float", finance.shift.openingFloatPiasters, finance.currency],
      ["Cash receipts", finance.shift.cashReceiptsPiasters, finance.currency],
      ["Safe drops", finance.shift.cashDropsPiasters, finance.currency],
      ["Expected closing cash", finance.shift.expectedClosingCashPiasters, finance.currency],
      ["Counted closing cash", finance.shift.countedClosingCashPiasters ?? "", finance.currency],
      ["Cash variance", finance.shift.variancePiasters ?? "", finance.currency],
      [],
      ["Payment method", "Received amount (minor units)", "Currency"],
      ...finance.paymentMix.map((item) => [item.method, item.amountPiasters, finance.currency]),
    );
  } else {
    rows.push(["Finance", "Omitted because sample currency does not match property currency"]);
  }
  return "\uFEFF" + rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
