import { describe, expect, it } from "vitest";
import { floorDraftResponse, sameFloorDraft } from "./floor-draft-contract";
const id = "00000000-0000-4000-8000-000000000101";
const value = {
  typeId: id,
  raw: "001,VIP-01",
  capacity: 2,
  beds: 1,
  kind: "room" as const,
  wing: "",
  amenities: "WiFi",
};
describe("cloud floor draft", () => {
  it("compares snapshots regardless of PostgreSQL JSONB key order", () => {
    const reordered = {
      amenities: "WiFi",
      wing: "",
      kind: "room" as const,
      beds: 1,
      capacity: 2,
      raw: "001,VIP-01",
      typeId: id,
    };
    expect(sameFloorDraft({ [id]: value }, { [id]: reordered })).toBe(true);
    expect(sameFloorDraft({ [id]: value }, { [id]: { ...reordered, raw: "002" } })).toBe(false);
    expect(sameFloorDraft({}, { [id]: value })).toBe(false);
  });
  it("keeps conflict and revision explicit", () => {
    expect(
      floorDraftResponse.parse({ revision: 3, draft: { [id]: value }, conflict: true }).conflict,
    ).toBe(true);
    expect(floorDraftResponse.safeParse({ revision: -1, draft: {} }).success).toBe(false);
  });
});
