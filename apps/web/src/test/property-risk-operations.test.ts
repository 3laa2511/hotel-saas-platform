import { describe, expect, it } from "vitest";
import { createFacilityRequest, createSafetyIncident, transitionFacilityRequest, transitionSafetyIncident, type FacilityRequest, type SafetyIncident } from "@/services/property-risk-operations";

describe("property safety and facilities preview", () => {
  it("requires a reporter, location, category and meaningful incident details", () => {
    expect(createSafetyIncident({ id: "INC-1", propertyId: "P1", category: "Fire", severity: "high", location: "Kitchen", description: "Smoke observed", reporterId: "STAFF-1", at: "2026-12-06T10:00:00Z" })).toMatchObject({ status: "reported" });
    expect(createSafetyIncident({ id: "INC-2", propertyId: "P1", category: "", severity: "low", location: "Room", description: "Bad", reporterId: "STAFF-1", at: "2026-12-06T10:00:00Z" })).toBe("required_fields");
  });
  it("requires triage, assignment and resolution evidence, then an independent closer", () => {
    const incident = createSafetyIncident({ id: "INC-1", propertyId: "P1", category: "Safety", severity: "critical", location: "Lobby", description: "Emergency exit blocked", reporterId: "STAFF-1", at: "2026-12-06T10:00:00Z" }) as SafetyIncident;
    const triaged = transitionSafetyIncident({ incident, to: "triaged", actorId: "MANAGER", at: "2026-12-06T10:01:00Z" }) as SafetyIncident;
    expect(transitionSafetyIncident({ incident: triaged, to: "assigned", actorId: "MANAGER", at: "2026-12-06T10:02:00Z" })).toBe("assignee_required");
    const assigned = transitionSafetyIncident({ incident: triaged, to: "assigned", actorId: "MANAGER", at: "2026-12-06T10:02:00Z", assigneeId: "SECURITY-1" }) as SafetyIncident;
    expect(transitionSafetyIncident({ incident: assigned, to: "resolved", actorId: "SECURITY-1", at: "2026-12-06T10:03:00Z", reason: " " })).toBe("resolution_required");
    const resolved = transitionSafetyIncident({ incident: assigned, to: "resolved", actorId: "SECURITY-1", at: "2026-12-06T10:03:00Z", reason: "Exit cleared and inspected" }) as SafetyIncident;
    expect(transitionSafetyIncident({ incident: resolved, to: "closed", actorId: "SECURITY-1", at: "2026-12-06T10:04:00Z", reason: "Reviewed and closed" })).toBe("independent_reviewer_required");
    expect(transitionSafetyIncident({ incident: resolved, to: "closed", actorId: "MANAGER-2", at: "2026-12-06T10:04:00Z", reason: "Reviewed and closed" })).toMatchObject({ status: "closed" });
  });
  it("requires facility work evidence and independent closure", () => {
    const request = createFacilityRequest({ id: "FAC-1", propertyId: "P1", location: "Lift lobby", assetReference: "LIFT-2", category: "Repair", description: "Lift door not closing", priority: "high", requesterId: "STAFF-1", at: "2026-12-06T10:00:00Z" }) as FacilityRequest;
    const assigned = transitionFacilityRequest({ request, to: "assigned", actorId: "MANAGER", at: "2026-12-06T10:01:00Z", assigneeId: "TECH-1" }) as FacilityRequest;
    const inProgress = transitionFacilityRequest({ request: assigned, to: "inProgress", actorId: "TECH-1", at: "2026-12-06T10:02:00Z" }) as FacilityRequest;
    expect(transitionFacilityRequest({ request: inProgress, to: "completed", actorId: "TECH-1", at: "2026-12-06T10:03:00Z", workPerformed: "Fix" })).toBe("resolution_required");
    const completed = transitionFacilityRequest({ request: inProgress, to: "completed", actorId: "TECH-1", at: "2026-12-06T10:03:00Z", workPerformed: "Replaced door sensor and tested operation" }) as FacilityRequest;
    expect(transitionFacilityRequest({ request: completed, to: "closed", actorId: "TECH-1", at: "2026-12-06T10:04:00Z", reason: "Reviewed" })).toBe("independent_reviewer_required");
    expect(transitionFacilityRequest({ request: completed, to: "closed", actorId: "MANAGER-2", at: "2026-12-06T10:04:00Z", reason: "Manager verified the repair" })).toMatchObject({ status: "closed" });
  });
});

it("prevents the actual resolver, even when different from the assignee, from closing an incident",()=>{const incident=createSafetyIncident({id:"I",propertyId:"P",category:"Safety",severity:"low",location:"Lobby",description:"Sample observation",reporterId:"A",at:"2026-12-11T10:00:00Z"}) as SafetyIncident;const triaged=transitionSafetyIncident({incident,to:"triaged",actorId:"B",at:"2026-12-11T10:01:00Z"}) as SafetyIncident;const resolved=transitionSafetyIncident({incident:triaged,to:"resolved",actorId:"C",reason:"Inspected and corrected",at:"2026-12-11T10:02:00Z"}) as SafetyIncident;expect(transitionSafetyIncident({incident:resolved,to:"closed",actorId:" C ",reason:"Reviewed independently",at:"2026-12-11T10:03:00Z"})).toBe("independent_reviewer_required");});
