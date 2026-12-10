import { describe, expect, it } from "vitest";
import { listGroupExperienceSummaries, saveGroupExperienceItem, transitionGroupExperienceItem, canViewGroupExperience, type GroupExperienceDraft } from "@/services/group-experience-preview";
import type { StayReservation } from "@/fixtures/stay-operations";
import type { PropertyStaffMember, StaffWorkTask } from "@/services/staff";
const at = "2026-12-10T10:00:00Z";
const member = (i: number, status: StayReservation["status"] = "confirmed", propertyId = "hotel-a"): StayReservation => ({
  id: "RSV-" + i, guestName: "Sample Guest", phone: "", guestCount: 2, adults: 2, children: 0, roomTypeId: "STD", roomIds: ["room-" + i], arrival: "2026-12-12", departure: "2026-12-14", source: "direct", status, payerKind: "guest", payerName: "Guest", paymentState: "unpaid", folioBalance: 0, identityReviewed: false, events: [],
  groupPreview: { id: "GROUP-1", propertyId, name: "Sample group", contactName: "Coordinator", roomIndex: i - 1, roomCount: 2, payerId: "payer", guests: [] },
});
const staff: PropertyStaffMember[] = [{ employeeId: "staff-1", accountId: "account-1", email: "staff@example.test", name: { ar: "موظف", en: "Staff" }, jobTitle: { ar: "استقبال", en: "Front Desk" }, role: "frontDesk", propertyId: "hotel-a", departmentId: "PILOT-FRONT", employmentStatus: "active", accountStatus: "active" }];
const task: StaffWorkTask = { id: "TASK-1", propertyId: "hotel-a", source: "general", title: "Prepare meeting", description: "Sample", location: "Lobby", priority: "normal", targetDepartmentId: "PILOT-FRONT", reportedByEmployeeId: "staff-1", status: "assigned", createdAt: at, events: [] };
const context = () => ({ propertyId: "hotel-a", groupId: "GROUP-1", role: "propertyManager" as const, actorId: "staff-1", at, reservations: [member(1), member(2)], staff, tasks: [task] });
const draft: GroupExperienceDraft = { kind: "arrival", title: "Welcome", date: "2026-12-12", start: "10:00", end: "11:00", location: "Lobby", note: "Prepare welcome desk", coordinatorId: "staff-1", staffTaskId: "TASK-1" };
describe("group experience preview", () => {
  it("derives counts and status from linked reservations without exposing guest records", () => {
    const result = listGroupExperienceSummaries("hotel-a", [member(1, "checkedIn"), member(2, "cancelled"), member(1, "confirmed", "hotel-b"), member(2, "confirmed", "hotel-b")]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ status: "inHouse", roomCount: 1, participantCount: 2, inHouseCount: 2, cancelledRoomCount: 1 });
    expect(result[0]).not.toHaveProperty("guestName");
    expect(listGroupExperienceSummaries("hotel-a", [member(1)])).toEqual([]);
    expect(listGroupExperienceSummaries("hotel-a", [member(1, "noShow"), member(2, "cancelled")])[0]?.status).toBe("inactive");
  });
  it("creates a scoped itinerary and links an existing task without mutation", () => {
    const original: never[] = [], result = saveGroupExperienceItem(original, { ...context(), id: "I-1", draft, editing: false });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.item).toMatchObject({ groupId: "GROUP-1", propertyId: "hotel-a", status: "planned", staffTaskId: "TASK-1" });
    expect(result.item.events).toHaveLength(1);
    expect(original).toEqual([]);
  });
  it("rejects guest access, inactive actors, foreign coordinators and foreign tasks", () => {
    expect(canViewGroupExperience("guest")).toBe(false);
    expect(saveGroupExperienceItem([], { ...context(), role: "guest", id: "I-1", draft, editing: false })).toEqual({ ok: false, reason: "forbidden" });
    expect(saveGroupExperienceItem([], { ...context(), actorId: "", id: "I-1", draft, editing: false })).toEqual({ ok: false, reason: "actor_required" });
    expect(saveGroupExperienceItem([], { ...context(), id: "I-1", draft: { ...draft, coordinatorId: "foreign" }, editing: false })).toEqual({ ok: false, reason: "invalid_coordinator" });
    expect(saveGroupExperienceItem([], { ...context(), id: "I-1", draft: { ...draft, staffTaskId: "foreign" }, editing: false })).toEqual({ ok: false, reason: "invalid_task" });
  });
  it("rejects invalid dates, times and cancelled group creation", () => {
    for (const invalid of [{ ...draft, date: "2026-12-15" }, { ...draft, start: "12:00" }, { ...draft, end: "25:00" }]) expect(saveGroupExperienceItem([], { ...context(), id: "I-1", draft: invalid, editing: false })).toEqual({ ok: false, reason: "invalid_details" });
    expect(saveGroupExperienceItem([], { ...context(), reservations: [member(1, "cancelled"), member(2, "cancelled")], id: "I-1", draft, editing: false })).toEqual({ ok: false, reason: "group_unavailable" });
  });
  it("requires a reason for revisions and resets coordination when revised", () => {
    const created = saveGroupExperienceItem([], { ...context(), id: "I-1", draft, editing: false });
    if (!created.ok) throw new Error(created.reason);
    const ready = transitionGroupExperienceItem(created.items, { ...context(), id: "I-1", status: "coordinated" });
    if (!ready.ok) throw new Error(ready.reason);
    expect(saveGroupExperienceItem(ready.items, { ...context(), id: "I-1", draft, editing: true })).toEqual({ ok: false, reason: "reason_required" });
    const revised = saveGroupExperienceItem(ready.items, { ...context(), id: "I-1", draft: { ...draft, title: "Updated welcome" }, editing: true, reason: "Arrival changed" });
    expect(revised.ok && revised.item.status).toBe("planned");
    expect(revised.ok && revised.item.events).toHaveLength(3);
  });
  it("keeps terminal history and blocks changes on a cancelled group except cancellation", () => {
    const created = saveGroupExperienceItem([], { ...context(), id: "I-1", draft, editing: false });
    if (!created.ok) throw new Error(created.reason);
    expect(transitionGroupExperienceItem(created.items, { ...context(), id: "I-1", status: "completed" })).toEqual({ ok: false, reason: "invalid_transition" });
    const cancelledContext = { ...context(), reservations: [member(1, "cancelled"), member(2, "cancelled")] };
    expect(transitionGroupExperienceItem(created.items, { ...cancelledContext, id: "I-1", status: "coordinated" })).toEqual({ ok: false, reason: "group_unavailable" });
    expect(transitionGroupExperienceItem(created.items, { ...cancelledContext, id: "I-1", status: "cancelled" })).toEqual({ ok: false, reason: "reason_required" });
    const done = transitionGroupExperienceItem(created.items, { ...cancelledContext, id: "I-1", status: "cancelled", reason: "Group cancelled" });
    expect(done.ok && done.item.events).toHaveLength(2);
    if (!done.ok) return;
    expect(transitionGroupExperienceItem(done.items, { ...context(), id: "I-1", status: "planned", reason: "Reopen" })).toEqual({ ok: false, reason: "invalid_transition" });
  });
});
