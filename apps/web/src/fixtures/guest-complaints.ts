import { hasOperationalPreview } from "@/fixtures/properties";

export type ComplaintStatus = "received" | "triaged" | "assigned" | "investigating" | "awaitingInformation" | "actionInProgress" | "pendingGuestResponse" | "resolved" | "closed" | "reopened";
export type ComplaintSeverity = "low" | "moderate" | "high" | "critical";
export type RecoveryAction = "apology" | "explanation" | "serviceCorrection" | "replacementService" | "other";
export type ComplaintEvent = { id: string; at: string; actor: string; action: string; visibility: "internal" | "guest" };
export type GuestComplaint = {
  id: string; propertyId: string; reservationRef: string; guestName: string; category: string; summary: string;
  description: string; severity: ComplaintSeverity; status: ComplaintStatus; department: string; owner: string;
  createdBy: string; escalated: boolean; guestAcknowledged: boolean; recoveryAction?: RecoveryAction | undefined;
  recoveryApprovedBy?: string | undefined; recoveryReason?: string; resolutionEvidence?: string; closeReason?: string;
  slaTargetMinutes?: number; minutesOpen: number; events: ComplaintEvent[];
};
export const COMPLAINT_TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  received: ["triaged"], triaged: ["assigned", "investigating"], assigned: ["investigating"],
  investigating: ["awaitingInformation", "actionInProgress"], awaitingInformation: ["investigating"],
  actionInProgress: ["pendingGuestResponse", "resolved"], pendingGuestResponse: ["resolved", "reopened"],
  resolved: ["closed", "reopened"], reopened: ["triaged", "investigating"], closed: [],
};
export function createGuestComplaintFixture(propertyId = "demo-pilot-property"): GuestComplaint[] {
  if (!hasOperationalPreview(propertyId)) return [];
  return [
    { id: "GC-26012", propertyId, reservationRef: "RSV-26003", guestName: "Sample Guest Three", category: "Room condition", summary: "Air conditioning did not cool the room", description: "Guest reported repeated cooling failure after arrival and requested a room solution.", severity: "high", status: "investigating", department: "Maintenance", owner: "Omar Hassan", createdBy: "frontDeskManager", escalated: false, guestAcknowledged: false, minutesOpen: 74, events: [{ id: "GC-26012-E1", at: "10:20", actor: "Front desk", action: "Complaint received", visibility: "guest" }, { id: "GC-26012-E2", at: "10:34", actor: "Omar Adel", action: "Investigation started", visibility: "internal" }] },
    { id: "GC-26013", propertyId, reservationRef: "RSV-2047", guestName: "Mariam Hassan", category: "Cleanliness", summary: "Bathroom cleanliness concern", description: "Guest asked for a supervisor review of the bathroom condition.", severity: "moderate", status: "actionInProgress", department: "Housekeeping", owner: "Mona Samir", createdBy: "guestRelations", escalated: false, guestAcknowledged: false, minutesOpen: 38, events: [{ id: "GC-26013-E1", at: "11:05", actor: "Guest portal", action: "Complaint received", visibility: "guest" }, { id: "GC-26013-E2", at: "11:12", actor: "Guest Relations", action: "Case assigned", visibility: "internal" }] },
    { id: "GC-26014", propertyId, reservationRef: "RSV-2051", guestName: "Guest · 315", category: "Billing enquiry", summary: "Question about a folio charge", description: "Guest disputes a charge and requests an explanation.", severity: "low", status: "received", department: "Finance", owner: "", createdBy: "frontDesk", escalated: false, guestAcknowledged: false, minutesOpen: 12, events: [{ id: "GC-26014-E1", at: "11:42", actor: "Front desk", action: "Complaint received", visibility: "guest" }] },
  ];
}
export function canTransitionComplaint(from: ComplaintStatus, to: ComplaintStatus): boolean { return COMPLAINT_TRANSITIONS[from].includes(to); }
export function canResolveComplaint(complaint: GuestComplaint, evidence: string): boolean {
  return ["actionInProgress", "pendingGuestResponse"].includes(complaint.status) && evidence.trim().length >= 8;
}
export function canCloseComplaint(complaint: GuestComplaint, reason: string): boolean {
  return complaint.status === "resolved" && reason.trim().length >= 8;
}
export function canApproveRecovery(complaint: GuestComplaint, actor: string): boolean {
  return Boolean(complaint.recoveryAction && complaint.recoveryReason?.trim() && complaint.createdBy !== actor && ["propertyManager", "guestRelationsManager", "companyOwner", "headOfficeAdmin"].includes(actor));
}
export function canEscalateComplaint(complaint: GuestComplaint): boolean {
  return !complaint.escalated && complaint.status !== "closed" && (complaint.severity === "high" || complaint.severity === "critical");
}
