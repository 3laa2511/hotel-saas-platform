import { RequisitionNotices } from "./requisition-notices";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardList, Plus, RotateCw, Trash2 } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { requestRequisition } from "@/services/requisitions";
import {
  parseRequisitionPrice,
  requisitionPriceText,
  requisitionCommand,
  requisitionScopes,
  requisitionList,
  requisitionReceipt,
  requisitionHistory,
  requisitionOptions,
  type RequisitionCommand,
  type RequisitionPayload,
} from "@/lib/requisition-draft";

type Scope = z.infer<typeof requisitionScopes>["scopes"][number];
type Row = z.infer<typeof requisitionList>["items"][number];
type Options = z.infer<typeof requisitionOptions>;
type History = z.infer<typeof requisitionHistory>["history"];
type Line = RequisitionPayload["lines"][number];
const newLine = (): Line => ({ itemId: "", unitId: "", quantity: 1, estimatedUnitCostMinor: 0 });
const blank = (): RequisitionPayload => ({
  costCenterId: "",
  requiredBy: "",
  priority: "normal",
  deliveryLocation: "",
  justification: "",
  lines: [newLine()],
});
const control = "w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm";
const field = "grid min-w-0 content-start gap-1.5 text-sm font-medium";
const panel = "min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-6";
const total = (p: RequisitionPayload) =>
  p.lines.reduce((sum, x) => sum + x.quantity * x.estimatedUnitCostMinor, 0);
function errorKey(e: unknown) {
  switch (e instanceof Error ? e.message : "") {
    case "403":
      return "denied";
    case "409":
      return "conflict";
    case "400":
      return "invalid";
    default:
      return "failed";
  }
}

export function RequisitionDraftPage() {
  const {
    locale,
    t: { purchasing: m },
    toggleLocale,
  } = usePreferences();
  const { token, setToken, setSession, setChoices, setSelected, setManager, setLanguageOverride } =
    useWorkforceSession();
  const [scopes, setScopes] = useState<Scope[] | null>(null);
  const [selected, select] = useState("");
  const [revision, reload] = useState(0);
  const [error, setError] = useState<"" | "expired" | ReturnType<typeof errorKey>>("");
  const [locked, lock] = useState(false);
  const active = scopes?.find((s) => s.department_id === selected) ?? scopes?.[0];
  const expire = () => {
    setToken(null);
    setSession(null);
    setChoices(null);
    setSelected("");
    setManager(false);
    setLanguageOverride(null);
    setError("expired");
  };
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setScopes(null);
    setError("");
    void requestRequisition(token, { action: "scopes" }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setScopes(requisitionScopes.parse(data).scopes);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e instanceof Error && e.message === "401") {
          setToken(null);
          setSession(null);
          setChoices(null);
          setSelected("");
          setManager(false);
          setLanguageOverride(null);
          setError("expired");
        } else setError(errorKey(e));
      });
    return () => controller.abort();
  }, [
    token,
    revision,
    setToken,
    setSession,
    setChoices,
    setSelected,
    setManager,
    setLanguageOverride,
  ]);
  return (
    <div
      className="mx-auto max-w-5xl space-y-5"
      data-testid="requisitions"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="flex items-center justify-between gap-3">
        <Link
          className="text-sm font-medium text-primary underline underline-offset-4"
          to="/access"
        >
          {m.portal}
        </Link>
        <Button disabled={locked} size="sm" variant="outline" onClick={toggleLocale}>
          {m.otherLanguage}
        </Button>
      </div>
      <header className={panel}>
        <div className="flex gap-3">
          <ClipboardList className="mt-1 shrink-0 text-primary" />
          <div>
            <h1 className="text-2xl font-semibold">{m.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{token ? m.intro : m.login}</p>
          </div>
        </div>
        {error && <p role="alert">{m[error]}</p>}
        {token && error && <Button onClick={() => reload((n) => n + 1)}>{m.refresh}</Button>}
        {token &&
          !error &&
          (!scopes ? (
            <p role="status">{m.loading}</p>
          ) : !active ? (
            <p>{m.none}</p>
          ) : (
            <label className={field}>
              {m.scope}
              <select
                className={control}
                value={active.department_id}
                disabled={locked}
                onChange={(e) => select(e.target.value)}
              >
                {scopes.map((s) => (
                  <option key={s.department_id} value={s.department_id}>
                    {s.property_name} · {s.department_name} · {s.currency}
                  </option>
                ))}
              </select>
            </label>
          ))}
      </header>
      {token && active && (
        <Department
          key={[active.company_id, active.property_id, active.department_id].join("/")}
          token={token}
          scope={active}
          expire={expire}
          lock={lock}
        />
      )}
    </div>
  );
}
function Department({
  token,
  scope,
  expire,
  lock,
}: {
  token: string;
  scope: Scope;
  expire: () => void;
  lock: (busy: boolean) => void;
}) {
  const {
    locale,
    t: { purchasing: m },
  } = usePreferences();
  const ar = locale === "ar";
  const {
    company_id: companyId,
    property_id: propertyId,
    department_id: departmentId,
    currency,
  } = scope;
  const ids = { companyId, propertyId, departmentId };
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Options | null>(null);
  const [revision, reload] = useState(0);
  const [error, setError] = useState<"" | "expired" | ReturnType<typeof errorKey>>("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prices, setPrices] = useState<string[]>([""]);
  const [draft, setDraft] = useState<RequisitionPayload>(blank);
  const [editing, edit] = useState<Row | "new" | null>(null);
  const [history, setHistory] = useState<{ id: string; events: History } | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const retry = useRef<{ signature: string; id: string } | null>(null);
  const inflight = useRef(false);
  const onExpire = useRef(expire);
  useEffect(() => {
    onExpire.current = expire;
  }, [expire]);
  const format = new Intl.NumberFormat(ar ? "ar-SA" : "en", { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  const scale = 10 ** digits;
  const money = (minor: number) =>
    Number.isSafeInteger(minor) ? format.format(minor / scale) : "—";
  useEffect(() => {
    const controller = new AbortController();
    const selection = { companyId, propertyId, departmentId };
    setOptions(null);
    setRows([]);
    setError("");
    setHistory(null);
    void Promise.all([
      requestRequisition(token, { ...selection, action: "list" }, controller.signal),
      requestRequisition(token, { ...selection, action: "options" }, controller.signal),
    ])
      .then(([list, choices]) => {
        if (controller.signal.aborted) return;
        const items = requisitionList.parse(list),
          opts = requisitionOptions.parse(choices);
        if (
          [items, opts].some(
            (x) =>
              x.companyId !== companyId ||
              x.propertyId !== propertyId ||
              x.departmentId !== departmentId,
          ) ||
          [...items.items, ...opts.queue, ...opts.releases].some((x) => x.currency !== currency)
        )
          throw Error("scope");
        setRows(items.items);
        setOptions(opts);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e instanceof Error && e.message === "401") onExpire.current();
        else setError(errorKey(e));
      });
    return () => controller.abort();
  }, [token, companyId, propertyId, departmentId, currency, revision]);
  async function perform(input: RequisitionCommand) {
    if (inflight.current) return;
    setSaved(false);
    setError("");
    const parsed = requisitionCommand.safeParse(input);
    if (!parsed.success) {
      setError("invalid");
      return;
    }
    const cmd = parsed.data;
    if ("requestId" in cmd) {
      const signature = JSON.stringify({ ...cmd, requestId: null });
      if (retry.current?.signature === signature) cmd.requestId = retry.current.id;
      retry.current = { signature, id: cmd.requestId };
    }
    inflight.current = true;
    lock(true);
    setBusy(true);
    try {
      const raw = await requestRequisition(token, cmd);
      if (cmd.action === "history") {
        const result = requisitionHistory.parse(raw);
        if (result.id !== cmd.itemId) throw Error("scope");
        setHistory({ id: result.id, events: result.history });
      } else {
        const receipt = requisitionReceipt.parse(raw);
        if (
          ("itemId" in cmd && receipt.id !== cmd.itemId) ||
          receipt.version !== ("version" in cmd ? cmd.version + 1 : 1)
        )
          throw Error("receipt");
        retry.current = null;
        setSaved(true);
        edit(null);
        setReasons({});
        reload((n) => n + 1);
      }
    } catch (e) {
      if (e instanceof Error && e.message === "401") expire();
      else setError(errorKey(e));
    } finally {
      inflight.current = false;
      lock(false);
      setBusy(false);
    }
  }
  function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (
      draft.lines.some(
        (line, index) =>
          parseRequisitionPrice(prices[index] ?? "", digits) !== line.estimatedUnitCostMinor,
      )
    ) {
      setError("invalid");
      return;
    }
    const data = { ...ids, requestId: crypto.randomUUID(), payload: draft };
    void perform(
      editing === "new"
        ? { ...data, action: "create" }
        : { ...data, action: "edit", itemId: editing.id, version: editing.version },
    );
  }
  const catalog = options?.catalog ?? [],
    centers = options?.centers ?? [];
  const items = Array.from(new Map(catalog.map((x) => [x.id, x])).values());
  const ready = !!centers.length && !!items.length;
  function change(index: number, patch: Partial<Line>) {
    setDraft((old) => ({
      ...old,
      lines: old.lines.map((l, i) => (index === i ? { ...l, ...patch } : l)),
    }));
  }
  function card(row: Row & { release_reason?: string }, review = false) {
    const p = row.payload,
      reason = reasons[row.id] ?? "";
    const center = centers.find((x) => x.id === p.costCenterId);
    const valid =
      !!center &&
      p.requiredBy <= center.valid_until &&
      p.lines.every(
        (l) =>
          catalog.some((x) => x.id === l.itemId && x.unit_id === l.unitId) &&
          l.estimatedUnitCostMinor > 0,
      );
    const command = () => ({
      ...ids,
      itemId: row.id,
      version: row.version,
      requestId: crypto.randomUUID(),
    });
    return (
      <article
        key={row.id}
        className="min-w-0 space-y-3 border-t pt-4 text-sm [overflow-wrap:anywhere]"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-semibold">{p.justification}</h3>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
            {m[row.status]}
          </span>
        </div>
        <p>
          {center?.name ?? m.unavailable} · {p.deliveryLocation} · {m[p.priority]} ·{" "}
          <bdi>{p.requiredBy}</bdi> · {m.version} {row.version}
        </p>
        <ul className="space-y-2 rounded-xl bg-muted/50 p-3">
          {p.lines.map((l, i) => {
            const x = catalog.find((x) => x.id === l.itemId && x.unit_id === l.unitId);
            return (
              <li className="flex flex-wrap justify-between gap-1" key={i}>
                <span>
                  {x ? (ar ? x.name_ar : x.name_en) : m.unavailable} · {l.quantity}{" "}
                  {x ? (ar ? x.unit_ar : x.unit_en) : ""} ×{" "}
                  <bdi>{money(l.estimatedUnitCostMinor)}</bdi>
                </span>
                <bdi>{money(l.quantity * l.estimatedUnitCostMinor)}</bdi>
              </li>
            );
          })}
        </ul>
        <p className="font-semibold">
          {m.total} · <bdi>{money(total(p))}</bdi>
        </p>
        {row.release_reason && (
          <p className="rounded-lg bg-secondary p-3">
            {m.releaseReason} · {row.release_reason}
          </p>
        )}
        {row.status === "approved" && (
          <p className="text-xs text-muted-foreground">{m.dispositionNote}</p>
        )}
        {(row.status === "draft" ||
          row.status === "submitted" ||
          row.status === "approved" ||
          (review && row.status === "release_pending")) && (
          <label className={field}>
            {m.reason}
            <input
              className={control}
              maxLength={500}
              value={reason}
              disabled={busy || !!editing}
              onChange={(e) => setReasons({ ...reasons, [row.id]: e.target.value })}
            />
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          {review ? (
            (row.status === "release_pending"
              ? (["approveRelease", "denyRelease"] as const)
              : (["approve", "return", "reject"] as const)
            ).map((action) => (
              <Button
                key={action}
                size="sm"
                variant={action === "approve" ? "default" : "outline"}
                disabled={busy || !!editing || !reason.trim() || (action === "approve" && !valid)}
                onClick={() => void perform({ ...command(), action, reason })}
              >
                {m[action]}
              </Button>
            ))
          ) : (
            <>
              {row.status === "approved" &&
                (["handoff", "requestRelease"] as const).map((action) => (
                  <Button
                    key={action}
                    size="sm"
                    variant={action === "handoff" ? "default" : "outline"}
                    disabled={
                      busy || !!editing || !reason.trim() || (action === "handoff" && !valid)
                    }
                    onClick={() => void perform({ ...command(), action, reason })}
                  >
                    {m[action]}
                  </Button>
                ))}
              {row.status === "draft" && (
                <>
                  <Button
                    size="sm"
                    disabled={busy || !!editing || !valid}
                    onClick={() => void perform({ ...command(), action: "submit" })}
                  >
                    {m.submit}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy || !!editing || !ready}
                    onClick={() => {
                      setDraft(p);
                      setPrices(
                        p.lines.map((line) =>
                          requisitionPriceText(line.estimatedUnitCostMinor, digits),
                        ),
                      );
                      edit(row);
                      setSaved(false);
                    }}
                  >
                    {m.edit}
                  </Button>
                </>
              )}
              {(row.status === "draft" || row.status === "submitted") && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || !!editing || !reason.trim()}
                  onClick={() =>
                    void perform({
                      ...command(),
                      action: row.status === "draft" ? "cancel" : "withdraw",
                      reason,
                    })
                  }
                >
                  {row.status === "draft" ? m.cancel : m.withdraw}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  history?.id === row.id
                    ? setHistory(null)
                    : void perform({ ...ids, action: "history", itemId: row.id })
                }
              >
                {m.history}
              </Button>
            </>
          )}
        </div>
        {history?.id === row.id && (
          <ol className="space-y-1 border-s-2 ps-4">
            {history.events.map((evt) => (
              <li key={evt.version}>
                {evt.version} · {m[evt.operation]} · {m[evt.snapshot.status]} ·{" "}
                <bdi>{new Date(evt.occurred_at).toLocaleString(locale)}</bdi> {evt.snapshot.reason}
              </li>
            ))}
          </ol>
        )}
      </article>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          disabled={busy || !!editing || !ready}
          onClick={() => {
            setDraft(blank());
            setPrices([""]);
            edit("new");
            setSaved(false);
          }}
        >
          <Plus />
          {m.newRequest}
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            setSaved(false);
            reload((n) => n + 1);
          }}
        >
          <RotateCw />
          {m.refresh}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/50 p-4 text-sm">
          {m[error]}
        </p>
      ) : !options ? (
        <p role="status">{m.loading}</p>
      ) : saved ? (
        <p role="status" className="text-sm text-primary">
          {m.done}
        </p>
      ) : null}
      {options && (
        <>
          <RequisitionNotices
            key={revision}
            token={token}
            scope={ids}
            onExpire={expire}
            disabled={busy}
          />
          {!ready && (
            <div className={panel}>
              {!centers.length && <p>{m.noBudget}</p>}
              {!items.length && <p>{m.noStock}</p>}
            </div>
          )}
          {editing && (
            <form className={panel} onSubmit={save}>
              <h2 className="text-lg font-semibold">{editing === "new" ? m.newRequest : m.edit}</h2>
              <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
                <label className={field}>
                  {m.center}
                  <select
                    className={control}
                    required
                    value={draft.costCenterId}
                    onChange={(e) => setDraft({ ...draft, costCenterId: e.target.value })}
                  >
                    <option value="">{m.select}</option>
                    {centers.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · {x.valid_until}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={field}>
                  {m.requiredBy}
                  <input
                    className={control}
                    type="date"
                    required
                    max={centers.find((x) => x.id === draft.costCenterId)?.valid_until}
                    value={draft.requiredBy}
                    onChange={(e) => setDraft({ ...draft, requiredBy: e.target.value })}
                  />
                </label>
                <label className={field}>
                  {m.priority}
                  <select
                    value={draft.priority}
                    className={control}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        priority: e.target.value as RequisitionPayload["priority"],
                      })
                    }
                  >
                    {(["normal", "high", "urgent"] as const).map((x) => (
                      <option value={x} key={x}>
                        {m[x]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={field}>
                  {m.delivery}
                  <input
                    className={control}
                    maxLength={200}
                    required
                    value={draft.deliveryLocation}
                    onChange={(e) => setDraft({ ...draft, deliveryLocation: e.target.value })}
                  />
                </label>
                <label className={field + " sm:col-span-2"}>
                  {m.justification}
                  <input
                    className={control}
                    maxLength={500}
                    required
                    value={draft.justification}
                    onChange={(e) => setDraft({ ...draft, justification: e.target.value })}
                  />
                </label>
                {draft.lines.map((l, i) => (
                  <div
                    key={i}
                    className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-xl bg-muted/50 p-3 sm:col-span-2 lg:grid-cols-[2fr_1fr_1fr_1.5fr_auto]"
                  >
                    <label className={field + " col-span-2 lg:col-span-1"}>
                      {m.item}
                      <select
                        className={control}
                        required
                        value={l.itemId}
                        onChange={(e) => {
                          const itemId = e.target.value;
                          change(i, {
                            itemId,
                            unitId: catalog.find((x) => x.id === itemId)?.unit_id ?? "",
                          });
                        }}
                      >
                        <option value="">{m.select}</option>
                        {items.map((x) => (
                          <option key={x.id} value={x.id}>
                            {ar ? x.name_ar : x.name_en} · {x.sku}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={field}>
                      {m.unit}
                      <select
                        className={control}
                        required
                        value={l.unitId}
                        onChange={(e) => change(i, { unitId: e.target.value })}
                      >
                        <option value="">{m.select}</option>
                        {catalog
                          .filter((x) => x.id === l.itemId)
                          .map((x) => (
                            <option key={x.unit_id} value={x.unit_id}>
                              {ar ? x.unit_ar : x.unit_en} · {x.code}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label className={field}>
                      {m.quantity}
                      <input
                        className={control}
                        type="number"
                        min={1}
                        max={1000000}
                        required
                        value={l.quantity || ""}
                        onChange={(e) => change(i, { quantity: Number(e.target.value) })}
                      />
                    </label>
                    <label className={field}>
                      {m.price} ({currency})
                      <input
                        className={control}
                        type="text"
                        inputMode="decimal"
                        maxLength={32}
                        required
                        dir="ltr"
                        value={prices[i] ?? ""}
                        aria-invalid={!!prices[i] && !l.estimatedUnitCostMinor}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setPrices((old) =>
                            old.map((value, index) => (i === index ? raw : value)),
                          );
                          change(i, {
                            estimatedUnitCostMinor: parseRequisitionPrice(raw, digits) ?? 0,
                          });
                        }}
                      />
                    </label>
                    <Button
                      type="button"
                      className="justify-self-end"
                      size="icon"
                      variant="outline"
                      aria-label={m.remove}
                      disabled={draft.lines.length === 1}
                      onClick={() => {
                        setDraft({ ...draft, lines: draft.lines.filter((_, n) => n !== i) });
                        setPrices((old) => old.filter((_, n) => n !== i));
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={draft.lines.length >= 20}
                    onClick={() => {
                      setDraft({ ...draft, lines: [...draft.lines, newLine()] });
                      setPrices((old) => [...old, ""]);
                    }}
                  >
                    <Plus />
                    {m.add}
                  </Button>
                  <strong>
                    {m.total} · <bdi>{money(total(draft))}</bdi>
                  </strong>
                </div>
                <div className="flex gap-2 sm:col-span-2">
                  <Button type="submit">{m.save}</Button>
                  <Button type="button" variant="outline" onClick={() => edit(null)}>
                    {m.close}
                  </Button>
                </div>
              </fieldset>
            </form>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                {m.myRequests} · {rows.length}
              </h2>
              {rows.length ? (
                rows.map((x) => card(x))
              ) : (
                <p className="text-sm text-muted-foreground">{m.empty}</p>
              )}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                {m.pending} · {options.queue.length + options.releases.length}
              </h2>
              {options.queue.length + options.releases.length ? (
                [...options.releases, ...options.queue].map((x) => card(x, true))
              ) : (
                <p className="text-sm text-muted-foreground">{m.empty}</p>
              )}
            </section>
          </div>
          {(rows.length === 100 ||
            options.queue.length === 100 ||
            options.releases.length === 100 ||
            options.centers.length === 200 ||
            options.catalog.length === 500) && (
            <p className="text-sm text-muted-foreground">{m.limit}</p>
          )}
        </>
      )}
    </>
  );
}
