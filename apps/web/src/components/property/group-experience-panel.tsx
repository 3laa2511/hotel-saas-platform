import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useGroupExperiencePreview } from "@/providers/group-experience-preview-provider";
import { canViewGroupExperience, canManageGroupExperience, listGroupExperienceSummaries, saveGroupExperienceItem, transitionGroupExperienceItem, type GroupExperienceDraft, type GroupExperienceItem, type GroupExperienceKind, type GroupExperienceStatus, type GroupExperienceFailure } from "@/services/group-experience-preview";
const kindLabels: Record<GroupExperienceKind, [string, string]> = { arrival: ["الوصول", "Arrival"], departure: ["المغادرة", "Departure"], meal: ["الوجبات", "Meal"], activity: ["نشاط", "Activity"], meeting: ["اجتماع", "Meeting"], transfer: ["تنسيق انتقال", "Transfer coordination"], other: ["أخرى", "Other"] };
const statusLabels: Record<GroupExperienceStatus, [string, string]> = { planned: ["مخطط", "Planned"], coordinated: ["منسق محليًا", "Coordinated locally"], completed: ["مكتمل", "Completed"], cancelled: ["ملغي", "Cancelled"], missed: ["لم ينفذ", "Missed"] };
const groupStatuses = { expected: ["متوقعة", "Expected"], inHouse: ["داخل الفندق", "In house"], departed: ["غادرت", "Departed"], cancelled: ["ملغاة", "Cancelled"], inactive: ["غير نشطة", "Inactive"] } as const;
const failureLabels: Record<GroupExperienceFailure, [string, string]> = {
  forbidden: ["لا توجد صلاحية للتعديل.", "Management permission required."], actor_required: ["اختر موظفًا نشطًا في العقار.", "Select an active property staff actor."],
  group_unavailable: ["المجموعة غير متاحة لهذا الإجراء.", "Group is unavailable for this action."], invalid_details: ["راجع التفاصيل والتاريخ ووقت البداية والنهاية.", "Review details, dates and time window."],
  invalid_coordinator: ["اختر منسقًا نشطًا في العقار.", "Select an active property coordinator."], invalid_task: ["المهمة المرتبطة غير متاحة في العقار.", "Linked task is unavailable in the property."],
  duplicate_id: ["المعرف موجود بالفعل.", "Duplicate reference."], not_found: ["العنصر غير موجود.", "Item not found."],
  invalid_transition: ["لا يمكن تغيير هذه الحالة.", "Status change is not allowed."], reason_required: ["سبب التغيير مطلوب.", "A change reason is required."],
};
const blank = (date = ""): GroupExperienceDraft => ({ kind: "arrival", title: "", date, start: "", end: "", location: "", note: "", coordinatorId: "" });
const field = "block space-y-1 text-xs font-medium";
const selectClass = "h-10 w-full rounded-md border bg-background px-2 text-sm";
export function GroupExperiencePanel({ ar }: { ar: boolean }) {
  const { propertyId, previewRole, canAccess } = useWorkspace();
  const { reservations } = useStayOperationsPreview();
  const { staff, tasks, activeEmployeeId } = useStaffWorkPreview();
  const { items, setItems } = useGroupExperiencePreview();
  const groups = listGroupExperienceSummaries(propertyId, reservations);
  const [selectedId, setSelectedId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<GroupExperienceDraft>(blank());
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const selected = groups.find((group) => group.id === selectedId);
  const rows = items.filter((item) => item.propertyId === propertyId && item.groupId === selectedId).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const eligibleStaff = staff.filter((item) => item.propertyId === propertyId && item.employmentStatus === "active" && item.accountStatus === "active");
  const eligibleTasks = tasks.filter((item) => item.propertyId === propertyId && item.status !== "cancelled");
  const allowed = canAccess("guestServices") && canViewGroupExperience(previewRole);
  const canManage = allowed && canManageGroupExperience(previewRole) && eligibleStaff.some((item) => item.employeeId === activeEmployeeId);
  const language = ar ? 0 : 1;
  if (!allowed) return null;
  const reset = (date = selected?.arrival ?? "") => { setEditingId(null); setDraft(blank(date)); setReason(""); };
  const patch = (value: Partial<GroupExperienceDraft>) => setDraft((current) => ({ ...current, ...value }));
  const context = () => ({ propertyId, groupId: selectedId, role: previewRole, actorId: activeEmployeeId, at: new Date().toISOString(), reservations, staff, tasks });
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage || !selected) return;
    const result = saveGroupExperienceItem(items, { ...context(), id: editingId ?? "ITIN-" + crypto.randomUUID(), draft, editing: Boolean(editingId), ...(reason.trim() ? { reason } : {}) });
    setError(!result.ok);
    if (!result.ok) { setNotice(failureLabels[result.reason][language]); return; }
    setItems(result.items); reset(); setNotice(ar ? "تم حفظ خطة التنسيق محليًا." : "Coordination plan saved locally.");
  };
  const edit = (item: GroupExperienceItem) => {
    setEditingId(item.id);
    setDraft({ kind: item.kind, title: item.title, date: item.date, start: item.start, end: item.end, location: item.location, note: item.note, coordinatorId: item.coordinatorId, ...(item.staffTaskId ? { staffTaskId: item.staffTaskId } : {}) });
    setReason(""); setNotice("");
  };
  const change = (item: GroupExperienceItem, status: GroupExperienceStatus) => {
    if (!canManage) return;
    const result = transitionGroupExperienceItem(items, { ...context(), id: item.id, status, ...(reason.trim() ? { reason } : {}) });
    setError(!result.ok);
    if (!result.ok) { setNotice(failureLabels[result.reason][language]); return; }
    setItems(result.items); setReason(""); setNotice(ar ? "تم تسجيل تغيير الحالة محليًا." : "Status change recorded locally.");
  };
  return <section data-testid="group-experience-preview" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold">{ar ? "تنسيق تجربة المجموعات والرحلات" : "Group & tour experience"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "عرض تشغيلي مرتبط بالحجوزات المحلية؛ لا يحجز وسائل نقل أو أماكن أو خدمات ولا ينشئ رسومًا." : "Operational planning linked to local reservations. No transport, venues or services are booked and no charges are posted."}</p></div><Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge></div>
    {groups.length === 0 ? <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">{ar ? "لا توجد مجموعات مؤكدة محليًا لهذا العقار." : "No locally confirmed groups for this property."} {canAccess("reservations") && <Link to="/reservations" className="font-medium text-primary hover:underline">{ar ? "فتح الحجوزات" : "Open reservations"}</Link>}</div> : <>
      <label className={field}><span>{ar ? "المجموعة" : "Operational group"}</span><select aria-label={ar ? "المجموعة التشغيلية" : "Operational group"} className={selectClass} value={selectedId} onChange={(event) => { const id = event.target.value; setSelectedId(id); reset(groups.find((group) => group.id === id)?.arrival ?? ""); setNotice(""); }}><option value="">{ar ? "اختر مجموعة" : "Select group"}</option>{groups.map((group) => <option key={group.id} value={group.id}>{group.name} · {group.id}</option>)}</select></label>
      {selected && <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[[ar ? "الغرف النشطة" : "Active rooms", selected.roomCount], [ar ? "عدد المشاركين" : "Participants", selected.participantCount], [ar ? "داخل الفندق" : "In house", selected.inHouseCount], [ar ? "الغرف الملغاة" : "Cancelled rooms", selected.cancelledRoomCount]].map(([label, value]) => <div key={label} className="rounded-lg bg-muted/30 p-3"><p className="text-xs text-muted-foreground">{label}</p><strong className="text-xl tabular-nums">{value}</strong></div>)}</div>
        <div className="flex flex-wrap items-center gap-2 text-xs"><Badge variant="secondary">{groupStatuses[selected.status][language]}</Badge><span dir="ltr">{selected.arrival} → {selected.departure}</span>{canAccess("reservations") && <Link to="/reservations" className="font-medium text-primary hover:underline">{ar ? "مراجعة الحجوزات الأصلية" : "Review source reservations"}</Link>}</div>
        {!canManage && <p className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">{ar ? "العرض فقط؛ يلزم دور مخول وموظف نشط في العقار للتعديل." : "Read-only view. An authorized role and active property staff actor are required to edit."} {canAccess("myWork") && <Link to="/my-work" className="font-medium text-primary hover:underline">{ar ? "اختيار الموظف" : "Select staff actor"}</Link>}</p>}
        {canManage && selected.status !== "cancelled" && selected.status !== "departed" && selected.status !== "inactive" && <form onSubmit={save} className="space-y-3 rounded-lg border p-3">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="text-sm font-semibold">{editingId ? (ar ? "تعديل خطة التنسيق" : "Revise coordination plan") : (ar ? "إضافة بند للبرنامج" : "Add itinerary item")}</h3>{editingId && <Button type="button" variant="ghost" size="sm" onClick={() => reset()}>{ar ? "إلغاء التعديل" : "Cancel edit"}</Button>}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={field}>{ar ? "النوع" : "Kind"}<select aria-label={ar ? "النوع" : "Kind"} className={selectClass} value={draft.kind} onChange={(event) => patch({ kind: event.target.value as GroupExperienceKind })}>{Object.entries(kindLabels).map(([id, names]) => <option key={id} value={id}>{names[language]}</option>)}</select></label>
            <label className={field}>{ar ? "العنوان" : "Title"}<Input required maxLength={120} value={draft.title} onChange={(event) => patch({ title: event.target.value })} /></label>
            <label className={field}>{ar ? "التاريخ" : "Date"}<Input required type="date" min={selected.arrival} max={selected.departure} value={draft.date} onChange={(event) => patch({ date: event.target.value })} /></label>
            <label className={field}>{ar ? "الموقع أو نقطة التجمع" : "Location or meeting point"}<Input required maxLength={160} value={draft.location} onChange={(event) => patch({ location: event.target.value })} /></label>
            <label className={field}>{ar ? "من" : "Start time"}<Input required type="time" value={draft.start} onChange={(event) => patch({ start: event.target.value })} /></label>
            <label className={field}>{ar ? "إلى" : "End time"}<Input required type="time" value={draft.end} onChange={(event) => patch({ end: event.target.value })} /></label>
            <label className={field}>{ar ? "المنسق المسؤول" : "Coordinator"}<select aria-label={ar ? "المنسق المسؤول" : "Coordinator"} required className={selectClass} value={draft.coordinatorId} onChange={(event) => patch({ coordinatorId: event.target.value })}><option value="">{ar ? "اختر موظفًا" : "Select staff"}</option>{eligibleStaff.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.name[ar ? "ar" : "en"]} · {item.departmentId}</option>)}</select></label>
            <label className={field}>{ar ? "ربط بمهمة موجودة (اختياري)" : "Link existing task (optional)"}<select aria-label={ar ? "مهمة موجودة" : "Existing task"} className={selectClass} value={draft.staffTaskId ?? ""} onChange={(event) => patch({ staffTaskId: event.target.value })}><option value="">{ar ? "بدون ربط" : "No linked task"}</option>{eligibleTasks.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}</select></label>
          </div>
          <label className={field}>{ar ? "ملاحظات التنسيق الداخلية (دون بيانات شخصية حساسة)" : "Internal coordination notes (no sensitive personal details)"}<Textarea maxLength={500} value={draft.note} onChange={(event) => patch({ note: event.target.value })}/></label>
          <Button type="submit" disabled={Boolean(editingId && !reason.trim())}>{ar ? "حفظ الخطة محليًا" : "Save local plan"}</Button>
        </form>}
        {canManage && <label className={field}>{ar ? "سبب التعديل أو الإلغاء أو عدم التنفيذ" : "Reason for revision, cancellation or missed activity"}<Input value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
        <div className="space-y-2"><h3 className="text-sm font-semibold">{ar ? "البرنامج والتسليم بين الفرق" : "Itinerary & team handoff"}</h3>{!rows.length && <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">{ar ? "لم تتم إضافة بنود بعد." : "No itinerary items yet."}</p>}{rows.map((item) => <article key={item.id} className="space-y-2 rounded-lg border p-3">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><strong className="text-sm">{item.title}</strong><p className="text-xs text-muted-foreground">{kindLabels[item.kind][language]} · {item.location}</p></div><Badge variant="outline">{statusLabels[item.status][language]}</Badge></div>
          <p className="text-xs tabular-nums" dir="ltr">{item.date} · {item.start}–{item.end}</p><p className="text-xs">{ar ? "المنسق" : "Coordinator"}: {eligibleStaff.find((staffMember) => staffMember.employeeId === item.coordinatorId)?.name[ar ? "ar" : "en"] ?? item.coordinatorId}</p>
          {item.note && <p className="break-words text-xs text-muted-foreground">{item.note}</p>}{item.staffTaskId && <p className="text-xs">{ar ? "المهمة المرتبطة" : "Linked task"}: {item.staffTaskId} · {tasks.find((task) => task.propertyId === propertyId && task.id === item.staffTaskId)?.status ?? "—"} {canAccess("myWork") && <Link to="/my-work" className="text-primary hover:underline">{ar ? "فتح المهام" : "Open tasks"}</Link>}</p>}
          {canManage && ["planned", "coordinated"].includes(item.status) && <div className="flex flex-wrap gap-2">{selected.status !== "cancelled" && selected.status !== "departed" && selected.status !== "inactive" && <Button variant="outline" size="sm" type="button" onClick={() => edit(item)}>{ar ? "تعديل" : "Revise"}</Button>}{item.status === "planned" && selected.status !== "cancelled" && selected.status !== "departed" && selected.status !== "inactive" && <Button size="sm" type="button" onClick={() => change(item, "coordinated")}>{ar ? "تم التنسيق محليًا" : "Mark coordinated"}</Button>}{item.status === "coordinated" && selected.status !== "cancelled" && selected.status !== "inactive" && <><Button size="sm" type="button" onClick={() => change(item, "completed")}>{ar ? "تسجيل التنفيذ" : "Mark completed"}</Button><Button size="sm" variant="outline" type="button" disabled={!reason.trim()} onClick={() => change(item, "missed")}>{ar ? "لم ينفذ" : "Mark missed"}</Button></>}<Button size="sm" variant="outline" type="button" disabled={!reason.trim()} onClick={() => change(item, "cancelled")}>{ar ? "إلغاء البند" : "Cancel item"}</Button></div>}
          <details className="rounded-md bg-muted/20 p-2 text-xs"><summary className="cursor-pointer">{ar ? "سجل التغييرات" : "Change history"}</summary>{item.events.map((event, i) => <p key={i} className="mt-1 break-words text-muted-foreground">{event.at} · {event.actorId} · {event.action}{event.reason ? " · " + event.reason : ""}</p>)}</details>
        </article>)}</div>
      </>}
    </>}
    {notice && <p role={error ? "alert" : "status"} className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{notice}</p>}
  </section>;
}
