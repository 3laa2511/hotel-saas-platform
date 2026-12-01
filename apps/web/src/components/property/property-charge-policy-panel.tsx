import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { QuoteChargeRule } from "@/fixtures/revenue-management";
import { getCurrencyMetadata, parseMoneyToMinorUnits } from "@/fixtures/money";
import { usePropertyChargePolicies } from "@/providers/property-charge-policy-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

type ChargeKind = QuoteChargeRule["kind"];
type DraftCharge = { id: string; label: string; kind: ChargeKind; amount: string };

export function PropertyChargePolicyPanel({ propertyId }: { propertyId: string }) {
  const { locale } = usePreferences();
  const { property } = useWorkspace();
  const currency = property?.currency ?? "";
  const currencyMetadata = getCurrencyMetadata(currency);
  const currencyStep = currencyMetadata ? String(1 / 10 ** currencyMetadata.minorUnitExponent) : "1";
  const ar = locale === "ar";
  const { getPolicy, savePolicy } = usePropertyChargePolicies();
  const policy = getPolicy(propertyId);
  const currencyMismatch = Boolean(policy && policy.currency !== currency);
  const [taxes, setTaxes] = useState<DraftCharge[]>([]);
  const [fees, setFees] = useState<DraftCharge[]>([]);
  const [taxesConfigured, setTaxesConfigured] = useState(false);
  const [feesConfigured, setFeesConfigured] = useState(false);
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const current = getPolicy(propertyId);
    setTaxes((current?.taxes ?? []).map(toDraft));
    setFees((current?.fees ?? []).map(toDraft));
    setTaxesConfigured(current?.taxes !== null && current?.taxes !== undefined);
    setFeesConfigured(current?.fees !== null && current?.fees !== undefined);
    setErrors([]);
    setNotice("");
  }, [getPolicy, propertyId, currency]);

  const add = (kind: "tax" | "fee") => {
    const next: DraftCharge = { id: (kind === "tax" ? "TAX-" : "FEE-") + crypto.randomUUID(), label: "", kind: "percentage", amount: "" };
    if (kind === "tax") setTaxes((items) => [...items, next]);
    else setFees((items) => [...items, next]);
  };
  const update = (kind: "tax" | "fee", id: string, patch: Partial<DraftCharge>) => {
    const setter = kind === "tax" ? setTaxes : setFees;
    setter((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };
  const remove = (kind: "tax" | "fee", id: string) => {
    const setter = kind === "tax" ? setTaxes : setFees;
    setter((items) => items.filter((item) => item.id !== id));
  };
  const parse = (items: DraftCharge[], prefix: string): { values: QuoteChargeRule[]; errors: string[] } => {
    const found: string[] = [];
    const values = items.map((item) => {
      const amount = item.kind === "percentage" ? Number(item.amount) : parseMoneyToMinorUnits(item.amount, currency) ?? Number.NaN;
      if (!item.label.trim()) found.push(prefix + (ar ? ": الاسم مطلوب" : ": label is required"));
      if (item.amount.trim() === "" || !Number.isSafeInteger(amount) || amount < 0) found.push(prefix + (ar ? ": أدخل قيمة صحيحة حسب دقة العملة أو نقاط الأساس" : ": enter an amount valid for the currency precision or basis points"));
      if (item.kind === "percentage" && amount > 10000) found.push(prefix + (ar ? ": النسبة لا تتجاوز 100%" : ": percentage cannot exceed 100%"));
      return { id: item.id, label: item.label.trim(), kind: item.kind, amount };
    });
    return { values, errors: found };
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedTaxes = parse(taxes, ar ? "ضريبة" : "Tax");
    const parsedFees = parse(fees, ar ? "رسم" : "Fee");
    const nextErrors = [...(!currencyMetadata ? [ar ? "عملة العقار غير محددة أو غير مدعومة." : "Property currency is missing or unsupported."] : []), ...(currencyMismatch ? [ar ? "عملة السياسة المحفوظة مختلفة عن عملة العقار؛ لا يتم التحويل تلقائيًا." : "Saved policy currency differs from the property currency; no automatic conversion is allowed."] : []), ...(!taxesConfigured ? [ar ? "حدد حالة الضرائب أولًا." : "Set the tax policy state."] : []), ...(!feesConfigured ? [ar ? "حدد حالة الرسوم أولًا." : "Set the fee policy state."] : []), ...parsedTaxes.errors, ...parsedFees.errors];
    setErrors(nextErrors);
    if (nextErrors.length) return;
    savePolicy({ propertyId, currency, taxes: taxesConfigured ? parsedTaxes.values : null, fees: feesConfigured ? parsedFees.values : null, updatedAt: new Date().toISOString() });
    setNotice(ar ? "تم حفظ إعداد الضرائب والرسوم في المعاينة المحلية، وسيظهر أثرها في صفحة الحجز." : "Tax and fee policy saved in local preview and will flow into the booking quote.");
  };
  const input = "h-9 min-w-0 rounded-md border bg-background px-2 text-sm";
  const section = (kind: "tax" | "fee", items: DraftCharge[], configured: boolean, setConfigured: (value: boolean) => void) => (
    <div className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{kind === "tax" ? (ar ? "الضرائب" : "Taxes") : (ar ? "الرسوم" : "Fees")}</h3>
        <select className={input} value={configured ? "configured" : "unset"} onChange={(event) => setConfigured(event.target.value === "configured")}>
          <option value="unset">{ar ? "لم يتم الإعداد" : "Not configured"}</option>
          <option value="configured">{ar ? "تم الإعداد" : "Configured"}</option>
        </select>
      </div>
      {configured && <p className="text-xs text-muted-foreground">{ar ? "يمكنك ترك القائمة فارغة لتأكيد عدم وجود " : "Leave the list empty to explicitly confirm no "}{kind === "tax" ? (ar ? "ضرائب" : "taxes") : (ar ? "رسوم" : "fees")}.</p>}
      {configured && items.map((item) => <div key={item.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_150px_120px_auto]">
        <input aria-label={ar ? "اسم البند" : "Charge label"} className={input} value={item.label} onChange={(event) => update(kind, item.id, { label: event.target.value })} placeholder={ar ? "اسم البند" : "Charge label"} />
        <select aria-label={ar ? "طريقة الحساب" : "Calculation method"} className={input} value={item.kind} onChange={(event) => update(kind, item.id, { kind: event.target.value as ChargeKind })}>
          <option value="percentage">{ar ? "نسبة مئوية" : "Percentage"}</option>
          <option value="fixedPerNight">{ar ? "مبلغ لكل ليلة (" + (currency || "—") + ")" : "Fixed per night (" + (currency || "—") + ")"}</option>
          <option value="fixedPerStay">{ar ? "مبلغ لكل إقامة (" + (currency || "—") + ")" : "Fixed per stay (" + (currency || "—") + ")"}</option>
        </select>
        <input aria-label={ar ? "القيمة" : "Amount"} type="number" min="0" step={item.kind === "percentage" ? "1" : currencyStep} className={input} value={item.amount} onChange={(event) => update(kind, item.id, { amount: event.target.value })} placeholder={item.kind === "percentage" ? (ar ? "نقاط أساس: 1400 = 14%" : "Basis points: 1400 = 14%") : (ar ? "بالعملة " + currency : "Amount in " + currency)} />
        <button type="button" onClick={() => remove(kind, item.id)} className="inline-flex h-9 items-center justify-center rounded-md border px-2 text-muted-foreground hover:text-destructive" aria-label={ar ? "حذف البند" : "Remove charge"}><Trash2 className="size-4" /></button>
      </div>)}
      {configured && <button type="button" onClick={() => add(kind)} className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Plus className="size-3.5" />{ar ? "إضافة بند" : "Add charge"}</button>}
    </div>
  );
  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <div><h2 className="font-semibold">{ar ? "سياسة الضرائب والرسوم للعقار" : "Property tax & fee policy"}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "الإعداد ده مشترك مع محرك تسعير الحجز. لا توجد نسب أو رسوم افتراضية. اختر «تم الإعداد» مع قائمة فارغة فقط لو أكدت صراحة عدم وجود بنود." : "This shared configuration feeds the booking quote engine. No rates or fees are assumed. Select Configured with an empty list only when you explicitly confirm none apply."}</p></div>
    <form onSubmit={submit} className="space-y-3">
      {section("tax", taxes, taxesConfigured, setTaxesConfigured)}
      {section("fee", fees, feesConfigured, setFeesConfigured)}
      {errors.length > 0 && <p role="alert" className="rounded-md border border-destructive/30 p-2 text-xs text-destructive">{errors.join(" · ")}</p>}
      <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{ar ? "حفظ سياسة العقار محليًا" : "Save property policy locally"}</button>
    </form>
    {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">{notice}</p>}
    <p className="text-[11px] text-muted-foreground">{ar ? "عملة العقار هي " + (currency || "غير محددة") + ". المبالغ الثابتة تستخدم أصغر وحدة للعملة، والنسب بنقاط الأساس (100 = 1%). البيانات لا تزال داخل الذاكرة المحلية للمعاينة." : "The property currency is " + (currency || "not configured") + ". Fixed amounts use the currency minor unit; percentages use basis points (100 = 1%). This remains in-memory preview data."}</p>
  </section>;
}
function toDraft(rule: QuoteChargeRule): DraftCharge { return { ...rule, amount: String(rule.amount) }; }
