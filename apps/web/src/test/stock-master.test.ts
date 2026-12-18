import { handleStockMaster } from "@/server/identity.server";
import { describe, expect, it, vi } from "vitest";
import { stockCommand } from "@/lib/stock-master";
const companyId = "10000000-0000-4000-8000-000000000041",
  propertyId = "20000000-0000-4000-8000-000000000041",
  requestId = "50000000-0000-4000-8000-000000000041";
const scope = {
  companyId,
  propertyId,
  requestId,
  action: "write",
  kind: "category",
  data: { code: "LINEN", name_ar: "مفروشات", name_en: "Linen" },
};
describe("stock master boundary", () => {
  it("accepts bilingual catalogue data", () =>
    expect(stockCommand.safeParse(scope).success).toBe(true));
  it("rejects direct balance mutation", () =>
    expect(
      stockCommand.safeParse({ ...scope, kind: "balance", data: { available: 100 } }).success,
    ).toBe(false));
  it("rejects extra fields", () =>
    expect(
      stockCommand.safeParse({ ...scope, data: { ...scope.data, on_hand: 100 } }).success,
    ).toBe(false));
  it("rejects floating-point or over-precision conversion factors", () => {
    const d = {
      ...scope,
      kind: "conversion",
      data: { item_id: requestId, unit_id: propertyId, factor: "1.0000001" },
    };
    expect(stockCommand.safeParse(d).success).toBe(false);
    expect(stockCommand.safeParse({ ...d, data: { ...d.data, factor: 1 } }).success).toBe(false);
    expect(stockCommand.safeParse({ ...d, data: { ...d.data, factor: "1.25" } }).success).toBe(
      true,
    );
  });
  it("rejects unscoped reads", () =>
    expect(
      stockCommand.safeParse({ action: "read", kind: "item", term: "", page: 0 }).success,
    ).toBe(false));
});

const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const read = { companyId, propertyId, action: "read", kind: "item", term: "", page: 0 };
const req = (body: unknown, h: Record<string, string> = {}) =>
  new Request("https://example.test/api/inventory/master", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer aaa.bbb.ccc", ...h },
    body: JSON.stringify(body),
  });
const response = {
  companyId,
  propertyId,
  kind: "item",
  page: 0,
  canManage: false,
  more: false,
  items: [],
};
const mock = (value: unknown, status = 200, active = true) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: requestId, is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(active))
    .mockResolvedValueOnce(Response.json(value, { status }));
describe("signed stock API", () => {
  it("rejects malformed writes before provider access", async () => {
    const f = vi.fn<typeof fetch>();
    expect((await handleStockMaster(req({ ...scope, actor: requestId }), config, f)).status).toBe(
      400,
    );
    expect((await handleStockMaster(req(read, { Authorization: "" }), config, f)).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
  it("denies revoked session without reading stock", async () => {
    const f = mock(response, 200, false);
    expect((await handleStockMaster(req(read), config, f)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("returns scoped data and forwards only verified bearer", async () => {
    const f = mock(response);
    const r = await handleStockMaster(req(read), config, f);
    expect(await r.json()).toEqual(response);
    expect(r.headers.get("Cache-Control")).toContain("no-store");
    expect(f.mock.calls[2]?.[0]).toBe(config.url + "/rest/v1/rpc/hotel_stock_master_read");
    expect(new Headers(f.mock.calls[2]?.[1]?.headers).get("authorization")).toBe(
      "Bearer aaa.bbb.ccc",
    );
  });
  it("rejects a provider response outside the requested scope", async () => {
    expect(
      (await handleStockMaster(req(read), config, mock({ ...response, propertyId: requestId })))
        .status,
    ).toBe(503);
  });
  it("checks write receipt and hides backend details", async () => {
    expect((await handleStockMaster(req(scope), config, mock(requestId))).status).toBe(200);
    expect((await handleStockMaster(req(scope), config, mock(propertyId))).status).toBe(503);
    const r = await handleStockMaster(req(scope), config, mock({ details: "private" }, 409));
    expect(r.status).toBe(409);
    expect(await r.text()).not.toContain("private");
  });
});
