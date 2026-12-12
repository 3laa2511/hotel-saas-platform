import {PortfolioFinancePanel} from "@/components/property/portfolio-finance-panel";
import {FinancialReportPanel} from "@/components/property/financial-report-panel";
import {CostCenterPanel} from "@/components/property/cost-center-panel";
import {BudgetPanel} from "@/components/property/budget-panel";
import {PayableGlPanel} from "@/components/property/payable-gl-panel";
import {CollectionGlPanel} from "@/components/property/collection-gl-panel";
import {RevenueGlPanel} from "@/components/property/revenue-gl-panel";
import {SettlementGlPanel} from "@/components/property/settlement-gl-panel";
import {BankReconciliationPanel} from "@/components/property/bank-reconciliation-panel";
import { Link } from "@tanstack/react-router";
import { recordControlledFolioPayment, reviewControlledFolioPayment, isActivePaymentActor, canReviewFolioPayment, type PaymentControlFailure } from "@/services/folio-payment-controls";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, Building2, CircleAlert, Clock3, CreditCard, Plus, ReceiptText, ShieldCheck, Wallet, X } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { moduleHead } from "@/config/head";
import { canMutateFolioPreview, canViewPropertyFolioCashiering } from "@/config/access";
import { buildGuestServiceChargeDraft, buildManualFolioChargeDraft, buildReservationRoomNightCharge, createManualFolioChargeId, createFolioEventId, createFolioPaymentId, getFolioTotals, getPropertyFolios, type FolioCharge, type FolioChargeCategory, type FolioPayment, type FolioRecord, type PaymentMethod, type PayerType } from "@/services/folios";
import { formatMinorUnits, getCurrencyMetadata, parseMoneyToMinorUnits } from "@/services/money";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useGuestOperationsPreview } from "@/providers/guest-operations-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { AccountingJournalPreview } from "@/components/property/accounting-journal-preview";
import { AccountsReceivablePanel } from "@/components/property/accounts-receivable-panel";

const methodLabels = {
  cash: { ar: "نقدي", en: "Cash" }, card_pos: { ar: "بطاقة عبر ماكينة POS", en: "Card via POS terminal" },
  bank_transfer: { ar: "تحويل بنكي", en: "Bank transfer" }, instapay_wallet: { ar: "إنستاباي / محفظة محلية", en: "Instapay / local wallet" },
} satisfies Record<PaymentMethod, { ar: string; en: string }>;
const categoryLabels: Record<FolioChargeCategory, { ar: string; en: string }> = {
  room: { ar: "إقامة وغرف", en: "Room accommodation" }, food_beverage: { ar: "أطعمة ومشروبات", en: "Food & beverage" },
  services: { ar: "خدمات", en: "Services" }, fees: { ar: "رسوم", en: "Fees" },
  taxes: { ar: "ضرائب", en: "Taxes" }, discount: { ar: "خصم", en: "Discount" },
};

export function FolioCashieringPage({ initialFolioId }: { initialFolioId: string | undefined }) {
  const { locale } = usePreferences();
  const { canAccess, previewRole, propertyId, property } = useWorkspace();
  const canMutateFolio = canMutateFolioPreview(previewRole);
  const canViewPropertyFolio = canViewPropertyFolioCashiering(previewRole);
  const ar = locale === "ar";
  const { folios: allFolios, setFolios: setAllFolios } = useFolioPreview();
  const { reservations } = useStayOperationsPreview();
  const { requests: guestServiceRequests } = useGuestOperationsPreview();
  const { activeEmployeeId, staff } = useStaffWorkPreview();
  const paymentActorActive = isActivePaymentActor(staff, propertyId, activeEmployeeId);
  const canReviewPayment = canReviewFolioPayment(previewRole);
  const folios = useMemo(() => getPropertyFolios(allFolios, propertyId), [allFolios, propertyId]);
  const setFolios = useCallback((update: React.SetStateAction<FolioRecord[]>) => {
    setAllFolios((current) => {
      const scoped = current.filter((item) => item.propertyId === propertyId);
      const next = typeof update === "function" ? update(scoped) : update;
      return [...current.filter((item) => item.propertyId !== propertyId), ...next];
    });
  }, [propertyId, setAllFolios]);
  const [selectedId, setSelectedId] = useState(initialFolioId ?? "FOL-26031");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [amount, setAmount] = useState("");
  const [payerType, setPayerType] = useState<PayerType>("guest");
  const [payerName, setPayerName] = useState("");
  const [reference, setReference] = useState("");
  const [paymentReason, setPaymentReason] = useState("");
  const [chargeCategory, setChargeCategory] = useState<FolioChargeCategory>("services");
  const [chargeDescription, setChargeDescription] = useState("");
  const [chargeAmount, setChargeAmount] = useState("");
  const [chargeSource, setChargeSource] = useState("");
  const [chargeReason, setChargeReason] = useState("");
  const [roomNightDate, setRoomNightDate] = useState("");
  const [serviceRequestId, setServiceRequestId] = useState("");
  const [servicePrice, setServicePrice] = useState("");
  const [servicePriceApproved, setServicePriceApproved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"error" | "success" | null>(null);
  const firstFolioId = folios[0]?.id;
  const resolvedInitialFolioId = initialFolioId && folios.some((item) => item.id === initialFolioId) ? initialFolioId : firstFolioId ?? "";
  useEffect(() => { setSelectedId(resolvedInitialFolioId); }, [resolvedInitialFolioId]);
  useEffect(() => {
    // A draft belongs to one exact property/folio; never carry it into another account.
    setMethod("cash");
    setAmount("");
    setPayerType("guest");
    setPayerName("");
    setReference("");
    setPaymentReason("");
    setChargeCategory("services");
    setChargeDescription("");
    setChargeAmount("");
    setChargeSource("");
    setChargeReason("");
    setRoomNightDate("");
    setServiceRequestId("");
    setServicePrice("");
    setServicePriceApproved(false);
    setMessage(null);
    setMessageType(null);
  }, [propertyId, selectedId]);
  const folio = folios.find((item) => item.id === selectedId) ?? folios[0] ?? { propertyId, currency: property?.currency ?? "", id: "", reservationId: "", guestName: "", stayDates: "", charges: [], payments: [], events: [] };
  const totals = useMemo(() => getFolioTotals(folio), [folio]);
  const money = (minorUnits: number) => formatMinorUnits(minorUnits, folio.currency, locale);
  const currencyMismatch = folio.currency !== property?.currency;
  const currencyMetadata = getCurrencyMetadata(folio.currency);
  const linkedReservation = reservations.find((item) => item.id === folio.reservationId && item.id.length > 0);
  const linkedCompletedServices = guestServiceRequests.filter((item) => item.propertyId === propertyId && item.reservationRef === folio.reservationId && item.status === "completed" && item.priceType !== "complimentary");
  const selectedServiceRequest = linkedCompletedServices.find((item) => item.id === serviceRequestId);
  const quotedRoomNights = linkedReservation?.rateSnapshot?.nightlyRates ?? [];
  const text = (value: { ar: string; en: string }) => value[locale];
  const addEvent = (action: string, reason?: string) => {
    setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, events: [...item.events, { id: createFolioEventId(item), at: new Date().toISOString(), action, ...(reason ? { reason } : {}) }] } : item));
  };
  const updatePayments = (fn: (items: FolioPayment[]) => FolioPayment[]) => setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, payments: fn(item.payments) } : item));
  const updateCharges = (fn: (items: FolioCharge[]) => FolioCharge[]) => setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, charges: fn(item.charges) } : item));
  if (!canAccess("folios") || !canViewPropertyFolio) return <div className="panel"><PermissionDenied /></div>;
  if (!folios.length) return <main className="space-y-4"><PageHeader crumb={ar ? "المالية" : "Finance"} title={ar ? "ملفات النزلاء والتحصيل" : "Guest folios & cashiering"} subtitle={property?.name[locale] ?? propertyId}/><div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد ملفات تجريبية لهذا الفندق. لن يتم عرض ملفات فندق آخر." : "No sample folios exist for this property. Folios from another property are not shown."}</div><PortfolioFinancePanel key={propertyId+":"+property?.currency}/></main>;

  const setMessageState = (value: string, type: "error" | "success") => { setMessage(value); setMessageType(type); };
  const paymentContext = () => ({ propertyId, currency: property?.currency ?? "", role: previewRole, actorId: activeEmployeeId, staff, at: new Date().toISOString(), folio });
  const paymentErrors: Record<PaymentControlFailure, [string, string]> = {
    forbidden: ["الصلاحية غير متاحة.", "Payment permission required."], actor_required: ["اختر موظفًا نشطًا في العقار.", "Select an active property staff actor."], scope_mismatch: ["راجع نطاق العقار والعملة.", "Review property scope and currency."], invalid_details: ["راجع بيانات الدفعة.", "Review payment details."], duplicate_id: ["معرف الدفعة مكرر.", "Duplicate payment ID."], not_found: ["الدفعة غير موجودة أو مكررة.", "Payment not found or ambiguous."], self_review: ["لا يمكن للموظف مراجعة دفعته.", "The recording employee cannot review their own payment."], creator_unknown: ["هوية مسجل الدفعة القديمة غير معروفة؛ يلزم مراجعة مستقلة.", "Legacy payment creator is unknown; controlled review is required."], evidence_required: ["مرجع إثبات المراجعة أو السبب مطلوب.", "Review evidence or a reason is required."], invalid_transition: ["حالة الدفعة لا تسمح بهذا الإجراء.", "Payment status does not allow this action."], exceeds_available: ["المبلغ أكبر من الرصيد المتاح.", "Amount exceeds the unallocated folio balance."], invalid_amount: ["أدخل مبلغًا صحيحًا موجبًا.", "Enter a valid positive amount."], payer_required: ["أدخل اسم الدافع.", "Enter the payer name."], reference_required: ["مرجع التحويل مطلوب.", "A transfer reference is required."], duplicate_reference: ["مرجع التحويل مستخدم في هذا العقار.", "This transfer reference already exists in this property."],
  };
  const showPaymentError = (reason: PaymentControlFailure) => setMessageState(paymentErrors[reason][ar ? 0 : 1], "error");
  const addPaymentPreview = () => {
    if (!canMutateFolio) return;
    const amountPiasters = parseMoneyToMinorUnits(amount, folio.currency);
    if (currencyMismatch || !currencyMetadata) { setMessageState(ar ? "عملة الفاتورة مختلفة عن العملة المحاسبية الحالية للعقار؛ لا يمكن تسجيل حركة جديدة قبل مراجعة التغيير." : "Folio currency differs from the current property accounting currency. New postings are blocked until the currency change is reviewed.", "error"); return; }
    const draft = amountPiasters === null ? { ok: false as const, reason: "invalid_amount" as const } : recordControlledFolioPayment({
      ...paymentContext(), id: createFolioPaymentId(folio), method, amountPiasters, payerType, payerName, reference, propertyFolios: folios,
    });
    if (!draft.ok) { showPaymentError(draft.reason); return; }
    const payment = draft.payment;
    updatePayments((items) => [...items, payment]);
    addEvent(method === "cash" || method === "card_pos" ? "Payment received — preview only" : "Payment submitted for verification — preview only");
    setAmount(""); setReference(""); setPayerName("");
    setMessageState(method === "cash" || method === "card_pos" ? (ar ? "أضيف سطر تحصيل تجريبي. لا توجد معاملة مالية فعلية." : "Sample payment line added. No real financial transaction occurred.") : (ar ? "أضيفت دفعة معلقة؛ لم تتم مطابقة التحويل." : "Pending payment line added; no transfer was reconciled."), "success");
  };
  const addChargePreview = () => {
    if (!canMutateFolio) return;
    const parsed = parseMoneyToMinorUnits(chargeAmount, folio.currency);
    if (currencyMismatch || !currencyMetadata) { setMessageState(ar ? "عملة الفاتورة لا تطابق عملة العقار الحالية." : "Folio currency does not match the current property currency.", "error"); return; }
    const chargeId = createManualFolioChargeId(folio);
    const draft = parsed === null ? { ok: false as const, reason: "invalid_amount" as const } : buildManualFolioChargeDraft({
      folioId: folio.id, existingCharges: folio.charges, id: chargeId, description: chargeDescription,
      category: chargeCategory, amountPiasters: parsed, source: chargeSource, reason: chargeReason,
    });
    if (!draft.ok) {
      const errors = {
        invalid_amount: ar ? "أدخل مبلغًا موجبًا صحيحًا." : "Enter a valid positive amount.",
        description_required: ar ? "وصف البند مطلوب." : "Charge description is required.",
        discount_reason_required: ar ? "سبب الخصم مطلوب." : "A discount reason is required.",
        duplicate_source: ar ? "هذا البند مسجل بالفعل." : "This charge has already been recorded.",
      };
      setMessageState(errors[draft.reason], "error"); return;
    }
    const next = draft.charge;
    updateCharges((items) => [...items, next]);
    addEvent("Manual charge added — preview only", chargeReason.trim() || undefined);
    setChargeDescription(""); setChargeAmount(""); setChargeSource(""); setChargeReason("");
    setMessageState(ar ? "أضيف البند إلى المعاينة المحلية فقط." : "Charge added to local preview only.", "success");
  };
  const reviewPayment = (id: string, action: "verify" | "void" | "refund") => {
    const result = reviewControlledFolioPayment({ ...paymentContext(), paymentId: id, action, reason: paymentReason });
    if (!result.ok) { showPaymentError(result.reason); return; }
    updatePayments((items) => items.map((item) => item.id === id ? result.payment : item));
    addEvent("Local payment " + action + " — no external settlement", paymentReason.trim() + " · actor: " + activeEmployeeId);
    setPaymentReason("");
    setMessageState(action === "verify" ? (ar ? "تم التحقق المستقل محليًا؛ لم يحدث تحقق بنكي." : "Payment marked verified in preview only; no bank verification occurred.") : (ar ? "تم تغيير حالة الدفعة في المعاينة مع الاحتفاظ بالسطر." : "Payment state updated in preview while retaining its row."), "success");
  };

  const postRoomNightPreview = () => {
    if (!canMutateFolio) return;
    if (!linkedReservation || !roomNightDate || currencyMismatch || !currencyMetadata) return;
    const roomIdsForNight = linkedReservation.roomAssignmentHistory
      ? [...new Set(linkedReservation.roomAssignmentHistory.filter((period) =>
        period.fromDate <= roomNightDate && (!period.toDate || roomNightDate < period.toDate),
      ).map((period) => period.physicalUnitId))]
      : linkedReservation.roomIds;
    const results = roomIdsForNight.map((unitId) => buildReservationRoomNightCharge({ folio, reservation: linkedReservation, nightDate: roomNightDate, physicalUnitId: unitId }));
    const charges = results.filter((result): result is Extract<typeof result, { ok: true }> => result.ok).map((result) => result.charge);
    if (!charges.length) {
      const reason = results.find((result) => !result.ok)?.reason;
      const messages: Record<string, string> = {
        rate_snapshot_missing: ar ? "لا يوجد سعر تاريخي محفوظ لهذا الحجز؛ لن نستخدم سعر الخطة الحالي." : "This reservation has no captured rate snapshot; the current rate plan will not be substituted.",
        rate_snapshot_mismatch: ar ? "بيانات عرض السعر لا تطابق الحجز." : "The stored rate snapshot does not match this reservation.",
        currency_mismatch: ar ? "عملة عرض السعر لا تطابق عملة الحساب." : "The quote currency does not match the folio currency.",
        night_not_quoted: ar ? "لا يوجد سعر محفوظ لهذه الليلة." : "No captured rate exists for this night.",
        duplicate_source: ar ? "تم ترحيل هذه الليلة لهذه الوحدة من قبل." : "This room night has already been posted for this unit.",
      };
      setMessageState(messages[reason ?? ""] ?? (ar ? "تعذر ترحيل ليلة الإقامة." : "Unable to post this room night."), "error"); return;
    }
    setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, charges: [...item.charges, ...charges], events: [...item.events, { id: createFolioEventId(item), at: new Date().toISOString(), action: "Room-night charges posted from captured reservation quote — local preview", reason: roomNightDate }] } : item));
    setMessageState(ar ? "تمت إضافة " + charges.length + " بند إقامة للمعاينة المحلية." : charges.length + " room-night charge(s) added to local preview.", "success");
  };
  const postGuestServicePreview = () => {
    if (!canMutateFolio) return;
    if (!selectedServiceRequest || !servicePriceApproved || currencyMismatch || !currencyMetadata) return;
    const amountPiasters = parseMoneyToMinorUnits(servicePrice, folio.currency);
    const result = amountPiasters === null ? { ok: false as const, reason: "invalid_price" as const } : buildGuestServiceChargeDraft({ folio, request: selectedServiceRequest, priceApproved: true, approvedPricePiasters: amountPiasters });
    if (!result.ok) {
      const errors: Record<string, string> = {
        invalid_price: ar ? "أدخل مبلغًا موجبًا صحيحًا وفق دقة العملة." : "Enter a positive amount using the currency's minor-unit precision.",
        duplicate_source: ar ? "تم ترحيل هذه الخدمة من قبل." : "This service has already been posted.",
        price_not_approved: ar ? "اعتماد السعر مطلوب." : "Price approval is required.",
        service_not_fulfilled: ar ? "لا يمكن الترحيل قبل إتمام الخدمة." : "The service must be completed before posting.",
        service_not_chargeable: ar ? "الخدمة مجانية ولا تُرحّل." : "Complimentary services cannot be posted.",
        folio_mismatch: ar ? "الخدمة لا تتبع هذا الحساب." : "The service does not belong to this folio.",
      };
      setMessageState(errors[result.reason] ?? (ar ? "تعذر ترحيل الخدمة." : "Unable to post service charge."), "error"); return;
    }
    setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, charges: [...item.charges, result.charge], events: [...item.events, { id: createFolioEventId(item), at: new Date().toISOString(), action: "Fulfilled guest service charge posted — local preview", reason: selectedServiceRequest.id }] } : item));
    setServicePrice(""); setServicePriceApproved(false);
    setMessageState(ar ? "تم ترحيل الخدمة المكتملة للمعاينة المحلية." : "Completed service charge added to local preview.", "success");
  };

  const methodIcon = (value: PaymentMethod) => value === "cash" ? Banknote : value === "card_pos" ? CreditCard : value === "bank_transfer" ? Building2 : Wallet;
  const paymentStatusLabel = (value: FolioPayment["status"]) => ({
    received_preview: ar ? "مستلم — عينة" : "Received — sample",
    pending_verification: ar ? "بانتظار التحقق" : "Pending verification",
    verified_preview: ar ? "تم التحقق — عينة" : "Verified — sample",
    voided_preview: ar ? "ملغي — عينة" : "Voided — sample",
    refunded_preview: ar ? "مسترد — عينة" : "Refunded — sample",
  })[value];

  return <div className="space-y-5">
    <div className="flex justify-end"><Link to="/cashier-shift" className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">{ar ? "وردية الخزينة والتسوية ←" : "Cashier shift & reconciliation →"}</Link></div>
    <PageHeader crumb={ar ? "الحسابات والتحصيل" : "Folios & Cashiering"} title={ar ? "حساب النزيل والتحصيل" : "Guest folio & cashiering"} subtitle={ar ? "ملف مستقل لكل حجز، مع بنود الإقامة والخدمات والتحصيل الجزئي وتعدد وسائل الدفع والدافعين." : "A separate folio per reservation, with accommodation and service charges, partial collections, split tender and third-party payers."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-5 text-muted-foreground"><p className="font-semibold text-foreground">{ar ? "معاينة مالية فقط — لا يتم تحصيل أو ترحيل أموال فعلية" : "Financial preview only — no funds are collected or posted"}</p><p className="mt-1">{ar ? "النقدي والبطاقة يظهران كمقبوضات افتراضية محلية، والتحويل والمحفظة يظلان معلقين حتى تأكيد تجريبي. لا توجد بوابة دفع أو اتصال ببنك أو ماكينة POS. لا تُغلق الفاتورة تلقائيًا عند وصول الرصيد إلى صفر." : "Cash and POS appear as local sample receipts; transfers and wallets remain pending until sample verification. No gateway, bank or POS connection exists. Folios do not auto-close when the balance reaches zero."}</p></div>
    <nav aria-label={ar?"أقسام المالية":"Finance sections"} className="flex flex-wrap gap-2 rounded-lg border bg-card p-3">{[["folio-register",ar?"الحسابات":"Folios"],["folio-statement",ar?"كشف الحساب":"Statement"],["folio-payment-section",ar?"الدفعات":"Payments"],["folio-charges-section",ar?"البنود":"Charges"],["finance-journal-section",ar?"القيود":"Journal"],["receivables-section",ar?"الذمم المدينة":"Receivables"]].map(([id,label])=><button key={id} type="button" onClick={()=>document.getElementById(id!)?.scrollIntoView({block:"start"})} className="rounded-md border px-3 py-2 text-xs font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{label}</button>)}</nav>
    {currencyMismatch && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-xs text-destructive">{ar ? "عملة الفاتورة " + folio.currency + " تختلف عن العملة المحاسبية الحالية للعقار " + (property?.currency ?? "—") + ". تم إيقاف تسجيل حركات مالية جديدة، مع الاحتفاظ بقيمة الفاتورة الأصلية." : "Folio currency " + folio.currency + " differs from the property accounting currency " + (property?.currency ?? "—") + ". New financial entries are blocked; the original folio currency is preserved."}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Summary icon={ReceiptText} label={ar ? "إجمالي الحساب" : "Folio total"} value={money(totals.chargesPiasters)} /><Summary icon={ArrowDownLeft} label={ar ? "المحصل المؤكد بالعينة" : "Collected in sample"} value={money(totals.collectedPiasters)} /><Summary icon={ArrowUpRight} label={ar ? "الرصيد المستحق" : "Balance due"} value={money(totals.balanceDuePiasters)} /><Summary icon={Clock3} label={ar ? "دفعات معلقة" : "Pending payments"} value={money(totals.pendingPiasters)} /><Summary icon={Wallet} label={ar ? "رصيد دائن للنزيل" : "Guest credit"} value={money(totals.creditBalancePiasters)} /></div>
    <section id="folio-register" className="panel scroll-mt-20 space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">{ar ? "حسابات الحجوزات" : "Reservation folios"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "كل حساب مرتبط بحجز ونزيل، ويمكن تغيير الدافع دون تغيير هوية النزيل." : "Each folio is linked to a reservation and guest; payer identity is separate from the staying guest."}</p></div><Badge variant="outline">{folios.length} {ar ? "حسابات تجريبية" : "sample folios"}</Badge></div><div className="grid gap-2 md:grid-cols-3">{folios.map((item) => { const total = getFolioTotals(item); return <button key={item.id} type="button" onClick={() => { setSelectedId(item.id); setMessage(null); }} aria-pressed={selectedId === item.id} className={"rounded-lg border p-3 text-start " + (selectedId === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/40")}><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{item.guestName}</p><Badge variant="outline">{item.id}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{item.reservationId} · {item.stayDates}</p><div className="mt-3 flex justify-between gap-2 text-xs"><span className="text-muted-foreground">{ar ? "المستحق" : "Balance due"}</span><strong>{formatMinorUnits(total.balanceDuePiasters,item.currency,locale)}</strong></div></button>; })}</div></section>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
      <section id="folio-statement" className="min-w-0 scroll-mt-20 overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="text-sm font-semibold">{ar ? "كشف الحساب" : "Folio statement"}</h2><p className="mt-1 text-xs text-muted-foreground">{folio.id} · {folio.reservationId} · {folio.guestName}</p></div><Badge variant="outline">{ar ? "الإقامة" : "Stay"}: {folio.stayDates}</Badge></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-start text-xs"><thead className="bg-muted/40 text-muted-foreground"><tr><th className="p-3 font-medium">{ar ? "البند" : "Description"}</th><th className="p-3 font-medium">{ar ? "المصدر / التصنيف" : "Source / category"}</th><th className="p-3 text-end font-medium">{ar ? "المبلغ" : "Amount"}</th></tr></thead><tbody className="divide-y">{folio.charges.map((charge) => <tr key={charge.id}><td className="p-3"><p className="font-medium">{text(charge.description)}</p><p className="mt-1 text-[10px] text-muted-foreground">{charge.id}{charge.sourceReference ? " · " + charge.sourceReference : ""}</p></td><td className="p-3 text-muted-foreground">{text(categoryLabels[charge.category])}{charge.source ? " · " + charge.source : ""}</td><td className="p-3 text-end font-medium tabular-nums">{money(charge.amountPiasters)}</td></tr>)}</tbody><tfoot className="border-t bg-muted/20"><tr><td colSpan={2} className="p-3 font-semibold">{ar ? "إجمالي الحساب" : "Folio total"}</td><td className="p-3 text-end font-semibold tabular-nums">{money(totals.chargesPiasters)}</td></tr></tfoot></table></div>
        <div className="border-t p-4"><h3 className="text-xs font-semibold">{ar ? "ملخص الحساب" : "Account summary"}</h3><div className="mt-3 grid grid-cols-2 gap-3 text-xs"><Detail label={ar ? "المحصل" : "Collected"} value={money(totals.collectedPiasters)} /><Detail label={ar ? "معلق التحقق" : "Pending verification"} value={money(totals.pendingPiasters)} /><Detail label={ar ? "المستحق" : "Balance due"} value={money(totals.balanceDuePiasters)} /><Detail label={ar ? "غير موزع بعد" : "Unallocated balance"} value={money(totals.unallocatedPiasters)} /><Detail label={ar ? "مبالغ مستردة بالعينة" : "Refunded in sample"} value={money(totals.refundedPiasters)} /><Detail label={ar ? "رصيد دائن للنزيل" : "Guest credit"} value={money(totals.creditBalancePiasters)} /></div></div>
      </section>
      <section id="folio-payment-section" className="min-w-0 scroll-mt-20 space-y-4">
        <div data-testid="folio-payment-entry" className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2"><Plus className="size-4" /><h2 className="text-sm font-semibold">{ar ? "إضافة تحصيل جزئي / split tender" : "Add partial payment / split tender"}</h2></div><div className="mt-4 space-y-3">
          <Field label={ar ? "طريقة الدفع" : "Payment method"}><select aria-label={ar ? "طريقة الدفع" : "Payment method"} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{Object.entries(methodLabels).map(([key, label]) => <option key={key} value={key}>{label[locale]}</option>)}</select></Field>
          <Field label={ar ? "المبلغ (" + folio.currency + ")" : "Amount (" + folio.currency + ")"}><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" /></Field>
          <Field label={ar ? "من قام بالدفع؟" : "Who is paying?"}><select value={payerType} onChange={(e) => setPayerType(e.target.value as PayerType)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm"><option value="guest">{ar ? "النزيل نفسه" : "The guest"}</option><option value="person">{ar ? "شخص آخر" : "Another person"}</option><option value="company">{ar ? "شركة / جهة" : "Company / organization"}</option></select></Field>
          {payerType !== "guest" && <Field label={payerType === "company" ? (ar ? "اسم الشركة / الجهة" : "Company / organization name") : (ar ? "اسم الشخص الدافع" : "Paying person's name")}><Input value={payerName} onChange={(e) => setPayerName(e.target.value)} placeholder={ar ? "اسم الدافع" : "Payer name"} /></Field>}
          <Field label={ar ? "مرجع / رقم إيصال" : "Reference / receipt number"}><Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={ar ? "مطلوب للتحويل والمحفظة" : "Required for transfer / wallet"} /></Field>
          <div className="rounded-lg bg-muted/40 p-3 text-xs leading-5"><p className="font-medium">{ar ? "حالة السطر" : "Payment status"}</p><p className="mt-1 text-muted-foreground">{method === "cash" || method === "card_pos" ? (ar ? "مستلم في المعاينة فقط." : "Received in preview only.") : (ar ? "معلق ولا يخفض المستحق حتى التحقق." : "Pending; does not reduce balance due until verified.")}</p></div>
          <Button className="w-full" onClick={addPaymentPreview} disabled={!canMutateFolio || !paymentActorActive || !amount || totals.unallocatedPiasters <= 0 || currencyMismatch || !currencyMetadata}>{ar ? "إضافة الدفعة" : "Add payment"}</Button>
          {message && <p role="status" className={"text-xs leading-5 " + (messageType === "error" ? "text-destructive" : "text-muted-foreground")}>{message}</p>}
        </div></div>
        <div data-testid="folio-payment-ledger" className="rounded-xl border bg-card"><div className="border-b p-4"><h2 className="text-sm font-semibold">{ar ? "سجل الدفعات" : "Payment ledger"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "التحويلات تتطلب موظفًا آخر وصلاحية مراجعة ومرجع إثبات محلي. اختر الهوية من مهامي. لا يوجد تحقق بنكي فعلي." : "Transfers require a different staff actor, review permission and local evidence reference. Select the actor in My Work. No actual bank verification."}</p><p className="mt-1 text-xs">{ar ? "الموظف الحالي: " : "Current preview actor: "}{paymentActorActive ? activeEmployeeId : "—"}</p></div><div className="divide-y">{folio.payments.map((payment) => { const Icon = methodIcon(payment.method); return <article key={payment.id} className="flex items-start gap-3 p-3"><Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold">{methodLabels[payment.method][locale]}</p><strong className="text-xs tabular-nums">{money(payment.amountPiasters)}</strong></div><p className="mt-1 truncate text-xs text-muted-foreground">{payment.payerName} · {payment.payerType}</p><div className="mt-1 flex flex-wrap gap-2 text-[10px] text-muted-foreground"><span>{paymentStatusLabel(payment.status)}</span>{payment.reference && <span>· {payment.reference}</span>}{payment.reason && <span>· {payment.reason}</span>}{payment.recordedBy && <span>· {ar ? "المسجل" : "Recorded by"}: {payment.recordedBy}</span>}{payment.reviewedBy && <span>· {ar ? "المراجع" : "Reviewed by"}: {payment.reviewedBy}</span>}</div>{payment.audit?.length ? <details className="mt-2 text-xs"><summary>{ar ? "سجل المراجعة" : "Payment audit"}</summary>{payment.audit.map((event, index) => <p key={index} className="break-words text-muted-foreground">{event.at} · {event.actorId} · {event.action} {event.reason ?? ""}</p>)}</details> : null}<div className="mt-2 flex flex-wrap gap-1">{payment.status === "pending_verification" && <Button size="sm" variant="outline" disabled={!canReviewPayment || !paymentActorActive || currencyMismatch || !payment.recordedBy || payment.recordedBy === activeEmployeeId || !payment.reference?.trim() || !paymentReason.trim()} onClick={() => reviewPayment(payment.id, "verify")}>{ar ? "تأكيد التحقق (معاينة)" : "Mark verified (preview)"}</Button>}{payment.status === "pending_verification" && <Button size="sm" variant="ghost" disabled={!canMutateFolio || !paymentActorActive || currencyMismatch || (!canReviewPayment && payment.recordedBy !== activeEmployeeId) || !paymentReason.trim()} onClick={() => reviewPayment(payment.id, "void")}>{ar ? "إلغاء السطر" : "Void line"}</Button>}{(payment.status === "received_preview" || payment.status === "verified_preview") && <Button size="sm" variant="ghost" disabled={!canReviewPayment || !paymentActorActive || currencyMismatch || !paymentReason.trim()} onClick={() => reviewPayment(payment.id, "refund")}>{ar ? "استرداد تجريبي" : "Simulate refund"}</Button>}</div></div></article>; })}</div><div className="border-t p-3"><Field label={ar ? "مرجع إثبات المراجعة / سبب الإلغاء أو الاسترداد" : "Review evidence / void or refund reason"}><Input value={paymentReason} onChange={(e) => setPaymentReason(e.target.value)} placeholder={ar ? "سبب مطلوب" : "Reason required"} /></Field></div></div>
      </section>
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{ar ? "ترحيل ليالي الإقامة" : "Post room nights"}</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "يُستخدم السعر التاريخي المحفوظ داخل الحجز فقط، ويُضاف بند مستقل لكل وحدة. لا يتم استخدام سعر خطة قابل للتعديل." : "Uses only the historical rate captured on the reservation, with one line per assigned unit. Mutable rate plans are never consulted."}</p>
        {linkedReservation?.rateSnapshot ? <>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
            <Field label={ar ? "ليلة الإقامة" : "Room night date"}>
              <select value={roomNightDate} onChange={(event) => setRoomNightDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">
                <option value="">{ar ? "اختر ليلة مسعّرة" : "Select a quoted night"}</option>
                {quotedRoomNights.map((night) => <option key={night.date} value={night.date}>{night.date} · {money(night.amountPiasters)}</option>)}
              </select>
            </Field>
            <div className="flex items-end"><Button onClick={postRoomNightPreview} disabled={!canMutateFolio || !roomNightDate || !linkedReservation.roomIds.length || currencyMismatch || !currencyMetadata}>{ar ? "ترحيل الليلة" : "Post night"}</Button></div>
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">{ar ? "الخطة المحفوظة: " + linkedReservation.rateSnapshot.ratePlanName + " · الوحدات: " + linkedReservation.roomIds.join("، ") : "Captured plan: " + linkedReservation.rateSnapshot.ratePlanName + " · Units: " + linkedReservation.roomIds.join(", ")}</p>
        </> : <p className="mt-3 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">{ar ? "لا يوجد عرض سعر تاريخي محفوظ لهذا الحجز. لن نُنشئ قيمة من أسعار اليوم." : "No historical rate snapshot is attached to this reservation. No amount will be inferred from today's rates."}</p>}
      </section>
      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{ar ? "ترحيل خدمة مكتملة" : "Post fulfilled service"}</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "تظهر الخدمات المكتملة المرتبطة بنفس العقار والحجز فقط. أدخل السعر المعتمد وأكّد اعتماده قبل الترحيل." : "Only completed services linked to this exact property and reservation appear. Enter the approved price and explicitly confirm approval before posting."}</p>
        {linkedCompletedServices.length ? <div className="mt-3 space-y-3">
          <Field label={ar ? "الخدمة" : "Service request"}>
            <select value={serviceRequestId} onChange={(event) => { setServiceRequestId(event.target.value); setServicePriceApproved(false); }} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">{ar ? "اختر خدمة مكتملة" : "Select a completed service"}</option>
              {linkedCompletedServices.map((item) => <option key={item.id} value={item.id}>{item.service} · {item.id}</option>)}
            </select>
          </Field>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <Field label={ar ? "السعر المعتمد (" + folio.currency + ")" : "Approved price (" + folio.currency + ")"}>
              <Input inputMode="decimal" value={servicePrice} onChange={(event) => { setServicePrice(event.target.value); setServicePriceApproved(false); }} placeholder="0.00" />
            </Field>
            <div className="flex items-end"><Button onClick={postGuestServicePreview} disabled={!canMutateFolio || !selectedServiceRequest || !servicePrice || !servicePriceApproved || currencyMismatch || !currencyMetadata}>{ar ? "ترحيل الخدمة" : "Post service"}</Button></div>
          </div>
          <label className="flex items-start gap-2 text-xs leading-5"><input type="checkbox" checked={servicePriceApproved} onChange={(event) => setServicePriceApproved(event.target.checked)} className="mt-0.5" /><span>{ar ? "أؤكد أن السعر أعلاه معتمد من الجهة المختصة." : "I confirm the amount above has been approved by the responsible department."}</span></label>
          {selectedServiceRequest?.completionEvidence && <p className="text-[10px] text-muted-foreground">{ar ? "دليل الإتمام: " : "Completion evidence: "}{selectedServiceRequest.completionEvidence}</p>}
        </div> : <p className="mt-3 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">{ar ? "لا توجد خدمات مكتملة مرتبطة بهذا الحجز حاليًا." : "No completed service requests are linked to this reservation yet."}</p>}
      </section>
    </div>

    <div id="folio-charges-section" className="grid scroll-mt-20 gap-4 lg:grid-cols-2"><section className="min-w-0 rounded-xl border bg-card p-4"><div className="flex items-center gap-2"><Plus className="size-4" /><h2 className="text-sm font-semibold">{ar ? "إضافة بند / رسم يدوي" : "Add manual charge"}</h2></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label={ar ? "الوصف" : "Description"}><Input value={chargeDescription} onChange={(e) => setChargeDescription(e.target.value)} /></Field><Field label={ar ? "التصنيف" : "Category"}><select value={chargeCategory} onChange={(e) => setChargeCategory(e.target.value as FolioChargeCategory)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm">{Object.entries(categoryLabels).map(([key, label]) => <option key={key} value={key}>{label[locale]}</option>)}</select></Field><Field label={ar ? "المبلغ (" + (property?.currency ?? "—") + ")" : "Amount (" + (property?.currency ?? "—") + ")"}><Input inputMode="decimal" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)} placeholder="0.00" /></Field><Field label={ar ? "القسم / المصدر" : "Department / source"}><Input value={chargeSource} onChange={(e) => setChargeSource(e.target.value)} /></Field><Field label={ar ? "سبب الخصم / التعديل (إن وجد)" : "Discount / adjustment reason (if applicable)"}><Input value={chargeReason} onChange={(e) => setChargeReason(e.target.value)} /></Field><div className="flex items-end"><Button className="w-full" onClick={addChargePreview} disabled={!canMutateFolio || currencyMismatch || !currencyMetadata}>{ar ? "إضافة بند" : "Add charge"}</Button></div></div><p className="mt-2 text-[10px] text-muted-foreground">{ar ? "الضرائب والرسوم لا تحسب تلقائيًا؛ يجب أن تأتي القيم من سياسة مالية معتمدة." : "Taxes and fees are not calculated automatically; amounts must come from an approved finance policy."}</p></section>
      <section className="rounded-xl border bg-card p-4"><h2 className="text-sm font-semibold">{ar ? "سجل أحداث الحساب" : "Folio event history"}</h2><div className="mt-3 space-y-2">{folio.events.map((event) => <div key={event.id} className="rounded-lg bg-muted/40 p-2 text-xs"><p>{event.action}</p><p className="mt-1 text-[10px] text-muted-foreground">{event.at}{event.reason ? " · " + event.reason : ""}</p></div>)}</div></section></div>
    <div className="rounded-xl border border-dashed p-4 text-xs leading-6 text-muted-foreground"><div className="flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" /><p>{ar ? "الرصيد صفر لا يعني تلقائيًا أن الحساب مغلق أو أن الدفع تمت تسويته. الدفعات المعلقة لا تخفض الرصيد المحصل، والاسترداد لا يمحو سجل الدفع. تقسيم فاتورة واحدة بين عدة نزلاء ما زال اختياريًا وغير محسوم. لا توجد بوابة دفع عن بُعد." : "Zero balance does not automatically mean the folio is closed or payment reconciled. Pending payments do not count as collected, and refunds preserve the original payment row. Splitting one folio among multiple guests remains optional and undecided. No remote payment gateway is active."}</p></div></div>
    <div id="finance-journal-section" className="min-w-0 scroll-mt-20"><AccountingJournalPreview key={propertyId + ":" + folio.currency} locale={locale} propertyId={propertyId} currency={folio.currency} {...(property?.timeZone ? { timeZone: property.timeZone } : {})} actorId={activeEmployeeId} enabled={canMutateFolio && !currencyMismatch && Boolean(currencyMetadata)} /></div>
    <BankReconciliationPanel key={propertyId}/>
    <SettlementGlPanel key={propertyId+":"+property?.currency}/>
    <RevenueGlPanel key={propertyId+":"+property?.currency}/>
    <CollectionGlPanel key={propertyId+":"+property?.currency}/>
    <PayableGlPanel key={propertyId+":"+property?.currency}/>
    <BudgetPanel key={propertyId+":"+property?.currency}/>
    <CostCenterPanel key={propertyId+":"+property?.currency}/>
    <FinancialReportPanel key={propertyId+":"+property?.currency}/>
    <PortfolioFinancePanel key={propertyId+":"+property?.currency}/>
    <div id="receivables-section" className="min-w-0 scroll-mt-20"><AccountsReceivablePanel key={propertyId} propertyId={propertyId} currency={property?.currency ?? folio.currency} folios={folios} setFolios={setFolios} locale={locale} actorId={activeEmployeeId ?? ""} canMutate={canMutateFolio} /></div>
  </div>;
}
function Summary({ icon: Icon, label, value }: { icon: typeof ReceiptText; label: string; value: string }) {
  return <article className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon className="size-4 text-muted-foreground" /></div><p data-testid={label === "Balance due" || label === "الرصيد المستحق" ? "folio-balance-due-value" : undefined} className="mt-3 text-xl font-semibold tabular-nums">{value}</p></article>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums">{value}</p></div>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-xs font-medium"><span>{label}</span>{children}</label>;
}
