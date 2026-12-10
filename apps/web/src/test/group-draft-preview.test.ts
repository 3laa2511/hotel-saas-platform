import { describe, expect, it } from "vitest";
import { findReviewedGroupDraft, upsertLocalGroupDraft, type SavedGroupDraft } from "@/services/group-draft-preview";
const draft = (id: string, propertyId = "hotel-a", sourceKey = "review-v1", currency = "EGP"): SavedGroupDraft => ({
  id, propertyId, sourceKey, currency, arrival: "2026-12-12", departure: "2026-12-14", createdAt: "2026-12-10T10:00:00Z",
  summary: { groupName: id, contactName: "Coordinator", guestCount: 2, roomCount: 1, roomSubtotalPiasters: 10000, payerScope: "room", rooms: [] },
  sourceDraft: { propertyId, groupName: id, contactName: "Coordinator", arrival: "2026-12-12", departure: "2026-12-14", payerScope: "room", rooms: [], source: "direct" },
});
describe("property-scoped group drafts", () => {
  it("keeps independent draft IDs even when two reviews have identical content", () => {
    const first = draft("first"), second = draft("second");
    const rows = upsertLocalGroupDraft(upsertLocalGroupDraft([], "hotel-a", first), "hotel-a", second);
    expect(rows.map((row) => row.id)).toEqual(["second", "first"]);
    expect(findReviewedGroupDraft(rows, { propertyId: "hotel-a", currency: "EGP", sourceKey: "review-v1", editingId: "first" })?.id).toBe("first");
    expect(findReviewedGroupDraft(rows, { propertyId: "hotel-a", currency: "EGP", sourceKey: "review-v1", editingId: null })).toBeUndefined();
  });
  it("updates the same draft after a fresh review and preserves creation time", () => {
    const first = draft("first"), second = draft("second");
    const rows = upsertLocalGroupDraft([first, second], "hotel-a", { ...first, sourceKey: "review-v2", createdAt: "later" });
    expect(rows).toHaveLength(2);
    expect(rows[0]?.createdAt).toBe(first.createdAt);
    expect(rows[0]?.sourceKey).toBe("review-v2");
    expect(rows[1]).toBe(second);
    expect(findReviewedGroupDraft(rows, { propertyId: "hotel-a", currency: "EGP", sourceKey: "review-v1", editingId: "first" })).toBeUndefined();
  });
  it("rejects cross-property writes and ID collisions", () => {
    const a = draft("first"), b = draft("first", "hotel-b");
    expect(upsertLocalGroupDraft([a], "hotel-b", b)).toEqual([a]);
    expect(upsertLocalGroupDraft([], "hotel-b", a)).toEqual([]);
    expect(upsertLocalGroupDraft([], "hotel-a", { ...a, sourceDraft: { ...a.sourceDraft, propertyId: "hotel-b" } })).toEqual([]);
  });
  it("rejects stale currency or review and missing editing identity", () => {
    const rows = [draft("first")];
    for (const scope of [
      { propertyId: "hotel-b", currency: "EGP", sourceKey: "review-v1", editingId: "first" },
      { propertyId: "hotel-a", currency: "SAR", sourceKey: "review-v1", editingId: "first" },
      { propertyId: "hotel-a", currency: "EGP", sourceKey: null, editingId: "first" },
      { propertyId: "hotel-a", currency: "EGP", sourceKey: "review-v1", editingId: "second" },
    ]) expect(findReviewedGroupDraft(rows, scope)).toBeUndefined();
  });
});
