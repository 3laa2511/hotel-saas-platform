import { useState } from "react";
import { z } from "zod";
type Scope = { companyId: string; propertyId: string };
const button = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
async function api(scope: Scope, token: string, action: Record<string, string>) {
  const r = await fetch("/api/customer/push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...scope, ...action }),
    cache: "no-store",
  });
  if (!r.ok) throw Error("push_unavailable");
  return r.json() as Promise<unknown>;
}
async function registration() {
  if (!("serviceWorker" in navigator)) return undefined;
  const r = await navigator.serviceWorker.getRegistration("/attendance");
  if (!r) return undefined;
  const script = r.active?.scriptURL ?? r.installing?.scriptURL ?? r.waiting?.scriptURL;
  return script && new URL(script).pathname === "/hotel-workforce-push-sw.js" ? r : undefined;
}
export async function disableWorkforceDevicePush(scope: Scope, token: string) {
  const r = await registration(),
    sub = await r?.pushManager.getSubscription();
  if (!sub) return true;
  let server = false;
  try {
    await api(scope, token, { action: "hrDisable", endpoint: sub.endpoint });
    server = true;
  } catch {
    /* still remove locally */
  }
  try {
    return (await sub.unsubscribe()) || server;
  } catch {
    return server;
  }
}
export function WorkforcePushSettings({
  scope,
  token,
  ar,
}: {
  scope: Scope;
  token: string;
  ar: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  async function enable() {
    if (busy) return;
    if (
      !window.isSecureContext ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setStatus("unsupported");
      return;
    }
    setBusy(true);
    let sub: PushSubscription | null = null;
    try {
      if ((await Notification.requestPermission()) !== "granted") throw Error("permission");
      const config = z
        .object({ publicKey: z.string().regex(/^B[A-Za-z0-9_-]{86}$/) })
        .parse(await api(scope, token, { action: "hrConfig" }));
      const url = new URL("/hotel-workforce-push-sw.js", location.origin);
      url.searchParams.set("companyId", scope.companyId);
      url.searchParams.set("propertyId", scope.propertyId);
      const previous = await navigator.serviceWorker.getRegistration("/attendance");
      if (previous) {
        const oldScript =
          previous.active?.scriptURL ??
          previous.installing?.scriptURL ??
          previous.waiting?.scriptURL;
        if (!oldScript || new URL(oldScript).pathname !== url.pathname)
          throw Error("registration_conflict");
        const old = await previous.pushManager.getSubscription();
        if (old && !(await old.unsubscribe())) throw Error("unsubscribe_failed");
        await previous.unregister();
      }
      const r = await navigator.serviceWorker.register(url.href, { scope: "/attendance" }),
        deadline = Date.now() + 10000;
      while (r.active?.state !== "activated" || r.active.scriptURL !== url.href) {
        if (Date.now() > deadline) throw Error("activation_timeout");
        await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
      }
      sub = await r.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: config.publicKey,
      });
      await api(scope, token, { action: "hrRegister", endpoint: sub.endpoint });
      setStatus("enabled");
    } catch {
      if (sub)
        try {
          await sub.unsubscribe();
        } catch {
          /* best effort */
        }
      setStatus("failed");
    } finally {
      setBusy(false);
    }
  }
  async function disable() {
    setBusy(true);
    try {
      setStatus((await disableWorkforceDevicePush(scope, token)) ? "disabled" : "failed");
    } catch {
      setStatus("failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-2 rounded-md border p-3">
      <h4 className="font-semibold">{ar ? "إشعارات الجهاز للموظف" : "Employee device alerts"}</h4>
      <p className="text-xs text-muted-foreground">
        {ar
          ? "إشعارات عامة لتكليفات الغرف الجديدة حتى عند إغلاق المتصفح إذا سمح الجهاز بذلك. مدة التسجيل 30 يومًا."
          : "Optional generic alerts for new room tasks even when the browser is closed if supported by the device. Registration lasts 30 days."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy} onClick={() => void enable()}>
          {ar ? "تفعيل إشعارات الجهاز" : "Enable device alerts"}
        </button>
        <button className={button} disabled={busy} onClick={() => void disable()}>
          {ar ? "إيقاف إشعارات الجهاز" : "Disable device alerts"}
        </button>
      </div>
      {status && (
        <p role="status" className="text-sm">
          {status === "enabled"
            ? ar
              ? "تم تسجيل الجهاز"
              : "Device registered"
            : status === "disabled"
              ? ar
                ? "تم الإيقاف"
                : "Disabled"
              : status === "unsupported"
                ? ar
                  ? "المتصفح لا يدعم الإشعارات"
                  : "Browser does not support push"
                : ar
                  ? "تعذر تغيير إعداد الإشعارات"
                  : "Unable to change device alerts"}
        </p>
      )}
    </section>
  );
}
