import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import { documentKinds, type CommercialCommand, type CommercialResult, type CommercialProfile } from "@/lib/supplier-commercial";
import { supplierCommercial, selection, WorkspaceError } from "@/services/live-workspace";
import type { Hotel } from "@/lib/live-workspace";

const empty: CommercialProfile = {
  registration: "", tax: "", address: "", email: "", phone: "", terms: "", currency: "SAR",
  documents: [{ kind: "licence", reference: "", expires: "" }],
};
export function SupplierCommercial({ token, hotel, itemId, onExpire }: {
  token: string; hotel: Hotel; itemId: string; onExpire: () => void;
}) {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [result, setResult] = useState<CommercialResult | null>(null);
  const [draft, setDraft] = useState<CommercialProfile>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const retry = useRef<{ signature: string; id: string } | null>(null);
  const scope = { ...selection(hotel), itemId };
  async function run(action: CommercialCommand["action"]) {
    if (busy || (action !== "commercialRead" && !result)) return;
    setBusy(true);
    setError("");
    try {
      let command: CommercialCommand;
      if (action === "commercialRead") command = { ...scope, action };
      else {
        const common = { ...scope, version: result!.version, reason: reason.trim() };
        const signature = JSON.stringify({ ...common, action, ...(action === "commercialSubmit" ? { profile: draft } : {}) });
        if (retry.current?.signature !== signature) retry.current = { signature, id: crypto.randomUUID() };
        const args = { ...common, requestId: retry.current.id };
        command = action === "commercialSubmit" ? { ...args, action, profile: draft } : { ...args, action };
      }
      const next = await supplierCommercial(token, command);
      setResult(next);
      setDraft(next.profile ?? empty);
      setReason("");
      retry.current = null;
    } catch (e) {
      if (e instanceof WorkspaceError && e.code === "expired") onExpire();
      else {
        if (e instanceof WorkspaceError && e.code === "denied") setResult(null);
        setError(tr("Request failed. Refresh before changing a decision; retry unchanged if the result is uncertain.", "تعذر تنفيذ الطلب. حدّث البيانات قبل تغيير القرار، أو أعد نفس الطلب إذا كانت النتيجة غير مؤكدة."));
      }
    } finally { setBusy(false); }
  }
  const labels = {
    registration: tr("Commercial registration", "السجل التجاري"),
    tax: tr("Tax reference (optional)", "الرقم الضريبي (اختياري)"),
    address: tr("Business address", "عنوان المنشأة"),
    email: tr("Email", "البريد الإلكتروني"),
    phone: tr("Phone", "الهاتف"),
    terms: tr("Payment terms", "شروط الدفع"),
    currency: tr("Currency code", "رمز العملة"),
  };
  const statuses = {
    missing: tr("Missing", "غير مكتمل"), pending: tr("Pending review", "بانتظار المراجعة"),
    approved: tr("Approved", "معتمد"), returned: tr("Returned", "معاد للتصحيح"),
  };
  const kinds = { contract: tr("Contract", "عقد"), licence: tr("Licence", "ترخيص"), insurance: tr("Insurance", "تأمين"), certificate: tr("Certificate", "شهادة"), other: tr("Other", "أخرى") };
  const editable = result && result.status !== "pending";
  function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); void run("commercialSubmit"); }
  return (
    <section className="space-y-3 border-t pt-3 text-sm" data-testid="supplier-commercial">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-semibold">{tr("Commercial qualification", "التأهيل التجاري")}</h4>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void run("commercialRead")}>
          {tr("Load / refresh", "عرض / تحديث")}
        </Button>
      </div>
      <p>{tr("Intake verification alone does not authorize purchases. File uploads are disabled.", "التحقق الأولي وحده لا يجيز الشراء. رفع الملفات مغلق.")}</p>
      {error && <p role="alert">{error}</p>}
      {result && <>
        <p role="status">{statuses[result.status]} · {result.eligible ? tr("Eligible for this hotel", "مؤهل لهذا الفندق") : tr("Not eligible for this hotel", "غير مؤهل لهذا الفندق")}</p>
        <form className="space-y-3" onSubmit={submit}>
          <fieldset disabled={busy || !editable} className="grid min-w-0 gap-2 sm:grid-cols-2">
            {Object.entries(labels).map(([key, label]) => {
              const field = key as keyof typeof labels;
              return <label key={key} className="grid min-w-0 gap-1">{label}
                <Input dir="auto" required={field !== "tax"} type={field === "email" ? "email" : "text"}
                  maxLength={field === "currency" ? 3 : field === "address" || field === "terms" ? 500 : 160}
                  value={draft[field]} onChange={(e) => setDraft((old) => ({ ...old, [field]: e.target.value }))} />
              </label>;
            })}
          </fieldset>
          <fieldset disabled={busy || !editable} className="space-y-2">
            <legend>{tr("Document metadata only", "بيانات المستندات الوصفية فقط")}</legend>
            {draft.documents.map((doc, index) => <div key={index} className="grid min-w-0 gap-2 rounded border p-2 sm:grid-cols-2">
              <label className="grid gap-1">{tr("Type", "النوع")}
                <select className="rounded border bg-background p-2" value={doc.kind}
                  onChange={(e) => setDraft((old) => ({ ...old, documents: old.documents.map((d, i) => i === index ? { ...d, kind: e.target.value as typeof doc.kind } : d) }))}>
                  {documentKinds.map((kind) => <option key={kind} value={kind}>{kinds[kind]}</option>)}
                </select>
              </label>
              <label className="grid gap-1">{tr("Reference (not a URL)", "المرجع (ليس رابطًا)")}
                <Input required maxLength={160} dir="auto" value={doc.reference} onChange={(e) => setDraft((old) => ({ ...old, documents: old.documents.map((d, i) => i === index ? { ...d, reference: e.target.value } : d) }))} />
              </label>
              <label className="grid gap-1">{tr("Expiry", "الانتهاء")}
                <Input required type="date" value={doc.expires} onChange={(e) => setDraft((old) => ({ ...old, documents: old.documents.map((d, i) => i === index ? { ...d, expires: e.target.value } : d) }))} />
              </label>
              {editable && draft.documents.length > 1 && <Button type="button" variant="outline" onClick={() => setDraft((old) => ({ ...old, documents: old.documents.filter((_, i) => i !== index) }))}>{tr("Remove", "حذف")}</Button>}
            </div>)}
            {editable && draft.documents.length < 10 && <Button type="button" variant="outline" onClick={() => setDraft((old) => ({ ...old, documents: [...old.documents, { kind: "contract", reference: "", expires: "" }] }))}>{tr("Add document", "إضافة مستند")}</Button>}
          </fieldset>
          {(editable || result.canReview) && <label className="grid gap-1">{tr("Decision reason", "سبب القرار")}
            <Input required dir="auto" maxLength={500} disabled={busy} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>}
          {editable && <Button type="submit" disabled={busy || !reason.trim()}>{tr("Submit for independent review", "إرسال للمراجعة المستقلة")}</Button>}
          {result.canReview && <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy || !reason.trim()} onClick={() => void run("commercialApprove")}>{tr("Approve", "اعتماد")}</Button>
            <Button type="button" variant="outline" disabled={busy || !reason.trim()} onClick={() => void run("commercialReturn")}>{tr("Return", "إعادة للتصحيح")}</Button>
          </div>}
        </form>
        <details><summary>{tr("Latest commercial audit events", "أحدث عمليات التدقيق التجاري")}</summary>
          {result.history.map((event) => <p key={event.version} className="break-all py-1"><bdi>{event.version} · {event.operation === "submit" ? tr("Submitted", "إرسال") : event.operation === "approve" ? tr("Approved", "اعتماد") : tr("Returned", "إعادة")} · {event.actor_id} · {event.occurred_at} · {event.reason}</bdi></p>)}
        </details>
      </>}
    </section>
  );
}
