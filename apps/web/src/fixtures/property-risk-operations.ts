export type SafetySeverity = "low" | "medium" | "high" | "critical";
export type SafetyStatus = "reported" | "triaged" | "assigned" | "resolved" | "closed";
export interface SafetyIncident {
  id: string; propertyId: string; category: string; severity: SafetySeverity; location: string;
  description: string; reporterId: string; assigneeId?: string; status: SafetyStatus;
  resolutionNote?: string; events: { id: string; action: string; actorId: string; at: string; reason?: string }[];
}
export type FacilityRequestStatus = "reported" | "assigned" | "inProgress" | "completed" | "closed";
export interface FacilityRequest {
  id: string; propertyId: string; location: string; assetReference: string; category: string;
  description: string; priority: "low" | "normal" | "high"; requesterId: string; assigneeId?: string;
  status: FacilityRequestStatus; workPerformed?: string;
  events: { id: string; action: string; actorId: string; at: string; reason?: string }[];
}
export type PropertyRiskError = "property_required" | "required_fields" | "actor_required" | "invalid_timestamp"
  | "invalid_transition" | "assignee_required" | "resolution_required" | "independent_reviewer_required";
export function createSafetyIncident(input: {
  id: string; propertyId: string; category: string; severity: SafetySeverity; location: string;
  description: string; reporterId: string; at: string;
}): SafetyIncident | PropertyRiskError {
  if (!input.propertyId.trim()) return "property_required";
  if (!input.category.trim() || !input.location.trim() || input.description.trim().length < 8) return "required_fields";
  if (!input.reporterId.trim()) return "actor_required";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_timestamp";
  return {
    id: input.id, propertyId: input.propertyId, category: input.category.trim(), severity: input.severity,
    location: input.location.trim(), description: input.description.trim(), reporterId: input.reporterId.trim(),
    status: "reported", events: [{ id: input.id + "-E1", action: "Safety incident reported", actorId: input.reporterId.trim(), at: input.at }],
  };
}
export function transitionSafetyIncident(input: {
  incident: SafetyIncident; to: SafetyStatus; actorId: string; at: string; assigneeId?: string; reason?: string;
}): SafetyIncident | PropertyRiskError {
  if (!input.actorId.trim()) return "actor_required";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_timestamp";
  const allowed: Record<SafetyStatus, readonly SafetyStatus[]> = {
    reported: ["triaged"], triaged: ["assigned", "resolved"], assigned: ["resolved"], resolved: ["closed"], closed: [],
  };
  if (!allowed[input.incident.status].includes(input.to)) return "invalid_transition";
  if (input.to === "assigned" && !input.assigneeId?.trim()) return "assignee_required";
  if ((input.to === "resolved" || input.to === "closed") && (!input.reason?.trim() || input.reason.trim().length < 8)) return "resolution_required";
  if (input.to === "closed" && (input.actorId.trim() === input.incident.reporterId || input.actorId.trim() === input.incident.assigneeId || input.incident.events.some(event=>event.action==="Safety incident moved to resolved"&&event.actorId===input.actorId.trim()))) return "independent_reviewer_required";
  if (input.to === "resolved" && ["high", "critical"].includes(input.incident.severity) && !input.incident.assigneeId && !input.assigneeId) return "assignee_required";
  const value: SafetyIncident = {
    ...input.incident, status: input.to,
    ...(input.assigneeId?.trim() ? { assigneeId: input.assigneeId.trim() } : {}),
    ...(input.to === "resolved" ? { resolutionNote: input.reason!.trim() } : {}),
    events: [...input.incident.events, {
      id: input.incident.id + "-E" + (input.incident.events.length + 1),
      action: "Safety incident moved to " + input.to, actorId: input.actorId.trim(), at: input.at,
      ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
    }],
  };
  return value;
}
export function createFacilityRequest(input: {
  id: string; propertyId: string; location: string; assetReference: string; category: string;
  description: string; priority: FacilityRequest["priority"]; requesterId: string; at: string;
}): FacilityRequest | PropertyRiskError {
  if (!input.propertyId.trim()) return "property_required";
  if (!input.location.trim() || !input.category.trim() || input.description.trim().length < 8) return "required_fields";
  if (!input.requesterId.trim()) return "actor_required";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_timestamp";
  return {
    id: input.id, propertyId: input.propertyId, location: input.location.trim(), assetReference: input.assetReference.trim(),
    category: input.category.trim(), description: input.description.trim(), priority: input.priority,
    requesterId: input.requesterId.trim(), status: "reported",
    events: [{ id: input.id + "-E1", action: "Facility request reported", actorId: input.requesterId.trim(), at: input.at }],
  };
}
export function transitionFacilityRequest(input: {
  request: FacilityRequest; to: FacilityRequestStatus; actorId: string; at: string;
  assigneeId?: string; workPerformed?: string; reason?: string;
}): FacilityRequest | PropertyRiskError {
  if (!input.actorId.trim()) return "actor_required";
  if (!Number.isFinite(Date.parse(input.at))) return "invalid_timestamp";
  const allowed: Record<FacilityRequestStatus, readonly FacilityRequestStatus[]> = {
    reported: ["assigned"], assigned: ["inProgress"], inProgress: ["completed"], completed: ["closed"], closed: [],
  };
  if (!allowed[input.request.status].includes(input.to)) return "invalid_transition";
  if (input.to === "assigned" && !input.assigneeId?.trim()) return "assignee_required";
  if (input.to === "completed" && (!input.workPerformed?.trim() || input.workPerformed.trim().length < 8)) return "resolution_required";
  if (input.to === "closed" && (input.actorId.trim() === input.request.requesterId || input.actorId.trim() === input.request.assigneeId || input.request.events.some(event=>event.action==="Facility request moved to completed"&&event.actorId===input.actorId.trim()))) return "independent_reviewer_required";
  if (input.to === "closed" && (!input.reason?.trim() || input.reason.trim().length < 8)) return "resolution_required";
  return {
    ...input.request, status: input.to,
    ...(input.assigneeId?.trim() ? { assigneeId: input.assigneeId.trim() } : {}),
    ...(input.to === "completed" ? { workPerformed: input.workPerformed!.trim() } : {}),
    events: [...input.request.events, {
      id: input.request.id + "-E" + (input.request.events.length + 1),
      action: "Facility request moved to " + input.to, actorId: input.actorId.trim(), at: input.at,
      ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
      ...(input.workPerformed?.trim() ? { reason: input.workPerformed.trim() } : {}),
    }],
  };
}
