import { useEffect, useState, useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import type { Catalog, Hotel } from "@/lib/live-workspace";
import {
  decide,
  getCatalog,
  selection,
  WorkspaceError,
  type Decision,
} from "@/services/live-workspace";

type Editor = {
  action: Decision["action"];
  id: string;
  name: string;
  version: number;
  properties: string[];
};
const panel = "min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-6 [overflow-wrap:anywhere]";
const field = "grid min-w-0 gap-2 text-sm font-medium";
export function SupplierMaster({
  token,
  hotel,
  onExpire,
}: {
  token: string;
  hotel: Hotel;
  onExpire: () => void;
}) {
  const {
    t: { workspacePortal: m, suppliers: s },
  } = usePreferences();
  const [data, setData] = useState<Catalog | null>(null);
  const [revision, load] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, edit] = useState<Editor | null>(null);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);
  const { company_id, property_id } = hotel;
  useEffect(() => {
    const abort = new AbortController();
    setBusy(true);
    getCatalog(token, { company_id, property_id }, abort.signal)
      .then((list) => {
        if (!abort.signal.aborted) setData(list);
      })
      .catch((error) => {
        if (abort.signal.aborted) return;
        setData(null);
        edit(null);
        if (error instanceof WorkspaceError && error.code === "expired") expire.current();
        else
          setNotice(
            error instanceof WorkspaceError && error.code === "denied" ? s.denied : m.failed,
          );
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy(false);
      });
    return () => abort.abort();
  }, [company_id, property_id, token, revision, m.failed, s.denied]);
  function begin(value: Editor) {
    setNotice("");
    edit(value);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || busy || !data?.canManage) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const common = {
      ...selection(hotel),
      itemId: editor.id,
      version: editor.version,
      reason: get("reason"),
      requestId: crypto.randomUUID(),
    };
    const evidence = { proof: get("proof"), expiry: get("expiry") };
    const targets = f.getAll("hotel").map(String);
    if ((editor.action === "qualify" || editor.action === "rescope") && !targets.length) {
      setNotice(m.missing);
      return;
    }
    const command: Decision =
      editor.action === "qualify"
        ? { ...common, ...evidence, action: "qualify", version: 0, targets }
        : editor.action === "rescope"
          ? { ...common, action: "rescope", targets }
          : editor.action === "renew"
            ? { ...common, ...evidence, action: "renew" }
            : { ...common, action: "suspend" };
    setBusy(true);
    setNotice("");
    let saved = false;
    try {
      await decide(token, command);
      saved = true;
      edit(null);
      setData(null);
      const result = await getCatalog(token, hotel);
      setData(result);
      setNotice(s.saved);
    } catch (error) {
      const code = error instanceof WorkspaceError ? error.code : null;
      if (code === "expired") {
        expire.current();
        return;
      }
      if (code !== "invalid") {
        edit(null);
        setData(null);
      }
      setNotice(
        saved
          ? s.stale
          : code === "denied"
            ? s.denied
            : code === "invalid"
              ? m.invalid
              : code === "conflict"
                ? m.conflict
                : s.unknown,
      );
    } finally {
      setBusy(false);
    }
  }
  const hotelNames = (ids: string[]) =>
    ids.map((id) => data?.hotels.find((h) => h.id === id)?.name ?? id).join(" · ");
  return (
    <section data-testid="supplier-master" className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{data?.canManage ? m.registry : m.master}</h2>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            setNotice("");
            setData(null);
            edit(null);
            load((n) => n + 1);
          }}
        >
          {s.refresh}
        </Button>
      </header>
      {data?.canManage && <p className="text-sm text-muted-foreground">{m.independent}</p>}
      {(notice || busy) && (
        <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">
          {busy ? s.working : notice}
        </p>
      )}
      {data && editor && data.canManage ? (
        <form className={panel} onSubmit={submit} key={editor.id + editor.action}>
          <h3 className="text-lg font-semibold">
            {m[editor.action]} · <bdi>{editor.name}</bdi>
          </h3>
          {(editor.action === "qualify" || editor.action === "rescope") && (
            <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold">{m.scope}</legend>
              {data.hotels.map((h) => {
                const source = editor.action === "qualify" && editor.properties.includes(h.id);
                return (
                  <label
                    key={h.id}
                    className="flex items-center gap-3 rounded-lg border p-3 text-sm"
                  >
                    {source && <input type="hidden" name="hotel" value={h.id} />}
                    <input
                      type="checkbox"
                      disabled={source || busy}
                      name="hotel"
                      value={h.id}
                      defaultChecked={editor.properties.includes(h.id)}
                    />
                    <span>
                      <bdi>
                        {h.name} · {h.code}
                      </bdi>
                      {source && " · " + m.source}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}
          {(editor.action === "qualify" || editor.action === "renew") && (
            <>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <label className={field}>
                  {m.proof}
                  <Input name="proof" required maxLength={160} dir="auto" disabled={busy} />
                </label>
                <label className={field}>
                  {m.expiry}
                  <Input name="expiry" type="date" required disabled={busy} />
                </label>
              </div>
              <p className="text-sm text-muted-foreground">{m.proofHelp}</p>
            </>
          )}
          <label className={field}>
            {s.reason}
            <Input required name="reason" dir="auto" maxLength={500} disabled={busy} />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy}>
              {m.confirm}
            </Button>
            <Button
              variant="outline"
              type="button"
              disabled={busy}
              onClick={() => {
                edit(null);
                setNotice("");
              }}
            >
              {m.cancel}
            </Button>
          </div>
        </form>
      ) : (
        data && (
          <>
            {data.canManage && (
              <div className="space-y-3">
                <h3 className="font-semibold">
                  {m.waiting} · {data.pending.length}
                </h3>
                {data.pending.map((i) => (
                  <article key={i.id} className={panel}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-semibold">
                          <bdi>{i.business_name}</bdi>
                        </h4>
                        <p className="text-sm">
                          <bdi>
                            {i.category} · {i.contact}
                          </bdi>
                        </p>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {m.source} · <bdi>{hotelNames([i.property_id])}</bdi>
                      </span>
                    </div>
                    {i.duplicate ? (
                      <p>{m.duplicate}</p>
                    ) : !i.can_qualify ? (
                      <p>{m.authority}</p>
                    ) : (
                      <Button
                        disabled={busy}
                        onClick={() =>
                          begin({
                            action: "qualify",
                            id: i.id,
                            name: i.business_name,
                            version: 0,
                            properties: [i.property_id],
                          })
                        }
                      >
                        {m.qualify}
                      </Button>
                    )}
                  </article>
                ))}
                <h3 className="pt-2 font-semibold">
                  {m.registry} · {data.items.length}
                </h3>
              </div>
            )}
            {!data.items.length && <p className={panel}>{s.empty}</p>}
            {data.items.map((row) => (
              <article className={panel} key={row.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-lg font-semibold">
                      <bdi>{row.business_name}</bdi>
                    </h4>
                    <p className="text-sm">
                      <bdi>
                        {row.category} · {row.contact}
                      </bdi>
                    </p>
                  </div>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-sm " +
                      (row.status === "qualified"
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-950")
                    }
                  >
                    {m[row.status]}
                  </span>
                </div>
                <p className="text-sm">
                  {m.expiry} · <bdi>{row.valid_until}</bdi>
                </p>
                {data.canManage && (
                  <>
                    <p className="text-sm">
                      {m.scope} · <bdi>{hotelNames(row.properties)}</bdi>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(["renew", "rescope", "suspend"] as const).map((action) =>
                        (action === "rescope" && row.status !== "qualified") ||
                        (action === "suspend" && row.status === "suspended") ? null : (
                          <Button
                            variant="outline"
                            key={action}
                            disabled={busy}
                            onClick={() =>
                              begin({
                                action,
                                id: row.id,
                                name: row.business_name,
                                version: row.version,
                                properties: row.properties,
                              })
                            }
                          >
                            {m[action]}
                          </Button>
                        ),
                      )}
                    </div>
                    <details className="border-t pt-3 text-sm">
                      <summary className="cursor-pointer font-medium">{m.audit}</summary>
                      {row.history.map((h) => (
                        <div key={h.version} className="mt-3 space-y-1 rounded-lg bg-muted/50 p-3">
                          <strong>
                            {m[h.operation]} · {m.version} {h.version}
                          </strong>
                          <p>
                            <bdi>{h.reason}</bdi>
                          </p>
                          <p>
                            {m.actor} · <bdi>{h.actor_id}</bdi>
                          </p>
                          <p>
                            <bdi>{h.occurred_at}</bdi>
                          </p>
                          <p>
                            {m.scope} · <bdi>{hotelNames(h.properties)}</bdi>
                          </p>
                          {h.evidence && (
                            <p>
                              {m.proof} · <bdi>{h.evidence}</bdi> · {m.expiry}{" "}
                              <bdi>{h.valid_until}</bdi>
                            </p>
                          )}
                        </div>
                      ))}
                    </details>
                  </>
                )}
              </article>
            ))}
            <p className="text-xs text-muted-foreground">{m.window}</p>
          </>
        )
      )}
    </section>
  );
}
