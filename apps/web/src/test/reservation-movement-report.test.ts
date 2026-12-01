import { describe, expect, it } from "vitest";

import { buildSampleReservationMovementReport } from "@/fixtures/reservation-movement-report";

describe("sample reservation movement reporting", () => {
  it("builds inclusive daily arrival, departure, cancellation and no-show totals", () => {
    const report = buildSampleReservationMovementReport({ fromDate: "2026-11-30", toDate: "2026-12-03" });
    expect(report.validRange).toBe(true);
    expect(report.dailyRows).toHaveLength(4);
    expect(report.totals).toEqual({ arrivals: 2, departures: 2, cancellations: 1, noShows: 1 });
    expect(report.dailyRows[0]).toEqual({ date: "2026-11-30", arrivals: 2, departures: 1, cancellations: 0, noShows: 0 });
    expect(report.dailyRows[1]).toEqual({ date: "2026-12-01", arrivals: 0, departures: 1, cancellations: 1, noShows: 0 });
    expect(report.dailyRows[2]).toEqual({ date: "2026-12-02", arrivals: 0, departures: 0, cancellations: 0, noShows: 1 });
  });

  it("supports a single-day report and does not count cancelled/no-show stays as arrivals", () => {
    const report = buildSampleReservationMovementReport({ fromDate: "2026-12-01", toDate: "2026-12-01" });
    expect(report.dailyRows).toEqual([{ date: "2026-12-01", arrivals: 0, departures: 1, cancellations: 1, noShows: 0 }]);
  });

  it("rejects malformed dates and reversed ranges without returning misleading rows", () => {
    expect(buildSampleReservationMovementReport({ fromDate: "2026-12-04", toDate: "2026-12-01" }).validRange).toBe(false);
    expect(buildSampleReservationMovementReport({ fromDate: "2026-02-30", toDate: "2026-03-01" }).dailyRows).toEqual([]);
  });
});
