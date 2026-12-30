import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { expect, it, vi } from "vitest";

function harness(permitted = true) {
  const calls: { path: string; args?: unknown }[] = [];
  const userId = "10000000-0000-4000-8000-000000000001";
  const actorId = "10000000-0000-4000-8000-000000000002";
  const companyId = "10000000-0000-4000-8000-000000000003";
  const propertyId = "10000000-0000-4000-8000-000000000004";
  const actor = {
    auth: { getUser: async () => ({ data: { user: { id: actorId, is_anonymous: false } } }) },
    rpc: async (path: string, args?: { payload?: { action: string } }) => {
      calls.push({ path, args });
      if (path === "hotel_portal_session") return { data: permitted ? "platform" : "staff" };
      if (path === "hotel_platform_directory")
        return {
          data:
            args?.payload?.action === "platformList"
              ? {
                  companies: [
                    { id: companyId, active: true, hotels: [{ id: propertyId, active: true }] },
                  ],
                }
              : { ok: true },
        };
      return {
        data:
          path === "hotel_current_session_exists"
            ? true
            : permitted
              ? [{ scope_kind: "property", scope_id: propertyId, role: "propertyManager" }]
              : [],
      };
    },
  };
  const admin = {
    auth: {
      admin: {
        createUser: vi.fn(async () => ({ data: { user: { id: userId } } })),
        deleteUser: vi.fn(async () => ({})),
      },
    },
    rpc: vi.fn(async (path: string, args: unknown) => {
      calls.push({ path, args });
      return { data: { userId } };
    }),
  };
  let handler: ((r: Request) => Promise<Response>) | undefined;
  const src = readFileSync(
    resolve(process.cwd(), "../../supabase/functions/provision-identity/index.ts"),
    "utf8",
  ).replace(/^import .*;\s*$/gm, "");
  const compiled = ts.transpileModule(src, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  const createClient = vi.fn((_url: string, key: string) =>
    key === "service-placeholder" ? admin : actor,
  );
  runInNewContext(compiled, {
    Deno: {
      env: {
        get: (k: string) =>
          k === "SUPABASE_SERVICE_ROLE_KEY" ? "service-placeholder" : "placeholder",
      },
      serve: (h: typeof handler) => {
        handler = h;
      },
    },
    createClient,
    Request,
    Response,
    TextEncoder,
  });
  const send = (departmentCode: string, role: string) =>
    handler!(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { Authorization: "Bearer isolated.token", "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "staff",
          username: "isolatedworker",
          password: "isolated-test-123",
          displayName: "Isolated Worker",
          companyId,
          propertyId,
          departmentCode,
          role,
        }),
      }),
    );
  const create = (action: string, extra: object = {}) =>
    handler!(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { Authorization: "Bearer isolated.token", "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          username: "isolatedleader",
          displayName: "Isolated leader",
          password: "isolated-test-123",
          companyId,
          ...extra,
        }),
      }),
    );
  return { send, create, companyId, propertyId, admin, calls, actorId, userId };
}

it.each([
  ["maintenance", "maintenance"],
  ["general", "employee"],
])("provisions the %s role through the existing Edge boundary", async (department, role) => {
  const h = harness();
  expect((await h.send(department, role)).status).toBe(200);
  expect(h.admin.auth.admin.createUser).toHaveBeenCalledOnce();
  expect(h.calls.find((x) => x.path === "hotel_provision_staff_account")?.args).toMatchObject({
    p_actor: h.actorId,
    p_user: h.userId,
    p_department_code: department,
    p_role: role,
  });
});
it("denies role mismatch and unauthorized creation before Auth writes", async () => {
  const h = harness();
  expect((await h.send("general", "frontDesk")).status).toBe(400);
  expect(h.admin.auth.admin.createUser).not.toHaveBeenCalled();
  const denied = harness(false);
  expect((await denied.send("general", "employee")).status).toBe(403);
  expect(denied.admin.auth.admin.createUser).not.toHaveBeenCalled();
});

it.each(["companyOwner", "hotelManager"])(
  "grants %s only against an existing destination",
  async (role) => {
    const h = harness(),
      scope = role === "companyOwner" ? {} : { propertyId: h.propertyId };
    const res = await h.create(role, scope);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      ok: true,
      action: role,
      companyId: h.companyId,
      ...scope,
    });
    expect(h.admin.rpc).not.toHaveBeenCalled();
    expect(h.calls.at(-1)).toMatchObject({
      path: "hotel_platform_directory",
      args: { payload: { action: "platformGrant", companyId: h.companyId, ...scope } },
    });
    if (role === "companyOwner")
      expect(h.calls.at(-1)?.args).not.toHaveProperty("payload.propertyId");
  },
);
it("rejects legacy creation, target mismatch, mixed roles and non-platform sessions before creating users", async () => {
  const h = harness();
  for (const res of [
    await h.create("owner"),
    await h.create("hotelManager"),
    await h.create("hotelManager", { propertyId: h.companyId }),
    await h.create("companyOwner", { propertyId: h.propertyId }),
    await h.create("companyOwner", { companyName: "Duplicate" }),
  ])
    expect(res.ok).toBe(false);
  expect(h.admin.auth.admin.createUser).not.toHaveBeenCalled();
  const denied = harness(false);
  expect((await denied.create("companyOwner")).status).toBe(403);
  expect(denied.admin.auth.admin.createUser).not.toHaveBeenCalled();
});
