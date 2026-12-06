import { describe, expect, it } from "vitest";
import { buildIntegrationDraft, type IntegrationDraft } from "@/services/integration-readiness";

const base = {
  id: "INT-1", category: "payment" as const, providerName: "Provider One",
  scope: "property" as const, propertyId: "P1", endpointUrl: "https://api.example.test/v1",
  owner: "Finance lead", createdAt: "2026-12-06T10:00:00.000Z",
};
describe("integration readiness drafts", () => {
  it("creates a clearly disconnected integration draft without credentials", () => {
    expect(buildIntegrationDraft(base)).toMatchObject({ status: "draft_not_connected", endpointUrl: "https://api.example.test/v1", owner: "Finance lead" });
  });
  it("rejects non-HTTPS endpoints and URLs containing credentials, query strings or fragments", () => {
    expect(buildIntegrationDraft({ ...base, endpointUrl: "http://api.example.test" })).toBe("endpoint_invalid");
    expect(buildIntegrationDraft({ ...base, endpointUrl: "https://user:secret@api.example.test" })).toBe("endpoint_invalid");
    expect(buildIntegrationDraft({ ...base, endpointUrl: "https://api.example.test?token=secret" })).toBe("endpoint_invalid");
  });
  it("requires company/property scope and prevents duplicate providers in the same scope", () => {
    expect(buildIntegrationDraft({ ...base, scope: "property", propertyId: "" })).toBe("property_scope_required");
    const existing = buildIntegrationDraft(base) as IntegrationDraft;
    expect(buildIntegrationDraft({ ...base, id: "INT-2", existing: [existing] })).toBe("duplicate_integration");
    expect(buildIntegrationDraft({ ...base, id: "INT-3", scope: "company", propertyId: undefined, existing: [existing] })).toMatchObject({ scope: "company" });
  });
});
