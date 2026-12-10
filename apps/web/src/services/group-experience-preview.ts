import type { Role } from "@/types";
import type { StayReservation } from "@/fixtures/stay-operations";
import { isValidCalendarDate } from "@/fixtures/reservation-simulation";
import type { PropertyStaffMember, StaffWorkTask } from "@/services/staff";

const managers: readonly Role[] = ["propertyManager", "frontDeskManager", "guestRelations", "operationsDirector", "companyOwner", "headOfficeAdmin"];
const viewers: readonly Role[] = [...managers, "frontDesk", "housekeepingManager", "maintenanceManager", "foodBeverageManager"];
export const canViewGroupExperience = (role: Role) => viewers.includes(role);
export const canManageGroupExperience = (role: Role) => managers.includes(role);

export type GroupExperienceStatus = "planned" | "coordinated" | "completed" | "cancelled" | "missed";
export type GroupExperienceKind = "arrival" | "departure" | "meal" | "activity" | "meeting" | "transfer" | "other";
export interface GroupExperienceSummary {
  id: string; propertyId: string; name: string; arrival: string; departure: string;
  roomCount: number; participantCount: number; inHouseCount: number; cancelledRoomCount: number;
  status: "expected" | "inHouse" | "departed" | "cancelled" | "inactive";
}
export interface GroupExperienceEvent { action: string; actorId: string; at: string; reason?: string }
export interface GroupExperienceItem {
  id: string; propertyId: string; groupId: string; kind: GroupExperienceKind; title: string;
  date: string; start: string; end: string; location: string; note: string; coordinatorId: string;
  staffTaskId?: string; status: GroupExperienceStatus; events: GroupExperienceEvent[];
}
export type GroupExperienceDraft = Omit<GroupExperienceItem, "id" | "propertyId" | "groupId" | "status" | "events">;
export type GroupExperienceFailure = "forbidden" | "actor_required" | "group_unavailable" | "invalid_details" | "invalid_coordinator" | "invalid_task" | "duplicate_id" | "not_found" | "invalid_transition" | "reason_required";

export function listGroupExperienceSummaries(propertyId: string, reservations: readonly StayReservation[]): GroupExperienceSummary[] {
  const groups = new Map<string, StayReservation[]>();
  if (!propertyId) return [];
  for (const item of reservations) {
    if (!item.groupPreview?.id || item.groupPreview.propertyId !== propertyId) continue;
    groups.set(item.groupPreview.id, [...(groups.get(item.groupPreview.id) ?? []), item]);
  }
  return [...groups.entries()].flatMap(([id, members]) => {
    const first = members[0]!;
    const count = first.groupPreview!.roomCount;
    if (!Number.isSafeInteger(count) || count < 1 || members.length !== count || new Set(members.map((item) => item.id)).size !== count
      || new Set(members.map((item) => item.groupPreview!.roomIndex)).size !== count
      || members.some((item) => item.groupPreview!.roomCount !== count || item.groupPreview!.roomIndex < 0 || item.groupPreview!.roomIndex >= count || !Number.isSafeInteger(item.groupPreview!.roomIndex))) return [];
    const active = members.filter((item) => ["confirmed", "checkedIn", "checkedOut"].includes(item.status));
    const dateMembers = active.length ? active : members;
    const arrivals = dateMembers.map((item) => item.arrival).sort();
    const departures = dateMembers.map((item) => item.departure).sort();
    const inHouseCount = active.filter((item) => item.status === "checkedIn").reduce((sum, item) => sum + item.guestCount, 0);
    return [{
      id, propertyId, name: first.groupPreview!.name, arrival: arrivals[0]!, departure: departures[departures.length - 1]!,
      roomCount: active.length, participantCount: active.reduce((sum, item) => sum + item.guestCount, 0), inHouseCount,
      cancelledRoomCount: members.filter((item) => item.status === "cancelled").length,
      status: !active.length ? (members.every((item) => item.status === "cancelled") ? "cancelled" as const : "inactive" as const) : inHouseCount ? "inHouse" as const : active.every((item) => item.status === "checkedOut") ? "departed" as const : "expected" as const,
    }];
  }).sort((a, b) => a.arrival.localeCompare(b.arrival) || a.id.localeCompare(b.id));
}
type Context = { propertyId: string; groupId: string; role: Role; actorId: string; at: string; reservations: readonly StayReservation[]; staff: readonly PropertyStaffMember[]; tasks: readonly StaffWorkTask[] };
type Result = { ok: true; items: GroupExperienceItem[]; item: GroupExperienceItem } | { ok: false; reason: GroupExperienceFailure };
const activeStaff = (staff: readonly PropertyStaffMember[], propertyId: string, id: string) => staff.some((item) => item.employeeId === id && item.propertyId === propertyId && item.employmentStatus === "active" && item.accountStatus === "active");
const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const kinds: readonly GroupExperienceKind[] = ["arrival", "departure", "meal", "activity", "meeting", "transfer", "other"];
function guard(input: Context): GroupExperienceFailure | null {
  if (!canManageGroupExperience(input.role)) return "forbidden";
  if (!activeStaff(input.staff, input.propertyId, input.actorId)) return "actor_required";
  if (!listGroupExperienceSummaries(input.propertyId, input.reservations).some((group) => group.id === input.groupId)) return "group_unavailable";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_details";
  return null;
}
function validateDraft(input: Context, draft: GroupExperienceDraft): GroupExperienceFailure | null {
  const group = listGroupExperienceSummaries(input.propertyId, input.reservations).find((item) => item.id === input.groupId);
  if (!group || group.status === "cancelled" || group.status === "departed" || group.status === "inactive") return "group_unavailable";
  if (!kinds.includes(draft.kind) || !draft.title.trim() || draft.title.trim().length > 120 || !draft.location.trim() || draft.location.trim().length > 160
    || draft.note.length > 500 || !isValidCalendarDate(draft.date) || draft.date < group.arrival || draft.date > group.departure
    || !validTime(draft.start) || !validTime(draft.end) || draft.start >= draft.end) return "invalid_details";
  if (!activeStaff(input.staff, input.propertyId, draft.coordinatorId)) return "invalid_coordinator";
  if (draft.staffTaskId && !input.tasks.some((task) => task.id === draft.staffTaskId && task.propertyId === input.propertyId && task.status !== "cancelled")) return "invalid_task";
  return null;
}
export function saveGroupExperienceItem(items: readonly GroupExperienceItem[], input: Context & { id: string; draft: GroupExperienceDraft; editing: boolean; reason?: string }): Result {
  const denied = guard(input) ?? validateDraft(input, input.draft);
  if (denied) return { ok: false, reason: denied };
  if (!input.id.trim()) return { ok: false, reason: "invalid_details" };
  const existing = items.find((item) => item.id === input.id);
  if (input.editing && (!existing || existing.propertyId !== input.propertyId || existing.groupId !== input.groupId)) return { ok: false, reason: "not_found" };
  if (!input.editing && existing) return { ok: false, reason: "duplicate_id" };
  if (existing && !["planned", "coordinated"].includes(existing.status)) return { ok: false, reason: "invalid_transition" };
  if (existing && !input.reason?.trim()) return { ok: false, reason: "reason_required" };
  const item: GroupExperienceItem = {
    ...input.draft, title: input.draft.title.trim(), location: input.draft.location.trim(), note: input.draft.note.trim(),
    id: input.id, propertyId: input.propertyId, groupId: input.groupId, status: "planned",
    events: [...(existing?.events ?? []), { action: existing ? "Plan revised; coordination must be reviewed again" : "Local itinerary item created", actorId: input.actorId, at: input.at, ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}) }],
  };
  return { ok: true, item, items: existing ? items.map((row) => row.id === item.id ? item : row) : [...items, item] };
}
const transitions: Record<GroupExperienceStatus, readonly GroupExperienceStatus[]> = {
  planned: ["coordinated", "cancelled"], coordinated: ["completed", "cancelled", "missed", "planned"], completed: [], cancelled: [], missed: [],
};
export function transitionGroupExperienceItem(items: readonly GroupExperienceItem[], input: Context & { id: string; status: GroupExperienceStatus; reason?: string }): Result {
  const denied = guard(input);
  if (denied) return { ok: false, reason: denied };
  const existing = items.find((item) => item.id === input.id && item.propertyId === input.propertyId && item.groupId === input.groupId);
  if (!existing) return { ok: false, reason: "not_found" };
  if (!transitions[existing.status].includes(input.status)) return { ok: false, reason: "invalid_transition" };
  if (["cancelled", "missed", "planned"].includes(input.status) && !input.reason?.trim()) return { ok: false, reason: "reason_required" };
  if (input.status === "coordinated") {
    const invalid = validateDraft(input, existing);
    if (invalid) return { ok: false, reason: invalid };
  }
  const group = listGroupExperienceSummaries(input.propertyId, input.reservations).find((row) => row.id === input.groupId);
  if ((group?.status === "cancelled" || group?.status === "inactive") && input.status !== "cancelled") return { ok: false, reason: "group_unavailable" };
  const item: GroupExperienceItem = { ...existing, status: input.status, events: [...existing.events, { action: "Local itinerary: " + input.status, actorId: input.actorId, at: input.at, ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}) }] };
  return { ok: true, item, items: items.map((row) => row.id === item.id ? item : row) };
}
