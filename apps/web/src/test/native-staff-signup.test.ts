import { describe, expect, it, vi } from "vitest";
import { requestNativeStaffSignup } from "@/server/staff-signup.server";
const input = { email: "Invited@example.invalid", password: "temporary-password", invitationId: "00000000-0000-4000-8000-000000000001", code: "a".repeat(64) };
const token = "staff.v1." + "z".repeat(43);
const config = { apiKey: "re_test", from: "sender@example.invalid", redirect: "https://hotel.example/staff/login" };
describe("native staff confirmation delivery", () => {
  it("requires trusted configuration before preparing registration", async () => {
    const store = { prepare: vi.fn(), cancel: vi.fn() };
    const send = vi.fn<typeof fetch>();
    await expect(requestNativeStaffSignup(input, send, store, { ...config, redirect: "https://hotel.example/access" })).rejects.toMatchObject({ status: 503 });
    expect(store.prepare).not.toHaveBeenCalled();
  });
  it("sends only a confirmation link to the invited email, not credentials", async () => {
    const store = { prepare: vi.fn().mockResolvedValue(token), cancel: vi.fn() };
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: "test-acceptance" }));
    expect(await requestNativeStaffSignup(input, send, store, config)).toEqual({ confirmationRequired: true });
    expect(store.prepare).toHaveBeenCalledWith(input.email.toLowerCase(), input.password, input.invitationId, input.code);
    const body = JSON.parse(String(send.mock.calls[0]![1]?.body));
    expect(body.to).toEqual([input.email.toLowerCase()]);
    expect(body.text).toContain(config.redirect + "#type=staff-confirmation&token=" + token);
    expect(body.text).not.toContain(input.password);
    expect(body.text).not.toContain(input.code);
    expect(store.cancel).not.toHaveBeenCalled();
  });
  it("cancels an unconfirmed provider send and returns a failure", async () => {
    const store = { prepare: vi.fn().mockResolvedValue(token), cancel: vi.fn() };
    const send = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 }));
    await expect(requestNativeStaffSignup(input, send, store, config)).rejects.toMatchObject({ status: 503 });
    expect(store.cancel).toHaveBeenCalledWith(token);
  });
});
