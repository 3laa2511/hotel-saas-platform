import { parseRequisitionPrice, requisitionPriceText } from "@/lib/requisition-draft";
import { describe, expect, it, vi } from "vitest";
import { handleRequisitionDraft } from "@/server/identity.server";
import { requisitionPayload } from "@/lib/requisition-draft";
const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2), departmentId: id(3) };
const payload = {
  costCenterId: id(4),
  requiredBy: "2027-01-05",
  priority: "normal",
  deliveryLocation: "Store",
  justification: "Supplies",
  lines: [{ itemId: id(5), unitId: id(6), quantity: 2, estimatedUnitCostMinor: 100 }],
};
const create = { ...scope, action: "create", requestId: id(7), payload };
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const req = (body: unknown, auth = "Bearer abc.def.xyz") =>
  new Request("https://hotel.example/api/procurement/requisitions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify(body),
  });
const mock = (body: unknown, status = 200, live = true) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: id(9), is_anonymous: false }))
    .mockResolvedValueOnce(Response.json(live))
    .mockResolvedValueOnce(Response.json(body, { status }));
describe("PI-03 draft boundary", () => {
  it("rejects overflow and invalid dates/quantities", () => {
    for (const p of [
      { ...payload, requiredBy: "2027-02-30" },
      { ...payload, lines: [{ ...payload.lines[0], quantity: 0 }] },
      {
        ...payload,
        lines: [{ ...payload.lines[0], estimatedUnitCostMinor: Number.MAX_SAFE_INTEGER }],
      },
    ])
      expect(requisitionPayload.safeParse(p).success).toBe(false);
    expect(requisitionPayload.safeParse(payload).success).toBe(true);
  });
  it("blocks injected identities, approvals and commitments", async () => {
    const f = vi.fn<typeof fetch>();
    for (const q of [
      { ...create, requesterId: id(9) },
      { ...create, action: "approve" },
      { ...create, action: "submit" },
      { ...create, action: "handoff" },
    ])
      expect((await handleRequisitionDraft(req(q), config, f)).status).toBe(400);
    expect((await handleRequisitionDraft(req(create, ""), config, f)).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
  it("passes signed scope and idempotency key, not a client actor", async () => {
    const f = mock({ id: id(8), version: 1 });
    const result = await handleRequisitionDraft(req(create), config, f);
    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      op: "create",
      c: id(1),
      p: id(2),
      d: id(3),
      req: id(7),
      body: payload,
    });
  });
  it("denies stale sessions and provider scope errors, never retries writes", async () => {
    const f = mock({}, 200, false);
    expect((await handleRequisitionDraft(req(create), config, f)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
    for (const status of [403, 409, 503]) {
      const call = mock({ detail: "private" }, status);
      const result = await handleRequisitionDraft(req(create), config, call);
      expect(result.status).toBe(status);
      expect(await result.text()).not.toContain("private");
      expect(call).toHaveBeenCalledTimes(3);
    }
  });
  it("rejects cross-department list and stale receipt", async () => {
    expect(
      (
        await handleRequisitionDraft(
          req({ ...scope, action: "list" }),
          config,
          mock({ ...scope, departmentId: id(10), items: [] }),
        )
      ).status,
    ).toBe(503);
    expect(
      (await handleRequisitionDraft(req(create), config, mock({ id: id(8), version: 2 }))).status,
    ).toBe(503);
  });
  it("routes exact-version decisions and rejects spoofed allocations", async () => {
    const q = {
      ...scope,
      action: "approve",
      version: 2,
      itemId: id(8),
      requestId: id(7),
      reason: "Reviewed",
    };
    const f = mock({ id: id(8), version: 3 });
    expect((await handleRequisitionDraft(req({ ...q, committedMinor: 1 }), config, f)).status).toBe(
      400,
    );
    expect((await handleRequisitionDraft(req(q), config, f)).status).toBe(200);
    expect(String(f.mock.calls[2]?.[0])).toContain("/hotel_requisition_review");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      op: "approve",
      c: id(1),
      p: id(2),
      d: id(3),
      item: id(8),
      req: id(7),
      expected: 2,
      why: "Reviewed",
    });
  });
  it("fails closed on foreign catalog scope or unexpected queue state", async () => {
    const q = { ...scope, action: "options" },
      options = { ...scope, centers: [], catalog: [], queue: [], releases: [] };
    for (const response of [
      { ...options, companyId: id(99) },
      {
        ...options,
        queue: [
          {
            id: id(11),
            version: 1,
            payload,
            currency: "SAR",
            updated_at: "2026-12-18T00:00:00Z",
            status: "draft",
          },
        ],
      },
    ]) {
      expect((await handleRequisitionDraft(req(q), config, mock(response))).status).toBe(503);
    }
  });
});

it("keeps Arabic and English amounts exact at each currency precision", () => {
  expect(parseRequisitionPrice("٠٫٠٥", 2)).toBe(5);
  expect(parseRequisitionPrice("1.005", 3)).toBe(1005);
  expect(parseRequisitionPrice("150", 0)).toBe(150);
  for (const raw of ["1.005", "1e3", "-5", "9,000", "90071992547409.92", "0", "1."])
    expect(parseRequisitionPrice(raw, 2)).toBeNull();
  for (const n of [1, 9, 150, Number.MAX_SAFE_INTEGER])
    for (const digits of [0, 2, 3]) {
      expect(parseRequisitionPrice(requisitionPriceText(n, digits), digits)).toBe(n);
    }
});

describe("approved requisitions", () => {
  it.each(["handoff", "requestRelease", "approveRelease", "denyRelease"])(
    "limits %s to signed versioned decisions",
    async (action) => {
      const q = {
        ...scope,
        action,
        requestId: id(7),
        itemId: id(8),
        version: 3,
        reason: "Department review",
      };
      const f = mock({ id: id(8), version: 4 });
      for (const patch of [
        { reservedMinor: 5 },
        { reviewerId: id(6) },
        { reason: " " },
        { version: 0 },
      ]) {
        expect((await handleRequisitionDraft(req({ ...q, ...patch }), config, f)).status).toBe(400);
      }
      expect(f).not.toHaveBeenCalled();
      expect((await handleRequisitionDraft(req(q), config, f)).status).toBe(200);
      expect(String(f.mock.calls[2]?.[0])).toContain("/hotel_requisition_review");
      expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
        op: action,
        c: id(1),
        p: id(2),
        d: id(3),
        item: id(8),
        req: id(7),
        expected: 3,
        why: q.reason,
      });
      expect(
        (await handleRequisitionDraft(req(q), config, mock({ id: id(8), version: 3 }))).status,
      ).toBe(503);
    },
  );
  it("validates the inbox property, amount and immutable line identities", async () => {
    const property = { companyId: id(1), propertyId: id(2) },
      q = { action: "inbox", ...property };
    const line = {
      lineId: id(11),
      sku: "S100",
      nameAr: "صابون",
      nameEn: "Soap",
      unit: "PC",
      quantity: 2,
      estimatedUnitCostMinor: 100,
    };
    const row = {
      id: id(8),
      version: 4,
      currency: "SAR",
      updated_at: "2026-12-18T00:00:00Z",
      department_name: "HK",
      required_by: "2026-12-20",
      delivery_location: "A",
      justification: "Restock",
      reason: "Route",
      reserved_minor: 200,
      lines: [line],
    };
    const body = { ...property, items: [row] };
    const f = mock(body);
    expect((await handleRequisitionDraft(req(q), config, f)).status).toBe(200);
    expect(String(f.mock.calls[2]?.[0])).toContain("/hotel_sourcing_inbox");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({ c: id(1), p: id(2) });
    for (const patch of [
      { propertyId: id(3) },
      { companyId: id(9) },
      { items: [row, row] },
      { items: [{ ...row, reserved_minor: 300 }] },
      { items: [{ ...row, lines: [line, line], reserved_minor: 400 }] },
    ])
      expect(
        (await handleRequisitionDraft(req(q), config, mock({ ...body, ...patch }))).status,
      ).toBe(503);
    expect((await handleRequisitionDraft(req(q), config, mock({}, 403))).status).toBe(403);
    expect(
      (await handleRequisitionDraft(req({ ...q, departmentId: id(3) }), config, f)).status,
    ).toBe(400);
  });
});

describe("requisition notices", () => {
  const decision = {
    item_id: id(9),
    version: 3,
    subject: "Linen",
    operation: "approve",
    reason: "Budget reviewed",
    occurred_at: "2026-12-18T12:04:01Z",
  };
  const q = { ...scope, action: "notices" };
  const read = { ...scope, action: "readNotice", itemId: id(9), version: 3 };
  it("acknowledges just the exact version with no client actor", async () => {
    const f = mock({ ...scope, items: [{ ...decision, version: 5, operation: "denyRelease" }] });
    for (const cmd of [
      { ...q, readerId: id(8) },
      { ...read, actor: id(9) },
      { ...read, version: undefined },
      { ...read, version: -1 },
      { ...read, decision: "approved" },
    ])
      expect((await handleRequisitionDraft(req(cmd), config, f)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
    expect((await handleRequisitionDraft(req(read), config, f)).status).toBe(200);
    expect(String(f.mock.calls[2]?.[0])).toContain("/hotel_requisition_notices");
    expect(JSON.parse(String(f.mock.calls[2]?.[1]?.body))).toEqual({
      c: id(1),
      p: id(2),
      d: id(3),
      item: id(9),
      expected: 3,
    });
    expect(
      (await handleRequisitionDraft(req(read), config, mock({ ...scope, items: [decision] })))
        .status,
    ).toBe(503);
  });
  it("validates department, decision reasons, event type and duplicate versions", async () => {
    const body = { ...scope, items: [decision] };
    for (const patch of [
      { companyId: id(8) },
      { propertyId: id(8) },
      { departmentId: id(8) },
      { items: [decision, decision] },
      { items: [{ ...decision, reason: null }] },
      { items: [{ ...decision, operation: "create" }] },
    ])
      expect(
        (await handleRequisitionDraft(req(q), config, mock({ ...body, ...patch }))).status,
      ).toBe(503);
    const result = await handleRequisitionDraft(
      req(q),
      config,
      mock({
        ...scope,
        items: [decision, { ...decision, operation: "submit", version: 2, reason: null }],
      }),
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect((await handleRequisitionDraft(req(q), config, mock({}, 403))).status).toBe(403);
  });
});
