import { describe, expect, it } from "vitest";

import { getFrontDeskFolioSummary } from "@/services/front-desk";
import { appendFolioReservationEvent, synchronizeFolioWithReservation } from "@/services/folios";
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

  it("uses the reservation's explicit folio ID and rejects ambiguous or mismatched links", () => {
    const duplicate = { ...sampleFolioRecords[1]!, id: "FOL-DUPLICATE", charges: [], payments: [] };
    expect(getFrontDeskFolioSummary({
      folios: [...sampleFolioRecords, duplicate],
      propertyId: "demo-pilot-property",
      reservationId: "RSV-26002",
    })).toBeNull();
    expect(getFrontDeskFolioSummary({
      folios: [...sampleFolioRecords, duplicate],
      propertyId: "demo-pilot-property",
      reservationId: "RSV-26002",
      folioId: "FOL-26032",
    })?.folio.id).toBe("FOL-26032");
    expect(getFrontDeskFolioSummary({
      folios: sampleFolioRecords,
      propertyId: "demo-pilot-property",
      reservationId: "RSV-26002",
      folioId: "FOL-26031",
    })).toBeNull();
  });


  it("updates only the exact linked folio and leaves ambiguous legacy links untouched", () => {
    const base = sampleFolioRecords.find((folio) => folio.reservationId === "RSV-26002")!;
    const duplicate = { ...base, id: "FOL-DUPLICATE", guestName: "Duplicate account", events: [], charges: [], payments: [] };
    const folios = [...sampleFolioRecords, duplicate];
    const eventResult = appendFolioReservationEvent(folios, {
      propertyId: base.propertyId, reservationId: base.reservationId, status: "checkedIn",
    });
    expect(eventResult).toBe(folios);
    const exactEventResult = appendFolioReservationEvent(folios, {
      propertyId: base.propertyId, reservationId: base.reservationId, folioId: base.id, status: "checkedIn",
    });
    expect(exactEventResult.find((folio) => folio.id === base.id)?.events).toHaveLength(base.events.length + 1);
    expect(exactEventResult.find((folio) => folio.id === duplicate.id)?.events).toHaveLength(0);

    const syncResult = synchronizeFolioWithReservation(folios, {
      propertyId: base.propertyId, reservationId: base.reservationId, guestName: "Updated guest",
      arrival: "2026-12-10", departure: "2026-12-12",
    });
    expect(syncResult).toBe(folios);
    const exactSyncResult = synchronizeFolioWithReservation(folios, {
      propertyId: base.propertyId, reservationId: base.reservationId, folioId: base.id,
      guestName: "Updated guest", arrival: "2026-12-10", departure: "2026-12-12",
    });
    expect(exactSyncResult.find((folio) => folio.id === base.id)).toMatchObject({
      guestName: "Updated guest", stayDates: "2026-12-10 → 2026-12-12",
    });
    expect(exactSyncResult.find((folio) => folio.id === duplicate.id)?.guestName).toBe(duplicate.guestName);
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
