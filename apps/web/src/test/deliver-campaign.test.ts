import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";
import ts from "typescript";
import { expect, it, vi } from "vitest";

const id = "10000000-0000-4000-8000-000000000001";
async function harness(
  endpoint = "https://fcm.googleapis.com/fcm/send/isolated-only",
  live = true,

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
  const rpc = vi.fn(async (path: string, _args: unknown) => ({
    error: !live,
    data:
      path === "hotel_campaign_claim"
        ? {
            privateJwk,
            publicKey,
            contact: "https://example.invalid",
            attempts: [{ id, endpoint }],
          }
        : true,
  }));
  let handler: ((r: Request) => Promise<Response>) | undefined;
  const source = readFileSync("../../supabase/functions/deliver-campaign/index.ts", "utf8").replace(
    /^import .*;\s*$/gm,
    "",
  );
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
      createClient: (_url: string, key: string) => (key === "service" ? { rpc } : null),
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

  return {
    rpc,
    delivery,
    call: (ticket = "a".repeat(64)) =>
      handler!(
        new Request("https://example.invalid", {
          method: "POST",
          headers: { "x-campaign-ticket": ticket },
        }),
      ),
  };
}
it("requires a valid unused campaign ticket before sending", async () => {
  const h = await harness(undefined, false);
  expect((await h.call("")).status).toBe(403);
  expect(h.rpc).not.toHaveBeenCalled();
  expect((await h.call()).status).toBe(403);
  expect(h.delivery).not.toHaveBeenCalled();
});
it("signs an empty notification and persists only the provider outcome", async () => {
  const h = await harness();
  expect(await (await h.call()).json()).toEqual({ accepted: 1, attempted: 1 });
  expect(h.rpc).toHaveBeenLastCalledWith("hotel_campaign_finish", {
    attempt: id,
    outcome: "accepted",
  });
  expect((h.delivery.mock.calls[0]?.[1].body as Uint8Array).length).toBe(0);
});
it("retires expired subscriptions", async () => {
  const h = await harness(undefined, true, 410);
  await h.call();
  expect(h.rpc).toHaveBeenLastCalledWith("hotel_campaign_finish", {
    attempt: id,
    outcome: "expired",
  });
});
