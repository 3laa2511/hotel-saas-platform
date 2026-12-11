import { describe, expect, it } from "vitest";
import { buildGroupReservationDraft, buildGroupBillingPreview, createGroupReservationPreviewId, createUniqueGroupReservationPreviewId, createGroupReservationReviewFingerprint, type GroupReservationDraft } from "@/fixtures/group-reservation";
import type { ReservationRateSnapshot } from "@/fixtures/stay-operations";
import { addReceivableAccount, createReceivablesPreview, transferConfirmedGroupFoliosToReceivables, getReceivableCustomerStatement, createReceivablePaymentDraft, recordReceivableRefund, cancelGroupReceivableInvoices } from "@/services/accounts-receivable-preview";
import type { FolioRecord } from "@/fixtures/folio-simulation";

function draft(overrides: Partial<GroupReservationDraft> = {}): GroupReservationDraft {
  return {
    propertyId: "property-1", groupName: "Conference Team", arrival: "2026-12-10", departure: "2026-12-12",
    contactName: "Coordinator", contactEmail: "coordinator@example.com", payerScope: "room", source: "corporate",
    rooms: [
      { roomTypeId: "STD", adults: 2, children: 0, assignedGuests: [{ draftId: "guest-1", displayName: "Guest One", occupantType: "adult" }, { draftId: "guest-2", displayName: "Guest Two", occupantType: "adult" }], payerScope: "room", payerId: "company-1", payerName: "Conference Ltd", payerContact: "accounts@example.com", ratePlanId: "RATE-A", quotedAmountMinor: 50000, currency: "EGP" },
      { roomTypeId: "DLX", adults: 1, children: 1, assignedGuests: [{ draftId: "guest-3", displayName: "Guest Three", occupantType: "adult" }, { draftId: "guest-4", displayName: "Guest Four", occupantType: "child" }], payerScope: "room", payerId: "guest-3" },
    ],
    ...overrides,
  };
}

describe("group reservation draft", () => {
  it("validates a multi-room group while keeping room-level guests, payer and rate references separate", () => {
    const result = buildGroupReservationDraft(draft());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.roomCount).toBe(2);
      expect(result.guestCount).toBe(4);
      expect(result.draft.rooms[0]?.payerId).toBe("company-1");
      expect(result.draft.rooms[0]?.payerName).toBe("Conference Ltd");
      expect(result.draft.rooms[0]?.payerContact).toBe("accounts@example.com");
      expect(result.draft.rooms[1]?.payerId).toBe("guest-3");
      expect(result.draft.rooms[0]?.assignedGuests[0]?.displayName).toBe("Guest One");
      expect(result.draft.rooms[1]?.assignedGuests[1]?.occupantType).toBe("child");
      expect(result.draft.rooms[0]?.ratePlanId).toBe("RATE-A");
      expect(result.draft.rooms[0]?.quotedAmountMinor).toBe(50000);
      expect(result.draft.rooms[1]?.ratePlanId).toBeUndefined();
    }
  });
  it("rejects missing property/group/contact details and invalid dates", () => {
    expect(buildGroupReservationDraft(draft({ propertyId: " " }))).toEqual({ ok: false, reason: "missingDetails" });
    expect(buildGroupReservationDraft(draft({ arrival: "2026-12-12", departure: "2026-12-12" }))).toEqual({ ok: false, reason: "invalidDates" });
  });
  it("rejects empty groups, invalid occupancy and duplicate guest assignment", () => {
    expect(buildGroupReservationDraft(draft({ rooms: [] }))).toEqual({ ok: false, reason: "emptyGroup" });
    expect(buildGroupReservationDraft(draft({ rooms: [{ roomTypeId: "STD", adults: 0, children: 0, assignedGuests: [], payerScope: "room", payerId: "x" }] }))).toEqual({ ok: false, reason: "invalidOccupancy" });
    const duplicate = draft().rooms.map((room) => ({
      ...room,
      assignedGuests: room.assignedGuests.map((guest, index) => ({
        ...guest,
        draftId: index === 0 ? "guest-1" : guest.draftId,
        occupantType: guest.occupantType,
      })),
    }));
    expect(buildGroupReservationDraft(draft({ rooms: duplicate }))).toEqual({ ok: false, reason: "duplicateGuest" });
    const missingName = draft().rooms.map((room, index) => index === 0
      ? { ...room, assignedGuests: room.assignedGuests.map((guest, guestIndex) => guestIndex === 0 ? { ...guest, displayName: " " } : guest) }
      : room);
    expect(buildGroupReservationDraft(draft({ rooms: missingName }))).toEqual({ ok: false, reason: "missingGuestDetails" });
  });
  it("requires payer responsibility and rejects invalid monetary snapshots", () => {
    const noPayer = draft().rooms.map((room) => ({ ...room, payerId: " " }));
    expect(buildGroupReservationDraft(draft({ rooms: noPayer }))).toEqual({ ok: false, reason: "missingPayer" });
    const invalidQuote = draft().rooms.map((room, index) => index === 0 ? { ...room, quotedAmountMinor: -1 } : room);
    expect(buildGroupReservationDraft(draft({ rooms: invalidQuote }))).toEqual({ ok: false, reason: "invalidQuote" });
  });
  it("keeps immutable rate snapshots independent for each group room and rejects mismatches", () => {
    const snapshot = (roomTypeId: string, ratePlanId: string, adults: number, children: number, nightly: number): ReservationRateSnapshot => ({
      version: 1, propertyId: "property-1", ratePlanId, ratePlanName: ratePlanId, currency: "EGP", roomTypeId,
      arrival: "2026-12-10", departure: "2026-12-12", adults, children, baseOccupancy: 2,
      nightlyRates: [{ date: "2026-12-10", amountPiasters: nightly }, { date: "2026-12-11", amountPiasters: nightly }],
      subtotalPiasters: nightly * 2, capturedAt: "2026-12-01T12:00:00.000Z",
    });
    const source = draft();
    source.rooms[0] = { ...source.rooms[0]!, rateSnapshot: snapshot("STD", "RATE-STD", 2, 0, 25000), ratePlanId: "RATE-STD", baseOccupancy: 2, quotedAmountMinor: 50000, currency: "EGP" };
    source.rooms[1] = { ...source.rooms[1]!, rateSnapshot: snapshot("DLX", "RATE-DLX", 1, 1, 30000), ratePlanId: "RATE-DLX", baseOccupancy: 2, quotedAmountMinor: 60000, currency: "EGP" };
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.rooms[0]?.rateSnapshot?.ratePlanId).toBe("RATE-STD");
      expect(result.draft.rooms[0]?.rateSnapshot?.subtotalPiasters).toBe(50000);
      expect(result.draft.rooms[1]?.rateSnapshot?.ratePlanId).toBe("RATE-DLX");
      expect(result.draft.rooms[1]?.rateSnapshot?.subtotalPiasters).toBe(60000);
    }
    source.rooms[1] = { ...source.rooms[1]!, rateSnapshot: { ...source.rooms[1]!.rateSnapshot!, roomTypeId: "STD" } };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
    source.rooms[1] = { ...source.rooms[1]!, rateSnapshot: { ...source.rooms[1]!.rateSnapshot!, roomTypeId: "DLX", subtotalPiasters: 70000 }, quotedAmountMinor: 70000 };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
    source.rooms[1] = { ...source.rooms[1]!, rateSnapshot: { ...source.rooms[1]!.rateSnapshot!, roomTypeId: "DLX", nightlyRates: [{ date: "2026-12-11", amountPiasters: 30000 }, { date: "2026-12-12", amountPiasters: 30000 }] } };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
  });
  it("deep-copies each room rate snapshot and rejects a mismatched occupancy basis or mixed currency", () => {
    const source = draft();
    source.rooms[0] = { ...source.rooms[0]!, rateSnapshot: {
      version: 1, propertyId: "property-1", ratePlanId: "RATE-STD", ratePlanName: "Standard", currency: "EGP", roomTypeId: "STD",
      arrival: "2026-12-10", departure: "2026-12-12", adults: 2, children: 0, baseOccupancy: 2,
      nightlyRates: [{ date: "2026-12-10", amountPiasters: 25000 }, { date: "2026-12-11", amountPiasters: 25000 }],
      subtotalPiasters: 50000, capturedAt: "2026-12-01T12:00:00.000Z",
    }, ratePlanId: "RATE-STD", baseOccupancy: 2, quotedAmountMinor: 50000, currency: "EGP" };
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.rooms[0]?.rateSnapshot).not.toBe(source.rooms[0]?.rateSnapshot);
      expect(result.draft.rooms[0]?.rateSnapshot?.nightlyRates).not.toBe(source.rooms[0]?.rateSnapshot?.nightlyRates);
      expect(result.draft.rooms[0]?.rateSnapshot?.nightlyRates[0]).not.toBe(source.rooms[0]?.rateSnapshot?.nightlyRates[0]);
      result.draft.rooms[0]!.rateSnapshot!.nightlyRates[0]!.amountPiasters = 1;
      expect(source.rooms[0]!.rateSnapshot!.nightlyRates[0]!.amountPiasters).toBe(25000);
    }
    source.rooms[0] = { ...source.rooms[0]!, baseOccupancy: 1 };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
    source.rooms[0] = { ...source.rooms[0]!, baseOccupancy: 2, currency: "USD" };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
  });
  it("rejects unsafe guest counts and incomplete quote audit metadata", () => {
    const unsafe = draft();
    unsafe.rooms[0] = { ...unsafe.rooms[0]!, adults: Number.MAX_SAFE_INTEGER + 1 };
    expect(buildGroupReservationDraft(unsafe)).toEqual({ ok: false, reason: "invalidOccupancy" });

    const source = draft();
    source.rooms[0] = { ...source.rooms[0]!, rateSnapshot: {
      version: 1, propertyId: "property-1", ratePlanId: "RATE-STD", ratePlanName: "Standard", currency: "EGP", roomTypeId: "STD",
      arrival: "2026-12-10", departure: "2026-12-12", adults: 2, children: 0, baseOccupancy: 2,
      nightlyRates: [{ date: "2026-12-10", amountPiasters: 25000 }, { date: "2026-12-11", amountPiasters: 25000 }],
      subtotalPiasters: 50000, capturedAt: "not-a-timestamp",
    }, ratePlanId: "RATE-STD", baseOccupancy: 2, quotedAmountMinor: 50000, currency: "EGP" };
    expect(buildGroupReservationDraft(source)).toEqual({ ok: false, reason: "invalidQuote" });
  });
  it("retains a selected guest-profile reference independently from the payer", () => {
    const source = draft();
    source.rooms[0]!.assignedGuests[0] = { ...source.rooms[0]!.assignedGuests[0]!, profileId: "GUEST-PREVIEW-0001" };
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.rooms[0]?.assignedGuests[0]?.profileId).toBe("GUEST-PREVIEW-0001");
      expect(result.draft.rooms[0]?.payerId).toBe("company-1");
    }
  });
  it("retains group-level payer details and enforces one consistent payer across every room", () => {
    const source = draft({
      payerScope: "group",
      groupPayerName: "Acme Group",
      groupPayerContact: "+201000000000",
      rooms: draft().rooms.map((room) => ({
        ...room,
        payerScope: "group",
        payerId: "GROUP-PAYER-1",
        payerName: "Acme Group",
        payerContact: "+201000000000",
      })),
    });
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.groupPayerName).toBe("Acme Group");
      expect(result.draft.groupPayerContact).toBe("+201000000000");
      expect(result.draft.rooms.every((room) => room.payerId === "GROUP-PAYER-1")).toBe(true);
    }

    expect(buildGroupReservationDraft(draft({
      payerScope: "group",
      groupPayerName: "Acme Group",
      groupPayerContact: "+201000000000",
    }))).toEqual({ ok: false, reason: "missingPayer" });

    expect(buildGroupReservationDraft(draft({
      payerScope: "group",
      groupPayerName: "Acme Group",
      groupPayerContact: "+201000000000",
      rooms: source.rooms.map((room, index) => index === 1 ? { ...room, payerId: "OTHER-PAYER" } : room),
    }))).toEqual({ ok: false, reason: "missingPayer" });

    expect(buildGroupReservationDraft(draft({
      payerScope: "room",
      rooms: draft().rooms.map((room, index) => index === 1 ? { ...room, payerScope: "group" } : room),
    }))).toEqual({ ok: false, reason: "missingPayer" });
  });
  it("does not mutate the caller's room or guest arrays", () => {
    const source = draft();
    const original = source.rooms[0]!.assignedGuests.map((guest) => ({ ...guest }));
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    expect(source.rooms[0]!.assignedGuests).toEqual(original);
  });
});

describe("group reservation billing handoff preview", () => {
  it("keeps one invoice per room while grouping both under the same group payer account", () => {
    const source = draft({
      payerScope: "group", groupPayerName: "Acme Group", groupPayerContact: "billing@acme.example",
      rooms: draft().rooms.map((room, index) => ({
        ...room, payerScope: "group", payerId: "ACME-ACCOUNT", payerName: "Acme Group",
        payerContact: "billing@acme.example", currency: "EGP",
        quotedAmountMinor: index === 0 ? 50000 : 30000,
      })),
    });
    const result = buildGroupBillingPreview(source);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.preview).toMatchObject({
      totalMinor: 80000, invoiceCount: 2, currency: "EGP",
      status: "awaiting_folios_and_account_link",
      invoices: [
        { payerId: "ACME-ACCOUNT", payerName: "Acme Group", amountMinor: 50000, roomIndexes: [0] },
        { payerId: "ACME-ACCOUNT", payerName: "Acme Group", amountMinor: 30000, roomIndexes: [1] },
      ],
    });
  });
  it("keeps separate payer invoices and never combines different currencies", () => {
    const source = draft({ rooms: draft().rooms.map((room, index) => ({ ...room, quotedAmountMinor: 50000 + index * 1000, currency: "EGP" })) });
    const result = buildGroupBillingPreview(source);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.preview).toMatchObject({ totalMinor: 101000, invoiceCount: 2 });
    const mixed = buildGroupBillingPreview({ ...source, rooms: source.rooms.map((room, index) => index === 1 ? { ...room, currency: "SAR" } : room) });
    expect(mixed).toEqual({ ok: false, reason: "currency_mismatch" });
  });
  it("rejects missing room quotes and unsafe totals", () => {
    const missing = draft();
    const roomWithoutQuote = { ...missing.rooms[0]! };
    delete roomWithoutQuote.quotedAmountMinor;
    missing.rooms[0] = roomWithoutQuote;
    expect(buildGroupBillingPreview(missing)).toEqual({ ok: false, reason: "missing_room_quote" });
    const overflow = draft({ rooms: draft().rooms.map((room) => ({ ...room, quotedAmountMinor: Number.MAX_SAFE_INTEGER, currency: "EGP" })) });
    expect(buildGroupBillingPreview(overflow)).toEqual({ ok: false, reason: "invalid_amount" });
  });
});

describe("group reservation review fingerprint", () => {
  it("stays stable for unchanged review inputs and changes when source data changes", () => {
    const source = {
      propertyId: "property-1",
      arrival: "2026-12-10",
      departure: "2026-12-12",
      roomStates: [{ id: "R-101", occupancy: "vacant" }],
      reservations: [],
      ratePlans: [{ id: "RATE-A", version: 1 }],
      rooms: [{ roomTypeId: "STD", adults: 2, children: 0 }],
    };
    const first = createGroupReservationReviewFingerprint(source);
    expect(createGroupReservationReviewFingerprint(source)).toBe(first);
    expect(createGroupReservationReviewFingerprint({
      ...source,
      roomStates: [{ id: "R-101", occupancy: "occupied" }],
    })).not.toBe(first);
    expect(createGroupReservationReviewFingerprint({
      ...source,
      ratePlans: [{ id: "RATE-A", version: 2 }],
    })).not.toBe(first);
    expect(createGroupReservationReviewFingerprint({
      ...source,
      departure: "2026-12-13",
    })).not.toBe(first);
  });
});


describe("group reservation local draft identifiers", () => {
  it("creates unique references for multiple drafts saved in the same millisecond", () => {
    const timestamp = 1_796_414_400_000;
    expect(createGroupReservationPreviewId(timestamp, 1)).not.toBe(createGroupReservationPreviewId(timestamp, 2));
    expect(createGroupReservationPreviewId(timestamp, 1)).toMatch(/^GRP-DRAFT-[0-9A-Z]+-1$/);
  });

  it("rejects invalid timestamp and sequence values", () => {
    expect(() => createGroupReservationPreviewId(-1, 1)).toThrow(RangeError);
    expect(() => createGroupReservationPreviewId(1, 0)).toThrow(RangeError);
    expect(() => createGroupReservationPreviewId(Number.MAX_SAFE_INTEGER + 1, 1)).toThrow(RangeError);
  });
});

describe("confirmed group receivables handoff", () => {
  const confirmedGroup = draft({
    payerScope: "group", groupPayerName: "Conference Ltd", groupPayerContact: "accounts@example.com",
    rooms: draft().rooms.map((room) => ({
      ...room, payerScope: "group", payerId: "company-1", payerName: "Conference Ltd",
      payerContact: "accounts@example.com", quotedAmountMinor: 50000, currency: "EGP",
    })),
  });
  const folio = (id: string, reservationId: string): FolioRecord => ({
    propertyId: "property-1", currency: "EGP", id, reservationId, guestName: "Group Guest",
    stayDates: "2026-12-10 → 2026-12-12",
    charges: [{ id: "CH-" + id, description: { ar: "إقامة", en: "Stay" }, category: "room", amountPiasters: 50000 }],
    payments: [], events: [],
  });
  function stateWithAccount(creditLimitMinor: number | null = null) {
    const initial = createReceivablesPreview("property-1");
    const result = addReceivableAccount(initial, {
      id: "AR-COMPANY-1", name: "Conference Ltd", type: "corporate", currency: "EGP",
      creditLimitMinor, paymentTermsDays: 15, actorId: "FINANCE",
      at: "2026-12-01T10:00:00.000Z",
    });
    if (!result.ok) throw new Error("AR account setup failed");
    return result.state;
  }
  const input = (overrides: Partial<Parameters<typeof transferConfirmedGroupFoliosToReceivables>[1]> = {}) => ({
    groupId: "GRP-100", confirmed: true, idempotencyKey: "GRP-100-CONFIRM-1",
    draft: confirmedGroup,
    folios: [{ roomIndex: 0, folio: folio("FOL-G1", "RSV-G1") }, { roomIndex: 1, folio: folio("FOL-G2", "RSV-G2") }],
    accountIdByPayerId: { "company-1": "AR-COMPANY-1" },
    issueDate: "2026-12-10", actorId: "FINANCE", at: "2026-12-10T10:00:00.000Z",
    ...overrides,
  });
  it("creates one invoice per confirmed room folio and groups them on the same company statement", () => {
    const result = transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.invoices).toHaveLength(2);
    expect(result.value.invoices.map((invoice) => invoice.folioId)).toEqual(["FOL-G1", "FOL-G2"]);
    expect(result.value.invoices.every((invoice) => invoice.accountId === "AR-COMPANY-1" && invoice.groupId === "GRP-100")).toBe(true);
    const statement = getReceivableCustomerStatement(result.state, "AR-COMPANY-1", "2026-12-10", "2026-12-10");
    expect(statement?.entries.filter((entry) => entry.type === "invoice")).toHaveLength(2);
    expect(statement?.closingBalanceMinor).toBe(100000);
  });
  it("replays the same idempotency key without creating duplicate invoices", () => {
    const first = transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input());
    if (!first.ok) throw new Error("Group transfer failed");
    const replay = transferConfirmedGroupFoliosToReceivables(first.state, input());
    expect(replay.ok).toBe(true);
    if (replay.ok) {
      expect(replay.value.replayed).toBe(true);
      expect(replay.state.invoices).toHaveLength(2);
      expect(replay.value.invoices).toHaveLength(2);
    }
  });
  it("rejects reuse of an idempotency key with a changed folio or payer mapping", () => {
    const first = transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input());
    if (!first.ok) throw new Error("Group transfer failed");
    expect(transferConfirmedGroupFoliosToReceivables(first.state, input({
      folios: [{ roomIndex: 0, folio: folio("FOL-CHANGED", "RSV-G1") }, { roomIndex: 1, folio: folio("FOL-G2", "RSV-G2") }],
    }))).toMatchObject({ ok: false, reason: "idempotency_conflict" });
    expect(transferConfirmedGroupFoliosToReceivables(first.state, input({
      idempotencyKey: "different-key",
    }))).toMatchObject({ ok: false, reason: "idempotency_conflict" });
    expect(first.state.invoices).toHaveLength(2);
  });
  it("rolls back the entire group when one room exceeds account credit or has no payer mapping", () => {
    const initial = stateWithAccount(75000);
    const result = transferConfirmedGroupFoliosToReceivables(initial, input());
    expect(result).toMatchObject({ ok: false, reason: "credit_limit_exceeded" });
    expect(initial.invoices).toHaveLength(0);
    expect(initial.events).toHaveLength(1);
    expect(transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input({
      accountIdByPayerId: {},
    }))).toMatchObject({ ok: false, reason: "payer_account_missing" });
  });
  it("rejects an unconfirmed group, incomplete folio set and duplicate folio identifiers", () => {
    expect(transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input({ confirmed: false }))).toMatchObject({ ok: false, reason: "group_not_confirmed" });
    expect(transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input({ folios: [] }))).toMatchObject({ ok: false, reason: "folio_count_mismatch" });
    expect(transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input({
      folios: [{ roomIndex: 0, folio: folio("DUP", "RSV-1") }, { roomIndex: 1, folio: folio("DUP", "RSV-2") }],
    }))).toMatchObject({ ok: false, reason: "duplicate_folio" });
  });
  it("supports partial payment on one room invoice while the other room remains open", () => {
    const issued = transferConfirmedGroupFoliosToReceivables(stateWithAccount(), input());
    if (!issued.ok) throw new Error("Group transfer failed");
    const payment = createReceivablePaymentDraft(issued.state, {
      id: "GROUP-PAY-1", invoiceId: issued.value.invoices[0]!.id,
      method: "cash", amountMinor: 20000, actorId: "CASHIER", at: "2026-12-10T12:00:00.000Z",
    });
    expect(payment.ok).toBe(true);
    if (payment.ok) {
      expect(payment.state.invoices.find((invoice) => invoice.id === issued.value.invoices[0]!.id)?.status).toBe("partially_paid");
      const statement = getReceivableCustomerStatement(payment.state, "AR-COMPANY-1", "2026-12-10", "2026-12-10");
      expect(statement?.closingBalanceMinor).toBe(80000);
    }
  });
});

describe("group receivable cancellation and refunds", () => {
  const group = draft({
    payerScope: "group", groupPayerName: "Conference Ltd", groupPayerContact: "accounts@example.com",
    rooms: draft().rooms.map((room) => ({ ...room, payerScope: "group", payerId: "company-1", payerName: "Conference Ltd", payerContact: "accounts@example.com", quotedAmountMinor: 50000, currency: "EGP" })),
  });
  const makeFolio = (id: string, reservationId: string): FolioRecord => ({
    propertyId: "property-1", currency: "EGP", id, reservationId, guestName: "Group Guest",
    stayDates: "2026-12-10 → 2026-12-12",
    charges: [{ id: "CH-" + id, description: { ar: "إقامة", en: "Stay" }, category: "room", amountPiasters: 50000 }],
    payments: [], events: [],
  });
  function issueGroup() {
    const initial = createReceivablesPreview("property-1");
    const account = addReceivableAccount(initial, { id: "AR-COMPANY-1", name: "Conference Ltd", type: "corporate", currency: "EGP", paymentTermsDays: 15, actorId: "FINANCE" });
    if (!account.ok) throw new Error("AR account setup failed");
    const issued = transferConfirmedGroupFoliosToReceivables(account.state, {
      groupId: "GRP-CANCEL", confirmed: true, idempotencyKey: "GRP-CANCEL-1", draft: group,
      folios: [{ roomIndex: 0, folio: makeFolio("FOL-C1", "RSV-C1") }, { roomIndex: 1, folio: makeFolio("FOL-C2", "RSV-C2") }],
      accountIdByPayerId: { "company-1": "AR-COMPANY-1" }, issueDate: "2026-12-10", actorId: "FINANCE",
      at: "2026-12-10T10:00:00.000Z",
    });
    if (!issued.ok) throw new Error("Group transfer failed");
    return issued;
  }
  it("requires confirmed receipts to be fully refunded before canceling a group, then voids every invoice atomically", () => {
    const issued = issueGroup();
    const paid = createReceivablePaymentDraft(issued.state, {
      id: "GROUP-FULL-PAY", invoiceId: issued.value.invoices[0]!.id,
      method: "cash", amountMinor: 50000, actorId: "CASHIER", at: "2026-12-11T09:00:00.000Z",
    });
    if (!paid.ok) throw new Error("Payment failed");
    expect(cancelGroupReceivableInvoices(paid.state, {
      groupId: "GRP-CANCEL", actorId: "FINANCE", reason: "Group canceled",
    })).toMatchObject({ ok: false, reason: "refund_required" });
    const refund = recordReceivableRefund(paid.state, {
      id: "GROUP-REFUND-1", paymentId: "GROUP-FULL-PAY", amountMinor: 50000,
      reason: "Refund after group cancellation", actorId: "FINANCE", at: "2026-12-12T10:00:00.000Z",
    });
    expect(refund.ok).toBe(true);
    if (!refund.ok) return;
    expect(recordReceivableRefund(refund.state, {
      id: "GROUP-REFUND-OVER", paymentId: "GROUP-FULL-PAY", amountMinor: 1,
      reason: "Over refund", actorId: "FINANCE",
    })).toMatchObject({ ok: false, reason: "refund_exceeds_payment" });
    const canceled = cancelGroupReceivableInvoices(refund.state, {
      groupId: "GRP-CANCEL", actorId: "FINANCE", reason: "Approved group cancellation",
      at: "2026-12-12T11:00:00.000Z",
    });
    expect(canceled.ok).toBe(true);
    if (canceled.ok) {
      expect(canceled.value.every((invoice) => invoice.status === "voided")).toBe(true);
      expect(canceled.state.invoices.every((invoice) => invoice.status === "voided")).toBe(true);
      expect(getReceivableCustomerStatement(canceled.state, "AR-COMPANY-1", "2026-12-10", "2026-12-13")?.closingBalanceMinor).toBe(0);
    }
  });
});

 it("creates distinct group references independently of the component clock or sequence", () => {
  const first = createUniqueGroupReservationPreviewId();
  const second = createUniqueGroupReservationPreviewId();
  expect(first).not.toBe(second);
  expect(first).toMatch(/^GRP-DRAFT-[0-9a-f-]{36}$/);
  expect(second).toMatch(/^GRP-DRAFT-[0-9a-f-]{36}$/);
});
