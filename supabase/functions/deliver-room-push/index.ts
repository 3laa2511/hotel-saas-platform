import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const url = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const auth = { persistSession: false, autoRefreshToken: false };
const admin = createClient(url, serviceKey, { auth });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const endpointPattern = /^https:\/\/(fcm\.googleapis\.com\/fcm\/send\/[A-Za-z0-9_:-]+|updates\.push\.services\.mozilla\.com\/wpush\/v2\/[A-Za-z0-9_-]+|web\.push\.apple\.com\/[A-Za-z0-9_-]+)$/;
const encode = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const text = (s: string) => new TextEncoder().encode(s);
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});
type Outcome = "accepted" | "failed" | "expired" | "uncertain";
async function send(endpoint: string, key: CryptoKey, publicKey: string, contact: string): Promise<Outcome> {
  if (endpoint.length > 1800 || !endpointPattern.test(endpoint)) return "failed";
  try {
    const jwt = encode(text(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." +
      encode(text(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now()/1000)+3600, sub: contact })));
    const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text(jwt));
    const response = await fetch(endpoint, { method: "POST", headers: {
      Authorization: "vapid t=" + jwt + "." + encode(new Uint8Array(signature)) + ", k=" + publicKey,
      TTL: "300", Urgency: "normal",
    }, body: new Uint8Array(0), redirect: "error", signal: AbortSignal.timeout(3500) });
    return response.ok ? "accepted" : [404,410].includes(response.status) ? "expired" : "failed";
  } catch { return "uncertain"; }
}
Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return reply({ error: "authentication_required" }, 401);
  try {
    const raw = await request.text();
    if (raw.length > 4000) return reply({ error: "request_too_large" }, 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return reply({ error: "invalid_request" }, 400); }
    if (!body || Object.keys(body).length !== 3 || ![body.c,body.p,body.jid].every(v => typeof v === "string" && uuid.test(v))) return reply({ error: "invalid_request" }, 400);
    const { c,p,jid } = body;
    const actorClient = createClient(url, anonKey, { auth, global: { headers: { Authorization: "Bearer "+match[1] } } });
    const verified = await actorClient.auth.getUser(match[1]);
    const actor = verified.data.user;
    if (verified.error || !actor || actor.is_anonymous) return reply({ error: "authentication_required" },401);
    const live = await actorClient.rpc("hotel_current_session_exists");
    if (live.error || live.data !== true) return reply({ error: "authentication_required" },401);
    const [branch,portal] = await Promise.all([actorClient.rpc("hotel_branch_session",{c,p,invite:null}),actorClient.rpc("hotel_portal_session",{requested:null})]);
    if(branch.error||branch.data!==true||portal.error||!["staff","management","platform"].includes(portal.data))return reply({error:"forbidden"},403);
    const args = { c,p,jid,actor:actor.id };
    const claim = await admin.rpc("hotel_claim_room_push", args);
    if (claim.error) return reply({ error: "push_unavailable" },503);
    const result = claim.data;
    if (!Array.isArray(result?.attempts) || result.attempts.length > 4) return reply({ error: "push_unavailable" },503);
    if (!result.attempts.length) return reply({ accepted: 0, attempted: 0 });
    const jwk = result.privateJwk as JsonWebKey;
    if (!jwk || jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.x || !jwk.y || !jwk.d ||
      encode(Uint8Array.from([4,...decode(jwk.x),...decode(jwk.y)])) !== result.publicKey ||
      !/^https:\/\/[A-Za-z0-9.-]+$/.test(result.contact)) return reply({ error:"push_unavailable" },503);
    const key = await crypto.subtle.importKey("jwk", jwk, { name:"ECDSA", namedCurve:"P-256" }, false, ["sign"]);
    const outcomes = await Promise.all(result.attempts.map(async (a: { id:string; endpoint:string }) => {
      const outcome = await send(a.endpoint,key,result.publicKey,result.contact);
      const persisted = await admin.rpc("hotel_finish_room_push",{...args,attempt:a.id,outcome});
      return !persisted.error && persisted.data === true && outcome === "accepted";
    }));
    return reply({ accepted:outcomes.filter(Boolean).length, attempted:outcomes.length });
  } catch { return reply({ error: "push_unavailable" },503); }
});
