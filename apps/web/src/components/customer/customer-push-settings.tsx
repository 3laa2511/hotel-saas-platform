import { useState } from "react";
import { z } from "zod";
type Scope = { companyId: string; propertyId: string };
const button = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
async function api(scope: Scope, token: string, action: Record<string, string | boolean>) {
  const response = await fetch("/api/customer/push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...scope, ...action }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("push_unavailable");
  return response.json() as Promise<unknown>;
}
async function registration() {
  if (!("serviceWorker" in navigator)) return undefined;
  const r = await navigator.serviceWorker.getRegistration("/book");
  if (!r) return undefined;
  const script = r.active?.scriptURL ?? r.installing?.scriptURL ?? r.waiting?.scriptURL;
  return script && new URL(script).pathname === "/hotel-push-sw.js" ? r : undefined;
}
// Best-effort server disable and local unsubscribe; local removal also stops already queued pushes.
export async function disableLocalPush(scope: Scope | undefined, token: string) {
  const r = await registration();
  const sub = await r?.pushManager.getSubscription();
  if (!sub) return true;
  if (!scope && r?.active) {
    const q = new URL(r.active.scriptURL).searchParams;
    scope = { companyId: q.get("companyId") ?? "", propertyId: q.get("propertyId") ?? "" };
  }
  if (!scope) return sub.unsubscribe();
  let server = false;
  try {
    await api(scope, token, { action: "disable", endpoint: sub.endpoint });
    server = true;
  } catch {
    /* still unsubscribe locally */
  }
  try {
    return (await sub.unsubscribe()) || server;
  } catch {
    return server;
  }
}
export function CustomerPushSettings({
  scope,
  token,
  ar,
}: {
  scope: Scope;
  token: string;
  ar: boolean;
}) {
  const booking = false;
  const [offers, setOffers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"idle" | "enabled" | "disabled" | "failed" | "unsupported">(
    "idle",
  );
  async function enable() {
    if (busy || (!booking && !offers)) return;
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
      if ((await Notification.requestPermission()) !== "granted") throw new Error("permission");
      const config = z
        .object({ publicKey: z.string().regex(/^B[A-Za-z0-9_-]{86}$/) })
        .parse(await api(scope, token, { action: "config" }));
      const url = new URL("/hotel-push-sw.js", location.origin);
      url.searchParams.set("companyId", scope.companyId);
      url.searchParams.set("propertyId", scope.propertyId);
      const previous = await navigator.serviceWorker.getRegistration("/book");
      if (previous) {
        const oldScript =
          previous.active?.scriptURL ??
          previous.installing?.scriptURL ??
          previous.waiting?.scriptURL;
        if (!oldScript || new URL(oldScript).pathname !== url.pathname)
          throw new Error("registration_conflict");
        // Always replace previous device subscription so shared browsers never reuse another account's endpoint.
        const old = await previous.pushManager.getSubscription();
        if (old && !(await old.unsubscribe())) throw new Error("unsubscribe_failed");
        await previous.unregister();
      }
      const r = await navigator.serviceWorker.register(url.href, { scope: "/book" });
      // Wait for this registration, not an unrelated service worker controlling the page.
      const deadline = Date.now() + 10000;
      while (r.active?.state !== "activated" || r.active.scriptURL !== url.href) {
        if (Date.now() > deadline) throw new Error("activation_timeout");
        await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
      }
      sub = await r.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: config.publicKey,
      });
      await api(scope, token, { action: "register", endpoint: sub.endpoint, booking, offers });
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
      setStatus((await disableLocalPush(scope, token)) ? "disabled" : "failed");
    } catch {
      setStatus("failed");
    } finally {
      setBusy(false);
    }
  }
  const messages = {
    idle: "",
    enabled: ar ? "تم تسجيل هذا الجهاز للإشعارات." : "This device is registered for push.",
    disabled: ar ? "تم إيقاف إشعارات هذا الجهاز." : "Push disabled on this device.",
    failed: ar
      ? "تعذّر تفعيل أو إيقاف الخدمة. تحقق من الأذونات وإعدادات الفندق."
      : "Unable to change push settings. Check permissions and hotel configuration.",
    unsupported: ar
      ? "هذا المتصفح أو الجهاز لا يدعم الخدمة في الوضع الحالي."
      : "Push is not supported in this browser or mode.",
  };
  return (
    <section className="space-y-2 rounded-lg border p-3">
      <h3 className="font-medium">{ar ? "إشعارات الجهاز" : "Device notifications"}</h3>
      <p className="text-xs text-muted-foreground">
        {ar
          ? "اختياري. إشعار عام خارج الصفحة على الأجهزة المدعومة؛ فعّل متابعة عروض المنصة أيضًا، بحد أقصى إشعار تسويقي يوميًا. صلاحية التسجيل 30 يومًا، ويمكن إيقافه من هنا."
          : "Optional generic alerts outside the page on supported devices; also follow platform offers, one marketing alert per day at most. Registration lasts 30 days and can be disabled here."}
      </p>
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          checked={offers}
          disabled={busy}
          onChange={(e) => setOffers(e.target.checked)}
        />
        {ar ? "العروض الخاصة" : "Special offers"}
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          disabled={busy || (!booking && !offers)}
          onClick={() => void enable()}
        >
          {ar ? "تفعيل أو تحديث إشعارات الجهاز" : "Enable or renew device alerts"}
        </button>
        <button className={button} disabled={busy} onClick={() => void disable()}>
          {ar ? "إيقاف على هذا الجهاز" : "Disable on this device"}
        </button>
      </div>
      {status !== "idle" && (
        <p role="status" className="text-sm">
          {messages[status]}
        </p>
      )}
    </section>
  );
}
