import { useState } from "react";
import { usePropertyRiskPreview } from "@/providers/property-risk-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { AlertTriangle, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createFacilityRequest, createSafetyIncident, transitionFacilityRequest, transitionSafetyIncident, type FacilityRequest, type SafetyIncident, type SafetySeverity } from "@/services/property-risk-operations";

export function PropertyRiskOperationsPreview(props: { locale: "ar" | "en"; propertyId: string; actorId: string; enabled: boolean; mode?: "safety" | "assetsFacilities" }) {
  const ar = props.locale === "ar";
  const {incidents,setIncidents,facilities,setFacilities}=usePropertyRiskPreview();
  const {staff}=useStaffWorkPreview();
  const {canAccess,previewRole}=useWorkspace();
  const active=staff.filter(row=>row.propertyId===props.propertyId&&row.employmentStatus==="active"&&row.accountStatus==="active");
  const actor=active.some(row=>row.employeeId===props.actorId)?props.actorId:"";
  const showSafety=canAccess("safety")&&props.mode!=="assetsFacilities";
  const showFacilities=canAccess("assetsFacilities")&&props.mode!=="safety";
  const manager=["propertyManager","maintenanceManager","operationsDirector","companyOwner","headOfficeAdmin"].includes(previewRole);
  const [incidentCategory, setIncidentCategory] = useState("");
  const [incidentSeverity, setIncidentSeverity] = useState<SafetySeverity>("medium");
  const [incidentLocation, setIncidentLocation] = useState("");
  const [incidentDescription, setIncidentDescription] = useState("");
  const [facilityLocation, setFacilityLocation] = useState("");
  const [facilityAsset, setFacilityAsset] = useState("");
  const [facilityCategory, setFacilityCategory] = useState("");
  const [facilityDescription, setFacilityDescription] = useState("");
  const [facilityPriority, setFacilityPriority] = useState<"low" | "normal" | "high">("normal");
  const [assigneeId, setAssigneeId] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const [closureReason, setClosureReason] = useState("");
  const [notice, setNotice] = useState("");
  if (!props.enabled || (!showSafety&&!showFacilities)) return null;
  const errors: Record<string, string> = {
    property_required: ar ? "الفندق غير محدد." : "Property is missing.",
    required_fields: ar ? "أكمل الموقع والتصنيف والوصف (8 أحرف على الأقل)." : "Complete location, category and description (at least 8 characters).",
    actor_required: ar ? "حساب موظف نشط مطلوب." : "An active employee account is required.",
    invalid_timestamp: ar ? "التوقيت غير صالح." : "Timestamp is invalid.",
    invalid_transition: ar ? "انتقال الحالة غير مسموح." : "Status transition is not allowed.",
    assignee_required: ar ? "معرف الموظف المسؤول مطلوب." : "An assignee employee ID is required.",
    resolution_required: ar ? "سجل نتيجة عمل أو سببًا واضحًا (8 أحرف على الأقل)." : "Record work evidence or a clear reason (at least 8 characters).",
    independent_reviewer_required: ar ? "الإغلاق يتطلب مراجعًا مختلفًا عن المبلّغ أو المنفذ." : "Closure requires a reviewer different from the reporter or assignee.",
  };
  const createIncident = () => {
    if(!showSafety||!actor)return;
    const id = "INC-" + crypto.randomUUID();
    const result = createSafetyIncident({ id, propertyId: props.propertyId, category: incidentCategory, severity: incidentSeverity, location: incidentLocation, description: incidentDescription, reporterId: actor, at: new Date().toISOString() });
    if (typeof result === "string") { setNotice(errors[result] ?? result); return; }
    setIncidents((items) => [result, ...items]);
    setIncidentCategory(""); setIncidentLocation(""); setIncidentDescription("");
    setNotice(ar ? "تم تسجيل البلاغ في المعاينة." : "Incident recorded in preview.");
  };
  const changeIncident = (incident: SafetyIncident, to: "triaged" | "assigned" | "resolved" | "closed") => {
    if(!showSafety||!actor||incident.propertyId!==props.propertyId||!manager|| (to==="assigned"&&!active.some(row=>row.employeeId===assigneeId)))return;
    const result = transitionSafetyIncident({
      incident, to, actorId: actor, at: new Date().toISOString(),
      ...(to === "assigned" ? { assigneeId } : {}),
      ...(to === "resolved" ? { reason: resolutionNote } : {}),
      ...(to === "closed" ? { reason: closureReason } : {}),
    });
    if (typeof result === "string") { setNotice(errors[result] ?? result); return; }
    setIncidents((items) => items.map((item) => item.id === incident.id ? result : item));
    if (to === "resolved") setResolutionNote("");
    if (to === "closed") setClosureReason("");
    setNotice(ar ? "تم تحديث بلاغ السلامة." : "Safety incident updated.");
  };
  const createFacility = () => {
    if(!showFacilities||!actor)return;
    const id = "FAC-" + crypto.randomUUID();
    const result = createFacilityRequest({ id, propertyId: props.propertyId, location: facilityLocation, assetReference: facilityAsset, category: facilityCategory, description: facilityDescription, priority: facilityPriority, requesterId: actor, at: new Date().toISOString() });
    if (typeof result === "string") { setNotice(errors[result] ?? result); return; }
    setFacilities((items) => [result, ...items]);
    setFacilityLocation(""); setFacilityAsset(""); setFacilityCategory(""); setFacilityDescription("");
    setNotice(ar ? "تم تسجيل طلب المرفق." : "Facility request recorded.");
  };
  const changeFacility = (request: FacilityRequest, to: "assigned" | "inProgress" | "completed" | "closed") => {
    if(!showFacilities||!actor||request.propertyId!==props.propertyId|| (["assigned","closed"].includes(to)?!manager:!(manager||actor===request.assigneeId)) || (to==="assigned"&&!active.some(row=>row.employeeId===assigneeId)))return;
    const result = transitionFacilityRequest({
      request, to, actorId: actor, at: new Date().toISOString(),
      ...(to === "assigned" ? { assigneeId } : {}),
      ...(to === "completed" ? { workPerformed: resolutionNote } : {}),
      ...(to === "closed" ? { reason: closureReason } : {}),
    });
    if (typeof result === "string") { setNotice(errors[result] ?? result); return; }
    setFacilities((items) => items.map((item) => item.id === request.id ? result : item));
    if (to === "completed") setResolutionNote("");
    if (to === "closed") setClosureReason("");
    setNotice(ar ? "تم تحديث طلب المرفق." : "Facility request updated.");
  };
  const severityLabel = (severity: SafetySeverity) => ({ low: ar ? "منخفض" : "Low", medium: ar ? "متوسط" : "Medium", high: ar ? "مرتفع" : "High", critical: ar ? "حرج" : "Critical" })[severity];
  return <section data-testid="property-risk-workspace" className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="size-4"/>{ar ? "السلامة وإدارة المرافق" : "Safety & facilities"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "بلاغات الحوادث وطلبات المرافق بسجل إجراءات ومراجعة إغلاق مستقلة." : "Incident reports and facility requests with action history and independent closure review."}</p></div><Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge></div>
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{ar ? "هذا السجل لا يستبدل الاتصال بالطوارئ أو خطة الإخلاء ولا يرسل تنبيهًا فعليًا. اتبع إجراءات الفندق والجهات المختصة عند وجود خطر حقيقي." : "This log does not replace emergency services or evacuation procedures and sends no real alert. Follow the property's emergency plan and competent authorities for any real danger."}</p>
    {!actor && <p role="status" className="rounded-lg border p-3 text-xs">{ar ? "اختر حساب موظف نشط قبل تسجيل أو تحديث البلاغات." : "Select an active employee identity before recording or updating incidents."}</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      {showSafety&&<div className="space-y-3 rounded-lg border p-3"><h3 className="text-sm font-medium">{ar ? "بلاغ سلامة جديد" : "New safety incident"}</h3><Input value={incidentCategory} onChange={(event) => setIncidentCategory(event.target.value)} placeholder={ar ? "نوع البلاغ" : "Incident category"}/><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={incidentSeverity} onChange={(event) => setIncidentSeverity(event.target.value as SafetySeverity)}><option value="low">{ar ? "منخفض" : "Low"}</option><option value="medium">{ar ? "متوسط" : "Medium"}</option><option value="high">{ar ? "مرتفع" : "High"}</option><option value="critical">{ar ? "حرج" : "Critical"}</option></select><Input value={incidentLocation} onChange={(event) => setIncidentLocation(event.target.value)} placeholder={ar ? "الموقع الدقيق داخل الفندق" : "Exact property location"}/><textarea value={incidentDescription} onChange={(event) => setIncidentDescription(event.target.value)} rows={3} className="w-full rounded-md border bg-background p-2 text-sm" placeholder={ar ? "وصف واقعي للحادث" : "Factual incident description"}/><Button size="sm" disabled={!actor || !incidentCategory.trim() || !incidentLocation.trim() || incidentDescription.trim().length < 8} onClick={createIncident}>{ar ? "تسجيل البلاغ" : "Record incident"}</Button></div>}
      {showFacilities&&<div className="space-y-3 rounded-lg border p-3"><h3 className="flex items-center gap-2 text-sm font-medium"><Building2 className="size-4"/>{ar ? "طلب مرفق جديد" : "New facility request"}</h3><div className="grid grid-cols-2 gap-2"><Input value={facilityLocation} onChange={(event) => setFacilityLocation(event.target.value)} placeholder={ar ? "الموقع" : "Location"}/><Input value={facilityAsset} onChange={(event) => setFacilityAsset(event.target.value)} placeholder={ar ? "مرجع الأصل (اختياري)" : "Asset reference (optional)"}/></div><Input value={facilityCategory} onChange={(event) => setFacilityCategory(event.target.value)} placeholder={ar ? "نوع العمل" : "Work category"}/><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={facilityPriority} onChange={(event) => setFacilityPriority(event.target.value as "low" | "normal" | "high")}><option value="low">{ar ? "أولوية منخفضة" : "Low priority"}</option><option value="normal">{ar ? "أولوية عادية" : "Normal priority"}</option><option value="high">{ar ? "أولوية مرتفعة" : "High priority"}</option></select><textarea value={facilityDescription} onChange={(event) => setFacilityDescription(event.target.value)} rows={3} className="w-full rounded-md border bg-background p-2 text-sm" placeholder={ar ? "وصف المشكلة أو الطلب" : "Describe the issue or request"}/><Button size="sm" disabled={!actor || !facilityLocation.trim() || !facilityCategory.trim() || facilityDescription.trim().length < 8} onClick={createFacility}>{ar ? "تسجيل طلب المرفق" : "Record facility request"}</Button></div>}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {showSafety&&<div className="space-y-2"><h3 className="text-sm font-medium">{ar ? "بلاغات السلامة" : "Safety incidents"}</h3>{incidents.filter(row=>manager||row.reporterId===actor||row.assigneeId===actor).map((incident) => <article data-testid="safety-incident" key={incident.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold">{incident.id} · {incident.category}</p><Badge variant="outline">{severityLabel(incident.severity)} · {incident.status}</Badge></div><p className="text-xs text-muted-foreground">{incident.location} · {incident.description}</p><div className="flex flex-wrap gap-2">{incident.status === "reported" && <Button size="sm" disabled={!actor || !manager} onClick={() => changeIncident(incident, "triaged")}>{ar ? "فرز البلاغ" : "Triage"}</Button>}{incident.status === "triaged" && <><select aria-label={ar?"المسؤول":"Assignee"} value={assigneeId} onChange={e=>setAssigneeId(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="">{ar?"اختر موظفًا نشطًا":"Select active staff"}</option>{active.map(row=><option key={row.employeeId} value={row.employeeId}>{row.name[props.locale]} · {row.employeeId}</option>)}</select><Button size="sm" disabled={!actor || !manager || !assigneeId.trim()} onClick={() => changeIncident(incident, "assigned")}>{ar ? "إسناد" : "Assign"}</Button></>}{incident.status === "assigned" && <><Input value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} placeholder={ar ? "دليل المعالجة" : "Resolution evidence"}/><Button size="sm" disabled={!actor || !manager || resolutionNote.trim().length < 8} onClick={() => changeIncident(incident, "resolved")}>{ar ? "تسجيل المعالجة" : "Resolve"}</Button></>}{incident.status === "resolved" && <><Input value={closureReason} onChange={(event) => setClosureReason(event.target.value)} placeholder={ar ? "ملاحظة المراجع" : "Reviewer note"}/><Button size="sm" disabled={!actor || !manager || actor===incident.reporterId || actor===incident.assigneeId || closureReason.trim().length < 8} onClick={() => changeIncident(incident, "closed")}>{ar ? "إغلاق بمراجعة مستقلة" : "Close with independent review"}</Button></>}</div></article>)}</div>}
      {showFacilities&&<div className="space-y-2"><h3 className="text-sm font-medium">{ar ? "طلبات المرافق" : "Facility requests"}</h3>{facilities.filter(row=>manager||row.requesterId===actor||row.assigneeId===actor).map((request) => <article data-testid="facility-request" key={request.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold">{request.id} · {request.category}</p><Badge variant="outline">{request.priority} · {request.status}</Badge></div><p className="text-xs text-muted-foreground">{request.location} · {request.assetReference || "—"} · {request.description}</p><div className="flex flex-wrap gap-2">{request.status === "reported" && <><select aria-label={ar?"الفني":"Technician"} value={assigneeId} onChange={e=>setAssigneeId(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="">{ar?"اختر موظفًا نشطًا":"Select active staff"}</option>{active.map(row=><option key={row.employeeId} value={row.employeeId}>{row.name[props.locale]} · {row.employeeId}</option>)}</select><Button size="sm" disabled={!actor || !manager || !assigneeId.trim()} onClick={() => changeFacility(request, "assigned")}>{ar ? "إسناد" : "Assign"}</Button></>}{request.status === "assigned" && <Button size="sm" disabled={!actor || (!manager&&actor!==request.assigneeId)} onClick={() => changeFacility(request, "inProgress")}>{ar ? "بدء العمل" : "Start work"}</Button>}{request.status === "inProgress" && <><Input value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} placeholder={ar ? "الأعمال المنفذة" : "Work performed"}/><Button size="sm" disabled={!actor || (!manager&&actor!==request.assigneeId) || resolutionNote.trim().length < 8} onClick={() => changeFacility(request, "completed")}>{ar ? "إنهاء العمل" : "Complete work"}</Button></>}{request.status === "completed" && <><Input value={closureReason} onChange={(event) => setClosureReason(event.target.value)} placeholder={ar ? "ملاحظة المراجع" : "Reviewer note"}/><Button size="sm" disabled={!actor || !manager || actor===request.requesterId || actor===request.assigneeId || closureReason.trim().length < 8} onClick={() => changeFacility(request, "closed")}>{ar ? "إغلاق بعد المراجعة" : "Close after review"}</Button></>}</div></article>)}</div>}
    </div>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-xs">{notice}</p>}
  </section>;
}
