import { it, expect, describe, vi } from "vitest";
import { handleRequisitionFunding } from "@/server/identity.server";
import { fundingCommand, validateFunding } from "@/lib/requisition-funding";
const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2), departmentId: id(3) };
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const terms = {
  currency: "SAR",
  name: "Linen",
  validFrom: "2026-12-01",
  validUntil: "2027-01-01",
  ceilingMinor: 500,
  perRequestMinor: 250,
  reviewerId: id(4),
};
const cmd = {
  ...scope,
  action: "propose",
  centerId: null,
  requestId: id(5),
  version: 0,
  terms,
  reason: "Test",
};
const request = (body: unknown) =>
  new Request("https://hotel.example/api/procurement/funding", {
    method: "POST",
    headers: { Authorization: "Bearer abc.def.ghi", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const mock = (reply: unknown, status = 200, session = true) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: id(1), is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(session))
    .mockResolvedValueOnce(Response.json(reply, { status }));
describe("funding access and validation", () => {
  it("blocks currency, version, date, identity and amount manipulation", async () => {
    const provider = vi.fn<typeof fetch>();
    for (const body of [
      { ...cmd, actorId: id(6) },
      { ...cmd, version: 1 },
      { ...cmd, centerId: id(7) },
      ...[
        { perRequestMinor: 501 },
        { currency: "sar" },
        { ceilingMinor: 0.1 },
        { validUntil: "2026-11-30" },
        { committedMinor: 0 },
        { reviewerId: "" },
      ].map((x) => ({ ...cmd, terms: { ...terms, ...x } })),
    ]) {
      expect((await handleRequisitionFunding(request(body), config, provider)).status).toBe(400);
    }
    expect(provider).not.toHaveBeenCalled();
  });
  it("sends proposed terms once to the authenticated funding function", async () => {
    const f = mock({ id: id(6), requestId: id(5) });
    const res = await handleRequisitionFunding(request(cmd), config, f);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(f.mock.calls[2]?.[0]).toBe(config.url + "/rest/v1/rpc/hotel_requisition_funding");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      op: "propose",
      c: id(1),
      p: id(2),
      d: id(3),
      req: id(5),
      why: cmd.reason,
      expected: 0,
      item: null,
      body: terms,
    });
  });
  it("checks session, redacts raw failures and rejects inconsistent receipts", async () => {
    expect(
      (await handleRequisitionFunding(request(cmd), config, mock({}, 200, false))).status,
    ).toBe(401);
    const q = {
      ...scope,
      action: "approve",
      proposalId: id(6),
      requestId: id(7),
      reason: "Reviewed",
    };
    expect(
      (await handleRequisitionFunding(request(q), config, mock({ id: id(8), requestId: id(7) })))
        .status,
    ).toBe(503);
    for (const status of [403, 409, 503]) {
      const f = mock({ debug: "sensitive" }, status);
      const res = await handleRequisitionFunding(request(q), config, f);
      expect(res.status).toBe(status);
      expect(await res.text()).not.toContain("sensitive");
      expect(f).toHaveBeenCalledTimes(3);
    }
  });
  it("rejects cross-scope funds, mismatched currencies, and amounts below reservations", () => {
    const q = fundingCommand.parse({ ...scope, action: "register" });
    const center = {
      name: "Linen",
      cost_center_id: id(9),
      reviewer_id: id(4),
      currency: "SAR",
      ceiling_minor: 300,
      committed_minor: 150,
      per_request_minor: 200,
      valid_from: terms.validFrom,
      valid_until: terms.validUntil,
      suspended: false,
      policy_version: 2,
    };
    const reg = { ...scope, currency: "SAR", reviewers: [], centers: [center], proposals: [] };
    expect(validateFunding(reg, q)).toEqual(reg);
    for (const data of [
      { ...reg, companyId: id(2) },
      { ...reg, currency: "USD" },
      { ...reg, centers: [{ ...center, committed_minor: 301 }] },
    ])
      expect(() => validateFunding(data, q)).toThrow();
  });
});
