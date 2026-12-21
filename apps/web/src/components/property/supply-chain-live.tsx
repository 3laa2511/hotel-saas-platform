import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePreferences } from "@/providers/preferences-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  purchaseStockPage,
  cafeRecipePage,
  type PurchaseCommand,
  type RecipeCommand,
  type RecipeLine,
} from "@/lib/supply-chain";
import { requestSupply } from "@/services/supply-chain";
import type { z } from "zod";

type Scope = { companyId: string; propertyId: string };
type Props = { scope: Scope; token: string };
const panel = "rounded-xl border bg-card p-4 space-y-3";
const field = "grid gap-1 text-sm";
const selectClass = "h-10 w-full rounded-md border bg-background px-2 text-sm";
const rowClass = "rounded-lg border p-3 space-y-2";
const statusLabel = (
  status: "pending" | "approved" | "rejected",
  messages: { pending: string; approved: string; rejected: string },
) => messages[status];

function useRequestKey() {
  const prior = useRef<{ fingerprint: string; id: string } | undefined>(undefined);
  return {
    get(payload: unknown) {
      const fingerprint = JSON.stringify(payload);
      if (prior.current?.fingerprint !== fingerprint)
        prior.current = { fingerprint, id: crypto.randomUUID() };
      return prior.current.id;
    },
    clear() {
      prior.current = undefined;
    },
  };
}

export function LivePurchaseStock({ scope, token }: Props) {
  const {
    t: { supplyChain: m },
  } = usePreferences();
  const [data, setData] = useState<z.infer<typeof purchaseStockPage>>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [requisitionId, setRequisition] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [orderId, setOrder] = useState("");
  const [lineId, setLine] = useState("");
  const [reason, setReason] = useState("");
  const retry = useRequestKey();
  const working = useRef(false);
  const { companyId, propertyId } = scope;
  useEffect(() => {
    let cancelled = false;
    requestSupply(token, { companyId, propertyId, domain: "purchase", command: { action: "read" } })
      .then((raw) => {
        if (!cancelled) setData(purchaseStockPage.parse(raw));
      })
      .catch(() => {
        if (!cancelled) {
          setData(undefined);
          setNotice("failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, propertyId, token, revision]);
  async function write(command: Exclude<PurchaseCommand, { action: "read" }>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setNotice("");
    try {
      await requestSupply(token, { ...scope, domain: "purchase", command });
      retry.clear();
      setNotice("saved");
      setData(undefined);
      setRevision((n) => n + 1);
    } catch {
      setNotice("failed");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const requisition = data?.requisitions.find((r) => r.id === requisitionId);
  const order = data?.orders.find((r) => r.id === orderId && r.status === "approved");
  const line = order?.lines.find((l) => l.id === lineId);
  function issue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!requisition) return;
    const f = new FormData(e.currentTarget);
    const cmd = {
      action: "issue" as const,
      requisitionId: requisition.id,
      supplierId: String(f.get("supplier") ?? ""),
      quoteRef: String(f.get("quote") ?? "").trim(),
      lines: requisition.lines.map((l) => ({ lineId: l.id, priceMinor: prices[l.id] ?? l.price })),
    };
    void write({ ...cmd, requestId: retry.get(cmd) });
  }
  function receive(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!order || !line) return;
    const f = new FormData(e.currentTarget),
      get = (name: string) => String(f.get(name) ?? "").trim();
    const cmd = {
      action: "receive" as const,
      orderId: order.id,
      lineId: line.id,
      locationId: get("location"),
      lotCode: get("lot"),
      expiresOn: get("expiry") || null,
      supplierNote: get("deliveryNote"),
      received: get("received"),
      accepted: get("accepted"),
      reason: get("reason"),
    };
    void write({ ...cmd, requestId: retry.get(cmd) });
  }
  function review(kind: "Order" | "Receipt", id: string, approve: boolean) {
    if (!reason.trim()) return;
    const cmd =
      kind === "Order"
        ? {
            action: approve ? ("approveOrder" as const) : ("rejectOrder" as const),
            orderId: id,
            reason: reason.trim(),
          }
        : {
            action: approve ? ("approveReceipt" as const) : ("rejectReceipt" as const),
            receiptId: id,
            reason: reason.trim(),
          };
    void write({ ...cmd, requestId: retry.get(cmd) });
  }
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{m.purchaseOrders}</h2>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => {
            setRevision((n) => n + 1);
            setNotice("");
          }}
        >
          {m.refresh}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{m.purchaseNote}</p>
      {notice && <p role="status">{notice === "saved" ? m.saved : m.failed}</p>}
      {!data ? (
        <p>{notice === "failed" ? m.failed : m.loading}</p>
      ) : (
        <fieldset disabled={busy} className="grid gap-4">
          <form onSubmit={issue} className={rowClass}>
            <h3 className="font-semibold">{m.issue}</h3>
            <label className={field}>
              {m.requisition}
              <select
                className={selectClass}
                required
                value={requisition?.id ?? ""}
                onChange={(e) => {
                  setRequisition(e.target.value);
                  setPrices({});
                }}
              >
                <option value="">{m.select}</option>
                {data.requisitions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {r.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              {m.supplier}
              <select className={selectClass} name="supplier" required>
                <option value="">{m.select}</option>
                {data.suppliers.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              {m.quote}
              <Input name="quote" maxLength={160} required />
            </label>
            {requisition && (
              <div className="space-y-2">
                <p className="text-sm">
                  {m.budget}:{" "}
                  <bdi>
                    {requisition.budget} {requisition.currency}
                  </bdi>{" "}
                  ({m.priceMinor})
                </p>
                {requisition.lines.map((l) => (
                  <label key={l.id} className={field}>
                    {l.sku} ·{" "}
                    <bdi>
                      {l.quantity} {l.unit}
                    </bdi>{" "}
                    · {m.priceMinor}
                    <Input
                      required
                      inputMode="numeric"
                      pattern="[1-9][0-9]{0,15}"
                      value={prices[l.id] ?? l.price}
                      onChange={(e) => setPrices((prev) => ({ ...prev, [l.id]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>
            )}
            <Button disabled={!requisition}>{m.issue}</Button>
          </form>
          <label className={field}>
            {m.reviewReason}
            <Input value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          </label>
          <h3 className="font-semibold">{m.orderRegister}</h3>
          {!data.orders.length && <p>{m.empty}</p>}
          {data.orders.map((o) => (
            <article key={o.id} className={rowClass}>
              <div className="flex flex-wrap justify-between gap-2">
                <strong>
                  {o.supplier} · {o.quote_ref}
                </strong>
                <span>{statusLabel(o.status, m)}</span>
              </div>
              <p className="text-xs break-all">
                {o.id} · {o.currency}
              </p>
              {o.lines.map((l) => (
                <p key={l.id} className="text-sm">
                  {l.sku} ·{" "}
                  <bdi>
                    {l.quantity} {l.unit}
                  </bdi>{" "}
                  · {m.remaining}: <bdi>{l.remaining}</bdi>
                </p>
              ))}
              {o.status === "pending" && o.can_review && (
                <div className="flex gap-2">
                  <Button disabled={!reason.trim()} onClick={() => review("Order", o.id, true)}>
                    {m.approve}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!reason.trim()}
                    onClick={() => review("Order", o.id, false)}
                  >
                    {m.reject}
                  </Button>
                </div>
              )}
            </article>
          ))}
          <form onSubmit={receive} className={rowClass}>
            <h3 className="font-semibold">{m.receipt}</h3>
            <label className={field}>
              {m.order}
              <select
                className={selectClass}
                required
                value={order?.id ?? ""}
                onChange={(e) => {
                  setOrder(e.target.value);
                  setLine("");
                }}
              >
                <option value="">{m.select}</option>
                {data.orders
                  .filter(
                    (o) => o.status === "approved" && o.lines.some((l) => Number(l.remaining) > 0),
                  )
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.supplier} · {o.quote_ref} · {o.id.slice(0, 8)}
                    </option>
                  ))}
              </select>
            </label>
            <label className={field}>
              {m.line}
              <select
                className={selectClass}
                value={line?.id ?? ""}
                required
                onChange={(e) => setLine(e.target.value)}
              >
                <option value="">{m.select}</option>
                {order?.lines
                  .filter((l) => Number(l.remaining) > 0)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.sku} · {l.remaining} {l.unit}
                    </option>
                  ))}
              </select>
            </label>
            {line && (
              <div key={line.id} className="grid gap-2 sm:grid-cols-2">
                <label className={field}>
                  {m.location}
                  <select name="location" className={selectClass} required>
                    <option value="">{m.select}</option>
                    {data.locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={field}>
                  {m.deliveryNote}
                  <Input name="deliveryNote" maxLength={160} required />
                </label>
                <label className={field}>
                  {m.received} ({line.unit})
                  <Input
                    name="received"
                    inputMode="decimal"
                    required
                    pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?"
                  />
                </label>
                <label className={field}>
                  {m.accepted} ({line.unit})
                  <Input
                    name="accepted"
                    inputMode="decimal"
                    required
                    pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?"
                  />
                </label>
                {line.tracking !== "none" && (
                  <>
                    <label className={field}>
                      {m.lot}
                      <Input name="lot" maxLength={64} required />
                    </label>
                    <label className={field}>
                      {m.expiry}
                      <Input name="expiry" type="date" required={line.tracking === "expiry"} />
                    </label>
                  </>
                )}
                <label className={field}>
                  {m.reason}
                  <Input name="reason" maxLength={500} required />
                </label>
              </div>
            )}
            <Button disabled={!line}>{m.submitReceipt}</Button>
          </form>
          <h3 className="font-semibold">{m.receiptRegister}</h3>
          {!data.receipts.length && <p>{m.empty}</p>}
          {data.receipts.map((r) => (
            <article key={r.id} className={rowClass}>
              <div className="flex justify-between gap-2">
                <strong>
                  {r.sku} · {r.lot_code || "—"}
                </strong>
                <span>{statusLabel(r.status, m)}</span>
              </div>
              <p className="text-sm">
                {m.received}: <bdi>{r.received}</bdi> · {m.accepted}: <bdi>{r.accepted}</bdi> ·{" "}
                {r.expires_on ?? "—"}
              </p>
              <p className="text-sm">{r.reason}</p>
              <p className="text-xs break-all">{r.id}</p>
              {r.status === "pending" && r.can_review && (
                <div className="flex gap-2">
                  <Button disabled={!reason.trim()} onClick={() => review("Receipt", r.id, true)}>
                    {m.approve}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!reason.trim()}
                    onClick={() => review("Receipt", r.id, false)}
                  >
                    {m.reject}
                  </Button>
                </div>
              )}
            </article>
          ))}
        </fieldset>
      )}
    </section>
  );
}

const blankLine = (): RecipeLine => ({ itemId: "", locationId: "", quantity: "" });
export function LiveCafeRecipes({ scope, token }: Props) {
  const {
    locale,
    t: { supplyChain: m },
  } = usePreferences();
  const [data, setData] = useState<z.infer<typeof cafeRecipePage>>();
  const [selected, setSelected] = useState("");
  const [lines, setLines] = useState<RecipeLine[]>([]);
  const [revision, refresh] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const retry = useRequestKey();
  const working = useRef(false);
  const { companyId, propertyId } = scope;
  useEffect(() => {
    let cancelled = false;
    requestSupply(token, { companyId, propertyId, domain: "recipe", command: { action: "read" } })
      .then((raw) => {
        if (!cancelled) setData(cafeRecipePage.parse(raw));
      })
      .catch(() => {
        if (!cancelled) {
          setData(undefined);
          setNotice("failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, propertyId, token, revision]);
  const menu = data?.menu.find((x) => x.id === selected);
  function choose(id: string) {
    const chosen = data?.menu.find((x) => x.id === id);
    setSelected(id);
    setLines(chosen?.lines.length ? chosen.lines.map((l) => ({ ...l })) : [blankLine()]);
  }
  function edit(index: number, patch: Partial<RecipeLine>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!menu || working.current) return;
    const cmd = { action: "save" as const, menuId: menu.id, version: menu.version, lines };
    const command: RecipeCommand = { ...cmd, requestId: retry.get(cmd) };
    working.current = true;
    setBusy(true);
    setNotice("");
    try {
      await requestSupply(token, { ...scope, domain: "recipe", command });
      retry.clear();
      setNotice("saved");
      setSelected("");
      setLines([]);
      setData(undefined);
      refresh((n) => n + 1);
    } catch {
      setNotice("failed");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  return (
    <section className={panel}>
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-semibold">{m.recipes}</h2>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setSelected("");
            setLines([]);
            refresh((n) => n + 1);
          }}
        >
          {m.refresh}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{m.recipeNote}</p>
      {notice && <p role="status">{notice === "saved" ? m.saved : m.failed}</p>}
      {!data ? (
        <p>{notice === "failed" ? m.failed : m.loading}</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <fieldset disabled={busy} className="space-y-3">
            <label className={field}>
              {m.menu}
              <select
                className={selectClass}
                required
                value={menu?.id ?? ""}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">{m.select}</option>
                {data.menu.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title} · {m.available}: {x.capacity}
                  </option>
                ))}
              </select>
            </label>
            {menu && (
              <>
                <p>
                  {m.available}: {menu.capacity}
                </p>
                {lines.map((l, index) => (
                  <div key={index} className={rowClass}>
                    <label className={field}>
                      {m.ingredient}
                      <select
                        className={selectClass}
                        required
                        value={l.itemId}
                        onChange={(e) => edit(index, { itemId: e.target.value })}
                      >
                        <option value="">{m.select}</option>
                        {data.items.map((i) => (
                          <option key={i.id} value={i.id}>
                            {locale === "ar" ? i.nameAr : i.nameEn} · {i.unit}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={field}>
                      {m.location}
                      <select
                        className={selectClass}
                        required
                        value={l.locationId}
                        onChange={(e) => edit(index, { locationId: e.target.value })}
                      >
                        <option value="">{m.select}</option>
                        {data.locations.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={field}>
                      {m.baseQuantity}
                      <Input
                        required
                        inputMode="decimal"
                        pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?"
                        value={l.quantity}
                        onChange={(e) => edit(index, { quantity: e.target.value })}
                      />
                    </label>
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      disabled={lines.length === 1}
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                    >
                      {m.remove}
                    </Button>
                  </div>
                ))}
                <div className="flex gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={lines.length >= 20}
                    onClick={() => setLines((prev) => [...prev, blankLine()])}
                  >
                    {m.addIngredient}
                  </Button>
                  <Button>{m.saveRecipe}</Button>
                </div>
              </>
            )}
          </fieldset>
        </form>
      )}
    </section>
  );
}
