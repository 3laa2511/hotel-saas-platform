import { describe, expect, it, vi } from "vitest";
import { handleWorkspace } from "@/server/identity.server";

const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
const command = { ...scope, action: "operationsAccess" };
const capabilities = { ...scope, cleaning: true, cleaningManager: false, maintenanceManager: false,
  technician: false, frontDesk: false, workforceManager: false, workforceSelf: true };
const req = (body: unknown) => new Request("https://example.test/api/workspace", {
  method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer aaa.bbb.ccc" },
  body: JSON.stringify(body),
});
const provider = (value: unknown, active = true) => vi.fn<typeof fetch>()
  .mockResolvedValueOnce(Response.json({ id: id(3), is_anonymous: false }))
  .mockResolvedValueOnce(Response.json(active))
  .mockResolvedValueOnce(Response.json(value));

describe("live operations capability discovery", () => {
  it("returns only server-confirmed capabilities for the requested branch", async () => {
    const f = provider(capabilities);
    const response = await handleWorkspace(req(command), config, f);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(capabilities);
    expect(f.mock.calls[2]?.[0]).toContain("/rpc/hotel_operations_capabilities");
  });
  it("rejects a caller-selected role and a revoked or wrong-branch session", async () => {
    const f = vi.fn<typeof fetch>();
    expect((await handleWorkspace(req({...command, cleaningManager: true}), config, f)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
    const denied = provider(capabilities, false);
    expect((await handleWorkspace(req(command), config, denied)).status).toBe(401);
    expect(denied).toHaveBeenCalledTimes(2);
  });
  it("fails closed for mismatched property and contradictory permissions", async () => {
    for (const result of [{ ...capabilities, propertyId: id(5) },
      { ...capabilities, cleaning: false, cleaningManager: true }]) {
      expect((await handleWorkspace(req(command), config, provider(result))).status).toBe(503);
    }
  });
});
