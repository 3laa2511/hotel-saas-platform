import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, Building2, CircleAlert, Clock3, CreditCard, Plus, ReceiptText, ShieldCheck, Wallet, X } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { calculateFolioTotals, getPaymentPreviewStatus, sampleFolioCharges, sampleFolioPayments, validatePaymentPreview, type FolioPayment, type PaymentMethod, type PayerType } from "@/fixtures/folio-simulation";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

const methodLabels = {
  cash: { ar: "نقدي", en: "Cash" },
  card_pos: { ar: "بطاقة عبر ماكينة POS", en: "Card via POS terminal" },
  bank_transfer: { ar: "تحويل بنكي", en: "Bank transfer" },
  instapay_wallet: { ar: "إنستاباي / محفظة محلية", en: "Instapay / local wallet" },
} satisfies Record<PaymentMethod, { ar: string; en: string }>;

const categoryLabels = {
  room: { ar: "إقامة وغرف", en: "Room accommodation" },
  food_beverage: { ar: "أطعمة ومشروبات", en: "Food & beverage" },
  services: { ar: "خدمات", en: "Services" },
  fees: { ar: "رسوم", en: "Fees" },
  taxes: { ar: "ضرائب", en: "Taxes" },
  discount: { ar: "خصم", en: "Discount" },
};

export function FolioCashieringPage() {
  const { locale } = usePreferences();
  const { canAccess } = useWorkspace();
  const ar = locale === "ar";
  const [payments, setPayments] = useState<FolioPayment[]>([...sampleFolioPayments]);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [amount, setAmount] = useState("");
  const [payerType, setPayerType] = useState<PayerType>("guest");
  const [payerName, setPayerName] = useState("");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"error" | "success" | null>(null);
  const totals = useMemo(() => calculateFolioTotals(sampleFolioCharges, payments), [payments]);
  const money = (piasters: number) => new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(piasters / 100);
  const text = (value: { ar: string; en: string }) => value[locale];

  if (!canAccess("folios")) return <div className="panel"><PermissionDenied /></div>;

  function addPaymentPreview() {
    const amountPiasters = Math.round(Number(amount) * 100);
    const validation = validatePaymentPreview({ amountPiasters, availablePiasters: totals.unallocatedPiasters, payerType, payerName });
    if (validation) {
      const errors: Record<"invalid_amount" | "exceeds_available" | "payer_required", string> = {
        invalid_amount: ar ? "أدخل مبلغًا صحيحًا أكبر من صفر." : "Enter a valid amount greater than zero.",
        exceeds_available: ar ? "المبلغ أكبر من المتبقي المتاح للتوزيع." : "Amount exceeds the unallocated folio balance.",
        payer_required: ar ? "أدخل اسم الشخص أو الشركة الدافعة." : "Enter the paying person or company name.",
      };
      setMessage(errors[validation]);
      setMessageType("error");
      return;
    }
    const payment: FolioPayment = {
      id: `PREVIEW-${String(payments.length + 1).padStart(3, "0")}`,
      method,
      amountPiasters,
      payerType,
      payerName: payerType === "guest" ? "Sample Guest — Mohamed" : payerName.trim(),
      status: getPaymentPreviewStatus(method),
      ...(reference.trim() ? { reference: reference.trim() } : {}),
    };
    setPayments((current) => [...current, payment]);
    setAmount("");
    setReference("");
    setPayerName("");
    setMessage(method === "cash" || method === "card_pos"
      ? (ar ? "أضيف سطر تحصيل توضيحي محليًا؛ لم يتم تسجيل معاملة مالية." : "Illustrative collection line added locally; no financial transaction was posted.")
      : (ar ? "أضيف تحويل بانتظار التحقق؛ لم تتم مطابقة أي حركة بنكية." : "Transfer added as pending verification; no bank movement was reconciled."));
    setMessageType("success");
  }

  function removePaymentPreview(id: string) {
    setPayments((current) => current.filter((payment) => payment.id !== id));
    setMessage(ar ? "تم حذف السطر من المعاينة المحلية فقط." : "Removed from the local preview only.");
    setMessageType("success");
  }

  const methodIcon = (value: PaymentMethod) => value === "cash" ? Banknote : value === "card_pos" ? CreditCard : value === "bank_transfer" ? Building2 : Wallet;

  return <div className="space-y-5">
    <div className="flex justify-end"><a href="/cashier-shift" className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">{ar ? "وردية الخزينة والتسوية ←" : "Cashier shift & reconciliation →"}</a></div>
    <PageHeader crumb={ar ? "الحسابات والتحصيل" : "Folios & Cashiering"} title={ar ? "حساب النزيل والتحصيل" : "Guest folio & cashiering"} subtitle={ar ? "كشف موحد للإقامة والخدمات والمدفوعات، مع توزيع التحصيل بين أكثر من وسيلة ودافع." : "One guest statement for accommodation, services and payments, with split tender and multiple payers."} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "بيانات تجريبية" : "Sample data"}</span>} />

    <div className="rounded-xl border border-dashed bg-muted/20 p-4">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" /><div className="space-y-1 text-xs leading-5 text-muted-foreground"><p className="font-semibold text-foreground">{ar ? "معاينة مالية فقط — لا يتم تحصيل أو ترحيل أي أموال" : "Financial preview only — no funds are collected or posted"}</p><p>{ar ? "الأرقام والنزيل والدفعات بيانات توضيحية. النقدي والبطاقة يظهران كتحصيل افتراضي في المعاينة، والتحويلات وإنستاباي تظل بانتظار التحقق. لا توجد بوابة دفع عن بُعد ولا اتصال ببنك أو ماكينة POS. التنفيذ الحقيقي يحتاج صلاحيات خادمية، وإثباتًا ومطابقة وسجل تدقيق." : "Guest, amounts and payments are illustrative. Cash and card appear as collected in this preview only; transfers and Instapay remain pending verification. There is no remote payment gateway or bank/POS connection. Real posting requires server-side authorization, evidence, reconciliation and an audit trail."}</p></div></div>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Summary icon={ReceiptText} label={ar ? "إجمالي الحساب" : "Folio total"} value={money(totals.chargesPiasters)} />
      <Summary icon={ArrowDownLeft} label={ar ? "المحصل فعليًا بالعينة" : "Collected in sample"} value={money(totals.collectedPiasters)} />
      <Summary icon={ArrowUpRight} label={ar ? "الرصيد المستحق" : "Balance due"} value={money(totals.balanceDuePiasters)} />
      <Summary icon={Clock3} label={ar ? "تحويلات بانتظار التحقق" : "Pending verification"} value={money(totals.pendingPiasters)} />
    </div>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="text-sm font-semibold">{ar ? "كشف الحساب" : "Folio statement"}</h2><p className="mt-1 text-xs text-muted-foreground">FOL-26031 · {ar ? "ضيف تجريبي — محمد" : "Sample Guest — Mohamed"}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{ar ? "إقامة تجريبية" : "Sample stay"}</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-start text-xs"><thead className="bg-muted/40 text-muted-foreground"><tr><th className="p-3 font-medium">{ar ? "البند" : "Description"}</th><th className="p-3 font-medium">{ar ? "التصنيف" : "Category"}</th><th className="p-3 text-end font-medium">{ar ? "المبلغ" : "Amount"}</th></tr></thead><tbody className="divide-y">{sampleFolioCharges.map((charge) => <tr key={charge.id}><td className="p-3"><p className="font-medium">{text(charge.description)}</p><p className="mt-1 text-[10px] text-muted-foreground">{charge.id}</p></td><td className="p-3 text-muted-foreground">{text(categoryLabels[charge.category])}</td><td className="p-3 text-end font-medium tabular-nums">{money(charge.amountPiasters)}</td></tr>)}</tbody><tfoot className="border-t bg-muted/20"><tr><td colSpan={2} className="p-3 font-semibold">{ar ? "إجمالي الحساب" : "Folio total"}</td><td className="p-3 text-end font-semibold tabular-nums">{money(totals.chargesPiasters)}</td></tr></tfoot></table></div>
        <div className="border-t p-4"><h3 className="text-xs font-semibold">{ar ? "ملخص الحساب" : "Account summary"}</h3><div className="mt-3 grid grid-cols-2 gap-3 text-xs"><Detail label={ar ? "المحصل" : "Collected"} value={money(totals.collectedPiasters)} /><Detail label={ar ? "معلق التحقق" : "Pending verification"} value={money(totals.pendingPiasters)} /><Detail label={ar ? "المستحق" : "Balance due"} value={money(totals.balanceDuePiasters)} /><Detail label={ar ? "غير موزع بعد" : "Unallocated balance"} value={money(totals.unallocatedPiasters)} /></div></div>
      </section>

      <section className="space-y-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2"><Plus className="size-4" /><h2 className="text-sm font-semibold">{ar ? "إضافة سطر تحصيل للمعاينة" : "Add payment line to preview"}</h2></div>
          <div className="mt-4 space-y-3">
            <Field label={ar ? "طريقة الدفع" : "Payment method"}><select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="cash">{text(methodLabels.cash)}</option><option value="card_pos">{text(methodLabels.card_pos)}</option><option value="bank_transfer">{text(methodLabels.bank_transfer)}</option><option value="instapay_wallet">{text(methodLabels.instapay_wallet)}</option></select></Field>
            <Field label={ar ? "المبلغ بالجنيه المصري" : "Amount (EGP)"}><input inputMode="decimal" type="number" min="0.01" step="0.01" max={(totals.unallocatedPiasters / 100).toFixed(2)} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="h-10 w-full rounded-lg border bg-background px-3 text-sm tabular-nums" /></Field>
            <Field label={ar ? "من قام بالدفع؟" : "Who is paying?"}><select value={payerType} onChange={(e) => setPayerType(e.target.value as PayerType)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="guest">{ar ? "النزيل نفسه" : "The guest"}</option><option value="person">{ar ? "شخص آخر" : "Another person"}</option><option value="company">{ar ? "شركة / جهة" : "Company / organization"}</option></select></Field>
            {payerType !== "guest" && <Field label={payerType === "company" ? (ar ? "اسم الشركة / الجهة" : "Company / organization name") : (ar ? "اسم الشخص الدافع" : "Paying person's name")}><input value={payerName} onChange={(e) => setPayerName(e.target.value)} placeholder={ar ? "الاسم كما سيظهر في سجل الدافع" : "Name as it should appear in payer records"} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" /></Field>}
            <Field label={ar ? "مرجع / رقم إيصال (اختياري)" : "Reference / receipt number (optional)"}><input value={reference} onChange={(e) => setReference(e.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" placeholder={ar ? "رقم مرجعي توضيحي" : "Illustrative reference"} /></Field>
            <div className="rounded-lg bg-muted/40 p-3 text-xs leading-5"><p className="font-medium">{ar ? "حالة السطر في المعاينة" : "Preview line status"}</p><p className="mt-1 text-muted-foreground">{method === "cash" || method === "card_pos" ? (ar ? "مستلم — توضيحي فقط، بعد افتراض الاستلام النقدي أو تأكيد ماكينة POS." : "Received — illustrative only, assuming cash receipt or POS terminal confirmation.") : (ar ? "بانتظار التحقق والمطابقة؛ لن يخفض الرصيد المستحق حتى التأكيد." : "Pending verification and reconciliation; it will not reduce the balance due until confirmed.")}</p></div>
            <button type="button" onClick={addPaymentPreview} disabled={!amount || totals.unallocatedPiasters <= 0} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-40"><Plus className="size-4" />{ar ? "إضافة للمعاينة" : "Add to preview"}</button>
            {message && <p role="status" className={"text-xs leading-5 " + (messageType === "error" ? "text-destructive" : "text-muted-foreground")}>{message}</p>}
          </div>
        </div>
        <div className="rounded-xl border bg-card">
          <div className="border-b p-4"><h2 className="text-sm font-semibold">{ar ? "سجل الدفعات التجريبي" : "Sample payment ledger"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "كل دفعة تحتفظ بوسيلتها وهوية الدافع وحالة المطابقة." : "Each payment retains its method, payer attribution and reconciliation status."}</p></div>
          <div className="divide-y">{payments.map((payment) => { const Icon = methodIcon(payment.method); return <article key={payment.id} className="flex items-start gap-3 p-3"><Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold">{text(methodLabels[payment.method])}</p><strong className="text-xs tabular-nums">{money(payment.amountPiasters)}</strong></div><p className="mt-1 truncate text-xs text-muted-foreground">{payment.payerName} · {payment.payerType === "guest" ? (ar ? "النزيل" : "Guest") : payment.payerType === "person" ? (ar ? "شخص آخر" : "Third-party person") : (ar ? "شركة / جهة" : "Company / organization")}</p><div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground"><span>{payment.status === "received_preview" ? (ar ? "مستلم — عينة" : "Received — sample") : (ar ? "بانتظار التحقق" : "Pending verification")}</span>{payment.reference && <span>· {payment.reference}</span>}</div></div>{payment.id.startsWith("PREVIEW-") && <button type="button" aria-label={ar ? "حذف سطر المعاينة" : "Remove preview line"} onClick={() => removePaymentPreview(payment.id)} className="rounded-md p-1 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>}</article>; })}</div>
        </div>
      </section>
    </div>

    <div className="rounded-xl border border-dashed p-4 text-xs leading-6 text-muted-foreground"><div className="flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" /><p>{ar ? "هذا النموذج لا يقسم فاتورة واحدة على عدة نزلاء؛ قرار split bill بين النزلاء ما زال اختياريًا وغير محسوم. كما أن الإلغاء والاسترداد والتسويات والقيود المحاسبية العكسية تحتاج إجراءات خادمية بصلاحيات واعتمادات وسجل تدقيق." : "This preview does not split one folio across multiple guests; guest-to-guest split billing remains optional and undecided. Voids, refunds, adjustments and reversing accounting entries require authorized server workflows and an audit trail."}</p></div></div>
  </div>;
}

function Summary({ icon: Icon, label, value }: { icon: typeof ReceiptText; label: string; value: string }) {
  return <article className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-muted-foreground" /></div><p className="mt-3 text-xl font-semibold tabular-nums">{value}</p></article>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-xs font-medium">{label}{children}</label>;
}

