import { Showcase } from "../customer/showcase";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { formatMinorUnits } from "@/services/money";
import { Gift } from "lucide-react";
type Scope = { companyId: string; propertyId: string };
const catalogSchema = z.object({
  plans: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      currency: z.string(),
      nightly_minor: z.number(),
      valid_from: z.string(),
      valid_to: z.string(),
    }),
  ),
  offers: z.array(
    z.object({
      id: z.string().uuid(),
      rate_plan_id: z.string().uuid(),
      title: z.string(),
      description: z.string(),
      discount_bps: z.number(),
      ends_at: z.string(),
      withdrawn_at: z.string().nullable(),
    }),
  ),
  subscribers: z.number().int().nonnegative(),
});
type Catalog = z.infer<typeof catalogSchema>;
type Publish = {
  action: "publish";
  planId: string;
  offerId: string;
  title: string;
  description: string;
  discountBps: number;
  endsAt: string;
};
const button = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field = "min-w-0 rounded-md border bg-background p-2 text-sm";
export function StaffOfferConsole({
  scope,
  token,
  ar,
}: {
  scope: Scope;
  token: string;
  ar: boolean;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [message, setMessage] = useState<"idle" | "failed" | "denied" | "published" | "withdrawn">(
    "idle",
  );
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState<Publish | null>(null);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  async function call(action: Record<string, string | number>, signal?: AbortSignal) {
    const response = await fetch("/api/staff/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...scope, ...action }),
      cache: "no-store",
      ...(signal ? { signal } : {}),
    });
    if (response.status === 403 || response.status === 401) throw new Error("denied");
    if (!response.ok) throw new Error("failed");
    return response.json() as Promise<unknown>;
  }
  useEffect(() => {
    const controller = new AbortController();
    void call({ action: "catalog" }, controller.signal)
      .then((raw) => {
        if (!controller.signal.aborted)
          setCatalog(z.object({ catalog: catalogSchema }).parse(raw).catalog);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCatalog(null);
          setMessage(error instanceof Error && error.message === "denied" ? "denied" : "failed");
        }
      });
    return () => controller.abort();
    // Scoped token and revision define the loaded catalog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId, scope.propertyId, token, revision]);
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || draft) return;
    const data = new FormData(event.currentTarget);
    const percent = Number(data.get("discount")),
      end = new Date(String(data.get("endsAt") ?? ""));
    if (
      !Number.isFinite(percent) ||
      percent < 0.01 ||
      percent > 90 ||
      !Number.isFinite(end.getTime()) ||
      end.getTime() <= Date.now()
    ) {
      setMessage("failed");
      return;
    }
    setDraft({
      action: "publish",
      planId: String(data.get("plan") ?? ""),
      offerId: crypto.randomUUID(),
      title: String(data.get("title") ?? "").trim(),
      description: String(data.get("description") ?? "").trim(),
      discountBps: Math.round(percent * 100),
      endsAt: end.toISOString(),
    });
  }
  async function publish() {
    if (!draft || busy) return;
    setBusy(true);
    setMessage("idle");
    try {
      const result = z.object({ offerId: z.string().uuid() }).parse(await call(draft));
      if (result.offerId !== draft.offerId) throw new Error("failed");
      setDraft(null);
      setMessage("published");
      setRevision((v) => v + 1);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "denied" ? "denied" : "failed");
    } finally {
      setBusy(false);
    }
  }
  async function withdraw(id: string) {
    if (busy) return;
    setBusy(true);
    setMessage("idle");
    try {
      z.object({ ok: z.literal(true) }).parse(await call({ action: "withdraw", offerId: id }));
      setWithdrawId(null);
      setMessage("withdrawn");
      setRevision((v) => v + 1);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "denied" ? "denied" : "failed");
    } finally {
      setBusy(false);
    }
  }
  const messages = {
    idle: "",
    failed: ar
      ? "تعذر تنفيذ الطلب أو تأكيد نتيجته. حدّث القائمة أو أعد محاولة نفس النشر."
      : "Request failed or outcome not confirmed. Refresh or retry the same publication.",
    denied: ar
      ? "إدارة العروض متاحة فقط لمدير الفندق أو الإيرادات المصرح له."
      : "Offers require authorized property or revenue management access.",
    published: ar
      ? "تم نشر العرض في مركز إشعارات المشتركين. الإرسال الخارجي يعتمد على تفعيل الخدمة."
      : "Offer published to subscriber inboxes. External delivery depends on service activation.",
    withdrawn: ar
      ? "تم سحب العرض دون تغيير أسعار الحجوزات السابقة."
      : "Offer withdrawn; historical booking prices are unchanged.",
  };
  const selected = catalog?.plans.find((x) => x.id === draft?.planId);
  return (
    <section
      className="space-y-3 rounded-xl border bg-card p-4"
      aria-label={ar ? "إدارة العروض الخاصة" : "Special offer management"}
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <Gift className="size-5 text-primary" />
        {ar ? "إدارة العروض الخاصة" : "Special offer management"}
      </h3>
      {message !== "idle" && (
        <p role="status" className="text-sm text-muted-foreground">
          {messages[message]}
        </p>
      )}
      <button className={button} disabled={busy} onClick={() => setRevision((v) => v + 1)}>
        {ar ? "تحديث العروض" : "Refresh offers"}
      </button>
      {catalog && (
        <>
          <p className="text-sm">
            {ar ? "عدد الحسابات المشتركة في عروض الفندق" : "Hotel offer subscribers"}:{" "}
            {catalog.subscribers}
          </p>
          {catalog.plans.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {ar ? "لا توجد خطة سعر نشطة معتمدة للنشر." : "No eligible active rate plan."}
            </p>
          ) : (
            <form onSubmit={prepare} className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                {ar ? "خطة السعر" : "Rate plan"}
                <select name="plan" required disabled={busy || !!draft} className={field}>
                  {catalog.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.currency}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                {ar ? "عنوان العرض" : "Offer title"}
                <input
                  name="title"
                  required
                  maxLength={120}
                  disabled={busy || !!draft}
                  className={field}
                />
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">
                {ar ? "التفاصيل" : "Description"}
                <textarea
                  name="description"
                  required
                  maxLength={1000}
                  disabled={busy || !!draft}
                  className={field}
                />
              </label>
              <label className="grid gap-1 text-sm">
                {ar ? "الخصم (%)" : "Discount (%)"}
                <input
                  name="discount"
                  type="number"
                  min="0.01"
                  max="90"
                  step="0.01"
                  required
                  disabled={busy || !!draft}
                  className={field}
                />
              </label>
              <label className="grid gap-1 text-sm">
                {ar ? "نهاية العرض (توقيت جهازك)" : "Expires (your device time)"}
                <input
                  name="endsAt"
                  type="datetime-local"
                  required
                  disabled={busy || !!draft}
                  className={field}
                />
              </label>
              <button
                type="submit"
                className={button + " sm:col-span-2"}
                disabled={busy || !!draft}
              >
                {ar ? "مراجعة العرض" : "Review offer"}
              </button>
            </form>
          )}
          {draft && (
            <div className="space-y-2 rounded-lg border p-3">
              <p className="font-medium">
                {draft.title} — {draft.discountBps / 100}%
              </p>
              {selected && (
                <p className="rounded-xl bg-teal-50 p-3 font-bold text-teal-900">
                  {ar
                    ? "الليلة بعد الخصم قبل أي ضريبة إضافية"
                    : "Nightly after discount before any additional tax"}{" "}
                  ·{" "}
                  {formatMinorUnits(
                    selected.nightly_minor -
                      Math.round((selected.nightly_minor * draft.discountBps) / 10000),
                    selected.currency,
                    ar ? "ar" : "en",
                  )}
                </p>
              )}
              <p className="text-sm">{draft.description}</p>
              <p className="text-xs">{new Date(draft.endsAt).toLocaleString(ar ? "ar" : "en")}</p>
              <p className="text-sm">
                {ar
                  ? "سيظهر العرض في دليل الفنادق عند تفعيل الحجز الإلكتروني. يُطبّق أفضل خصم متاح تلقائيًا."
                  : "Visible in the hotel directory when online booking is enabled. The best active discount applies automatically."}
              </p>
              <button className={button} disabled={busy} onClick={() => void publish()}>
                {ar ? "تأكيد نشر العرض" : "Confirm publication"}
              </button>
              <button className={button} disabled={busy} onClick={() => setDraft(null)}>
                {ar ? "إغلاق المراجعة" : "Close review"}
              </button>
            </div>
          )}
          {catalog.offers.map((o) => (
            <article key={o.id} className="space-y-2 rounded-lg border p-3">
              <p className="font-medium">
                {o.title} — {o.discount_bps / 100}%
              </p>
              <p className="text-sm">{o.description}</p>
              <p className="text-xs">
                {o.withdrawn_at
                  ? ar
                    ? "مسحوب"
                    : "Withdrawn"
                  : new Date(o.ends_at).getTime() <= Date.now()
                    ? ar
                      ? "منتهي"
                      : "Expired"
                    : ar
                      ? "منشور"
                      : "Published"}{" "}
                · {new Date(o.ends_at).toLocaleString(ar ? "ar" : "en")}
              </p>
              {!o.withdrawn_at &&
                (withdrawId === o.id ? (
                  <div className="flex flex-wrap gap-2">
                    <button className={button} disabled={busy} onClick={() => void withdraw(o.id)}>
                      {ar ? "تأكيد السحب" : "Confirm withdrawal"}
                    </button>
                    <button className={button} disabled={busy} onClick={() => setWithdrawId(null)}>
                      {ar ? "رجوع" : "Back"}
                    </button>
                  </div>
                ) : (
                  <button className={button} disabled={busy} onClick={() => setWithdrawId(o.id)}>
                    {ar ? "سحب العرض" : "Withdraw offer"}
                  </button>
                ))}
            </article>
          ))}
        </>
      )}
      <Showcase key={scope.propertyId + revision} ar={ar} scope={scope} token={token} />
    </section>
  );
}
