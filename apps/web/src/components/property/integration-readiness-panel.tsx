import { useState } from "react";
import { useIntegrationPreview } from "@/providers/integration-preview-provider";
import { PlugZap, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildIntegrationDraft, type IntegrationCategory, type IntegrationScope } from "@/services/integration-readiness";

export function IntegrationReadinessPanel(props: { locale: "ar" | "en"; propertyId: string; enabled: boolean }) {
  const ar = props.locale === "ar";
  const [category, setCategory] = useState<IntegrationCategory>("payment");
  const [providerName, setProviderName] = useState("");
  const [scope, setScope] = useState<IntegrationScope>(props.propertyId ? "property" : "company");
  const [endpointUrl, setEndpointUrl] = useState("");
  const [owner, setOwner] = useState("");
  const {drafts,setDrafts}=useIntegrationPreview();
  const [notice, setNotice] = useState("");
  if (!props.enabled) return null;
  const labels: Record<IntegrationCategory, string> = {
    payment: ar ? "بوابة دفع" : "Payment gateway",
    email_sms: ar ? "البريد والرسائل" : "Email & SMS",
    pos: ar ? "نقطة بيع" : "POS",
    door_access: ar ? "أقفال وأبواب" : "Door access",
    channel_manager: ar ? "مدير القنوات" : "Channel manager",
    accounting: ar ? "نظام محاسبي" : "Accounting",
    identity: ar ? "موفر هوية" : "Identity provider",
    ai_provider: ar ? "موفر ذكاء اصطناعي" : "AI provider",
  };
  const createDraft = () => {
    const result = buildIntegrationDraft({
      id: "INT-PREVIEW-" + crypto.randomUUID(), category, providerName, scope,
      ...(scope === "property" ? { propertyId: props.propertyId } : {}),
      endpointUrl, owner, createdAt: new Date().toISOString(), existing: drafts,
    });
    if (typeof result === "string") {
      const messages: Record<string, string> = {
        provider_required: ar ? "اسم الموفر مطلوب." : "Provider name is required.",
        owner_required: ar ? "مالك التكامل المسؤول مطلوب." : "An integration owner is required.",
        endpoint_invalid: ar ? "أدخل عنوان HTTPS صالحًا دون بيانات اعتماد أو query أو fragment." : "Enter a valid HTTPS URL without credentials, query strings or fragments.",
        property_scope_required: ar ? "حدد الفندق لنطاق العقار." : "A property is required for property scope.",
        duplicate_integration: ar ? "هذا الموفر مسجل بالفعل في النطاق نفسه." : "This provider is already registered in this scope.",
        timestamp_invalid: ar ? "توقيت المسودة غير صالح." : "Draft timestamp is invalid.",
      };
      setNotice(messages[result] ?? result); return;
    }
    setDrafts((items) => [result, ...items]);
    setProviderName(""); setEndpointUrl(""); setOwner("");
    setNotice(ar ? "تم حفظ مسودة تكامل محلية فقط؛ لم يتم الاتصال بالموفر." : "Local integration draft saved only; no provider connection was made.");
  };
  return <section data-testid="integration-workspace" className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 text-sm font-semibold"><PlugZap className="size-4"/>{ar ? "جاهزية التكاملات والذكاء الاصطناعي" : "Integrations & AI readiness"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "سجل موفرين ومسودات إعداد آمنة دون تخزين أسرار أو ادعاء اتصال." : "Provider registry and safe setup drafts without storing secrets or claiming connectivity."}</p></div><Badge variant="outline">{ar ? "غير متصل" : "Not connected"}</Badge></div>
    <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground"><ShieldAlert className="size-4 shrink-0"/>{ar ? "لا تدخل مفاتيح API أو كلمات مرور هنا. لا يوجد اختبار اتصال أو webhook أو إرسال فعلي. يجب حفظ الأسرار في خزنة الخادم وتطبيق التحقق والتوقيع والصلاحيات قبل التفعيل." : "Do not enter API keys or passwords here. No connection test, webhook or outbound action exists. Secrets must live in a server-side vault with verification, signing and authorization before activation."}</p>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <label className="space-y-1 text-xs"><span>{ar ? "نوع التكامل" : "Integration category"}</span><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={category} onChange={(event) => setCategory(event.target.value as IntegrationCategory)}>{Object.entries(labels).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="space-y-1 text-xs"><span>{ar ? "النطاق" : "Scope"}</span><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={scope} onChange={(event) => setScope(event.target.value as IntegrationScope)}><option value="property">{ar ? "فندق محدد" : "Property"}</option><option value="company">{ar ? "الشركة" : "Company"}</option></select></label>
      <label className="space-y-1 text-xs"><span>{ar ? "اسم الموفر" : "Provider name"}</span><Input value={providerName} onChange={(event) => setProviderName(event.target.value)} /></label>
      <label className="space-y-1 text-xs sm:col-span-2"><span>{ar ? "عنوان API الأساسي (HTTPS)" : "Base API endpoint (HTTPS)"}</span><Input value={endpointUrl} onChange={(event) => setEndpointUrl(event.target.value)} placeholder="https://api.provider.example/v1" /></label>
      <label className="space-y-1 text-xs"><span>{ar ? "مالك التكامل" : "Integration owner"}</span><Input value={owner} onChange={(event) => setOwner(event.target.value)} /></label>
    </div>
    <Button size="sm" onClick={createDraft} disabled={!providerName.trim() || !endpointUrl.trim() || !owner.trim()}>{ar ? "حفظ مسودة التكامل" : "Save integration draft"}</Button>
    {drafts.length > 0 && <div className="space-y-2"><h3 className="text-sm font-medium">{ar ? "سجل التكاملات التجريبي" : "Integration registry preview"}</h3>{drafts.map((draft) => <article key={draft.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="text-sm font-medium">{labels[draft.category]} · {draft.providerName}</p><p className="text-xs text-muted-foreground">{draft.scope === "property" ? (ar ? "الفندق: " : "Property: ") + draft.propertyId : (ar ? "نطاق الشركة" : "Company scope")} · {draft.endpointUrl} · {draft.owner}</p></div><Badge variant="outline">{ar ? "مسودة — غير متصل" : "Draft — not connected"}</Badge></article>)}</div>}
    {category === "ai_provider" && <p className="rounded-lg border p-3 text-xs text-muted-foreground">{ar ? "تسجيل موفر الذكاء الاصطناعي لا يفعّل أي مساعد أو تنبؤ. يلزم تحديد سياسة البيانات، حدود الوصول، التقييم، المراجعة البشرية وسجل الاستخدام قبل تشغيل أي نموذج." : "Registering an AI provider does not activate an assistant or forecast. Data policy, access boundaries, evaluation, human review and usage audit must be defined before any model runs."}</p>}
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-xs">{notice}</p>}
  </section>;
}
