const timeoutMs = 15_000;

function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store, private", "Vary": "Authorization", "X-Content-Type-Options": "nosniff" } });
}

export async function handleProvisionRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") return response({ error: "method_not_allowed" }, 405);
  const authorization = request.headers.get("authorization") ?? "";
  if (!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(authorization)) return response({ error: "authentication_required" }, 401);
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") return response({ error: "json_required" }, 415);
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== new URL(request.url).origin) return response({ error: "origin_forbidden" }, 403);
  const url = process.env["HOTEL_SUPABASE_URL"] ?? "";
  const key = process.env["HOTEL_SUPABASE_PUBLISHABLE_KEY"] ?? "";
  let endpoint: URL;
  try { endpoint = new URL(url); } catch { return response({ error: "identity_unavailable" }, 503); }
  if (endpoint.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(endpoint.hostname) ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return response({ error: "identity_unavailable" }, 503);
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > 12_000)) return response({ error: "request_too_large" }, 413);
  let body: string;
  try {
    body = await request.text();
    if (body.length > 12_000) return response({ error: "request_too_large" }, 413);
    const parsed = JSON.parse(body);
    if (parsed?.action === "owner") return response({error:"choose_existing_property"}, 409);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return response({ error: "invalid_request" }, 400);
  } catch { return response({ error: "invalid_request" }, 400); }
  try {
    const upstream = await fetch(endpoint.origin + "/functions/v1/provision-identity", {
      method: "POST",
      headers: { apikey: key, Authorization: authorization, "Content-Type": "application/json", Accept: "application/json" },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const payload = await upstream.json().catch(() => ({ error: "provisioning_unavailable" }));
    return response(payload, upstream.status);
  } catch {
    return response({ error: "provisioning_unavailable" }, 503);
  }
}
