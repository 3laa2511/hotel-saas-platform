import { hasOperationalPreview } from "@/fixtures/properties";
import type { FolioRecord } from "@/fixtures/folio-simulation";

export type GuestStayContext = { propertyId: string; reservationRef: string; guestName: string; roomLabel: string; roomId: string; status: "inHouse"; previewOnly: true };

export function getSampleGuestStayContext(propertyId: string): GuestStayContext | null {
  if (!hasOperationalPreview(propertyId)) return null;
  return { propertyId, reservationRef: "RSV-2045", guestName: "Guest · 220", roomLabel: "A001", roomId: "A001", status: "inHouse", previewOnly: true };
}

export type GuestServiceDepartment = "frontOffice" | "housekeeping" | "maintenance" | "foodBeverage" | "guestRelations";
export type GuestServiceStatus = "submitted" | "acknowledged" | "inProgress" | "waitingForGuest" | "completed" | "declined" | "cancelled";
export type GuestServiceEvent = { id: string; at: string; actor: string; action: string; visibility: "internal" | "guest" };
export type GuestServiceRequest = {
  id: string; propertyId: string; reservationRef: string; guestName: string; roomLabel: string;
  service: string; priceType: "complimentary" | "requestOnly" | "subjectToConfirmation"; department: GuestServiceDepartment; priority: "normal" | "high" | "urgent"; status: GuestServiceStatus;
  channel: "guestPortal" | "frontDesk" | "phone"; minutesOpen: number; slaMinutes?: number;
  assignee?: string | undefined; assigneeEmployeeId?: string | undefined; guestNote?: string; internalNote?: string; completionEvidence?: string; escalatedAt?: string;
  operationalTaskId?: string; operationalTaskType?: "housekeeping" | "maintenance";
  events: GuestServiceEvent[];
  events: GuestServiceEvent[];
};
export const GUEST_SERVICE_CATALOG = [
  { id: "towels", label: { ar: "مناشف إضافية", en: "Extra towels" }, department: "housekeeping" as const, priceType: "complimentary" as const },
  { id: "room-cleaning", label: { ar: "تنظيف الغرفة", en: "Room cleaning" }, department: "housekeeping" as const, priceType: "complimentary" as const },
  { id: "maintenance", label: { ar: "مساعدة فنية بالغرفة", en: "In-room maintenance" }, department: "maintenance" as const, priceType: "requestOnly" as const },
  { id: "room-service", label: { ar: "استفسار خدمة الغرف", en: "Room-service enquiry" }, department: "foodBeverage" as const, priceType: "subjectToConfirmation" as const },
  { id: "late-checkout", label: { ar: "طلب مغادرة متأخرة", en: "Late checkout request" }, department: "frontOffice" as const, priceType: "subjectToConfirmation" as const },
  { id: "guest-support", label: { ar: "مساعدة من علاقات النزلاء", en: "Guest relations assistance" }, department: "guestRelations" as const, priceType: "complimentary" as const },
] as const;
export const GUEST_SERVICE_TEAM = [
  { id: "frontOffice", label: { ar: "الاستقبال", en: "Front Office" } },
  { id: "housekeeping", label: { ar: "التدبير الفندقي", en: "Housekeeping" } },
  { id: "maintenance", label: { ar: "الصيانة", en: "Maintenance" } },
  { id: "foodBeverage", label: { ar: "الأغذية والمشروبات", en: "Food & Beverage" } },
  { id: "guestRelations", label: { ar: "علاقات النزلاء", en: "Guest Relations" } },
] as const;
export const GUEST_SERVICE_ASSIGNEES = ["Mona Hassan", "Omar Adel", "Salma Nabil", "Youssef Samir"] as const;
export function createGuestServiceFixture(propertyId = "demo-pilot-property"): GuestServiceRequest[] {
  if (!hasOperationalPreview(propertyId)) return [];
  return [
    { id: "GS-26041", propertyId, reservationRef: "RSV-2041", guestName: "Mariam Hassan", roomLabel: "108", service: "Extra towels", priceType: "complimentary", department: "housekeeping", priority: "normal", status: "submitted", channel: "guestPortal", minutesOpen: 8, guestNote: "Two additional bath towels, please.", events: [{ id: "GS-26041-E1", at: "09:42", actor: "Guest portal", action: "Request submitted", visibility: "guest" }] },
    { id: "GS-26042", propertyId, reservationRef: "RSV-2042", guestName: "Ahmed Mahmoud", roomLabel: "204", service: "Airport transfer enquiry", priceType: "requestOnly", department: "frontOffice", priority: "high", status: "acknowledged", channel: "frontDesk", minutesOpen: 42, assignee: "Mona Hassan", guestNote: "Please confirm available options.", events: [{ id: "GS-26042-E1", at: "10:05", actor: "Front desk", action: "Request received", visibility: "guest" }, { id: "GS-26042-E2", at: "10:12", actor: "Mona Hassan", action: "Acknowledged", visibility: "guest" }] },
    { id: "GS-26043", propertyId, reservationRef: "RSV-2043", guestName: "Omar Ali", roomLabel: "315", service: "Room-service enquiry", priceType: "subjectToConfirmation", department: "foodBeverage", priority: "normal", status: "inProgress", channel: "phone", minutesOpen: 18, assignee: "Youssef Samir", events: [{ id: "GS-26043-E1", at: "10:18", actor: "Phone", action: "Request received", visibility: "guest" }] },
    { id: "GS-26044", propertyId, reservationRef: "RSV-2044", guestName: "Nour Adel", roomLabel: "101", service: "Late checkout request", priceType: "subjectToConfirmation", department: "frontOffice", priority: "normal", status: "waitingForGuest", channel: "guestPortal", minutesOpen: 67, assignee: "Mona Hassan", guestNote: "Requesting a later departure.", events: [{ id: "GS-26044-E1", at: "10:31", actor: "Guest portal", action: "Request submitted", visibility: "guest" }] },
    { id: "GS-26045", propertyId, reservationRef: "RSV-2045", guestName: "Guest · 220", roomLabel: "A001", service: "In-room maintenance", priceType: "requestOnly", department: "maintenance", priority: "urgent", status: "inProgress", channel: "frontDesk", minutesOpen: 91, assignee: "Omar Adel", events: [{ id: "GS-26045-E1", at: "10:42", actor: "Front desk", action: "Urgent request reported", visibility: "guest" }] },
    { id: "GS-26046", propertyId, reservationRef: "RSV-26001", guestName: "Sample Guest One", roomLabel: "0101", service: "Laundry service — sample completion", priceType: "subjectToConfirmation", department: "housekeeping", priority: "normal", status: "completed", channel: "frontDesk", minutesOpen: 35, completionEvidence: "Sample laundry completed and delivered to the room.", events: [{ id: "GS-26046-E1", at: "11:30", actor: "Housekeeping", action: "Sample service completed", visibility: "guest" }] },
  ];
}
const transitions: Record<GuestServiceStatus, readonly GuestServiceStatus[]> = {
  submitted: ["acknowledged", "declined", "cancelled"], acknowledged: ["inProgress", "waitingForGuest", "declined", "cancelled"],
  inProgress: ["waitingForGuest", "completed", "declined"], waitingForGuest: ["inProgress", "cancelled"],
  completed: [], declined: [], cancelled: [],
};
export function canTransitionGuestService(from: GuestServiceStatus, to: GuestServiceStatus): boolean { return transitions[from].includes(to); }
export function canCompleteGuestService(request: GuestServiceRequest, evidence: string): boolean { return request.status === "inProgress" && evidence.trim().length >= 8; }
export function canDeclineGuestService(request: GuestServiceRequest, reason: string): boolean { return canTransitionGuestService(request.status, "declined") && reason.trim().length >= 8; }
export function guestServiceSlaState(request: GuestServiceRequest): "unconfigured" | "onTrack" | "dueSoon" | "overdue" {
  if (request.slaMinutes === undefined) return "unconfigured";
  const remaining = request.slaMinutes - request.minutesOpen;
  if (remaining < 0) return "overdue";
  if (remaining <= 10) return "dueSoon";
  return "onTrack";
}
export function canEscalateGuestService(request: GuestServiceRequest): boolean {
  return guestServiceSlaState(request) === "overdue" && !request.escalatedAt && !["completed", "declined", "cancelled"].includes(request.status);
}
export function canGuestCancelGuestService(status: GuestServiceStatus): boolean { return status === "submitted" || status === "acknowledged"; }


export type GuestServiceFolioLinkState = "no_folio" | "not_completed" | "no_charge" | "price_approval_required" | "posted";

/** Describes exact preview linkage; it never creates a folio or posts a charge. */
export function getGuestServiceFolioLinkState(request: GuestServiceRequest, folios: readonly FolioRecord[]): GuestServiceFolioLinkState {
  const folio = folios.find((item) => item.propertyId === request.propertyId && item.reservationId === request.reservationRef);
  if (!folio) return "no_folio";
  if (request.status !== "completed") return "not_completed";
  if (request.priceType === "complimentary") return "no_charge";
  if (folio.charges.some((charge) => charge.sourceReference === "guest-service:" + request.id)) return "posted";
  return "price_approval_required";
}
