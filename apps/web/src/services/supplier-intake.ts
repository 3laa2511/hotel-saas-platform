import {
  supplierRequest,
  supplierReceipt,
  supplierRegister,
  type SupplierRequest,
} from "@/lib/supplier-intake";
import { z } from "zod";
import { workforceChoicesSchema } from "@/providers/workforce-session-provider";

export class SupplierError extends Error {
  constructor(readonly code: "denied" | "conflict" | "expired" | "invalid") {
    super(code);
  }
}
async function post(path: string, body: unknown, token?: string) {
  return fetch("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
  });
}
export async function signOutSupplier(token: string) {
  const r = await post("auth/logout", {}, token);
  return r.status === 204 || r.status === 401;
}
export async function signInSupplier(email: string, password: string) {
  const login = await post("auth/login", { email, password });
  if (!login.ok) throw Error("login");
  const { accessToken } = z
    .object({ accessToken: z.string().min(1).max(8192) })
    .parse(await login.json());
  try {
    const scopes = await post("reservation/workforce", { action: "scopes" }, accessToken);
    if (!scopes.ok) throw Error("scopes");
    return { accessToken, choices: workforceChoicesSchema.parse(await scopes.json()) };
  } catch {
    await signOutSupplier(accessToken).catch(() => false);
    throw Error("scope discovery");
  }
}
async function call(token: string, request: SupplierRequest) {
  const parsed = supplierRequest.safeParse(request);
  if (!parsed.success) throw new SupplierError("invalid");
  const r = await post("procurement/suppliers", parsed.data, token);
  if (r.status === 401) throw new SupplierError("expired");
  if (r.status === 403) throw new SupplierError("denied");
  if (r.status === 409) throw new SupplierError("conflict");
  if (r.status === 400) throw new SupplierError("invalid");
  if (!r.ok) throw Error("unavailable");
  return r.json();
}
export async function readSuppliers(
  token: string,
  scope: { companyId: string; propertyId: string },
) {
  const list = supplierRegister.parse(await call(token, { ...scope, action: "list" }));
  if (list.companyId !== scope.companyId || list.propertyId !== scope.propertyId)
    throw Error("scope");
  return list;
}
export async function saveSupplier(
  token: string,
  request: Exclude<SupplierRequest, { action: "list" }>,
) {
  const receipt = supplierReceipt.parse(await call(token, request));
  if (request.action === "review" && receipt.id !== request.itemId) throw Error("receipt");
  return receipt.id;
}
