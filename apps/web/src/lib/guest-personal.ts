import { z } from "zod";
export function normalizePhone(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16)).replace(/[ ()-]/g, "");
}
export const phoneNumber = z
  .string()
  .trim()
  .max(64)
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+?[0-9]{7,15}$/));
const language = z.enum(["ar", "en", "fr"]);
export const profileCommand = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("read") }),
  z.strictObject({
    op: z.literal("save"),
    name: z.string().trim().min(1).max(100),
    phone: phoneNumber,
    language,
    share: z.boolean(),
    autoLink: z.boolean().optional(),
    revision: z.number().int().nonnegative(),
  }),
]);
export const myProfile = z.discriminatedUnion("linked", [
  z.strictObject({ linked: z.literal(false) }),
  z.strictObject({
    linked: z.literal(true),
    name: z.string().max(160),
    email: z.string().max(320),
    phone: z.string().max(64),
    language,
    share: z.boolean(),
    autoLink: z.boolean().optional(),
    revision: z.number().int().nonnegative(),
    bookings: z.number().int().positive(),
  }),
]);
export const matches = z
  .array(
    z.strictObject({
      name: z.string().max(200),
      phone: phoneNumber,
      language,
      source: z.enum(["account", "crm"]),
    }),
  )
  .max(10);
export async function profileRequest(
  token: string,
  scope: { companyId: string; propertyId: string },
  payload: object,
  signal?: AbortSignal,
) {
  const response = await fetch("/api/customer/offers", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: signal ?? null,
    body: JSON.stringify({ ...scope, ...payload }),
  });
  if (!response.ok) throw Error(response.status === 409 ? "conflict" : "failed");
  return response.json() as Promise<unknown>;
}
