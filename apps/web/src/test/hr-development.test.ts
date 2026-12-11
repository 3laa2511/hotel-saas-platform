import { describe, expect, it } from "vitest";
import {
  createPreboarding, completePreboardingItem, convertPreboardingToEmployee, createDocumentRetentionPolicy, grantDocumentAccess, accessDevelopmentDocument, applyDocumentRetention, createLearningAssessment, recordLearningAssessmentResponse, submitLearningAssessment, changeLearningCertificateStatus, listCertificatesNeedingRenewal,
  recordCandidateCommunication, completeCandidateFollowUp, registerCandidateDocument,
  expireEmploymentOffer, withdrawCandidateConsent, createCandidateReferenceCheck, recordCandidateReferenceOutcome, createHrDevelopmentFixture, createWorkforceRequisition, submitWorkforceRequisition, decideWorkforceRequisition, publishVacancy,
  addRecruitmentCandidate, moveCandidateStage, createEmploymentOffer, decideEmploymentOffer,
  createReviewTemplate, createPerformanceReview, advancePerformanceReview, acknowledgePerformanceReview,
  createTrainingProgramme, scheduleTrainingSession, enrolEmployee, recordTrainingOutcome,
  registerDevelopmentDocument, addDocumentVersion, changeDocumentStatus, listExpiringDocuments, submitEmploymentOffer, createImprovementPlan, updateImprovementPlan, submitReviewAppeal, decideReviewAppeal, createEmployeeDevelopmentPlan, issueLearningCertificate, scheduleRecruitmentInterview, submitInterviewFeedback, completeRecruitmentInterview,
} from "@/services/hr-development";

const at = "2026-12-06T10:00:00.000Z";
const req = { id:"REQ-1", role:"Receptionist", departmentId:"FRONT", propertyId:"P1", positions:1, reason:"Approved staffing need", employmentType:"full_time", desiredStartDate:"2027-01-01", status:"draft" as const, requestedBy:"MGR-1" };
function hiringState() {
  let s=createHrDevelopmentFixture();
  const created=createWorkforceRequisition(s,req,"MGR-1",at); if(typeof created==="string") throw new Error(created); s=created;
  const submitted=submitWorkforceRequisition(s,"REQ-1","MGR-1",at); if(typeof submitted==="string") throw new Error(submitted); s=submitted;
  const approved=decideWorkforceRequisition(s,"REQ-1",true,"HR-1","Headcount checked",at); if(typeof approved==="string") throw new Error(approved);
  const posted=publishVacancy(approved,{id:"VAC-1",requisitionId:"REQ-1",title:"Receptionist",visibility:"external",status:"open",headcount:1},"HR-1",at); if(typeof posted==="string") throw new Error(posted);
  const candidate=addRecruitmentCandidate(posted,{id:"CAN-1",name:"Candidate",email:"candidate@example.test",consentRecordedAt:at,vacancyId:"VAC-1",stage:"received",notes:"Application",history:[{stage:"received",actorId:"HR-1",at}]},"HR-1",at); if(typeof candidate==="string") throw new Error(candidate);
  return candidate;
}
describe("candidate document controls",()=>{
  it("registers restricted candidate-scoped metadata only while consent remains active",()=>{
    const s=hiringState();
    const document={id:"DOC-CAN-1",title:"Identity document",category:"identity",scope:"candidate" as const,scopeRef:"CAN-1",classification:"restricted" as const,ownerId:"HR-1",issuedAt:"2026-12-01",expiresAt:"2027-12-01",status:"current" as const,versions:[{version:1,fileName:"metadata-only.pdf",integrityHash:"preview-only-no-file-bytes",uploadedBy:"HR-1",uploadedAt:at,changeDescription:"Metadata only; no file uploaded"}]};
    const registered=registerCandidateDocument(s,"CAN-1",document,"HR-1",at); if(typeof registered==="string") throw new Error(registered);
    expect(registered.documents[0]).toMatchObject({scope:"candidate",scopeRef:"CAN-1",classification:"restricted",status:"current"});
    expect(registerCandidateDocument(s,"CAN-1",{...document,id:"DOC-CAN-2",scope:"company"},"HR-1",at)).toBe("document_version_invalid");
    expect(registerCandidateDocument(s,"CAN-1",{...document,id:"DOC-CAN-3",expiresAt:"2026-11-30"},"HR-1",at)).toBe("document_expiry_invalid");
    const withdrawn=withdrawCandidateConsent(s,"CAN-1","HR-1","2026-12-06T11:00:00.000Z"); if(typeof withdrawn==="string") throw new Error(withdrawn);
    expect(registerCandidateDocument(withdrawn,"CAN-1",{...document,id:"DOC-CAN-4"},"HR-1",at)).toBe("consent_required");
  });
});

describe("candidate communication history",()=>{
  it("records inbound and outbound contact with follow-up, audit evidence and consent guards",()=>{
    let s=hiringState();
    const item={id:"COM-1",candidateId:"CAN-1",channel:"email" as const,direction:"outbound" as const,subject:"Interview invitation",summary:"Invitation details shared by HR through the preview log",recordedBy:"HR-1",recordedAt:at,followUpAt:"2026-12-07T10:00:00.000Z"};
    const recorded=recordCandidateCommunication(s,item); if(typeof recorded==="string") throw new Error(recorded); s=recorded;
    expect(s.communications).toHaveLength(1);
    expect(s.communications[0]).toMatchObject({candidateId:"CAN-1",channel:"email",direction:"outbound",followUpAt:item.followUpAt});
    expect(s.audit.at(-1)).toMatchObject({action:"candidate_communication_recorded",recordId:"COM-1"});
    expect(recordCandidateCommunication(s,item)).toBe("duplicate_id");
    expect(recordCandidateCommunication(s,{...item,id:"COM-2",followUpAt:"2026-12-06T09:00:00.000Z"})).toBe("invalid_date");
    const withdrawn=withdrawCandidateConsent(s,"CAN-1","HR-1","2026-12-06T11:00:00.000Z"); if(typeof withdrawn==="string") throw new Error(withdrawn);
    expect(recordCandidateCommunication(withdrawn,{...item,id:"COM-3",recordedAt:"2026-12-06T12:00:00.000Z"})).toBe("consent_required");
    expect(recordCandidateCommunication(s,{...item,id:"COM-4",recordedAt:"2026-12-05T10:00:00.000Z"})).toBe("invalid_date");
    expect(recordCandidateCommunication(s,{...item,id:"COM-5",channel:"fax" as never})).toBe("invalid_transition");
    expect(recordCandidateCommunication(s,{...item,id:"COM-6",followUpStatus:"completed",followUpCompletedBy:"HR-2",followUpCompletedAt:"2026-12-07T11:00:00.000Z",followUpOutcome:"spoofed"})).toBe("invalid_transition");
    const completed=completeCandidateFollowUp(s,"COM-1","HR-2","Candidate confirmed attendance","2026-12-07T11:00:00.000Z"); if(typeof completed==="string") throw new Error(completed);
    expect(completed.communications[0]).toMatchObject({followUpStatus:"completed",followUpCompletedBy:"HR-2",followUpOutcome:"Candidate confirmed attendance"});
    expect(completed.audit.at(-1)).toMatchObject({action:"candidate_follow_up_completed",recordId:"COM-1"});
    expect(completeCandidateFollowUp(completed,"COM-1","HR-2","Duplicate completion","2026-12-07T12:00:00.000Z")).toBe("invalid_transition");
    expect(completeCandidateFollowUp(s,"COM-1","HR-2","","2026-12-07T11:00:00.000Z")).toBe("invalid_transition");
    expect(completeCandidateFollowUp(s,"COM-1","HR-2","Too early","2026-12-06T09:00:00.000Z")).toBe("invalid_transition");
    const noFollowUp=recordCandidateCommunication(s,{id:"COM-NO-FOLLOWUP",candidateId:item.candidateId,channel:item.channel,direction:item.direction,subject:"No follow-up",summary:"Contact without a scheduled follow-up",recordedBy:item.recordedBy,recordedAt:item.recordedAt}); if(typeof noFollowUp==="string") throw new Error(noFollowUp);
    expect(completeCandidateFollowUp(noFollowUp,"COM-NO-FOLLOWUP","HR-2","No follow-up exists","2026-12-07T11:00:00.000Z")).toBe("invalid_transition");
  });
});

describe("candidate consent withdrawal",()=>{
  it("stops further recruitment processing after consent is withdrawn",()=>{
    let s=hiringState();
    const withdrawn=withdrawCandidateConsent(s,"CAN-1","HR-1","2026-12-06T11:00:00.000Z"); if(typeof withdrawn==="string") throw new Error(withdrawn); s=withdrawn;
    expect(s.candidates[0]).toMatchObject({stage:"withdrawn",consentWithdrawnAt:"2026-12-06T11:00:00.000Z"});
    expect(moveCandidateStage(s,"CAN-1","screening","HR-1","continue", "2026-12-06T12:00:00.000Z")).toBe("consent_required");
    expect(withdrawCandidateConsent(s,"CAN-1","HR-1","2026-12-06T12:00:00.000Z")).toBe("invalid_transition");
    expect(createCandidateReferenceCheck(s,{id:"REF-WITHDRAWN",candidateId:"CAN-1",referenceName:"Reference",relationship:"Manager",contact:"ref@example.test",requestedAt:"2026-12-06T12:00:00.000Z",status:"requested"},"HR-1","2026-12-06T12:00:00.000Z")).toBe("consent_required");
  });
});


describe("candidate reference checks",()=>{
  it("requires the reference-check stage, consent, and a recorded outcome",()=>{
    let s=hiringState();
    for(const stage of ["screening","shortlisted","interview","reference_checks"] as const){const next=moveCandidateStage(s,"CAN-1",stage,"HR-1","progressed to references",at); if(typeof next==="string") throw new Error(next); s=next;}
    const created=createCandidateReferenceCheck(s,{id:"REF-1",candidateId:"CAN-1",referenceName:"Previous manager",relationship:"Line manager",contact:"ref@example.test",requestedAt:at,status:"requested"},"HR-1",at); if(typeof created==="string") throw new Error(created); s=created;
    expect(recordCandidateReferenceOutcome(s,"REF-1","verified","CAN-1","same person",at)).toBe("invalid_transition");
    expect(recordCandidateReferenceOutcome(s,"REF-1","verified","HR-2","Employment dates confirmed", "2026-12-05T10:00:00.000Z")).toBe("invalid_transition");
    const outcome=recordCandidateReferenceOutcome(s,"REF-1","verified","HR-2","Employment dates confirmed","2026-12-06T11:00:00.000Z"); if(typeof outcome==="string") throw new Error(outcome);
    expect(outcome.referenceChecks[0]).toMatchObject({status:"verified",completedBy:"HR-2",outcomeNote:"Employment dates confirmed"});
    expect(recordCandidateReferenceOutcome(outcome,"REF-1","declined","HR-2","duplicate", "2026-12-06T12:00:00.000Z")).toBe("invalid_transition");
  });
});


describe("employment offer expiry",()=>{
  it("blocks acceptance after expiry and records explicit expiry transition",()=>{
    let s=hiringState();
    for(const stage of ["screening","shortlisted","interview","offer"] as const){const next=moveCandidateStage(s,"CAN-1",stage,"HR-1","screen complete",at); if(typeof next==="string") throw new Error(next); s=next;}
    const draft=createEmploymentOffer(s,{id:"OFF-EXP",candidateId:"CAN-1",role:"Receptionist",employmentType:"full_time",startDate:"2027-01-01",expiresAt:"2026-12-07",status:"draft"},"HR-1",at); if(typeof draft==="string") throw new Error(draft);
    const pending=submitEmploymentOffer(draft,"OFF-EXP","HR-1",at); if(typeof pending==="string") throw new Error(pending);
    const approved=decideEmploymentOffer(pending,"OFF-EXP","approve","HR-2",at); if(typeof approved==="string") throw new Error(approved);
    expect(decideEmploymentOffer(approved,"OFF-EXP","accept","CANDIDATE-SESSION","2026-12-08T00:00:00.000Z")).toBe("offer_expired");
    const expired=expireEmploymentOffer(approved,"OFF-EXP","HR-1","2026-12-08T00:00:00.000Z"); if(typeof expired==="string") throw new Error(expired);
    expect(expired.offers[0]?.status).toBe("expired");
    expect(expireEmploymentOffer(expired,"OFF-EXP","HR-1","2026-12-09T00:00:00.000Z")).toBe("invalid_transition");
  });
});


describe("recruitment governance",()=>{
  it("requires independent requisition approval and accepted offer before hire",()=>{
    let s=createHrDevelopmentFixture(); const made=createWorkforceRequisition(s,req,"MGR-1",at); if(typeof made==="string") throw new Error(made); const submitted=submitWorkforceRequisition(made,"REQ-1","MGR-1",at); if(typeof submitted==="string") throw new Error(submitted); s=submitted;
    expect(decideWorkforceRequisition(s,"REQ-1",true,"MGR-1","same person",at)).toBe("independent_approval_required");
    let state=hiringState(); for(const stage of ["screening","shortlisted","interview","offer"] as const){const next=moveCandidateStage(state,"CAN-1",stage,"HR-1","screen complete",at); if(typeof next==="string") throw new Error(next); state=next;}
    expect(moveCandidateStage(state,"CAN-1","hired","HR-1","hire",at)).toBe("offer_not_accepted");
    const draft=createEmploymentOffer(state,{id:"OFF-1",candidateId:"CAN-1",role:"Receptionist",employmentType:"full_time",startDate:"2027-01-01",status:"draft"},"HR-1",at); if(typeof draft==="string") throw new Error(draft);
    const pending=submitEmploymentOffer(draft,"OFF-1","HR-1",at); if(typeof pending==="string") throw new Error(pending);
    const approved=decideEmploymentOffer(pending,"OFF-1","approve","HR-2",at); if(typeof approved==="string") throw new Error(approved);
    const accepted=decideEmploymentOffer(approved,"OFF-1","accept","candidate-session",at); if(typeof accepted==="string") throw new Error(accepted);
    expect(moveCandidateStage(accepted,"CAN-1","hired","HR-1","accepted offer",at)).toBe("preboarding_invalid");
  });
});
describe("recruitment stage governance",()=>{
  it("requires interview and reference work to be completed before an offer, and prevents bypassing consent withdrawal or preboarding",()=>{
    let s=hiringState();
    for(const stage of ["screening","shortlisted","interview"] as const){const next=moveCandidateStage(s,"CAN-1",stage,"HR-1","progressed",at); if(typeof next==="string") throw new Error(next); s=next;}
    expect(moveCandidateStage(s,"CAN-1","withdrawn","HR-1","withdraw",at)).toBe("invalid_transition");
    const scheduled=scheduleRecruitmentInterview(s,{id:"INT-GOV",candidateId:"CAN-1",scheduledAt:"2026-12-07T10:00:00.000Z",durationMinutes:45,panelMemberIds:["PANEL-1"],status:"scheduled",feedback:[]},"HR-1",at); if(typeof scheduled==="string") throw new Error(scheduled); s=scheduled;
    expect(moveCandidateStage(s,"CAN-1","offer","HR-1","skip interview",at)).toBe("invalid_transition");
    const feedback=submitInterviewFeedback(s,"INT-GOV","PANEL-1",{interviewerId:"PANEL-1",submittedAt:"2026-12-06T11:00:00.000Z",strengths:"Strong guest service",concerns:"None recorded",recommendation:"proceed"},"2026-12-06T11:00:00.000Z"); if(typeof feedback==="string") throw new Error(feedback); s=feedback;
    const completed=completeRecruitmentInterview(s,"INT-GOV","PANEL-1","2026-12-06T11:01:00.000Z"); if(typeof completed==="string") throw new Error(completed); s=completed;
    const references=moveCandidateStage(s,"CAN-1","reference_checks","HR-1","Interview completed", "2026-12-06T11:02:00.000Z"); if(typeof references==="string") throw new Error(references); s=references;
    const check=createCandidateReferenceCheck(s,{id:"REF-GOV",candidateId:"CAN-1",referenceName:"Previous manager",relationship:"Manager",contact:"manager@example.test",requestedAt:"2026-12-06T11:03:00.000Z",status:"requested"},"HR-1","2026-12-06T11:03:00.000Z"); if(typeof check==="string") throw new Error(check); s=check;
    expect(moveCandidateStage(s,"CAN-1","offer","HR-1","skip reference outcome","2026-12-06T11:04:00.000Z")).toBe("invalid_transition");
    const verified=recordCandidateReferenceOutcome(s,"REF-GOV","verified","HR-2","Employment confirmed","2026-12-06T11:05:00.000Z"); if(typeof verified==="string") throw new Error(verified); s=verified;
    expect(moveCandidateStage(s,"CAN-1","offer","HR-1","Interview and references complete","2026-12-06T11:06:00.000Z")).not.toBe("invalid_transition");
  });
});
describe("performance review lifecycle",()=>{
  it("uses versioned configurable qualitative criteria and preserves employee disagreement",()=>{
    let s=createHrDevelopmentFixture(); const templ=createReviewTemplate(s,{id:"TPL-1",name:"Front desk",version:1,roleFamily:"front_desk",active:true,criteria:[{id:"C1",label:"Guest care",kind:"qualitative",description:"Evidence-based service quality"}]}); if(typeof templ==="string") throw new Error(templ); s=templ;
    const review=createPerformanceReview(s,{id:"REV-1",employeeId:"EMP-1",templateId:"TPL-1",templateVersion:1,periodStart:"2026-10-01",periodEnd:"2026-12-31",status:"planned",history:[]},"HR-1",at); if(typeof review==="string") throw new Error(review); s=review;
    for(const status of ["self_assessment","manager_assessment","discussion","pending_approval","published"] as const){const next=advancePerformanceReview(s,"REV-1",status,"HR-1",at,status==="manager_assessment"?{selfAssessment:"Employee view"}:status==="pending_approval"?{managerAssessment:"Evidence and feedback"}:status==="published"?{finalSummary:"Final summary"}:{}); if(typeof next==="string") throw new Error(next); s=next;}
    const ack=acknowledgePerformanceReview(s,"REV-1","EMP-1","I disagree with one point",at); if(typeof ack==="string") throw new Error(ack);
    expect(ack.reviews.at(0)).toMatchObject({status:"published",employeeResponse:"I disagree with one point",acknowledgedAt:at});
    expect(advancePerformanceReview(ack,"REV-1","closed","HR-1",at)).not.toBe("review_not_editable");
  });
});
describe("learning and training",()=>{
  it("tracks enrolment, attendance and evidence-based completion",()=>{
    let s=createHrDevelopmentFixture(); const p=createTrainingProgramme(s,{id:"TR-1",title:"Fire safety",format:"in_person",mandatory:true,completionRule:"practical_signoff",active:true}); if(typeof p==="string") throw new Error(p); s=p;
    const session=scheduleTrainingSession(s,{id:"SES-1",programmeId:"TR-1",startsAt:at,endsAt:"2026-12-06T11:00:00.000Z",capacity:1,trainer:"Trainer",enrolments:[]},"HR-1",at); if(typeof session==="string") throw new Error(session); s=session;
    const enrolled=enrolEmployee(s,"SES-1","EMP-1","HR-1",at); if(typeof enrolled==="string") throw new Error(enrolled); s=enrolled;
    expect(recordTrainingOutcome(s,"SES-1","EMP-1","completed","EMP-1",at,"Practical task")).toBe("completion_evidence_required");
    const attended=recordTrainingOutcome(s,"SES-1","EMP-1","attended","TRAINER-1",at); if(typeof attended==="string") throw new Error(attended); s=attended;
    const completed=recordTrainingOutcome(s,"SES-1","EMP-1","completed","TRAINER-1",at,"Practical sign-off"); if(typeof completed==="string") throw new Error(completed);
    expect(completed.sessions[0]?.enrolments[0]).toMatchObject({status:"completed",signedOffBy:"TRAINER-1"});
  });
});
describe("document metadata and version history",()=>{
  it("adds immutable versions, reports expiry and requires a reason to archive",()=>{
    let s=createHrDevelopmentFixture(); const doc=registerDevelopmentDocument(s,{id:"DOC-1",title:"Safety licence",category:"licence",scope:"property",scopeRef:"P1",classification:"restricted",ownerId:"HR-1",issuedAt:"2026-01-01",expiresAt:"2027-01-01",status:"current",versions:[{version:1,fileName:"licence.pdf",integrityHash:"sha256:abc",uploadedBy:"HR-1",uploadedAt:at,changeDescription:"Initial upload"}]},"HR-1",at); if(typeof doc==="string") throw new Error(doc); s=doc;
    expect(listExpiringDocuments(s,"2026-12-01","2027-01-31")).toHaveLength(1);
    expect(addDocumentVersion(s,"DOC-1",{version:3,fileName:"new.pdf",integrityHash:"sha256:def",uploadedBy:"HR-1",uploadedAt:at,changeDescription:"Update"},"HR-1",at)).toBe("document_version_invalid");
    const version=addDocumentVersion(s,"DOC-1",{version:2,fileName:"new.pdf",integrityHash:"sha256:def",uploadedBy:"HR-1",uploadedAt:at,changeDescription:"Renewed licence"},"HR-1",at); if(typeof version==="string") throw new Error(version); s=version;
    expect(s.documents[0]?.versions).toHaveLength(2);
    expect(changeDocumentStatus(s,"DOC-1","archived","HR-1","",at)).toBe("document_reason_required");
    const archived=changeDocumentStatus(s,"DOC-1","archived","HR-1","Superseded by new policy",at); if(typeof archived==="string") throw new Error(archived);
    expect(archived.documents[0]?.status).toBe("archived");
  });
});

describe("performance improvement and appeals",()=>{
  it("requires a published review, tracks improvement milestones and separates appeal decisions",()=>{
    let s=createHrDevelopmentFixture();
    const templ=createReviewTemplate(s,{id:"TPL-P",name:"Review",version:1,roleFamily:"all",active:true,criteria:[{id:"C1",label:"Service",kind:"qualitative",description:"Service evidence"}]}); if(typeof templ==="string") throw new Error(templ); s=templ;
    const created=createPerformanceReview(s,{id:"REV-P",employeeId:"EMP-P",templateId:"TPL-P",templateVersion:1,periodStart:"2026-10-01",periodEnd:"2026-12-01",status:"planned",history:[]},"HR-1",at); if(typeof created==="string") throw new Error(created); s=created;
    expect(createImprovementPlan(s,{id:"PIP-1",reviewId:"REV-P",employeeId:"EMP-P",objective:"Improve guest response time",ownerId:"MGR-1",dueDate:"2027-01-31",status:"open",progressNotes:[]},"HR-1",at)).toBe("review_not_published");
    for(const status of ["self_assessment","manager_assessment","discussion","pending_approval","published"] as const){const next=advancePerformanceReview(s,"REV-P",status,"HR-1",at,status==="manager_assessment"?{selfAssessment:"Self evidence"}:status==="pending_approval"?{managerAssessment:"Manager evidence"}:status==="published"?{finalSummary:"Review summary"}:{}); if(typeof next==="string") throw new Error(next); s=next;}
    const pip=createImprovementPlan(s,{id:"PIP-1",reviewId:"REV-P",employeeId:"EMP-P",objective:"Improve guest response time",ownerId:"MGR-1",dueDate:"2027-01-31",status:"open",progressNotes:[]},"HR-1",at); if(typeof pip==="string") throw new Error(pip); s=pip;
    const progress=updateImprovementPlan(s,"PIP-1","in_progress","MGR-1","Coaching started",at,"evidence:coaching-note"); if(typeof progress==="string") throw new Error(progress); s=progress;
    expect(s.improvementPlans[0]?.progressNotes).toHaveLength(1);
    const appeal=submitReviewAppeal(s,{id:"APL-1",reviewId:"REV-P",employeeId:"EMP-P",reason:"Please reconsider one evidence item",submittedAt:at,status:"submitted"}); if(typeof appeal==="string") throw new Error(appeal); s=appeal;
    expect(decideReviewAppeal(s,"APL-1","upheld","EMP-P","self approval",at)).toBe("independent_approval_required");
    const decided=decideReviewAppeal(s,"APL-1","partially_upheld","HR-2","Additional evidence accepted",at); if(typeof decided==="string") throw new Error(decided);
    expect(decided.appeals[0]).toMatchObject({status:"partially_upheld",decidedBy:"HR-2"});
  });
});
describe("employee development plans and certificates",()=>{
  it("issues a certificate only after course completion and keeps employee plans actionable",()=>{
    let s=createHrDevelopmentFixture();
    const programme=createTrainingProgramme(s,{id:"TR-C",title:"Safety",format:"in_person",mandatory:true,completionRule:"attendance",active:true}); if(typeof programme==="string") throw new Error(programme); s=programme;
    const session=scheduleTrainingSession(s,{id:"SES-C",programmeId:"TR-C",startsAt:at,endsAt:"2026-12-06T11:00:00.000Z",trainer:"TRAINER-1",enrolments:[]},"HR-1",at); if(typeof session==="string") throw new Error(session); s=session;
    const enrolled=enrolEmployee(s,"SES-C","EMP-C","HR-1",at); if(typeof enrolled==="string") throw new Error(enrolled); s=enrolled;
    expect(issueLearningCertificate(s,{id:"CERT-1",sessionId:"SES-C",employeeId:"EMP-C",title:"Safety attendance",issuer:"Hotel Academy",issuedAt:"2026-12-06",status:"current"},"HR-1",at)).toBe("certificate_not_eligible");
    const attended=recordTrainingOutcome(s,"SES-C","EMP-C","attended","TRAINER-1",at); if(typeof attended==="string") throw new Error(attended); s=attended;
    const completed=recordTrainingOutcome(s,"SES-C","EMP-C","completed","TRAINER-1",at); if(typeof completed==="string") throw new Error(completed); s=completed;
    const cert=issueLearningCertificate(s,{id:"CERT-1",sessionId:"SES-C",employeeId:"EMP-C",title:"Safety attendance",issuer:"Hotel Academy",issuedAt:"2026-12-06",status:"current"},"HR-1",at); if(typeof cert==="string") throw new Error(cert); s=cert;
    expect(s.certificates[0]?.employeeId).toBe("EMP-C");
    const plan=createEmployeeDevelopmentPlan(s,{id:"DEV-1",employeeId:"EMP-C",title:"Front desk development",ownerId:"MGR-1",targetDate:"2027-02-01",status:"draft",actions:[{id:"ACT-1",description:"Shadow senior receptionist",dueDate:"2027-01-10",status:"open"}]},"HR-1",at);
    expect(typeof plan).not.toBe("string");
  });
});

describe("recruitment interview panels",()=>{
  it("requires panel feedback from every assigned interviewer and does not auto-select a candidate",()=>{
    let s=hiringState();
    for(const stage of ["screening","shortlisted","interview"] as const){const next=moveCandidateStage(s,"CAN-1",stage,"HR-1","Candidate progressed",at); if(typeof next==="string") throw new Error(next); s=next;}
    const scheduled=scheduleRecruitmentInterview(s,{id:"INT-1",candidateId:"CAN-1",scheduledAt:"2026-12-07T10:00:00.000Z",durationMinutes:45,panelMemberIds:["HR-1","MGR-1"],status:"scheduled",feedback:[]},"HR-1",at); if(typeof scheduled==="string") throw new Error(scheduled); s=scheduled;
    expect(completeRecruitmentInterview(s,"INT-1","HR-1",at)).toBe("invalid_transition");
    const first=submitInterviewFeedback(s,"INT-1","HR-1",{interviewerId:"HR-1",submittedAt:at,strengths:"Strong guest communication",concerns:"Limited night shift experience",recommendation:"proceed"},at); if(typeof first==="string") throw new Error(first); s=first;
    expect(submitInterviewFeedback(s,"INT-1","HR-1",{interviewerId:"HR-1",submittedAt:at,strengths:"duplicate",concerns:"duplicate",recommendation:"hold"},at)).toBe("invalid_transition");
    const second=submitInterviewFeedback(s,"INT-1","MGR-1",{interviewerId:"MGR-1",submittedAt:at,strengths:"Good problem solving",concerns:"Needs system training",recommendation:"hold"},at); if(typeof second==="string") throw new Error(second); s=second;
    const completed=completeRecruitmentInterview(s,"INT-1","HR-1",at); if(typeof completed==="string") throw new Error(completed);
    expect(completed.interviews[0]?.status).toBe("completed");
    expect(completed.candidates[0]?.stage).toBe("interview");
  });
});

describe("preboarding and employee conversion",()=>{
  it("requires an accepted offer and all required checklist items before conversion",()=>{
    let s=hiringState();
    for(const stage of ["screening","shortlisted","interview","offer"] as const){const next=moveCandidateStage(s,"CAN-1",stage,"HR-1","progress",at); if(typeof next==="string") throw new Error(next); s=next;}
    const draft=createEmploymentOffer(s,{id:"OFF-PB",candidateId:"CAN-1",role:"Receptionist",employmentType:"full_time",startDate:"2027-01-01",status:"draft"},"HR-1",at); if(typeof draft==="string") throw new Error(draft);
    const pending=submitEmploymentOffer(draft,"OFF-PB","HR-1",at); if(typeof pending==="string") throw new Error(pending);
    const approved=decideEmploymentOffer(pending,"OFF-PB","approve","HR-2",at); if(typeof approved==="string") throw new Error(approved);
    const accepted=decideEmploymentOffer(approved,"OFF-PB","accept","candidate-session",at); if(typeof accepted==="string") throw new Error(accepted); s=accepted;

    expect(createPreboarding({...s,candidates:s.candidates.map((candidate)=>candidate.id==="CAN-1"?{...candidate,consentWithdrawnAt:at}:candidate)},{id:"PB-WITHDRAWN",candidateId:"CAN-1",offerId:"OFF-PB",startDate:"2027-01-01",status:"in_progress",checklist:[{id:"ID",label:"Identity verification",required:true,status:"pending"}]},"HR-1",at)).toBe("consent_required");
    expect(createPreboarding(s,{id:"PB-WRONG-DATE",candidateId:"CAN-1",offerId:"OFF-PB",startDate:"2027-02-01",status:"in_progress",checklist:[{id:"ID",label:"Identity verification",required:true,status:"pending"}]},"HR-1",at)).toBe("preboarding_invalid");
    const created=createPreboarding(s,{id:"PB-1",candidateId:"CAN-1",offerId:"OFF-PB",startDate:"2027-01-01",status:"in_progress",checklist:[{id:"ID",label:"Identity verification",required:true,status:"pending"},{id:"KIT",label:"Welcome pack",required:false,status:"pending"}]},"HR-1",at); if(typeof created==="string") throw new Error(created); s=created;
    const optional=completePreboardingItem(s,"PB-1","KIT","HR-1",at); if(typeof optional==="string") throw new Error(optional); s=optional;
    expect(s.preboarding[0]?.status).toBe("in_progress");
    const required=completePreboardingItem(s,"PB-1","ID","HR-1",at); if(typeof required==="string") throw new Error(required); s=required;
    expect(s.preboarding[0]?.status).toBe("ready_for_conversion");
    expect(convertPreboardingToEmployee(s,"PB-1","EMP-NEW","HR-1",at,["EMP-NEW"])).toBe("preboarding_invalid");
    const converted=convertPreboardingToEmployee(s,"PB-1","EMP-NEW","HR-1",at,["EMP-OTHER"]); if(typeof converted==="string") throw new Error(converted);
    expect(converted.preboarding[0]).toMatchObject({status:"converted",convertedEmployeeId:"EMP-NEW"});
    expect(converted.candidates[0]?.stage).toBe("hired");
    expect(convertPreboardingToEmployee(converted,"PB-1","EMP-AGAIN","HR-1",at,[])).toBe("preboarding_invalid");
    expect(convertPreboardingToEmployee({...s,candidates:s.candidates.map((candidate)=>candidate.id==="CAN-1"?{...candidate,consentWithdrawnAt:at}:candidate)},"PB-1","EMP-WITHDRAWN","HR-1",at,[])).toBe("preboarding_invalid");
    expect(convertPreboardingToEmployee({...s,offers:s.offers.map((offer)=>offer.id==="OFF-PB"?{...offer,status:"withdrawn" as const}:offer)},"PB-1","EMP-WITHDRAWN-OFFER","HR-1",at,[])).toBe("preboarding_invalid");
    expect(convertPreboardingToEmployee({...s,preboarding:s.preboarding.map((record)=>record.id==="PB-1"?{...record,checklist:record.checklist.map((item)=>item.id==="ID"?{id:item.id,label:item.label,required:item.required,status:"pending" as const}:item)}:record)},"PB-1","EMP-INCOMPLETE","HR-1",at,[])).toBe("preboarding_invalid");
    expect(convertPreboardingToEmployee({...s,preboarding:s.preboarding.map((record)=>record.id==="PB-1"?{...record,startDate:"2027-02-01"}:record)},"PB-1","EMP-START-DATE","HR-1",at,[])).toBe("preboarding_invalid");
  });
});
describe("document access and retention controls",()=>{
  it("records allowed and denied access, enforces legal hold and retention age",()=>{
    let s=createHrDevelopmentFixture();
    const doc=registerDevelopmentDocument(s,{id:"DOC-R",title:"Employee file",category:"personnel",scope:"employee",scopeRef:"EMP-1",classification:"restricted",ownerId:"OWNER",issuedAt:"2025-01-01",status:"current",versions:[{version:1,fileName:"metadata.pdf",integrityHash:"preview-only",uploadedBy:"OWNER",uploadedAt:at,changeDescription:"metadata"}]},"OWNER",at); if(typeof doc==="string") throw new Error(doc); s=doc;
    const denied=accessDevelopmentDocument(s,"DOC-R","STRANGER","view",at); if(typeof denied!=="string") s=denied;
    expect(s.documentAccess.at(-1)?.action).toBe("denied");
    const grant=grantDocumentAccess(s,{id:"GR-1",documentId:"DOC-R",principalId:"HR-2",permission:"view",grantedBy:"OWNER",grantedAt:at},"OWNER",at); if(typeof grant==="string") throw new Error(grant); s=grant;
    const allowed=accessDevelopmentDocument(s,"DOC-R","HR-2","view",at); if(typeof allowed==="string") throw new Error(allowed); s=allowed;
    expect(s.documentAccess.at(-1)?.action).toBe("view");
    const hold=createDocumentRetentionPolicy(s,{id:"POL-HOLD",category:"personnel",retentionDays:30,action:"archive",legalHold:true,active:true},"OWNER",at); if(typeof hold==="string") throw new Error(hold); s=hold;
    expect(applyDocumentRetention(s,"DOC-R","POL-HOLD","OWNER","2027-01-01T00:00:00.000Z")).toBe("document_legal_hold");
    const policy=createDocumentRetentionPolicy(s,{id:"POL-1",category:"personnel",retentionDays:30,action:"archive",legalHold:false,active:true},"OWNER",at); if(typeof policy==="string") throw new Error(policy); s=policy;
    expect(applyDocumentRetention(s,"DOC-R","POL-1","OWNER","2025-01-10T00:00:00.000Z")).toBe("retention_policy_invalid");
    const archived=applyDocumentRetention(s,"DOC-R","POL-1","OWNER","2025-02-01T00:00:00.000Z"); if(typeof archived==="string") throw new Error(archived);
    expect(archived.documents[0]?.status).toBe("archived");
  });
});
describe("learning assessments and certificate renewal",()=>{
  it("requires responses, stores outcome and exposes renewal queue and revocation",()=>{
    let s=createHrDevelopmentFixture();
    const p=createTrainingProgramme(s,{id:"TR-A",title:"Emergency response",format:"online",mandatory:true,completionRule:"assessment",active:true}); if(typeof p==="string") throw new Error(p); s=p;
    const session=scheduleTrainingSession(s,{id:"SES-A",programmeId:"TR-A",startsAt:at,endsAt:"2026-12-06T11:00:00.000Z",trainer:"Trainer",enrolments:[{employeeId:"EMP-A",status:"enrolled"}]},"HR-1",at); if(typeof session==="string") throw new Error(session); s=session;
    const assessment=createLearningAssessment(s,{id:"ASM-1",sessionId:"SES-A",employeeId:"EMP-A",title:"Emergency response check",criteria:[{id:"Q1",label:"Describe evacuation route",response:""}],status:"draft"}); if(typeof assessment==="string") throw new Error(assessment); s=assessment;
    expect(submitLearningAssessment(s,"ASM-1","TRAINER",at,true)).toBe("assessment_invalid");
    s={...s,assessments:s.assessments.map(a=>({...a,criteria:a.criteria.map(c=>({...c,response:"Use marked exit"}))}))};
    const submitted=submitLearningAssessment(s,"ASM-1","TRAINER",at,true); if(typeof submitted==="string") throw new Error(submitted); s=submitted;
    const completed={...s,certificates:[{id:"CERT-A",sessionId:"SES-A",employeeId:"EMP-A",title:"Emergency response",issuer:"Academy",issuedAt:"2026-01-01",expiresAt:"2026-12-20",status:"current" as const}]};
    expect(listCertificatesNeedingRenewal(completed,"2026-12-10","2026-12-31")).toHaveLength(1);
    const revoked=changeLearningCertificateStatus(completed,"CERT-A","revoked","HR-1","Replaced by new certificate",at); if(typeof revoked==="string") throw new Error(revoked);
    expect(revoked.certificates[0]?.status).toBe("revoked");
  });
});

describe("learning assessment response capture",()=>{
  it("creates an unanswered draft, records an answer with audit evidence, then submits the outcome",()=>{
    let s=createHrDevelopmentFixture();
    const p=createTrainingProgramme(s,{id:"TR-RESP",title:"Safety",format:"online",mandatory:true,completionRule:"assessment",active:true}); if(typeof p==="string") throw new Error(p); s=p;
    const session=scheduleTrainingSession(s,{id:"SES-RESP",programmeId:"TR-RESP",startsAt:at,endsAt:"2026-12-06T11:00:00.000Z",trainer:"Trainer",enrolments:[{employeeId:"EMP-RESP",status:"enrolled"}]},"HR-1",at); if(typeof session==="string") throw new Error(session); s=session;
    const created=createLearningAssessment(s,{id:"ASM-RESP",sessionId:"SES-RESP",employeeId:"EMP-RESP",title:"Safety check",criteria:[{id:"Q1",label:"Evacuation route",response:""}],status:"draft"}); if(typeof created==="string") throw new Error(created); s=created;
    expect(submitLearningAssessment(s,"ASM-RESP","TRAINER",at,true)).toBe("assessment_invalid");
    const answered=recordLearningAssessmentResponse(s,"ASM-RESP","Q1","Use the marked emergency exit","EMP-RESP",at); if(typeof answered==="string") throw new Error(answered); s=answered;
    expect(s.audit.at(-1)?.action).toBe("learning_assessment_response_recorded");
    const submitted=submitLearningAssessment(s,"ASM-RESP","TRAINER",at,true); if(typeof submitted==="string") throw new Error(submitted);
    expect(submitted.assessments[0]?.status).toBe("passed");
    expect(recordLearningAssessmentResponse(submitted,"ASM-RESP","Q1","Late edit","EMP-RESP",at)).toBe("assessment_invalid");
  });
});

describe("document authorization delegation",()=>{
  it("requires document owners or active managers to grant access and apply retention",()=>{
    let s=createHrDevelopmentFixture();
    const doc=registerDevelopmentDocument(s,{id:"DOC-OWNER",title:"Payroll record",category:"payroll",scope:"employee",scopeRef:"EMP-1",classification:"restricted",ownerId:"OWNER",issuedAt:"2025-01-01",status:"current",versions:[{version:1,fileName:"metadata.pdf",integrityHash:"preview-only",uploadedBy:"OWNER",uploadedAt:at,changeDescription:"metadata"}]},"OWNER",at); if(typeof doc==="string") throw new Error(doc); s=doc;
    expect(grantDocumentAccess(s,{id:"GR-UNAUTH",documentId:"DOC-OWNER",principalId:"OTHER",permission:"manage",grantedBy:"INTRUDER",grantedAt:at},"INTRUDER",at)).toBe("permission_denied");
    expect(applyDocumentRetention(s,"DOC-OWNER","POL-NONE","INTRUDER","2027-01-01T00:00:00.000Z")).toBe("not_found");
    const policy=createDocumentRetentionPolicy(s,{id:"POL-OWNER",category:"payroll",retentionDays:30,action:"archive",legalHold:false,active:true},"OWNER",at); if(typeof policy==="string") throw new Error(policy); s=policy;
    expect(applyDocumentRetention(s,"DOC-OWNER","POL-OWNER","INTRUDER","2027-01-01T00:00:00.000Z")).toBe("permission_denied");
    const manager=grantDocumentAccess(s,{id:"GR-MANAGER",documentId:"DOC-OWNER",principalId:"MANAGER",permission:"manage",grantedBy:"OWNER",grantedAt:at},"OWNER",at); if(typeof manager==="string") throw new Error(manager); s=manager;
    const delegated=grantDocumentAccess(s,{id:"GR-DELEGATED",documentId:"DOC-OWNER",principalId:"HR-3",permission:"view",grantedBy:"MANAGER",grantedAt:at},"MANAGER",at); if(typeof delegated==="string") throw new Error(delegated); s=delegated;
    const archived=applyDocumentRetention(s,"DOC-OWNER","POL-OWNER","MANAGER","2025-02-01T00:00:00.000Z"); if(typeof archived==="string") throw new Error(archived);
    expect(archived.documents[0]?.status).toBe("archived");
    expect(applyDocumentRetention(archived,"DOC-OWNER","POL-OWNER","MANAGER","2025-03-01T00:00:00.000Z")).toBe("retention_policy_invalid");
  });
});

describe("document grant least privilege",()=>{
  it("does not allow a view-only or expired grant to manage a document",()=>{
    let s=createHrDevelopmentFixture();
    const doc=registerDevelopmentDocument(s,{id:"DOC-ACL",title:"Employee record",category:"personnel",scope:"employee",scopeRef:"EMP-ACL",classification:"restricted",ownerId:"OWNER",issuedAt:"2025-01-01",status:"current",versions:[{version:1,fileName:"metadata.pdf",integrityHash:"preview-only",uploadedBy:"OWNER",uploadedAt:at,changeDescription:"metadata"}]},"OWNER",at); if(typeof doc==="string") throw new Error(doc); s=doc;
    const viewGrant=grantDocumentAccess(s,{id:"GR-VIEW",documentId:"DOC-ACL",principalId:"VIEWER",permission:"view",grantedBy:"OWNER",grantedAt:at},"OWNER",at); if(typeof viewGrant==="string") throw new Error(viewGrant); s=viewGrant;
    const deniedManage=accessDevelopmentDocument(s,"DOC-ACL","VIEWER","manage",at); if(typeof deniedManage==="string") throw new Error(deniedManage); s=deniedManage;
    expect(s.documentAccess.at(-1)?.action).toBe("denied");
    const allowedView=accessDevelopmentDocument(s,"DOC-ACL","VIEWER","view",at); if(typeof allowedView==="string") throw new Error(allowedView); s=allowedView;
    expect(s.documentAccess.at(-1)?.action).toBe("view");
    const expiredGrant=grantDocumentAccess(s,{id:"GR-EXPIRED",documentId:"DOC-ACL",principalId:"FORMER",permission:"manage",grantedBy:"OWNER",grantedAt:"2026-12-04T00:00:00.000Z",expiresAt:"2026-12-05T00:00:00.000Z"},"OWNER",at); if(typeof expiredGrant==="string") throw new Error(expiredGrant); s=expiredGrant;
    const deniedExpired=accessDevelopmentDocument(s,"DOC-ACL","FORMER","manage",at); if(typeof deniedExpired==="string") throw new Error(deniedExpired); s=deniedExpired;
    expect(s.documentAccess.at(-1)?.action).toBe("denied");
    expect(s.documentAccess).toHaveLength(3);
  });
});

it("requires active manage grant for version and archival and blocks archival under legal hold",()=>{let state=createHrDevelopmentFixture();const at="2026-12-11T10:00:00Z";const v={version:1,fileName:"metadata.pdf",integrityHash:"preview-only",uploadedBy:"A",uploadedAt:at,changeDescription:"Initial"};const doc=registerDevelopmentDocument(state,{id:"D-ACL",title:"Sample document",category:"licence",scope:"company",scopeRef:"COMPANY",classification:"confidential",ownerId:"A",issuedAt:"2025-01-01",status:"current",versions:[v]},"A",at);if(typeof doc==="string")throw Error(doc);state=doc;expect(addDocumentVersion(state,"D-ACL",{...v,version:2,uploadedBy:"B"},"B",at)).toBe("permission_denied");expect(changeDocumentStatus(state,"D-ACL","archived","B","Sample reason",at)).toBe("permission_denied");const hold=createDocumentRetentionPolicy(state,{id:"HOLD-1",category:"licence",retentionDays:1,action:"archive",legalHold:true,active:true},"A",at);if(typeof hold==="string")throw Error(hold);expect(changeDocumentStatus(hold,"D-ACL","archived","A","Sample reason",at)).toBe("document_legal_hold");});
