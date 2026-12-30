import { z } from "zod";
const key = "hotel.portal.tab";
const propertyKey = "hotel.portal.property";
export function tabId() {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
export function savedProperty() {
  try {
    return sessionStorage.getItem(propertyKey) ?? "";
  } catch {
    return "";
  }
}
export function rememberProperty(value: string) {
  try {
    if (tabId()) sessionStorage.setItem(propertyKey, value);
  } catch {
    /* Ephemeral session */
  }
}
export function forgetTab() {
  try {
    const current = sessionStorage.getItem(key);
    if (current)
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const stored = sessionStorage.key(i);
        if (stored?.startsWith("hotel.builder.draft." + current + "."))
          sessionStorage.removeItem(stored);
      }
    sessionStorage.removeItem(key);
    sessionStorage.removeItem(propertyKey);
  } catch {
    /* Private browser */
  }
}
export function startTab() {
  forgetTab();
  try {
    sessionStorage.setItem(key, crypto.randomUUID());
  } catch {
    /* No persistence */
  }
  return portalHeaders();
}
export function portalHeaders(): Record<string, string> {
  const id = tabId();
  return id ? { "X-Portal-Tab": id } : {};
}
const pair = z.object({
  audience: z.enum(["platform", "management", "staff"]),
  accessToken: z.string().min(1).max(8192),
  expiresIn: z.number().positive(),
});
let flight: { id: string; result: Promise<z.infer<typeof pair>> } | undefined;
export function restoreTab(id: string) {
  if (flight?.id === id) return flight.result;
  const result = fetch("/api/auth/refresh", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json", "X-Portal-Tab": id },
    body: "{}",
  })
    .then(async (r) => {
      if (!r.ok) throw Error("expired");
      return pair.parse(await r.json());
    })
    .finally(() => {
      if (flight?.id === id) flight = undefined;
    });
  flight = { id, result };
  return result;
}
