import { describe, it, vi, expect } from "vitest";
import { handleSupplierIntake } from "@/server/identity.server";
const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const scope = { companyId: id(1), propertyId: id(2) };
const submit = {
  ...scope,
  action: "submit",
  name: " Linen Co ",
  category: "Laundry",
  contact: "qa@example.test",
  requestId: id(4),
};
const review = {
  ...scope,
  action: "review",
  requestId: id(5),
  decision: "verified",
  itemId: id(6),
  reason: "Confirmed",
};
const req = (data: unknown, headers: Record<string, string> = {}) =>
  new Request("https://hotel.example/api/procurement/suppliers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer abc.def.xyz",
      ...headers,
    },
    body: JSON.stringify(data),
  });
function mock(body: unknown, status = 200, live = true) {
  return vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: id(3), is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(live))
    .mockResolvedValueOnce(Response.json(body, { status }));
}
describe("supplier intake", () => {
  it("rejects invalid or injected data before contacting the provider", async () => {
    const f = vi.fn<typeof fetch>();
    for (const value of [
      { ...submit, submittedBy: id(3) },
      { ...submit, propertyId: "preview" },
      { ...submit, name: "  " },
      { ...review, decision: "pay" },
      { ...review, reason: "" },
      { ...submit, contact: "a\nb" },
    ]) {
      expect((await handleSupplierIntake(req(value), config, f)).status).toBe(400);
    }
    expect(
      (await handleSupplierIntake(req(submit, { Origin: "https://different.example" }), config, f))
        .status,
    ).toBe(403);
    expect((await handleSupplierIntake(req(submit, { Authorization: "" }), config, f)).status).toBe(
      401,
    );
    expect(f).not.toHaveBeenCalled();
  });
  it("submits scoped inputs and never accepts a client actor", async () => {
    const f = mock({ id: id(6) });
    const res = await handleSupplierIntake(req(submit), config, f);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const [url, init] = f.mock.calls[2]!;
    expect(url).toBe(config.url + "/rest/v1/rpc/hotel_supplier_intake");
    expect(JSON.parse(String(init?.body))).toEqual({
      c: id(1),
      p: id(2),
      op: "submit",
      req: id(4),
      business: "Linen Co",
      category_name: "Laundry",
      contact_info: "qa@example.test",
    });
  });
  it("rejects foreign data, duplicate items and mismatched receipts", async () => {
    const row = {
      id: id(6),
      business_name: "Company",
      category: "Linen",
      contact: "Test",
      submitted_at: new Date().toISOString(),
      status: "pending",
      review_reason: null,
      reviewed_at: null,
      can_review: false,
    };
    const list = { ...scope, items: [row], count: 1 };
    for (const body of [
      { ...list, propertyId: id(9) },
      { ...list, items: [row, row], count: 2 },
      { ...list, items: [{ ...row, status: "verified" }] },
    ]) {
      expect(
        (await handleSupplierIntake(req({ ...scope, action: "list" }), config, mock(body))).status,
      ).toBe(503);
    }
    expect(
      (await handleSupplierIntake(req({ ...scope, action: "list" }), config, mock(list))).status,
    ).toBe(200);
    expect((await handleSupplierIntake(req(review), config, mock({ id: id(7) }))).status).toBe(503);
    expect((await handleSupplierIntake(req(review), config, mock({ id: id(6) }))).status).toBe(200);
  });
  it("stops after revocation and masks provider details without retrying writes", async () => {
    const f = mock({}, 200, false);
    expect((await handleSupplierIntake(req(submit), config, f)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
    for (const [upstream, status] of [
      [403, 403],
      [409, 409],
      [500, 503],
    ] as const) {
      const call = mock({ detail: "private" }, upstream);
      const result = await handleSupplierIntake(req(review), config, call);
      expect(result.status).toBe(status);
      expect(await result.text()).not.toContain("private");
      expect(call).toHaveBeenCalledTimes(3);
    }
  });
});
