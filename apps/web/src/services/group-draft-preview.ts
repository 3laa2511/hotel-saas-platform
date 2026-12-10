import type { GroupPayerScope, GroupReservationDraft } from "@/fixtures/group-reservation";
import type { ReservationRateSnapshot } from "@/fixtures/stay-operations";

export interface ReviewedGroupSummary {
  groupName: string;
  contactName: string;
  guestCount: number;
  roomCount: number;
  roomSubtotalPiasters: number;
  payerScope: GroupPayerScope;
  groupPayerName?: string;
  rooms: Array<{
    requestIndex: number;
    roomTypeId: string;
    physicalRoomId: string;
    adults: number;
    children: number;
    guests: Array<{ displayName: string; occupantType: "adult" | "child"; profileId?: string }> ;
    payerName: string;
    ratePlanName: string;
    rateSnapshot: ReservationRateSnapshot;
  }>;
}
export interface SavedGroupDraft {
  id: string; createdAt: string; sourceKey: string; propertyId: string; arrival: string; departure: string; currency: string;
  summary: ReviewedGroupSummary; sourceDraft: GroupReservationDraft;
}

/** Only the matching property and stable draft id may be updated. Review hashes are freshness checks, not identity. */
export function upsertLocalGroupDraft(current: readonly SavedGroupDraft[], propertyId: string, draft: SavedGroupDraft): SavedGroupDraft[] {
  if (!propertyId || draft.propertyId !== propertyId || draft.sourceDraft.propertyId !== propertyId) return [...current];
  const existing = current.find((item) => item.id === draft.id);
  if (existing && existing.propertyId !== propertyId) return [...current];
  if (!existing) return [draft, ...current];
  return current.map((item) => item.id === draft.id ? { ...draft, createdAt: item.createdAt } : item);
}

export function findReviewedGroupDraft(current: readonly SavedGroupDraft[], scope: { propertyId: string; currency: string; sourceKey: string | null; editingId: string | null }): SavedGroupDraft | undefined {
  if (!scope.sourceKey) return undefined;
  return current.find((draft) => draft.propertyId === scope.propertyId && draft.currency === scope.currency && draft.sourceKey === scope.sourceKey && (!scope.editingId || draft.id === scope.editingId));
}
