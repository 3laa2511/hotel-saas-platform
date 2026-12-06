import { describe, expect, it } from "vitest";
import {
  adjustGuestLoyaltyPoints,
  buildGuestMarketingCampaignPreview,
  recordGuestMarketingConsent,
} from "@/services/guest-relationship";
import { createGuestProfilePreview } from "@/services/guest-profiles";

const profile = createGuestProfilePreview({
  propertyId: "P1", displayName: "Guest One", email: "guest@example.test", phone: "+201001112233",
  preferredLanguage: "en",
}, 1);

describe("guest consent, campaign and loyalty previews", () => {
  it("defaults marketing consent to false and records an explicit source and timestamp", () => {
    expect(profile.marketingConsent).toBe(false);
    const granted = recordGuestMarketingConsent({
      profile, granted: true, source: "Guest checked opt-in on registration form",
      actorId: "FRONTDESK-1", occurredAt: "2026-12-06T10:00:00.000Z",
    });
    expect(granted).toMatchObject({ marketingConsent: true, marketingConsentSource: "Guest checked opt-in on registration form", marketingConsentEvents: [{ granted: true, actorId: "FRONTDESK-1" }] });
    expect(recordGuestMarketingConsent({ profile, granted: true, source: "", actorId: "FRONTDESK-1", occurredAt: "2026-12-06T10:00:00.000Z" })).toBe("consent_source_required");
  });
  it("builds a consent-filtered campaign audience without sending messages", () => {
    const optedIn = recordGuestMarketingConsent({
      profile, granted: true, source: "Web form", actorId: "FRONTDESK-1", occurredAt: "2026-12-06T10:00:00.000Z",
    });
    if (typeof optedIn === "string") throw new Error("Consent update failed");
    const nonConsent = createGuestProfilePreview({ propertyId: "P1", displayName: "Guest Two", email: "other@example.test", phone: "", preferredLanguage: "en" }, 2);
    const otherProperty = { ...optedIn, id: "G2", propertyId: "P2" };
    const campaign = buildGuestMarketingCampaignPreview({
      id: "CMP-1", propertyId: "P1", name: "Winter update", channel: "email",
      message: "A seasonal update", profiles: [optedIn, nonConsent, otherProperty],
      actorId: "MARKETING-1", createdAt: "2026-12-06T11:00:00.000Z",
    });
    expect(campaign).toMatchObject({ status: "draft_preview", eligibleGuestIds: [optedIn.id], excludedGuestIds: [nonConsent.id] });
    expect(buildGuestMarketingCampaignPreview({
      id: "CMP-2", propertyId: "P1", name: "No consent", channel: "sms",
      message: "Offer", profiles: [profile], actorId: "MARKETING-1", createdAt: "2026-12-06T11:00:00.000Z",
    })).toBe("no_eligible_recipients");
  });
  it("requires an independent approver and reason for manual loyalty adjustments", () => {
    const earned = adjustGuestLoyaltyPoints({
      profile, id: "LOY-1", deltaPoints: 100, reason: "Approved service recovery",
      actorId: "GUEST-OPS-1", approvedBy: "MANAGER-1", occurredAt: "2026-12-06T12:00:00.000Z",
    });
    expect(earned).toMatchObject({ loyaltyPoints: 100, loyaltyEvents: [{ deltaPoints: 100, balanceAfter: 100 }] });
    expect(adjustGuestLoyaltyPoints({
      profile, id: "LOY-2", deltaPoints: 100, reason: "Approved service recovery",
      actorId: "SAME", approvedBy: "SAME", occurredAt: "2026-12-06T12:00:00.000Z",
    })).toBe("independent_approval_required");
    expect(adjustGuestLoyaltyPoints({
      profile: { ...profile, loyaltyPoints: 10 }, id: "LOY-3", deltaPoints: -20,
      reason: "Redeem requested points", actorId: "OPS", approvedBy: "MANAGER",
      occurredAt: "2026-12-06T12:00:00.000Z",
    })).toBe("insufficient_points");
    expect(adjustGuestLoyaltyPoints({
      profile, id: "LOY-4", deltaPoints: 0, reason: "Zero", actorId: "OPS", approvedBy: "MANAGER",
      occurredAt: "2026-12-06T12:00:00.000Z",
    })).toBe("invalid_points");
  });
});
