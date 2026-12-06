import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardCheck, Play, RotateCcw, Send, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  decideApprovalRequest, executeApprovedRequest, reviseApprovalRequest, submitApprovalRequest,
  type ApprovalError, type ApprovalPolicy, type ApprovalRequest,
} from "@/services/approval-workflows";

const policy: ApprovalPolicy = {
  id: "PREVIEW-MULTISTAGE", operation: "general_request", scopeType: "property", scopeId: "selected-property",
  version: 1, active: true, requireSeparationOfDuties: true, requireSeparateExecutor: true,
  stages: [
    { id: "manager-review", label: { ar: "مراجعة مدير الفندق", en: "Property manager review" }, eligibleRoles: ["propertyManager"] },
    { id: "central-review", label: { ar: "مراجعة الإدارة المركزية", en: "Head Office review" }, eligibleRoles: ["headOfficeAdmin"] },
  ],
};
const errorLabels: Record<ApprovalError, { ar: string; en: string }> = {
  policyInactive: { ar: "سياسة الموافقات غير مفعلة.", en: "Approval policy is inactive." },
  policyMissingStages: { ar: "السياسة تحتاج مرحلة واحدة على الأقل ومراجعًا محددًا.", en: "The policy needs at least one stage and an eligible reviewer." },
  policyIdentityInvalid: { ar: "بيانات تعريف السياسة أو نطاقها غير مكتملة.", en: "Policy identity and scope fields are required." },
  policyVersionInvalid: { ar: "إصدار سياسة الموافقات غير صالح.", en: "The approval policy version is invalid." },
  duplicateStageId: { ar: "يوجد تكرار في معرفات مراحل الموافقة.", en: "Approval stage identifiers must be unique." },
  policyRequestMismatch: { ar: "الطلب لا يطابق العملية أو الفندق المحدد في السياسة.", en: "The request does not match the policy operation or property scope." },
  invalidRequest: { ar: "أكمل عنوان الطلب وتفاصيله.", en: "Enter the request summary and details." },
  requestNotPending: { ar: "الطلب ليس في حالة تسمح بهذا الإجراء.", en: "The request is not in a state that allows this action." },
  actorRequired: { ar: "حدد هوية منفذ الإجراء.", en: "Choose an action actor." },
  reasonRequired: { ar: "سبب القرار أو التعديل مطلوب.", en: "A decision or change reason is required." },
  timestampInvalid: { ar: "وقت الإجراء غير صالح.", en: "The action timestamp is invalid." },
  stageMissing: { ar: "مرحلة الموافقة الحالية غير موجودة.", en: "The current approval stage is missing." },
  roleNotEligible: { ar: "الدور المختار غير مخول للمرحلة الحالية وفق سياسة المعاينة.", en: "The selected preview role is not eligible for this stage." },
  selfApproval: { ar: "لا يمكن لمقدم الطلب اعتماد طلبه.", en: "The requester cannot approve their own request." },
  separationOfDuties: { ar: "يجب أن ينفذ المرحلة الحالية مراجع مختلف.", en: "A different reviewer must complete this stage." },
  staleRequestVersion: { ar: "الطلب تغير؛ حدّث البيانات وابدأ المراجعة من جديد.", en: "The request changed; refresh it and restart review." },
  executionNotReady: { ar: "لا يمكن التنفيذ قبل اكتمال جميع الموافقات.", en: "Execution is unavailable until all approvals are complete." },
  executorNotAllowed: { ar: "يجب أن يكون المنفذ مختلفًا عن المعتمدين.", en: "The executor must be different from the approvers." },
};
export function ApprovalWorkspace({ locale, propertyId, requesterId }: { locale: "ar" | "en"; propertyId: string; requesterId: string }) {
  const ar = locale === "ar";
  const activePolicy = useMemo(() => ({ ...policy, scopeId: propertyId }), [propertyId]);
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [actorId, setActorId] = useState("PREVIEW-MANAGER");
  const [actorRole, setActorRole] = useState("propertyManager");
  const [reason, setReason] = useState("");
  const [executorId, setExecutorId] = useState("PREVIEW-EXECUTOR");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const selected = requests.find((item) => item.id === selectedId) ?? requests[0];
  const now = () => new Date().toISOString();
  const create = () => {
    const result = submitApprovalRequest({
      id: "APR-" + Date.now(), policy: activePolicy, requesterId,
      summary, details, occurredAt: now(),
    });
    if (!result.ok) { setNotice(errorLabels[result.error][locale]); return; }
    setRequests((items) => [result.request, ...items]);
    setSelectedId(result.request.id);
    setSummary(""); setDetails(""); setNotice(ar ? "تم إرسال الطلب إلى مسار الموافقات التجريبي." : "Request submitted to the preview approval workflow.");
  };
  const decide = (decision: "approved" | "rejected") => {
    if (!selected) return;
    const result = decideApprovalRequest({
      request: selected, policy: activePolicy, actorId, actorRoles: [actorRole],
      decision, reason, occurredAt: now(), expectedMaterialVersion: selected.materialVersion,
    });
    if (typeof result === "string") { setNotice(errorLabels[result][locale]); return; }
    setRequests((items) => items.map((item) => item.id === result.id ? result : item));
    setReason("");
    setNotice(ar ? (decision === "approved" ? "تم تسجيل الاعتماد والانتقال للمرحلة التالية." : "تم رفض الطلب وتسجيل السبب.") : (decision === "approved" ? "Approval recorded; workflow advanced." : "Request rejected with an audit reason."));
  };
  const execute = () => {
    if (!selected) return;
    const result = executeApprovedRequest({ request: selected, policy: activePolicy, actorId: executorId, occurredAt: now() });
    if (typeof result === "string") { setNotice(errorLabels[result][locale]); return; }
    setRequests((items) => items.map((item) => item.id === result.id ? result : item));
    setNotice(ar ? "تم تسجيل التنفيذ منفصلًا عن الاعتماد." : "Execution recorded separately from approval.");
  };
  const revise = () => {
    if (!selected) return;
    const result = reviseApprovalRequest({ request: selected, actorId: requesterId, summary, details, reason, occurredAt: now() });
    if (typeof result === "string") { setNotice(errorLabels[result][locale]); return; }
    setRequests((items) => items.map((item) => item.id === result.id ? result : item));
    setSummary(""); setDetails(""); setReason("");
    setNotice(ar ? "تم تعديل الطلب وإعادة الموافقات من المرحلة الأولى." : "Request revised; approvals restarted from stage one.");
  };
  const statusLabel = (status: ApprovalRequest["status"]) => ({
    pending: ar ? "بانتظار الموافقة" : "Pending approval",
    rejected: ar ? "مرفوض" : "Rejected",
    approved: ar ? "معتمد" : "Approved",
    executionPending: ar ? "معتمد — بانتظار التنفيذ" : "Approved — awaiting execution",
    executed: ar ? "تم التنفيذ" : "Executed",
  })[status];
  const stage = selected ? activePolicy.stages[selected.currentStageIndex] : undefined;
  return <section className="space-y-4 rounded-xl border bg-card p-4 md:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-lg bg-primary/10"><ClipboardCheck className="size-5 text-primary" /></span><div><h2 className="font-semibold">{ar ? "مركز الموافقات والاعتمادات" : "Approvals & authorization center"}</h2><p className="text-xs text-muted-foreground">{ar ? "مسار تجريبي متعدد المراحل مع فصل المراجعة عن التنفيذ" : "Multi-stage preview workflow separating review from execution"}</p></div></div>
      <Badge variant="outline">{ar ? "معاينة محلية فقط" : "Local preview only"}</Badge>
    </div>
    <div className="rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground">{ar ? "السياسة المعروضة مثال توضيحي وليست سياسة مالية معتمدة. لا توجد حدود مبالغ أو صلاحيات فعلية. البيانات مؤقتة داخل المتصفح؛ الخادم هو المسؤول مستقبلًا عن فرض السياسة وسجل التدقيق." : "The displayed policy is illustrative, not an approved financial policy. No monetary thresholds or live permissions are configured. Data is local to this browser; the future server must enforce policy and durable audit."}</div>
    <div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-2"><label className="text-xs font-medium">{ar ? "عنوان الطلب" : "Request summary"}</label><Input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={ar ? "مثال: طلب استثناء تشغيلي" : "e.g. Operational exception request"} /></div>
      <div className="space-y-2"><label className="text-xs font-medium">{ar ? "تفاصيل الطلب" : "Request details"}</label><Input value={details} onChange={(e) => setDetails(e.target.value)} placeholder={ar ? "اكتب التفاصيل والمبررات" : "Describe the request and rationale"} /></div>
    </div>
    <div className="flex flex-wrap gap-2"><Button size="sm" onClick={create}><Send className="me-1 size-4" />{ar ? "إرسال طلب جديد" : "Submit request"}</Button>{selected && <Button size="sm" variant="outline" onClick={revise} disabled={!summary.trim() || !details.trim()}><RotateCcw className="me-1 size-4" />{ar ? "تعديل جوهري وإعادة المراجعة" : "Material edit & restart"}</Button>}</div>
    {requests.length > 0 && <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-2">{requests.map((item) => <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className={"w-full rounded-lg border p-3 text-start transition-colors " + (selected?.id === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium">{item.summary}</span><Badge variant="outline">{statusLabel(item.status)}</Badge></div><p className="mt-1 text-[11px] text-muted-foreground">{item.id} · v{item.materialVersion}</p></button>)}</div>
      {selected && <div className="min-w-0 space-y-3 rounded-lg border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{selected.summary}</h3><Badge>{statusLabel(selected.status)}</Badge></div>
        <p className="text-sm text-muted-foreground">{selected.details}</p>
        <p className="text-xs text-muted-foreground">{ar ? "المرحلة الحالية" : "Current stage"}: {stage?.label[locale] ?? (ar ? "اكتملت المراجعة" : "Review complete")} · {ar ? "إصدار الطلب" : "Request version"} {selected.materialVersion}</p>
        {selected.status === "pending" && <div className="space-y-2 rounded-lg bg-muted/30 p-3">
          <div className="grid gap-2 sm:grid-cols-2"><div><label className="mb-1 block text-xs">{ar ? "هوية المراجع التجريبية" : "Preview reviewer identity"}</label><Input value={actorId} onChange={(e) => setActorId(e.target.value)} /></div><div><label className="mb-1 block text-xs">{ar ? "دور المراجع" : "Reviewer role"}</label><select value={actorRole} onChange={(e) => setActorRole(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="propertyManager">{ar ? "مدير الفندق" : "Property manager"}</option><option value="headOfficeAdmin">{ar ? "إدارة مركزية" : "Head Office admin"}</option></select></div></div>
          <label className="block text-xs">{ar ? "سبب القرار" : "Decision reason"}</label><Input value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => decide("approved")}><CheckCircle2 className="me-1 size-4" />{ar ? "اعتماد المرحلة" : "Approve stage"}</Button><Button size="sm" variant="destructive" onClick={() => decide("rejected")}><XCircle className="me-1 size-4" />{ar ? "رفض الطلب" : "Reject request"}</Button></div>
        </div>}
        {selected.status === "executionPending" && <div className="space-y-2 rounded-lg bg-muted/30 p-3"><label className="block text-xs">{ar ? "هوية المنفذ (يجب أن تكون مختلفة عن المعتمدين)" : "Executor identity (must differ from approvers)"}</label><Input value={executorId} onChange={(e) => setExecutorId(e.target.value)} /><Button size="sm" onClick={execute}><Play className="me-1 size-4" />{ar ? "تسجيل التنفيذ" : "Record execution"}</Button></div>}
        <div className="space-y-2"><h4 className="text-xs font-semibold">{ar ? "سجل المراجعة" : "Workflow audit trail"}</h4>{selected.audit.map((event) => <div key={event.id} className="flex gap-2 border-s-2 ps-3 py-1"><AlertCircle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" /><div className="min-w-0 text-xs"><p className="font-medium">{event.type} · {event.actorId}</p><p className="text-muted-foreground">{new Date(event.occurredAt).toLocaleString(locale === "ar" ? "ar-EG" : "en-GB")} {event.reason ? "· " + event.reason : ""}</p></div></div>)}</div>
      </div>}
    </div>}
    {notice && <p role="status" className="rounded-lg border p-3 text-xs">{notice}</p>}
  </section>;
}
