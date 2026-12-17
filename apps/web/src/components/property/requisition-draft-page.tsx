import { useState, useRef, type FormEvent } from "react";
import { z } from "zod";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { authenticate, endSession } from "@/services/live-workspace";
import { requisitionCommand, requisitionScopes, requisitionList, requisitionReceipt, requisitionHistory, requisitionPayload, type RequisitionCommand, type RequisitionPayload } from "@/lib/requisition-draft";

async function call(token: string, command: RequisitionCommand) {
  const response = await fetch("/api/procurement/requisitions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(requisitionCommand.parse(command)), cache: "no-store", redirect: "error",
  });
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
type Scope = z.infer<typeof requisitionScopes>["scopes"][number];
type Row = z.infer<typeof requisitionList>["items"][number];
type History = z.infer<typeof requisitionHistory>["history"];
const blank = (): RequisitionPayload => ({ costCenterId: "", requiredBy: "", priority: "normal", deliveryLocation: "", justification: "", lines: [{ itemId: "", unitId: "", quantity: 1, estimatedUnitCostMinor: 0 }] });
const inputClass = "w-full min-w-0 rounded-md border bg-background p-2";
const buttonClass = "rounded-md border bg-card px-3 py-2 disabled:opacity-50";
export function RequisitionDraftPage() {
  const { locale } = usePreferences();
  const { token, setToken, setSession, setChoices, setSelected, setManager } = useWorkforceSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const ar = locale === "ar";
  const t = (en: string, a: string) => ar ? a : en;
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    e.currentTarget.reset();
    setBusy(true); setError(false);
    try {
      const auth = await authenticate(String(data.get("email")), String(data.get("password")));
      setToken(auth.token);
    } catch { setError(true); } finally { setBusy(false); }
  }
  async function logout() {
    if (!token || busy) return;
    setBusy(true); setError(false);
    try { await endSession(token); setToken(null); setSession(null); setChoices(null); setSelected(""); setManager(false); }
    catch { setError(true); } finally { setBusy(false); }
  }
  return <section className="space-y-4">
    <h1 className="text-xl font-semibold">{t("Purchase requisition drafts", "مسودات طلبات الشراء")}</h1>
    <p className="rounded-md border p-3 text-sm">{t("Development slice: master references are unverified. Submission, approval, budget reservation and orders are disabled until integration.", "مرحلة تطوير: مراجع الأصناف ومراكز التكلفة غير معتمدة. الإرسال والموافقة وحجز الميزانية وأوامر الشراء مغلقة حتى التكامل.")}</p>
    {error && <p role="alert">{t("Authentication operation failed.", "تعذرت عملية المصادقة.")}</p>}
    {token ? <><button className={buttonClass} disabled={busy} onClick={() => void logout()}>{t("Sign out", "تسجيل الخروج")}</button><DraftWorkspace key={token} token={token} ar={ar} /></> :
    <form className="grid max-w-md gap-3" onSubmit={login}>
      <label>{t("Work email", "البريد الوظيفي")}<input name="email" type="email" required className={inputClass} /></label>
      <label>{t("Password", "كلمة المرور")}<input name="password" type="password" required className={inputClass} /></label>
      <button className={buttonClass} disabled={busy}>{t("Sign in", "تسجيل الدخول")}</button>
    </form>}
  </section>;
}
function DraftWorkspace({ token, ar }: { token: string; ar: boolean }) {
  const [scopes, setScopes] = useState<Scope[]>([]);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const t = (en: string, a: string) => ar ? a : en;
  const scope = scopes.find((s) => s.department_id === choice);
  async function load() {
    if (busy) return;
    setBusy(true); setError(false); setScopes([]); setChoice("");
    try { setScopes(requisitionScopes.parse(await call(token, { action: "scopes" })).scopes); }
    catch { setError(true); } finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <button className={buttonClass} disabled={busy} onClick={() => void load()}>{t("Load authorized departments", "تحميل الأقسام المصرح بها")}</button>
    {error && <p role="alert">{t("Could not load departments. The database candidate may not be installed.", "تعذر تحميل الأقسام. قد لا تكون قاعدة البيانات مهيأة بعد.")}</p>}
    <label className="block">{t("Hotel / department", "الفندق / القسم")}
      <select className={inputClass} value={choice} onChange={(e) => setChoice(e.target.value)}>
        <option value="">{t("Select", "اختر")}</option>{scopes.map((s) => <option key={s.department_id} value={s.department_id}>{s.property_name} — {s.department_name} ({s.currency})</option>)}
      </select>
    </label>
    {scope && <DraftEditor key={scope.department_id} token={token} scope={scope} ar={ar} />}
  </div>;
}
function DraftEditor({ token, scope, ar }: { token: string; scope: Scope; ar: boolean }) {
  const context = { companyId: scope.company_id, propertyId: scope.property_id, departmentId: scope.department_id };
  const [rows, setRows] = useState<Row[]>([]);
  const [history, setHistory] = useState<History>([]);
  const [payload, setPayload] = useState<RequisitionPayload>(blank);
  const [editing, setEditing] = useState<Row | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"saved" | "failed" | "invalid" | null>(null);
  const pending = useRef<{ signature: string; id: string } | null>(null);
  const t = (en: string, a: string) => ar ? a : en;
  async function reload() {
    const data = requisitionList.parse(await call(token, { ...context, action: "list" }));
    if (data.companyId !== context.companyId || data.propertyId !== context.propertyId || data.departmentId !== context.departmentId) throw Error("scope");
    setRows(data.items);
  }
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setNotice(null);
    try { await task(); } catch { setRows([]); setHistory([]); setNotice("failed"); } finally { setBusy(false); }
  }
  function keyFor(command: unknown) {
    const signature = JSON.stringify(command);
    if (pending.current?.signature !== signature) pending.current = { signature, id: crypto.randomUUID() };
    return pending.current.id;
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    const parsed = requisitionPayload.safeParse(payload);
    if (!parsed.success) { setNotice("invalid"); return; }
    const base = editing
      ? { ...context, action: "edit" as const, itemId: editing.id, version: editing.version, payload: parsed.data }
      : { ...context, action: "create" as const, payload: parsed.data };
    await run(async () => {
      requisitionReceipt.parse(await call(token, { ...base, requestId: keyFor(base) }));
      pending.current = null; setEditing(null); setPayload(blank()); await reload(); setNotice("saved");
    });
  }
  async function cancel(row: Row) {
    if (!reason.trim()) { setNotice("invalid"); return; }
    const base = { ...context, action: "cancel" as const, itemId: row.id, version: row.version, reason: reason.trim() };
    await run(async () => {
      requisitionReceipt.parse(await call(token, { ...base, requestId: keyFor(base) }));
      pending.current = null; setReason(""); setEditing(null); setPayload(blank()); await reload(); setNotice("saved");
    });
  }
  return <div className="space-y-4">
    <button disabled={busy} className={buttonClass} onClick={() => void run(reload)}>{t("Refresh my drafts", "تحديث مسوداتي")}</button>
    {notice && <p role="status">{notice === "saved" ? t("Saved", "تم الحفظ") : notice === "invalid" ? t("Check the fields.", "راجع الحقول.") : t("Operation not confirmed. Refresh before changing the request; identical retry is safe in this session.", "لم يتم تأكيد العملية. حدّث البيانات قبل تغيير الطلب؛ يمكن إعادة نفس العملية في هذه الجلسة.")}</p>}
    <form className="grid gap-3 rounded-lg border p-4" onSubmit={save}>
      <h2 className="font-semibold">{editing ? t("Edit draft", "تعديل المسودة") : t("New draft", "مسودة جديدة")}</h2>
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        <label>{t("Cost centre reference (UUID)", "معرّف مركز التكلفة")}<input className={inputClass} required value={payload.costCenterId} onChange={(e) => setPayload({ ...payload, costCenterId: e.target.value })} /></label>
        <label>{t("Required by", "تاريخ الاحتياج")}<input className={inputClass} type="date" required value={payload.requiredBy} onChange={(e) => setPayload({ ...payload, requiredBy: e.target.value })} /></label>
        <label>{t("Priority", "الأولوية")}<select className={inputClass} value={payload.priority} onChange={(e) => setPayload({ ...payload, priority: e.target.value as RequisitionPayload["priority"] })}><option value="normal">{t("Normal", "عادية")}</option><option value="high">{t("High", "مرتفعة")}</option><option value="urgent">{t("Urgent", "عاجلة")}</option></select></label>
        <label>{t("Delivery location", "مكان التسليم")}<input className={inputClass} required maxLength={200} value={payload.deliveryLocation} onChange={(e) => setPayload({ ...payload, deliveryLocation: e.target.value })} /></label>
        <label>{t("Justification", "مبرر الطلب")}<input className={inputClass} required maxLength={500} value={payload.justification} onChange={(e) => setPayload({ ...payload, justification: e.target.value })} /></label>
        {payload.lines.map((line, index) => <div key={index} className="grid gap-2 rounded-md border p-3">
          {(["itemId", "unitId", "quantity", "estimatedUnitCostMinor"] as const).map((field) => <label key={field}>{({ itemId: t("Item reference (UUID)", "معرّف الصنف"), unitId: t("Unit reference (UUID)", "معرّف الوحدة"), quantity: t("Quantity", "الكمية"), estimatedUnitCostMinor: t("Estimated unit cost (minor units)", "تكلفة الوحدة التقديرية بأصغر وحدة نقدية") })[field]}<input required className={inputClass} type={field === "quantity" || field === "estimatedUnitCostMinor" ? "number" : "text"} value={line[field]} onChange={(e) => setPayload({ ...payload, lines: payload.lines.map((l, i) => i === index ? { ...l, [field]: field === "quantity" || field === "estimatedUnitCostMinor" ? e.target.valueAsNumber : e.target.value } : l) })} /></label>)}
          <button type="button" className={buttonClass} disabled={payload.lines.length === 1} onClick={() => setPayload({ ...payload, lines: payload.lines.filter((_, i) => i !== index) })}>{t("Remove line", "حذف بند")}</button>
        </div>)}
        <button type="button" className={buttonClass} disabled={payload.lines.length >= 20} onClick={() => setPayload({ ...payload, lines: [...payload.lines, ...blank().lines] })}>{t("Add line", "إضافة بند")}</button>
        <button className={buttonClass}>{t("Save draft", "حفظ المسودة")}</button>
        <button type="button" className={buttonClass} onClick={() => { setEditing(null); setPayload(blank()); }}>{t("Clear form", "تفريغ النموذج")}</button>
      </fieldset>
    </form>
    <label>{t("Cancellation reason", "سبب الإلغاء")}<input className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
    {rows.map((row) => <article key={row.id} className="space-y-2 rounded-lg border p-3">
      <p className="break-all font-medium">{row.id} — {row.status === "draft" ? t("Draft", "مسودة") : t("Cancelled", "ملغاة")} — v{row.version}</p>
      <p>{row.payload.justification} · {row.payload.requiredBy} · {row.currency}</p>
      <div className="flex flex-wrap gap-2">
        {row.status === "draft" && <><button disabled={busy} className={buttonClass} onClick={() => { setEditing(row); setPayload(row.payload); }}>{t("Edit", "تعديل")}</button><button disabled={busy} className={buttonClass} onClick={() => void cancel(row)}>{t("Cancel draft", "إلغاء المسودة")}</button></>}
        <button disabled={busy} className={buttonClass} onClick={() => void run(async () => { const data = requisitionHistory.parse(await call(token, { ...context, action: "history", itemId: row.id })); if (data.id !== row.id) throw Error("scope"); setHistory(data.history); })}>{t("History", "السجل")}</button>
      </div>
    </article>)}
    {history.length > 0 && <section className="rounded-md border p-3"><h2>{t("Selected request history", "سجل الطلب المحدد")}</h2>{history.map((event) => <p key={event.version}>v{event.version} · {event.operation} · {event.occurred_at} · {event.snapshot.reason ?? event.snapshot.payload.justification}</p>)}</section>}
  </div>;
}
