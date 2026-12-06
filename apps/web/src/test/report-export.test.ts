import { describe, expect, it } from "vitest";
import { buildSampleFinanceReport, buildSampleOperationsReport } from "@/fixtures/reporting-simulation";
import { buildSampleReservationMovementReport } from "@/fixtures/reservation-movement-report";
import { buildReportsCsv } from "@/services/report-export";

const snapshot = {
  operations: buildSampleOperationsReport(),
  finance: buildSampleFinanceReport(),
  movement: buildSampleReservationMovementReport({ fromDate: "2026-11-30", toDate: "2026-12-03" }),
};

describe("report CSV export", () => {
  it("exports the selected property and date range with operational and movement rows", () => {
    const csv = buildReportsCsv({ snapshot, propertyId: "P1", fromDate: "2026-11-30", toDate: "2026-12-03", financeCurrencyMatches: true });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Property ID","P1"');
    expect(csv).toContain('"2026-11-30","2","1","0","0"');
    expect(csv).toContain('"Folio charges","870000","EGP"');
  });
  it("omits finance values when the report currency differs from the selected property", () => {
    const csv = buildReportsCsv({ snapshot, propertyId: "P2", fromDate: "2026-11-30", toDate: "2026-12-03", financeCurrencyMatches: false });
    expect(csv).toContain('"Finance","Omitted because sample currency does not match property currency"');
    expect(csv).not.toContain('"Folio charges","870000","EGP"');
  });
  it("escapes quotes and protects text cells from spreadsheet formula injection", () => {
    const hostileSnapshot = {
      ...snapshot,
      operations: { ...snapshot.operations, totalRooms: 0 },
    };
    const csv = buildReportsCsv({ snapshot: hostileSnapshot, propertyId: '=HYPERLINK("bad")', fromDate: "2026-01-01", toDate: "2026-01-02", financeCurrencyMatches: false });
    expect(csv).toContain("\"'=HYPERLINK(\"\"bad\"\")\"");
  });
});
