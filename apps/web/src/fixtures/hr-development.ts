/**
 * HR development domain previews: recruitment, performance, learning and records.
 * This module deliberately stores metadata only; it never handles private file bytes.
 */
export type HrAuditEvent = { id: string; actorId: string; action: string; recordId: string; occurredAt: string; reason?: string };
export type RequisitionStatus = "draft" | "submitted" | "approved" | "rejected" | "cancelled";
export type VacancyStatus = "open" | "paused" | "closed";
export type CandidateStage = "received" | "screening" | "shortlisted" | "interview" | "assessment" | "reference_checks" | "offer" | "hired" | "rejected" | "withdrawn" | "talent_pool";
export type OfferStatus = "draft" | "pending_approval" | "approved" | "accepted" | "rejected" | "expired" | "withdrawn";
export interface Requisition { id: string; role: string; departmentId: string; propertyId?: string; positions: number; reason: string; employmentType: string; desiredStartDate: string; status: RequisitionStatus; requestedBy: string; approvedBy?: string }
export interface Vacancy { id: string; requisitionId: string; title: string; visibility: "internal" | "external" | "direct"; status: VacancyStatus; headcount: number }
export interface Candidate { id: string; name: string; email: string; phone?: string; consentRecordedAt: string; consentWithdrawnAt?: string; vacancyId: string; stage: CandidateStage; notes: string; history: Array<{ stage: CandidateStage; actorId: string; at: string; reason?: string }> }
export interface Offer { id: string; candidateId: string; role: string; propertyId?: string; compensationProposal?: string; employmentType: string; startDate: string; expiresAt?: string; status: OfferStatus; approvedBy?: string; candidateDecisionAt?: string }
export interface RecruitmentInterview { id: string; candidateId: string; scheduledAt: string; durationMinutes: number; locationOrLink?: string; panelMemberIds: string[]; status: "scheduled" | "completed" | "cancelled"; feedback: Array<{ interviewerId: string; submittedAt: string; strengths: string; concerns: string; recommendation: "proceed" | "hold" | "reject" }> }
export interface CandidateReferenceCheck { id: string; candidateId: string; referenceName: string; relationship: string; contact: string; requestedAt: string; status: "requested" | "verified" | "unable_to_verify" | "declined"; outcomeNote?: string; completedBy?: string; completedAt?: string }
export interface CandidateCommunication { id: string; candidateId: string; channel: "email" | "phone" | "portal" | "in_person"; direction: "outbound" | "inbound"; subject: string; summary: string; recordedBy: string; recordedAt: string; followUpAt?: string; followUpStatus?: "pending" | "completed"; followUpCompletedAt?: string; followUpCompletedBy?: string; followUpOutcome?: string }
export interface PerformanceCriterion { id: string; label: string; kind: "qualitative" | "kpi"; description: string; target?: string; weight?: number }
export interface ReviewTemplate { id: string; name: string; version: number; roleFamily: string; criteria: PerformanceCriterion[]; active: boolean }
export type ReviewStatus = "planned" | "self_assessment" | "manager_assessment" | "calibration" | "discussion" | "pending_approval" | "published" | "closed";
export interface PerformanceReview { id: string; employeeId: string; templateId: string; templateVersion: number; periodStart: string; periodEnd: string; status: ReviewStatus; selfAssessment?: string; managerAssessment?: string; finalSummary?: string; acknowledgedAt?: string; employeeResponse?: string; history: Array<{ status: ReviewStatus; actorId: string; at: string; reason?: string }> }
export interface TrainingProgramme { id: string; title: string; format: "in_person" | "online" | "self_paced" | "on_the_job" | "workshop"; mandatory: boolean; completionRule: "attendance" | "assessment" | "practical_signoff"; active: boolean }
export interface TrainingSession { id: string; programmeId: string; startsAt: string; endsAt: string; capacity?: number; trainer: string; location?: string; enrolments: Array<{ employeeId: string; status: "enrolled" | "attended" | "absent" | "completed" | "failed" | "cancelled"; assessment?: string; signedOffBy?: string }> }
export interface DevelopmentDocument { id: string; title: string; category: string; scope: "company" | "property" | "department" | "employee" | "candidate" | "supplier"; scopeRef: string; classification: "internal" | "confidential" | "restricted"; ownerId: string; issuedAt?: string; expiresAt?: string; status: "draft" | "current" | "expired" | "superseded" | "archived" | "void"; versions: Array<{ version: number; fileName: string; integrityHash: string; uploadedBy: string; uploadedAt: string; changeDescription: string }> }
export interface ImprovementPlan { id: string; reviewId: string; employeeId: string; objective: string; ownerId: string; dueDate: string; status: "open" | "in_progress" | "completed" | "cancelled"; progressNotes: Array<{ actorId: string; at: string; note: string; evidenceRef?: string }> }
export interface ReviewAppeal { id: string; reviewId: string; employeeId: string; reason: string; submittedAt: string; status: "submitted" | "under_review" | "upheld" | "partially_upheld" | "rejected"; decidedBy?: string; decisionReason?: string; decidedAt?: string }
export interface LearningCertificate { id: string; sessionId: string; employeeId: string; title: string; issuer: string; issuedAt: string; expiresAt?: string; evidenceDocumentId?: string; status: "current" | "expired" | "revoked" }
export interface EmployeeDevelopmentPlan { id: string; employeeId: string; sourceReviewId?: string; title: string; ownerId: string; targetDate: string; status: "draft" | "active" | "completed" | "cancelled"; actions: Array<{ id: string; description: string; dueDate: string; status: "open" | "in_progress" | "completed"; evidenceRef?: string }> }

export interface PreboardingChecklistItem { id: string; label: string; required: boolean; status: "pending" | "completed"; completedBy?: string; completedAt?: string }
export interface PreboardingRecord { id: string; candidateId: string; offerId: string; startDate: string; status: "in_progress" | "ready_for_conversion" | "converted" | "cancelled"; checklist: PreboardingChecklistItem[]; convertedEmployeeId?: string }
export interface DocumentRetentionPolicy { id: string; category: string; retentionDays: number; action: "archive" | "dispose"; legalHold: boolean; active: boolean }
export interface DocumentAccessGrant { id: string; documentId: string; principalId: string; permission: "view" | "manage"; grantedBy: string; grantedAt: string; expiresAt?: string }
export interface DocumentAccessEvent { id: string; documentId: string; actorId: string; action: "view" | "manage" | "denied"; occurredAt: string; reason: string }
export interface LearningAssessment { id: string; sessionId: string; employeeId: string; title: string; criteria: Array<{ id: string; label: string; response: string; evidence?: string }>; submittedBy?: string; submittedAt?: string; status: "draft" | "submitted" | "passed" | "not_passed" }

export interface HrDevelopmentState { requisitions: Requisition[]; vacancies: Vacancy[]; candidates: Candidate[]; offers: Offer[]; interviews: RecruitmentInterview[]; referenceChecks: CandidateReferenceCheck[]; communications: CandidateCommunication[]; templates: ReviewTemplate[]; reviews: PerformanceReview[]; improvementPlans: ImprovementPlan[]; appeals: ReviewAppeal[]; programmes: TrainingProgramme[]; sessions: TrainingSession[]; certificates: LearningCertificate[]; developmentPlans: EmployeeDevelopmentPlan[]; documents: DevelopmentDocument[]; preboarding: PreboardingRecord[]; retentionPolicies: DocumentRetentionPolicy[]; documentGrants: DocumentAccessGrant[]; documentAccess: DocumentAccessEvent[]; assessments: LearningAssessment[]; audit: HrAuditEvent[] }
export type HrDevelopmentError = "required_field" | "invalid_date" | "invalid_count" | "duplicate_id" | "not_found" | "invalid_transition" | "independent_approval_required" | "consent_required" | "vacancy_not_open" | "headcount_exceeded" | "offer_not_accepted" | "review_not_editable" | "template_invalid" | "session_capacity_exceeded" | "completion_evidence_required" | "document_version_invalid" | "document_reason_required" | "document_expiry_invalid" | "review_not_published" | "appeal_not_allowed" | "plan_invalid" | "certificate_not_eligible" | "certificate_expiry_invalid" | "retention_policy_invalid" | "document_access_denied" | "document_legal_hold" | "preboarding_invalid" | "assessment_invalid" | "permission_denied" | "offer_expired";
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00Z")) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
const validTime = (value: string) => Number.isFinite(Date.parse(value));
const nonblank = (...values: string[]) => values.every((value) => value.trim().length > 0);
function audit(state: HrDevelopmentState, event: HrAuditEvent): HrDevelopmentState { return { ...state, audit: [...state.audit, event] }; }
function unique(state: HrDevelopmentState, id: string): boolean { return ![...state.requisitions, ...state.vacancies, ...state.candidates, ...state.offers, ...state.interviews, ...state.referenceChecks, ...state.communications, ...state.reviews, ...state.improvementPlans, ...state.appeals, ...state.programmes, ...state.sessions, ...state.certificates, ...state.developmentPlans, ...state.documents, ...state.preboarding, ...state.retentionPolicies, ...state.assessments].some((item) => item.id === id); }
export function createHrDevelopmentFixture(): HrDevelopmentState {
  return { requisitions: [], vacancies: [], candidates: [], offers: [], interviews: [], referenceChecks: [], communications: [], templates: [], reviews: [], improvementPlans: [], appeals: [], programmes: [], sessions: [], certificates: [], developmentPlans: [], documents: [], preboarding: [], retentionPolicies: [], documentGrants: [], documentAccess: [], assessments: [], audit: [] };
}
export function createWorkforceRequisition(state: HrDevelopmentState, item: Requisition, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, item.id)) return "duplicate_id";
  if (!nonblank(item.id, item.role, item.departmentId, item.reason, item.employmentType, item.requestedBy, actorId) || item.positions < 1 || !Number.isSafeInteger(item.positions)) return "invalid_count";
  if (!validDate(item.desiredStartDate) || !validTime(at)) return "invalid_date";
  if (item.status !== "draft" || item.requestedBy !== actorId) return "invalid_transition";
  return audit({ ...state, requisitions: [...state.requisitions, item] }, { id: "AUD-" + item.id + "-CREATE", actorId, action: "requisition_created", recordId: item.id, occurredAt: at });
}
export function submitWorkforceRequisition(state: HrDevelopmentState, id: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.requisitions.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status !== "draft" || item.requestedBy !== actorId || !validTime(at)) return "invalid_transition";
  const next = { ...item, status: "submitted" as const };
  return audit({ ...state, requisitions: state.requisitions.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-SUBMIT", actorId, action: "requisition_submitted", recordId: id, occurredAt: at });
}
export function decideWorkforceRequisition(state: HrDevelopmentState, id: string, approve: boolean, actorId: string, reason: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.requisitions.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status !== "submitted" || !nonblank(actorId, reason) || !validTime(at)) return "invalid_transition";
  if (actorId === item.requestedBy) return "independent_approval_required";
  const next = { ...item, status: approve ? "approved" as const : "rejected" as const, ...(approve ? { approvedBy: actorId } : {}) };
  return audit({ ...state, requisitions: state.requisitions.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-DECISION-" + state.audit.length, actorId, action: approve ? "requisition_approved" : "requisition_rejected", recordId: id, occurredAt: at, reason });
}
export function publishVacancy(state: HrDevelopmentState, vacancy: Vacancy, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const req = state.requisitions.find((row) => row.id === vacancy.requisitionId);
  if (!req) return "not_found";
  if (!unique(state, vacancy.id)) return "duplicate_id";
  if (req.status !== "approved" || vacancy.headcount < 1 || vacancy.headcount > req.positions || !Number.isSafeInteger(vacancy.headcount)) return "headcount_exceeded";
  if (!nonblank(actorId, vacancy.title) || !validTime(at) || vacancy.status !== "open") return "required_field";
  return audit({ ...state, vacancies: [...state.vacancies, vacancy] }, { id: "AUD-" + vacancy.id + "-PUBLISH", actorId, action: "vacancy_published", recordId: vacancy.id, occurredAt: at });
}
export function addRecruitmentCandidate(state: HrDevelopmentState, candidate: Candidate, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const vacancy = state.vacancies.find((row) => row.id === candidate.vacancyId);
  if (!vacancy) return "not_found";
  if (vacancy.status !== "open") return "vacancy_not_open";
  if (!unique(state, candidate.id)) return "duplicate_id";
  if (!nonblank(candidate.name, candidate.email, candidate.notes, actorId) || !validTime(candidate.consentRecordedAt) || !validTime(at)) return "consent_required";
  if (candidate.stage !== "received" || candidate.history.length !== 1 || candidate.history[0]?.stage !== "received") return "invalid_transition";
  return audit({ ...state, candidates: [...state.candidates, candidate] }, { id: "AUD-" + candidate.id + "-CREATE", actorId, action: "candidate_created_with_consent", recordId: candidate.id, occurredAt: at });
}
const candidateTransitions: Record<CandidateStage, readonly CandidateStage[]> = {
  received: ["screening", "withdrawn", "rejected"], screening: ["shortlisted", "rejected", "withdrawn"], shortlisted: ["interview", "assessment", "rejected", "withdrawn"],
  interview: ["assessment", "reference_checks", "offer", "rejected", "withdrawn"], assessment: ["interview", "reference_checks", "offer", "rejected", "withdrawn"],
  reference_checks: ["offer", "rejected", "withdrawn"], offer: ["hired", "rejected", "withdrawn"], hired: [], rejected: ["talent_pool"], withdrawn: [], talent_pool: ["screening", "withdrawn"],
};
export function withdrawCandidateConsent(state: HrDevelopmentState, id: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === id);
  if (!candidate) return "not_found";
  if (candidate.stage === "hired" || candidate.stage === "withdrawn" || candidate.consentWithdrawnAt || !nonblank(actorId) || !validTime(at) || Date.parse(at) < Date.parse(candidate.consentRecordedAt)) return "invalid_transition";
  const history = [...candidate.history, { stage: "withdrawn" as const, actorId, at, reason: "Candidate consent withdrawn; further recruitment processing stopped" }];
  return audit({ ...state, candidates: state.candidates.map((row) => row.id === id ? { ...row, stage: "withdrawn" as const, consentWithdrawnAt: at, history } : row) }, { id: "AUD-" + id + "-CONSENT-WITHDRAWN", actorId, action: "candidate_consent_withdrawn", recordId: id, occurredAt: at });
}
export function moveCandidateStage(state: HrDevelopmentState, id: string, nextStage: CandidateStage, actorId: string, reason: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.candidates.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.consentWithdrawnAt && nextStage !== "withdrawn") return "consent_required";
  // Consent withdrawal and employee conversion have dedicated, auditable workflows.
  if (nextStage === "withdrawn") return "invalid_transition";
  if (!candidateTransitions[item.stage].includes(nextStage) || !nonblank(actorId, reason) || !validTime(at)) return "invalid_transition";
  if (nextStage === "offer") {
    const unfinishedInterview = state.interviews.some((row) => row.candidateId === id && row.status !== "completed");
    const pendingReference = state.referenceChecks.some((row) => row.candidateId === id && row.status === "requested");
    if (unfinishedInterview || pendingReference) return "invalid_transition";
  }
  if (nextStage === "hired") {
    const offer = state.offers.find((row) => row.candidateId === id && row.status === "accepted");
    if (!offer) return "offer_not_accepted";
    if (!state.preboarding.some((row) => row.candidateId === id && row.status === "ready_for_conversion")) return "preboarding_invalid";
  }
  const history = [...item.history, { stage: nextStage, actorId, at, reason }];
  return audit({ ...state, candidates: state.candidates.map((row) => row.id === id ? { ...row, stage: nextStage, history } : row) }, { id: "AUD-" + id + "-STAGE-" + history.length, actorId, action: "candidate_stage_changed", recordId: id, occurredAt: at, reason });
}
export function createCandidateReferenceCheck(state: HrDevelopmentState, check: CandidateReferenceCheck, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === check.candidateId);
  if (!candidate) return "not_found";
  if (candidate.consentWithdrawnAt) return "consent_required";
  if (candidate.stage !== "reference_checks" || !candidate.consentRecordedAt || !validTime(candidate.consentRecordedAt) || !unique(state, check.id) || !nonblank(check.referenceName, check.relationship, check.contact, actorId) || !validTime(at) || check.requestedAt !== at || check.status !== "requested" || check.outcomeNote || check.completedBy || check.completedAt) return "invalid_transition";
  return audit({ ...state, referenceChecks: [...state.referenceChecks, check] }, { id: "AUD-" + check.id + "-REQUEST", actorId, action: "candidate_reference_check_requested", recordId: check.id, occurredAt: at });
}
export function recordCandidateReferenceOutcome(state: HrDevelopmentState, id: string, status: "verified" | "unable_to_verify" | "declined", actorId: string, note: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const check = state.referenceChecks.find((row) => row.id === id);
  if (!check) return "not_found";
  if (check.status !== "requested" || !nonblank(actorId, note) || actorId === check.candidateId || !validTime(at) || Date.parse(at) < Date.parse(check.requestedAt)) return "invalid_transition";
  return audit({ ...state, referenceChecks: state.referenceChecks.map((row) => row.id === id ? { ...row, status, outcomeNote: note, completedBy: actorId, completedAt: at } : row) }, { id: "AUD-" + id + "-OUTCOME", actorId, action: "candidate_reference_check_" + status, recordId: id, occurredAt: at, reason: note });
}
export function recordCandidateCommunication(state: HrDevelopmentState, item: CandidateCommunication): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === item.candidateId);
  if (!candidate) return "not_found";
  if (candidate.consentWithdrawnAt) return "consent_required";
  if (!unique(state, item.id)) return "duplicate_id";
  if (!nonblank(item.id, item.candidateId, item.subject, item.summary, item.recordedBy) || !validTime(item.recordedAt)) return "required_field";
  if (!validTime(candidate.consentRecordedAt) || Date.parse(item.recordedAt) < Date.parse(candidate.consentRecordedAt)) return "invalid_date";
  if (!["email", "phone", "portal", "in_person"].includes(item.channel) || !["outbound", "inbound"].includes(item.direction)) return "invalid_transition";
  if (item.followUpAt && (!validTime(item.followUpAt) || Date.parse(item.followUpAt) <= Date.parse(item.recordedAt))) return "invalid_date";
  if (item.followUpStatus || item.followUpCompletedAt || item.followUpCompletedBy || item.followUpOutcome) return "invalid_transition";
  const auditId = "AUD-" + item.id + "-RECORDED";
  if (state.audit.some((event) => event.id === auditId)) return "duplicate_id";
  const communication = item.followUpAt ? { ...item, followUpStatus: "pending" as const } : item;
  return audit({ ...state, communications: [...state.communications, communication] }, { id: auditId, actorId: item.recordedBy, action: "candidate_communication_recorded", recordId: item.id, occurredAt: item.recordedAt, reason: item.subject });
}
export function completeCandidateFollowUp(state: HrDevelopmentState, communicationId: string, actorId: string, outcome: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.communications.find((row) => row.id === communicationId);
  if (!item) return "not_found";
  if (!item.followUpAt || (item.followUpStatus ?? "pending") !== "pending" || item.followUpCompletedAt || item.followUpCompletedBy || item.followUpOutcome) return "invalid_transition";
  if (!nonblank(actorId, outcome) || !validTime(at) || Date.parse(at) < Date.parse(item.recordedAt)) return "invalid_transition";
  const auditId = "AUD-" + communicationId + "-FOLLOWUP-COMPLETE";
  if (state.audit.some((event) => event.id === auditId)) return "duplicate_id";
  return audit({ ...state, communications: state.communications.map((row) => row.id === communicationId ? { ...row, followUpStatus: "completed" as const, followUpCompletedAt: at, followUpCompletedBy: actorId, followUpOutcome: outcome.trim() } : row) }, { id: auditId, actorId, action: "candidate_follow_up_completed", recordId: communicationId, occurredAt: at, reason: outcome.trim() });
}
export function scheduleRecruitmentInterview(state: HrDevelopmentState, interview: RecruitmentInterview, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === interview.candidateId);
  if (!candidate) return "not_found";
  if (!["interview", "assessment"].includes(candidate.stage) || !unique(state, interview.id) || !validTime(interview.scheduledAt) || Date.parse(interview.scheduledAt) <= Date.parse(at) || !Number.isSafeInteger(interview.durationMinutes) || interview.durationMinutes < 15 || interview.durationMinutes > 480 || interview.panelMemberIds.length === 0 || interview.panelMemberIds.some((id) => !id.trim()) || new Set(interview.panelMemberIds).size !== interview.panelMemberIds.length || interview.status !== "scheduled" || interview.feedback.length !== 0 || !nonblank(actorId) || !validTime(at)) return "invalid_transition";
  return audit({ ...state, interviews: [...state.interviews, interview] }, { id: "AUD-" + interview.id + "-SCHEDULE", actorId, action: "recruitment_interview_scheduled", recordId: interview.id, occurredAt: at });
}
export function submitInterviewFeedback(state: HrDevelopmentState, id: string, interviewerId: string, feedback: RecruitmentInterview["feedback"][number], at: string): HrDevelopmentState | HrDevelopmentError {
  const interview = state.interviews.find((row) => row.id === id);
  if (!interview) return "not_found";
  if (interview.status !== "scheduled" || !interview.panelMemberIds.includes(interviewerId) || feedback.interviewerId !== interviewerId || interview.feedback.some((row) => row.interviewerId === interviewerId) || !nonblank(feedback.strengths, feedback.concerns) || !validTime(at) || feedback.submittedAt !== at) return "invalid_transition";
  const nextFeedback = [...interview.feedback, feedback];
  return audit({ ...state, interviews: state.interviews.map((row) => row.id === id ? { ...row, feedback: nextFeedback } : row) }, { id: "AUD-" + id + "-FEEDBACK-" + interviewerId, actorId: interviewerId, action: "interview_feedback_submitted", recordId: id, occurredAt: at });
}
export function completeRecruitmentInterview(state: HrDevelopmentState, id: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const interview = state.interviews.find((row) => row.id === id);
  if (!interview) return "not_found";
  if (interview.status !== "scheduled" || interview.feedback.length !== interview.panelMemberIds.length || !interview.panelMemberIds.includes(actorId) || !validTime(at)) return "invalid_transition";
  return audit({ ...state, interviews: state.interviews.map((row) => row.id === id ? { ...row, status: "completed" } : row) }, { id: "AUD-" + id + "-COMPLETE", actorId, action: "recruitment_interview_completed", recordId: id, occurredAt: at });
}
export function createEmploymentOffer(state: HrDevelopmentState, offer: Offer, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === offer.candidateId);
  if (!candidate) return "not_found";
  if (!unique(state, offer.id)) return "duplicate_id";
  if (candidate.stage !== "offer" || offer.status !== "draft" || !nonblank(offer.role, offer.employmentType, actorId) || !validDate(offer.startDate) || (offer.expiresAt && (!validDate(offer.expiresAt) || Date.parse(offer.expiresAt + "T23:59:59.999Z") <= Date.parse(at))) || !validTime(at)) return "invalid_transition";
  return audit({ ...state, offers: [...state.offers, offer] }, { id: "AUD-" + offer.id + "-CREATE", actorId, action: "offer_drafted", recordId: offer.id, occurredAt: at });
}
export function submitEmploymentOffer(state: HrDevelopmentState, id: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.offers.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status !== "draft" || !nonblank(actorId) || !validTime(at)) return "invalid_transition";
  const next = { ...item, status: "pending_approval" as const };
  return audit({ ...state, offers: state.offers.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-SUBMIT", actorId, action: "offer_submitted_for_approval", recordId: id, occurredAt: at });
}
export function decideEmploymentOffer(state: HrDevelopmentState, id: string, action: "approve" | "accept" | "reject" | "withdraw", actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.offers.find((row) => row.id === id);
  if (!item) return "not_found";
  if (!validTime(at) || !nonblank(actorId)) return "invalid_date";
  let status: OfferStatus;
  if (action === "approve") { if (item.status !== "pending_approval" || actorId === item.candidateId) return "invalid_transition"; status = "approved"; }
  else {
    if (item.status !== "approved") return "invalid_transition";
    if (action === "accept" && item.expiresAt && Date.parse(at) > Date.parse(item.expiresAt + "T23:59:59.999Z")) return "offer_expired";
    status = action === "accept" ? "accepted" : action === "reject" ? "rejected" : "withdrawn";
  }
  const next = { ...item, status, ...(action === "approve" ? { approvedBy: actorId } : { candidateDecisionAt: at }) };
  return audit({ ...state, offers: state.offers.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-" + status, actorId, action: "offer_" + status, recordId: id, occurredAt: at });
}
export function expireEmploymentOffer(state: HrDevelopmentState, id: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.offers.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status !== "approved" || !item.expiresAt || !validTime(at) || !nonblank(actorId) || Date.parse(at) <= Date.parse(item.expiresAt + "T23:59:59.999Z")) return "invalid_transition";
  return audit({ ...state, offers: state.offers.map((row) => row.id === id ? { ...row, status: "expired" as const } : row) }, { id: "AUD-" + id + "-EXPIRED", actorId, action: "offer_expired", recordId: id, occurredAt: at });
}
export function createReviewTemplate(state: HrDevelopmentState, template: ReviewTemplate): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, template.id)) return "duplicate_id";
  if (!nonblank(template.name, template.roleFamily) || template.version < 1 || !Number.isSafeInteger(template.version) || template.criteria.length === 0 || template.criteria.some((c) => !nonblank(c.id, c.label, c.description) || (c.weight !== undefined && (!Number.isFinite(c.weight) || c.weight < 0)))) return "template_invalid";
  if (new Set(template.criteria.map((c) => c.id)).size !== template.criteria.length) return "template_invalid";
  return { ...state, templates: [...state.templates, structuredClone(template)] };
}
export function createPerformanceReview(state: HrDevelopmentState, review: PerformanceReview, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const template = state.templates.find((row) => row.id === review.templateId && row.active);
  if (!template) return "template_invalid";
  if (!unique(state, review.id)) return "duplicate_id";
  if (review.templateVersion !== template.version || review.status !== "planned" || !validDate(review.periodStart) || !validDate(review.periodEnd) || review.periodEnd < review.periodStart || !nonblank(review.employeeId, actorId) || !validTime(at)) return "invalid_date";
  return audit({ ...state, reviews: [...state.reviews, { ...review, history: [{ status: "planned", actorId, at }] }] }, { id: "AUD-" + review.id + "-CREATE", actorId, action: "review_created", recordId: review.id, occurredAt: at });
}
const reviewTransitions: Record<ReviewStatus, readonly ReviewStatus[]> = {
  planned: ["self_assessment"], self_assessment: ["manager_assessment"], manager_assessment: ["calibration", "discussion", "pending_approval"],
  calibration: ["discussion", "pending_approval"], discussion: ["pending_approval"], pending_approval: ["published"], published: ["closed"], closed: [],
};
export function advancePerformanceReview(state: HrDevelopmentState, id: string, nextStatus: ReviewStatus, actorId: string, at: string, payload: { selfAssessment?: string; managerAssessment?: string; finalSummary?: string } = {}): HrDevelopmentState | HrDevelopmentError {
  const item = state.reviews.find((row) => row.id === id);
  if (!item) return "not_found";
  if (!reviewTransitions[item.status].includes(nextStatus) || !nonblank(actorId) || !validTime(at)) return "invalid_transition";
  if (nextStatus === "manager_assessment" && !nonblank(payload.selfAssessment ?? item.selfAssessment ?? "")) return "required_field";
  if (nextStatus === "pending_approval" && !nonblank(payload.managerAssessment ?? item.managerAssessment ?? "")) return "required_field";
  if (nextStatus === "published" && !nonblank(payload.finalSummary ?? item.finalSummary ?? "")) return "required_field";
  const history = [...item.history, { status: nextStatus, actorId, at }];
  const next = { ...item, ...payload, status: nextStatus, history };
  return audit({ ...state, reviews: state.reviews.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-STATUS-" + history.length, actorId, action: "review_" + nextStatus, recordId: id, occurredAt: at });
}
export function acknowledgePerformanceReview(state: HrDevelopmentState, id: string, employeeId: string, response: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.reviews.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status !== "published" || item.employeeId !== employeeId || !validTime(at)) return "invalid_transition";
  return audit({ ...state, reviews: state.reviews.map((row) => row.id === id ? { ...row, acknowledgedAt: at, employeeResponse: response.trim() } : row) }, { id: "AUD-" + id + "-ACK", actorId: employeeId, action: "review_acknowledged_receipt", recordId: id, occurredAt: at });
}
export function createImprovementPlan(state: HrDevelopmentState, plan: ImprovementPlan, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const review = state.reviews.find((row) => row.id === plan.reviewId);
  if (!review) return "not_found";
  if (review.status !== "published" && review.status !== "closed") return "review_not_published";
  if (!unique(state, plan.id)) return "duplicate_id";
  if (plan.employeeId !== review.employeeId || !nonblank(plan.objective, plan.ownerId, actorId) || !validDate(plan.dueDate) || plan.progressNotes.length !== 0 || plan.status !== "open" || !validTime(at)) return "plan_invalid";
  return audit({ ...state, improvementPlans: [...state.improvementPlans, plan] }, { id: "AUD-" + plan.id + "-CREATE", actorId, action: "performance_improvement_plan_created", recordId: plan.id, occurredAt: at });
}
export function updateImprovementPlan(state: HrDevelopmentState, id: string, status: ImprovementPlan["status"], actorId: string, note: string, at: string, evidenceRef?: string): HrDevelopmentState | HrDevelopmentError {
  const plan = state.improvementPlans.find((row) => row.id === id);
  if (!plan) return "not_found";
  const allowed: Record<ImprovementPlan["status"], readonly ImprovementPlan["status"][]> = { open: ["in_progress", "cancelled"], in_progress: ["completed", "cancelled"], completed: [], cancelled: [] };
  if (!allowed[plan.status].includes(status) || !nonblank(actorId, note) || !validTime(at)) return "plan_invalid";
  const progressNotes = [...plan.progressNotes, { actorId, at, note, ...(evidenceRef ? { evidenceRef } : {}) }];
  return audit({ ...state, improvementPlans: state.improvementPlans.map((row) => row.id === id ? { ...row, status, progressNotes } : row) }, { id: "AUD-" + id + "-UPDATE-" + progressNotes.length, actorId, action: "improvement_plan_" + status, recordId: id, occurredAt: at, reason: note });
}
export function submitReviewAppeal(state: HrDevelopmentState, appeal: ReviewAppeal): HrDevelopmentState | HrDevelopmentError {
  const review = state.reviews.find((row) => row.id === appeal.reviewId);
  if (!review) return "not_found";
  if (review.status !== "published" && review.status !== "closed") return "appeal_not_allowed";
  if (review.employeeId !== appeal.employeeId || !unique(state, appeal.id) || !nonblank(appeal.reason) || !validTime(appeal.submittedAt) || appeal.status !== "submitted" || state.appeals.some((row) => row.reviewId === appeal.reviewId && row.status !== "rejected")) return "appeal_not_allowed";
  return audit({ ...state, appeals: [...state.appeals, appeal] }, { id: "AUD-" + appeal.id + "-SUBMIT", actorId: appeal.employeeId, action: "review_appeal_submitted", recordId: appeal.id, occurredAt: appeal.submittedAt, reason: appeal.reason });
}
export function decideReviewAppeal(state: HrDevelopmentState, id: string, status: "upheld" | "partially_upheld" | "rejected", actorId: string, reason: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const appeal = state.appeals.find((row) => row.id === id);
  if (!appeal) return "not_found";
  if (appeal.status !== "submitted" && appeal.status !== "under_review") return "appeal_not_allowed";
  if (actorId === appeal.employeeId || !nonblank(actorId, reason) || !validTime(at)) return "independent_approval_required";
  return audit({ ...state, appeals: state.appeals.map((row) => row.id === id ? { ...row, status, decidedBy: actorId, decisionReason: reason, decidedAt: at } : row) }, { id: "AUD-" + id + "-DECIDE", actorId, action: "review_appeal_" + status, recordId: id, occurredAt: at, reason });
}
export function createEmployeeDevelopmentPlan(state: HrDevelopmentState, plan: EmployeeDevelopmentPlan, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, plan.id) || !nonblank(plan.employeeId, plan.title, plan.ownerId, actorId) || !validDate(plan.targetDate) || plan.actions.length === 0 || plan.actions.some((action) => !nonblank(action.id, action.description) || !validDate(action.dueDate)) || new Set(plan.actions.map((action) => action.id)).size !== plan.actions.length) return "plan_invalid";
  if (plan.sourceReviewId && !state.reviews.some((row) => row.id === plan.sourceReviewId && row.employeeId === plan.employeeId && (row.status === "published" || row.status === "closed"))) return "review_not_published";
  if (plan.status !== "draft") return "plan_invalid";
  return audit({ ...state, developmentPlans: [...state.developmentPlans, plan] }, { id: "AUD-" + plan.id + "-CREATE", actorId, action: "employee_development_plan_created", recordId: plan.id, occurredAt: at });
}
export function issueLearningCertificate(state: HrDevelopmentState, certificate: LearningCertificate, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const session = state.sessions.find((row) => row.id === certificate.sessionId);
  const enrolment = session?.enrolments.find((row) => row.employeeId === certificate.employeeId);
  if (!session || !enrolment) return "not_found";
  if (enrolment.status !== "completed" || !unique(state, certificate.id)) return "certificate_not_eligible";
  if (!nonblank(certificate.title, certificate.issuer, actorId) || !validDate(certificate.issuedAt) || (certificate.expiresAt && (!validDate(certificate.expiresAt) || certificate.expiresAt < certificate.issuedAt)) || certificate.status !== "current" || !validTime(at)) return "certificate_expiry_invalid";
  return audit({ ...state, certificates: [...state.certificates, certificate] }, { id: "AUD-" + certificate.id + "-ISSUE", actorId, action: "learning_certificate_issued", recordId: certificate.id, occurredAt: at });
}
export function createTrainingProgramme(state: HrDevelopmentState, programme: TrainingProgramme): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, programme.id)) return "duplicate_id";
  if (!nonblank(programme.title) || !programme.id.trim()) return "required_field";
  return { ...state, programmes: [...state.programmes, programme] };
}
export function scheduleTrainingSession(state: HrDevelopmentState, session: TrainingSession, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  if (!state.programmes.some((row) => row.id === session.programmeId && row.active)) return "not_found";
  if (!unique(state, session.id)) return "duplicate_id";
  if (!validTime(session.startsAt) || !validTime(session.endsAt) || Date.parse(session.endsAt) <= Date.parse(session.startsAt) || !nonblank(session.trainer, actorId) || !validTime(at)) return "invalid_date";
  if (session.capacity !== undefined && (!Number.isSafeInteger(session.capacity) || session.capacity < 1 || session.enrolments.length > session.capacity)) return "session_capacity_exceeded";
  return audit({ ...state, sessions: [...state.sessions, session] }, { id: "AUD-" + session.id + "-SCHEDULE", actorId, action: "training_session_scheduled", recordId: session.id, occurredAt: at });
}
export function enrolEmployee(state: HrDevelopmentState, sessionId: string, employeeId: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const session = state.sessions.find((row) => row.id === sessionId);
  if (!session) return "not_found";
  if (!nonblank(employeeId, actorId) || !validTime(at) || session.enrolments.some((row) => row.employeeId === employeeId)) return "duplicate_id";
  if (session.capacity !== undefined && session.enrolments.filter((row) => row.status !== "cancelled").length >= session.capacity) return "session_capacity_exceeded";
  const next = { ...session, enrolments: [...session.enrolments, { employeeId, status: "enrolled" as const }] };
  return audit({ ...state, sessions: state.sessions.map((row) => row.id === sessionId ? next : row) }, { id: "AUD-" + sessionId + "-ENROL-" + employeeId, actorId, action: "training_employee_enrolled", recordId: sessionId, occurredAt: at });
}
export function recordTrainingOutcome(state: HrDevelopmentState, sessionId: string, employeeId: string, outcome: "attended" | "absent" | "completed" | "failed", actorId: string, at: string, evidence = ""): HrDevelopmentState | HrDevelopmentError {
  const session = state.sessions.find((row) => row.id === sessionId);
  if (!session) return "not_found";
  const enrolment = session.enrolments.find((row) => row.employeeId === employeeId);
  if (!enrolment || !nonblank(actorId) || !validTime(at)) return "not_found";
  const programme = state.programmes.find((row) => row.id === session.programmeId);
  if (!programme) return "not_found";
  if (outcome === "completed" && ((programme.completionRule === "assessment" && !nonblank(evidence)) || (programme.completionRule === "practical_signoff" && (!nonblank(evidence) || actorId === employeeId)) || (programme.completionRule === "attendance" && enrolment.status !== "attended" && enrolment.status !== "completed"))) return "completion_evidence_required";
  const next = { ...session, enrolments: session.enrolments.map((row) => row.employeeId === employeeId ? { ...row, status: outcome, ...(evidence ? { assessment: evidence } : {}), ...(programme.completionRule === "practical_signoff" && outcome === "completed" ? { signedOffBy: actorId } : {}) } : row) };
  return audit({ ...state, sessions: state.sessions.map((row) => row.id === sessionId ? next : row) }, { id: "AUD-" + sessionId + "-" + employeeId + "-" + outcome + "-" + state.audit.length, actorId, action: "training_" + outcome, recordId: sessionId, occurredAt: at });
}
export function registerDevelopmentDocument(state: HrDevelopmentState, document: DevelopmentDocument, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, document.id)) return "duplicate_id";
  if (!nonblank(document.title, document.category, document.scopeRef, document.ownerId, actorId) || document.versions.length !== 1 || document.versions[0]?.version !== 1) return "document_version_invalid";
  if (document.expiresAt && (!validDate(document.expiresAt) || (document.issuedAt && (!validDate(document.issuedAt) || document.expiresAt < document.issuedAt)))) return "document_expiry_invalid";
  const version = document.versions[0];
  if (!version || !nonblank(version.fileName, version.integrityHash, version.uploadedBy, version.changeDescription) || version.uploadedBy !== actorId || !validTime(version.uploadedAt) || !validTime(at)) return "document_version_invalid";
  return audit({ ...state, documents: [...state.documents, document] }, { id: "AUD-" + document.id + "-CREATE", actorId, action: "document_metadata_registered", recordId: document.id, occurredAt: at });
}
export function registerCandidateDocument(state: HrDevelopmentState, candidateId: string, document: DevelopmentDocument, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const candidate = state.candidates.find((row) => row.id === candidateId);
  if (!candidate) return "not_found";
  if (candidate.consentWithdrawnAt) return "consent_required";
  if (document.scope !== "candidate" || document.scopeRef !== candidateId || document.classification !== "restricted" || document.status !== "current" || document.ownerId !== actorId || !document.issuedAt || !validDate(document.issuedAt)) return "document_version_invalid";
  if (document.expiresAt && (!validDate(document.expiresAt) || document.expiresAt < document.issuedAt)) return "document_expiry_invalid";
  return registerDevelopmentDocument(state, document, actorId, at);
}
export function addDocumentVersion(state: HrDevelopmentState, id: string, version: DevelopmentDocument["versions"][number], actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.documents.find((row) => row.id === id);
  if (!item) return "not_found";
  if (item.status === "archived" || item.status === "void" || version.version !== item.versions.length + 1 || !nonblank(version.fileName, version.integrityHash, version.changeDescription) || version.uploadedBy !== actorId || !validTime(version.uploadedAt) || !validTime(at)) return "document_version_invalid";
  if(!canAccessDevelopmentDocument(state,id,actorId,"manage",at))return "permission_denied";
  const versions = [...item.versions, version];
  return audit({ ...state, documents: state.documents.map((row) => row.id === id ? { ...row, versions, status: "current" } : row) }, { id: "AUD-" + id + "-VERSION-" + version.version, actorId, action: "document_version_added", recordId: id, occurredAt: at, reason: version.changeDescription });
}
export function changeDocumentStatus(state: HrDevelopmentState, id: string, status: "archived" | "void", actorId: string, reason: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const item = state.documents.find((row) => row.id === id);
  if (!item) return "not_found";
  if (!nonblank(actorId, reason) || !validTime(at) || ["archived", "void"].includes(item.status)) return "document_reason_required";
  if(!canAccessDevelopmentDocument(state,id,actorId,"manage",at))return "permission_denied";
  if(state.retentionPolicies.some(policy=>policy.active&&policy.category===item.category&&policy.legalHold))return "document_legal_hold";
  return audit({ ...state, documents: state.documents.map((row) => row.id === id ? { ...row, status } : row) }, { id: "AUD-" + id + "-" + status + "-" + state.audit.length, actorId, action: "document_" + status, recordId: id, occurredAt: at, reason });
}
export function listExpiringDocuments(state: HrDevelopmentState, fromDate: string, throughDate: string): DevelopmentDocument[] {
  if (!validDate(fromDate) || !validDate(throughDate) || throughDate < fromDate) return [];
  return state.documents.filter((row) => row.status === "current" && row.expiresAt && row.expiresAt >= fromDate && row.expiresAt <= throughDate);
}

export function createPreboarding(state: HrDevelopmentState, record: PreboardingRecord, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const offer = state.offers.find((row) => row.id === record.offerId && row.candidateId === record.candidateId);
  const candidate = state.candidates.find((row) => row.id === record.candidateId);
  if (!offer || offer.status !== "accepted" || !candidate) return "offer_not_accepted";
  if (candidate.consentWithdrawnAt) return "consent_required";
  if (candidate.stage !== "offer" || record.startDate !== offer.startDate || !validDate(record.startDate)) return "preboarding_invalid";
  if (!unique(state, record.id) || !nonblank(actorId) || record.status !== "in_progress" || record.checklist.length === 0 || record.checklist.some((item) => !nonblank(item.id, item.label) || item.status !== "pending" || item.completedBy || item.completedAt) || new Set(record.checklist.map((item) => item.id)).size !== record.checklist.length || !validTime(at)) return "preboarding_invalid";
  if (state.preboarding.some((row) => row.candidateId === record.candidateId && row.status !== "cancelled")) return "preboarding_invalid";
  return audit({ ...state, preboarding: [...state.preboarding, record] }, { id: "AUD-" + record.id + "-CREATE", actorId, action: "preboarding_created", recordId: record.id, occurredAt: at });
}
export function completePreboardingItem(state: HrDevelopmentState, id: string, itemId: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const record = state.preboarding.find((row) => row.id === id);
  if (!record) return "not_found";
  const item = record.checklist.find((row) => row.id === itemId);
  if (!item || item.status !== "pending" || record.status !== "in_progress" || !nonblank(actorId) || !validTime(at)) return "preboarding_invalid";
  const checklist = record.checklist.map((row) => row.id === itemId ? { ...row, status: "completed" as const, completedBy: actorId, completedAt: at } : row);
  const status = checklist.every((row) => !row.required || row.status === "completed") ? "ready_for_conversion" as const : "in_progress" as const;
  return audit({ ...state, preboarding: state.preboarding.map((row) => row.id === id ? { ...row, checklist, status } : row) }, { id: "AUD-" + id + "-ITEM-" + itemId, actorId, action: "preboarding_item_completed", recordId: id, occurredAt: at });
}
export function convertPreboardingToEmployee(state: HrDevelopmentState, id: string, employeeId: string, actorId: string, at: string, existingEmployeeIds: string[] = []): HrDevelopmentState | HrDevelopmentError {
  const record = state.preboarding.find((row) => row.id === id);
  if (!record) return "not_found";
  const candidate = state.candidates.find((row) => row.id === record.candidateId);
  const offer = state.offers.find((row) => row.id === record.offerId && row.candidateId === record.candidateId);
  if (!candidate || candidate.consentWithdrawnAt || !offer || offer.status !== "accepted" || record.status !== "ready_for_conversion" || record.startDate !== offer.startDate || !validDate(record.startDate) || !nonblank(employeeId, actorId) || existingEmployeeIds.includes(employeeId) || state.preboarding.some((row) => row.convertedEmployeeId === employeeId) || !validTime(at)) return "preboarding_invalid";
  if (record.checklist.length === 0 || record.checklist.some((item) => !nonblank(item.id, item.label) || (item.required && (item.status !== "completed" || !item.completedBy?.trim() || !validTime(item.completedAt ?? ""))) || (item.status === "pending" && (item.completedBy || item.completedAt)) || (item.status === "completed" && (!item.completedBy?.trim() || !validTime(item.completedAt ?? ""))))) return "preboarding_invalid";
  const stageAuditId = "AUD-" + candidate.id + "-STAGE-" + (candidate.history.length + 1);
  if (state.audit.some((event) => event.id === stageAuditId || event.id === "AUD-" + id + "-CONVERT")) return "preboarding_invalid";
  const moved = moveCandidateStage(state, candidate.id, "hired", actorId, "Accepted offer and required preboarding checklist completed", at);
  if (typeof moved === "string") return moved;
  return audit({ ...moved, preboarding: moved.preboarding.map((row) => row.id === id ? { ...row, status: "converted" as const, convertedEmployeeId: employeeId } : row) }, { id: "AUD-" + id + "-CONVERT", actorId, action: "preboarding_converted_to_employee", recordId: id, occurredAt: at });
}
export function createDocumentRetentionPolicy(state: HrDevelopmentState, policy: DocumentRetentionPolicy, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  if (!unique(state, policy.id) || !nonblank(policy.category, actorId) || !Number.isSafeInteger(policy.retentionDays) || policy.retentionDays < 1 || !policy.active || !validTime(at)) return "retention_policy_invalid";
  return audit({ ...state, retentionPolicies: [...state.retentionPolicies, policy] }, { id: "AUD-" + policy.id + "-CREATE", actorId, action: "document_retention_policy_created", recordId: policy.id, occurredAt: at });
}
export function grantDocumentAccess(state: HrDevelopmentState, grant: DocumentAccessGrant, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const document = state.documents.find((row) => row.id === grant.documentId);
  if (!document) return "not_found";
  if (!unique(state, grant.id) || !nonblank(grant.principalId, actorId) || grant.grantedBy !== actorId || !validTime(grant.grantedAt) || !validTime(at) || Date.parse(grant.grantedAt) > Date.parse(at) || (grant.expiresAt && (!validTime(grant.expiresAt) || Date.parse(grant.expiresAt) <= Date.parse(grant.grantedAt)))) return "retention_policy_invalid";
  const canManage = document.ownerId === actorId || state.documentGrants.some((existing) => existing.documentId === grant.documentId && existing.principalId === actorId && existing.permission === "manage" && (!existing.expiresAt || Date.parse(existing.expiresAt) > Date.parse(at)));
  if (!canManage) return "permission_denied";
  if (state.documentGrants.some((existing) => existing.documentId === grant.documentId && existing.principalId === grant.principalId && (!existing.expiresAt || Date.parse(existing.expiresAt) > Date.parse(at)))) return "duplicate_id";
  return audit({ ...state, documentGrants: [...state.documentGrants, grant] }, { id: "AUD-" + grant.id + "-GRANT", actorId, action: "document_access_granted", recordId: grant.documentId, occurredAt: at });
}
export function accessDevelopmentDocument(state: HrDevelopmentState, documentId: string, actorId: string, action: "view" | "manage", at: string): HrDevelopmentState | HrDevelopmentError {
  const document = state.documents.find((row) => row.id === documentId);
  if (!document) return "not_found";
  if (!nonblank(actorId) || !validTime(at)) return "invalid_date";
  const allowed = canAccessDevelopmentDocument(state,documentId,actorId,action,at);
  const event: DocumentAccessEvent = { id: "ACCESS-" + state.documentAccess.length + "-" + documentId, documentId, actorId, action: allowed ? action : "denied", occurredAt: at, reason: allowed ? "Local preview access decision" : "No matching active grant" };
  const next = { ...state, documentAccess: [...state.documentAccess, event] };
  if (!allowed) return audit(next, { id: "AUD-" + event.id, actorId, action: "document_access_denied", recordId: documentId, occurredAt: at, reason: event.reason });
  return audit(next, { id: "AUD-" + event.id, actorId, action: "document_" + action, recordId: documentId, occurredAt: at });
}
export function applyDocumentRetention(state: HrDevelopmentState, documentId: string, policyId: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const document = state.documents.find((row) => row.id === documentId);
  const policy = state.retentionPolicies.find((row) => row.id === policyId && row.active && row.category === document?.category);
  if (!document || !policy) return "not_found";
  if (!nonblank(actorId) || !validTime(at)) return "invalid_date";
  const canManage = document.ownerId === actorId || state.documentGrants.some((grant) => grant.documentId === documentId && grant.principalId === actorId && grant.permission === "manage" && (!grant.expiresAt || Date.parse(grant.expiresAt) > Date.parse(at)));
  if (!canManage) return "permission_denied";
  if (policy.legalHold) return "document_legal_hold";
  if (!document.issuedAt || !validDate(document.issuedAt) || Date.parse(at) < Date.parse(document.issuedAt + "T00:00:00.000Z") + policy.retentionDays * 86400000 || ["void", "archived"].includes(document.status)) return "retention_policy_invalid";
  const status = policy.action === "archive" ? "archived" as const : "void" as const;
  return audit({ ...state, documents: state.documents.map((row) => row.id === documentId ? { ...row, status } : row) }, { id: "AUD-" + documentId + "-RETENTION", actorId, action: "document_retention_" + policy.action, recordId: documentId, occurredAt: at, reason: "Retention period elapsed under " + policy.id });
}
export function createLearningAssessment(state: HrDevelopmentState, assessment: LearningAssessment): HrDevelopmentState | HrDevelopmentError {
  const session = state.sessions.find((row) => row.id === assessment.sessionId);
  if (!session || !session.enrolments.some((row) => row.employeeId === assessment.employeeId) || !unique(state, assessment.id) || !nonblank(assessment.title) || assessment.criteria.length === 0 || assessment.criteria.some((row) => !nonblank(row.id, row.label) || row.response.trim()) || new Set(assessment.criteria.map((row) => row.id)).size !== assessment.criteria.length || assessment.status !== "draft") return "assessment_invalid";
  return { ...state, assessments: [...state.assessments, structuredClone(assessment)] };
}
export function recordLearningAssessmentResponse(state: HrDevelopmentState, id: string, criterionId: string, response: string, actorId: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const assessment = state.assessments.find((row) => row.id === id);
  if (!assessment) return "not_found";
  if (assessment.status !== "draft" || !nonblank(actorId, response) || !validTime(at) || !assessment.criteria.some((row) => row.id === criterionId)) return "assessment_invalid";
  const next = { ...assessment, criteria: assessment.criteria.map((row) => row.id === criterionId ? { ...row, response: response.trim() } : row) };
  return audit({ ...state, assessments: state.assessments.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-RESPONSE-" + criterionId + "-" + state.audit.length, actorId, action: "learning_assessment_response_recorded", recordId: id, occurredAt: at });
}
export function submitLearningAssessment(state: HrDevelopmentState, id: string, actorId: string, at: string, passed: boolean): HrDevelopmentState | HrDevelopmentError {
  const assessment = state.assessments.find((row) => row.id === id);
  if (!assessment) return "not_found";
  if (assessment.status !== "draft" || !nonblank(actorId) || !validTime(at) || assessment.criteria.some((row) => !nonblank(row.response))) return "assessment_invalid";
  const next = { ...assessment, status: passed ? "passed" as const : "not_passed" as const, submittedBy: actorId, submittedAt: at };
  return audit({ ...state, assessments: state.assessments.map((row) => row.id === id ? next : row) }, { id: "AUD-" + id + "-SUBMIT", actorId, action: "learning_assessment_" + next.status, recordId: id, occurredAt: at });
}
export function changeLearningCertificateStatus(state: HrDevelopmentState, id: string, status: "revoked" | "expired", actorId: string, reason: string, at: string): HrDevelopmentState | HrDevelopmentError {
  const certificate = state.certificates.find((row) => row.id === id);
  if (!certificate) return "not_found";
  if (certificate.status !== "current" || !nonblank(actorId, reason) || !validTime(at) || (status === "expired" && (!certificate.expiresAt || certificate.expiresAt > at.slice(0, 10)))) return "certificate_expiry_invalid";
  return audit({ ...state, certificates: state.certificates.map((row) => row.id === id ? { ...row, status } : row) }, { id: "AUD-" + id + "-" + status, actorId, action: "learning_certificate_" + status, recordId: id, occurredAt: at, reason });
}
export function listCertificatesNeedingRenewal(state: HrDevelopmentState, fromDate: string, throughDate: string): LearningCertificate[] {
  if (!validDate(fromDate) || !validDate(throughDate) || throughDate < fromDate) return [];
  return state.certificates.filter((row) => row.status === "current" && row.expiresAt && row.expiresAt >= fromDate && row.expiresAt <= throughDate);
}

export interface PreboardingChecklistItem { id: string; label: string; required: boolean; status: "pending" | "completed"; completedBy?: string; completedAt?: string }
export interface PreboardingRecord { id: string; candidateId: string; offerId: string; startDate: string; status: "in_progress" | "ready_for_conversion" | "converted" | "cancelled"; checklist: PreboardingChecklistItem[]; convertedEmployeeId?: string }
export interface DocumentRetentionPolicy { id: string; category: string; retentionDays: number; action: "archive" | "dispose"; legalHold: boolean; active: boolean }
export interface DocumentAccessGrant { id: string; documentId: string; principalId: string; permission: "view" | "manage"; grantedBy: string; grantedAt: string; expiresAt?: string }
export interface DocumentAccessEvent { id: string; documentId: string; actorId: string; action: "view" | "manage" | "denied"; occurredAt: string; reason: string }
export interface LearningAssessment { id: string; sessionId: string; employeeId: string; title: string; criteria: Array<{ id: string; label: string; response: string; evidence?: string }>; submittedBy?: string; submittedAt?: string; status: "draft" | "submitted" | "passed" | "not_passed" }

/** Shared metadata visibility/mutation guard. Not a server authorization boundary. */
export function canAccessDevelopmentDocument(state:HrDevelopmentState,id:string,actorId:string,action:"view"|"manage",at:string):boolean{const doc=state.documents.find(row=>row.id===id);return Boolean(doc&&actorId.trim()&&validTime(at)&&(doc.ownerId===actorId||state.documentGrants.some(grant=>grant.documentId===id&&grant.principalId===actorId&&(grant.permission==="manage"||action==="view"&&grant.permission==="view")&&Date.parse(grant.grantedAt)<=Date.parse(at)&&(!grant.expiresAt||Date.parse(grant.expiresAt)>Date.parse(at)))));}
