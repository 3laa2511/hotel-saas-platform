import { handleTokenExchange, handleLogoutRequest } from "./identity.server";

// A separate host-only refresh cookie per browser tab keeps simultaneous staff logins independent.
function cookieName(request: Request) {
  const id = request.headers.get("X-Portal-Tab");
  return id &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) &&
    request.headers.get("origin") === new URL(request.url).origin
    ? "__Host-hotel-" + id
    : null;
}
function setRefresh(response: Response, name: string, value: string) {
  response.headers.append(
    "Set-Cookie",
    name +
      "=" +
      value +
      "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
      (value ? 28800 : 0),
  );
}
export async function portalExchange(request: Request, grant: "password" | "refresh_token") {
  const name = cookieName(request);
  // Never fall back to returning a long-lived refresh token in browser-readable JSON.
  if (!name) return new Response(null, { status: 403, headers: { "Cache-Control": "no-store" } });
  if (grant === "refresh_token") {
    const value = request.headers
      .get("cookie")
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1);
    if (!value) return new Response(null, { status: 401 });
    request = new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: new URL(request.url).origin },
      body: JSON.stringify({ refreshToken: value }),
    });
  }
  const result = await handleTokenExchange(request, grant);
  if (!result.ok) {
    if (result.status === 401) setRefresh(result, name, "");
    return result;
  }
  const { refreshToken, ...payload } = (await result.json()) as {
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
  };
  const reply = Response.json(payload, { headers: result.headers });
  setRefresh(reply, name, refreshToken);
  return reply;
}
export async function portalLogout(request: Request) {
  const result = await handleLogoutRequest(request);
  const name = cookieName(request);
  if (name) setRefresh(result, name, "");
  return result;
}
