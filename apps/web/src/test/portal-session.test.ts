import { beforeEach, expect, it, vi } from "vitest";
import { portalExchange, portalLogout } from "@/server/portal-session.server";
import { handleTokenExchange } from "@/server/identity.server";

vi.mock("@/server/identity.server", () => ({
  handleTokenExchange: vi.fn(),
  handleLogoutRequest: async () => new Response(null, { status: 204 }),
}));
const tab = "01234567-1234-4567-8901-123456789012";
const origin = "https://hotel.example";
const request = (headers: Record<string, string> = {}) =>
  new Request(origin + "/api/auth/login", {
    method: "POST",
    headers: { Origin: origin, "X-Portal-Tab": tab, ...headers },
  });
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(handleTokenExchange).mockImplementation(async () =>
    Response.json(
      {
        accessToken: "token",
        refreshToken: "rotated",
        expiresIn: 3600,
        audience: "management",
      },
      { headers: { "Cache-Control": "no-store, private" } },
    ),
  );
});
it("keeps the refresh credential out of the portal response body", async () => {
  const r = await portalExchange(request(), "password");
  expect(await r.json()).toEqual({ accessToken: "token", expiresIn: 3600, audience: "management" });
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(r.headers.get("set-cookie")).toContain(
    "__Host-hotel-" + tab + "=rotated; Path=/; Secure; HttpOnly; SameSite=Strict",
  );
});
it("renews only the requested tab and rotates the cookie", async () => {
  const r = await portalExchange(
    request({ cookie: "other=ignore; __Host-hotel-" + tab + "=prior" }),
    "refresh_token",
  );
  const upstream = vi.mocked(handleTokenExchange).mock.calls[0]![0];
  expect(await upstream.json()).toEqual({ refreshToken: "prior" });
  expect(r.headers.get("set-cookie")).toContain("=rotated;");
});
it("rejects missing tab binding instead of exposing a refresh token", async () => {
  const noTab = new Request(origin + "/api/auth/login", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ email: "user@example.test", password: "password" }),
  });
  expect((await portalExchange(noTab, "password")).status).toBe(403);
  expect(handleTokenExchange).not.toHaveBeenCalled();
});
it("rejects wrong origin or tab without invoking the provider", async () => {
  expect(
    (await portalExchange(request({ Origin: "https://other.example" }), "refresh_token")).status,
  ).toBe(403);
  expect(
    (await portalExchange(request({ cookie: "__Host-hotel-other=ignore" }), "refresh_token"))
      .status,
  ).toBe(401);
  expect(handleTokenExchange).not.toHaveBeenCalled();
});
it("expires the matching cookie on sign-out", async () => {
  const r = await portalLogout(request());
  expect(r.headers.get("set-cookie")).toContain("Max-Age=0");
});
