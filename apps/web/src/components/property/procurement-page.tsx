import { useProcurementPreview } from "@/providers/procurement-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { isActivePaymentActor } from "@/services/folio-payment-controls";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ClipboardList, FileCheck2, Truck, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import {
  addProcurementQuote, addProcurementSupplier, createProcurementRequisition,
  issueProcurementOrder, receiveProcurementOrder,
  recordProcurementInvoice, reviewProcurementRequisition, reviewProcurementSupplier,
  selectProcurementQuote, approveProcurementInvoice, createSupplierPaymentDraft, reviewSupplierPayment,
  getSupplierInvoiceBalance, getSupplierPayablesSummary, createSupplierCreditNoteDraft, reviewSupplierCreditNote,
  type ProcurementState, type SupplierPaymentMethod,
} from "@/services/procurement-preview";
import { formatMinorUnits, parseMoneyToMinorUnits, getCurrencyMetadata } from "@/services/money";

const APPROVER_ROLES = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "inventoryManager"];
const PROCUREMENT_ROLES = [...APPROVER_ROLES, "financeDirector", "hrManager", "foodBeverageManager", "maintenanceManager"];
const FINANCE_ROLES = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "financeDirector"];

export function ProcurementPage() {
  const { locale } = usePreferences();
  const { propertyId, properties, previewRole, canAccess } = useWorkspace();
  const ar = locale === "ar";
  const activePropertyId = propertyId || properties[0]?.id || "company-preview";
  const activeProperty = properties.find((item) => item.id === activePropertyId);
  const businessDate = getPropertyLocalDate(new Date(), activeProperty?.timeZone);
  const { state, setState } = useProcurementPreview();
  const { staff, activeEmployeeId } = useStaffWorkPreview();
  const actorActive = isActivePaymentActor(staff, activePropertyId, activeEmployeeId);
  const [department, setDepartment] = useState("Housekeeping");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("piece");
  const [estimatedCost, setEstimatedCost] = useState("0");
  const [requiredBy, setRequiredBy] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [justification, setJustification] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [supplierContact, setSupplierContact] = useState("");
  const [supplierCategory, setSupplierCategory] = useState("");
  const [supplierCurrency, setSupplierCurrency] = useState("SAR");
  const [supplierTerms, setSupplierTerms] = useState("Net 30");
  const [quoteRequisitionId, setQuoteRequisitionId] = useState("");
  const [quoteSupplierId, setQuoteSupplierId] = useState("");
  const [quoteCost, setQuoteCost] = useState("0");
  const [quoteDays, setQuoteDays] = useState("3");
  const [quoteValidUntil, setQuoteValidUntil] = useState("");
  const [supplierReviewReason, setSupplierReviewReason] = useState("");
  const [quoteReason, setQuoteReason] = useState("");
  const [receiveOrderId, setReceiveOrderId] = useState("");
  const [receiveQuantity, setReceiveQuantity] = useState("1");
  const [invoiceOrderId, setInvoiceOrderId] = useState("");
  const [invoiceReference, setInvoiceReference] = useState("");
  const [invoiceQuantity, setInvoiceQuantity] = useState("1");
  const [invoiceTotal, setInvoiceTotal] = useState("0");
  const [invoiceDueDate, setInvoiceDueDate] = useState("");
  const [paymentInvoiceId, setPaymentInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<SupplierPaymentMethod>("bank_transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentReviewReason, setPaymentReviewReason] = useState("");
  const [creditNoteInvoiceId, setCreditNoteInvoiceId] = useState("");
  const [creditNoteReference, setCreditNoteReference] = useState("");
  const [creditNoteAmount, setCreditNoteAmount] = useState("");
  const [creditNoteReason, setCreditNoteReason] = useState("");
  const [creditNoteReviewReason, setCreditNoteReviewReason] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState("requisitions");
  useEffect(() => {
    setDepartment("Housekeeping"); setDescription(""); setQuantity("1"); setUnit("piece"); setEstimatedCost("0");
    setRequiredBy(""); setDeliveryLocation(""); setJustification(""); setSupplierName(""); setSupplierContact("");
    setSupplierCategory(""); setSupplierCurrency("SAR"); setSupplierTerms("Net 30"); setQuoteRequisitionId("");
    setQuoteSupplierId(""); setQuoteCost("0"); setQuoteDays("3"); setQuoteValidUntil(""); setQuoteReason("");
    setSupplierReviewReason(""); setReceiveOrderId(""); setReceiveQuantity("1"); setInvoiceOrderId("");
    setInvoiceReference(""); setInvoiceQuantity("1"); setInvoiceTotal("0"); setInvoiceDueDate(""); setPaymentInvoiceId(""); setPaymentAmount(""); setPaymentMethod("bank_transfer"); setPaymentReference(""); setPaymentReviewReason(""); setCreditNoteInvoiceId(""); setCreditNoteReference(""); setCreditNoteAmount(""); setCreditNoteReason(""); setCreditNoteReviewReason(""); setNotice(""); setActiveTab("requisitions");
  }, [activePropertyId]);

  const manager = APPROVER_ROLES.includes(previewRole);
  const financeManager = FINANCE_ROLES.includes(previewRole);
  const allowed = canAccess("procurement");
  const payables = getSupplierPayablesSummary(state, businessDate);
  const totals = useMemo(() => ({
    pending: state.requisitions.filter((item) => item.status === "pending_approval").length,
    orders: state.orders.filter((item) => item.status === "ordered" || item.status === "partially_received").length,
    suppliers: state.suppliers.filter((item) => item.status === "approved").length,
    discrepancies: state.invoices.filter((item) => item.status === "discrepancy").length,
  }), [state]);
  const commit = (result: { ok: boolean; state?: ProcurementState; error?: string }, success: string) => {
    if (!actorActive || !allowed || !PROCUREMENT_ROLES.includes(previewRole)) { setNotice(ar ? "اختر موظفًا نشطًا في الفندق قبل تسجيل إجراء." : "Select an active property staff actor before recording an action."); return; }
    if (!result.ok || !result.state) {
      const messages: Record<string, string> = {
        missing_fields: ar ? "أكمل الحقول المطلوبة." : "Complete the required fields.",
        invalid_lines: ar ? "راجع الصنف والكمية والوحدة والتكلفة." : "Check item, quantity, unit and estimated cost.",
        duplicate_supplier: ar ? "المورد مسجل بالفعل." : "Supplier already exists.",
        supplier_not_approved: ar ? "المورد غير معتمد." : "Supplier is not approved.",
        request_not_found: ar ? "السجل المطلوب غير موجود." : "Requested record was not found.",
        invalid_status: ar ? "العملية غير متاحة في الحالة الحالية." : "Action is not available in the current state.",
        self_approval: ar ? "لا يمكن لمقدم الطلب اعتماد طلبه." : "A requester cannot approve their own request.",
        missing_reason: ar ? "سبب الاختيار أو الرفض مطلوب." : "A reason is required.",
        quote_required: ar ? "اختر عرضًا موجودًا." : "Select an existing quotation.",
        quote_invalid: ar ? "بيانات العرض غير صالحة أو المورد غير معتمد." : "Quote is invalid or supplier is not approved.",
        order_not_found: ar ? "أمر الشراء غير موجود." : "Purchase order not found.",
        invalid_receipt: ar ? "كمية الاستلام غير صالحة." : "Invalid receipt quantity.",
        receipt_exceeds_order: ar ? "كمية الاستلام تتجاوز الكمية المطلوبة." : "Receipt exceeds ordered quantity.",
        actor_required: ar ? "هوية المنفذ مطلوبة." : "An actor identity is required.",
        invalid_date: ar ? "التاريخ غير صالح." : "Date is invalid.",
        quote_expired: ar ? "انتهت صلاحية عرض السعر." : "Quotation has expired.",
        duplicate_quote_supplier: ar ? "لا يمكن تسجيل أكثر من عرض للمورد نفسه في الطلب." : "Only one quotation per supplier is allowed for a requisition.",
        duplicate_invoice_reference: ar ? "مرجع فاتورة المورد مستخدم بالفعل." : "Supplier invoice reference already exists.",
        multi_line_quote_unsupported: ar ? "هذا المسار التجريبي يدعم بندًا واحدًا لكل طلب حتى تتوفر تسعيرة مستقلة لكل بند." : "This preview supports one line per requisition until per-line quotation pricing is implemented.",
        amount_out_of_range: ar ? "القيمة الإجمالية تتجاوز حدود الحساب الآمن." : "The calculated amount exceeds safe integer limits.",
        invoice_not_matched: ar ? "لا يمكن اعتماد فاتورة غير مطابقة." : "Only a matched invoice can be approved.",
        invoice_already_approved: ar ? "الفاتورة سبق اعتمادها." : "Invoice has already been approved.",
        invoice_due_date_invalid: ar ? "تاريخ الاستحقاق غير صالح." : "Invoice due date is invalid.",
        invoice_not_approved: ar ? "الفاتورة لم تعتمد ماليًا بعد." : "Invoice has not been approved by finance.",
        payment_amount_invalid: ar ? "قيمة الدفعة غير صالحة." : "Payment amount is invalid.",
        payment_exceeds_balance: ar ? "الدفعة تتجاوز الرصيد المتبقي بعد احتساب الدفعات المعلقة." : "Payment exceeds the remaining balance after pending payments.",
        payment_reference_required: ar ? "مرجع التحويل أو الدفع مطلوب لهذه الطريقة." : "A payment reference is required for this method.",
        duplicate_payment_reference: ar ? "مرجع الدفع مستخدم بالفعل لهذا المورد." : "This payment reference is already used for this supplier.",
        payment_not_found: ar ? "سجل الدفعة غير موجود." : "Payment record was not found.",
        payment_not_pending: ar ? "الدفعة ليست في انتظار التأكيد." : "Payment is not awaiting confirmation.",
        payment_reason_required: ar ? "سبب رفض الدفعة مطلوب." : "A rejection reason is required.",
        payment_timestamp_invalid: ar ? "توقيت العملية غير صالح." : "Action timestamp is invalid.",
        invoice_exceeds_received_quantity: ar ? "كمية الفاتورة تتجاوز الكمية المستلمة غير المفوترة من أمر الشراء." : "Invoice quantity exceeds the uninvoiced quantity already received against this purchase order.",
        credit_note_amount_invalid: ar ? "قيمة الإشعار الدائن غير صالحة." : "Credit note amount is invalid.",
        credit_note_reference_required: ar ? "مرجع الإشعار الدائن مطلوب." : "Credit note reference is required.",
        duplicate_credit_note_reference: ar ? "مرجع الإشعار الدائن مستخدم بالفعل لهذا المورد." : "This credit note reference already exists for this supplier.",
        credit_note_reason_required: ar ? "سبب الإشعار الدائن مطلوب." : "Credit note reason is required.",
        credit_note_not_found: ar ? "الإشعار الدائن غير موجود." : "Credit note was not found.",
        credit_note_not_pending: ar ? "الإشعار الدائن ليس في انتظار المراجعة." : "Credit note is not pending review.",
        credit_note_exceeds_balance: ar ? "قيمة الإشعار تتجاوز رصيد الفاتورة المتاح." : "Credit note exceeds the available invoice balance.",
      };
      setNotice(messages[result.error ?? ""] ?? (ar ? "تعذر تنفيذ العملية." : "Unable to complete the action."));
      return;
    }
    setState(result.state);
    setNotice(success);
  };
  const createRequest = () => {
    const cost = parseMoneyToMinorUnits(estimatedCost, activeProperty?.currency ?? "");
    if (cost === null) return setNotice(ar ? "راجع دقة عملة العقار." : "Review property currency precision.");
    const result = createProcurementRequisition(state, {
      propertyId: activePropertyId, department, requesterId: activeEmployeeId,
      lines: [{ description, quantity: Number(quantity), unit, estimatedUnitCostMinor: cost }],
      requiredBy, deliveryLocation, justification,
    });
    commit(result, ar ? "تم إنشاء طلب الشراء وإرساله للمراجعة." : "Requisition created and submitted for review.");
    if (result.ok) { setDescription(""); setJustification(""); setQuantity("1"); }
  };
  const createSupplier = () => {
    const result = addProcurementSupplier(state, { name: supplierName, contact: supplierContact, categories: supplierCategory.split(",").map((value) => value.trim()).filter(Boolean), currency: supplierCurrency, paymentTerms: supplierTerms });
    commit(result, ar ? "تم تسجيل المورد بحالة انتظار التأهيل." : "Supplier registered as pending qualification.");
    if (result.ok) { setSupplierName(""); setSupplierContact(""); setSupplierCategory(""); }
  };
  const approveSupplier = (supplierId: string, decision: "approve" | "suspend") => {
    if (!manager) return setNotice(ar ? "الصلاحية غير كافية." : "Insufficient preview role.");
    const result = reviewProcurementSupplier(state, { supplierId, actorId: activeEmployeeId, decision, ...(decision === "suspend" ? { reason: supplierReviewReason } : {}) });
    commit(result, ar ? "تم تحديث حالة المورد." : "Supplier status updated.");
    if (result.ok && decision === "suspend") setSupplierReviewReason("");
  };
  const approveRequest = (requisitionId: string, decision: "approve" | "reject") => {
    if (!manager) return setNotice(ar ? "الصلاحية غير كافية." : "Insufficient preview role.");
    commit(reviewProcurementRequisition(state, { requisitionId, actorId: activeEmployeeId, decision, reason: decision === "reject" ? "مراجعة المعاينة" : "" }), ar ? "تم تحديث حالة الطلب." : "Requisition status updated.");
  };
  const addQuote = () => {
    const request = state.requisitions.find((item) => item.id === quoteRequisitionId);
    if (!request) return setNotice(ar ? "اختر طلبًا معتمدًا." : "Choose an approved requisition.");
    const supplier = state.suppliers.find((item) => item.id === quoteSupplierId);
    const cost = supplier ? parseMoneyToMinorUnits(quoteCost, supplier.currency) : null;
    if (cost === null) return setNotice(ar ? "راجع دقة عملة المورد." : "Review supplier currency precision.");
    const result = addProcurementQuote(state, { requisitionId: request.id, quote: { supplierId: quoteSupplierId, unitCostMinor: cost, deliveryDays: Number(quoteDays), validUntil: quoteValidUntil, conditions: "" }, businessDate });
    commit(result, ar ? "تم تسجيل العرض ويمكن إضافة عروض أخرى للمقارنة." : "Quotation recorded; additional supplier quotes can be added for comparison.");
    if (result.ok) setQuoteValidUntil("");
  };
  const chooseQuote = (rfqId: string, supplierId: string) => {
    const result = selectProcurementQuote(state, { rfqId, supplierId, reason: quoteReason, businessDate });
    commit(result, ar ? "تم توثيق اختيار المورد." : "Supplier selection recorded.");
    if (result.ok) setQuoteReason("");
  };
  const issueOrder = (requisitionId: string) => {
    if (!manager) return setNotice(ar ? "يلزم دور مخول لإصدار أمر الشراء." : "An authorized role is required to issue a PO.");
    commit(issueProcurementOrder(state, { requisitionId, actorId: activeEmployeeId, businessDate }), ar ? "تم إصدار أمر الشراء في المعاينة." : "Purchase order issued in preview.");
  };
  const receiveOrder = (orderId: string, quantityValue: string) => {
    commit(receiveProcurementOrder(state, { orderId, quantity: Number(quantityValue) }), ar ? "تم تسجيل الاستلام الجزئي أو الكامل." : "Partial or full receipt recorded.");
  };
  const recordInvoice = () => {
    const order = state.orders.find((item) => item.id === invoiceOrderId);
    const total = order ? parseMoneyToMinorUnits(invoiceTotal, order.currency) : null;
    if (!actorActive || total === null) return setNotice(ar ? "راجع الموظف والعملة والمبلغ." : "Review actor, currency and amount.");
    const result = recordProcurementInvoice(state, { orderId: invoiceOrderId, supplierReference: invoiceReference, invoicedQuantity: Number(invoiceQuantity), invoicedTotalMinor: total, recordedBy: activeEmployeeId, recordedAt: new Date().toISOString() });
    commit(result, result.ok && result.value.status === "matched" ? (ar ? "الفاتورة متطابقة مبدئيًا وجاهزة لتسليمها للمالية." : "Invoice provisionally matched and ready for finance handoff.") : (ar ? "تم تسجيل الفاتورة مع وجود فرق يحتاج مراجعة المالية." : "Invoice recorded with a discrepancy for finance review."));
  };
  const approveInvoice = (invoiceId: string) => {
    if (!financeManager) return setNotice(ar ? "اعتماد الفاتورة يتطلب صلاحية مالية." : "Finance permission is required to approve an invoice.");
    const result = approveProcurementInvoice(state, { invoiceId, actorId: activeEmployeeId, dueDate: invoiceDueDate, approvedAt: new Date().toISOString() });
    commit(result, ar ? "تم اعتماد الفاتورة في المعاينة فقط؛ لم ينشأ قيد أو تحويل." : "Invoice approved in preview only; no journal or transfer was created.");
  };
  const createPayment = () => {
    const invoice = state.invoices.find((item) => item.id === paymentInvoiceId);
    const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
    if (!invoice || !order) return setNotice(ar ? "اختر فاتورة معتمدة." : "Select an approved invoice.");
    const amountMinor = parseMoneyToMinorUnits(paymentAmount, order.currency);
    if (amountMinor === null) return setNotice(ar ? "أدخل مبلغًا صحيحًا وفق دقة العملة." : "Enter a valid amount using the currency precision.");
    const result = createSupplierPaymentDraft(state, { invoiceId: invoice.id, amountMinor, method: paymentMethod, reference: paymentReference, createdBy: activeEmployeeId, createdAt: new Date().toISOString() });
    commit(result, ar ? "تم تسجيل تعليمات الدفع في انتظار التحقق؛ لم يتم تنفيذ تحويل خارجي." : "Payment instruction recorded pending verification; no external transfer was executed.");
    if (result.ok) { setPaymentAmount(""); setPaymentReference(""); }
  };
  const reviewPayment = (paymentId: string, decision: "confirm" | "reject") => {
    if (!financeManager) return setNotice(ar ? "الصلاحية المالية مطلوبة لمراجعة الدفعات." : "Finance permission is required to review payments.");
    if (!paymentReviewReason.trim()) return setNotice(ar ? "دليل المراجعة أو سبب الرفض مطلوب." : "Review evidence or rejection reason is required.");
    const result = reviewSupplierPayment(state, { paymentId, actorId: activeEmployeeId, decision, reason: paymentReviewReason, reviewedAt: new Date().toISOString() });
    commit(result, decision === "confirm" ? (ar ? "تم تأكيد الدفعة يدويًا وتحديث رصيد المورد." : "Payment manually confirmed and supplier balance updated.") : (ar ? "تم رفض الدفعة مع حفظ السبب." : "Payment rejected and reason recorded."));
    if (result.ok) setPaymentReviewReason("");
  };
  const createCreditNote = () => {
    const invoice = state.invoices.find((item) => item.id === creditNoteInvoiceId);
    const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
    if (!invoice || !order) return setNotice(ar ? "اختر فاتورة معتمدة." : "Select an approved invoice.");
    const amountMinor = parseMoneyToMinorUnits(creditNoteAmount, order.currency);
    if (amountMinor === null) return setNotice(ar ? "أدخل قيمة صحيحة للإشعار الدائن." : "Enter a valid credit note amount.");
    const result = createSupplierCreditNoteDraft(state, { invoiceId: invoice.id, reference: creditNoteReference, amountMinor, reason: creditNoteReason, createdBy: activeEmployeeId, createdAt: new Date().toISOString() });
    commit(result, ar ? "تم تسجيل الإشعار الدائن في انتظار اعتماد مالي مستقل." : "Credit note recorded pending independent finance approval.");
    if (result.ok) { setCreditNoteInvoiceId(""); setCreditNoteReference(""); setCreditNoteAmount(""); setCreditNoteReason(""); }
  };
  const reviewCreditNote = (creditNoteId: string, decision: "approve" | "reject") => {
    if (!financeManager) return setNotice(ar ? "الصلاحية المالية مطلوبة لمراجعة الإشعارات الدائنة." : "Finance permission is required to review credit notes.");
    if (!creditNoteReviewReason.trim()) return setNotice(ar ? "دليل المراجعة أو سبب الرفض مطلوب." : "Review evidence or rejection reason is required.");
    const result = reviewSupplierCreditNote(state, { creditNoteId, actorId: activeEmployeeId, decision, reason: creditNoteReviewReason, reviewedAt: new Date().toISOString() });
    commit(result, decision === "approve" ? (ar ? "تم اعتماد الإشعار الدائن وتحديث المستحق." : "Credit note approved and payable balance updated.") : (ar ? "تم رفض الإشعار الدائن مع حفظ السبب." : "Credit note rejected with reason recorded."));
    if (result.ok) setCreditNoteReviewReason("");
  };
  const money = (amountMinor: number, currency: string) => formatMinorUnits(amountMinor, currency, locale);
  const selectInvoiceForPayment = (invoiceId: string) => {
    const invoice = state.invoices.find((item) => item.id === invoiceId);
    const balance = invoice ? getSupplierInvoiceBalance(state, invoice.id) : null;
    const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
    if (balance === null || !order) return;
    const exponent = getCurrencyMetadata(order.currency)?.minorUnitExponent ?? 2;
    setPaymentInvoiceId(invoiceId);
    setPaymentAmount((balance / (10 ** exponent)).toFixed(exponent));
    setActiveTab("invoices");
  };
  if (!allowed || !PROCUREMENT_ROLES.includes(previewRole)) return <div className="panel p-6"><PermissionDenied /></div>;

  return <main className="space-y-5">
    <p className="text-xs text-muted-foreground">{ar ? "الموظف التجريبي الحالي: " : "Current preview staff actor: "}{actorActive ? activeEmployeeId : "—"} · {ar ? "اختر الموظف من مهامي." : "Select an active actor in My Work."}</p>
    <PageHeader crumb={ar ? "سلسلة الإمداد" : "Supply chain"} title={ar ? "المشتريات والموردون" : "Procurement & suppliers"} subtitle={ar ? "دورة الطلب والتأهيل والمقارنة وأوامر الشراء والاستلام ومطابقة الفواتير." : "Requisitions, supplier qualification, quotation comparison, purchase orders, receiving and invoice matching."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "هذه بيانات تجريبية محلية لا تحفظ على الخادم ولا تنشئ التزامًا مع مورد أو قيدًا ماليًا. حدود الاعتماد والعملات والضرائب وسياسات الميزانية تظل غير محددة حتى اعتمادها." : "Local demo data only: nothing is persisted, no supplier commitment or accounting entry is created. Approval limits, currencies, taxes and budget policies remain configurable until approved."}</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={ClipboardList} label={ar ? "طلبات تنتظر الاعتماد" : "Pending requisitions"} value={totals.pending} />
      <Metric icon={Truck} label={ar ? "أوامر مفتوحة" : "Open purchase orders"} value={totals.orders} />
      <Metric icon={Users} label={ar ? "موردون معتمدون" : "Approved suppliers"} value={totals.suppliers} />
      <Metric icon={FileCheck2} label={ar ? "فروق فواتير" : "Invoice discrepancies"} value={totals.discrepancies} />
    </div>
    {notice && <p role="status" className="rounded-md border p-3 text-sm">{notice}</p>}
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
      <TabsList className="h-auto flex-wrap">
        <TabsTrigger value="requisitions">{ar ? "طلبات الشراء" : "Requisitions"}</TabsTrigger>
        <TabsTrigger value="suppliers">{ar ? "الموردون" : "Suppliers"}</TabsTrigger>
        <TabsTrigger value="quotes">{ar ? "عروض الأسعار" : "RFQs & quotes"}</TabsTrigger>
        <TabsTrigger value="orders">{ar ? "أوامر الشراء والاستلام" : "Orders & receiving"}</TabsTrigger>
        <TabsTrigger value="invoices">{ar ? "الفواتير" : "Invoices"}</TabsTrigger>
      </TabsList>
      <TabsContent value="requisitions" className="space-y-4">
        <section className="rounded-lg border p-4 space-y-3"><h2 className="font-semibold">{ar ? "إنشاء طلب احتياج" : "Create purchase requisition"}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={ar ? "القسم" : "Department"}><Input value={department} onChange={(e) => setDepartment(e.target.value)} /></Field>
            <Field label={ar ? "الصنف أو الخدمة" : "Item or service"}><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <Field label={ar ? "الكمية" : "Quantity"}><Input inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></Field>
            <Field label={ar ? "الوحدة" : "Unit"}><Input value={unit} onChange={(e) => setUnit(e.target.value)} /></Field>
            <Field label={ar ? "التكلفة التقديرية للوحدة" : "Estimated unit cost"}><Input inputMode="decimal" value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} /></Field>
            <Field label={ar ? "مطلوب قبل" : "Required by"}><Input type="date" min={businessDate} value={requiredBy} onChange={(e) => setRequiredBy(e.target.value)} /></Field>
            <Field label={ar ? "موقع التسليم" : "Delivery location"}><Input value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)} /></Field>
            <Field label={ar ? "مبرر الاحتياج" : "Business justification"}><Input value={justification} onChange={(e) => setJustification(e.target.value)} /></Field>
          </div><Button onClick={createRequest}>{ar ? "إرسال للمراجعة" : "Submit for review"}</Button>
        </section>
        <Records empty={ar ? "لا توجد طلبات شراء." : "No requisitions yet."}>{state.requisitions.map((item) => <article key={item.id} className="rounded-lg border p-3 space-y-2"><div className="flex flex-wrap justify-between gap-2"><strong>{item.id} · {item.lines.map((line) => line.description).join(", ")}</strong><Badge variant="outline">{item.status}</Badge></div><p className="text-sm text-muted-foreground">{item.department} · {item.lines.reduce((sum, line) => sum + line.quantity, 0)} · {item.requiredBy} · {item.deliveryLocation}</p><p className="text-sm">{item.justification}</p>{item.status === "pending_approval" && manager && <div className="flex gap-2"><Button size="sm" onClick={() => approveRequest(item.id, "approve")}>{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="outline" onClick={() => approveRequest(item.id, "reject")}>{ar ? "رفض" : "Reject"}</Button></div>}{item.status === "approved" && <Button size="sm" onClick={() => { setQuoteRequisitionId(item.id); setActiveTab("quotes"); }}>{ar ? "تجهيز RFQ" : "Prepare RFQ"}</Button>}</article>)}</Records>
      </TabsContent>
      <TabsContent value="suppliers" className="space-y-4">
        <section className="rounded-lg border p-4 space-y-3"><h2 className="font-semibold">{ar ? "تسجيل مورد" : "Register supplier"}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label={ar ? "الاسم التجاري" : "Business name"}><Input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} /></Field><Field label={ar ? "بيانات التواصل" : "Contact details"}><Input value={supplierContact} onChange={(e) => setSupplierContact(e.target.value)} /></Field><Field label={ar ? "الفئات (افصل بفاصلة)" : "Categories (comma separated)"}><Input value={supplierCategory} onChange={(e) => setSupplierCategory(e.target.value)} /></Field><Field label={ar ? "العملة" : "Currency"}><Input value={supplierCurrency} onChange={(e) => setSupplierCurrency(e.target.value)} /></Field><Field label={ar ? "شروط الدفع" : "Payment terms"}><Input value={supplierTerms} onChange={(e) => setSupplierTerms(e.target.value)} /></Field></div><Button onClick={createSupplier}>{ar ? "إضافة المورد" : "Add supplier"}</Button></section>
        <Field label={ar ? "سبب تعليق المورد" : "Supplier suspension reason"}><Input value={supplierReviewReason} onChange={(e) => setSupplierReviewReason(e.target.value)} /></Field><Records empty={ar ? "لا يوجد موردون." : "No suppliers."}>{state.suppliers.map((supplier) => <article key={supplier.id} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3"><div><strong>{supplier.name}</strong><p className="text-sm text-muted-foreground">{supplier.contact} · {supplier.categories.join("، ")} · {supplier.currency} · {supplier.paymentTerms}</p></div><div className="flex items-center gap-2"><Badge variant="outline">{supplier.status}</Badge>{manager && supplier.status === "pending_review" && <Button size="sm" onClick={() => approveSupplier(supplier.id, "approve")}>{ar ? "اعتماد" : "Approve"}</Button>}{manager && supplier.status === "approved" && <Button size="sm" variant="outline" disabled={!supplierReviewReason.trim()} onClick={() => approveSupplier(supplier.id, "suspend")}>{ar ? "تعليق" : "Suspend"}</Button>}</div></article>)}</Records>
      </TabsContent>
      <TabsContent value="quotes" className="space-y-4">
        <section className="rounded-lg border p-4 space-y-3"><h2 className="font-semibold">{ar ? "تسجيل عرض مورد" : "Record supplier quotation"}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label={ar ? "طلب معتمد" : "Approved requisition"}><select aria-label={ar ? "طلب معتمد" : "Approved requisition"} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={quoteRequisitionId} onChange={(e) => setQuoteRequisitionId(e.target.value)}><option value="">{ar ? "اختر الطلب" : "Select requisition"}</option>{state.requisitions.filter((item) => item.status === "approved").map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}</select></Field><Field label={ar ? "المورد المعتمد" : "Approved supplier"}><select aria-label={ar ? "المورد المعتمد" : "Approved supplier"} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={quoteSupplierId} onChange={(e) => setQuoteSupplierId(e.target.value)}><option value="">{ar ? "اختر المورد" : "Select supplier"}</option>{state.suppliers.filter((item) => item.status === "approved").map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label={ar ? "سعر الوحدة" : "Unit price"}><Input value={quoteCost} onChange={(e) => setQuoteCost(e.target.value)} /></Field><Field label={ar ? "مدة التوريد بالأيام" : "Lead time (days)"}><Input value={quoteDays} onChange={(e) => setQuoteDays(e.target.value)} /></Field><Field label={ar ? "العرض صالح حتى" : "Quote valid until"}><Input type="date" min={businessDate} value={quoteValidUntil} onChange={(e) => setQuoteValidUntil(e.target.value)} /></Field></div><Button onClick={addQuote}>{ar ? "تسجيل العرض" : "Record quote"}</Button></section>
        <Records empty={ar ? "لا توجد طلبات عروض." : "No RFQs yet."}>{state.rfqs.map((rfq) => <article key={rfq.id} className="rounded-lg border p-3 space-y-2"><strong>{rfq.id} · {rfq.requisitionId}</strong>{rfq.quotes.map((quote) => <div key={quote.supplierId} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{state.suppliers.find((supplier) => supplier.id === quote.supplierId)?.name} · {money(quote.unitCostMinor, state.suppliers.find((supplier) => supplier.id === quote.supplierId)?.currency ?? "")} · {quote.deliveryDays} {ar ? "يوم" : "days"}</span><Button size="sm" variant="outline" disabled={!!rfq.selectedSupplierId} onClick={() => chooseQuote(rfq.id, quote.supplierId)}>{rfq.selectedSupplierId === quote.supplierId ? (ar ? "تم الاختيار" : "Selected") : (ar ? "اختيار العرض" : "Select quote")}</Button></div>)}<Field label={ar ? "مبرر الاختيار" : "Selection rationale"}><Input value={quoteReason} onChange={(e) => setQuoteReason(e.target.value)} /></Field>{rfq.selectedSupplierId && state.requisitions.find((item) => item.id === rfq.requisitionId)?.approverId === activeEmployeeId && <p className="text-xs text-muted-foreground">{ar ? "إصدار الأمر يحتاج موظفًا مختلفًا عن معتمد الطلب." : "Order issuance requires an actor different from the requisition approver."}</p>}{rfq.selectedSupplierId && <Button size="sm" disabled={!manager || !actorActive || state.requisitions.find((item) => item.id === rfq.requisitionId)?.approverId === activeEmployeeId} onClick={() => issueOrder(rfq.requisitionId)}>{ar ? "إصدار أمر الشراء" : "Issue purchase order"}</Button>}</article>)}</Records>
      </TabsContent>
      <TabsContent value="orders" className="space-y-3"><Records empty={ar ? "لا توجد أوامر شراء." : "No purchase orders."}>{state.orders.map((order) => <article key={order.id} className="rounded-lg border p-3 space-y-2"><div className="flex justify-between gap-2"><strong>{order.id} · {order.supplierId}</strong><Badge variant="outline">{order.status}</Badge></div><p className="text-sm text-muted-foreground">{order.receivedQuantity} / {order.orderedQuantity} · {order.currency}</p>{order.status !== "received" && <div className="flex flex-wrap gap-2"><Input className="max-w-32" value={receiveOrderId === order.id ? receiveQuantity : String(order.orderedQuantity - order.receivedQuantity)} onChange={(e) => { setReceiveOrderId(order.id); setReceiveQuantity(e.target.value); }} /><Button size="sm" onClick={() => receiveOrder(order.id, receiveOrderId === order.id ? receiveQuantity : String(order.orderedQuantity - order.receivedQuantity))}>{ar ? "تسجيل استلام" : "Record receipt"}</Button></div>}</article>)}</Records></TabsContent>
      <TabsContent value="invoices" className="space-y-4">
        <section className="rounded-lg border p-4 space-y-3"><h2 className="font-semibold">{ar ? "تسجيل فاتورة مورد للمطابقة" : "Record supplier invoice for matching"}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={ar ? "أمر الشراء" : "Purchase order"}><select aria-label={ar ? "أمر الشراء" : "Purchase order"} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={invoiceOrderId} onChange={(e) => setInvoiceOrderId(e.target.value)}><option value="">{ar ? "اختر أمرًا" : "Select order"}</option>{state.orders.map((order) => <option key={order.id} value={order.id}>{order.id}</option>)}</select></Field>
          <Field label={ar ? "مرجع فاتورة المورد" : "Supplier invoice reference"}><Input value={invoiceReference} onChange={(e) => setInvoiceReference(e.target.value)} /></Field>
          <Field label={ar ? "الكمية المفوترة" : "Invoiced quantity"}><Input value={invoiceQuantity} onChange={(e) => setInvoiceQuantity(e.target.value)} /></Field>
          <Field label={ar ? "إجمالي الفاتورة" : "Invoice total"}><Input value={invoiceTotal} onChange={(e) => setInvoiceTotal(e.target.value)} /></Field>
          <Field label={ar ? "تاريخ استحقاق الفاتورة" : "Invoice due date"}><Input type="date" value={invoiceDueDate} onChange={(e) => setInvoiceDueDate(e.target.value)} /></Field>
        </div><Button onClick={recordInvoice}>{ar ? "تسجيل وفحص المطابقة" : "Record & check match"}</Button></section>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={FileCheck2} label={ar ? "إجمالي الفواتير المعتمدة" : "Approved invoices"} value={payables.invoiceCount} />
          <Metric icon={Users} label={ar ? "فواتير غير مطابقة" : "Disputed invoices"} value={totals.discrepancies} />
        </section>
        {Object.keys(payables.byCurrency).length > 0 && <section className="space-y-2"><h3 className="font-semibold">{ar ? "أرصدة الموردين حسب العملة" : "Supplier payables by currency"}</h3><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(payables.byCurrency).map(([currency, summary]) => <article key={currency} className="rounded-lg border p-3 space-y-2"><div className="flex justify-between gap-2"><strong>{currency}</strong><Badge variant="outline">{summary.invoiceCount} {ar ? "فاتورة" : "invoices"}</Badge></div><p className="text-sm">{ar ? "إجمالي الفواتير" : "Invoiced"}: {money(summary.totalInvoicedMinor, currency)}</p><p className="text-sm">{ar ? "المدفوع" : "Paid"}: {money(summary.totalPaidMinor, currency)}</p><p className="text-sm">{ar ? "إشعارات دائنة معتمدة" : "Approved credits"}: {money(summary.totalCreditsMinor, currency)}</p><p className="text-sm font-semibold">{ar ? "المتبقي" : "Outstanding"}: {money(summary.outstandingMinor, currency)}</p><p className="text-xs text-muted-foreground">{ar ? "متأخر" : "Overdue"}: {money(summary.overdueMinor, currency)} · {ar ? "غير مستحق" : "Not due"}: {money(summary.notDueMinor, currency)}</p></article>)}</div></section>}
        <Records empty={ar ? "لا توجد فواتير." : "No invoices."}>{state.invoices.map((invoice) => {
          const order = state.orders.find((item) => item.id === invoice.orderId);
          const balance = getSupplierInvoiceBalance(state, invoice.id) ?? invoice.invoicedTotalMinor;
          return <article data-testid="supplier-invoice-record" key={invoice.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex flex-wrap justify-between gap-2"><strong>{invoice.id} · {invoice.supplierReference} · {invoice.orderId}</strong><Badge variant="outline">{invoice.status}</Badge></div>
            <p className="text-sm text-muted-foreground">{ar ? "المورد" : "Supplier"}: {state.suppliers.find((item) => item.id === order?.supplierId)?.name ?? order?.supplierId} · {ar ? "إجمالي الفاتورة" : "Invoice total"}: {order ? money(invoice.invoicedTotalMinor, order.currency) : invoice.invoicedTotalMinor} · {ar ? "المتبقي" : "Balance"}: <span data-testid="supplier-invoice-balance">{order ? money(balance, order.currency) : balance}</span> · {invoice.dueDate ? (ar ? "الاستحقاق" : "Due") + ": " + invoice.dueDate : ""}</p>
            <div className="flex flex-wrap gap-2">
              {invoice.status === "matched" && financeManager && <Button size="sm" disabled={!actorActive || invoice.recordedBy === activeEmployeeId || !invoiceDueDate} onClick={() => approveInvoice(invoice.id)}>{ar ? "اعتماد مالي" : "Finance approve"}</Button>}
              {["approved", "partially_paid"].includes(invoice.status) && balance > 0 && <><Button size="sm" variant="outline" onClick={() => selectInvoiceForPayment(invoice.id)}>{ar ? "تسجيل دفعة" : "Record payment"}</Button><Button size="sm" variant="outline" onClick={() => { setCreditNoteInvoiceId(invoice.id); setActiveTab("invoices"); }}>{ar ? "إشعار دائن" : "Credit note"}</Button></>}
            </div>
          </article>;
        })}</Records>
        {paymentInvoiceId && (() => {
          const invoice = state.invoices.find((item) => item.id === paymentInvoiceId);
          const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
          if (!invoice || !order || !["approved", "partially_paid"].includes(invoice.status)) return null;
          return <section className="rounded-lg border p-4 space-y-3">
            <h2 className="font-semibold">{ar ? "تسجيل دفعة للمورد" : "Record supplier payment"} · {invoice.id}</h2>
            <p className="text-xs text-muted-foreground">{ar ? "هذه تعليمات دفع تجريبية؛ لا يتم إرسال تحويل أو تنفيذ سداد خارجي." : "This is a preview payment instruction; no external transfer or settlement is executed."}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={ar ? "المبلغ" : "Amount"}><Input value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} /></Field>
              <Field label={ar ? "طريقة الدفع" : "Payment method"}><select aria-label={ar ? "طريقة الدفع" : "Payment method"} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as SupplierPaymentMethod)}><option value="bank_transfer">{ar ? "تحويل بنكي" : "Bank transfer"}</option><option value="cash">{ar ? "نقدي" : "Cash"}</option><option value="card_pos">{ar ? "بطاقة / POS" : "Card / POS"}</option><option value="instapay_wallet">{ar ? "إنستاباي / محفظة" : "Instapay / wallet"}</option></select></Field>
              <Field label={ar ? "مرجع العملية (إلزامي لغير النقدي)" : "Transaction reference (required except cash)"}><Input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} /></Field>
            </div>
            <div className="flex flex-wrap gap-2"><Button onClick={createPayment}>{ar ? "حفظ تعليمات الدفع" : "Save payment instruction"}</Button><Button variant="outline" onClick={() => setPaymentInvoiceId("")}>{ar ? "إغلاق" : "Close"}</Button></div>
          </section>;
        })()}
        {creditNoteInvoiceId && (() => {
          const invoice = state.invoices.find((item) => item.id === creditNoteInvoiceId);
          const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
          if (!invoice || !order || !["approved", "partially_paid"].includes(invoice.status)) return null;
          return <section className="rounded-lg border p-4 space-y-3">
            <h2 className="font-semibold">{ar ? "تسجيل إشعار دائن للمورد" : "Record supplier credit note"} · {invoice.id}</h2>
            <p className="text-xs text-muted-foreground">{ar ? "الإشعار لا يخفض المستحق إلا بعد مراجعة واعتماد مستقلين." : "A credit note does not reduce the payable until independently reviewed and approved."}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={ar ? "مرجع الإشعار" : "Credit note reference"}><Input value={creditNoteReference} onChange={(e) => setCreditNoteReference(e.target.value)} /></Field>
              <Field label={ar ? "قيمة الإشعار" : "Credit amount"}><Input value={creditNoteAmount} onChange={(e) => setCreditNoteAmount(e.target.value)} /></Field>
              <Field label={ar ? "سبب الإشعار" : "Reason"}><Input value={creditNoteReason} onChange={(e) => setCreditNoteReason(e.target.value)} /></Field>
            </div>
            <div className="flex flex-wrap gap-2"><Button onClick={createCreditNote}>{ar ? "حفظ الإشعار" : "Save credit note"}</Button><Button variant="outline" onClick={() => setCreditNoteInvoiceId("")}>{ar ? "إغلاق" : "Close"}</Button></div>
          </section>;
        })()}
        {state.creditNotes.length > 0 && <section className="space-y-3"><h2 className="font-semibold">{ar ? "سجل الإشعارات الدائنة" : "Supplier credit notes"}</h2>
          <Field label={ar ? "دليل مراجعة الإشعار أو سبب الرفض" : "Credit note review evidence or rejection reason"}><Input value={creditNoteReviewReason} onChange={(e) => setCreditNoteReviewReason(e.target.value)} /></Field>
          {state.creditNotes.map((credit) => {
            const invoice = state.invoices.find((item) => item.id === credit.invoiceId);
            const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
            return <article data-testid="supplier-credit-record" key={credit.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex flex-wrap justify-between gap-2"><strong>{credit.id} · {credit.reference} · {invoice?.supplierReference ?? credit.invoiceId}</strong><Badge variant="outline">{credit.status}</Badge></div>
              <p className="text-sm text-muted-foreground">{order ? money(credit.amountMinor, order.currency) : credit.amountMinor} · {credit.reason} · {credit.createdAt}</p>
              {credit.status === "pending_review" && financeManager && <div className="flex flex-wrap gap-2"><Button size="sm" disabled={!actorActive || credit.createdBy === activeEmployeeId || !creditNoteReviewReason.trim()} onClick={() => reviewCreditNote(credit.id, "approve")}>{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="outline" disabled={!creditNoteReviewReason.trim()} onClick={() => reviewCreditNote(credit.id, "reject")}>{ar ? "رفض" : "Reject"}</Button></div>}
              <p className="text-xs break-words text-muted-foreground">{ar ? "المسجل" : "Recorded by"}: {credit.createdBy}{credit.approvedBy ? " · " + (ar ? "المراجع" : "Reviewed by") + ": " + credit.approvedBy + " · " + (credit.reviewEvidence ?? "—") : ""}</p>{credit.rejectionReason && <p className="text-xs text-muted-foreground">{credit.rejectionReason}</p>}
            </article>;
          })}
        </section>}
        {state.payments.length > 0 && <section className="space-y-3"><h2 className="font-semibold">{ar ? "سجل دفعات الموردين" : "Supplier payment register"}</h2>
          <Field label={ar ? "دليل مراجعة الدفعة أو سبب الرفض" : "Payment review evidence or rejection reason"}><Input value={paymentReviewReason} onChange={(e) => setPaymentReviewReason(e.target.value)} /></Field>
          {state.payments.map((payment) => {
            const invoice = state.invoices.find((item) => item.id === payment.invoiceId);
            const order = invoice && state.orders.find((item) => item.id === invoice.orderId);
            return <article data-testid="supplier-payment-record" key={payment.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex flex-wrap justify-between gap-2"><strong>{payment.id} · {invoice?.supplierReference ?? payment.invoiceId}</strong><Badge variant="outline">{payment.status}</Badge></div>
              <p className="text-sm text-muted-foreground">{order ? money(payment.amountMinor, order.currency) : payment.amountMinor} · {payment.method} · {payment.reference || (ar ? "دون مرجع نقدي" : "Cash — no external reference")} · {payment.createdAt}</p>
              {payment.status === "pending_confirmation" && financeManager && <div className="flex flex-wrap gap-2"><Button size="sm" disabled={!actorActive || payment.createdBy === activeEmployeeId || !paymentReviewReason.trim()} onClick={() => reviewPayment(payment.id, "confirm")}>{ar ? "تأكيد بعد التحقق" : "Confirm after verification"}</Button><Button size="sm" variant="outline" disabled={!paymentReviewReason.trim()} onClick={() => reviewPayment(payment.id, "reject")}>{ar ? "رفض" : "Reject"}</Button></div>}
              <p className="text-xs break-words text-muted-foreground">{ar ? "المسجل" : "Recorded by"}: {payment.createdBy}{payment.confirmedBy ? " · " + (ar ? "المراجع" : "Reviewed by") + ": " + payment.confirmedBy + " · " + (payment.reviewEvidence ?? "—") : ""}</p>{payment.rejectionReason && <p className="text-xs text-muted-foreground">{payment.rejectionReason}</p>}
            </article>;
          })}
        </section>}
      </TabsContent>
    </Tabs>
    <p className="text-xs text-muted-foreground">{ar ? "الاستلام هنا يسجل محضرًا تجريبيًا فقط؛ لا يغير أرصدة المخزون. تسليم الاستلام إلى وحدة المخزون والاعتماد المالي الحقيقي يتطلبان تكامل الخادم لاحقًا." : "Receiving here records a preview receipt only; it does not change inventory balances. Posting to inventory and real finance approval require a future server integration."}</p>
  </main>;
}
function Metric({ icon: Icon, label, value }: { icon: typeof ClipboardList; label: string; value: number }) { return <div className="rounded-lg border p-3"><div className="flex items-center gap-2 text-muted-foreground"><Icon className="size-4" /><span className="text-xs">{label}</span></div><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block space-y-1.5 text-sm"><span className="text-muted-foreground">{label}</span>{children}</label>; }
function Records({ children, empty }: { children: ReactNode; empty: string }) { const hasRecords = Array.isArray(children) ? children.length > 0 : Boolean(children); return <div className="space-y-2">{hasRecords ? children : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{empty}</p>}</div>; }
