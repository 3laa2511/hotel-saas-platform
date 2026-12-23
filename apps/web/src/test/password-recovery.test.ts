import { afterEach, describe, expect, it, vi } from "vitest";
import { requestNativeRecovery } from "@/server/password-recovery.server";

const config = {
  enabled: "true", from: "security@example.invalid", apiKey: "re_test",
  redirect: "https://hotel.example/access",
};
const token = "reset.v1." + "a".repeat(43);
const recipient = "x@example.invalid";
function setup(found = true) {
  const store = {
    issue: vi.fn().mockResolvedValue(found ? { token, recipient } : null),
    cancel: vi.fn().mockResolvedValue(undefined),
  };
  const send = vi.fn<typeof fetch>();
  return { store, send };
}
afterEach(() => vi.useRealTimers());
describe("native recovery mail boundary", () => {
  it("fails closed before issuing a token if mail is disabled or redirect unsafe", async () => {
    const { store, send } = setup();
    for (const unsafe of [{ ...config, enabled: "false" }, { ...config, redirect: "http://hotel.example/access" }, { ...config, redirect: config.redirect + "?redirect=other" }]) {
      await expect(requestNativeRecovery(recipient, send, store, unsafe)).rejects.toMatchObject({ status: 503 });
    }
    expect(store.issue).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  it("delivers only to the verified recipient, and sends the token in a fragment", async () => {
    vi.useFakeTimers();
    const { store, send } = setup();
    send.mockResolvedValue(Response.json({ id: "provider-reference" }));
    const pending = requestNativeRecovery("X@example.invalid", send, store, config);
    await vi.advanceTimersByTimeAsync(11000);
    expect(await pending).toEqual({ accepted: true });
    expect(store.issue).toHaveBeenCalledWith(recipient);
    expect(send).toHaveBeenCalledTimes(1);
    const [url, init] = send.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    const body = JSON.parse(String(init?.body));
    expect(body.to).toEqual([recipient]);
    expect(body.text).toContain(config.redirect + "#type=recovery&access_token=" + token);
    expect(store.cancel).not.toHaveBeenCalled();
  });
  it("returns the same anonymous result for absent accounts and provider failure; cancels unconfirmed tokens", async () => {
    vi.useFakeTimers();
    const missing = setup(false), failed = setup();
    failed.send.mockResolvedValue(new Response(null, { status: 429 }));
    const pending = Promise.all([
      requestNativeRecovery(recipient, missing.send, missing.store, config),
      requestNativeRecovery(recipient, failed.send, failed.store, config),
    ]);
    await vi.advanceTimersByTimeAsync(11000);
    expect(await pending).toEqual([{ accepted: true }, { accepted: true }]);
    expect(missing.send).not.toHaveBeenCalled();
    expect(failed.store.cancel).toHaveBeenCalledWith(token);
  });
});
