import { describe, expect, it } from "vitest";

import { getFrontDeskFolioSummary } from "@/services/front-desk";
import { createEmptyFolioForReservation, sampleFolioRecords } from "@/fixtures/folio-simulation";

describe("front desk folio linkage", () => {
  it("resolves the exact reservation folio and calculates received, pending and due amounts", () => {
    const summary = getFrontDeskFolioSummary({
      folios: sampleFolioRecords,
      propertyId: "demo-pilot-property",
      reservationId: "RSV-26002",
    });
    expect(summary?.folio.id).toBe("FOL-26032");
    expect(summary?.paymentState).toBe("unpaid");
    expect(summary?.totals).toMatchObject({
      chargesPiasters: 475000,
      collectedPiasters: 0,
      pendingPiasters: 100000,
      balanceDuePiasters: 475000,
      unallocatedPiasters: 375000,
    });
  });

  it("never resolves a folio belonging to another property or reservation", () => {
    expect(getFrontDeskFolioSummary({
      folios: sampleFolioRecords,
      propertyId: "other-property",
      reservationId: "RSV-26002",
    })).toBeNull();
    expect(getFrontDeskFolioSummary({
      folios: sampleFolioRecords,
      propertyId: "demo-pilot-property",
      reservationId: "RSV-NOT-FOUND",
    })).toBeNull();
  });

  it("does not invent a folio for a reservation without one", () => {
    const empty = createEmptyFolioForReservation({
      propertyId: "demo-pilot-property", currency: "EGP", reservationId: "RSV-NEW",
      guestName: "New guest", arrival: "2026-12-10", departure: "2026-12-11",
    });
    const summary = getFrontDeskFolioSummary({
      folios: [empty], propertyId: "demo-pilot-property", reservationId: "RSV-NEW",
    });
    expect(summary?.paymentState).toBe("notApplicable");
    expect(summary?.totals).toMatchObject({ chargesPiasters: 0, collectedPiasters: 0, balanceDuePiasters: 0 });
  });
});
