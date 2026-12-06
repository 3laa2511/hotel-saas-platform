import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createHrDevelopmentFixture, createWorkforceRequisition, submitWorkforceRequisition, decideWorkforceRequisition, publishVacancy,
  addRecruitmentCandidate, moveCandidateStage, scheduleRecruitmentInterview, submitInterviewFeedback, completeRecruitmentInterview, createEmploymentOffer, submitEmploymentOffer, decideEmploymentOffer, createReviewTemplate, createPerformanceReview,
  advancePerformanceReview, acknowledgePerformanceReview, createImprovementPlan, updateImprovementPlan, submitReviewAppeal, decideReviewAppeal, createEmployeeDevelopmentPlan, issueLearningCertificate, createTrainingProgramme, scheduleTrainingSession,
  enrolEmployee, recordTrainingOutcome, registerDevelopmentDocument, addDocumentVersion,
  changeDocumentStatus, listExpiringDocuments, type HrDevelopmentState, type CandidateStage,
  createPreboarding, completePreboardingItem, convertPreboardingToEmployee, createDocumentRetentionPolicy, grantDocumentAccess, accessDevelopmentDocument, applyDocumentRetention, createLearningAssessment, submitLearningAssessment, changeLearningCertificateStatus, listCertificatesNeedingRenewal,
} from "@/services/hr-development";

const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span><Input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-3 rounded-xl border p-4"><h3 className="font-semibold">{title}</h3>{children}</section>;
}
export function HrDevelopmentPreview({ ar, employees }: { ar: boolean; employees: Array<{ id: string; name: { ar: string; en: string } }> }) {
  const [state, setState] = useState<HrDevelopmentState>(createHrDevelopmentFixture);
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState("Front Desk Agent");
  const [department, setDepartment] = useState("PILOT-FRONT");
  const [positions, setPositions] = useState("1");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [desiredStartDate, setDesiredStartDate] = useState(today());
  const [reason, setReason] = useState("");
  const [vacancyTitle, setVacancyTitle] = useState("Front Desk Agent");
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [interviewAt, setInterviewAt] = useState(new Date(Date.now() + 86400000).toISOString().slice(0,16));
  const [interviewerId, setInterviewerId] = useState("HR-INTERVIEWER");
  const [interviewStrengths, setInterviewStrengths] = useState("");
  const [interviewConcerns, setInterviewConcerns] = useState("");
  const [templateName, setTemplateName] = useState("Role-based review");
  const [reviewEmployee, setReviewEmployee] = useState(employees[0]?.id ?? "");
  const [assessment, setAssessment] = useState("");
  const [improvementObjective, setImprovementObjective] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [developmentTitle, setDevelopmentTitle] = useState("");
  const [programmeTitle, setProgrammeTitle] = useState("");
  const [programmeFormat, setProgrammeFormat] = useState<"in_person" | "online" | "self_paced" | "on_the_job" | "workshop">("in_person");
  const [trainingEmployee, setTrainingEmployee] = useState(employees[0]?.id ?? "");
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentCategory, setDocumentCategory] = useState("certificate");
  const [documentExpiry, setDocumentExpiry] = useState("");
  const [documentReason, setDocumentReason] = useState("");
  const [retentionDays, setRetentionDays] = useState("365");
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [assessmentResponse, setAssessmentResponse] = useState("");
  const [preboardingCandidate, setPreboardingCandidate] = useState("");
  const actor = "HR-PREVIEW-USER";
  const stamp = now();
  const expiring = useMemo(() => listExpiringDocuments(state, today(), new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)), [state]);
  const renewalQueue = useMemo(() => listCertificatesNeedingRenewal(state, today(), new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)), [state]);
  const apply = (result: HrDevelopmentState | string) => {
    if (typeof result === "string") { setNotice((ar ? "تعذر تنفيذ الإجراء: " : "Action blocked: ") + result); return; }
    setState(result);
    setNotice(ar ? "تم تحديث بيانات المعاينة محليًا." : "Preview data updated locally.");
  };
  const submitRequisition = () => {
    const id = "REQ-" + (state.requisitions.length + 1);
    const result = createWorkforceRequisition(state, { id, role, departmentId: department, positions: Number(positions), reason, employmentType, desiredStartDate, status: "draft", requestedBy: actor }, actor, stamp);
    if (typeof result === "string") return apply(result);
    apply(submitWorkforceRequisition(result, id, actor, stamp));
  };
  const createVacancy = (reqId: string) => apply(publishVacancy(state, { id: "VAC-" + (state.vacancies.length + 1), requisitionId: reqId, title: vacancyTitle, visibility: "internal", status: "open", headcount: state.requisitions.find((r) => r.id === reqId)?.positions ?? 1 }, actor, stamp));
  const addCandidate = (vacancyId: string) => {
    const id = "CAN-" + (state.candidates.length + 1);
    apply(addRecruitmentCandidate(state, { id, name: candidateName, email: candidateEmail, consentRecordedAt: stamp, vacancyId, stage: "received", notes: "Application received", history: [{ stage: "received", actorId: actor, at: stamp }] }, actor, stamp));
    setCandidateName(""); setCandidateEmail("");
  };
  const advanceCandidate = (candidateId: string, stage: CandidateStage) => apply(moveCandidateStage(state, candidateId, stage, actor, "Recorded through HR preview workflow", stamp));
  const scheduleInterview = (candidateId: string) => apply(scheduleRecruitmentInterview(state,{id:"INT-"+(state.interviews.length+1),candidateId,scheduledAt:new Date(interviewAt).toISOString(),durationMinutes:45,panelMemberIds:[interviewerId],status:"scheduled",feedback:[]},actor,stamp));

  const draftOffer = (candidateId: string) => {
    const candidate = state.candidates.find((item) => item.id === candidateId);
    if (!candidate || candidate.stage !== "offer") return;
    apply(createEmploymentOffer(state, { id: "OFF-" + (state.offers.length + 1), candidateId, role: role, employmentType, startDate: desiredStartDate, status: "draft" }, actor, stamp));
  };
  const createReview = () => {
    const templateId = "TPL-" + (state.templates.length + 1);
    let templated = state;
    if (!templated.templates.length) {
      const created = createReviewTemplate(state, { id: templateId, name: templateName, version: 1, roleFamily: "configurable", active: true, criteria: [{ id: "C1", label: "Role outcomes", kind: "qualitative", description: "Evidence-based role outcomes and behaviours" }] });
      if (typeof created === "string") { setNotice(created); return; }
      templated = created;
    }
    const actualTemplate = templated.templates[0];
    if (!actualTemplate) { setNotice("template_invalid"); return; }
    const result = createPerformanceReview(templated, { id: "REV-" + (templated.reviews.length + 1), employeeId: reviewEmployee, templateId: actualTemplate.id, templateVersion: actualTemplate.version, periodStart: today(), periodEnd: today(), status: "planned", history: [] }, actor, stamp);
    apply(result);
  };
  const reviewStep = (id: string, status: "self_assessment" | "manager_assessment" | "discussion" | "pending_approval" | "published" | "closed") => {
    const review = state.reviews.find((item) => item.id === id);
    const payload = status === "manager_assessment" ? { selfAssessment: assessment || "Self-assessment recorded" } : status === "pending_approval" ? { managerAssessment: assessment || "Manager assessment recorded" } : status === "published" ? { finalSummary: assessment || "Final review summary" } : {};
    apply(advancePerformanceReview(state, id, status, actor, stamp, payload));
  };
  const createProgramme = () => {
    const id = "TR-" + (state.programmes.length + 1);
    const result = createTrainingProgramme(state, { id, title: programmeTitle, format: programmeFormat, mandatory: false, completionRule: "attendance", active: true });
    apply(result); setProgrammeTitle("");
  };
  const scheduleSession = (programmeId: string) => apply(scheduleTrainingSession(state, { id: "SES-" + (state.sessions.length + 1), programmeId, startsAt: stamp, endsAt: new Date(Date.now() + 3600000).toISOString(), trainer: actor, enrolments: [] }, actor, stamp));
  const createDocument = () => {
    const id = "DOC-" + (state.documents.length + 1);
    apply(registerDevelopmentDocument(state, { id, title: documentTitle, category: documentCategory, scope: "company", scopeRef: "COMPANY", classification: "confidential", ownerId: actor, ...(documentExpiry ? { expiresAt: documentExpiry } : {}), status: "current", versions: [{ version: 1, fileName: "metadata-only-reference.pdf", integrityHash: "preview-reference-not-a-real-file", uploadedBy: actor, uploadedAt: stamp, changeDescription: "Metadata preview record; no file uploaded" }] }, actor, stamp));
    setDocumentTitle(""); setDocumentExpiry("");
  };
  return <div className="space-y-4">
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-muted-foreground">{ar ? "وحدات الموارد البشرية الأربع تعمل بمعاينة محلية فقط. لا توجد ملفات مرفوعة أو رسائل مرسلة أو اعتماد خادمي أو حفظ دائم. لا يتم إنشاء موظف أو حساب دخول تلقائيًا من مرشح." : "These four HR modules are local previews only. No files are uploaded, messages sent, server approvals performed or durable data saved. A candidate never becomes an employee or login account automatically."}</div>
    <Tabs defaultValue="recruitment" dir={ar ? "rtl" : "ltr"}>
      <TabsList className="h-auto max-w-full flex-wrap justify-start"><TabsTrigger value="recruitment">{ar ? "التوظيف" : "Recruitment"}</TabsTrigger><TabsTrigger value="performance">{ar ? "الأداء" : "Performance"}</TabsTrigger><TabsTrigger value="learning">{ar ? "التدريب" : "Learning"}</TabsTrigger><TabsTrigger value="documents">{ar ? "المستندات" : "Documents"}</TabsTrigger></TabsList>
      <TabsContent value="recruitment" className="space-y-4">
        <Panel title={ar ? "طلب احتياج وظيفي" : "Workforce requisition"}>
          <div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "الوظيفة" : "Role"} value={role} onChange={setRole} /><Field label={ar ? "القسم" : "Department"} value={department} onChange={setDepartment} /><Field label={ar ? "عدد الوظائف" : "Positions"} value={positions} onChange={setPositions} type="number" /><Field label={ar ? "تاريخ بدء العمل المطلوب" : "Desired start date"} value={desiredStartDate} onChange={setDesiredStartDate} type="date" /><label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "نوع التوظيف" : "Employment type"}</span><select value={employmentType} onChange={(event) => setEmploymentType(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="temporary">Temporary</option><option value="contract">Contract</option><option value="seasonal">Seasonal</option></select></label><Field label={ar ? "سبب الاحتياج" : "Business reason"} value={reason} onChange={setReason} /></div>
          <Button size="sm" disabled={!role.trim() || !reason.trim()} onClick={submitRequisition}>{ar ? "إرسال طلب الاحتياج" : "Submit requisition"}</Button>
        </Panel>
        <div className="space-y-2">{state.requisitions.map((req) => <div key={req.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{req.role} · {req.id}</p><p className="text-xs text-muted-foreground">{req.departmentId} · {req.positions} · {req.reason}</p></div><Badge variant="outline">{req.status}</Badge></div><div className="mt-2 flex flex-wrap gap-2">{req.status === "submitted" && <Button size="sm" onClick={() => apply(decideWorkforceRequisition(state, req.id, true, "HR-APPROVER", "Headcount and budget checked in preview", stamp))}>{ar ? "اعتماد مستقل" : "Approve independently"}</Button>}{req.status === "approved" && <Button size="sm" onClick={() => createVacancy(req.id)}>{ar ? "إنشاء شاغر" : "Create vacancy"}</Button>}</div></div>)}</div>
        {state.vacancies.map((vacancy) => <Panel key={vacancy.id} title={vacancy.title + " · " + vacancy.id}><div className="grid gap-2 sm:grid-cols-2"><Field label={ar ? "اسم المرشح" : "Candidate name"} value={candidateName} onChange={setCandidateName} /><Field label="Email" value={candidateEmail} onChange={setCandidateEmail} /></div><Button size="sm" disabled={!candidateName.trim() || !candidateEmail.includes("@")} onClick={() => addCandidate(vacancy.id)}>{ar ? "إضافة مرشح بموافقة بياناته" : "Add consented candidate"}</Button></Panel>)}
        {state.candidates.map((candidate) => <div key={candidate.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><p className="font-medium">{candidate.name} · {candidate.id}</p><p className="text-xs text-muted-foreground">{candidate.email} · {candidate.stage}</p></div><select aria-label="Candidate stage" className="h-9 rounded-md border bg-background px-2 text-sm" value={candidate.stage} onChange={(event) => advanceCandidate(candidate.id, event.target.value as CandidateStage)}><option value={candidate.stage}>{candidate.stage}</option>{(["screening","shortlisted","interview","assessment","reference_checks","offer","rejected","withdrawn","talent_pool"] as CandidateStage[]).filter((s) => s !== candidate.stage).map((s) => <option key={s} value={s}>{s}</option>)}</select></div>)}
        <Panel title={ar ? "مقابلات المرشحين" : "Candidate interviews"}>
          <div className="grid gap-2 sm:grid-cols-2"><Field label={ar ? "موعد المقابلة" : "Interview date & time"} type="datetime-local" value={interviewAt} onChange={setInterviewAt} /><Field label={ar ? "معرّف عضو لجنة المقابلة" : "Panel interviewer ID"} value={interviewerId} onChange={setInterviewerId} /><Field label={ar ? "نقاط القوة" : "Strengths"} value={interviewStrengths} onChange={setInterviewStrengths} /><Field label={ar ? "نقاط تحتاج متابعة" : "Concerns"} value={interviewConcerns} onChange={setInterviewConcerns} /></div>
          {state.candidates.filter((candidate) => candidate.stage === "interview" || candidate.stage === "assessment").map((candidate) => <Button key={candidate.id} size="sm" variant="outline" onClick={() => scheduleInterview(candidate.id)}>{ar ? "جدولة مقابلة لـ " : "Schedule interview for "}{candidate.name}</Button>)}
          {state.interviews.map((interview) => <div key={interview.id} className="space-y-2 rounded-lg border p-3"><p className="font-medium">{interview.id} · {interview.candidateId} · {new Date(interview.scheduledAt).toLocaleString(ar ? "ar-EG" : "en-US")}</p><p className="text-xs text-muted-foreground">{interview.status} · {interview.feedback.length}/{interview.panelMemberIds.length} {ar ? "تقييمات" : "panel feedback"}</p>{interview.status === "scheduled" && <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => apply(submitInterviewFeedback(state,interview.id,interviewerId,{interviewerId,submittedAt:stamp,strengths:interviewStrengths,concerns:interviewConcerns,recommendation:"proceed"},stamp))} disabled={!interviewStrengths.trim() || !interviewConcerns.trim() || !interview.panelMemberIds.includes(interviewerId)}>{ar ? "إرسال تقييم المقابلة" : "Submit interview feedback"}</Button><Button size="sm" variant="outline" onClick={() => apply(completeRecruitmentInterview(state,interview.id,interviewerId,stamp))}>{ar ? "إغلاق المقابلة" : "Complete interview"}</Button></div>}</div>)}
        </Panel>
        {state.candidates.filter((candidate) => candidate.stage === "offer" && !state.offers.some((offer) => offer.candidateId === candidate.id)).map((candidate) => <Button key={candidate.id} size="sm" onClick={() => draftOffer(candidate.id)}>{ar ? "إعداد عرض للمرشح " : "Draft offer for "}{candidate.name}</Button>)}
        {state.offers.map((offer) => <div key={offer.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><p className="font-medium">{offer.role} · {offer.id}</p><p className="text-xs text-muted-foreground">{offer.candidateId} · {offer.status} · {offer.startDate}</p></div><div className="flex flex-wrap gap-1">{offer.status === "draft" && <Button size="sm" onClick={() => apply(submitEmploymentOffer(state,offer.id,actor,stamp))}>{ar ? "إرسال للاعتماد" : "Submit for approval"}</Button>}{offer.status === "pending_approval" && <Button size="sm" onClick={() => apply(decideEmploymentOffer(state,offer.id,"approve","HR-APPROVER",stamp))}>{ar ? "اعتماد العرض" : "Approve offer"}</Button>}{offer.status === "approved" && <><Button size="sm" onClick={() => apply(decideEmploymentOffer(state,offer.id,"accept","CANDIDATE-SESSION",stamp))}>{ar ? "قبول المرشح" : "Candidate accepts"}</Button><Button size="sm" variant="outline" onClick={() => apply(decideEmploymentOffer(state,offer.id,"reject","CANDIDATE-SESSION",stamp))}>{ar ? "رفض العرض" : "Candidate rejects"}</Button></>}</div></div>)}
        <Panel title={ar ? "تهيئة الموظف قبل المباشرة" : "Preboarding"}><Field label={ar ? "معرّف المرشح صاحب العرض المقبول" : "Candidate with accepted offer"} value={preboardingCandidate} onChange={setPreboardingCandidate} /><Button size="sm" disabled={!preboardingCandidate.trim() || !state.offers.some((offer) => offer.candidateId===preboardingCandidate && offer.status==="accepted")} onClick={() => { const offer=state.offers.find((item) => item.candidateId===preboardingCandidate && item.status==="accepted"); if(offer) apply(createPreboarding(state,{id:"PB-"+(state.preboarding.length+1),candidateId:preboardingCandidate,offerId:offer.id,startDate:offer.startDate,status:"in_progress",checklist:[{id:"ID",label:"Identity and eligibility checks",required:true,status:"pending"},{id:"CONTRACT",label:"Contract and policy acknowledgement",required:true,status:"pending"},{id:"WELCOME",label:"Welcome pack",required:false,status:"pending"}]},actor,stamp)); }}>{ar ? "بدء التهيئة" : "Start preboarding"}</Button>{state.preboarding.map((record) => <div key={record.id} className="rounded-lg border p-3"><p className="font-medium">{record.candidateId} · {record.status}</p>{record.checklist.map((item) => <div key={item.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span>{item.label} · {item.status}</span>{item.status==="pending" && <Button size="sm" onClick={() => apply(completePreboardingItem(state,record.id,item.id,actor,stamp))}>{ar ? "إكمال" : "Complete"}</Button>}</div>)}{record.status==="ready_for_conversion" && <Button size="sm" onClick={() => apply(convertPreboardingToEmployee(state,record.id,"EMP-"+record.candidateId,actor,stamp))}>{ar ? "تحويل لدورة الموظف" : "Convert to employee lifecycle"}</Button>}</div>)}</Panel>
      </TabsContent>
      <TabsContent value="performance" className="space-y-4">
        <Panel title={ar ? "قالب تقييم مرن" : "Configurable review template"}><Field label={ar ? "اسم القالب" : "Template name"} value={templateName} onChange={setTemplateName} /><Button size="sm" onClick={createReview} disabled={!reviewEmployee}>{ar ? "إنشاء تقييم للموظف المحدد" : "Create employee review"}</Button><Field label={ar ? "الموظف" : "Employee"} value={reviewEmployee} onChange={setReviewEmployee} /></Panel>
        <Field label={ar ? "ملاحظات التقييم / الأدلة" : "Assessment evidence / summary"} value={assessment} onChange={setAssessment} />
        <Field label={ar ? "هدف خطة التحسين" : "Improvement objective"} value={improvementObjective} onChange={setImprovementObjective} />
        <Field label={ar ? "سبب اعتراض الموظف" : "Employee appeal reason"} value={appealReason} onChange={setAppealReason} />
        {state.reviews.map((review) => <div key={review.id} className="space-y-2 rounded-lg border p-3"><div className="flex justify-between gap-2"><p className="font-medium">{review.employeeId} · {review.id}</p><Badge variant="outline">{review.status}</Badge></div><div className="flex flex-wrap gap-2">{review.status === "planned" && <Button size="sm" onClick={() => reviewStep(review.id,"self_assessment")}>Self assessment</Button>}{review.status === "self_assessment" && <Button size="sm" onClick={() => reviewStep(review.id,"manager_assessment")}>Manager assessment</Button>}{review.status === "manager_assessment" && <Button size="sm" onClick={() => reviewStep(review.id,"discussion")}>Discussion</Button>}{review.status === "discussion" && <Button size="sm" onClick={() => reviewStep(review.id,"pending_approval")}>Submit for approval</Button>}{review.status === "pending_approval" && <Button size="sm" onClick={() => reviewStep(review.id,"published")}>Publish final review</Button>}{review.status === "published" && <Button size="sm" variant="outline" onClick={() => apply(acknowledgePerformanceReview(state,review.id,review.employeeId,"Acknowledged receipt; agreement is not implied",stamp))}>{ar ? "إقرار بالاستلام" : "Acknowledge receipt"}</Button>}</div><p className="text-xs text-muted-foreground">{review.employeeResponse}</p>
          {review.status === "published" && <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={!improvementObjective.trim() || state.improvementPlans.some((plan) => plan.reviewId === review.id)} onClick={() => apply(createImprovementPlan(state,{id:"PIP-"+(state.improvementPlans.length+1),reviewId:review.id,employeeId:review.employeeId,objective:improvementObjective,ownerId:actor,dueDate:desiredStartDate,status:"open",progressNotes:[]},actor,stamp))}>{ar ? "إنشاء خطة تحسين" : "Create improvement plan"}</Button>
            <Button size="sm" variant="outline" disabled={!appealReason.trim() || state.appeals.some((appeal) => appeal.reviewId === review.id && appeal.status !== "rejected")} onClick={() => apply(submitReviewAppeal(state,{id:"APL-"+(state.appeals.length+1),reviewId:review.id,employeeId:review.employeeId,reason:appealReason,submittedAt:stamp,status:"submitted"}))}>{ar ? "تسجيل اعتراض" : "Submit appeal"}</Button>
          </div>}
        </div>)} 
        {state.improvementPlans.map((plan) => <div key={plan.id} className="rounded-lg border p-3"><p className="font-medium">{plan.objective} · {plan.status}</p><p className="text-xs text-muted-foreground">{plan.employeeId} · {plan.dueDate} · {plan.progressNotes.length} {ar ? "تحديث" : "updates"}</p>{plan.status === "open" && <Button size="sm" onClick={() => apply(updateImprovementPlan(state,plan.id,"in_progress",actor,"Plan started",stamp))}>{ar ? "بدء الخطة" : "Start plan"}</Button>}{plan.status === "in_progress" && <Button size="sm" onClick={() => apply(updateImprovementPlan(state,plan.id,"completed",actor,"Plan objectives completed",stamp))}>{ar ? "إكمال الخطة" : "Complete plan"}</Button>}</div>)}
        {state.appeals.map((appeal) => <div key={appeal.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><p className="font-medium">{appeal.id} · {appeal.status}</p><p className="text-xs text-muted-foreground">{appeal.reason}</p></div>{appeal.status === "submitted" && <Button size="sm" onClick={() => apply(decideReviewAppeal(state,appeal.id,"rejected",actor,"Independent HR review completed",stamp))}>{ar ? "رفض الاعتراض مع السبب" : "Reject with reason"}</Button>}</div>)}
      </TabsContent>
      <TabsContent value="learning" className="space-y-4">
        <Panel title={ar ? "تقييمات التدريب" : "Learning assessments"}><Field label={ar ? "اسم التقييم" : "Assessment title"} value={assessmentTitle} onChange={setAssessmentTitle} /><Field label={ar ? "إجابة معيار التقييم" : "Assessment response"} value={assessmentResponse} onChange={setAssessmentResponse} /><div className="flex flex-wrap gap-2">{state.sessions.filter((session) => session.enrolments.length > 0).map((session) => <Button key={session.id} size="sm" disabled={!assessmentTitle.trim() || !assessmentResponse.trim() || state.assessments.some((item) => item.sessionId === session.id)} onClick={() => { const result=createLearningAssessment(state,{id:"ASM-"+(state.assessments.length+1),sessionId:session.id,employeeId:session.enrolments[0]!.employeeId,title:assessmentTitle,criteria:[{id:"CR-1",label:assessmentTitle,response:assessmentResponse}],status:"draft"}); apply(result); }}>{ar ? "إنشاء تقييم" : "Create assessment"} · {session.id}</Button>)}</div></Panel>
        {state.assessments.map((item) => <div key={item.id} className="rounded-lg border p-3"><p className="font-medium">{item.title} · {item.status}</p><p className="text-xs text-muted-foreground">{item.criteria.map((criterion) => criterion.response).join(" · ")}</p>{item.status === "draft" && <div className="flex gap-2"><Button size="sm" onClick={() => apply(submitLearningAssessment(state,item.id,actor,stamp,true))}>{ar ? "اجتياز" : "Pass"}</Button><Button size="sm" variant="outline" onClick={() => apply(submitLearningAssessment(state,item.id,actor,stamp,false))}>{ar ? "عدم اجتياز" : "Not passed"}</Button></div>}</div>)}
        <p className="text-xs text-muted-foreground">{ar ? "شهادات تحتاج تجديد خلال 90 يومًا: " : "Certificates due for renewal within 90 days: "}{renewalQueue.length}</p>
        <Field label={ar ? "عنوان خطة التطوير" : "Development plan title"} value={developmentTitle} onChange={setDevelopmentTitle} />
        <Button size="sm" disabled={!developmentTitle.trim() || !trainingEmployee} onClick={() => { const result=createEmployeeDevelopmentPlan(state,{id:"DEV-"+(state.developmentPlans.length+1),employeeId:trainingEmployee,title:developmentTitle,ownerId:actor,targetDate:desiredStartDate,status:"draft",actions:[{id:"ACT-1",description:developmentTitle,dueDate:desiredStartDate,status:"open"}]},actor,stamp); apply(result); setDevelopmentTitle(""); }}>{ar ? "إنشاء خطة تطوير" : "Create development plan"}</Button>
        {state.developmentPlans.map((plan) => <div key={plan.id} className="rounded-lg border p-3"><p className="font-medium">{plan.title}</p><p className="text-xs text-muted-foreground">{plan.employeeId} · {plan.targetDate} · {plan.status}</p></div>)}
        {state.certificates.map((certificate) => <div key={certificate.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{certificate.title} · {certificate.status}</p><p className="text-xs text-muted-foreground">{certificate.employeeId} · {certificate.issuer} · {certificate.expiresAt ?? "No expiry"}</p>{certificate.status === "current" && <Button size="sm" variant="outline" onClick={() => apply(changeLearningCertificateStatus(state,certificate.id,"revoked",actor,"Revoked through HR preview",stamp))}>{ar ? "إلغاء الشهادة" : "Revoke certificate"}</Button>}</div>)}

        <Panel title={ar ? "برنامج تدريبي" : "Training programme"}><Field label={ar ? "اسم البرنامج" : "Programme title"} value={programmeTitle} onChange={setProgrammeTitle} /><label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{ar ? "طريقة التدريب" : "Training format"}</span><select value={programmeFormat} onChange={(event) => setProgrammeFormat(event.target.value as typeof programmeFormat)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="in_person">In person</option><option value="online">Online</option><option value="self_paced">Self paced</option><option value="on_the_job">On the job</option><option value="workshop">Workshop</option></select></label><Button size="sm" disabled={!programmeTitle.trim()} onClick={createProgramme}>{ar ? "إنشاء البرنامج" : "Create programme"}</Button></Panel>
        {state.programmes.map((programme) => <div key={programme.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{programme.title}</p><Badge variant="outline">{programme.completionRule}</Badge></div><Button size="sm" className="mt-2" onClick={() => scheduleSession(programme.id)}>{ar ? "جدولة جلسة" : "Schedule session"}</Button></div>)}
        {state.sessions.map((session) => <div key={session.id} className="space-y-2 rounded-lg border p-3"><p className="font-medium">{session.id} · {session.trainer}</p><div className="flex flex-wrap gap-2"><Field label={ar ? "كود الموظف" : "Employee ID"} value={trainingEmployee} onChange={setTrainingEmployee} /><Button size="sm" onClick={() => apply(enrolEmployee(state,session.id,trainingEmployee,actor,stamp))}>{ar ? "تسجيل موظف" : "Enrol employee"}</Button></div>{session.enrolments.map((enrolment) => <div key={enrolment.employeeId} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{enrolment.employeeId} · {enrolment.status}</span><div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" onClick={() => apply(recordTrainingOutcome(state,session.id,enrolment.employeeId,"attended",actor,stamp))}>{ar ? "حضر" : "Attended"}</Button><Button size="sm" onClick={() => apply(recordTrainingOutcome(state,session.id,enrolment.employeeId,"completed",actor,stamp))}>{ar ? "إكمال" : "Complete"}</Button>{enrolment.status === "completed" && !state.certificates.some((certificate) => certificate.sessionId === session.id && certificate.employeeId === enrolment.employeeId) && <Button size="sm" variant="outline" onClick={() => apply(issueLearningCertificate(state,{id:"CERT-"+(state.certificates.length+1),sessionId:session.id,employeeId:enrolment.employeeId,title:state.programmes.find((programme) => programme.id === session.programmeId)?.title ?? "Training completion",issuer:"Internal training provider",issuedAt:today(),status:"current"},actor,stamp))}>{ar ? "إصدار شهادة" : "Issue certificate"}</Button>}</div></div>)}</div>)}
      </TabsContent>
      <TabsContent value="documents" className="space-y-4">
        <Panel title={ar ? "سياسة الاحتفاظ بالمستندات" : "Document retention policy"}><Field label={ar ? "مدة الاحتفاظ بالأيام" : "Retention days"} type="number" value={retentionDays} onChange={setRetentionDays} /><Button size="sm" disabled={!Number.isSafeInteger(Number(retentionDays)) || Number(retentionDays)<1} onClick={() => apply(createDocumentRetentionPolicy(state,{id:"RET-"+(state.retentionPolicies.length+1),category:documentCategory,retentionDays:Number(retentionDays),action:"archive",legalHold:false,active:true},actor,stamp))}>{ar ? "إنشاء سياسة" : "Create policy"}</Button><p className="text-xs text-muted-foreground">{state.retentionPolicies.length} · {ar ? "السياسات محلية ولا تطبق حذفًا ماديًا." : "Local policies; no physical file deletion is performed."}</p></Panel>
        <Panel title={ar ? "سجل مستند وبياناته" : "Document metadata record"}><div className="grid gap-3 sm:grid-cols-2"><Field label={ar ? "عنوان المستند" : "Document title"} value={documentTitle} onChange={setDocumentTitle} /><Field label={ar ? "التصنيف" : "Category"} value={documentCategory} onChange={setDocumentCategory} /><Field label={ar ? "تاريخ الانتهاء" : "Expiry date"} type="date" value={documentExpiry} onChange={setDocumentExpiry} /></div><Button size="sm" disabled={!documentTitle.trim()} onClick={createDocument}>{ar ? "إضافة سجل مستند" : "Register document"}</Button><p className="text-xs text-muted-foreground">{ar ? "هذا يسجل البيانات الوصفية فقط؛ لا يرفع ملفًا حقيقيًا." : "Metadata only: no actual file is uploaded."}</p></Panel>
        <p className="text-xs text-muted-foreground">{ar ? "مستندات تنتهي خلال 90 يومًا: " : "Documents expiring within 90 days: "}{expiring.length}</p>
        {state.documents.map((document) => <div key={document.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{document.title}</p><p className="text-xs text-muted-foreground">{document.category} · {document.scopeRef} · {document.expiresAt ?? "No expiry"}</p></div><Badge variant="outline">{document.status} · v{document.versions.length}</Badge></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => apply(addDocumentVersion(state,document.id,{version:document.versions.length+1,fileName:"metadata-only-reference-v"+(document.versions.length+1)+".pdf",integrityHash:"preview-reference-v"+(document.versions.length+1),uploadedBy:actor,uploadedAt:stamp,changeDescription:"Metadata version placeholder; no file bytes"},actor,stamp))}>{ar ? "إضافة إصدار" : "Add version"}</Button><Button size="sm" variant="outline" onClick={() => apply(accessDevelopmentDocument(state,document.id,actor,"view",stamp))}>{ar ? "تسجيل عرض" : "Log view"}</Button><Button size="sm" variant="outline" disabled={!state.retentionPolicies.some((policy) => policy.category===document.category)} onClick={() => { const policy=state.retentionPolicies.find((item) => item.category===document.category); if(policy) apply(applyDocumentRetention(state,document.id,policy.id,actor,stamp)); }}>{ar ? "تطبيق الاحتفاظ" : "Apply retention"}</Button><Field label={ar ? "سبب الأرشفة" : "Archive reason"} value={documentReason} onChange={setDocumentReason} /><Button size="sm" variant="destructive" disabled={!documentReason.trim()} onClick={() => apply(changeDocumentStatus(state,document.id,"archived",actor,documentReason,stamp))}>{ar ? "أرشفة" : "Archive"}</Button></div></div>)}
        <p className="text-xs text-muted-foreground">{ar ? "سجل الوصول المحلي: " : "Local access events: "}{state.documentAccess.length}</p>
      </TabsContent>
    </Tabs>
    {notice && <p role="status" className="rounded-md bg-muted p-3 text-sm">{notice}</p>}
    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Badge variant="outline">{state.audit.length} {ar ? "حدث تدقيق محلي" : "local audit events"}</Badge><span>{ar ? "كل السجلات تجريبية وقابلة للفقد عند إعادة التحميل." : "All records are temporary and may be lost on reload."}</span></div>
  </div>;
}
