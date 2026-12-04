import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { AlertTriangle, ClipboardList, MessageCircle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GUEST_SERVICE_ASSIGNEES } from "@/services/guest-services";
import { canApproveRecovery, canCloseComplaint, canEscalateComplaint, canResolveComplaint, canTransitionComplaint, type ComplaintSeverity, type ComplaintStatus, type GuestComplaint, type RecoveryAction } from "@/services/guest-complaints";

const statusText: Record<ComplaintStatus, { ar: string; en: string }> = {
  received: { ar: "مستلمة", en: "Received" }, triaged: { ar: "تم الفرز", en: "Triaged" }, assigned: { ar: "مسندة", en: "Assigned" },
  investigating: { ar: "قيد التحقيق", en: "Investigating" }, awaitingInformation: { ar: "بانتظار معلومات", en: "Awaiting information" },
  actionInProgress: { ar: "الإجراء قيد التنفيذ", en: "Action in progress" }, pendingGuestResponse: { ar: "بانتظار رد النزيل", en: "Pending guest response" },
  resolved: { ar: "تم الحل تشغيليًا", en: "Operationally resolved" }, closed: { ar: "مغلقة", en: "Closed" }, reopened: { ar: "أعيد فتحها", en: "Reopened" },
};
const severityText: Record<ComplaintSeverity, { ar: string; en: string }> = {
  low: { ar: "منخفض", en: "Low" }, moderate: { ar: "متوسط", en: "Moderate" }, high: { ar: "مرتفع", en: "High" }, critical: { ar: "حرج", en: "Critical" },
};
const recoveryText: Record<RecoveryAction, { ar: string; en: string }> = {
  apology: { ar: "اعتذار ومتابعة", en: "Apology and follow-up" }, explanation: { ar: "توضيح وشرح", en: "Explanation" },
  serviceCorrection: { ar: "تصحيح الخدمة", en: "Service correction" }, replacementService: { ar: "خدمة بديلة", en: "Replacement service" }, other: { ar: "إجراء آخر غير مالي", en: "Other non-financial action" },
};
export function GuestComplaintsPanel({ ar, previewRole, propertyId, cases, setCases }: { ar: boolean; previewRole: string; propertyId: string; cases: GuestComplaint[]; setCases: Dispatch<SetStateAction<GuestComplaint[]>> }) {
  const [selectedId, setSelectedId] = useState("GC-26012");
  const [evidence, setEvidence] = useState("");
  const [reason, setReason] = useState("");
  const [recoveryAction, setRecoveryAction] = useState<RecoveryAction>("apology");
  const [recoveryReason, setRecoveryReason] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newSummary, setNewSummary] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState("Room condition");
  const [newSeverity, setNewSeverity] = useState<ComplaintSeverity>("moderate");
  const propertyCases = cases.filter((item) => item.propertyId === propertyId);
  const selected = propertyCases.find((item) => item.id === selectedId) ?? propertyCases[0];
  useEffect(() => {
    setSelectedId(propertyCases[0]?.id ?? "");
    setEvidence("");
    setReason("");
    setRecoveryAction("apology");
    setRecoveryReason("");
    setInternalNote("");
    setNotice("");
    setShowCreate(false);
    setNewSummary("");
    setNewDescription("");
    setNewCategory("Room condition");
    setNewSeverity("moderate");
  }, [propertyId]);
  const manager = ["propertyManager", "guestRelationsManager", "companyOwner", "headOfficeAdmin"].includes(previewRole);
  const update = (id: string, patch: Partial<GuestComplaint>, action: string, visibility: "internal" | "guest" = "internal") => setCases((items) => items.map((item) => item.id === id && item.propertyId === propertyId ? { ...item, ...patch, events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toLocaleTimeString(ar ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" }), actor: previewRole, action, visibility }] } : item));
  const createComplaint = () => {
    if (!newSummary.trim() || newDescription.trim().length < 8) { setNotice(ar ? "اكتب عنوانًا ووصفًا واضحًا للشكوى." : "Enter a summary and a clear description."); return; }
    const scope = propertyId.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "property";
    let sequence = propertyCases.length + 15;
    let id = "GC-" + scope + "-" + String(sequence).padStart(3, "0");
    while (cases.some((item) => item.id === id)) id = "GC-" + scope + "-" + String(++sequence).padStart(3, "0");
    const item: GuestComplaint = { id, propertyId, reservationRef: "RSV-DEMO", guestName: "Demo guest", category: newCategory, summary: newSummary.trim(), description: newDescription.trim(), severity: newSeverity, status: "received", department: "Guest Relations", owner: "", createdBy: previewRole, escalated: false, guestAcknowledged: false, minutesOpen: 0, events: [{ id: id + "-E1", at: new Date().toLocaleTimeString(), actor: previewRole, action: ar ? "تم استلام الشكوى في المعاينة" : "Complaint received in preview", visibility: "guest" }] };
    setCases((items) => [item, ...items]); setSelectedId(id); setShowCreate(false); setNewSummary(""); setNewDescription(""); setNotice(ar ? "تم إنشاء شكوى تجريبية محلية." : "Sample complaint created locally.");
  };
  const transition = (status: ComplaintStatus) => {
    if (!selected || !canTransitionComplaint(selected.status, status)) return;
    if (status === "resolved" && !canResolveComplaint(selected, evidence)) { setNotice(ar ? "سجّل دليل الحل التشغيلي أولًا." : "Record operational resolution evidence first."); return; }
    if (status === "closed" && !canCloseComplaint(selected, reason)) { setNotice(ar ? "سبب الإغلاق مطلوب." : "A closure reason is required."); return; }
    update(selected.id, { status, ...(status === "resolved" ? { resolutionEvidence: evidence.trim() } : {}), ...(status === "closed" ? { closeReason: reason.trim() } : {}) }, statusText[status][ar ? "ar" : "en"], status === "pendingGuestResponse" || status === "resolved" ? "guest" : "internal");
    setReason(""); setEvidence(""); setNotice(ar ? "تم تحديث الحالة في المعاينة المحلية." : "Case status updated in local preview.");
  };
  const proposeRecovery = () => {
    if (!selected || !recoveryReason.trim()) { setNotice(ar ? "اكتب سبب إجراء استعادة الخدمة." : "Enter the reason for the service-recovery action."); return; }
    update(selected.id, { recoveryAction, recoveryReason: recoveryReason.trim(), recoveryApprovedBy: undefined }, ar ? "اقتراح إجراء استعادة الخدمة — بانتظار اعتماد مستقل" : "Recovery action proposed — awaiting independent approval");
    setRecoveryReason(""); setNotice(ar ? "تم تسجيل الاقتراح، ويحتاج اعتمادًا مستقلًا." : "Proposal recorded; independent approval is required.");
  };
  const approveRecovery = () => {
    if (!selected || !canApproveRecovery(selected, previewRole)) return;
    update(selected.id, { recoveryApprovedBy: previewRole }, ar ? "اعتماد إجراء استعادة الخدمة" : "Service-recovery action approved");
    setNotice(ar ? "تم الاعتماد في المعاينة فقط." : "Recovery action approved in preview only.");
  };
  return <div className="space-y-4">
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{ar ? "معاينة محلية فقط. لا توجد SLA أو تعويضات مالية معتمدة. أي خصم أو رد مبلغ أو تعديل فوترة يجب أن يمر عبر المالية والصلاحيات المعتمدة." : "Local preview only. No SLA or financial compensation policy is assumed. Discounts, refunds and folio adjustments must go through Finance and approved permissions."}</div>
    <div className="flex justify-end"><Button size="sm" onClick={() => setShowCreate((value) => !value)}>{ar ? "تسجيل شكوى جديدة" : "Record complaint"}</Button></div>
    {showCreate && <section className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{ar ? "استلام شكوى" : "Complaint intake"}</h3><div className="grid gap-3 sm:grid-cols-2"><Input value={newSummary} onChange={(event) => setNewSummary(event.target.value)} placeholder={ar ? "ملخص الشكوى" : "Complaint summary"}/><select value={newCategory} onChange={(event) => setNewCategory(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">{["Room condition", "Cleanliness", "Staff conduct", "Check-in / checkout", "Food & beverage", "Facilities", "Billing", "Safety", "Accessibility", "Privacy", "Noise", "Service delay"].map((value) => <option key={value}>{value}</option>)}</select><select value={newSeverity} onChange={(event) => setNewSeverity(event.target.value as ComplaintSeverity)} className="h-10 rounded-md border bg-background px-3 text-sm">{Object.entries(severityText).map(([key, value]) => <option key={key} value={key}>{value[ar ? "ar" : "en"]}</option>)}</select></div><Textarea value={newDescription} onChange={(event) => setNewDescription(event.target.value)} rows={3} placeholder={ar ? "التفاصيل وما النتيجة التي يطلبها النزيل..." : "Details and the outcome requested by the guest..."}/><Button onClick={createComplaint}>{ar ? "حفظ الشكوى محليًا" : "Save local complaint"}</Button></section>}
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,1fr)]">
      <section className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2"><ClipboardList className="h-4 w-4"/><h3 className="font-semibold">{ar ? "سجل الشكاوى" : "Complaint register"}</h3></div><div className="mt-3 space-y-2">{propertyCases.map((item) => <button key={item.id} onClick={() => setSelectedId(item.id)} className={`w-full rounded-lg border p-3 text-start ${selectedId === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40"}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium">{item.summary}</span><Badge variant={item.severity === "critical" ? "destructive" : item.severity === "high" ? "secondary" : "outline"}>{severityText[item.severity][ar ? "ar" : "en"]}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.guestName} · {item.category}</p><p className="mt-2 text-xs">{statusText[item.status][ar ? "ar" : "en"]}{item.escalated ? " · " + (ar ? "مصعّدة" : "Escalated") : ""}</p></button>)}</div></section>
      <section className="rounded-xl border bg-card p-4">{!selected ? null : <div className="space-y-4">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{selected.id} · {selected.reservationRef}</p><h3 className="mt-1 font-semibold">{selected.summary}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.guestName} · {selected.department} · {selected.owner || (ar ? "غير مسند" : "Unassigned")}</p></div><Badge variant={selected.severity === "critical" ? "destructive" : "outline"}>{severityText[selected.severity][ar ? "ar" : "en"]}</Badge></div>
        <div className="rounded-lg bg-muted/50 p-3 text-sm">{selected.description}</div>
        <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs font-medium">{ar ? "مسؤول الحالة" : "Case owner"}<select value={selected.owner} onChange={(event) => update(selected.id, { owner: event.target.value }, ar ? "تغيير مسؤول الحالة" : "Case owner changed")} className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"><option value="">{ar ? "غير مسند" : "Unassigned"}</option>{GUEST_SERVICE_ASSIGNEES.map((name) => <option key={name}>{name}</option>)}</select></label><label className="text-xs font-medium">{ar ? "درجة الخطورة" : "Severity"}<select value={selected.severity} onChange={(event) => update(selected.id, { severity: event.target.value as ComplaintSeverity }, ar ? "تغيير درجة الخطورة" : "Severity changed")} className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm">{Object.entries(severityText).map(([key, value]) => <option key={key} value={key}>{value[ar ? "ar" : "en"]}</option>)}</select></label></div>
        <div className="flex flex-wrap gap-2">{canTransitionComplaint(selected.status, "triaged") && <Button size="sm" onClick={() => transition("triaged")}>{ar ? "بدء الفرز" : "Triage"}</Button>}{canTransitionComplaint(selected.status, "assigned") && <Button size="sm" onClick={() => transition("assigned")}>{ar ? "تأكيد الإسناد" : "Confirm assignment"}</Button>}{canTransitionComplaint(selected.status, "investigating") && <Button size="sm" onClick={() => transition("investigating")}>{ar ? "بدء التحقيق" : "Start investigation"}</Button>}{canTransitionComplaint(selected.status, "awaitingInformation") && <Button size="sm" variant="outline" onClick={() => transition("awaitingInformation")}>{ar ? "طلب معلومات" : "Request information"}</Button>}{canTransitionComplaint(selected.status, "actionInProgress") && <Button size="sm" onClick={() => transition("actionInProgress")}>{ar ? "بدء الإجراء" : "Start action"}</Button>}{canTransitionComplaint(selected.status, "pendingGuestResponse") && <Button size="sm" variant="outline" onClick={() => transition("pendingGuestResponse")}>{ar ? "بانتظار النزيل" : "Await guest"}</Button>}{canTransitionComplaint(selected.status, "resolved") && <Button size="sm" onClick={() => transition("resolved")}>{ar ? "حل تشغيلي" : "Resolve operationally"}</Button>}{canTransitionComplaint(selected.status, "closed") && <Button size="sm" onClick={() => transition("closed")}>{ar ? "إغلاق الحالة" : "Close case"}</Button>}{canTransitionComplaint(selected.status, "reopened") && <Button size="sm" variant="outline" onClick={() => transition("reopened")}>{ar ? "إعادة فتح" : "Reopen"}</Button>}{canEscalateComplaint(selected) && <Button size="sm" variant="destructive" onClick={() => { update(selected.id, { escalated: true }, ar ? "تصعيد للمشرف" : "Escalated to supervisor"); setNotice(ar ? "تم التصعيد في المعاينة." : "Escalated in preview."); }}><AlertTriangle className="me-1 h-4 w-4"/>{ar ? "تصعيد" : "Escalate"}</Button>}</div>
        {["actionInProgress", "pendingGuestResponse"].includes(selected.status) && <div className="space-y-2"><label className="text-xs font-medium">{ar ? "دليل الحل أو الإجراء المنفذ" : "Resolution / action evidence"}</label><Textarea value={evidence} onChange={(event) => setEvidence(event.target.value)} rows={2}/></div>}
        {selected.status === "resolved" && <div className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>{ar ? "إقرار النزيل باستلام الحل" : "Guest acknowledgement recorded"}</span><Button size="sm" variant={selected.guestAcknowledged ? "default" : "outline"} onClick={() => update(selected.id, { guestAcknowledged: !selected.guestAcknowledged }, selected.guestAcknowledged ? (ar ? "إلغاء تسجيل إقرار النزيل" : "Guest acknowledgement cleared") : (ar ? "سجل النزيل إقراره" : "Guest acknowledgement recorded"), "guest")}>{selected.guestAcknowledged ? (ar ? "تم الإقرار" : "Acknowledged") : (ar ? "تسجيل الإقرار" : "Record acknowledgement")}</Button></div>}
        {selected.status === "resolved" && <div className="space-y-2"><label className="text-xs font-medium">{ar ? "سبب الإغلاق النهائي" : "Final closure reason"}</label><Textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2}/></div>}
        <div className="space-y-2 rounded-lg border p-3"><h4 className="text-sm font-semibold">{ar ? "استعادة الخدمة" : "Service recovery"}</h4><div className="grid gap-2 sm:grid-cols-2"><select value={recoveryAction} onChange={(event) => setRecoveryAction(event.target.value as RecoveryAction)} className="h-9 rounded-md border bg-background px-2 text-sm">{Object.entries(recoveryText).map(([key, value]) => <option key={key} value={key}>{value[ar ? "ar" : "en"]}</option>)}</select><Input value={recoveryReason} onChange={(event) => setRecoveryReason(event.target.value)} placeholder={ar ? "سبب الإجراء المقترح..." : "Reason for proposed action..."}/></div><div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" onClick={proposeRecovery}>{ar ? "اقتراح إجراء" : "Propose action"}</Button>{selected.recoveryAction && <Badge variant="outline">{recoveryText[selected.recoveryAction][ar ? "ar" : "en"]} · {selected.recoveryApprovedBy ? (ar ? "معتمد" : "Approved") : (ar ? "بانتظار الاعتماد" : "Pending approval")}</Badge>}{selected.recoveryAction && !selected.recoveryApprovedBy && canApproveRecovery(selected, previewRole) && <Button size="sm" onClick={approveRecovery}><ShieldCheck className="me-1 h-4 w-4"/>{ar ? "اعتماد مستقل" : "Approve independently"}</Button>}</div></div>
        <div className="space-y-2"><label className="text-xs font-medium">{ar ? "ملاحظة داخلية" : "Internal note"}</label><div className="flex gap-2"><Input value={internalNote} onChange={(event) => setInternalNote(event.target.value)}/><Button size="icon" variant="outline" disabled={!internalNote.trim()} onClick={() => { update(selected.id, {}, internalNote.trim()); setInternalNote(""); }}><MessageCircle className="h-4 w-4"/></Button></div></div>
        <div><h4 className="mb-2 text-sm font-semibold">{ar ? "السجل الزمني" : "Case history"}</h4><div className="space-y-2">{selected.events.slice().reverse().map((event) => <div key={event.id} className="flex gap-2 text-xs"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary"/><div>{event.action}<p className="text-muted-foreground">{event.at} · {event.actor} · {event.visibility === "guest" ? (ar ? "مرئي للنزيل" : "Guest-visible") : (ar ? "داخلي" : "Internal")}</p></div></div>)}</div></div>
      </div>}</section>
    </div>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">{notice}</p>}
  </div>;
}
