import { useEffect, useState, type FormEvent } from "react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { authenticate, directory } from "@/services/live-workspace";
import { signOutSupplier } from "@/services/supplier-intake";
import { readMovements, writeMovement } from "@/services/stock-movements";
import { movementKinds, type MovementCommand, type MovementKind, type MovementOperation, type MovementRow } from "@/lib/stock-movements";
import type { Hotel } from "@/lib/live-workspace";

type Scope = { companyId: string; propertyId: string };
type Write = Exclude<MovementCommand, { action: "read" }>;
type CatalogKind = "items" | "locations" | "lots" | "departments";
type ReportKind = "requests" | "balances" | "events";
const catalogs: CatalogKind[] = ["items", "locations", "lots", "departments"];
const reports: ReportKind[] = ["requests", "balances", "events"];
const field = "w-full rounded-lg border bg-background px-3 py-2 text-sm";
const button = "rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50";
const primary = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50";
const panel = "min-w-0 rounded-xl border bg-card p-4 sm:p-5";
const words: Record<string, [string, string]> = {
  issue: ["Issue", "صرف"], transfer: ["Transfer", "تحويل"], count: ["Stock count", "جرد"],
  waste: ["Write-off", "إعدام تالف"], reserve: ["Reserve", "حجز"], release: ["Release", "فك الحجز"],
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
  expiresOn: ["Expiry", "الصلاحية"], delta: ["Change", "التغير"], state: ["Bucket", "حالة الرصيد"],
  receipt: ["Purchase receipt", "استلام مشتريات"], supplier_return: ["Supplier return", "مرتجع مورد"],
  reversal: ["Reversal", "حركة عكسية"], consumption: ["Consumption", "استهلاك"],
};
const columns: Record<ReportKind, string[]> = {
  requests: ["kind", "item", "location", "destination", "quantity", "received", "countMode", "status", "reason", "createdAt"],
  balances: ["item", "location", "lot", "onHand", "available", "reserved", "quarantined", "damaged", "inTransit", "expiresOn"],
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

export function StockMovementPage() {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const { token, setToken, setChoices, setSelected, setSession, setManager } = useWorkforceSession();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [directoryToken, setDirectoryToken] = useState<string | null>(null);
  const [hotel, setHotel] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    directory(token, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      const allowed = result.items.filter((h) => h.can_intake || h.can_master);
      setHotels(allowed); setDirectoryToken(token);
      setHotel((previous) => allowed.some((h) => h.property_id === previous) ? previous : (allowed[0]?.property_id ?? ""));
    }).catch(() => { if (!controller.signal.aborted) { setHotels([]); setHotel(""); setNotice("directory"); } });
    return () => controller.abort();
  }, [token]);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    setBusy(true); setNotice("");
    try {
      const response = await authenticate(String(values.get("email")), String(values.get("password")));
      setToken(response.token);
    } catch { setNotice("login"); } finally { form.reset(); setBusy(false); }
  }
  async function logout() {
    if (!token || busy) return;
    setBusy(true);
    try { await signOutSupplier(token); }
    catch { setNotice("logout"); }
    finally { setToken(null); setChoices(null); setSelected(""); setSession(null); setManager(false); setHotels([]); setHotel(""); setBusy(false); }
  }
  const selected = token && directoryToken === token ? hotels.find((h) => h.property_id === hotel) : undefined;
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto grid max-w-7xl gap-4">
    <header className={panel}>
      <h1 className="text-2xl font-semibold">{tr("Stock movements", "حركة المخزون")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{tr("Signed operational register · PI-07 candidate", "سجل تشغيلي موثّق · نسخة PI-07 قيد التكامل")}</p>
    </header>
    {notice && <p role="alert" className="text-sm text-destructive">{tr("Unable to complete the session operation.", "تعذّر إكمال عملية الجلسة.")}</p>}
    {!token ? <form onSubmit={login} className={panel + " grid gap-3 sm:max-w-md"}>
      <label>{tr("Work email", "البريد الوظيفي")}<input className={field} name="email" type="email" required autoComplete="username" /></label>
      <label>{tr("Password", "كلمة المرور")}<input className={field} name="password" type="password" required autoComplete="current-password" /></label>
      <button className={primary} disabled={busy}>{tr("Sign in", "تسجيل الدخول")}</button>
    </form> : <section className={panel + " flex flex-wrap items-center gap-3"}>
      <label className="min-w-0 flex-1">{tr("Hotel scope", "نطاق الفندق")}
        <select className={field} value={hotel} onChange={(e) => setHotel(e.target.value)}>
          <option value="">{tr("Choose a hotel", "اختر الفندق")}</option>
          {hotels.map((h) => <option key={h.property_id} value={h.property_id}>{h.company_name} / {h.property_name}</option>)}
        </select>
      </label>
      <button className={button} onClick={() => void logout()} disabled={busy}>{tr("Sign out", "تسجيل الخروج")}</button>
    </section>}
    {token && selected && <MovementWorkspace key={selected.company_id + selected.property_id} token={token} scope={{companyId: selected.company_id, propertyId: selected.property_id}} ar={ar} />}
  </main>;
}

function MovementWorkspace({ token, scope, ar }: { token: string; scope: Scope; ar: boolean }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const label = (key: string) => words[key]?.[ar ? 1 : 0] ?? key;
  const [kind, setKind] = useState<MovementKind>("issue");
  const [item, setItem] = useState("");
  const [source, setSource] = useState("");
  const [catalog, setCatalog] = useState<Record<CatalogKind, MovementRow[]>>({items: [], locations: [], lots: [], departments: []});
  const [catalogMore, setCatalogMore] = useState(false);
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
    Promise.all(catalogs.map((k) => readMovements(token, {companyId, propertyId, action:"read", kind:k, term:"", page:0}))).then((data) => {
      if (cancelled) return;
      setCatalog({items:data[0]?.items ?? [], locations:data[1]?.items ?? [], lots:data[2]?.items ?? [], departments:data[3]?.items ?? []});
      setCatalogMore(data.some((x) => x.more)); setCatalogReady(true);
    }).catch(() => { if (!cancelled) { setCatalogReady(false); setNotice("unavailable"); } });
    return () => { cancelled = true; };
  }, [companyId, propertyId, token, revision]);
  useEffect(() => {
    let cancelled = false;
    readMovements(token, {companyId, propertyId, action:"read", kind:tab, term, page}).then((data) => {
      if (!cancelled) { setRows(data.items); setMore(data.more); }
    }).catch(() => { if (!cancelled) { setRows([]); setMore(false); setNotice("unavailable"); } });
    return () => { cancelled = true; };
  }, [companyId, propertyId, token, tab, term, page, revision]);
  async function save(command: Write) {
    if (busy) return;
    setBusy(true); setPending(command); setNotice("");
    try {
      await writeMovement(token, command);
      setPending(null); setNotice("saved"); setRevision((n) => n + 1);
    } catch (error) {
      const status = error instanceof Error ? error.message : "";
      if (["400", "401", "403", "409"].includes(status)) { setPending(null); setNotice("denied"); }
      else setNotice("unknown");
    } finally { setBusy(false); }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || busy) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    void save({...scope, action:"submit", requestId:crypto.randomUUID(), kind, itemId:item, locationId:source,
      destinationId:kind==="transfer" ? get("destination") : null, lotKey:get("lot"), departmentId:kind==="issue" ? get("department") : null,
      quantity:get("quantity"), reason:get("reason"), ...(kind==="count" ? {countMode:get("countMode") as "periodic"|"surprise"|"spot"|"full"} : {})});
  }
  const selectedItem = catalog.items.find((r) => r["id"] === item);
  const selectedSource = catalog.locations.find((r) => r["id"] === source);
  const options = (data: MovementRow[]) => data.map((r) => <option key={String(r["id"])} value={String(r["id"])}>{String(ar ? r["labelAr"] : r["labelEn"])}</option>);
  return <>
    {notice && <p role="status" className={panel + " text-sm"}>{notice === "saved" ? tr("Saved. Reports refreshed.", "تم الحفظ وتحديث التقارير.") :
      notice === "unknown" ? tr("Outcome unknown. Retry the identical request key; do not create another transaction.", "النتيجة غير مؤكدة. أعد إرسال الطلب بنفس المفتاح، ولا تنشئ حركة أخرى.") :
      notice === "denied" ? tr("Request denied or conflicted. Refresh and review scope and balance.", "الطلب مرفوض أو متعارض. حدّث البيانات وراجع الصلاحيات والرصيد.") :
      tr("Live data unavailable. No demo balance is displayed.", "البيانات الحية غير متاحة. لا يتم عرض أرصدة تجريبية.")}</p>}
    {pending && <button className={primary} disabled={busy} onClick={() => void save(pending)}>{tr("Retry same request", "إعادة إرسال نفس الطلب")}</button>}
    <form onSubmit={submit} className={panel + " grid gap-3"}>
      <h2 className="font-semibold">{tr("Create stock request", "إنشاء طلب مخزون")}</h2>
      {catalogMore && <p className="text-sm text-muted-foreground">{tr("Selectors currently show the first 50 results per catalogue. Full selector paging is pending.", "تعرض القوائم أول 50 نتيجة لكل سجل حاليًا. التصفح الكامل قيد التكامل.")}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label>{tr("Type", "النوع")}<select className={field} value={kind} onChange={(e) => setKind(e.target.value as MovementKind)}>{movementKinds.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>
        <label>{tr("Item", "الصنف")}<select className={field} required value={item} onChange={(e) => setItem(e.target.value)}><option value="">{tr("Select", "اختر")}</option>{options(catalog.items)}</select></label>
        <label>{tr("Source location", "الموقع المصدر")}<select className={field} required value={source} onChange={(e) => setSource(e.target.value)}><option value="">{tr("Select", "اختر")}</option>{options(catalog.locations.filter((r) => r["sourceAllowed"] === true))}</select></label>
        {kind === "transfer" && <label>{tr("Destination", "الوجهة")}<select className={field} name="destination" required key={source}><option value="">{tr("Select", "اختر")}</option>{options(catalog.locations.filter((r) => r["id"] !== source))}</select></label>}
        {kind === "issue" && <label>{tr("Department", "القسم")}<select className={field} name="department" required key={source}><option value="">{tr("Select", "اختر")}</option>{options(catalog.departments.filter((r) => r["propertyId"] === selectedSource?.["propertyId"]))}</select></label>}
        {selectedItem && selectedItem["tracking"] !== "none" && <label>{tr("Lot", "التشغيلة")}<select className={field} name="lot" required key={item}><option value="">{tr("Select", "اختر")}</option>{options(catalog.lots.filter((r) => r["itemId"] === item))}</select></label>}
        {kind==="count" && <label>{tr("Count mode","نوع الجرد")}<select name="countMode" className={field}>{["periodic","surprise","spot","full"].map((m)=><option key={m} value={m}>{label(m)}</option>)}</select></label>}
        <label>{kind === "count" ? tr("Counted base units", "الكمية المجردة بالوحدة الأساسية") : tr("Base-unit quantity", "الكمية بالوحدة الأساسية")}<input className={field} name="quantity" inputMode="decimal" required pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?" /></label>
        <label className="sm:col-span-2">{tr("Reason", "السبب")}<input className={field} name="reason" maxLength={500} required /></label>
      </div>
      <button className={primary + " justify-self-start"} disabled={busy || !!pending || !catalogReady}>{tr("Submit for approval", "إرسال للاعتماد")}</button>
    </form>
    <section className={panel + " grid gap-3"}>
      <div className="flex flex-wrap gap-2">{reports.map((r) => <button key={r} className={r === tab ? primary : button} onClick={() => {setRows([]); setTab(r); setPage(0);}}>{label(r)}</button>)}</div>
      <div className="flex flex-wrap gap-2">
        <input className={field + " max-w-sm"} value={term} onChange={(e) => {setTerm(e.target.value); setPage(0); setRows([]);}} placeholder={tr("Search report", "بحث في التقرير")} maxLength={100} />
        <button className={button} onClick={() => setRevision((n) => n+1)}>{tr("Refresh", "تحديث")}</button>
      </div>
      {tab !== "balances" && <label>{tr("Approval / operation reason", "سبب الاعتماد أو الإجراء")}<input className={field} value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} maxLength={500} /></label>}
      {tab==="requests" && <label>{tr("Partial receipt quantity (blank = remaining)","كمية الاستلام الجزئي (فارغ = المتبقي)")}<input className={field} inputMode="decimal" value={receivedQuantity} onChange={(e)=>setReceivedQuantity(e.target.value)} /></label>}
      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead><tr>{columns[tab].map((c) => <th className="border-b p-2 text-start" key={c}>{label(c)}</th>)}{tab !== "balances" && <th className="border-b p-2">{tr("Actions", "الإجراءات")}</th>}</tr></thead>
          <tbody>{rows.map((row) => <tr key={String(row["id"])}>{columns[tab].map((c) => <td key={c} className="border-b p-2">{row[c] == null ? "—" : label(String(row[c]))}</td>)}
            {tab === "requests" && <td className="border-b p-2"><div className="flex flex-wrap gap-1">{actions(row).map((op) => <button className={button} key={op} disabled={busy || !!pending || !reviewReason.trim()} onClick={() => void save({...scope, action:"transition", itemId:String(row["id"]), requestId:crypto.randomUUID(), operation:op, reason:reviewReason.trim(), ...(op==="receive"&&receivedQuantity.trim()?{receivedQuantity:receivedQuantity.trim()}:{})})}>{label(op)}</button>)}</div></td>}
            {tab==="events" && <td className="border-b p-2">{row["canReverse"]===true && <button className={button} disabled={busy||!!pending||!reviewReason.trim()} onClick={()=>void save({...scope,action:"requestReversal",requestId:crypto.randomUUID(),eventId:String(row["eventId"]),reason:reviewReason.trim()})}>{tr("Request reversal","طلب حركة عكسية")}</button>}</td>}
          </tr>)}</tbody>
        </table>
        {!rows.length && <p className="p-4 text-sm text-muted-foreground">{tr("No records loaded.", "لا توجد سجلات محمّلة.")}</p>}
      </div>
      <div className="flex gap-2"><button className={button} disabled={page===0} onClick={() => {setRows([]); setPage((p) => p-1);}}>{tr("Previous", "السابق")}</button><button className={button} disabled={!more} onClick={() => {setRows([]); setPage((p) => p+1);}}>{tr("Next", "التالي")}</button></div>
    </section>
  </>;
}
