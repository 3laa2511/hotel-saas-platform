import { afterEach, describe, expect, it, vi } from "vitest";
import { handleWorkspace } from "@/server/identity.server";
import { authenticate, decide, getCatalog } from "@/services/live-workspace";
const id = (i: number) => "10000000-0000-4000-8000-" + String(i).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const catalog = { ...scope, action: "catalog" };
const empty = { ...scope, canManage: false, hotels: [], items: [], pending: [] };
const qualify = {
  ...scope,
  action: "qualify" as const,
  itemId: id(3),
  requestId: id(4),
  reason: " review ",
  version: 0 as const,
  targets: [id(2)],
  proof: "REF01",
  expiry: "2027-01-30",
};
const req = (body: unknown, h: Record<string, string> = {}) =>
  new Request("https://example.test/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer aaa.bbb.ccc", ...h },
    body: JSON.stringify(body),
  });
const mock = (value: unknown, status = 200, active = true) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: id(5), is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(active))
    .mockResolvedValueOnce(Response.json(value, { status }));
describe("live work portal", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("requires the correct method, origin and token before discovery", async () => {
    const f = vi.fn<typeof fetch>();
    expect((await handleWorkspace(new Request("https://example.test"), config, f)).status).toBe(
      405,
    );
    expect(
      (await handleWorkspace(req(catalog, { Origin: "https://other.example" }), config, f)).status,
    ).toBe(403);
    expect((await handleWorkspace(req(catalog, { Authorization: "" }), config, f)).status).toBe(
      401,
    );
    expect(f).not.toHaveBeenCalled();
  });
  it("rejects client roles, invalid proofs, versions and property sets", async () => {
    const f = vi.fn<typeof fetch>();
    for (const x of [
      { action: "directory", companyId: id(1) },
      { ...catalog, canManage: true },
      { ...qualify, actor: id(5) },
      { ...qualify, version: 1 },
      { ...qualify, proof: " " },
      { ...qualify, targets: [] },
      { ...qualify, targets: [id(2), id(2)] },
      { ...qualify, expiry: "2026-02-29" },
      { ...qualify, reason: "a\nb" },
    ])
      expect((await handleWorkspace(req(x), config, f)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
  it("does not query the directory for revoked sessions", async () => {
    const f = mock({}, 200, false);
    expect((await handleWorkspace(req({ action: "directory" }), config, f)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("uses only the authenticated directory and rejects inconsistent counts", async () => {
    const d = {
      count: 1,
      items: [
        {
          property_id: id(2),
          company_id: id(1),
          company_name: "A",
          property_name: "B",
          property_code: "C",
          can_self: false,
          can_manage: false,
          can_master: false,
          can_intake: true,
        },
      ],
    };
    const f = mock(d);
    const res = await handleWorkspace(req({ action: "directory" }), config, f);
    expect(await res.json()).toEqual(d);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(f.mock.calls[2]?.[0]).toBe(config.url + "/rest/v1/rpc/hotel_workspace_directory");
    expect(
      (await handleWorkspace(req({ action: "directory" }), config, mock({ ...d, count: 2 })))
        .status,
    ).toBe(503);
  });
  it("rejects wrong scope and company-only information on a hotel response", async () => {
    for (const value of [
      { ...empty, companyId: id(8) },
      { ...empty, propertyId: id(9) },
      { ...empty, hotels: [{ id: id(2), code: "ABC", name: "Hotel" }] },
      { ...empty, extra: "private" },
    ]) {
      const r = await handleWorkspace(req(catalog), config, mock(value));
      expect(r.status).toBe(503);
      expect(await r.text()).not.toContain("private");
    }
    expect(await (await handleWorkspace(req(catalog), config, mock(empty))).json()).toEqual(empty);
  });
  it("forwards the bearer and versioned decision without actor overrides", async () => {
    const f = mock(id(8));
    const res = await handleWorkspace(req(qualify), config, f);
    expect(await res.json()).toEqual({ id: id(8) });
    const call = f.mock.calls[2];
    expect(call?.[0]).toBe(config.url + "/rest/v1/rpc/hotel_supplier_decision");
    expect(new Headers(call?.[1]?.headers).get("authorization")).toBe("Bearer aaa.bbb.ccc");
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      c: id(1),
      p: id(2),
      op: "qualify",
      item: id(3),
      req: id(4),
      why: "review",
      proof: "REF01",
      expiry: qualify.expiry,
      targets: [id(2)],
      expected: 0,
    });
  });
  it("withholds provider details on rejection or contention", async () => {
    for (const status of [403, 409]) {
      const r = await handleWorkspace(req(qualify), config, mock({ debug: "private" }, status));
      expect(r.status).toBe(status);
      expect(await r.text()).not.toContain("private");
    }
  });
  it("closes a newly authenticated session when directory lookup fails", async () => {
    const f = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ accessToken: "aaa.bbb.ccc" }))
      .mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", f);
    await expect(authenticate("user@example.test", "test")).rejects.toMatchObject({
      code: "failed",
    });
    expect(f.mock.calls[2]?.[0]).toBe("/api/auth/logout");
  });
  it("discards cross-hotel data and mismatched write receipts on the client", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(
          Response.json({
            ...empty,
            listing: 0,
            waiting: 0,
            moreItems: false,
            morePending: false,
            propertyId: id(9),
          }),
        )
        .mockResolvedValueOnce(Response.json({ id: id(9) })),
    );
    await expect(
      getCatalog("token", { company_id: id(1), property_id: id(2) }),
    ).rejects.toMatchObject({ code: "denied" });
    await expect(
      decide("token", {
        ...scope,
        action: "suspend",
        itemId: id(3),
        requestId: id(4),
        version: 1,
        reason: "expired",
      }),
    ).rejects.toMatchObject({ code: "failed" });
  });
  it("binds search results to the requested page and hides private metadata", async () => {
    const request = { ...scope, action: "page", listing: 1, waiting: 0, term: "  سجاد  " };
    const result = { ...empty, listing: 1, waiting: 0, moreItems: false, morePending: false };
    const f = mock(result);
    expect(await (await handleWorkspace(req(request), config, f)).json()).toEqual(result);
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      c: id(1),
      p: id(2),
      listing: 1,
      waiting: 0,
      term: "سجاد",
    });
    for (const data of [
      { ...result, listing: 0 },
      { ...result, morePending: true },
      { ...result, moreItems: true },
      { ...result, companyId: id(8) },
    ])
      expect((await handleWorkspace(req(request), config, mock(data))).status).toBe(503);
    for (const invalid of [
      { ...request, term: "a".repeat(101) },
      { ...request, listing: -1 },
      { ...request, waiting: 0.5 },
    ]) {
      expect((await handleWorkspace(req(invalid), config, mock(result))).status).toBe(400);
    }
  });
  it("rejects gaps, repeats, or another supplier's decision history", async () => {
    const request = { ...scope, action: "history", itemId: id(5), before: 3 };
    const entry = {
      version: 2,
      reason: "verified",
      actor_id: id(6),
      operation: "renew",
      properties: [id(2)],
      evidence: "reference",
      occurred_at: "2026-12-17T10:00:00Z",
      valid_until: "2027-01-26",
    };
    const result = {
      ...scope,
      itemId: id(5),
      history: [entry, { ...entry, version: 1, operation: "qualify" }],
    };
    expect(await (await handleWorkspace(req(request), config, mock(result))).json()).toEqual(
      result,
    );
    for (const data of [
      { ...result, history: [entry] },
      { ...result, history: [entry, entry] },
      { ...result, itemId: id(9) },
    ])
      expect((await handleWorkspace(req(request), config, mock(data))).status).toBe(503);
  });
});

describe("platform management", () => {
  const list = { action: "platformList" };
  it("rejects user supplied grants and invalid status requests before dispatch", async () => {
    const f = vi.fn<typeof fetch>();
    for (const input of [{...list,role:"platformSuperAdmin"},{action:"platformStatus",...scope,active:"false",reason:"test"}]) {
      expect((await handleWorkspace(req(input),config,f)).status).toBe(400);
    }
    expect(f).not.toHaveBeenCalled();
  });
  it("blocks revoked sessions before platform discovery", async () => {
    const f = mock({},200,false);
    expect((await handleWorkspace(req(list),config,f)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("reads only the platform register through the signed RPC", async () => {
    const f = mock({companies:[]});
    const r = await handleWorkspace(req(list),config,f);
    expect(await r.json()).toEqual({companies:[]});
    expect(String(f.mock.calls[2]?.[0])).toContain("/rpc/hotel_platform_directory");
  });
});
