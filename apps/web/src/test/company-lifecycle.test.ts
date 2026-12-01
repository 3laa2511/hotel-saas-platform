import { describe, expect, it } from "vitest";

import {
  canTransitionCompany, canTransitionProperty, COMPANY_TRANSITIONS, PROPERTY_TRANSITIONS,
  SAMPLE_COMPANY_READINESS, SAMPLE_PROPERTY_READINESS,
} from "@/fixtures/company-lifecycle";

describe("company and property lifecycle rules", () => {
  it("keeps company progression ordered and does not permit skipping stages", () => {
    expect(COMPANY_TRANSITIONS.draft).toEqual(["provisioning"]);
    expect(canTransitionCompany("draft", "active", SAMPLE_COMPANY_READINESS)).toBe(false);
    expect(canTransitionCompany("rollout", "active", SAMPLE_COMPANY_READINESS)).toBe(false);
  });
  it("requires a live first property and rollout approval before company activation", () => {
    expect(canTransitionCompany("rollout", "active", SAMPLE_COMPANY_READINESS)).toBe(false);
    expect(canTransitionCompany("rollout", "active", { ...SAMPLE_COMPANY_READINESS, pilotPropertyActive: true })).toBe(true);
  });
  it("requires the property setup checklist before readiness", () => {
    expect(canTransitionProperty("configuring", "ready", SAMPLE_PROPERTY_READINESS)).toBe(false);
    expect(canTransitionProperty("configuring", "ready", { ...SAMPLE_PROPERTY_READINESS, roomInventory: true, departmentsConfigured: true, safetyReview: true })).toBe(true);
  });
  it("requires operational sign-off, access review and front desk readiness before activation", () => {
    expect(canTransitionProperty("ready", "active", SAMPLE_PROPERTY_READINESS)).toBe(false);
    expect(canTransitionProperty("ready", "active", { ...SAMPLE_PROPERTY_READINESS, operationalSignoff: true, frontDeskReady: true })).toBe(true);
  });
  it("prevents decommissioning before stays, folios and records are handled", () => {
    expect(canTransitionProperty("temporarilyClosed", "decommissioned", SAMPLE_PROPERTY_READINESS)).toBe(false);
    expect(canTransitionProperty("temporarilyClosed", "decommissioned", { ...SAMPLE_PROPERTY_READINESS, activeStaysClosed: true, foliosSettled: true, recordsRetentionApproved: true })).toBe(true);
  });
  it("requires all properties decommissioned and retention reviewed before company archival", () => {
    expect(canTransitionCompany("paused", "archived", SAMPLE_COMPANY_READINESS)).toBe(false);
    expect(canTransitionCompany("paused", "archived", { ...SAMPLE_COMPANY_READINESS, propertiesDecommissioned: true, dataRetentionApproved: true })).toBe(true);
  });
  it("does not allow transitions out of archived or decommissioned states", () => {
    expect(COMPANY_TRANSITIONS.archived).toEqual([]);
    expect(PROPERTY_TRANSITIONS.decommissioned).toEqual([]);
  });
});
