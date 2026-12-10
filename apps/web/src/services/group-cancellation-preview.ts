import { canManageStayReservations } from "@/config/access";
import type { Role } from "@/types";
import { createStayEventId, type StayReservation } from "@/fixtures/stay-operations";
import { createFolioEventId, type FolioRecord } from "@/services/folios";

export type GroupCancellationFailure = "forbidden" | "reason_required" | "actor_required" | "invalid_membership" | "invalid_selection" | "not_cancellable" | "folio_mismatch";
/** Cancel selected not-yet-arrived reservations in one local preview. Financial review is separate. */
export function cancelLinkedGroupReservations(input: {
  propertyId: string; groupId: string; role: Role; actorId: string; reason: string; at: string;
  reservationIds: readonly string[]; reservations: readonly StayReservation[]; folios: readonly FolioRecord[];
}): { ok: true; reservations: StayReservation[]; folios: FolioRecord[] } | { ok: false; reason: GroupCancellationFailure } {
  if (!canManageStayReservations(input.role)) return { ok: false, reason: "forbidden" };
  if (!input.actorId.trim()) return { ok: false, reason: "actor_required" };
  if (!input.reason.trim()) return { ok: false, reason: "reason_required" };
  const members = input.reservations.filter((item) => item.groupPreview?.id === input.groupId && item.groupPreview.propertyId === input.propertyId);
  const count = members[0]?.groupPreview?.roomCount;
  if (!input.groupId.trim() || !input.propertyId.trim() || !count || count !== members.length || new Set(members.map((member) => member.id)).size !== count
    || new Set(members.map((member) => member.groupPreview!.roomIndex)).size !== count
    || members.some((member) => member.groupPreview!.roomCount !== count || !Number.isSafeInteger(member.groupPreview!.roomIndex) || member.groupPreview!.roomIndex < 0 || member.groupPreview!.roomIndex >= count)) return { ok: false, reason: "invalid_membership" };
  const selected = new Set(input.reservationIds);
  if (!selected.size || selected.size !== input.reservationIds.length || [...selected].some((id) => !members.some((member) => member.id === id))) return { ok: false, reason: "invalid_selection" };
  const changed: StayReservation[] = [], folios: FolioRecord[] = [];
  for (const member of members.filter((item) => selected.has(item.id))) {
    if (member.status !== "confirmed") return { ok: false, reason: "not_cancellable" };
    const linked = input.folios.filter((folio) => folio.propertyId === input.propertyId && folio.reservationId === member.id);
    if (linked.length !== 1 || linked[0]!.id !== member.folioId) return { ok: false, reason: "folio_mismatch" };
    const folio = linked[0]!;
    changed.push({ ...member, status: "cancelled", cancellationReason: input.reason.trim(), events: [...member.events, { id: createStayEventId(member), at: input.at, action: "Group room cancelled — local preview; actor: " + input.actorId, reason: input.reason.trim() }] });
    folios.push({ ...folio, events: [...folio.events, { id: createFolioEventId(folio), at: input.at, action: "Group room cancelled; financial review required — local preview", reason: input.reason.trim() }] });
  }
  return { ok: true, reservations: changed, folios };
}
