import { describe, expect, it, vi } from "vitest";
import { commercialCommand, commercialProfile } from "@/lib/supplier-commercial";
const id = "10000000-0000-4000-8000-000000000041";
const profile = {
  registration: "CR-1",
  tax: "",
  address: "Riyadh",
  email: "qa@example.test",
  phone: "123",
  terms: "Net 30",
  currency: "SAR",
  documents: [{ kind: "contract", reference: "C-1", expires: "2027-01-01" }],
};
describe("supplier commercial contract", () => {
  it("accepts metadata only", () =>
    expect(commercialProfile.safeParse(profile).success).toBe(true));
  it("rejects file fields and URLs", () => {
    expect(commercialProfile.safeParse({ ...profile, file: "bad" }).success).toBe(false);
    expect(
      commercialProfile.safeParse({
        ...profile,
        documents: [{ ...profile.documents[0], reference: "https://example.test" }],
      }).success,
    ).toBe(false);
  });
  it("rejects an unversioned decision and extra approval payload", () => {
    const scope = {
      companyId: id,
      propertyId: id,
      itemId: id,
      requestId: id,
      reason: "review",
      action: "commercialApprove",
    };
    expect(commercialCommand.safeParse(scope).success).toBe(false);
    expect(commercialCommand.safeParse({ ...scope, version: 1, profile }).success).toBe(false);
    expect(commercialCommand.safeParse({ ...scope, version: 1 }).success).toBe(true);
  });
});

import { handleWorkspace } from "@/server/identity.server";
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const command = { companyId: id, propertyId: id, itemId: id, action: "commercialRead" };
const request = (body: unknown) =>
  new Request("https://example.test/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer aaa.bbb.ccc" },
    body: JSON.stringify(body),
  });
const response = {
  companyId: id,
  propertyId: id,
  itemId: id,
  version: 0,
  status: "missing",
  eligible: false,
  canReview: false,
  profile: null,
  history: [],
};
const mock = (value: unknown, active = true, status = 200) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id, is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(active))
    .mockResolvedValueOnce(Response.json(value, { status }));
describe("supplier commercial HTTP boundary", () => {
  it("forwards the verified bearer, not a supplied actor, and returns no-store", async () => {
    const f = mock(response);
    const res = await handleWorkspace(request(command), config, f);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(response);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(f.mock.calls[2]?.[0]).toBe(config.url + "/rest/v1/rpc/hotel_supplier_commercial");
    expect(new Headers(f.mock.calls[2]?.[1]?.headers).get("authorization")).toBe(
      "Bearer aaa.bbb.ccc",
    );
  });
  it("rejects role overrides, revoked sessions and scope-mismatched responses", async () => {
    const f = vi.fn<typeof fetch>();
    expect((await handleWorkspace(request({ ...command, actorId: id }), config, f)).status).toBe(
      400,
    );
    expect(f).not.toHaveBeenCalled();
    expect((await handleWorkspace(request(command), config, mock({}, false))).status).toBe(401);
    expect(
      (
        await handleWorkspace(
          request(command),
          config,
          mock({ ...response, itemId: "10000000-0000-4000-8000-000000000042" }),
        )
      ).status,
    ).toBe(503);
  });
  it("redacts provider authorization errors", async () => {
    const res = await handleWorkspace(
      request(command),
      config,
      mock({ debug: "private" }, true, 403),
    );
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain("private");
  });
});
