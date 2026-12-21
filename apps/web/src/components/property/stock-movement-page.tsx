import { usePreferences } from "@/providers/preferences-provider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { readMovements, writeMovement } from "@/services/stock-movements";
import { movementKinds, type MovementCommand, type MovementKind, type MovementOperation, type MovementRow } from "@/lib/stock-movements";

type Scope = { companyId: string; propertyId: string };
type Write = Exclude<MovementCommand, { action: "read" }>;
type CatalogKind = "items" | "locations" | "lots" | "departments" | "guestSources";
type ReportKind = "requests" | "balances" | "events" | "guestSources";
const catalogs: CatalogKind[] = ["items", "locations", "lots", "departments", "guestSources"];
const reports: ReportKind[] = ["requests", "balances", "events", "guestSources"];
const field = "w-full rounded-lg border bg-background px-3 py-2 text-sm";
const button = "rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50";
const primary = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50";
const panel = "min-w-0 rounded-xl border bg-card p-4 sm:p-5";
const words: Record<string, [string, string]> = {
  issue: ["Issue", "صرف"], transfer: ["Transfer", "تحويل"], count: ["Stock count", "جرد"],
  waste: ["Write-off", "إعدام تالف"], expiry_writeoff: ["Expired stock write-off", "إعدام منتهي الصلاحية"], reserve: ["Reserve", "حجز"], release: ["Release", "فك الحجز"],
  approve: ["Approve", "اعتماد"], reject: ["Reject", "رفض"], post: ["Post", "ترحيل"],
  dispatch: ["Dispatch", "إرسال"], receive: ["Receive", "استلام"],
  pending: ["Pending", "قيد المراجعة"], approved: ["Approved", "معتمد"], rejected: ["Rejected", "مرفوض"],
  in_transit: ["In transit", "قيد النقل"], posted: ["Posted", "مرحّل"], released: ["Released", "تم فك الحجز"],
  requests: ["Requests", "الطلبات"], balances: ["Balances", "الأرصدة"], events: ["Ledger", "سجل الحركات"],
  item: ["Item", "الصنف"], location: ["Location", "الموقع"], destination: ["Destination", "الوجهة"],
  kind: ["Type", "النوع"], status: ["Status", "الحالة"], quantity: ["Quantity", "الكمية"], received: ["Received", "المستلم"], countMode: ["Count mode", "نوع الجرد"], periodic: ["Periodic", "دوري"], surprise: ["Surprise", "مفاجئ"], spot: ["Spot", "موضعي"], full: ["Full", "كامل"],
  reason: ["Reason", "السبب"], createdAt: ["Date", "التاريخ"], available: ["Available", "المتاح"],
  reserved: ["Reserved", "المحجوز"], quarantined: ["Quarantined", "الحجر"], damaged: ["Damaged", "التالف"],
  inTransit: ["In transit", "قيد النقل"], onHand: ["On hand", "الرصيد الفعلي"], lot: ["Lot", "التشغيلة"],
  expiresOn: ["Expiry", "الصلاحية"], expired: ["Expired", "منتهي الصلاحية"], usable: ["Usable available", "المتاح الصالح للاستخدام"], cafeConsumable: ["Café non-returnable", "كوفي غير قابل للإرجاع"], delta: ["Change", "التغير"], state: ["Bucket", "حالة الرصيد"],
  receipt: ["Purchase receipt", "استلام مشتريات"], supplier_return: ["Supplier return", "مرتجع مورد"],
  reversal: ["Reversal", "حركة عكسية"], consumption: ["Consumption", "استهلاك"],
  guestSources: ["Guest service sources", "مصادر استهلاك النزلاء"], guestTicket: ["Source ticket", "مرجع طلب النزيل"],
  guestService: ["Guest service", "خدمة النزيل"], quantityPerUnit: ["Base units per service unit", "وحدات المخزون لكل وحدة خدمة"],
  id: ["Reference", "المرجع"], labelAr: ["Service", "الخدمة"], unlinked: ["Not linked", "غير مربوط"], cafe: ["Café", "كوفي شوب"], supply: ["Room supply", "مستلزم غرفة"],
};
const columns: Record<ReportKind, string[]> = {
  requests: ["kind", "item", "location", "destination", "quantity", "received", "countMode", "guestService", "guestTicket", "quantityPerUnit", "status", "reason", "createdAt"],
  guestSources: ["id", "labelAr", "kind", "quantity", "status", "createdAt"],
  balances: ["item", "location", "lot", "onHand", "available", "reserved", "cafeHeld", "quarantined", "damaged", "inTransit", "expiresOn", "expired", "usable", "cafeConsumable"],
  events: ["kind", "item", "location", "state", "delta", "reason", "createdAt"],
};
function actions(row: MovementRow): MovementOperation[] {
  if (row["status"] === "pending" && row["canReview"] === true) return ["approve", "reject"];
  if (row["canOperate"] !== true) return [];
  if (row["status"] === "approved") return row["kind"] === "transfer" ? ["dispatch"] : ["post"];
  if (row["status"] === "in_transit") return ["receive"];
  if (row["status"] === "posted" && row["kind"] === "reserve") return ["release"];
  return [];
}

export function StockMovementWorkspace({ token, scope, ar }: { token: string; scope: Scope; ar: boolean }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const { t: { supplyChain: supplyWords } } = usePreferences();
  const label = (key: string) => key==="cafeHeld"?supplyWords.held:words[key]?.[ar ? 1 : 0] ?? key;
  const [kind, setKind] = useState<MovementKind | "consumption">("issue");
  const [item, setItem] = useState("");
  const [guestTicket, setGuestTicket] = useState("");
  const [source, setSource] = useState("");
  const [catalog, setCatalog] = useState<Record<CatalogKind, MovementRow[]>>({items: [], locations: [], lots: [], departments: [], guestSources: []});
  const { t: { inventoryMaster: messages } } = usePreferences();
  const [nextPages, setNextPages] = useState<Partial<Record<CatalogKind, number>>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const generation = useRef(0);
  const [tab, setTab] = useState<ReportKind>("requests");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<MovementRow[]>([]);
  const [more, setMore] = useState(false);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [catalogReady, setCatalogReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Write | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [receivedQuantity, setReceivedQuantity] = useState("");
  const { companyId, propertyId } = scope;
  useEffect(() => {
    let cancelled = false;
    generation.current++;
    setLoadingMore(false);
    setCatalogReady(false);
    setNextPages({});
    setItem("");
    setSource("");
    setCatalog({items: [], locations: [], lots: [], departments: [], guestSources: []});
    Promise.all(catalogs.map((k) => readMovements(token, {companyId, propertyId, action:"read", kind:k, term:"", page:0}))).then((data) => {
      if (cancelled) return;
      setCatalog({items:data[0]?.items ?? [], locations:data[1]?.items ?? [], lots:data[2]?.items ?? [], departments:data[3]?.items ?? [], guestSources:data[4]?.items ?? []});
      const next: Partial<Record<CatalogKind, number>> = {};
      catalogs.forEach((key, index) => { if (data[index]?.more) next[key] = 1; });
      setNextPages(next);
      setCatalogReady(true);
    }).catch(() => { if (!cancelled) { setCatalogReady(false); setNotice("unavailable"); } });
    return () => { cancelled = true; generation.current++; };
  }, [companyId, propertyId, token, revision]);
  useEffect(() => {
    let cancelled = false;
    setRows([]); setMore(false);
    readMovements(token, {companyId, propertyId, action:"read", kind:tab, term, page}).then((data) => {
      if (!cancelled) { setRows(data.items); setMore(data.more); }
    }).catch(() => { if (!cancelled) { setRows([]); setMore(false); setNotice("unavailable"); } });
    return () => { cancelled = true; };
  }, [companyId, propertyId, token, tab, term, page, revision]);
  async function loadMore(key: CatalogKind) {
    const next = nextPages[key];
    if (!next || loadingMore || !catalogReady) return;
    const current = generation.current;
    setLoadingMore(true);
    try {
      const result = await readMovements(token, {companyId, propertyId, action:"read", kind:key, term:"", page:next});
      if (current !== generation.current) return;
      setCatalog(previous => {
        // Lot codes are unique per item, not company-wide.
        const unique = new Map<string, MovementRow>();
        for (const row of [...previous[key], ...result.items]) {
          unique.set(JSON.stringify([row["itemId"], row["id"]]), row);
        }
        return {...previous, [key]: Array.from(unique.values())};
      });
      setNextPages(previous => {
        const updated = {...previous};
        if (result.more && next < 10000) updated[key] = next + 1;
        else delete updated[key];
        return updated;
      });
    } catch {
      if (current === generation.current) {
        setCatalogReady(false);
        setCatalog({items: [], locations: [], lots: [], departments: [], guestSources: []});
        setNotice("unavailable");
      }
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }
  async function save(command: Write) {
    if (busy) return;
    setBusy(true); setPending(command); setNotice("");
    try {
      await writeMovement(token, command);
      setReviewReason(""); setReceivedQuantity(""); setPending(null); setNotice("saved"); setRevision((n) => n + 1);
    } catch (error) {
      const status = error instanceof Error ? error.message : "";
      if (["400", "401", "403", "409"].includes(status)) { setPending(null); setNotice("denied"); }
      else setNotice("unknown");
    } finally { setBusy(false); }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || busy || !catalogReady || loadingMore) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    if (kind === "consumption") {
      void save({...scope, action:"submitConsumption", requestId:crypto.randomUUID(), guestTicket:get("guestTicket"),
        locationId:source, itemId:item, lotKey:get("lot"), departmentId:get("department"), quantityPerUnit:get("quantityPerUnit"), reason:get("reason")});
      return;
    }
    void save({...scope, action:"submit", requestId:crypto.randomUUID(), kind, itemId:item, locationId:source,
      destinationId:kind==="transfer" ? get("destination") : null, lotKey:get("lot"), departmentId:kind==="issue" ? get("department") : null,
      quantity:get("quantity"), reason:get("reason"), ...(kind==="count" ? {countMode:get("countMode") as "periodic"|"surprise"|"spot"|"full"} : {})});
  }
  const selectedItem = catalog.items.find((r) => r["id"] === item);
  const cafeSource = kind === "consumption" && catalog.guestSources.some((r) => r["id"] === guestTicket && r["kind"] === "cafe");
  const eligibleItems = catalog.items.filter((r) => (!cafeSource || r["cafeConsumable"] === true) &&
    (kind !== "expiry_writeoff" || catalog.lots.some((l) => l["itemId"] === r["id"] && l["expired"] === true)));
  const eligibleLots = catalog.lots.filter((r) => r["itemId"] === item &&
    (kind === "expiry_writeoff" ? r["expired"] === true : !["issue","reserve","consumption","transfer"].includes(kind) || r["expired"] !== true));
  const selectedSource = catalog.locations.find((r) => r["id"] === source);
  const options = (data: MovementRow[]) => data.map((r) => <option key={String(r["id"])} value={String(r["id"])}>{String(ar ? r["labelAr"] : r["labelEn"])}</option>);
  return <>
    <div className={panel}>
      <h2 className="text-lg font-semibold">{tr("Stock movements", "حركة المخزون")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{tr("Record actual counts, issues, transfers and reservations in base units. Independent approval and posting are separate. Purchase receipts are not enabled here.", "سجل الجرد الفعلي والصرف والتحويل وحجز المخزون بالوحدة الأساسية. الاعتماد المستقل والترحيل مرحلتان منفصلتان. استلام المشتريات ليس متاحًا من هذه الشاشة.")}</p>
    </div>
    {notice && <p role="status" className={panel + " text-sm"}>{notice === "saved" ? tr("Saved. Refreshing reports.", "تم الحفظ. جارٍ تحديث التقارير.") :
      notice === "unknown" ? tr("Outcome unknown. Retry the identical request key; do not create another transaction.", "النتيجة غير مؤكدة. أعد إرسال الطلب بنفس المفتاح، ولا تنشئ حركة أخرى.") :
      notice === "denied" ? tr("Request denied or conflicted. Refresh and review scope and balance.", "الطلب مرفوض أو متعارض. حدّث البيانات وراجع الصلاحيات والرصيد.") :
      tr("Live data unavailable. No demo balance is displayed.", "البيانات الحية غير متاحة. لا يتم عرض أرصدة تجريبية.")}</p>}
    {pending && <button className={primary} disabled={busy} onClick={() => void save(pending)}>{tr("Retry same request", "إعادة إرسال نفس الطلب")}</button>}
    <form onSubmit={submit} className={panel + " grid gap-3"}>
      <h2 className="font-semibold">{tr("Create stock request", "إنشاء طلب مخزون")}</h2>
      {catalogReady && Object.keys(nextPages).length > 0 && (
        <div className="flex flex-wrap gap-2" aria-busy={loadingMore}>
          {catalogs.map(key => nextPages[key] && (
            <button key={key} type="button" className={button} disabled={busy || loadingMore}
              onClick={() => void loadMore(key)}>
              {messages.moreStockOptions[key]} · {catalog[key].length}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label>{tr("Type", "النوع")}<select className={field} value={kind} onChange={(e) => {setKind(e.target.value as MovementKind | "consumption"); setSource(""); setItem(""); setGuestTicket("");}}>{[...movementKinds, "consumption"].map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>
        <label>{tr("Item", "الصنف")}<select className={field} required value={item} onChange={(e) => setItem(e.target.value)}><option value="">{tr("Select", "اختر")}</option>{options(eligibleItems)}</select></label>
        <label>{tr("Source location", "الموقع المصدر")}<select className={field} required value={source} onChange={(e) => setSource(e.target.value)}><option value="">{tr("Select", "اختر")}</option>{options(catalog.locations.filter((r) => r["sourceAllowed"] === true && (kind !== "consumption" || r["propertyId"] === propertyId)))}</select></label>
        {kind === "transfer" && <label>{tr("Destination", "الوجهة")}<select className={field} name="destination" required key={source}><option value="">{tr("Select", "اختر")}</option>{options(catalog.locations.filter((r) => r["id"] !== source))}</select></label>}
        {(kind === "issue" || kind === "consumption") && <label>{tr("Department", "القسم")}<select className={field} name="department" required key={source}><option value="">{tr("Select", "اختر")}</option>{options(catalog.departments.filter((r) => r["propertyId"] === selectedSource?.["propertyId"]))}</select></label>}
        {selectedItem && selectedItem["tracking"] !== "none" && <label>{tr("Lot", "التشغيلة")}<select className={field} name="lot" required key={item + kind}><option value="">{tr("Select", "اختر")}</option>{options(eligibleLots)}</select></label>}
        {kind==="count" && <label>{tr("Count mode","نوع الجرد")}<select name="countMode" className={field}>{["periodic","surprise","spot","full"].map((m)=><option key={m} value={m}>{label(m)}</option>)}</select></label>}
        {kind === "consumption" ? <>
          <label>{tr("Delivered guest service", "خدمة النزيل المسلمة")}<select className={field} name="guestTicket" required value={guestTicket} onChange={(e) => {setGuestTicket(e.target.value); setItem("");}}><option value="">{tr("Select unlinked source", "اختر طلبًا غير مربوط")}</option>{options(catalog.guestSources.filter(r => r["status"] === "unlinked"))}</select></label>
          <label>{tr("Verified base units per service unit", "وحدات المخزون الفعلية لكل وحدة خدمة")}<input className={field} name="quantityPerUnit" inputMode="decimal" required pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?" /></label>
          <p className="text-xs text-muted-foreground sm:col-span-2">{tr("Link only a finished item or consumable that has not already been deducted. The server multiplies delivered quantity by this factor. A separate manager must approve it.", "اربط فقط صنفًا نهائيًا أو مستلزمًا لم يُخصم من المخزون سابقًا. يحسب الخادم الكمية من الطلب المسلّم والمعامل المحدد؛ ويجب اعتمادها من مسؤول آخر.")}</p>
        </> :         <label>{kind === "count" ? tr("Counted base units", "الكمية المجردة بالوحدة الأساسية") : tr("Base-unit quantity", "الكمية بالوحدة الأساسية")}<input className={field} name="quantity" inputMode="decimal" required pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?" /></label>}
        {kind === "expiry_writeoff" && <p className="sm:col-span-2 text-sm text-muted-foreground">{tr("Select an expired lot and actual discarded quantity. Stock is reduced only after independent approval and posting; no supplier return is created.", "اختر التشغيلة المنتهية والكمية التي سيتم إعدامها فعليًا. يُخصم المخزون فقط بعد الاعتماد المستقل والترحيل، دون إنشاء مرتجع مورد.")}</p>}
        {cafeSource && <p className="sm:col-span-2 text-sm text-muted-foreground">{tr("Only non-returnable café consumables may be linked to this source. Classify them in stock master first.", "يمكن ربط هذا الطلب بمستهلكات الكوفي غير القابلة للإرجاع فقط؛ صنّفها في البيانات الأساسية للمخزون أولًا.")}</p>}
        <label className="sm:col-span-2">{tr("Reason", "السبب")}<input className={field} name="reason" maxLength={500} required /></label>
      </div>
      <button className={primary + " justify-self-start"} disabled={busy || !!pending || !catalogReady || loadingMore}>{tr("Submit for approval", "إرسال للاعتماد")}</button>
    </form>
    <section className={panel + " grid gap-3"}>
      <div className="flex flex-wrap gap-2">{reports.map((r) => <button key={r} className={r === tab ? primary : button} aria-pressed={r === tab} onClick={() => {setTab(r); setPage(0);}}>{label(r)}</button>)}</div>
      <div className="flex flex-wrap gap-2">
        <input className={field + " max-w-sm"} value={term} onChange={(e) => {setTerm(e.target.value); setPage(0); setRows([]);}} placeholder={tr("Search report", "بحث في التقرير")} maxLength={100} />
        <button className={button} onClick={() => {setNotice(""); setRevision((n) => n+1);}}>{tr("Refresh", "تحديث")}</button>
      </div>
      {(tab === "requests" || tab === "events") && <label>{tr("Approval / operation reason", "سبب الاعتماد أو الإجراء")}<input className={field} value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} maxLength={500} /></label>}
      {tab==="requests" && <label>{tr("Partial receipt quantity (blank = remaining)","كمية الاستلام الجزئي (فارغ = المتبقي)")}<input className={field} inputMode="decimal" value={receivedQuantity} onChange={(e)=>setReceivedQuantity(e.target.value)} /></label>}
      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead><tr>{columns[tab].map((c) => <th className="border-b p-2 text-start" key={c}>{label(c)}</th>)}{(tab === "requests" || tab === "events") && <th className="border-b p-2">{tr("Actions", "الإجراءات")}</th>}</tr></thead>
          <tbody>{rows.map((row) => <tr key={String(row["id"])}>{columns[tab].map((c) => <td key={c} className="border-b p-2">{row[c] == null ? "—" : typeof row[c] === "boolean" ? (row[c] === true ? tr("Yes","نعم") : tr("No","لا")) : label(String(row[c]))}</td>)}
            {tab === "requests" && <td className="border-b p-2"><div className="flex flex-wrap gap-1">{actions(row).map((op) => <button className={button} key={op} disabled={busy || !!pending || !reviewReason.trim()} onClick={() => void save({...scope, action:"transition", itemId:String(row["id"]), requestId:crypto.randomUUID(), operation:op, reason:reviewReason.trim(), ...(op==="receive"&&receivedQuantity.trim()?{receivedQuantity:receivedQuantity.trim()}:{})})}>{label(op)}</button>)}</div></td>}
            {tab==="events" && <td className="border-b p-2">{row["canReverse"]===true && <button className={button} disabled={busy||!!pending||!reviewReason.trim()} onClick={()=>void save({...scope,action:"requestReversal",requestId:crypto.randomUUID(),eventId:String(row["eventId"]),reason:reviewReason.trim()})}>{tr("Request reversal","طلب حركة عكسية")}</button>}</td>}
          </tr>)}</tbody>
        </table>
        {!rows.length && <p className="p-4 text-sm text-muted-foreground">{tr("No records loaded.", "لا توجد سجلات محمّلة.")}</p>}
      </div>
      <div className="flex gap-2"><button className={button} disabled={page===0} onClick={() => {setRows([]); setPage((p) => p-1);}}>{tr("Previous", "السابق")}</button><button className={button} disabled={!more || page >= 10000} onClick={() => {setRows([]); setPage((p) => p+1);}}>{tr("Next", "التالي")}</button></div>
    </section>
  </>;
}
