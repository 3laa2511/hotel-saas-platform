import { describe, expect, it } from "vitest";
import { buildGroupReservationDraft, type GroupReservationDraft } from "@/fixtures/group-reservation";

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
  it("retains group-level payer details as draft metadata", () => {
    const result = buildGroupReservationDraft(draft({ payerScope: "group", groupPayerName: "Acme Group", groupPayerContact: "+201000000000" }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.groupPayerName).toBe("Acme Group");
      expect(result.draft.groupPayerContact).toBe("+201000000000");
    }
  });
  it("does not mutate the caller's room or guest arrays", () => {
    const source = draft();
    const original = source.rooms[0]!.assignedGuests.map((guest) => ({ ...guest }));
    const result = buildGroupReservationDraft(source);
    expect(result.ok).toBe(true);
    expect(source.rooms[0]!.assignedGuests).toEqual(original);
  });
});
