import { describe, expect, it } from "vitest";
import { findGuestNameDuplicateCandidates, normalizeGuestName } from "@/fixtures/guest-identity-review";

describe("guest name duplicate review", () => {
  it("normalizes whitespace, case, punctuation and Arabic diacritics", () => {
    expect(normalizeGuestName("  JOHN   DOE ")).toBe("john doe");
    expect(normalizeGuestName("مُحَمَّد ـ علي")).toBe("محمد علي");
  });

  it("groups exact normalized name collisions across rooming-list slots", () => {
    const result = findGuestNameDuplicateCandidates([
      { roomId: 1, roomNumber: 1, guestIndex: 0, displayName: "John Doe" },
      { roomId: 2, roomNumber: 2, guestIndex: 0, displayName: " john   doe " },
      { roomId: 2, roomNumber: 2, guestIndex: 1, displayName: "Jane Doe" },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]?.entries.map((entry) => entry.roomNumber)).toEqual([1, 2]);
  });

  it("does not treat blank names as duplicate candidates", () => {
    expect(findGuestNameDuplicateCandidates([
      { roomId: 1, roomNumber: 1, guestIndex: 0, displayName: " " },
      { roomId: 2, roomNumber: 2, guestIndex: 0, displayName: "" },
    ])).toEqual([]);
  });

  it("keeps distinct names separate and does not perform identity merges", () => {
    expect(findGuestNameDuplicateCandidates([
      { roomId: 1, roomNumber: 1, guestIndex: 0, displayName: "Ahmed Ali" },
      { roomId: 2, roomNumber: 2, guestIndex: 0, displayName: "Mohamed Ali" },
    ])).toEqual([]);
  });
});
