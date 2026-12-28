import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";
import ts from "typescript";
import { expect, it, vi } from "vitest";

const id = "10000000-0000-4000-8000-000000000001";
async function harness(
  endpoint = "https://fcm.googleapis.com/fcm/send/isolated-only",
  live = true,
  role = "staff",
  code = 201,
) {
  const pair = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ]);
  const privateJwk = await webcrypto.subtle.exportKey("jwk", pair.privateKey);
  const publicKey = Buffer.concat([
    Buffer.from([4]),
    Buffer.from(privateJwk.x!, "base64url"),
    Buffer.from(privateJwk.y!, "base64url"),
  ]).toString("base64url");
  const delivery = vi.fn(
    async (_url: string, _init: RequestInit) => new Response(null, { status: code }),
  );
  const actor = {
    auth: { getUser: async () => ({ data: { user: { id, is_anonymous: false } } }) },
    rpc: async (path: string) => ({
      data:
        path === "hotel_current_session_exists"
          ? live
          : path === "hotel_portal_session"
            ? role
            : true,
    }),
  };
  const rpc = vi.fn(async (path: string, _args: unknown) => ({
    data:
      path === "hotel_claim_room_push"
        ? {
            privateJwk,
            publicKey,
            contact: "https://example.invalid",
            attempts: [{ id, endpoint }],
          }
        : true,
  }));
  let handler: ((r: Request) => Promise<Response>) | undefined;
  const source = readFileSync(
    "../../supabase/functions/deliver-room-push/index.ts",
    "utf8",
  ).replace(/^import .*;\s*$/gm, "");
  runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText,
    {
      Deno: {
        env: { get: (k: string) => (k === "SUPABASE_SERVICE_ROLE_KEY" ? "service" : "test") },
        serve: (h: typeof handler) => {
          handler = h;
        },
      },
      createClient: (_url: string, key: string) => (key === "service" ? { rpc } : actor),
      fetch: delivery,
      crypto: webcrypto,
      Request,
      Response,
      TextEncoder,
      Uint8Array,
      URL,
      AbortSignal,
      btoa,
      atob,
    },
  );
  const call = () =>
    handler!(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { Authorization: "Bearer isolated.token" },
        body: JSON.stringify({ c: id, p: id, jid: id }),
      }),
    );
  return { call, delivery, rpc, pair, privateJwk, publicKey };
}
it("signs a payload-free, provider-audience VAPID message and persists acceptance without returning secrets", async () => {
  const h = await harness();
  const r = await h.call();
  expect(await r.json()).toEqual({ accepted: 1, attempted: 1 });
  const [endpoint, init] = h.delivery.mock.calls[0]!;
  expect(endpoint).toMatch(/^https:\/\/fcm.googleapis.com/);
  expect(init.redirect).toBe("error");
  expect((init.body as Uint8Array).length).toBe(0);
  const match = /^vapid t=([^,]+), k=(.+)$/.exec(
    (init.headers as Record<string, string>)["Authorization"]!,
  )!;
  expect(match[2]).toBe(h.publicKey);
  const [header, body, signature] = match[1]!.split(".");
  expect(JSON.parse(Buffer.from(body!, "base64url").toString()).aud).toBe(
    "https://fcm.googleapis.com",
  );
  expect(
    await webcrypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      h.pair.publicKey,
      Buffer.from(signature!, "base64url"),
      new TextEncoder().encode(header + "." + body),
    ),
  ).toBe(true);
  expect(h.rpc.mock.calls[1]![1]).toMatchObject({ outcome: "accepted", actor: id, attempt: id });
});
it("does not call a non-allowlisted endpoint", async () => {
  const h = await harness("https://127.0.0.1/private");
  expect((await h.call()).status).toBe(200);
  expect(h.delivery).not.toHaveBeenCalled();
  expect(h.rpc.mock.calls[1]![1]).toMatchObject({ outcome: "failed" });
});
it("refuses expired sessions and guest portal without claiming", async () => {
  for (const [live, role] of [
    [false, "staff"],
    [true, "guest"],
  ] as const) {
    const h = await harness(undefined, live, role);
    expect([401, 403]).toContain((await h.call()).status);
    expect(h.rpc).not.toHaveBeenCalled();
  }
});
it("marks 410 subscriptions expired", async () => {
  const h = await harness(undefined, true, "staff", 410);
  expect(await (await h.call()).json()).toEqual({ accepted: 0, attempted: 1 });
  expect(h.rpc.mock.calls[1]![1]).toMatchObject({ outcome: "expired" });
});
