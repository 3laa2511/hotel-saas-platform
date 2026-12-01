import { describe, expect, it } from "vitest";

import { buildSampleFinanceReport, buildSampleOperationsReport } from "@/fixtures/reporting-simulation";

describe("sample reporting calculations", () => {
  it("reconciles room occupancy, housekeeping and maintenance counts", () => {
    const report = buildSampleOperationsReport();
    expect(report.totalRooms).toBe(8);
    expect(report.occupiedRooms + report.vacantRooms + report.blockedRooms).toBe(8);
    expect(report.occupancyBasisPoints).toBe(3750);
    expect(Object.values(report.housekeeping).reduce((sum, count) => sum + count, 0)).toBe(8);
    expect(report.maintenance.reported).toBe(1);
    expect(report.maintenance.outOfOrder).toBe(2);
  });

  it("separates folio collections, payment methods and cash drawer reconciliation", () => {
    const report = buildSampleFinanceReport();
    expect(report.chargesPiasters).toBe(870_000);
    expect(report.collectedPiasters).toBe(500_000);
    expect(report.balanceDuePiasters).toBe(370_000);
    expect(report.paymentMix.map((item) => item.amountPiasters)).toEqual([300_000, 200_000, 0, 0]);
    expect(report.shift.expectedClosingCashPiasters).toBe(350_000);
    expect(report.shift.variancePiasters).toBe(0);
  });
});
