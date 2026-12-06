import { describe, expect, it } from "vitest";
import { calculateCashierShiftTotals } from "@/fixtures/cashier-shift-simulation";
import { getGuestServiceFolioLinkState, type GuestServiceRequest } from "@/fixtures/guest-services";

import { calculateFolioTotals, canVerifyTransfer, createEmptyFolioForReservation, createFolioPreviewState, getPaymentPreviewStatus, sampleFolioRecords, getSampleFoliosForProperty, getFolioPaymentsForProperty, validatePaymentPreview, buildRoomNightCharge, buildFulfilledServiceCharge, createManualChargeSourceReference } from "@/fixtures/folio-simulation";
import { appendFolioReservationEvent, buildFolioPaymentDraft, createManualFolioChargeId, createFolioPaymentId, buildGuestServiceChargeDraft, buildManualFolioChargeDraft, buildReservationRoomNightCharge, buildCheckoutRoomNightCharges, findReservationFolio, getFolioTotals, getFolioPaymentState, getPropertyFolios, transitionFolioPayment, synchronizeFolioWithReservation, replaceFolioRecord } from "@/services/folios";

describe("reservation folio resolution", () => {
 const primary = createEmptyFolioForReservation({ propertyId: "PROP-A", currency: "EGP", reservationId: "RSV-A", guestName: "Guest", arrival: "2026-12-01", departure: "2026-12-02" });
 it("resolves only a folio belonging to the exact property and reservation", () => {
  const otherProperty = { ...primary, propertyId: "PROP-B" };
  expect(findReservationFolio([otherProperty, primary], { propertyId: "PROP-A", reservationId: "RSV-A" })).toBe(primary);
  expect(findReservationFolio([primary], { propertyId: "PROP-B", reservationId: "RSV-A" })).toBeUndefined();
  expect(findReservationFolio([primary], { propertyId: "PROP-A", reservationId: "RSV-B" })).toBeUndefined();
 });
 it("fails closed when the folio link is missing or ambiguous, but honors an explicit matching folio ID", () => {
  const duplicate = { ...primary, id: "FOLIO-DUPLICATE" };
  expect(findReservationFolio([], { propertyId: "PROP-A", reservationId: "RSV-A" })).toBeUndefined();
  expect(findReservationFolio([primary, duplicate], { propertyId: "PROP-A", reservationId: "RSV-A" })).toBeUndefined();
  expect(findReservationFolio([primary, duplicate], { propertyId: "PROP-A", reservationId: "RSV-A", folioId: duplicate.id })).toBe(duplicate);
  expect(findReservationFolio([primary], { propertyId: "PROP-A", reservationId: "RSV-A", folioId: "MISSING" })).toBeUndefined();
 });
});

describe("folio record replacement", () => {
 it("updates only the exact folio when another property reuses its local ID", () => {
  const target = { ...sampleFolioRecords[0]!, id: "FOLIO-SHARED", propertyId: "PROP-A" };
  const otherProperty = { ...sampleFolioRecords[1]!, id: "FOLIO-SHARED", propertyId: "PROP-B" };
  const replacement = { ...target, guestName: "Updated guest" };
  const result = replaceFolioRecord([target, otherProperty], target, replacement);
  expect(result[0]).toBe(replacement);
  expect(result[1]).toBe(otherProperty);
  expect(result[1]?.guestName).toBe(otherProperty.guestName);
 });
 it("leaves the list unchanged when the selected folio is no longer present", () => {
  const target = { ...sampleFolioRecords[0]!, id: "MISSING" };
  const current = [sampleFolioRecords[0]!];
  expect(replaceFolioRecord(current, target, { ...target, guestName: "Not applied" })).toBe(current);
 });
});

describe("folio charge identifiers", () => {
 it("skips existing charge IDs when a folio contains gaps in its sequence", () => {
  const folio = { ...sampleFolioRecords[0]!, charges: [
   { ...sampleFolioRecords[0]!.charges[0]!, id: "CH-001" },
   { ...sampleFolioRecords[0]!.charges[0]!, id: "CH-003" },
  ] };
  expect(createManualFolioChargeId(folio)).toBe("CH-004");
 });
});

describe("folio payment identifiers", () => {
 it("keeps payment IDs distinct across folios and avoids existing IDs in the same folio", () => {
  const first = sampleFolioRecords[0]!;
  const second = sampleFolioRecords[1]!;
  const firstId = createFolioPaymentId(first);
  const secondId = createFolioPaymentId(second);
  expect(firstId).not.toBe(secondId);
  expect(firstId).not.toBe(first.payments[0]?.id);
  expect(createFolioPaymentId({ ...first, payments: [...first.payments, { ...first.payments[0]!, id: firstId }] })).not.toBe(firstId);
 });
});

describe("guest folio calculations", () => {
  it("records reservation lifecycle changes on only the linked property folio without altering financial entries", () => {
    const source = [
      ...sampleFolioRecords,
      { ...sampleFolioRecords[0]!, propertyId: "OTHER-PROPERTY", reservationId: "RSV-26001" },
    ];
    const original = source[0]!;
    const updated = appendFolioReservationEvent(source, {
      propertyId: original.propertyId,
      reservationId: original.reservationId,
      folioId: original.id,
      status: "cancelled",
      reason: "Guest requested cancellation",
      at: "2026-12-02T12:00:00.000Z",
    });
    expect(updated[0]?.events.at(-1)).toMatchObject({
      action: "Reservation status changed to cancelled",
      reason: "Guest requested cancellation",
      at: "2026-12-02T12:00:00.000Z",
    });
    expect(updated[0]?.charges).toEqual(original.charges);
    expect(updated[0]?.payments).toEqual(original.payments);
    expect(updated[1]).toEqual(source[1]);
    expect(updated[updated.length - 1]).toEqual(source[source.length - 1]);
  });



  it("records a no-show event without creating a penalty, refund or payment entry", () => {
    const original = sampleFolioRecords[0]!;
    const updated = appendFolioReservationEvent([original], {
      propertyId: original.propertyId,
      reservationId: original.reservationId,
      folioId: original.id,
      status: "noShow",
      reason: "Guest did not arrive",
      at: "2026-12-03T12:00:00.000Z",
    });
    expect(updated[0]?.events.at(-1)).toMatchObject({
      action: "Reservation status changed to noShow",
      reason: "Guest did not arrive",
      at: "2026-12-03T12:00:00.000Z",
    });
    expect(updated[0]?.charges).toEqual(original.charges);
    expect(updated[0]?.payments).toEqual(original.payments);
    expect(getFolioTotals(updated[0]!)).toEqual(getFolioTotals(original));
  });

  it("generates a non-colliding identifier when appending lifecycle events", () => {
    const original = sampleFolioRecords[0]!;
    const folio = { ...original, events: [{ id: "FE-2", at: "2026-12-01T00:00:00.000Z", action: "Existing event" }] };
    const updated = appendFolioReservationEvent([folio], { propertyId: folio.propertyId, reservationId: folio.reservationId, status: "cancelled" });
    expect(updated[0]?.events.map((event) => event.id)).toEqual(["FE-2", "FE-3"]);
  });

  it("synchronizes reservation identity and stay dates to only its property folio", () => {
    const source = [
      ...sampleFolioRecords,
      { ...sampleFolioRecords[0]!, propertyId: "OTHER-PROPERTY", guestName: "Other property guest" },
    ];
    const updated = synchronizeFolioWithReservation(source, {
      propertyId: "demo-pilot-property",
      reservationId: "RSV-26001",
      folioId: source[0]!.id,
      guestName: "Updated Guest",
      arrival: "2026-12-02",
      departure: "2026-12-05",
      at: "2026-12-02T12:00:00.000Z",
    });
    expect(updated[0]).toMatchObject({ guestName: "Updated Guest", stayDates: "2026-12-02 → 2026-12-05" });
    expect(updated[0]?.charges).toEqual(source[0]?.charges);
    expect(updated[0]?.payments).toEqual(source[0]?.payments);
    expect(updated[0]?.events[updated[0].events.length - 1]?.action).toBe("Guest name and stay dates synchronized from reservation");
    expect(updated[3]).toEqual(source[3]);
    expect(synchronizeFolioWithReservation(updated, {
      propertyId: "demo-pilot-property", reservationId: "RSV-26001",
      guestName: "Updated Guest", arrival: "2026-12-02", departure: "2026-12-05",
    })).toBe(updated);
  });

  it("opens an empty folio linked to a reservation without inventing charges or payments", () => {
    const folio = createEmptyFolioForReservation({ propertyId: "PROP-001", currency: "EGP", reservationId: "RSV-NEW", guestName: "Preview Guest", arrival: "2026-12-10", departure: "2026-12-12" });
    expect(folio).toMatchObject({ propertyId: "PROP-001", id: "FOL-RSV-NEW", reservationId: "RSV-NEW", guestName: "Preview Guest", stayDates: "2026-12-10 → 2026-12-12", charges: [], payments: [] });
    expect(folio.events).toHaveLength(1);
  });

  it("calculates charges, received amounts, pending transfers and remaining balance in integer piasters", () => {
    const folio = sampleFolioRecords[0]!;
    expect(calculateFolioTotals(folio.charges, folio.payments)).toMatchObject({
      chargesPiasters: 870000, collectedPiasters: 500000, pendingPiasters: 0,
      balanceDuePiasters: 370000, unallocatedPiasters: 370000,
    });
  });
  it("preserves overpayments as an explicit guest credit instead of hiding them at zero balance", () => {
    const totals = calculateFolioTotals(
      [{ id: "CH-1", description: { ar: "إقامة", en: "Stay" }, category: "room", amountPiasters: 10000 }],
      [{ id: "PAY-1", method: "cash", amountPiasters: 15000, payerType: "guest", payerName: "Guest", status: "received_preview" }],
    );
    expect(totals).toMatchObject({
      chargesPiasters: 10000, collectedPiasters: 15000,
      balanceDuePiasters: 0, unallocatedPiasters: 0, creditBalancePiasters: 5000,
    });
  });
  it("derives the reservation payment state from the folio ledger", () => {
    const sample = sampleFolioRecords[0]!;
    expect(getFolioPaymentState(sample)).toBe("partial");
    expect(getFolioPaymentState({ charges: [], payments: [] })).toBe("notApplicable");
    expect(getFolioPaymentState({ charges: sample.charges, payments: [{ ...sample.payments[0]!, amountPiasters: 870000 }] })).toBe("paid");
    expect(getFolioPaymentState({ charges: sample.charges, payments: [{ ...sample.payments[0]!, status: "refunded_preview" }] })).toBe("refunded");
    expect(getFolioPaymentState(sampleFolioRecords[1]!)).toBe("unpaid");
  });
  it("does not treat bank transfer or local wallet as collected before verification", () => {
    expect(getPaymentPreviewStatus("bank_transfer")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("instapay_wallet")).toBe("pending_verification");
    expect(getPaymentPreviewStatus("cash")).toBe("received_preview");
    expect(getPaymentPreviewStatus("card_pos")).toBe("received_preview");
  });
  it("keeps pending transfers allocated but not collected until verified", () => {
    const folio = sampleFolioRecords[1]!;
    expect(calculateFolioTotals(folio.charges, folio.payments)).toMatchObject({ collectedPiasters: 0, pendingPiasters: 100000, balanceDuePiasters: 475000, unallocatedPiasters: 375000 });
    expect(canVerifyTransfer(folio.payments[0]!)).toBe(true);
  });
  it("counts verified transfer as collected and keeps refunded/voided rows out of collected totals", () => {
    const folio = sampleFolioRecords[1]!;
    const verified = { ...folio.payments[0]!, status: "verified_preview" as const };
    expect(calculateFolioTotals(folio.charges, [verified]).collectedPiasters).toBe(100000);
    expect(calculateFolioTotals(folio.charges, [{ ...verified, status: "refunded_preview" }]).collectedPiasters).toBe(0);
    expect(calculateFolioTotals(folio.charges, [{ ...verified, status: "voided_preview" }]).collectedPiasters).toBe(0);
  });
  it("requires a reference before transfer verification", () => {
    expect(canVerifyTransfer({ id: "P", method: "bank_transfer", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification" })).toBe(false);
  });
  it("does not allow cash or card entries to enter the transfer-verification path", () => {
    expect(canVerifyTransfer({ id: "CASH", method: "cash", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification", reference: "CASH-REF" })).toBe(false);
    expect(canVerifyTransfer({ id: "CARD", method: "card_pos", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification", reference: "POS-REF" })).toBe(false);
    expect(canVerifyTransfer({ id: "BANK", method: "bank_transfer", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification", reference: "BANK-REF" })).toBe(true);
    expect(canVerifyTransfer({ id: "WALLET", method: "instapay_wallet", amountPiasters: 100, payerType: "guest", payerName: "Guest", status: "pending_verification", reference: "WALLET-REF" })).toBe(true);
  });
  it("rejects invalid, over-allocated and unattributed third-party payments", () => {
    expect(validatePaymentPreview({ amountPiasters: 0, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("invalid_amount");
    expect(validatePaymentPreview({ amountPiasters: 10001, availablePiasters: 10000, payerType: "guest", payerName: "" })).toBe("exceeds_available");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "company", payerName: " " })).toBe("payer_required");
    expect(validatePaymentPreview({ amountPiasters: 1000, availablePiasters: 10000, payerType: "person", payerName: "Sample Payer" })).toBeNull();
  });
  it("scopes sample folios to the active property", () => {
    expect(getSampleFoliosForProperty("demo-pilot-property")).toHaveLength(3);
    expect(getSampleFoliosForProperty("another-property")).toEqual([]);
  });
  it("initializes folio preview state only for the selected property and resets sample arrays", () => {
    const pilot = createFolioPreviewState("demo-pilot-property");
    const other = createFolioPreviewState("another-property");
    expect(pilot).toHaveLength(3);
    expect(other).toEqual([]);
    expect(pilot[0]!.charges).not.toBe(sampleFolioRecords[0]!.charges);
    expect(pilot[0]!.payments).not.toBe(sampleFolioRecords[0]!.payments);
  });
  it("feeds newly received folio cash payments into the active property cashier totals", () => {
    const original = sampleFolioRecords[0]!;
    const added = { id: "PAY-LIVE-PREVIEW", method: "cash" as const, amountPiasters: 12500, payerType: "guest" as const, payerName: original.guestName, status: "received_preview" as const };
    const updated = { ...original, payments: [...original.payments, added] };
    const payments = getFolioPaymentsForProperty([updated, sampleFolioRecords[1]!], "demo-pilot-property");
    const totals = calculateCashierShiftTotals({ openingFloatPiasters: 0, payments, cashDrops: [] });
    expect(totals.cashReceiptsPiasters).toBe(312500);
    expect(getFolioPaymentsForProperty([updated], "PROP-002")).toEqual([]);
  });
  it("keeps a refunded cash payment in gross receipts and subtracts it exactly once", () => {
    const original = sampleFolioRecords[0]!;
    const refundedCash = { ...original.payments[0]!, status: "refunded_preview" as const };
    const receivedCash = { id: "PAY-CURRENT", method: "cash" as const, amountPiasters: 12500, payerType: "guest" as const, payerName: original.guestName, status: "received_preview" as const };
    const cardRefund = { ...original.payments[1]!, status: "refunded_preview" as const };
    const totals = calculateCashierShiftTotals({
      openingFloatPiasters: 100000,
      payments: [refundedCash, receivedCash, cardRefund],
      cashDrops: [],
    });
    expect(totals.cashReceiptsPiasters).toBe(312500);
    expect(totals.cashRefundsPiasters).toBe(300000);
    expect(totals.expectedClosingCashPiasters).toBe(112500);
  });
  it("provides independent folios for multiple reservation references", () => {
    expect(sampleFolioRecords).toHaveLength(3);
    expect(new Set(sampleFolioRecords.map((item) => item.reservationId)).size).toBe(3);
  });
});


describe("idempotent folio charge posting previews", () => {
  it("creates stable source references for manual charge audit trails", () => {
    expect(createManualChargeSourceReference("FOL-1", "CH-004")).toBe("manual-charge:FOL-1:CH-004");
    expect(createManualChargeSourceReference("FOL-2", "CH-004")).not.toBe(createManualChargeSourceReference("FOL-1", "CH-004"));
  });
  const emptyFolio = { ...createEmptyFolioForReservation({ propertyId: "PROP-1", currency: "EGP", reservationId: "RSV-1", guestName: "Guest", arrival: "2026-12-01", departure: "2026-12-04" }) };
  const reservation = { id: "RSV-1", propertyId: "PROP-1", status: "checkedIn", arrival: "2026-12-01", departure: "2026-12-04", roomIds: ["A101"] };

  it("builds a room-night charge only for a stayed night and a published explicit rate", () => {
    const result = buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "RATE-PUBLISHED-1", published: true, nightlyRatePiasters: 125000 } });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.charge).toMatchObject({ category: "room", amountPiasters: 125000, sourceReference: "room-night:RSV-1:2026-12-02:A101" });
  });

  it("rejects draft rates, ineligible stays, dates outside the stay and invalid amounts", () => {
    expect(buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "DRAFT", published: false, nightlyRatePiasters: 125000 } })).toMatchObject({ ok: false, reason: "rate_not_published" });
    expect(buildRoomNightCharge({ folio: emptyFolio, reservation: { ...reservation, status: "confirmed" }, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 125000 } })).toMatchObject({ ok: false, reason: "stay_not_eligible" });
    expect(buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-04", physicalUnitId: "A101", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 125000 } })).toMatchObject({ ok: false, reason: "invalid_night_date" });
    expect(buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 0 } })).toMatchObject({ ok: false, reason: "invalid_rate" });
  });


  it("requires the charged physical unit to belong to the reservation", () => {
    expect(buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-02", physicalUnitId: "A999", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 125000 } })).toMatchObject({ ok: false, reason: "unit_not_assigned" });
  });

  it("blocks duplicate room-night source references", () => {
    const first = buildRoomNightCharge({ folio: emptyFolio, reservation, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 125000 } });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(buildRoomNightCharge({ folio: { ...emptyFolio, charges: [first.charge] }, reservation, nightDate: "2026-12-02", physicalUnitId: "A101", approvedRate: { id: "RATE", published: true, nightlyRatePiasters: 125000 } })).toMatchObject({ ok: false, reason: "duplicate_source" });
  });

  it("posts a service charge only once after fulfilment and explicit price approval", () => {
    const request = { id: "GS-1", propertyId: "PROP-1", reservationRef: "RSV-1", service: "Laundry", status: "completed", priceType: "subjectToConfirmation" as const };
    const input = { folio: emptyFolio, request, priceType: "subjectToConfirmation" as const, priceApproved: true, approvedPricePiasters: 25000 };
    const first = buildFulfilledServiceCharge(input);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.charge).toMatchObject({ category: "services", amountPiasters: 25000, sourceReference: "guest-service:GS-1" });
    expect(buildFulfilledServiceCharge({ ...input, folio: { ...emptyFolio, charges: [first.charge] } })).toMatchObject({ ok: false, reason: "duplicate_source" });
  });

  it("rejects incomplete or unpriced service requests and property/reservation mismatches", () => {
    const request = { id: "GS-2", propertyId: "PROP-1", reservationRef: "RSV-1", service: "Laundry", status: "inProgress" };
    const input = { folio: emptyFolio, request, priceType: "subjectToConfirmation" as const, priceApproved: true, approvedPricePiasters: 25000 };
    expect(buildFulfilledServiceCharge(input)).toMatchObject({ ok: false, reason: "service_not_fulfilled" });
    expect(buildFulfilledServiceCharge({ ...input, request: { ...request, status: "completed" }, priceApproved: false })).toMatchObject({ ok: false, reason: "price_not_approved" });
    expect(buildFulfilledServiceCharge({ ...input, request: { ...request, status: "completed" }, priceType: "complimentary" })).toMatchObject({ ok: false, reason: "service_not_chargeable" });
    expect(buildFulfilledServiceCharge({ ...input, request: { ...request, status: "completed", reservationRef: "RSV-OTHER" } })).toMatchObject({ ok: false, reason: "folio_mismatch" });
  });
});


describe("guest service folio linkage state", () => {
  const request: GuestServiceRequest = {
    id: "GS-LINK-1", propertyId: "PROP-LINK", reservationRef: "RSV-LINK", guestName: "Guest", roomLabel: "A1",
    service: "Laundry", priceType: "subjectToConfirmation", department: "housekeeping", priority: "normal",
    status: "completed", channel: "frontDesk", minutesOpen: 10, events: [],
  };
  const matchingFolio = createEmptyFolioForReservation({ propertyId: "PROP-LINK", currency: "EGP", reservationId: "RSV-LINK", guestName: "Guest", arrival: "2026-12-01", departure: "2026-12-02" });

  it("requires an exact property and reservation folio match", () => {
    expect(getGuestServiceFolioLinkState(request, [])).toBe("no_folio");
    expect(getGuestServiceFolioLinkState(request, [{ ...matchingFolio, propertyId: "OTHER" }])).toBe("no_folio");
    expect(getGuestServiceFolioLinkState(request, [{ ...matchingFolio, reservationId: "OTHER" }])).toBe("no_folio");
  });
  it("does not imply posting before fulfilment or price approval", () => {
    expect(getGuestServiceFolioLinkState({ ...request, status: "inProgress" }, [matchingFolio])).toBe("not_completed");
    expect(getGuestServiceFolioLinkState(request, [matchingFolio])).toBe("price_approval_required");
  });
  it("keeps complimentary services non-chargeable and recognizes an existing source reference", () => {
    expect(getGuestServiceFolioLinkState({ ...request, priceType: "complimentary" }, [matchingFolio])).toBe("no_charge");
    const posted = { ...matchingFolio, charges: [{ id: "CH-1", description: { ar: "خدمة", en: "Service" }, category: "services" as const, amountPiasters: 1000, sourceReference: "guest-service:GS-LINK-1" }] };
    expect(getGuestServiceFolioLinkState(request, [posted])).toBe("posted");
  });
});

describe("folio service boundary", () => {
 it("scopes folio reads by property", () => { expect(getPropertyFolios(sampleFolioRecords, "demo-pilot-property")).toHaveLength(3); expect(getPropertyFolios(sampleFolioRecords, "other")).toEqual([]); });
 it("calculates the existing folio totals without changing minor-unit semantics", () => { expect(getFolioTotals(sampleFolioRecords[0]!)).toMatchObject({ chargesPiasters: 870000, collectedPiasters: 500000, balanceDuePiasters: 370000 }); });
 it("builds split-tender payment rows and leaves transfers pending", () => {
  const folio=sampleFolioRecords[0]!;
  expect(buildFolioPaymentDraft({ folio,id:"P-CASH",method:"cash",amountPiasters:10000,availablePiasters:20000,payerType:"guest",payerName:"" })).toMatchObject({ok:true,payment:{status:"received_preview",payerName:folio.guestName}});
  expect(buildFolioPaymentDraft({ folio,id:"P-TR",method:"bank_transfer",amountPiasters:10000,availablePiasters:20000,payerType:"company",payerName:"Sample Travel",reference:"BANK-REF-1" })).toMatchObject({ok:true,payment:{status:"pending_verification",payerName:"Sample Travel"}});
  expect(buildFolioPaymentDraft({folio,id:"P-OVER",method:"cash",amountPiasters:20001,availablePiasters:20000,payerType:"guest",payerName:""})).toMatchObject({ok:false,reason:"exceeds_available"});
  expect(buildFolioPaymentDraft({folio,id:"P-NO-REF",method:"instapay_wallet",amountPiasters:10000,availablePiasters:20000,payerType:"guest",payerName:""})).toMatchObject({ok:false,reason:"reference_required"});
 });
 it("requires discount reason and rejects duplicate manual charge source references", () => {
  const input={folioId:"FOL-1",existingCharges:[] as const,id:"CH-1",description:"Adjustment",category:"discount" as const,amountPiasters:5000,reason:"Approved"};
  const first=buildManualFolioChargeDraft(input); expect(first).toMatchObject({ok:true,charge:{amountPiasters:-5000,sourceReference:"manual-charge:FOL-1:CH-1"}});
  expect(buildManualFolioChargeDraft({...input,reason:""})).toMatchObject({ok:false,reason:"discount_reason_required"});
  if(first.ok) expect(buildManualFolioChargeDraft({...input,existingCharges:[first.charge]})).toMatchObject({ok:false,reason:"duplicate_source"});
 });
 it("validates payment state transitions and requires reasons for reversals", () => {
  const pending=sampleFolioRecords[1]!.payments[0]!;
  expect(transitionFolioPayment({payment:pending,action:"verify"})).toMatchObject({status:"verified_preview"});
  expect(transitionFolioPayment({payment:pending,action:"refund",reason:"Refund"})).toBeNull();
  const received=sampleFolioRecords[0]!.payments[0]!;
  expect(transitionFolioPayment({payment:received,action:"refund",reason:"Guest refund"})).toMatchObject({status:"refunded_preview",reason:"Guest refund"});
  expect(transitionFolioPayment({payment:received,action:"void"})).toBeNull();
  expect(transitionFolioPayment({payment:received,action:"void",reason:"Incorrect cash entry"})).toBeNull();
  expect(transitionFolioPayment({payment:pending,action:"void",reason:"Duplicate transfer reference"})).toMatchObject({status:"voided_preview",reason:"Duplicate transfer reference"});
 });
});

describe("reservation snapshot and fulfilled service folio posting service", () => {
 const reservation = {
  id: "RSV-SNAPSHOT", guestName: "Guest", phone: "", guestCount: 2, adults: 2, children: 0,
  roomTypeId: "RT-STD", roomIds: ["UNIT-1", "UNIT-2"], arrival: "2026-12-01", departure: "2026-12-03",
  source: "direct" as const, status: "checkedIn" as const, payerKind: "guest" as const, payerName: "Guest",
  paymentState: "unpaid" as const, folioBalance: 0, identityReviewed: true, events: [],
  rateSnapshot: { version: 1 as const, propertyId: "PROP-SNAPSHOT", ratePlanId: "RATE-OLD", ratePlanName: "Winter quoted rate", currency: "EGP", roomTypeId: "RT-STD", arrival: "2026-12-01", departure: "2026-12-03", adults: 2, children: 0, baseOccupancy: 2, nightlyRates: [{ date: "2026-12-01", amountPiasters: 125000 }, { date: "2026-12-02", amountPiasters: 135000 }], subtotalPiasters: 260000, capturedAt: "2026-11-30T10:00:00.000Z" },
 };
 const folio = createEmptyFolioForReservation({ propertyId: "PROP-SNAPSHOT", currency: "EGP", reservationId: reservation.id, guestName: "Guest", arrival: reservation.arrival, departure: reservation.departure });

 it("posts the exact historical nightly quote per assigned room, independent of later rate-plan edits", () => {
  expect(buildReservationRoomNightCharge({ folio, reservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: true, charge: { amountPiasters: 125000, source: "Published rate plan RATE-OLD" } });
  expect(buildReservationRoomNightCharge({ folio, reservation, nightDate: "2026-12-02", physicalUnitId: "UNIT-2" })).toMatchObject({ ok: true, charge: { amountPiasters: 135000 } });
 });
 it("attributes room-night charges to the physical unit occupied on that night after a room move", () => {
  const movedReservation = {
   ...reservation,
   roomIds: ["UNIT-2"],
   roomAssignmentHistory: [
    { physicalUnitId: "UNIT-1", fromDate: "2026-12-01", toDate: "2026-12-02" },
    { physicalUnitId: "UNIT-2", fromDate: "2026-12-02" },
   ],
  };
  expect(buildReservationRoomNightCharge({ folio, reservation: movedReservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: true, charge: { sourceReference: "room-night:RSV-SNAPSHOT:2026-12-01:UNIT-1" } });
  expect(buildReservationRoomNightCharge({ folio, reservation: movedReservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-2" })).toMatchObject({ ok: false, reason: "unit_not_assigned" });
  expect(buildReservationRoomNightCharge({ folio, reservation: movedReservation, nightDate: "2026-12-02", physicalUnitId: "UNIT-2" })).toMatchObject({ ok: true, charge: { sourceReference: "room-night:RSV-SNAPSHOT:2026-12-02:UNIT-2" } });
  expect(buildReservationRoomNightCharge({ folio, reservation: movedReservation, nightDate: "2026-12-02", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "unit_not_assigned" });
 });
 it("rejects missing/mismatched snapshots, wrong currency, unquoted dates and duplicate room nights", () => {
  const withoutSnapshot = Object.fromEntries(Object.entries(reservation).filter(([key]) => key !== "rateSnapshot")) as Omit<typeof reservation, "rateSnapshot">;
  expect(buildReservationRoomNightCharge({ folio, reservation: withoutSnapshot, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "rate_snapshot_missing" });
  expect(buildReservationRoomNightCharge({ folio, reservation: { ...reservation, rateSnapshot: { ...reservation.rateSnapshot, roomTypeId: "OTHER" } }, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "rate_snapshot_mismatch" });
  expect(buildReservationRoomNightCharge({ folio: { ...folio, currency: "USD" }, reservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "currency_mismatch" });
  expect(buildReservationRoomNightCharge({ folio, reservation, nightDate: "2026-12-03", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "night_not_quoted" });
  const posted = buildReservationRoomNightCharge({ folio, reservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" });
  if (posted.ok) expect(buildReservationRoomNightCharge({ folio: { ...folio, charges: [posted.charge] }, reservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" })).toMatchObject({ ok: false, reason: "duplicate_source" });
 });
 it("posts a completed, explicitly priced service only to its exact reservation folio", () => {
  const request = { id: "GS-POST-1", propertyId: "PROP-SNAPSHOT", reservationRef: reservation.id, guestName: "Guest", roomLabel: "UNIT-1", service: "Laundry", priceType: "subjectToConfirmation" as const, department: "housekeeping" as const, priority: "normal" as const, status: "completed" as const, channel: "frontDesk" as const, minutesOpen: 10, events: [] };
  expect(buildGuestServiceChargeDraft({ folio, request, priceApproved: true, approvedPricePiasters: 25000 })).toMatchObject({ ok: true, charge: { amountPiasters: 25000, sourceReference: "guest-service:GS-POST-1" } });
  expect(buildGuestServiceChargeDraft({ folio, request: { ...request, status: "inProgress" }, priceApproved: true, approvedPricePiasters: 25000 })).toMatchObject({ ok: false, reason: "service_not_fulfilled" });
  expect(buildGuestServiceChargeDraft({ folio, request, priceApproved: false, approvedPricePiasters: 25000 })).toMatchObject({ ok: false, reason: "price_not_approved" });
  expect(buildGuestServiceChargeDraft({ folio, request: { ...request, reservationRef: "OTHER" }, priceApproved: true, approvedPricePiasters: 25000 })).toMatchObject({ ok: false, reason: "folio_mismatch" });
 });
});


describe("property-wide transfer reference uniqueness", () => {
  it("rejects a transfer reference already used on another folio in the same property", () => {
    const folios = sampleFolioRecords;
    const target = folios[0]!;
    const reference = folios[1]!.payments.find((payment) => payment.method === "bank_transfer")!.reference ?? "BANK-REF-SAMPLE";
    expect(buildFolioPaymentDraft({
      folio: target, id: "PAY-DUP-REF", method: "bank_transfer", amountPiasters: 1000,
      availablePiasters: 500000, payerType: "guest", payerName: "", reference,
      existingPayments: folios.flatMap((item) => item.payments),
    })).toMatchObject({ ok: false, reason: "duplicate_reference" });
  });
  it("compares trimmed references case-insensitively and allows a new reference", () => {
    const folio = sampleFolioRecords[1]!;
    const existingPayments = [{ id: "PAY-OLD", method: "bank_transfer" as const, amountPiasters: 1000, payerType: "guest" as const, payerName: "Guest", status: "voided_preview" as const, reference: "BANK-REF-OLD" }];
    expect(buildFolioPaymentDraft({
      folio, id: "PAY-DUP-REF", method: "instapay_wallet", amountPiasters: 1000,
      availablePiasters: 500000, payerType: "guest", payerName: "", reference: " bank-ref-old ",
      existingPayments,
    })).toMatchObject({ ok: false, reason: "duplicate_reference" });
    expect(buildFolioPaymentDraft({
      folio, id: "PAY-NEW-REF", method: "bank_transfer", amountPiasters: 1000,
      availablePiasters: 500000, payerType: "guest", payerName: "", reference: "BANK-REF-NEW",
      existingPayments,
    })).toMatchObject({ ok: true });
  });
});

describe("checkout room-night posting", () => {
 const reservation = {
  id: "RSV-CHECKOUT", guestName: "Guest", phone: "", guestCount: 1, adults: 1, children: 0,
  roomTypeId: "RT-STD", roomIds: ["UNIT-2"], arrival: "2026-12-01", departure: "2026-12-03",
  roomAssignmentHistory: [
   { physicalUnitId: "UNIT-1", fromDate: "2026-12-01", toDate: "2026-12-02" },
   { physicalUnitId: "UNIT-2", fromDate: "2026-12-02" },
  ],
  source: "direct" as const, status: "checkedIn" as const, payerKind: "guest" as const, payerName: "Guest",
  paymentState: "partial" as const, folioBalance: 5000, identityReviewed: true, events: [],
  rateSnapshot: { version: 1 as const, propertyId: "PROP-CHECKOUT", ratePlanId: "RATE-LOCKED", ratePlanName: "Captured quote", currency: "EGP", roomTypeId: "RT-STD", arrival: "2026-12-01", departure: "2026-12-03", adults: 1, children: 0, baseOccupancy: 1, nightlyRates: [{ date: "2026-12-01", amountPiasters: 100000 }, { date: "2026-12-02", amountPiasters: 120000 }], subtotalPiasters: 220000, capturedAt: "2026-11-30T10:00:00.000Z" },
 };
 const folio = createEmptyFolioForReservation({ propertyId: "PROP-CHECKOUT", currency: "EGP", reservationId: reservation.id, guestName: "Guest", arrival: reservation.arrival, departure: reservation.departure });
 it("prepares every unposted night against the captured rate and room history", () => {
  expect(buildCheckoutRoomNightCharges({ folio, reservation })).toMatchObject({ ok: true, charges: [
   { amountPiasters: 100000, sourceReference: "room-night:RSV-CHECKOUT:2026-12-01:UNIT-1" },
   { amountPiasters: 120000, sourceReference: "room-night:RSV-CHECKOUT:2026-12-02:UNIT-2" },
  ] });
 });
 it("skips previously posted nights without duplicating them", () => {
  const first = buildReservationRoomNightCharge({ folio, reservation, nightDate: "2026-12-01", physicalUnitId: "UNIT-1" });
  if (!first.ok) throw new Error("Expected first night draft");
  expect(buildCheckoutRoomNightCharges({ folio: { ...folio, charges: [first.charge] }, reservation })).toMatchObject({ ok: true, skippedAlreadyPosted: 1, charges: [{ sourceReference: "room-night:RSV-CHECKOUT:2026-12-02:UNIT-2" }] });
 });
 it("blocks checkout when room assignment history overlaps across physical units", () => {
  const overlapping = { ...reservation, roomAssignmentHistory: [
   { physicalUnitId: "UNIT-1", fromDate: "2026-12-01", toDate: "2026-12-03" },
   { physicalUnitId: "UNIT-2", fromDate: "2026-12-01" },
  ] };
  expect(buildCheckoutRoomNightCharges({ folio, reservation: overlapping })).toMatchObject({ ok: false, reason: "ambiguous_room_assignment" });
 });
 it("blocks checkout when room assignment history has invalid or out-of-stay dates", () => {
  const invalid = { ...reservation, roomAssignmentHistory: [
   { physicalUnitId: "UNIT-1", fromDate: "2026-11-30", toDate: "2026-12-02" },
   { physicalUnitId: "UNIT-2", fromDate: "2026-12-02" },
  ] };
  expect(buildCheckoutRoomNightCharges({ folio, reservation: invalid })).toMatchObject({ ok: false, reason: "invalid_room_assignment_history" });
 });
 it("blocks checkout when a night has no historical room assignment", () => {
  const gap = { ...reservation, roomAssignmentHistory: [
   { physicalUnitId: "UNIT-1", fromDate: "2026-12-01", toDate: "2026-12-02" },
  ] };
  expect(buildCheckoutRoomNightCharges({ folio, reservation: gap })).toMatchObject({ ok: false, reason: "unit_not_assigned" });
 });
 it("does not invent room charges when no historical quote exists", () => {
  const { rateSnapshot: _snapshot, ...withoutSnapshot } = reservation;
  expect(buildCheckoutRoomNightCharges({ folio, reservation: withoutSnapshot })).toMatchObject({ ok: false, reason: "rate_snapshot_missing" });
 });
});
