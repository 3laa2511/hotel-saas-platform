import { describe, expect, it } from "vitest";
import { commercialCommand, commercialProfile } from "@/lib/supplier-commercial";
const id = "10000000-0000-4000-8000-000000000041";
const profile = { registration: "CR-1", tax: "", address: "Riyadh", email: "qa@example.test", phone: "123", terms: "Net 30", currency: "SAR", documents: [{ kind: "contract", reference: "C-1", expires: "2027-01-01" }] };
describe("supplier commercial contract", () => {
  it("accepts metadata only", () => expect(commercialProfile.safeParse(profile).success).toBe(true));
  it("rejects file fields and URLs", () => {
    expect(commercialProfile.safeParse({ ...profile, file: "bad" }).success).toBe(false);
    expect(commercialProfile.safeParse({ ...profile, documents: [{ ...profile.documents[0], reference: "https://example.test" }] }).success).toBe(false);
  });
  it("rejects an unversioned decision and extra approval payload", () => {
    const scope = { companyId: id, propertyId: id, itemId: id, requestId: id, reason: "review", action: "commercialApprove" };
    expect(commercialCommand.safeParse(scope).success).toBe(false);
    expect(commercialCommand.safeParse({ ...scope, version: 1, profile }).success).toBe(false);
    expect(commercialCommand.safeParse({ ...scope, version: 1 }).success).toBe(true);
  });
});
