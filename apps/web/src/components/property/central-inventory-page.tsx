import { useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowLeftRight, Boxes, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import {
  createInventoryPreview,
  createInventoryPortfolioState,
  createInventoryPortfolioTransfer,
  createInventoryPortfolioReturnTransfer,
  reviewInventoryPortfolioTransfer,
  dispatchInventoryPortfolioTransfer,
  receiveInventoryPortfolioTransfer,
  availableQuantity,
  getRemainingInventoryPortfolioReturnQuantity,
  getInventoryPortfolioInTransitQuantity,
  getInventoryPortfolioUnitSummary,
  canApproveInventoryPortfolioTransfer,
  type InventoryPortfolioState,
  type InventoryNetworkNode,
  type InventoryPortfolioTransfer,
} from "@/services/inventory-preview";
import type { Property } from "@/types";

const CENTRAL_NODE_ID = "company-central-warehouse";

export function CentralInventoryPage({
  properties,
  actorEmployeeId,
  actorRole,
}: {
  properties: Property[];
  actorEmployeeId: string | undefined;
  actorRole: string;
}) {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const canApproveTransfer = canApproveInventoryPortfolioTransfer(actorRole);
  const [portfolio, setPortfolio] = useState<InventoryPortfolioState>(() => buildPortfolio(properties));
  const [sourceNodeId, setSourceNodeId] = useState(CENTRAL_NODE_ID);
  const [destinationNodeId, setDestinationNodeId] = useState(properties[0]?.id ?? "");
  const [itemSku, setItemSku] = useState("LIN-001");
  const [sourceLocationId, setSourceLocationId] = useState("LOC-MAIN");
  const [destinationLocationId, setDestinationLocationId] = useState("LOC-MAIN");
  const [quantity, setQuantity] = useState("5");
  const [unitCode, setUnitCode] = useState("");
  const [purpose, setPurpose] = useState("");
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [receiveId, setReceiveId] = useState("");
  const [accepted, setAccepted] = useState("5");
  const [damaged, setDamaged] = useState("0");
  const [missing, setMissing] = useState("0");
  const [discrepancyReason, setDiscrepancyReason] = useState("");
  const [notice, setNotice] = useState("");

  const nodes = portfolio.nodes;
  const nodeName = (id: string) => {
    const node = nodes.find((candidate) => candidate.id === id);
    if (!node) return id;
    if (node.type === "central_warehouse") return ar ? "المخزن المركزي للشركة" : "Company central warehouse";
    const property = properties.find((candidate) => candidate.id === id);
    return property?.name[ar ? "ar" : "en"] ?? id;
  };
  const itemName = (node: InventoryNetworkNode | undefined, sku: string) =>
    node?.inventory.items.find((item) => item.sku === sku)?.name[ar ? "ar" : "en"] ?? sku;
  const locationName = (nodeId: string, locationId: string) => {
    const node = nodes.find((candidate) => candidate.id === nodeId);
    return node?.inventory.locations.find((location) => location.id === locationId)?.name[ar ? "ar" : "en"] ?? locationId;
  };
  const totalLines = nodes.reduce((sum, node) => sum + node.inventory.balances.length, 0);
  const inTransitTransfers = portfolio.transfers.filter((transfer) => transfer.inTransitQuantity > 0).length;
  const pending = portfolio.transfers.filter((transfer) => transfer.status === "pending_approval").length;
  const discrepancies = portfolio.transfers.filter((transfer) => transfer.missingQuantity > 0 || transfer.damagedQuantity > 0).length;
  const unitSummary = getInventoryPortfolioUnitSummary(portfolio);
  const sourceNode = nodes.find((node) => node.id === sourceNodeId);
  const destinationNode = nodes.find((node) => node.id === destinationNodeId);
  const compatibleItems = (sourceNode?.inventory.items ?? []).filter((item) => {
    const target = destinationNode?.inventory.items.find((candidate) => candidate.sku === item.sku);
    return !!target && target.baseUnit === item.baseUnit && target.category === item.category &&
      item.units.every((unit) => target.units.some((candidate) => candidate.code === unit.code && candidate.toBaseFactor === unit.toBaseFactor));
  });
  const selectedSku = compatibleItems.some((item) => item.sku === itemSku) ? itemSku : (compatibleItems[0]?.sku ?? "");
  const sourceItem = sourceNode?.inventory.items.find((item) => item.sku === selectedSku);
  const selectedUnitCode = sourceItem?.units.some((unit) => unit.code === unitCode)
    ? unitCode : sourceItem?.baseUnit ?? "";
  const sourceLocation = sourceNode?.inventory.locations.find((location) => location.id === sourceLocationId) ?? sourceNode?.inventory.locations[0];
  const destinationLocation = destinationNode?.inventory.locations.find((location) => location.id === destinationLocationId) ?? destinationNode?.inventory.locations[0];
  const sourceBalance = sourceNode?.inventory.balances.find((balance) => balance.itemId === sourceItem?.id && balance.locationId === sourceLocation?.id);

  const commitResult = (result: { ok: boolean; state?: InventoryPortfolioState; error?: string }, success: string) => {
    if (!result.ok || !result.state) {
      setNotice(ar ? `تعذر تنفيذ العملية: ${result.error ?? "خطأ غير معروف"}` : `Operation blocked: ${result.error ?? "unknown error"}`);
      return;
    }
    setPortfolio(result.state);
    setNotice(success);
  };

  const createTransfer = () => {
    if (!actorEmployeeId) return setNotice(ar ? "حدد موظفًا نشطًا أولًا." : "Select an active employee first.");
    if (!sourceNode || !destinationNode) return setNotice(ar ? "حدد المخزن المصدر والوجهة." : "Select a source and destination warehouse.");
    const result = createInventoryPortfolioTransfer(portfolio, {
      sourceNodeId, destinationNodeId,
      sourceLocationId: sourceLocation?.id ?? "",
      destinationLocationId: destinationLocation?.id ?? "",
      itemSku: selectedSku, quantity: Number(quantity), unitCode: selectedUnitCode, requesterEmployeeId: actorEmployeeId, purpose,
    });
    commitResult(result, ar ? "تم إنشاء طلب التحويل دون تغيير الأرصدة." : "Transfer requested; stock balances are unchanged.");
    if (result.ok) setPurpose("");
  };

  const review = (transferId: string, decision: "approve" | "reject") => {
    if (!actorEmployeeId) return setNotice(ar ? "حدد موظفًا نشطًا للمراجعة." : "Select an active employee to review.");
    const result = reviewInventoryPortfolioTransfer(portfolio, {
      transferId, actorEmployeeId, actorRole, decision, note: reviewNotes[transferId] ?? "",
    });
    commitResult(result, decision === "approve" ? (ar ? "تم اعتماد التحويل." : "Transfer approved.") : (ar ? "تم رفض التحويل مع حفظ السبب." : "Transfer rejected with the reason recorded."));
    if (result.ok) setReviewNotes((current) => { const next = { ...current }; delete next[transferId]; return next; });
  };

  const dispatch = (transferId: string) => {
    if (!actorEmployeeId) return setNotice(ar ? "حدد موظفًا نشطًا للإرسال." : "Select an active employee to dispatch.");
    commitResult(dispatchInventoryPortfolioTransfer(portfolio, { transferId, dispatcherEmployeeId: actorEmployeeId }),
      ar ? "تم إرسال التحويل وخصم المتاح من المصدر." : "Transfer dispatched; available stock deducted from source.");
  };

  const receive = (transfer: InventoryPortfolioTransfer) => {
    if (!actorEmployeeId) return setNotice(ar ? "حدد موظفًا نشطًا للاستلام." : "Select an active employee to receive.");
    const acceptedValue = Number(accepted);
    const damagedValue = Number(damaged);
    const missingValue = Number(missing);
    const result = receiveInventoryPortfolioTransfer(portfolio, {
      transferId: transfer.id, receiverEmployeeId: actorEmployeeId,
      acceptedQuantity: acceptedValue, damagedQuantity: damagedValue, missingQuantity: missingValue,
      discrepancyReason,
    });
    commitResult(result, ar ? "تم تسجيل الاستلام وتحديث رصيد الوجهة والفروق." : "Receipt recorded; destination stock and discrepancies updated.");
    if (result.ok) {
      setReceiveId("");
      setAccepted(String(getInventoryPortfolioInTransitQuantity(result.transfer)));
      setDamaged("0");
      setMissing("0");
      setDiscrepancyReason("");
    }
  };

  const updateReceiptDraft = (
    transfer: InventoryPortfolioTransfer,
    field: "accepted" | "damaged" | "missing",
    value: string,
  ) => {
    if (receiveId !== transfer.id) {
      setReceiveId(transfer.id);
      setAccepted(String(getInventoryPortfolioInTransitQuantity(transfer)));
      setDamaged("0");
      setMissing("0");
      setDiscrepancyReason("");
    }
    if (field === "accepted") setAccepted(value);
    if (field === "damaged") setDamaged(value);
    if (field === "missing") setMissing(value);
  };

  const requestReturn = (transfer: InventoryPortfolioTransfer) => {
    if (!actorEmployeeId) return setNotice(ar ? "حدد موظفًا نشطًا لطلب الإرجاع." : "Select an active employee to request a return.");
    const result = createInventoryPortfolioReturnTransfer(portfolio, {
      originalTransferId: transfer.id, quantity: getRemainingInventoryPortfolioReturnQuantity(portfolio, transfer),
      requesterEmployeeId: actorEmployeeId,
      purpose: ar ? `إرجاع إلى مصدر التحويل ${transfer.id}` : `Return to origin for transfer ${transfer.id}`,
    });
    commitResult(result, ar ? "تم إنشاء طلب إرجاع مرتبط بالتحويل الأصلي." : "Return request linked to the original transfer.");
  };

  const statusLabel = (status: InventoryPortfolioTransfer["status"]) => ({
    pending_approval: ar ? "بانتظار الاعتماد" : "Pending approval",
    approved: ar ? "معتمد - بانتظار الإرسال" : "Approved · awaiting dispatch",
    rejected: ar ? "مرفوض" : "Rejected",
    in_transit: ar ? "قيد النقل" : "In transit",
    partially_received: ar ? "استلام جزئي" : "Partially received",
    completed: ar ? "مكتمل" : "Completed",
    completed_with_discrepancy: ar ? "مكتمل بفروق" : "Completed with discrepancy",
  }[status]);

  return (
    <main className="space-y-5">
      <PageHeader
        crumb={ar ? "سلسلة الإمداد" : "Supply chain"}
        title={ar ? "إدارة المخزون المركزي" : "Central inventory management"}
        subtitle={ar ? "رؤية موحدة للمخزن المركزي ومخازن العقارات والتحويلات بين المواقع." : "Consolidated view of the central warehouse, property stores, and inter-location transfers."}
        meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>}
      />
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">
        {ar ? "بيانات توضيحية محلية مستقلة عن الأرصدة التشغيلية. لا توجد مزامنة أو حفظ على الخادم، ولا قيود محاسبية أو تقييم مخزون. يلزم تبديل هوية الموظف بين مراحل الاعتماد والإرسال والاستلام." : "Illustrative local data, separate from operational balances. Nothing is persisted or synchronized; no accounting postings or valuation are performed. Switch employee identity between approval, dispatch, and receipt stages."}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Metric icon={Warehouse} label={ar ? "مخازن الشبكة" : "Network warehouses"} value={nodes.length} />
        <Metric icon={Boxes} label={ar ? "سطور الأرصدة" : "Balance lines"} value={totalLines} />
        <Metric icon={ArrowLeftRight} label={ar ? "تحويلات قيد النقل" : "Transfers in transit"} value={inTransitTransfers} />
        <Metric icon={ArrowDownToLine} label={ar ? "طلبات تنتظر الاعتماد" : "Awaiting approval"} value={pending} />
        <Metric icon={ArrowLeftRight} label={ar ? "تحويلات بها فروق" : "Transfers with discrepancies"} value={discrepancies} />
      </div>
      {unitSummary.length > 0 && <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-semibold">{ar ? "ملخص التحويلات حسب وحدة الأساس" : "Transfer summary by base unit"}</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {unitSummary.map((summary) => <article key={summary.baseUnit} className="rounded-md bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2"><p className="font-semibold">{summary.baseUnit}</p><Badge variant="outline">{summary.transferCount} {ar ? "تحويل" : "transfers"}</Badge></div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Stock label={ar ? "قيد النقل" : "In transit"} value={summary.inTransitQuantity} />
              <Stock label={ar ? "تالف" : "Damaged"} value={summary.damagedQuantity} />
              <Stock label={ar ? "مفقود" : "Missing"} value={summary.missingQuantity} />
              <Stock label={ar ? "تحويلات بها فروق" : "With discrepancies"} value={summary.discrepancyCount} />
            </div>
          </article>)}
        </div>
      </section>}
      <section className="space-y-3">
        <h2 className="font-semibold">{ar ? "أرصدة الشبكة حسب المخزن" : "Network balances by warehouse"}</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {nodes.map((node) => <article key={node.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{nodeName(node.id)}</p><p className="text-xs text-muted-foreground">{node.type === "central_warehouse" ? (ar ? "مستوى الشركة" : "Company level") : (ar ? "مستوى العقار" : "Property level")}</p></div><Badge variant="outline">{node.inventory.balances.length} {ar ? "سطر رصيد" : "balance lines"}</Badge></div>
            <div className="mt-3 space-y-2">
              {node.inventory.balances.map((balance) => {
                const item = node.inventory.items.find((candidate) => candidate.id === balance.itemId);
                const location = node.inventory.locations.find((candidate) => candidate.id === balance.locationId);
                return <div key={balance.itemId + balance.locationId} className="rounded-md bg-muted/30 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-medium">{item?.name[ar ? "ar" : "en"] ?? balance.itemId}</p><p className="text-xs text-muted-foreground">{item?.sku ?? balance.itemId} · {location?.name[ar ? "ar" : "en"] ?? balance.locationId}</p></div><Badge variant="outline">{item?.baseUnit ?? "—"}</Badge></div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Stock label={ar ? "فعلي" : "On hand"} value={balance.onHand} />
                    <Stock label={ar ? "متاح" : "Available"} value={availableQuantity(balance)} />
                    <Stock label={ar ? "معزول" : "Quarantined"} value={balance.quarantined} />
                    <Stock label={ar ? "تالف" : "Damaged"} value={balance.damaged} />
                  </div>
                </div>;
              })}
            </div>
          </article>)}
        </div>
      </section>
      <section className="space-y-3 rounded-lg border p-4">
        <div><h2 className="font-semibold">{ar ? "طلب تحويل بين المخازن" : "Request an inter-warehouse transfer"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "الطلب لا يغير الرصيد. خصم المصدر يحدث عند الإرسال، وإضافة الوجهة عند الاستلام." : "A request does not change stock. Source stock is deducted at dispatch and destination stock is added on receipt."}</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={ar ? "من مخزن" : "Source warehouse"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={sourceNodeId} onChange={(event) => setSourceNodeId(event.target.value)}>{nodes.map((node) => <option key={node.id} value={node.id}>{nodeName(node.id)}</option>)}</select></Field>
          <Field label={ar ? "إلى مخزن" : "Destination warehouse"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={destinationNodeId} onChange={(event) => setDestinationNodeId(event.target.value)}>{nodes.filter((node) => node.id !== sourceNodeId).map((node) => <option key={node.id} value={node.id}>{nodeName(node.id)}</option>)}</select></Field>
          <Field label={ar ? "الصنف المتوافق" : "Compatible item"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={selectedSku} onChange={(event) => setItemSku(event.target.value)}>{compatibleItems.map((item) => <option key={item.sku} value={item.sku}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}</select></Field>
          <Field label={ar ? "موقع المصدر" : "Source location"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={sourceLocation?.id ?? ""} onChange={(event) => setSourceLocationId(event.target.value)}>{(sourceNode?.inventory.locations ?? []).map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}</select></Field>
          <Field label={ar ? "موقع الوجهة" : "Destination location"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={destinationLocation?.id ?? ""} onChange={(event) => setDestinationLocationId(event.target.value)}>{(destinationNode?.inventory.locations ?? []).map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}</select></Field>
          <Field label={ar ? "وحدة التحويل" : "Transfer unit"}><select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={selectedUnitCode} onChange={(event) => setUnitCode(event.target.value)} disabled={!sourceItem}>{(sourceItem?.units ?? []).map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.code}</option>)}</select></Field>
          <Field label={ar ? `الكمية (${selectedUnitCode || "—"})` : `Quantity (${selectedUnitCode || "—"})`}><Input inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></Field>
          <div className="sm:col-span-2"><Field label={ar ? "الغرض من التحويل" : "Transfer purpose"}><Input value={purpose} onChange={(event) => setPurpose(event.target.value)} /></Field></div>
        </div>
        {sourceItem && <p className="text-xs text-muted-foreground">{ar ? "المتاح في موقع المصدر المحدد: " : "Available at selected source location: "}{sourceBalance ? availableQuantity(sourceBalance) : 0} {sourceItem.baseUnit}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{actorEmployeeId ? (ar ? `المنفذ الحالي: ${actorEmployeeId}` : `Current employee: ${actorEmployeeId}`) : (ar ? "لا توجد هوية موظف نشطة." : "No active employee identity selected.")}</p><Button onClick={createTransfer} disabled={!actorEmployeeId || !sourceNode || !destinationNode || sourceNodeId === destinationNodeId || !selectedSku || !sourceLocation || !destinationLocation}>{ar ? "إنشاء طلب التحويل" : "Create transfer request"}</Button></div>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{ar ? "سجل التحويلات والمرتجعات" : "Transfers and returns register"}</h2><Badge variant="outline">{discrepancies} {ar ? "تحويلات بها فروق" : "with discrepancies"}</Badge></div>
        {portfolio.transfers.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد تحويلات بعد." : "No transfers yet."}</div> : portfolio.transfers.map((transfer) => <article key={transfer.id} className="space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{transfer.id} · {itemName(nodes.find((node) => node.id === transfer.sourceNodeId), transfer.itemSku)}</p><p className="text-xs text-muted-foreground">{nodeName(transfer.sourceNodeId)} · {locationName(transfer.sourceNodeId, transfer.sourceLocationId)} → {nodeName(transfer.destinationNodeId)} · {locationName(transfer.destinationNodeId, transfer.destinationLocationId)}</p><p className="text-xs text-muted-foreground">{transfer.transferKind === "return_to_origin" ? (ar ? "طلب إرجاع مرتبط بتحويل أصلي" : "Return linked to original transfer") : (ar ? "تحويل مخزني" : "Warehouse transfer")} · {transfer.purpose}</p></div><Badge variant={transfer.status === "completed_with_discrepancy" ? "destructive" : "outline"}>{statusLabel(transfer.status)}</Badge></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stock label={ar ? `مطلوب (${transfer.baseUnit})` : `Requested (${transfer.baseUnit})`} value={transfer.baseQuantity} /><Stock label={ar ? `مستلم (${transfer.baseUnit})` : `Received (${transfer.baseUnit})`} value={transfer.receivedQuantity} /><Stock label={ar ? `تالف (${transfer.baseUnit})` : `Damaged (${transfer.baseUnit})`} value={transfer.damagedQuantity} /><Stock label={ar ? `مفقود (${transfer.baseUnit})` : `Missing (${transfer.baseUnit})`} value={transfer.missingQuantity} /></div>
          <p className="text-xs text-muted-foreground">{ar ? "الطالب" : "Requester"}: {transfer.requesterEmployeeId}{transfer.approverEmployeeId ? ` · ${ar ? "المعتمد" : "Approver"}: ${transfer.approverEmployeeId}` : ""}{transfer.dispatcherEmployeeId ? ` · ${ar ? "المرسل" : "Dispatcher"}: ${transfer.dispatcherEmployeeId}` : ""}{transfer.receiverEmployeeId ? ` · ${ar ? "المستلم" : "Receiver"}: ${transfer.receiverEmployeeId}` : ""}</p>
          {transfer.reviewNote && <p className="rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">{ar ? "ملاحظة المراجعة: " : "Review note: "}{transfer.reviewNote}</p>}
          <div className="flex flex-wrap gap-2">
            {transfer.status === "pending_approval" && <div className="w-full space-y-2"><Field label={ar ? "ملاحظة المراجعة (إلزامية عند الرفض)" : "Review note (required when rejecting)"}><Input value={reviewNotes[transfer.id] ?? ""} onChange={(event) => setReviewNotes((current) => ({ ...current, [transfer.id]: event.target.value }))} placeholder={ar ? "اكتب سبب القرار أو الرفض..." : "Record the decision or rejection reason..."} /></Field><div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => review(transfer.id, "approve")} disabled={!actorEmployeeId || !canApproveTransfer || actorEmployeeId === transfer.requesterEmployeeId}>{ar ? "اعتماد" : "Approve"}</Button><Button size="sm" variant="outline" onClick={() => review(transfer.id, "reject")} disabled={!actorEmployeeId || !canApproveTransfer || actorEmployeeId === transfer.requesterEmployeeId}>{ar ? "رفض" : "Reject"}</Button></div>{!canApproveTransfer && <p className="w-full text-xs text-muted-foreground">{ar ? "الاعتماد متاح لمسؤول النظام أو مالك الشركة أو إدارة المكتب الرئيسي أو مدير العمليات فقط." : "Approval is restricted to platform admins, company owners, head-office admins, and operations directors."}</p>}{actorEmployeeId === transfer.requesterEmployeeId && <p className="w-full text-xs text-muted-foreground">{ar ? "لا يمكن لمقدم الطلب اعتماد طلبه أو رفضه." : "The requester cannot approve or reject their own transfer."}</p>}</div>}
            {transfer.status === "approved" && <><Button size="sm" onClick={() => dispatch(transfer.id)} disabled={!actorEmployeeId || actorEmployeeId === transfer.approverEmployeeId}>{ar ? "تأكيد الإرسال" : "Confirm dispatch"}</Button>{actorEmployeeId && actorEmployeeId === transfer.approverEmployeeId && <p className="w-full text-xs text-muted-foreground">{ar ? "يجب أن يكون مسؤول الإرسال موظفًا مختلفًا عن المعتمد." : "The dispatcher must be a different employee from the approver."}</p>}</>}
            {(transfer.status === "in_transit" || transfer.status === "partially_received") && <div className="grid w-full gap-2 sm:grid-cols-4">
              <Field label={ar ? `مستلم سليم (${transfer.unit})` : `Accepted (${transfer.unit})`}><Input inputMode="decimal" value={receiveId === transfer.id ? accepted : String(getInventoryPortfolioInTransitQuantity(transfer))} onChange={(event) => updateReceiptDraft(transfer, "accepted", event.target.value)} /></Field>
              <Field label={ar ? `تالف (${transfer.unit})` : `Damaged (${transfer.unit})`}><Input inputMode="decimal" value={receiveId === transfer.id ? damaged : "0"} onChange={(event) => updateReceiptDraft(transfer, "damaged", event.target.value)} /></Field>
              <Field label={ar ? `مفقود (${transfer.unit})` : `Missing (${transfer.unit})`}><Input inputMode="decimal" value={receiveId === transfer.id ? missing : "0"} onChange={(event) => updateReceiptDraft(transfer, "missing", event.target.value)} /></Field>
              <Field label={ar ? "سبب التالف أو العجز" : "Damage / shortage reason"}><Input value={receiveId === transfer.id ? discrepancyReason : ""} onChange={(event) => { if (receiveId !== transfer.id) { setReceiveId(transfer.id); setAccepted(String(getInventoryPortfolioInTransitQuantity(transfer))); setDamaged("0"); setMissing("0"); } setDiscrepancyReason(event.target.value); }} placeholder={ar ? "مطلوب عند تسجيل تالف أو مفقود" : "Required for damage or shortage"} /></Field>
              <div className="flex items-end"><Button size="sm" onClick={() => receive(transfer)} disabled={!actorEmployeeId || actorEmployeeId === transfer.dispatcherEmployeeId} className="w-full">{ar ? "تسجيل الاستلام" : "Record receipt"}</Button>{actorEmployeeId && actorEmployeeId === transfer.dispatcherEmployeeId && <p className="sm:col-span-4 text-xs text-muted-foreground">{ar ? "يجب أن يكون المستلم موظفًا مختلفًا عن مسؤول الإرسال." : "The receiver must be a different employee from the dispatcher."}</p>}</div>
            </div>}
            {(transfer.discrepancyRecords?.length ?? 0) > 0 && <div className="w-full rounded-md border p-3 text-xs space-y-2"><p className="font-medium">{ar ? "سجل فروق الاستلام" : "Receipt discrepancy log"}</p>{transfer.discrepancyRecords?.map((record) => <div key={record.id} className="border-t pt-2"><p>{ar ? "السبب:" : "Reason:"} {record.reason}</p><p className="text-muted-foreground">{ar ? "الموقع:" : "Location:"} {locationName(transfer.destinationNodeId, record.locationId)} · {ar ? "المستلم:" : "Receiver:"} {record.receiverEmployeeId} · {new Date(record.occurredAt).toLocaleString(ar ? "ar-EG" : "en-US")} · {ar ? "تالف:" : "Damaged:"} {record.damagedQuantity} {transfer.baseUnit} · {ar ? "مفقود:" : "Missing:"} {record.missingQuantity} {transfer.baseUnit}</p></div>)}</div>}
            {["completed", "completed_with_discrepancy", "partially_received"].includes(transfer.status) && transfer.receivedQuantity > 0 && transfer.transferKind === "standard" && <Button size="sm" variant="outline" onClick={() => requestReturn(transfer)} disabled={!actorEmployeeId || getRemainingInventoryPortfolioReturnQuantity(portfolio, transfer) <= 0}>{ar ? `طلب إرجاع للمصدر (متبقي ${getRemainingInventoryPortfolioReturnQuantity(portfolio, transfer)} ${transfer.unit})` : `Request return (${getRemainingInventoryPortfolioReturnQuantity(portfolio, transfer)} ${transfer.unit} remaining)`}</Button>}
          </div>
        </article>)}
      </section>
      <div className="rounded-lg border p-3 text-xs text-muted-foreground">{ar ? "ملاحظة رقابية: اعتماد الطلب، وإرسال المخزون، واستلامه تتطلب هويات موظفين مختلفة. المخزون التالف والمفقود يظهر كفرق ولا ينشئ تسوية محاسبية تلقائية." : "Control note: approval, dispatch, and receipt require different employee identities. Damaged and missing quantities are recorded as discrepancies and do not create automatic accounting adjustments."}</div>
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
    </main>
  );
}

function buildPortfolio(properties: Property[]): InventoryPortfolioState {
  const central = createInventoryPreview("CENTRAL-WAREHOUSE");
  const nodes: InventoryNetworkNode[] = [
    { id: CENTRAL_NODE_ID, type: "central_warehouse", inventory: central },
    ...properties.map((property) => ({
      id: property.id,
      type: "property_warehouse" as const,
      inventory: createInventoryPreview(property.id),
    })),
  ];
  return createInventoryPortfolioState("PREVIEW-COMPANY", nodes);
}

function Metric({ icon: Icon, label, value }: { icon: typeof Warehouse; label: string; value: number }) {
  return <article className="panel p-4"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p></article>;
}
function Stock({ label, value }: { label: string; value: number }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{value.toLocaleString()}</p></div>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span>{children}</label>;
}
